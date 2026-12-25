/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Two tabs of the app, one animal, one save in each. The second tab must not
 * replace what the first tab saved without telling the keeper. Two different animals saved in the
 * two tabs must still both survive.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The two-tab save shape at the store's write path (`saveAnimalAction`). Each tab is its own
 * snapshot plus its own adapter facade over ONE shared device, so the pre-write sync in the second
 * tab reads what the first tab saved.
 *
 * The checks:
 * 1. The same field typed in both tabs stops the second save and writes nothing — the earlier save
 *    stays on the device and the keeper's draft is untouched.
 * 2. Different fields typed in the two tabs both survive.
 * 3. Two different animals saved in both tabs both survive.
 * 4. The keeper's informed "Overwrite With My Edits" still writes their copy.
 *
 * The checks fail if the base comparison or the conflict is removed, if a refusal writes the device
 * anyway, or if the guard starts blocking a different animal.
 */
import { describe, expect, it, vi } from 'vitest';
import { ConcurrentEditConflictError, type AnimalSaveDraft } from '../../domain/animalConflicts';
import type { Animal, WorkspaceSnapshot } from '../../domain/models';
import { saveAnimalAction, type AnimalsCrudDeps } from '../workspaceStore/useAnimalsCrud';

const T1 = '2026-12-14T10:00:00.000Z';
const T2 = '2026-12-14T10:00:01.000Z';
const T3 = '2026-12-14T10:00:02.000Z';

function animal(over: Partial<Animal> = {}): Animal {
  return {
    id: 'shared-1',
    species: 'Rabbit',
    name: 'Shared Doe',
    tattoo: 'SD-1',
    sex: 'Female',
    status: 'Active',
    archived: false,
    needsAttention: false,
    ignoredConflicts: [],
    notes: 'notes from original',
    genotype: [],
    genotypeRaw: '',
    suspectedCarrierOf: [],
    confirmedCarrierOf: [],
    clearedCarrierOf: [],
    sireId: '',
    damId: '',
    createdAt: T1,
    updatedAt: T1,
    _rev: 1,
    ...over,
  } as Animal;
}

function snapshotOf(animals: Animal[]): WorkspaceSnapshot {
  return { animals, animalPhotos: [], settings: {} } as unknown as WorkspaceSnapshot;
}

function versionOf(row: Animal | undefined): string {
  return row ? `${row._rev ?? 0}|${row.updatedAt ?? ''}` : '';
}

/** One device: the rows every tab reads and writes, like the one saved database image. */
function makeDevice(seed: Animal[]) {
  const rows = new Map(seed.map((row) => [row.id, { ...row }]));
  return {
    read(id: string): Animal | undefined {
      const row = rows.get(id);
      return row ? { ...row } : undefined;
    },
    write(row: Animal) {
      rows.set(row.id, { ...row });
    },
    all(): Animal[] {
      return [...rows.values()].map((row) => ({ ...row }));
    },
  };
}

type Device = ReturnType<typeof makeDevice>;

/** One tab: its own loaded snapshot, its own adapter facade over the shared device. */
function makeTab(device: Device, nowIsoUtc: () => string) {
  const snapshotRef = { current: snapshotOf(device.all()) };
  const notify = vi.fn();
  const reportPersistenceFailure = vi.fn();
  const loadedVersions = new Map(device.all().map((row) => [row.id, versionOf(row)]));

  const deps: AnimalsCrudDeps = {
    enqueueStoreMutation: async (task) => task(),
    snapshotRef,
    fallbackSnapshot: null,
    adapter: {
      saveAnimal: async (row) => {
        device.write(row);
        loadedVersions.set(row.id, versionOf(row));
      },
      saveAnimalPhotosBatch: async () => undefined,
      saveAnimalsBatch: async () => undefined,
      saveBreeding: async () => undefined,
      deleteAnimalsBatch: async () => undefined,
      replaceAnimalsWithStubsBatch: vi.fn(async () => {}),
      // The tab reads the device before it writes, exactly like the real stale-image sync.
      syncFromPersistedStorageIfStale: async () => {
        let moved = false;
        for (const row of device.all()) {
          if (loadedVersions.get(row.id) !== versionOf(row)) moved = true;
          loadedVersions.set(row.id, versionOf(row));
        }
        if (moved) snapshotRef.current = snapshotOf(device.all());
        return moved;
      },
    },
    deviceId: 'device-1',
    nextEntityRev: (_id, rev) => (rev ?? 0) + 1,
    allocateNextLogicalCounter: () => 1,
    nowIsoUtc,
    recordOutboxOps: async () => undefined,
    reloadFromAdapter: async () => {
      snapshotRef.current = snapshotOf(device.all());
    },
    reloadFromAdapterSilently: async () => {
      snapshotRef.current = snapshotOf(device.all());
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
    isOpfsSupported: () => false,
    getOffloadAnimals: () => null,
  };

  return { deps, snapshotRef, notify, reportPersistenceFailure };
}

const draftBase = {
  species: 'Rabbit',
  tattoo: 'SD-1',
  sex: 'Female',
  status: 'Active',
  archived: false,
  notes: 'notes from original',
} as unknown as AnimalSaveDraft;

describe('two tabs, one animal', () => {
  it('stops the second save when the same field was typed in both tabs, and writes nothing', async () => {
    const device = makeDevice([animal()]);
    const tabA = makeTab(device, () => T2);
    const tabB = makeTab(device, () => T3);
    // Both editors opened on the same record, before either save.
    const openedInA = device.read('shared-1')!;
    const openedInB = device.read('shared-1')!;

    // Keeper in tab A renames the animal and saves it. The device now holds version 2.
    await saveAnimalAction(tabA.deps, {
      ...draftBase,
      id: 'shared-1',
      name: 'Edited In A',
      _concurrentBase: openedInA,
    } as AnimalSaveDraft);
    expect(device.read('shared-1')?.name).toBe('Edited In A');

    // Keeper in tab B types a different name and saves from the older copy.
    const typedInB = {
      ...draftBase,
      id: 'shared-1',
      name: 'Edited In B',
      _concurrentBase: openedInB,
    };
    const attempt = saveAnimalAction(tabB.deps, typedInB as AnimalSaveDraft);

    // The later save does not win in silence: it is refused, and nothing is written.
    await expect(attempt).rejects.toBeInstanceOf(ConcurrentEditConflictError);
    await expect(attempt).rejects.toMatchObject({
      conflictingFields: [{ field: 'name', label: 'Name' }],
    });
    expect(device.read('shared-1')?.name).toBe('Edited In A');
    expect(device.read('shared-1')?._rev).toBe(2);
    expect(tabB.reportPersistenceFailure).not.toHaveBeenCalled();
    // Tab B's typing is still in the keeper's draft, and the newer record is what a reload shows.
    expect(typedInB.name).toBe('Edited In B');
    await tabB.deps.adapter.syncFromPersistedStorageIfStale?.();
    expect(tabB.snapshotRef.current?.animals.find((a) => a.id === 'shared-1')?.name).toBe(
      'Edited In A'
    );
  });

  it('reports the remote-only fields a forced overwrite will replace', async () => {
    const device = makeDevice([animal()]);
    const tabA = makeTab(device, () => T2);
    const tabB = makeTab(device, () => T3);
    const opened = device.read('shared-1')!;

    await saveAnimalAction(tabA.deps, {
      ...draftBase,
      id: 'shared-1',
      name: 'Edited In A',
      weightGrams: 1500,
      _concurrentBase: opened,
    } as AnimalSaveDraft);

    const attempt = saveAnimalAction(tabB.deps, {
      ...draftBase,
      id: 'shared-1',
      name: 'Edited In B',
      _concurrentBase: opened,
    } as AnimalSaveDraft);

    await expect(attempt).rejects.toMatchObject({
      conflictingFields: [{ field: 'name', label: 'Name' }],
      mergedRemoteFields: [{ field: 'weightGrams', label: 'Weight' }],
      overwriteFields: [
        { field: 'name', label: 'Name' },
        { field: 'weightGrams', label: 'Weight' },
      ],
    });
    expect(device.read('shared-1')?.weightGrams).toBe(1500);
  });

  it('names the fields the overwrite writes from the candidate, not the merge model', async () => {
    const device = makeDevice([
      animal({ culled: true, cullKind: 'Soft', needsFixLater: true, ignoredConflicts: [] }),
    ]);
    const tabA = makeTab(device, () => T2);
    const tabB = makeTab(device, () => T3);
    const opened = device.read('shared-1')!;

    await saveAnimalAction(tabA.deps, {
      ...draftBase,
      id: 'shared-1',
      name: 'Edited In A',
      weightGrams: 1500,
      culled: true,
      cullKind: 'Hard',
      needsFixLater: true,
      ignoredConflicts: ['duplicate_tattoo'],
      _concurrentBase: opened,
    } as AnimalSaveDraft);
    expect(device.read('shared-1')?.ignoredConflicts).toEqual(['duplicate_tattoo']);

    const attempt = saveAnimalAction(tabB.deps, {
      ...draftBase,
      id: 'shared-1',
      name: 'Edited In B',
      culled: true,
      cullKind: 'Soft',
      _concurrentBase: opened,
    } as AnimalSaveDraft);

    const error = (await attempt.catch((err) => err)) as ConcurrentEditConflictError;
    expect(error).toBeInstanceOf(ConcurrentEditConflictError);
    expect(error.conflictingFields).toEqual([{ field: 'name', label: 'Name' }]);
    expect(error.overwriteFields).toEqual([
      { field: 'name', label: 'Name' },
      { field: 'needsFixLater', label: 'Needs Fix Later' },
      { field: 'weightGrams', label: 'Weight' },
      { field: 'cullKind', label: 'Cull Kind' },
    ]);
  });

  it('keeps both edits when the two tabs changed different fields', async () => {
    const device = makeDevice([animal()]);
    const tabA = makeTab(device, () => T2);
    const tabB = makeTab(device, () => T3);
    const opened = device.read('shared-1')!;

    await saveAnimalAction(tabA.deps, {
      ...draftBase,
      id: 'shared-1',
      name: 'Edited In A',
      _concurrentBase: opened,
    } as AnimalSaveDraft);

    await saveAnimalAction(tabB.deps, {
      ...draftBase,
      id: 'shared-1',
      name: 'Shared Doe',
      notes: 'typed in B',
      _concurrentBase: opened,
    } as AnimalSaveDraft);

    const onDevice = device.read('shared-1');
    expect(onDevice?.name).toBe('Edited In A');
    expect(onDevice?.notes).toBe('typed in B');
    expect(tabB.notify).toHaveBeenCalledWith(
      expect.stringContaining('Merged concurrent updates (Name)')
    );
  });

  it('saves two different animals in both tabs without refusing either', async () => {
    const device = makeDevice([animal()]);
    const tabA = makeTab(device, () => T2);
    const tabB = makeTab(device, () => T3);

    await saveAnimalAction(tabA.deps, { ...draftBase, tattoo: 'A-2', name: 'Added In A' });
    await saveAnimalAction(tabB.deps, { ...draftBase, tattoo: 'B-2', name: 'Added In B' });

    const names = device.all().map((row) => row.name).sort();
    expect(names).toContain('Added In A');
    expect(names).toContain('Added In B');
  });

  it('keeps the first tab’s edit when the second tab saves a whole record in one click', async () => {
    const device = makeDevice([animal()]);
    const tabA = makeTab(device, () => T2);
    const tabB = makeTab(device, () => T3);
    const openedInB = device.read('shared-1')!;

    await saveAnimalAction(tabA.deps, {
      ...draftBase,
      id: 'shared-1',
      name: 'Edited In A',
      _concurrentBase: openedInB,
    } as AnimalSaveDraft);

    // A one-click save: the profile's whole-record button hands the copy this tab has on screen,
    // with no editor base. The other tab's rename must survive it, and the click must land.
    await saveAnimalAction(tabB.deps, {
      ...openedInB,
      needsAttention: false,
    } as AnimalSaveDraft);

    const onDevice = device.read('shared-1');
    expect(onDevice?.name).toBe('Edited In A');
    expect(onDevice?.needsAttention).toBe(false);
    expect(tabB.notify).toHaveBeenCalledWith(
      expect.stringContaining('Merged concurrent updates (Name)')
    );
  });

  it('refuses a one-click save that would overwrite the same field, and says so', async () => {
    const device = makeDevice([animal()]);
    const tabA = makeTab(device, () => T2);
    const tabB = makeTab(device, () => T3);
    const openedInB = device.read('shared-1')!;

    await saveAnimalAction(tabA.deps, {
      ...draftBase,
      id: 'shared-1',
      name: 'Edited In A',
      _concurrentBase: openedInB,
    } as AnimalSaveDraft);

    // The stale tab saves the same field it never saw change, with no dialog to warn in.
    await expect(
      saveAnimalAction(tabB.deps, { ...openedInB, name: 'Edited In B' } as AnimalSaveDraft)
    ).resolves.toBeNull();

    expect(device.read('shared-1')?.name).toBe('Edited In A');
    expect(tabB.notify).toHaveBeenCalledWith(
      'Not saved: another tab changed this record. Reload the page to retry.'
    );
    expect(tabB.reportPersistenceFailure).not.toHaveBeenCalled();
  });

  it('writes the keeper’s own copy when they choose to overwrite', async () => {
    const device = makeDevice([animal()]);
    const tabA = makeTab(device, () => T2);
    const tabB = makeTab(device, () => T3);
    const opened = device.read('shared-1')!;

    await saveAnimalAction(tabA.deps, {
      ...draftBase,
      id: 'shared-1',
      name: 'Edited In A',
      _concurrentBase: opened,
    } as AnimalSaveDraft);

    await saveAnimalAction(tabB.deps, {
      ...draftBase,
      id: 'shared-1',
      name: 'Edited In B',
      _concurrentBase: opened,
      _forceConcurrentOverwrite: true,
    } as AnimalSaveDraft);

    expect(device.read('shared-1')?.name).toBe('Edited In B');
  });
});
