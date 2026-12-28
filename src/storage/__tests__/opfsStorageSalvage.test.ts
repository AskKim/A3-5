// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Proves the recovery side of the browser file storage actually works: a
 * breeder can read a backup back as JSON or a download, delete it once and only once, list herd
 * archives even when the directory index was lost or corrupted, and the app still salvages a
 * crippled IndexedDB database into a readable dump before any reset.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * OPFS vault and cold-store readers, wiped-storage evidence and the pre-reset salvage dump
 * (`src/storage/__tests__/opfsStorageSalvage.test.ts`).
 *
 * Exercises `readOpfsVaultBackupRawJson`, `readOpfsVaultBackupBlob`, `deleteOpfsVaultBackup`,
 * `shouldCreateMonthlyOpfsBackup`, `readOpfsColdBundleRawBytes`, `readOpfsColdBundleBlob`,
 * `deleteOpfsColdBundle`, the `cold-index.json` rebuild inside `listOpfsColdBundles`,
 * `readPriorUseSentinel` / `markPriorUseSentinelFromSnapshot`,
 * `detectReturningUserWipedStorage`'s archive reason, `shouldRunExportCanary`,
 * `dumpIndexedDbDatabaseToOpfs` (snapshot capture, >1 cursor batch, no IndexedDB, an unreadable
 * rescue connection), `dumpRawRecordsToOpfsRecoveryBackup`'s unwritable dump, `isVersionError`
 * and `inspectOpfsNamespaces`, plus the `/backups` vault-index self-heal (lost index, corrupt
 * index, filename-derived kinds, unusable entries, an empty folder). OPFS itself is the in-memory
 * directory tree; IndexedDB is `fake-indexeddb`, so no browser storage is touched.
 */

import 'fake-indexeddb/auto';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildColdStoreBundle } from '../../domain/backupVault';
import {
  APP_SCHEMA_BUILD_TAG,
  CURRENT_BACKUP_SCHEMA_VERSION,
  buildEmptyShellSnapshot,
  type WorkspaceSnapshot,
} from '../../domain/models';
import { buildFullPredefinedSampleSnapshot } from '../../domain/sampleData';
import { createInMemoryOpfsMock } from './support/inMemoryOpfs';
import {
  EXPORT_CANARY_INTERVAL_MS,
  MONTHLY_BACKUP_INTERVAL_MS,
  clearOpfsPruneSyncWarning,
  clearPriorUseSentinel,
  deleteOpfsColdBundle,
  deleteOpfsVaultBackup,
  detectReturningUserWipedStorage,
  dumpIndexedDbDatabaseToOpfs,
  dumpRawRecordsToOpfsRecoveryBackup,
  inspectOpfsNamespaces,
  isVersionError,
  listOpfsColdBundles,
  listOpfsVaultBackups,
  markPriorUseSentinelFromSnapshot,
  readOpfsColdBundleBlob,
  readOpfsVaultBackupBlob,
  readOpfsVaultBackupRawJson,
  readPriorUseSentinel,
  resetPedigreeOpfsProbesForTests,
  saveOpfsColdBundle,
  saveOpfsVaultBackup,
  setOpfsRootResolverForTest,
  shouldCreateMonthlyOpfsBackup,
  shouldRunExportCanary,
  writeTempOpfsFile,
} from '../opfsStorage';
import type { OpfsFileHandle } from '../opfsStorage';
import { saveRollingSnapshotBackup } from '../storageProtection';

function installLocalStorageShim() {
  const store = new Map<string, string>();
  Object.defineProperty(globalThis, 'localStorage', {
    value: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => {
        store.set(k, String(v));
      },
      removeItem: (k: string) => {
        store.delete(k);
      },
      clear: () => store.clear(),
    },
    configurable: true,
    writable: true,
  });
  return store;
}

async function writeOpfsFile(handle: OpfsFileHandle, payload: string | Uint8Array): Promise<void> {
  const createWritable = handle.createWritable;
  if (!createWritable) throw new Error(`OPFS handle ${handle.name} cannot open a writable`);
  const writable = await createWritable.call(handle);
  await writable.write(payload);
  await writable.close();
}

function openTestDb(name: string, storeNames: string[]): Promise<IDBDatabase> {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(name, 1);
    request.onupgradeneeded = () => {
      for (const storeName of storeNames) {
        request.result.createObjectStore(storeName, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function putRows(db: IDBDatabase, storeName: string, rows: unknown[]): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    const tx = db.transaction([storeName], 'readwrite');
    const store = tx.objectStore(storeName);
    for (const row of rows) store.put(row);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function readOpfsText(
  mock: ReturnType<typeof createInMemoryOpfsMock>,
  dirName: string,
  fileName: string
): Promise<string | null> {
  const dir = mock.rootNode.dirs.get(dirName);
  const entry = dir?.files.get(fileName);
  return entry ? new TextDecoder().decode(entry.bytes) : null;
}

const SAMPLE_SNAPSHOT: WorkspaceSnapshot = (() => {
  const full = buildFullPredefinedSampleSnapshot();
  const empty = buildEmptyShellSnapshot();
  return {
    ...empty,
    settings: full.settings,
    speciesProfiles: full.speciesProfiles.filter(
      (profile) => profile.name === 'Rabbit' || profile.name === 'Goat'
    ),
    animals: [
      ...full.animals.filter((animal) => animal.species === 'Rabbit').slice(0, 3),
      ...full.animals.filter((animal) => animal.species === 'Goat').slice(0, 1),
    ],
    cages: full.cages.filter((cage) => cage.species === 'Rabbit').slice(0, 2),
    breedings: full.breedings.filter((breeding) => breeding.species === 'Rabbit').slice(0, 2),
    tasks: full.tasks.filter((task) => task.species === 'Rabbit').slice(0, 2),
  };
})();

afterEach(() => {
  setOpfsRootResolverForTest(null);
  resetPedigreeOpfsProbesForTests();
  clearOpfsPruneSyncWarning();
  clearPriorUseSentinel();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('opfsStorage vault readers, monthly cadence and archive reads', () => {
  it('returns a saved vault backup as raw JSON and as a Blob, then deletes it exactly once', async () => {
    const mock = createInMemoryOpfsMock();
    setOpfsRootResolverForTest(async () => mock.rootHandle);

    const meta = await saveOpfsVaultBackup(SAMPLE_SNAPSHOT, { kind: 'manual', note: 'Read back' });
    expect(meta).not.toBeNull();

    const rawText = await readOpfsVaultBackupRawJson(meta!.key);
    expect(rawText).toBeTruthy();
    const parsed = JSON.parse(rawText!) as { snapshot: WorkspaceSnapshot };
    expect(parsed.snapshot.animals).toHaveLength(SAMPLE_SNAPSHOT.animals.length);

    const blobResult = await readOpfsVaultBackupBlob(meta!.key);
    expect(blobResult?.fileName).toBe(meta!.fileName);
    expect(blobResult?.blob.size).toBe(meta!.byteSize);

    expect(await deleteOpfsVaultBackup(meta!.key)).toBe(true);
    expect(await listOpfsVaultBackups()).toHaveLength(0);
    expect(await deleteOpfsVaultBackup(meta!.key)).toBe(false);
    expect(await readOpfsVaultBackupRawJson(meta!.key)).toBeNull();
    expect(await readOpfsVaultBackupBlob(meta!.key)).toBeNull();
  });

  it('treats an unknown vault key as absent and skips the monthly cadence without OPFS', async () => {
    const mock = createInMemoryOpfsMock();
    setOpfsRootResolverForTest(async () => mock.rootHandle);
    expect(await readOpfsVaultBackupRawJson('no-such-vault')).toBeNull();
    expect(await readOpfsVaultBackupBlob('no-such-vault')).toBeNull();

    setOpfsRootResolverForTest(null);
    resetPedigreeOpfsProbesForTests();
    expect(await shouldCreateMonthlyOpfsBackup()).toBe(false);
  });

  it('creates a monthly backup only when none exists, its stamp is unreadable, or the cadence passed', async () => {
    const mock = createInMemoryOpfsMock();
    setOpfsRootResolverForTest(async () => mock.rootHandle);
    const createdMs = Date.UTC(2026, 0, 15, 12, 0, 0);
    const nowSpy = vi.spyOn(Date, 'now').mockReturnValue(createdMs);

    expect(await shouldCreateMonthlyOpfsBackup(createdMs)).toBe(true);

    const monthly = await saveOpfsVaultBackup(SAMPLE_SNAPSHOT, { kind: 'monthly' });
    expect(monthly).not.toBeNull();
    expect(await shouldCreateMonthlyOpfsBackup(createdMs + 60_000)).toBe(false);
    expect(await shouldCreateMonthlyOpfsBackup(createdMs + MONTHLY_BACKUP_INTERVAL_MS + 1)).toBe(
      true
    );

    const indexEntry = mock.rootNode.dirs.get('backups')?.files.get('vault-index.json');
    expect(indexEntry).toBeTruthy();
    const indexRows = JSON.parse(new TextDecoder().decode(indexEntry!.bytes)) as Array<
      Record<string, unknown>
    >;
    indexEntry!.bytes = new TextEncoder().encode(
      JSON.stringify(indexRows.map((row) => ({ ...row, createdAtIso: 'not-a-date' })))
    );
    expect(await shouldCreateMonthlyOpfsBackup(createdMs + 60_000)).toBe(true);
    nowSpy.mockRestore();
  });

  it('reads a Blob for a saved bundle and refuses one already deleted', async () => {
    const mock = createInMemoryOpfsMock();
    setOpfsRootResolverForTest(async () => mock.rootHandle);
    const rabbit = SAMPLE_SNAPSHOT.animals.find((animal) => animal.species === 'Rabbit')!;
    const built = buildColdStoreBundle(SAMPLE_SNAPSHOT, [rabbit.id]);
    await saveOpfsColdBundle(built.indexEntry, built.zipBytes);

    const stored = await readOpfsColdBundleBlob(built.coldKey);
    expect(stored?.fileName).toBe(built.indexEntry.fileName);
    expect(stored?.blob.size).toBe(built.zipBytes.byteLength);
    expect(Array.from(new Uint8Array(await stored!.blob.slice(0, 4).arrayBuffer()))).toEqual(
      Array.from(built.zipBytes.slice(0, 4))
    );

    expect(await deleteOpfsColdBundle(built.coldKey)).toBe(true);
    expect(await deleteOpfsColdBundle(built.coldKey)).toBe(false);
    expect(await readOpfsColdBundleBlob(built.coldKey)).toBeNull();
  });

  it('rebuilds a lost or corrupt archive index from the .cold.zip files and skips a broken bundle', async () => {
    const mock = createInMemoryOpfsMock();
    setOpfsRootResolverForTest(async () => mock.rootHandle);
    const rabbits = SAMPLE_SNAPSHOT.animals.filter((animal) => animal.species === 'Rabbit');
    const first = buildColdStoreBundle(SAMPLE_SNAPSHOT, [rabbits[0].id]);
    const second = buildColdStoreBundle(SAMPLE_SNAPSHOT, [rabbits[1].id]);
    await saveOpfsColdBundle(first.indexEntry, first.zipBytes);
    await saveOpfsColdBundle(second.indexEntry, second.zipBytes);

    const coldDir = mock.rootNode.dirs.get('cold')!;
    coldDir.files.delete('cold-index.json');
    const lost = await listOpfsColdBundles();
    expect(lost.map((entry) => entry.coldKey).sort()).toEqual(
      [first.coldKey, second.coldKey].sort()
    );
    expect(coldDir.files.has('cold-index.json')).toBe(true);

    const broken = await mock.rootHandle
      .getDirectoryHandle('cold', { create: true })
      .then((dir) => dir.getFileHandle('broken.cold.zip', { create: true }));
    await writeOpfsFile(broken, new Uint8Array([1, 2, 3, 4]));
    coldDir.files.get('cold-index.json')!.bytes = new TextEncoder().encode('{not json');

    const rebuilt = await listOpfsColdBundles();
    expect(rebuilt).toHaveLength(2);
    expect(rebuilt.some((entry) => entry.fileName === 'broken.cold.zip')).toBe(false);
    expect(await listOpfsColdBundles()).toHaveLength(2);
  });

  it('drops a cold index row with a bad date without emptying the list or touching bundles', async () => {
    const mock = createInMemoryOpfsMock();
    setOpfsRootResolverForTest(async () => mock.rootHandle);
    const rabbits = SAMPLE_SNAPSHOT.animals.filter((animal) => animal.species === 'Rabbit');
    const first = buildColdStoreBundle(SAMPLE_SNAPSHOT, [rabbits[0].id]);
    const second = buildColdStoreBundle(SAMPLE_SNAPSHOT, [rabbits[1].id]);
    const savedFirst = await saveOpfsColdBundle(first.indexEntry, first.zipBytes);
    const savedSecond = await saveOpfsColdBundle(second.indexEntry, second.zipBytes);
    const coldDir = mock.rootNode.dirs.get('cold')!;
    const goodRows = JSON.parse(
      new TextDecoder().decode(coldDir.files.get('cold-index.json')!.bytes)
    ) as Array<Record<string, unknown>>;
    const badRows = goodRows.map((row) =>
      row.coldKey === savedFirst!.coldKey ? { ...row, createdAtIso: 'not-a-date' } : row
    );
    coldDir.files.get('cold-index.json')!.bytes = new TextEncoder().encode(JSON.stringify(badRows));

    const listed = await listOpfsColdBundles();
    expect(listed.map((entry) => entry.coldKey)).toEqual([savedSecond!.coldKey]);
    expect(coldDir.files.has(savedFirst!.fileName)).toBe(true);
    expect(coldDir.files.has(savedSecond!.fileName)).toBe(true);
  });
});

describe('opfsStorage wiped-storage evidence and the export canary schedule', () => {
  it('reads a surviving OPFS cold store with no prior-use marker as a fresh install, and names it once a marker exists', async () => {
    installLocalStorageShim();
    const mock = createInMemoryOpfsMock();
    setOpfsRootResolverForTest(async () => mock.rootHandle);
    const rabbit = SAMPLE_SNAPSHOT.animals.find((animal) => animal.species === 'Rabbit')!;
    const built = buildColdStoreBundle(SAMPLE_SNAPSHOT, [rabbit.id]);
    await saveOpfsColdBundle(built.indexEntry, built.zipBytes);

    // Rule 5: no marker means the keeper cleared site data. The app's own bundles are not damage.
    const fresh = await detectReturningUserWipedStorage();
    expect(fresh.detected).toBe(false);
    expect(fresh.reason).toBe('none');

    // A marker that recorded a real animal is the proof; then the cold store is the evidence.
    const keeper: WorkspaceSnapshot = {
      ...SAMPLE_SNAPSHOT,
      animals: [
        ...SAMPLE_SNAPSHOT.animals,
        { ...SAMPLE_SNAPSHOT.animals[0], id: 'keeper-animal-cold', name: 'Keeper Doe' },
      ],
    };
    markPriorUseSentinelFromSnapshot(keeper);

    const check = await detectReturningUserWipedStorage();
    expect(check.detected).toBe(true);
    expect(check.reason).toBe('opfs_cold_store');
    expect(check.opfsColdCount).toBe(1);
    expect(check.latestOpfsBackup).toBeNull();
  });

  it('keeps the prior-use sentinel absent for sample-only workspaces and round-trips a real one', () => {
    installLocalStorageShim();
    markPriorUseSentinelFromSnapshot(SAMPLE_SNAPSHOT);
    expect(readPriorUseSentinel()).toBeNull();

    const realSnapshot: WorkspaceSnapshot = {
      ...SAMPLE_SNAPSHOT,
      animals: [
        ...SAMPLE_SNAPSHOT.animals,
        {
          ...SAMPLE_SNAPSHOT.animals[0],
          id: 'user-custom-animal-sentinel',
          name: 'Sentinel Doe',
        },
      ],
    };
    markPriorUseSentinelFromSnapshot(realSnapshot);
    const sentinel = readPriorUseSentinel();
    expect(sentinel?.nonTestingCount).toBe(1);
    expect(sentinel?.animalCount).toBe(realSnapshot.animals.length);
    expect(sentinel?.lastSeenIso).toBeTruthy();

    localStorage.setItem('pedigree.priorUseSentinel.v1', 'not json');
    expect(readPriorUseSentinel()).toBeNull();

    clearPriorUseSentinel();
    expect(readPriorUseSentinel()).toBeNull();
  });

  it('does not count an animal whose parent is a sample animal as keeper data in the sentinel', () => {
    installLocalStorageShim();
    const seedSire = SAMPLE_SNAPSHOT.animals.find((animal) => animal.id.startsWith('seed-'));
    expect(seedSire).toBeDefined();
    const snapshot: WorkspaceSnapshot = {
      ...SAMPLE_SNAPSHOT,
      settings: { ...SAMPLE_SNAPSHOT.settings, workspaceNameOnboarded: true },
      animals: [
        ...SAMPLE_SNAPSHOT.animals,
        {
          ...SAMPLE_SNAPSHOT.animals[0],
          id: 'keeper-child-of-sample',
          name: 'Child of Sample',
          sireId: seedSire!.id,
          damId: '',
          createdAt: '2026-01-01T00:00:00.000Z',
          updatedAt: '2026-01-01T00:00:00.000Z',
        },
      ],
    };
    markPriorUseSentinelFromSnapshot(snapshot);
    expect(readPriorUseSentinel()?.nonTestingCount).toBe(0);
  });

  it('does not treat a rolling backup of sample rows as lost keeper data', async () => {
    installLocalStorageShim();
    const mock = createInMemoryOpfsMock();
    setOpfsRootResolverForTest(async () => mock.rootHandle);

    await saveRollingSnapshotBackup(SAMPLE_SNAPSHOT, { dehydratePhotos: false });
    const sampleOnly = await detectReturningUserWipedStorage();
    expect(sampleOnly.detected).toBe(false);
    expect(sampleOnly.reason).toBe('none');

    const realSnapshot: WorkspaceSnapshot = {
      ...SAMPLE_SNAPSHOT,
      animals: [
        ...SAMPLE_SNAPSHOT.animals,
        { ...SAMPLE_SNAPSHOT.animals[0], id: 'keeper-animal-rolling', name: 'Keeper Doe' },
      ],
    };
    // The marker a keeper's own workspace leaves behind; the rolling backup is then the evidence.
    markPriorUseSentinelFromSnapshot(realSnapshot);
    await saveRollingSnapshotBackup(realSnapshot, { dehydratePhotos: false, maxRollingBackups: 1 });
    const realUse = await detectReturningUserWipedStorage();
    expect(realUse.detected).toBe(true);
    expect(realUse.reason).toBe('rolling_backups');
    expect(realUse.rollingBackupsCount).toBe(1);
  });

  it('skips the canary while the document is hidden, after a run and during the failure cooldown', async () => {
    installLocalStorageShim();
    const mock = createInMemoryOpfsMock();
    setOpfsRootResolverForTest(async () => mock.rootHandle);
    const nowMs = Date.UTC(2026, 0, 20, 12, 0, 0);

    Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true });
    expect(shouldRunExportCanary(nowMs)).toBe(false);
    Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true });

    expect(shouldRunExportCanary(nowMs)).toBe(true);

    localStorage.setItem('pedigree.opfsCanaryLastRunMs.v1', String(nowMs - 60_000));
    expect(shouldRunExportCanary(nowMs)).toBe(false);
    localStorage.setItem('pedigree.opfsCanaryLastRunMs.v1', String(nowMs - EXPORT_CANARY_INTERVAL_MS));
    expect(shouldRunExportCanary(nowMs)).toBe(true);

    localStorage.setItem('pedigree.opfsCanaryLastFailMs.v1', String(nowMs - 60_000));
    expect(shouldRunExportCanary(nowMs)).toBe(false);
    localStorage.setItem('pedigree.opfsCanaryLastFailMs.v1', 'not-a-number');
    expect(shouldRunExportCanary(nowMs)).toBe(true);
  });
});

describe('opfsStorage pre-reset salvage dump and namespace diagnostics', () => {
  it('classifies a VersionError by name or by message', () => {
    expect(isVersionError(null)).toBe(false);
    expect(isVersionError('VersionError')).toBe(false);
    expect(isVersionError(new Error('transaction aborted'))).toBe(false);
    expect(isVersionError(Object.assign(new Error('x'), { name: 'VersionError' }))).toBe(true);
    expect(isVersionError(new Error('requested version (3) is lower than existing'))).toBe(true);
  });

  it('salvages the snapshot row of a schema-bearing database as a recovery dump', async () => {
    const mock = createInMemoryOpfsMock();
    setOpfsRootResolverForTest(async () => mock.rootHandle);
    const dbName = 'pedigree-salvage-snapshot';
    const db = await openTestDb(dbName, ['workspace', 'audit']);
    await putRows(db, 'workspace', [{ id: 'snapshot', snapshot: SAMPLE_SNAPSHOT }]);
    await putRows(db, 'audit', [{ id: 'kept', note: 'not a snapshot' }]);
    db.close();

    const meta = await dumpIndexedDbDatabaseToOpfs(dbName, 'onupgradeneeded failed');
    expect(meta).not.toBeNull();
    expect(meta!.kind).toBe('recovery_dump');
    expect(meta!.workspaceName).toBe(SAMPLE_SNAPSHOT.settings.workspaceName || 'My Workspace');
    expect(meta!.animalCount).toBe(SAMPLE_SNAPSHOT.animals.length);

    const backups = await listOpfsVaultBackups();
    expect(backups.some((item) => item.kind === 'recovery_dump')).toBe(true);

    await new Promise<void>((resolve) => {
      const request = indexedDB.deleteDatabase(dbName);
      request.onsuccess = () => resolve();
      request.onerror = () => resolve();
    });
  });

  it('streams a store larger than one cursor batch into a single valid recovery dump', async () => {
    const mock = createInMemoryOpfsMock();
    setOpfsRootResolverForTest(async () => mock.rootHandle);
    const dbName = 'pedigree-salvage-batches';
    const db = await openTestDb(dbName, ['logs']);
    const rows = Array.from({ length: 250 }, (_unused, index) => ({
      id: `log-${index}`,
      message: `row ${index}`,
    }));
    await putRows(db, 'logs', rows);
    db.close();

    const meta = await dumpIndexedDbDatabaseToOpfs(dbName, 'VersionError on open');
    expect(meta?.workspaceName).toBe('Raw Store Dump');
    const dumpText = await readOpfsText(mock, 'backups', meta!.fileName);
    expect(dumpText).toBeTruthy();
    const parsed = JSON.parse(dumpText!) as {
      format: string;
      sourceDbName: string;
      stores: Record<string, Array<{ id: string }>>;
    };
    expect(parsed.format).toBe('pedigree-raw-recovery-dump');
    expect(parsed.sourceDbName).toBe(dbName);
    expect(parsed.stores.logs).toHaveLength(rows.length);
    expect(parsed.stores.logs.some((row) => row.id === 'log-249')).toBe(true);
    expect(new Set(parsed.stores.logs.map((row) => row.id)).size).toBe(rows.length);

    await new Promise<void>((resolve) => {
      const request = indexedDB.deleteDatabase(dbName);
      request.onsuccess = () => resolve();
      request.onerror = () => resolve();
    });
  });

  it('returns null instead of dumping when the browser exposes no IndexedDB', async () => {
    const mock = createInMemoryOpfsMock();
    setOpfsRootResolverForTest(async () => mock.rootHandle);
    vi.stubGlobal('indexedDB', undefined);
    expect(await dumpIndexedDbDatabaseToOpfs('missing-db', 'no factory')).toBeNull();
    expect(await listOpfsVaultBackups()).toHaveLength(0);
  });

  it('inspects the three OPFS namespaces per file and reports an unsupported browser honestly', async () => {
    const mock = createInMemoryOpfsMock();
    setOpfsRootResolverForTest(async () => mock.rootHandle);
    await writeTempOpfsFile('export', 'tiny', 'json');
    const backupsDir = await mock.rootHandle.getDirectoryHandle('backups', { create: true });
    await backupsDir.getDirectoryHandle('nested', { create: true });
    const bigFile = await backupsDir.getFileHandle('big.json', { create: true });
    await writeOpfsFile(bigFile, 'x'.repeat(40));
    const smallFile = await backupsDir.getFileHandle('small.json', { create: true });
    await writeOpfsFile(smallFile, 'y');

    const report = await inspectOpfsNamespaces();
    expect(report.supported).toBe(true);
    expect(report.namespaces.map((ns) => ns.namespace)).toEqual(['tmp', 'backups', 'cold']);

    const backups = report.namespaces.find((ns) => ns.namespace === 'backups')!;
    expect(backups.exists).toBe(true);
    expect(backups.fileCount).toBe(2);
    expect(backups.totalBytes).toBe(41);
    expect(backups.entries[0].name).toBe('big.json');
    expect(backups.entries.find((entry) => entry.name === 'nested')?.kind).toBe('directory');

    const archives = report.namespaces.find((ns) => ns.namespace === 'cold')!;
    expect(archives.exists).toBe(false);
    expect(archives.fileCount).toBe(0);

    const tmp = report.namespaces.find((ns) => ns.namespace === 'tmp')!;
    expect(tmp.fileCount).toBe(1);
    expect(report.totalFiles).toBe(backups.fileCount + tmp.fileCount);
    expect(report.totalBytes).toBeGreaterThanOrEqual(41);
    expect(report.inspectedAtIso).toBeTruthy();

    setOpfsRootResolverForTest(null);
    resetPedigreeOpfsProbesForTests();
    const unsupported = await inspectOpfsNamespaces();
    expect(unsupported.supported).toBe(false);
    expect(unsupported.totalFiles).toBe(0);
    expect(unsupported.namespaces.every((ns) => ns.exists === false)).toBe(true);
  });

  it('salvages nothing when the raw-store dump cannot be written', async () => {
    const mock = createInMemoryOpfsMock({
      onCreateWritable: () => ({
        throwOnWrite: new Error('Simulated OPFS disk failure'),
        spyClose: vi.fn(),
      }),
    });
    setOpfsRootResolverForTest(async () => mock.rootHandle);

    const meta = await dumpRawRecordsToOpfsRecoveryBackup({
      sourceDbName: 'pedigree-disk-failure',
      reason: 'VersionError on open',
      stores: { animals: [{ id: 'animal-1' }] },
    });

    expect(meta).toBeNull();
    expect(await listOpfsVaultBackups()).toHaveLength(0);
  });

  it('reports an unreadable rescue connection instead of throwing', async () => {
    const mock = createInMemoryOpfsMock();
    setOpfsRootResolverForTest(async () => mock.rootHandle);
    const openSpy = vi.spyOn(IDBFactory.prototype, 'open').mockImplementation(() => {
      throw new Error('blocked by another tab');
    });

    expect(await dumpIndexedDbDatabaseToOpfs('pedigree-blocked', 'open threw')).toBeNull();
    expect(openSpy).toHaveBeenCalledWith('pedigree-blocked');
    expect(await listOpfsVaultBackups()).toHaveLength(0);
  });
});

describe('opfsStorage vault index self-heal', () => {
  async function writeBackupFile(
    mock: ReturnType<typeof createInMemoryOpfsMock>,
    fileName: string,
    content: string | Uint8Array
  ): Promise<void> {
    const backupsDir = await mock.rootHandle.getDirectoryHandle('backups', { create: true });
    const handle = await backupsDir.getFileHandle(fileName, { create: true });
    await writeOpfsFile(handle, content);
  }

  function backupFiles(mock: ReturnType<typeof createInMemoryOpfsMock>) {
    const dir = mock.rootNode.dirs.get('backups');
    if (!dir) throw new Error('No backups directory in the OPFS mock');
    return dir;
  }

  it('rebuilds a lost index from the plain and compressed backups on disk', async () => {
    const mock = createInMemoryOpfsMock();
    setOpfsRootResolverForTest(async () => mock.rootHandle);
    const plain = await saveOpfsVaultBackup(SAMPLE_SNAPSHOT, {
      kind: 'manual',
      note: 'Plain envelope',
      policyOverride: { compressVaultBackups: false },
    });
    const compressed = await saveOpfsVaultBackup(SAMPLE_SNAPSHOT, {
      kind: 'pre_upgrade',
      policyOverride: { compressVaultBackups: true },
    });
    expect(plain?.compressed).toBe(false);
    expect(compressed?.compressed).toBe(true);

    backupFiles(mock).files.delete('vault-index.json');
    const rebuilt = await listOpfsVaultBackups();

    expect(rebuilt.map((item) => item.fileName).sort()).toEqual(
      [plain!.fileName, compressed!.fileName].sort()
    );
    expect(rebuilt.find((item) => item.fileName === plain!.fileName)).toMatchObject({
      kind: 'manual',
      compressed: false,
      note: 'Plain envelope',
      workspaceName: SAMPLE_SNAPSHOT.settings.workspaceName || 'My Workspace',
      animalCount: SAMPLE_SNAPSHOT.animals.length,
      speciesCount: SAMPLE_SNAPSHOT.speciesProfiles.length,
    });
    expect(rebuilt.find((item) => item.fileName === compressed!.fileName)).toMatchObject({
      kind: 'pre_upgrade',
      compressed: true,
    });
    const indexEntry = backupFiles(mock).files.get('vault-index.json');
    expect(indexEntry).toBeTruthy();
    expect(JSON.parse(new TextDecoder().decode(indexEntry!.bytes))).toHaveLength(2);
  });

  it('derives each rebuilt row from the file it scanned and skips unusable entries', async () => {
    const mock = createInMemoryOpfsMock();
    setOpfsRootResolverForTest(async () => mock.rootHandle);

    await writeBackupFile(mock, 'vault-index.json', '{not json');
    await writeBackupFile(
      mock,
      'recovery-pre-reset-20260101.json',
      JSON.stringify({ animals: [{ id: 'animal-1' }] })
    );
    await writeBackupFile(mock, 'monthly-2026-01-0001.json', JSON.stringify({}));
    await writeBackupFile(
      mock,
      'pre-upgrade-0002.json',
      JSON.stringify({
        createdAtIso: '2026-02-02T00:00:00.000Z',
        exportedAtIsoUtc: '2026-01-01T00:00:00.000Z',
        createdByAppVersion: 'app-x',
        checksumSha256: 'given-checksum',
        note: 'kept note',
      })
    );
    await writeBackupFile(
      mock,
      'pre-reset-0003.json',
      JSON.stringify({
        snapshot: { settings: { workspaceName: 'Hollow Farm' }, speciesProfiles: [{}] },
      })
    );
    await writeBackupFile(
      mock,
      'manual-0004.json',
      JSON.stringify({ exportedAtIsoUtc: '2026-03-03T00:00:00.000Z' })
    );
    await writeBackupFile(mock, 'empty.json', new Uint8Array(0));
    await writeBackupFile(mock, 'broken.json', '{oops');
    await writeBackupFile(mock, 'list.json', '[]');
    backupFiles(mock).dirs.set('nested.json', {
      kind: 'directory',
      name: 'nested.json',
      dirs: new Map(),
      files: new Map(),
    });

    const rebuilt = await listOpfsVaultBackups();
    const byName = new Map(rebuilt.map((item) => [item.fileName, item]));
    expect(rebuilt).toHaveLength(5);
    expect([...byName.keys()].some((name) => name.startsWith('empty.json'))).toBe(false);
    expect(byName.has('broken.json')).toBe(false);
    expect(byName.has('list.json')).toBe(false);
    expect(byName.has('nested.json')).toBe(false);

    const recovery = byName.get('recovery-pre-reset-20260101.json')!;
    expect(recovery.kind).toBe('recovery_dump');
    expect(recovery.animalCount).toBe(1);
    expect(recovery.photoCount).toBe(0);
    expect(recovery.speciesCount).toBe(0);
    expect(recovery.workspaceName).toBe('My Workspace');
    expect(recovery.schemaVersion).toBe(CURRENT_BACKUP_SCHEMA_VERSION);
    expect(recovery.createdByAppVersion).toBe(APP_SCHEMA_BUILD_TAG);
    expect(recovery.createdAtIso).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    expect(recovery.checksumSha256).toMatch(/^[0-9a-f]{64}$/);
    expect(recovery.note).toBeUndefined();
    expect(recovery.compressed).toBe(false);

    expect(byName.get('monthly-2026-01-0001.json')!.kind).toBe('monthly');
    const preUpgrade = byName.get('pre-upgrade-0002.json')!;
    expect(preUpgrade.kind).toBe('pre_upgrade');
    expect(preUpgrade.createdAtIso).toBe('2026-02-02T00:00:00.000Z');
    expect(preUpgrade.createdByAppVersion).toBe('app-x');
    expect(preUpgrade.checksumSha256).toBe('given-checksum');
    expect(preUpgrade.note).toBe('kept note');

    const preReset = byName.get('pre-reset-0003.json')!;
    expect(preReset.kind).toBe('pre_reset');
    expect(preReset.workspaceName).toBe('Hollow Farm');
    expect(preReset.speciesCount).toBe(1);

    const manual = byName.get('manual-0004.json')!;
    expect(manual.kind).toBe('manual');
    expect(manual.createdAtIso).toBe('2026-03-03T00:00:00.000Z');

    const indexEntry = backupFiles(mock).files.get('vault-index.json');
    expect(indexEntry).toBeTruthy();
    expect(JSON.parse(new TextDecoder().decode(indexEntry!.bytes))).toHaveLength(5);
  });

  it('drops a vault index row with a bad date without emptying the list or touching backups', async () => {
    const mock = createInMemoryOpfsMock();
    setOpfsRootResolverForTest(async () => mock.rootHandle);
    const first = await saveOpfsVaultBackup(SAMPLE_SNAPSHOT, {
      kind: 'manual',
      policyOverride: { compressVaultBackups: false },
    });
    const second = await saveOpfsVaultBackup(SAMPLE_SNAPSHOT, {
      kind: 'pre_upgrade',
      policyOverride: { compressVaultBackups: false },
    });
    const indexEntry = backupFiles(mock).files.get('vault-index.json')!;
    const rows = JSON.parse(new TextDecoder().decode(indexEntry.bytes)) as Array<
      Record<string, unknown>
    >;
    indexEntry.bytes = new TextEncoder().encode(
      JSON.stringify(
        rows.map((row) =>
          row.key === first!.key ? { ...row, createdAtIso: undefined } : row
        )
      )
    );

    const listed = await listOpfsVaultBackups();
    expect(listed.map((item) => item.key)).toEqual([second!.key]);
    expect(backupFiles(mock).files.has(first!.fileName)).toBe(true);
    expect(backupFiles(mock).files.has(second!.fileName)).toBe(true);
  });

  it('returns an empty list for a backups folder with no candidate files', async () => {
    const mock = createInMemoryOpfsMock();
    setOpfsRootResolverForTest(async () => mock.rootHandle);
    await writeBackupFile(mock, 'vault-index.json', '{not json');
    const backupsDir = await mock.rootHandle.getDirectoryHandle('backups', { create: true });
    await backupsDir.getDirectoryHandle('nested', { create: true });

    expect(await listOpfsVaultBackups()).toEqual([]);
  });
});
