import { describe, expect, it } from 'vitest';
import type { SyncOperation } from '../../domain/syncOutbox';
import type { Animal, WorkspaceSnapshot } from '../../domain/models';
import { makeAnimal, makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import {
  assignAnimalToCageAction,
  ignoreAnimalConflictsAction,
  restoreAnimalConflictAlertAction,
  type EntityAdaptersStoragePort,
  type EntityWriteDeps,
} from '../workspaceStore/useEntityAdapters';

const TS = '2026-01-16T00:00:00.000Z';

/** A female parent named as a sire, so `parent_sex_mismatch` stays active alongside a duplicate tattoo. */
function femaleSire(): Animal {
  return makeAnimal('dam-1', { name: 'dam-1', tattoo: 'DAM1', sex: 'Female' });
}

function snapshotWithAnimals(animals: Animal[]): WorkspaceSnapshot {
  return { ...makeEmptySnapshot(), animals };
}

function createDeps(snapshot: WorkspaceSnapshot | null) {
  const savedAnimals: Animal[] = [];
  const outbox: SyncOperation[][] = [];
  const reloads: string[] = [];
  const notices: string[] = [];
  const failures: Array<[string, unknown]> = [];
  const queue: string[] = [];

  const adapter: EntityAdaptersStoragePort = {
    saveAnimal: async (animal) => {
      savedAnimals.push(animal);
    },
    saveAnimalPhotosBatch: async () => {},
    saveAnimalsBatch: async () => {},
    saveBreeding: async () => {},
    deleteAnimalsBatch: async () => {},
    replaceAnimalsWithStubsBatch: async () => {},
    saveAnimalPhoto: async () => {},
    deleteAnimalPhoto: async () => {},
    saveCage: async () => {},
    deleteCage: async () => {},
  };

  const deps: EntityWriteDeps = {
    enqueueStoreMutation: async (task) => {
      queue.push('enter');
      const result = await task();
      queue.push('exit');
      return result;
    },
    snapshotRef: { current: snapshot },
    deviceId: 'device-1',
    nextEntityRev: (_entityUuid, currentRev) => (currentRev ?? 0) + 1,
    allocateNextLogicalCounter: () => 7,
    nowIsoUtc: () => TS,
    recordOutboxOps: async (ops) => {
      outbox.push(ops);
    },
    reloadFromAdapter: async () => {
      reloads.push('reload');
    },
    notify: (message) => notices.push(message),
    reportPersistenceFailure: (action, error) => failures.push([action, error]),
    adapterRef: { current: adapter },
    snapshot,
  };

  return { deps, savedAnimals, outbox, reloads, notices, failures, queue };
}

describe('ignoreAnimalConflictsAction', () => {
  it('merges the acknowledged kind into ignoredConflicts and clears attention when nothing is left', async () => {
    const first = makeAnimal('a1', { name: 'a1', tattoo: 'DUP', needsAttention: true });
    const second = makeAnimal('a2', { name: 'a2', tattoo: 'DUP', needsAttention: true });
    const { deps, savedAnimals, outbox, reloads, notices } = createDeps(
      snapshotWithAnimals([first, second])
    );

    await ignoreAnimalConflictsAction(deps, 'a1', ['duplicate_tattoo']);

    expect(savedAnimals).toHaveLength(1);
    expect(savedAnimals[0]).toMatchObject({
      id: 'a1',
      ignoredConflicts: ['duplicate_tattoo'],
      needsAttention: false,
      _rev: (first._rev ?? 0) + 1,
      updatedAt: TS,
    });
    expect(outbox[0]?.length ?? 0).toBeGreaterThan(0);
    expect(reloads).toEqual(['reload']);
    expect(notices[0]).toContain('Conflict alert ignored for a1');
  });

  it('keeps the attention flag when another conflict kind is still active', async () => {
    const parent = femaleSire();
    const first = makeAnimal('a1', {
      name: 'a1',
      tattoo: 'DUP',
      sireId: parent.id,
      needsAttention: true,
    });
    const second = makeAnimal('a2', { name: 'a2', tattoo: 'DUP' });
    const { deps, savedAnimals, notices } = createDeps(
      snapshotWithAnimals([first, second, parent])
    );

    await ignoreAnimalConflictsAction(deps, 'a1', ['duplicate_tattoo']);

    expect(savedAnimals[0]?.needsAttention).toBe(true);
    expect(notices[0]).toContain('soft warning remains visible');
  });

  it('does nothing for an empty kind list or an unknown animal', async () => {
    const { deps, savedAnimals, queue, notices } = createDeps(
      snapshotWithAnimals([makeAnimal('a1', { name: 'a1', tattoo: 'DUP' })])
    );

    await ignoreAnimalConflictsAction(deps, 'a1', []);
    expect(queue).toEqual([]);

    await ignoreAnimalConflictsAction(deps, 'missing', ['duplicate_tattoo']);
    expect(savedAnimals).toEqual([]);
    expect(notices).toEqual([]);
  });

  it('reports a failed animal write instead of claiming the conflict was ignored', async () => {
    const first = makeAnimal('a1', { name: 'a1', tattoo: 'DUP', needsAttention: true });
    const { deps, reloads, notices, failures } = createDeps(snapshotWithAnimals([first]));
    deps.adapterRef.current = {
      ...(deps.adapterRef.current as EntityAdaptersStoragePort),
      saveAnimal: async () => {
        throw new Error('disk full');
      },
    };

    await ignoreAnimalConflictsAction(deps, 'a1', ['duplicate_tattoo']);

    expect(notices).toEqual([]);
    expect(reloads).toEqual([]);
    expect(failures[0]?.[0]).toBe('ignore conflict for a1');
    expect(failures[0]?.[1]).toBeInstanceOf(Error);
  });

  it('ignoreAnimalConflictsAction reports a persistence failure when the adapter is not ready', async () => {
    const { deps, reloads, notices, failures } = createDeps(
      snapshotWithAnimals([makeAnimal('a1', { name: 'a1', tattoo: 'DUP' })])
    );
    deps.adapterRef.current = null;

    await ignoreAnimalConflictsAction(deps, 'a1', ['duplicate_tattoo']);

    expect(notices).toEqual([]);
    expect(reloads).toEqual([]);
    expect(failures[0]?.[0]).toBe('ignore conflict for a1');
  });
});

describe('restoreAnimalConflictAlertAction', () => {
  it('drops only the given kinds, re-raises attention and toasts', async () => {
    const parent = femaleSire();
    const animal = makeAnimal('a1', {
      name: 'a1',
      tattoo: 'DUP',
      sireId: parent.id,
      ignoredConflicts: ['duplicate_tattoo', 'parent_sex_mismatch'],
      needsAttention: false,
    });
    const peer = makeAnimal('a2', { name: 'a2', tattoo: 'DUP' });
    const { deps, savedAnimals, notices, reloads } = createDeps(
      snapshotWithAnimals([animal, peer, parent])
    );

    await restoreAnimalConflictAlertAction(deps, 'a1', ['duplicate_tattoo']);

    expect(savedAnimals[0]?.ignoredConflicts).toEqual(['parent_sex_mismatch']);
    expect(savedAnimals[0]?.needsAttention).toBe(true);
    expect(notices).toEqual(['Conflict alert re-enabled for a1.']);
    expect(reloads).toEqual(['reload']);
  });

  it('clears every ignored kind when no kinds are passed', async () => {
    const animal = makeAnimal('a1', {
      name: 'a1',
      tattoo: 'DUP',
      ignoredConflicts: ['duplicate_tattoo', 'parent_sex_mismatch'],
      needsAttention: false,
    });
    const { deps, savedAnimals } = createDeps(snapshotWithAnimals([animal]));

    await restoreAnimalConflictAlertAction(deps, 'a1');

    expect(savedAnimals[0]?.ignoredConflicts).toEqual([]);
  });

  it('restoreAnimalConflictAlertAction reports a persistence failure when the adapter is not ready', async () => {
    const { deps, failures, notices } = createDeps(
      snapshotWithAnimals([makeAnimal('a1', { name: 'a1', tattoo: 'DUP' })])
    );
    deps.adapterRef.current = null;

    await restoreAnimalConflictAlertAction(deps, 'a1');

    expect(notices).toEqual([]);
    expect(failures[0]?.[0]).toBe('restore conflict alert for a1');
  });

  it('reports a rejected animal write without toasting a re-enabled alert', async () => {
    const { deps, reloads, notices, failures } = createDeps(
      snapshotWithAnimals([
        makeAnimal('a1', {
          name: 'a1',
          tattoo: 'DUP',
          ignoredConflicts: ['duplicate_tattoo'],
          needsAttention: false,
        }),
      ])
    );
    deps.adapterRef.current = {
      ...(deps.adapterRef.current as EntityAdaptersStoragePort),
      saveAnimal: async () => {
        throw new Error('write refused');
      },
    };

    await restoreAnimalConflictAlertAction(deps, 'a1', ['duplicate_tattoo']);

    expect(notices).toEqual([]);
    expect(reloads).toEqual([]);
    expect(failures[0]?.[0]).toBe('restore conflict alert for a1');
  });
});

describe('assignAnimalToCageAction', () => {
  it('writes the trimmed label as a revisioned animal write and toasts the assignment', async () => {
    const animal = makeAnimal('a1', { name: 'a1', cageLocation: '' });
    const { deps, savedAnimals, outbox, notices } = createDeps(snapshotWithAnimals([animal]));

    const ok = await assignAnimalToCageAction(deps, 'a1', '  Row B  ');

    expect(ok).toBe(true);
    expect(savedAnimals[0]).toMatchObject({
      id: 'a1',
      cageLocation: 'Row B',
      _rev: (animal._rev ?? 0) + 1,
    });
    expect(outbox[0]?.length ?? 0).toBeGreaterThan(0);
    expect(notices).toEqual(['Assigned a1 to Row B.']);
  });

  it('toasts the removal when the label is cleared', async () => {
    const animal = makeAnimal('a1', { name: 'a1', cageLocation: 'Row B' });
    const { deps, notices } = createDeps(snapshotWithAnimals([animal]));

    await assignAnimalToCageAction(deps, 'a1', '   ');

    expect(notices).toEqual(['Removed a1 from cage assignment.']);
  });

  it('skips the write when the label is unchanged', async () => {
    const animal = makeAnimal('a1', { name: 'a1', cageLocation: 'Row B' });
    const { deps, savedAnimals, notices, reloads } = createDeps(snapshotWithAnimals([animal]));

    const ok = await assignAnimalToCageAction(deps, 'a1', 'Row B');

    expect(ok).toBe(true);
    expect(savedAnimals).toEqual([]);
    expect(reloads).toEqual([]);
    expect(notices).toEqual([]);
  });

  it('refuses an offloaded animal and reports a failed write', async () => {
    const offloaded = makeAnimal('a1', { offloadedColdKey: 'archive/a1.zip' });
    const { deps, savedAnimals } = createDeps(snapshotWithAnimals([offloaded]));
    expect(await assignAnimalToCageAction(deps, 'a1', 'Row B')).toBe(false);
    expect(savedAnimals).toEqual([]);

    const normal = makeAnimal('a2', { name: 'a2', cageLocation: '' });
    const second = createDeps(snapshotWithAnimals([normal]));
    second.deps.adapterRef.current = null;
    expect(await assignAnimalToCageAction(second.deps, 'a2', 'Row B')).toBe(false);
    expect(second.failures[0]?.[0]).toBe('assign a2 to cage');
  });

  it('reports a rejected write and does not claim the cage assignment', async () => {
    const animal = makeAnimal('a2', { name: 'a2', cageLocation: '' });
    const { deps, notices, reloads, failures } = createDeps(snapshotWithAnimals([animal]));
    deps.adapterRef.current = {
      ...(deps.adapterRef.current as EntityAdaptersStoragePort),
      saveAnimal: async () => {
        throw new Error('disk full');
      },
    };

    expect(await assignAnimalToCageAction(deps, 'a2', 'Row B')).toBe(false);

    expect(notices).toEqual([]);
    expect(reloads).toEqual([]);
    expect(failures[0]?.[0]).toBe('assign a2 to cage');
  });
});
