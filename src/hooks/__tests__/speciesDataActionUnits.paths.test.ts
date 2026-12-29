// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import { afterEach, describe, expect, it } from 'vitest';
import {
  makeAnimal,
  makeEmptySnapshot,
  makeSpeciesProfile,
} from '../../domain/__tests__/testFixtures';
import type { AnimalPhoto, PedigreeGenerationDepth, WorkspaceSnapshot } from '../../domain/models';
import { buildSampleDataForSpecies } from '../../domain/sampleData';
import type { SyncConflictEntry, SyncOperation } from '../../domain/syncOutbox';
import {
  appendSyncConflictsToIdb,
  deleteSyncConflictsFromIdb,
  loadAllSyncConflictsFromIdb,
  replaceSyncOperationsInIdb,
} from '../../storage/localSyncChannels';
import { BoundedPhotoDataCache } from '../../storage/photoHydration';
import {
  addSampleDataForSpeciesAction,
  seedAllPredefinedSpeciesAction,
} from '../workspaceStore/speciesSampleActionUnits';
import {
  clearSelectionForRemovedAnimals,
  clearedParentLinksSentence,
  completeGettingStartedAction,
  forgetRemovedPhotos,
  writePurgedSnapshot,
} from '../workspaceStore/speciesDataActionUnits';
import type { SpeciesDataActionsDeps } from '../workspaceStore/speciesDataTypes';
import type { WorkspaceRoute } from '../workspaceStore/workspaceRoutes';

interface Recorded {
  notifications: string[];
  failures: Array<{ action: string; error: unknown }>;
  backups: WorkspaceSnapshot[];
  replaced: WorkspaceSnapshot[];
  reloads: number;
  selectedAnimalId: string | null;
  pedigreeAnimalId: string | null;
  outboxOps: SyncOperation[];
  activeSpeciesNames: string[];
  routes: WorkspaceRoute[];
  generations: PedigreeGenerationDepth[];
}

function recordedState(): Recorded {
  return {
    notifications: [],
    failures: [],
    backups: [],
    replaced: [],
    reloads: 0,
    selectedAnimalId: null,
    pedigreeAnimalId: null,
    outboxOps: [],
    activeSpeciesNames: [],
    routes: [],
    generations: [],
  };
}

function makeDeps(
  snapshot: WorkspaceSnapshot | null,
  recorded: Recorded,
  options: { failReplace?: boolean; replaceError?: unknown } = {}
): SpeciesDataActionsDeps {
  return {
    enqueueStoreMutation: (task) => task(),
    snapshotRef: { current: snapshot },
    deviceId: 'device-test',
    nextEntityRev: (_id, rev) => (rev ?? 0) + 1,
    allocateNextLogicalCounter: () => 1,
    nowIsoUtc: () => '2026-11-30T00:00:00.000Z',
    recordOutboxOps: async (ops) => {
      recorded.outboxOps.push(...ops);
    },
    reloadFromAdapter: async () => {
      recorded.reloads += 1;
    },
    notify: (message) => recorded.notifications.push(message),
    reportPersistenceFailure: (action, error) =>
      recorded.failures.push({ action, error }),
    adapterRef: {
      current: {
        replaceSnapshot: async (next) => {
          if (options.replaceError) throw options.replaceError;
          if (options.failReplace) throw new Error('adapter refused');
          recorded.replaced.push(next);
        },
      },
    },
    snapshot,
    saveSafetyRollingBackup: async (target) => {
      recorded.backups.push(target);
    },
    photoCacheRef: { current: null } as unknown as SpeciesDataActionsDeps['photoCacheRef'],
    selectedAnimalId: recorded.selectedAnimalId,
    pedigreeAnimalId: recorded.pedigreeAnimalId,
    setSelectedAnimalId: (id) => {
      recorded.selectedAnimalId = id;
    },
    setPedigreeAnimalId: (id) => {
      recorded.pedigreeAnimalId = id;
    },
    clearLocalSyncAndBackupReminderState: async () => {},
    hydrateSnapshotForExport: async (target) => target!,
    recordBackupExport: async () => {},
    setPedigreeGenerations: (depth) => {
      recorded.generations.push(depth);
    },
    setActiveSpeciesName: (name) => {
      recorded.activeSpeciesNames.push(name);
    },
    setRoute: (route) => {
      recorded.routes.push(route);
    },
  };
}

afterEach(async () => {
  window.history.replaceState({}, '', '/');
  await replaceSyncOperationsInIdb([]);
  const leftovers = await loadAllSyncConflictsFromIdb();
  if (leftovers.length > 0) {
    await deleteSyncConflictsFromIdb(leftovers.map((conflict) => conflict.conflict_id));
  }
});

describe('sample-load settings paths', () => {
  it('keeps keeper ignored tasks and removes the loaded sample task ids', async () => {
    const seedTaskId = buildSampleDataForSpecies('Rabbit')!.tasks[0].id;
    const snapshot = makeEmptySnapshot({
      settings: {
        ...makeEmptySnapshot().settings,
        ignoredTaskIds: [seedTaskId, 'keeper-task'],
        dismissedTaskGroupKeys: { rabbit: 'dismissed', other: 'keep' },
      },
    });
    const recorded = recordedState();
    const deps = makeDeps(snapshot, recorded);

    await addSampleDataForSpeciesAction(deps, ['Rabbit']);

    const next = recorded.replaced.at(-1)!;
    expect(next.settings.ignoredTaskIds).toEqual(['keeper-task']);
    expect(next.settings.dismissedTaskGroupKeys).toEqual({ other: 'keep' });
    expect(recorded.backups).toHaveLength(0);
  });

  it('filters sample ignored tasks for an all-species load and clears dismissed groups', async () => {
    const snapshot = makeEmptySnapshot({
      speciesProfiles: [makeSpeciesProfile('Rabbit')],
      settings: {
        ...makeEmptySnapshot().settings,
        ignoredTaskIds: ['seed-rabbit-1', 'keeper-task'],
        dismissedTaskGroupKeys: { rabbit: 'dismissed' },
      },
    });
    const recorded = recordedState();
    const deps = makeDeps(snapshot, recorded);

    await seedAllPredefinedSpeciesAction(deps);

    const next = recorded.replaced.at(-1)!;
    expect(next.settings.ignoredTaskIds).toEqual(['keeper-task']);
    expect(next.settings.dismissedTaskGroupKeys).toEqual({});
  });
});

describe('Getting Started completion paths', () => {
  it('returns failed with no snapshot and reads a pending deep-link route', async () => {
    const recorded = recordedState();
    const nullDeps = makeDeps(null, recorded);
    await expect(
      completeGettingStartedAction(nullDeps, {
        workspaceName: 'No Workspace',
        speciesNames: ['Rabbit'],
        mode: 'empty',
      })
    ).resolves.toBe('failed');

    window.history.replaceState({ pendingSetupRoute: 'breeding' }, '', '/');
    const deps = makeDeps(makeEmptySnapshot(), recorded);
    await expect(
      completeGettingStartedAction(deps, {
        workspaceName: 'Pending Route',
        speciesNames: ['Rabbit'],
        mode: 'empty',
      })
    ).resolves.toBe('saved');
    expect(recorded.routes).toEqual(['breeding']);
    expect(window.history.state.pendingSetupRoute).toBeNull();
  });

  it('announces import mode without selecting a species', async () => {
    const recorded = recordedState();
    const deps = makeDeps(makeEmptySnapshot(), recorded);

    await expect(
      completeGettingStartedAction(deps, {
        workspaceName: 'Import Ready',
        speciesNames: ['Rabbit'],
        mode: 'import',
      })
    ).resolves.toBe('saved');

    expect(recorded.activeSpeciesNames).toEqual([]);
    expect(recorded.notifications).toEqual([
      'Workspace ready. Choose a file or platform to import your records.',
    ]);
  });

  it('backs up keeper records before a sample-mode completion and keeps them', async () => {
    const snapshot = makeEmptySnapshot({
      speciesProfiles: [makeSpeciesProfile('Rabbit')],
      animals: [makeAnimal('rabbit-real-1', { species: 'Rabbit', name: 'Real Rabbit' })],
    });
    const recorded = recordedState();
    const deps = makeDeps(snapshot, recorded);

    await expect(
      completeGettingStartedAction(deps, {
        workspaceName: 'Sample Choice',
        speciesNames: ['Rabbit'],
        mode: 'sample',
      })
    ).resolves.toBe('saved');

    expect(recorded.backups).toEqual([snapshot]);
    expect(recorded.replaced.at(-1)!.animals.some((a) => a.id === 'rabbit-real-1')).toBe(true);
    expect(recorded.notifications).toEqual([]);
    expect(recorded.activeSpeciesNames).toEqual(['Rabbit']);
  });

  it('returns storage-full when the setup write reports a full quota', async () => {
    const recorded = recordedState();
    const deps = makeDeps(makeEmptySnapshot(), recorded, {
      replaceError: Object.assign(new Error('QuotaExceededError'), {
        name: 'QuotaExceededError',
      }),
    });

    await expect(
      completeGettingStartedAction(deps, {
        workspaceName: 'Full Disk',
        speciesNames: ['Rabbit'],
        mode: 'empty',
      })
    ).resolves.toBe('storage-full');
    expect(recorded.failures.map((failure) => failure.action)).toEqual([
      'finish workspace setup',
    ]);
  });

  it('keeps the current default species when no species profiles are chosen', async () => {
    const base = makeEmptySnapshot();
    const snapshot = makeEmptySnapshot({
      speciesProfiles: [],
      settings: {
        ...base.settings,
        defaultSpecies: 'Sheep',
      },
    });
    const recorded = recordedState();
    const deps = makeDeps(snapshot, recorded);

    await expect(
      completeGettingStartedAction(deps, {
        workspaceName: '',
        speciesNames: [],
        mode: 'sample',
      })
    ).resolves.toBe('saved');

    const next = recorded.replaced.at(-1)!;
    expect(next.speciesProfiles).toEqual([]);
    expect(next.settings.defaultSpecies).toBe('Sheep');
    expect(recorded.backups).toHaveLength(0);
    expect(recorded.activeSpeciesNames).toEqual([]);
  });
});

describe('purge cleanup paths', () => {
  it('clears only selected and pedigree ids that are in the removed set', () => {
    const recorded = recordedState();
    recorded.selectedAnimalId = 'a1';
    recorded.pedigreeAnimalId = 'p1';
    const deps = makeDeps(makeEmptySnapshot(), recorded);

    clearSelectionForRemovedAnimals(deps, new Set(['a1', 'p1']));
    expect(recorded.selectedAnimalId).toBeNull();
    expect(recorded.pedigreeAnimalId).toBeNull();

    recorded.selectedAnimalId = 'keep-animal';
    recorded.pedigreeAnimalId = 'keep-pedigree';
    deps.selectedAnimalId = 'keep-animal';
    deps.pedigreeAnimalId = 'keep-pedigree';
    clearSelectionForRemovedAnimals(deps, new Set(['a1']));
    expect(recorded.selectedAnimalId).toBe('keep-animal');
    expect(recorded.pedigreeAnimalId).toBe('keep-pedigree');

    recorded.selectedAnimalId = null;
    recorded.pedigreeAnimalId = null;
    deps.selectedAnimalId = null;
    deps.pedigreeAnimalId = null;
    clearSelectionForRemovedAnimals(deps, new Set(['a1']));
    expect(recorded.selectedAnimalId).toBeNull();
    expect(recorded.pedigreeAnimalId).toBeNull();
  });

  it('skips outbox reconciliation when the purge leaves the snapshot unchanged', async () => {
    const snapshot = makeEmptySnapshot({
      animals: [makeAnimal('rabbit-real-1', { species: 'Rabbit' })],
    });
    const recorded = recordedState();
    const deps = makeDeps(snapshot, recorded);

    await writePurgedSnapshot(
      deps,
      snapshot,
      { nextSnapshot: snapshot, removedAnimalIds: new Set() },
      'Nothing changed.',
      'no-op purge'
    );

    expect(recorded.replaced).toEqual([snapshot]);
    expect(recorded.reloads).toBe(1);
    expect(recorded.outboxOps).toEqual([]);
    expect(recorded.failures).toEqual([]);
  });

  it('prunes conflicts that mention only removed ids across arrays, objects and entity ids', async () => {
    const conflictBase = {
      entity_type: 'animal' as const,
      entity_label: 'Animal',
      field_name: 'sireId',
      winning_device_id: 'device-a',
      winning_timestamp: '2026-01-01T00:00:00.000Z',
      losing_device_id: 'device-b',
      losing_timestamp: '2026-01-01T00:00:00.000Z',
      detected_at: '2026-01-01T00:00:00.000Z',
      resolved: false,
    };
    const conflicts: SyncConflictEntry[] = [
      {
        ...conflictBase,
        conflict_id: 'nested-array-removed',
        entity_uuid: 'other-array',
        winning_value: ['seed-rabbit-1'],
        losing_value: '',
      },
      {
        ...conflictBase,
        conflict_id: 'nested-object-removed',
        entity_uuid: 'other-object',
        winning_value: { nested: [{ ref: 'seed-rabbit-1' }] },
        losing_value: null,
      },
      {
        ...conflictBase,
        conflict_id: 'losing-removed',
        entity_uuid: 'other-losing',
        winning_value: '',
        losing_value: 'seed-rabbit-1',
      },
      {
        ...conflictBase,
        conflict_id: 'entity-removed',
        entity_uuid: 'seed-rabbit-1',
        winning_value: '',
        losing_value: '',
      },
      {
        ...conflictBase,
        conflict_id: 'number-and-null-kept',
        entity_uuid: 'other-unrelated',
        winning_value: 42,
        losing_value: null,
      },
      {
        ...conflictBase,
        conflict_id: 'kept-record-mentioned',
        entity_uuid: 'rabbit-real-1',
        winning_value: 'seed-rabbit-1',
        losing_value: { ref: 'rabbit-real-1' },
      },
    ];
    await appendSyncConflictsToIdb(conflicts);

    const snapshot = makeEmptySnapshot({
      animals: [
        makeAnimal('seed-rabbit-1', { species: 'Rabbit', name: 'Sample' }),
        makeAnimal('rabbit-real-1', { species: 'Rabbit', name: 'Real' }),
      ],
    });
    const next = makeEmptySnapshot({
      animals: [makeAnimal('rabbit-real-1', { species: 'Rabbit', name: 'Real' })],
    });
    const recorded = recordedState();
    const deps = makeDeps(snapshot, recorded);

    await writePurgedSnapshot(
      deps,
      snapshot,
      { nextSnapshot: next, removedAnimalIds: new Set(['seed-rabbit-1']) },
      'Purged sample rabbit.',
      'purge sample rabbit'
    );

    expect(recorded.failures).toEqual([]);
    expect(recorded.outboxOps.some((op) => op.entity_uuid === 'seed-rabbit-1')).toBe(true);

    const remaining = await loadAllSyncConflictsFromIdb();
    expect(remaining.map((conflict) => conflict.conflict_id).sort()).toEqual([
      'kept-record-mentioned',
      'number-and-null-kept',
    ]);
  });

  it('forgets photos absent from the replacement and handles missing photo arrays', () => {
    const cache = new BoundedPhotoDataCache(4, 1024 * 1024);
    cache.set('keep-photo', 'data:image/webp;base64,KEEP');
    cache.set('gone-photo', 'data:image/webp;base64,GONE');
    const recorded = recordedState();
    const deps = makeDeps(makeEmptySnapshot(), recorded);
    deps.photoCacheRef = { current: cache };
    const previous = makeEmptySnapshot({
      animalPhotos: [
        { id: 'keep-photo' } as unknown as AnimalPhoto,
        { id: 'gone-photo' } as unknown as AnimalPhoto,
      ],
    });
    const next = makeEmptySnapshot({
      animalPhotos: [{ id: 'keep-photo' } as unknown as AnimalPhoto],
    });

    forgetRemovedPhotos(deps, previous, next);
    expect(cache.get('keep-photo')).toBe('data:image/webp;base64,KEEP');
    expect(cache.get('gone-photo')).toBeUndefined();

    const withoutPhotos = {
      ...makeEmptySnapshot(),
      animalPhotos: undefined,
    } as unknown as WorkspaceSnapshot;
    forgetRemovedPhotos(deps, withoutPhotos, withoutPhotos);
    expect(cache.get('keep-photo')).toBe('data:image/webp;base64,KEEP');
  });

  it('reports parent-link sentence singular, plural and zero forms', () => {
    expect(clearedParentLinksSentence(0)).toBe('');
    expect(clearedParentLinksSentence(1)).toBe(
      ' Cleared 1 sample parent link on real animals.'
    );
    expect(clearedParentLinksSentence(2)).toBe(
      ' Cleared 2 sample parent links on real animals.'
    );
  });
});
