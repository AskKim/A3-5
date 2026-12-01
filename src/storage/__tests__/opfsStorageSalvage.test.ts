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
 * OPFS vault/archive readers, wiped-storage evidence and the pre-reset salvage dump
 * (`src/storage/__tests__/opfsStorageSalvage.test.ts`).
 *
 * Exercises `readOpfsVaultBackupRawJson`, `readOpfsVaultBackupBlob`, `deleteOpfsVaultBackup`,
 * `shouldCreateMonthlyOpfsBackup`, `readOpfsHerdArchiveRawBytes`, `readOpfsHerdArchiveBlob`,
 * `deleteOpfsHerdArchive`, the `archives-index.json` rebuild inside `listOpfsHerdArchives`,
 * `readPriorUseSentinel` / `markPriorUseSentinelFromSnapshot`,
 * `detectReturningUserWipedStorage`'s archive reason, `shouldRunExportCanary`,
 * `dumpIndexedDbDatabaseToOpfs` (snapshot capture, >1 cursor batch, no IndexedDB), `isVersionError`
 * and `inspectOpfsNamespaces`. OPFS itself is the in-memory directory tree; IndexedDB is
 * `fake-indexeddb`, so no browser storage is touched.
 */

import 'fake-indexeddb/auto';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildArchivedAnimalsBundle } from '../../domain/backupVault';
import type { WorkspaceSnapshot } from '../../domain/models';
import { buildFullPredefinedSampleSnapshot } from '../../domain/sampleData';
import { createInMemoryOpfsMock } from './support/inMemoryOpfs';
import {
  EXPORT_CANARY_INTERVAL_MS,
  MONTHLY_BACKUP_INTERVAL_MS,
  clearOpfsPruneSyncWarning,
  clearPriorUseSentinel,
  deleteOpfsHerdArchive,
  deleteOpfsVaultBackup,
  detectReturningUserWipedStorage,
  dumpIndexedDbDatabaseToOpfs,
  inspectOpfsNamespaces,
  isVersionError,
  listOpfsHerdArchives,
  listOpfsVaultBackups,
  markPriorUseSentinelFromSnapshot,
  readOpfsHerdArchiveBlob,
  readOpfsHerdArchiveRawBytes,
  readOpfsVaultBackupBlob,
  readOpfsVaultBackupRawJson,
  readPriorUseSentinel,
  resetOpfsProbesForTests,
  saveOpfsHerdArchive,
  saveOpfsVaultBackup,
  setOpfsRootResolverForTest,
  shouldCreateMonthlyOpfsBackup,
  shouldRunExportCanary,
  writeTempOpfsFile,
} from '../opfsStorage';
import type { OpfsFileHandle } from '../opfsStorage';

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

const SAMPLE_SNAPSHOT = buildFullPredefinedSampleSnapshot();

afterEach(() => {
  setOpfsRootResolverForTest(null);
  resetOpfsProbesForTests();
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
    resetOpfsProbesForTests();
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

  it('reads herd-archive bytes and a Blob for a saved bundle and refuses one already deleted', async () => {
    const mock = createInMemoryOpfsMock();
    setOpfsRootResolverForTest(async () => mock.rootHandle);
    const rabbit = SAMPLE_SNAPSHOT.animals.find((animal) => animal.species === 'Rabbit')!;
    const built = buildArchivedAnimalsBundle(SAMPLE_SNAPSHOT, [rabbit.id]);
    await saveOpfsHerdArchive(built.indexEntry, built.zipBytes);

    const raw = await readOpfsHerdArchiveRawBytes(built.archiveKey);
    expect(raw?.fileName).toBe(built.indexEntry.fileName);
    expect(raw?.bytes.byteLength).toBe(built.zipBytes.byteLength);
    expect(Array.from(raw!.bytes.slice(0, 4))).toEqual(Array.from(built.zipBytes.slice(0, 4)));

    expect((await readOpfsHerdArchiveBlob(built.archiveKey))?.blob.size).toBe(
      built.zipBytes.byteLength
    );

    expect(await deleteOpfsHerdArchive(built.archiveKey)).toBe(true);
    expect(await deleteOpfsHerdArchive(built.archiveKey)).toBe(false);
    expect(await readOpfsHerdArchiveRawBytes(built.archiveKey)).toBeNull();
    expect(await readOpfsHerdArchiveBlob(built.archiveKey)).toBeNull();
  });

  it('rebuilds a lost or corrupt archive index from the .archive.zip files and skips a broken bundle', async () => {
    const mock = createInMemoryOpfsMock();
    setOpfsRootResolverForTest(async () => mock.rootHandle);
    const rabbits = SAMPLE_SNAPSHOT.animals.filter((animal) => animal.species === 'Rabbit');
    const first = buildArchivedAnimalsBundle(SAMPLE_SNAPSHOT, [rabbits[0].id]);
    const second = buildArchivedAnimalsBundle(SAMPLE_SNAPSHOT, [rabbits[1].id]);
    await saveOpfsHerdArchive(first.indexEntry, first.zipBytes);
    await saveOpfsHerdArchive(second.indexEntry, second.zipBytes);

    const archivesDir = mock.rootNode.dirs.get('archives')!;
    archivesDir.files.delete('archives-index.json');
    const lost = await listOpfsHerdArchives();
    expect(lost.map((entry) => entry.archiveKey).sort()).toEqual(
      [first.archiveKey, second.archiveKey].sort()
    );
    expect(archivesDir.files.has('archives-index.json')).toBe(true);

    const broken = await mock.rootHandle
      .getDirectoryHandle('archives', { create: true })
      .then((dir) => dir.getFileHandle('broken.archive.zip', { create: true }));
    await writeOpfsFile(broken, new Uint8Array([1, 2, 3, 4]));
    archivesDir.files.get('archives-index.json')!.bytes = new TextEncoder().encode('{not json');

    const rebuilt = await listOpfsHerdArchives();
    expect(rebuilt).toHaveLength(2);
    expect(rebuilt.some((entry) => entry.fileName === 'broken.archive.zip')).toBe(false);
    expect(await listOpfsHerdArchives()).toHaveLength(2);
  });
});

describe('opfsStorage wiped-storage evidence and the export canary schedule', () => {
  it('names the OPFS archive count as the wiped-storage reason when no vault or sentinel exists', async () => {
    installLocalStorageShim();
    const mock = createInMemoryOpfsMock();
    setOpfsRootResolverForTest(async () => mock.rootHandle);
    const rabbit = SAMPLE_SNAPSHOT.animals.find((animal) => animal.species === 'Rabbit')!;
    const built = buildArchivedAnimalsBundle(SAMPLE_SNAPSHOT, [rabbit.id]);
    await saveOpfsHerdArchive(built.indexEntry, built.zipBytes);

    const check = await detectReturningUserWipedStorage();
    expect(check.detected).toBe(true);
    expect(check.reason).toBe('opfs_archives');
    expect(check.opfsArchivesCount).toBe(1);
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
    expect(report.namespaces.map((ns) => ns.namespace)).toEqual(['tmp', 'backups', 'archives']);

    const backups = report.namespaces.find((ns) => ns.namespace === 'backups')!;
    expect(backups.exists).toBe(true);
    expect(backups.fileCount).toBe(2);
    expect(backups.totalBytes).toBe(41);
    expect(backups.entries[0].name).toBe('big.json');
    expect(backups.entries.find((entry) => entry.name === 'nested')?.kind).toBe('directory');

    const archives = report.namespaces.find((ns) => ns.namespace === 'archives')!;
    expect(archives.exists).toBe(false);
    expect(archives.fileCount).toBe(0);

    const tmp = report.namespaces.find((ns) => ns.namespace === 'tmp')!;
    expect(tmp.fileCount).toBe(1);
    expect(report.totalFiles).toBe(backups.fileCount + tmp.fileCount);
    expect(report.totalBytes).toBeGreaterThanOrEqual(41);
    expect(report.inspectedAtIso).toBeTruthy();

    setOpfsRootResolverForTest(null);
    resetOpfsProbesForTests();
    const unsupported = await inspectOpfsNamespaces();
    expect(unsupported.supported).toBe(false);
    expect(unsupported.totalFiles).toBe(0);
    expect(unsupported.namespaces.every((ns) => ns.exists === false)).toBe(true);
  });
});
