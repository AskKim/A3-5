/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Two tabs of the app, one animal, one save in each. The second tab must not
 * replace what the first tab saved without telling the keeper. Two different animals saved in the two
 * tabs must still both survive.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The two-tab save shape, at the store's write path (`saveAnimalAction`). Each tab is its own
 * snapshot plus its own adapter facade over ONE shared device, so a save in one tab is what the other
 * tab's pre-write sync reads.
 *
 * The three cases:
 * 1. A same-animal save in a stale tab is refused, the keeper is told in one sentence, and nothing is
 *    written — the earlier tab's version stays on the device.
 * 2. The editor path (a `_concurrentBase`) still raises its typed conflict and writes nothing.
 * 3. Different animals saved in both tabs both survive, and neither tab's save is refused.
 *
 * The checks fail if the stale-write guard is removed, if it starts blocking a different animal, or
 * if the refusal writes the device anyway.
 */
import { describe, expect, it, vi } from 'vitest';
import {
  ConcurrentEditConflictError,
  STALE_ANIMAL_WRITE_MESSAGE,
  type AnimalSaveDraft,
} from '../../domain/animalConflicts';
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

/** The version a row carries: what both tabs and the device compare. */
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
  let loadedBeforeWrite: Map<string, string> = new Map(loadedVersions);

  const syncFromPersistedStorageIfStale = async (): Promise<boolean> => {
    let moved = false;
    for (const row of device.all()) {
      if (loadedVersions.get(row.id) !== versionOf(row)) moved = true;
      loadedVersions.set(row.id, versionOf(row));
    }
    if (moved) snapshotRef.current = snapshotOf(device.all());
    return moved;
  };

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
      // The tab reads the device before it writes, exactly like the real stale-image sync.
      syncFromPersistedStorageIfStale,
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

  return {
    deps,
    snapshotRef,
    notify,
    reportPersistenceFailure,
    /** The record this tab had when it last loaded, before any write in this test. */
    loadedBeforeWrite: () => (loadedBeforeWrite.get('shared-1') ?? ''),
    rememberLoaded: () => {
      loadedBeforeWrite = new Map(loadedVersions);
    },
  };
}

const draftBase = {
  species: 'Rabbit',
  tattoo: 'SD-1',
  sex: 'Female',
  status: 'Active',
  archived: false,
  notes: '',
} as unknown as AnimalSaveDraft;

describe('two tabs, one animal', () => {
  it('refuses a stale same-animal save, keeps the earlier tab’s version, and tells the keeper', async () => {
    const device = makeDevice([animal()]);
    const tabA = makeTab(device, () => T2);
    const tabB = makeTab(device, () => T3);
    tabA.rememberLoaded();
    tabB.rememberLoaded();

    // Keeper in tab A edits the name and saves it.
    await saveAnimalAction(tabA.deps, {
      ...draftBase,
      id: 'shared-1',
      name: 'Edited In A',
      notes: 'notes from original',
    });
    expect(device.read('shared-1')?.name).toBe('Edited In A');

    // Keeper in tab B, whose tab still holds the record as it loaded it, edits the same animal.
    const typedInB = { ...draftBase, id: 'shared-1', name: 'Edited In B', notes: 'typed in B' };
    const result = await saveAnimalAction(tabB.deps, typedInB as AnimalSaveDraft);

    // The later save does not win in silence.
    expect(result).toBeNull();
    expect(device.read('shared-1')?.name).toBe('Edited In A');
    expect(device.read('shared-1')?.notes).toBe('notes from original');
    // Tab B's typing is kept, and the keeper is told in one sentence.
    expect(typedInB.notes).toBe('typed in B');
    expect(tabB.notify).toHaveBeenCalledWith(STALE_ANIMAL_WRITE_MESSAGE);
    expect(tabB.reportPersistenceFailure).not.toHaveBeenCalled();

    // Tab A's save is untouched, and tab B can reload the newer record and keep working.
    await tabB.deps.adapter.syncFromPersistedStorageIfStale?.();
    await tabB.deps.reloadFromAdapterSilently();
    expect(tabB.snapshotRef.current?.animals.find((a) => a.id === 'shared-1')?.name).toBe(
      'Edited In A'
    );
  });

  it('still raises the editor’s conflict and writes nothing when the same field was typed twice', async () => {
    const device = makeDevice([animal()]);
    const tabA = makeTab(device, () => T2);
    const tabB = makeTab(device, () => T3);
    const openedBase = device.read('shared-1')!;

    await saveAnimalAction(tabA.deps, { ...draftBase, id: 'shared-1', name: 'Edited In A' });

    const attempt = saveAnimalAction(tabB.deps, {
      ...draftBase,
      id: 'shared-1',
      name: 'Edited In B',
      _concurrentBase: openedBase,
    } as AnimalSaveDraft);

    await expect(attempt).rejects.toBeInstanceOf(ConcurrentEditConflictError);
    expect(device.read('shared-1')?.name).toBe('Edited In A');
    expect(device.read('shared-1')?._rev).toBe(2);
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
    expect(tabA.notify).not.toHaveBeenCalledWith(STALE_ANIMAL_WRITE_MESSAGE);
    expect(tabB.notify).not.toHaveBeenCalledWith(STALE_ANIMAL_WRITE_MESSAGE);
  });

  it('does not warn on a normal second save in the same tab', async () => {
    const device = makeDevice([animal()]);
    const tab = makeTab(device, () => T2);
    tab.rememberLoaded();

    await saveAnimalAction(tab.deps, { ...draftBase, id: 'shared-1', name: 'First Save' });
    await saveAnimalAction(tab.deps, { ...draftBase, id: 'shared-1', name: 'Second Save' });

    expect(device.read('shared-1')?.name).toBe('Second Save');
    expect(tab.notify).not.toHaveBeenCalledWith(STALE_ANIMAL_WRITE_MESSAGE);
  });
});
