/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Two-tab handoff rows HANDOFF-9 and HANDOFF-10. A stale open animal form must not
 * put an offloaded rabbit back in the active herd, and must not write over a fresh restore.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Red-first regression tests for the two handoff findings on 2026-12-21:
 * - HANDOFF-9: tab B marks Maple Kit Sold and offloads it after tab A opened the edit form; tab A's
 *   stale save is refused, the offloaded copy stays `Maple Kit · Sold`, and All Records stays at 3.
 * - HANDOFF-10: tab B restores a backup after tab A opened the edit form; tab A's stale save is
 *   refused and the restored Willow Doe stays in the herd.
 */
import { describe, expect, it, vi } from 'vitest';
import type { Animal, WorkspaceSnapshot } from '../../domain/models';
import { makeAnimal, makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import { buildColdStoreBundle, type ColdStoreIndexEntry } from '../../domain/backupVault';
import { ConcurrentEditConflictError, type AnimalSaveDraft } from '../../domain/animalConflicts';
import { saveAnimalAction, type AnimalsCrudDeps } from '../workspaceStore/useAnimalsCrud';
import { offloadAnimalsToColdStoreUnqueued } from '../workspaceStore/useOpfsColdOffload';
import { installImportedSnapshot } from '../workspaceStore/backupImportController';

const T1 = '2026-12-21T10:00:00.000Z';
const T2 = '2026-12-21T10:00:01.000Z';
const T3 = '2026-12-21T10:00:02.000Z';
const STALE_SENTENCE =
  'This animal changed in another tab. Reload it to see the saved copy.';

const clone = <T,>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

function seedSnapshot(): WorkspaceSnapshot {
  const alder = makeAnimal('alder-buck', {
    name: 'Alder Buck',
    tattoo: 'AB-001',
    sex: 'Male',
    status: 'Active',
    createdAt: T1,
    updatedAt: T1,
  });
  const willow = makeAnimal('willow-doe', {
    name: 'Willow Doe',
    tattoo: 'WD-002',
    sex: 'Female',
    status: 'Active',
    createdAt: T1,
    updatedAt: T1,
  });
  const maple = makeAnimal('maple-kit', {
    name: 'Maple Kit',
    tattoo: 'MK-003',
    sex: 'Female',
    status: 'Active',
    sireId: alder.id,
    damId: willow.id,
    createdAt: T1,
    updatedAt: T1,
  });
  return makeEmptySnapshot({ animals: [alder, willow, maple] });
}

function makeDevice(seed: WorkspaceSnapshot) {
  let snapshot = clone(seed);
  const coldEntries: ColdStoreIndexEntry[] = [];
  return {
    snapshot(): WorkspaceSnapshot {
      return clone(snapshot);
    },
    replaceSnapshot(next: WorkspaceSnapshot): void {
      snapshot = clone(next);
    },
    upsertAnimal(row: Animal): void {
      const index = snapshot.animals.findIndex((a) => a.id === row.id);
      if (index >= 0) snapshot.animals[index] = clone(row);
      else snapshot.animals.push(clone(row));
    },
    recordColdEntry(entry: ColdStoreIndexEntry): void {
      coldEntries.push(clone(entry));
    },
    coldEntries(): ColdStoreIndexEntry[] {
      return clone(coldEntries);
    },
    /** All Records = rows in the active snapshot plus rows packed in offloaded bundles. */
    allRecordsCount(): number {
      return (
        snapshot.animals.length +
        coldEntries.reduce((total, entry) => total + entry.animals.length, 0)
      );
    },
  };
}

type Device = ReturnType<typeof makeDevice>;

function makeTab(device: Device, nowIsoUtc: () => string) {
  let loaded = device.snapshot();
  const snapshotRef = { current: loaded };
  const notify = vi.fn();
  const reportPersistenceFailure = vi.fn();

  const syncFromDevice = async (): Promise<boolean> => {
    const latest = device.snapshot();
    if (JSON.stringify(latest) === JSON.stringify(loaded)) return false;
    loaded = latest;
    snapshotRef.current = clone(latest);
    return true;
  };

  const deps: AnimalsCrudDeps = {
    enqueueStoreMutation: async (task) => task(),
    snapshotRef,
    fallbackSnapshot: null,
    adapter: {
      saveAnimal: async (row) => {
        device.upsertAnimal(row);
      },
      saveAnimalPhotosBatch: async () => undefined,
      saveAnimalsBatch: async () => undefined,
      saveBreeding: async () => undefined,
      deleteAnimalsBatch: async () => undefined,
      replaceAnimalsWithStubsBatch: vi.fn(async () => {}),
      syncFromPersistedStorageIfStale: syncFromDevice,
    },
    deviceId: 'device-1',
    nextEntityRev: (_id, rev) => (rev ?? 0) + 1,
    allocateNextLogicalCounter: () => 1,
    nowIsoUtc,
    recordOutboxOps: async () => undefined,
    reloadFromAdapter: async () => {
      loaded = device.snapshot();
      snapshotRef.current = clone(loaded);
    },
    reloadFromAdapterSilently: async () => {
      loaded = device.snapshot();
      snapshotRef.current = clone(loaded);
    },
    notify,
    reportPersistenceFailure,
    rememberPhoto: vi.fn(),
    forgetPhoto: vi.fn(),
    saveSafetyRollingBackup: async () => undefined,
    selectedAnimalId: null,
    pedigreeAnimalId: null,
    clearSelectedAnimal: vi.fn(),
    clearPedigreeAnimal: vi.fn(),
    isOpfsSupported: () => true,
    getOffloadAnimals: () => null,
  };

  return { deps, snapshotRef, notify, reportPersistenceFailure };
}

describe('HANDOFF-9 and HANDOFF-10 — stale open animal form in a second tab', () => {
  it('HANDOFF-9 refuses a stale save after another tab sells and offloads Maple Kit; the offloaded copy stays Sold and All Records stays 3', async () => {
    const device = makeDevice(seedSnapshot());
    const tabA = makeTab(device, () => T2);
    const tabB = makeTab(device, () => T3);
    const openedInA = device.snapshot().animals.find((a) => a.id === 'maple-kit')!;
    const openedInB = device.snapshot().animals.find((a) => a.id === 'maple-kit')!;

    // B marks Maple Kit Sold and saves it.
    await saveAnimalAction(tabB.deps, {
      ...openedInB,
      status: 'Sold',
      _concurrentBase: openedInB,
    } as AnimalSaveDraft);

    // B offloads the sold rabbit out of the active herd into the cold store.
    const offloadDeps = {
      notify: vi.fn(),
      reportPersistenceFailure: vi.fn(),
      snapshotRef: tabB.snapshotRef,
      loadFreshSnapshot: async () => device.snapshot(),
      hydrateSnapshotForExport: async (s: WorkspaceSnapshot) => s,
      replaceSnapshot: async (next: WorkspaceSnapshot) => device.replaceSnapshot(next),
      clearPhotoCache: vi.fn(),
      selectedAnimalId: null,
      pedigreeAnimalId: null,
      clearSelectedAnimal: vi.fn(),
      clearPedigreeAnimal: vi.fn(),
      reloadFromAdapter: tabB.deps.reloadFromAdapter,
      enqueueStoreMutation: async <T,>(task: () => Promise<T>) => task(),
      buildColdBundle: buildColdStoreBundle,
      storage: {
        isOpfsSupported: () => true,
        saveOpfsColdBundle: async (entry: ColdStoreIndexEntry) => {
          device.recordColdEntry(entry);
          return entry;
        },
      },
    };
    const offloaded = await offloadAnimalsToColdStoreUnqueued(offloadDeps, ['maple-kit']);
    expect(offloaded).not.toBeNull();
    expect(device.allRecordsCount()).toBe(3);
    expect(device.coldEntries()[0].animals).toHaveLength(1);
    expect(
      `${device.coldEntries()[0].animals[0].name} · ${device.coldEntries()[0].animals[0].status}`
    ).toBe('Maple Kit · Sold');

    // A saves the stale open form. It must be refused, not bring Maple Kit back Active.
    const staleDraft = {
      ...openedInA,
      name: 'Maple Unsaved A',
      _concurrentBase: openedInA,
    } as AnimalSaveDraft;
    await expect(saveAnimalAction(tabA.deps, staleDraft)).rejects.toMatchObject({
      name: 'ConcurrentEditConflictError',
      message: STALE_SENTENCE,
    });

    // The offloaded copy stays `Maple Kit · Sold`, and All Records stays 3 (2 active + 1 offloaded).
    expect(device.coldEntries()).toHaveLength(1);
    expect(device.coldEntries()[0].animals).toHaveLength(1);
    expect(
      `${device.coldEntries()[0].animals[0].name} · ${device.coldEntries()[0].animals[0].status}`
    ).toBe('Maple Kit · Sold');
    expect(device.snapshot().animals.some((a) => a.id === 'maple-kit')).toBe(false);
    expect(device.allRecordsCount()).toBe(3);
    expect(tabA.reportPersistenceFailure).not.toHaveBeenCalled();
  });

  it('HANDOFF-10 refuses a stale save after another tab restores the workspace; the restored Willow Doe stays', async () => {
    const original = seedSnapshot();
    const device = makeDevice(original);
    const tabA = makeTab(device, () => T2);
    const tabB = makeTab(device, () => T3);
    const openedInA = device.snapshot().animals.find((a) => a.id === 'willow-doe')!;

    // B restores the full backup (same data as before the restore).
    const restorePorts = {
      snapshotRef: tabB.snapshotRef,
      saveSafetyRollingBackup: async () => undefined,
      clearPhotoCache: vi.fn(),
      replaceSnapshot: async (next: WorkspaceSnapshot) => device.replaceSnapshot(next),
      clearLocalSyncAndBackupReminderState: async () => undefined,
      clearWipedRecoveryContext: vi.fn(),
      reloadFromAdapter: tabB.deps.reloadFromAdapter,
      setImportConflictAlert: vi.fn(),
      logDiagnosticEvent: vi.fn(),
    };
    const installed = await installImportedSnapshot(restorePorts, {
      mode: 'replace',
      incoming: clone(original),
      safetyNote: 'Pre-test restore safety snapshot',
      restore: { fileName: 'full-backup.json', format: 'json' },
    });
    expect(installed).not.toBeNull();
    expect(device.snapshot().settings.lastRestoreMeta?.restoredAtIso).toBeTruthy();

    // A saves the stale open form over the restored workspace. It must be refused.
    const staleDraft = {
      ...openedInA,
      name: 'Willow Unsaved A',
      _concurrentBase: openedInA,
    } as AnimalSaveDraft;
    const staleSave = saveAnimalAction(tabA.deps, staleDraft);
    await expect(staleSave).rejects.toBeInstanceOf(ConcurrentEditConflictError);
    await expect(staleSave).rejects.toMatchObject({
      message: STALE_SENTENCE,
      reloadOnly: true,
    });

    const willow = device.snapshot().animals.find((a) => a.id === 'willow-doe');
    expect(willow?.name).toBe('Willow Doe');
    expect(device.snapshot().animals).toHaveLength(3);
    expect(device.allRecordsCount()).toBe(3);
    expect(tabA.reportPersistenceFailure).not.toHaveBeenCalled();
  });

  it('allows a save from a form opened after the restore', async () => {
    const original = seedSnapshot();
    const device = makeDevice(original);
    const restoredAt = '2026-12-21T12:00:00.000Z';
    device.replaceSnapshot({
      ...device.snapshot(),
      settings: {
        ...device.snapshot().settings,
        lastRestoreMeta: { restoredAtIso: restoredAt, fileName: 'full-backup.json', format: 'json' },
      },
    });
    const tabA = makeTab(device, () => T2);
    const openedAfterRestore = {
      ...device.snapshot().animals.find((a) => a.id === 'willow-doe')!,
      _openedAtRestoreIso: restoredAt,
    };

    await saveAnimalAction(tabA.deps, {
      ...openedAfterRestore,
      name: 'Willow After Restore',
      _concurrentBase: openedAfterRestore,
    } as AnimalSaveDraft);

    expect(device.snapshot().animals.find((a) => a.id === 'willow-doe')?.name).toBe(
      'Willow After Restore'
    );
  });
});
