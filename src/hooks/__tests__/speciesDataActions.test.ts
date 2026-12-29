/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The three "delete a species' data" buttons — testing data only, real data
 * only, or everything — plus the all-species seed. They all replace the whole snapshot, so these
 * tests pin exactly which records survive each one.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `useSpeciesDataActions` purge and seed actions, driven through the real pure helpers in
 * `domain/sampleData` with fake store ports.
 *
 * The rows this covers in `handoff-coverage-ratchet`: `seedAllPredefinedSpecies`,
 * `deleteSpeciesNonTestingData` and `deleteAllSpeciesRecords` had no test file naming them.
 *
 * Row 3 of `handoff-error-reporting`: every arm that reports a refused write is produced here — a
 * purge that cannot rewrite the snapshot must reach `reportPersistenceFailure` with its own label
 * and must not tell the keeper the deletion succeeded. Three of the arms (`seedSpeciesSampleData`,
 * `clearAllRecordsKeepSpecies`, `restoreFactoryDefaults`) are reachable only through the hook, so
 * those run under `renderHook` rather than the pure action.
 */
// @vitest-environment jsdom

import 'fake-indexeddb/auto';
import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { clearSandboxModuleOverrides, setSandboxModuleOverride } from '../../app/moduleHiderIds';
import {
  countAllSpeciesRecords,
  countSpeciesTestingRecords,
  isSampleTestingId,
  PREDEFINED_SPECIES_PRESETS,
  type WorkspaceSnapshot,
} from '../../domain/models';
import { buildSampleDataForSpecies } from '../../domain/sampleData';
import {
  makeAnimal,
  makeEmptySnapshot,
  makeSpeciesProfile,
} from '../../domain/__tests__/testFixtures';
import { buildFullPredefinedSampleSnapshot } from '../../domain/sampleData';
import type { SyncConflictEntry, SyncOperation } from '../../domain/syncOutbox';
import {
  appendSyncConflictsToIdb,
  deleteSyncConflictsFromIdb,
  loadAllSyncConflictsFromIdb,
  loadAllSyncOperationsFromIdb,
  queueSyncOperations,
  replaceSyncOperationsInIdb,
} from '../../storage/localSyncChannels';
import { createBudgetedPhotoCache } from '../workspaceStore/usePhotoCache';
import {
  addSampleDataForSpeciesAction,
  completeGettingStartedAction,
  deleteAllSpeciesRecordsAction,
  deleteSpeciesNonTestingDataAction,
  deleteSpeciesTestingDataAction,
  migrateAnimalsSpeciesAction,
  removeAllSampleDataAction,
  seedAllPredefinedSpeciesAction,
  useSpeciesDataActions,
  type SpeciesDataActionsDeps,
} from '../workspaceStore/useSpeciesDataActions';

interface Recorded {
  notifications: string[];
  failures: Array<{ action: string; error: unknown }>;
  backups: WorkspaceSnapshot[];
  replaced: WorkspaceSnapshot[];
  reloads: number;
  selectedAnimalId: string | null;
  outboxOps: SyncOperation[];
}

function makeDeps(
  snapshot: WorkspaceSnapshot,
  recorded: Recorded,
  options: { failReplace?: boolean } = {}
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
          if (options.failReplace) throw new Error('adapter refused');
          recorded.replaced.push(next);
        },
      },
    },
    snapshot,
    saveSafetyRollingBackup: async (target) => {
      recorded.backups.push(target);
    },
    photoCacheRef: { current: createBudgetedPhotoCache() },
    selectedAnimalId: 'rabbit-real-1',
    pedigreeAnimalId: null,
    setSelectedAnimalId: (id) => {
      recorded.selectedAnimalId = id;
    },
    setPedigreeAnimalId: () => {},
    clearLocalSyncAndBackupReminderState: async () => {},
    hydrateSnapshotForExport: async (target) => target!,
    recordBackupExport: async () => {},
    setPedigreeGenerations: () => {},
    setActiveSpeciesName: () => {},
    setRoute: () => {},
  };
}

function recordedState(): Recorded {
  return {
    notifications: [],
    failures: [],
    backups: [],
    replaced: [],
    reloads: 0,
    selectedAnimalId: 'rabbit-real-1',
    outboxOps: [],
  };
}

function mixedRabbitSnapshot(): WorkspaceSnapshot {
  return makeEmptySnapshot({
    animals: [
      makeAnimal('seed-rabbit-1', { species: 'Rabbit', name: 'Seed One' }),
      makeAnimal('seed-rabbit-2', { species: 'Rabbit', name: 'Seed Two' }),
      makeAnimal('rabbit-real-1', { species: 'Rabbit', name: 'Real One' }),
      makeAnimal('sheep-real-1', { species: 'Sheep', name: 'Other Species' }),
    ],
  });
}

describe('deleting one species’ records', () => {
  it('removes only non-testing records and keeps the seeded herd', async () => {
    const recorded = recordedState();
    const deps = makeDeps(mixedRabbitSnapshot(), recorded);

    await deleteSpeciesNonTestingDataAction(deps, 'Rabbit');

    const next = recorded.replaced.at(-1)!;
    expect(next.animals.map((a) => a.id)).toEqual([
      'seed-rabbit-1',
      'seed-rabbit-2',
      'sheep-real-1',
    ]);
    expect(recorded.backups).toHaveLength(1);
    expect(recorded.reloads).toBe(1);
    expect(recorded.selectedAnimalId).toBeNull();
    expect(recorded.notifications).toEqual([
      'Removed Rabbit non-testing data (1 animals, 1 total records).',
    ]);
  });

  it('removes only testing records and leaves real stock alone', async () => {
    const recorded = recordedState();
    const deps = makeDeps(mixedRabbitSnapshot(), recorded);

    await deleteSpeciesTestingDataAction(deps, 'Rabbit');

    const next = recorded.replaced.at(-1)!;
    expect(next.animals.map((a) => a.id)).toEqual(['rabbit-real-1', 'sheep-real-1']);
    expect(recorded.notifications).toEqual([
      'Deleted Rabbit testing data (2 sample animals, 2 total testing records).',
    ]);
  });

  it('clears animal editor drafts for purged ids and keeps drafts for surviving animals', async () => {
    const recorded = recordedState();
    const deps = makeDeps(mixedRabbitSnapshot(), recorded);
    const purgedKey = 'pedigree.formDraft.animal-editor:initial|Rabbit|seed-rabbit-1';
    const keptKey = 'pedigree.formDraft.animal-editor:initial|Rabbit|rabbit-real-1';
    window.localStorage.setItem(purgedKey, 'draft');
    window.localStorage.setItem(keptKey, 'draft');
    try {
      await deleteSpeciesTestingDataAction(deps, 'Rabbit');
      expect(window.localStorage.getItem(purgedKey)).toBeNull();
      expect(window.localStorage.getItem(keptKey)).toBe('draft');
    } finally {
      window.localStorage.removeItem(purgedKey);
      window.localStorage.removeItem(keptKey);
    }
  });

  it('removes every record for one species while keeping the profile configured', async () => {
    const recorded = recordedState();
    const deps = makeDeps(mixedRabbitSnapshot(), recorded);

    await deleteAllSpeciesRecordsAction(deps, 'Rabbit');

    const next = recorded.replaced.at(-1)!;
    expect(next.animals.map((a) => a.id)).toEqual(['sheep-real-1']);
    expect(next.speciesProfiles.map((p) => p.name)).toEqual(['Rabbit', 'Sheep']);
    expect(recorded.notifications.join(' ')).toContain('while keeping Rabbit configured');
  });

  it('says so and writes nothing when the species already has no records', async () => {
    const recorded = recordedState();
    const deps = makeDeps(
      makeEmptySnapshot({ animals: [makeAnimal('sheep-real-1', { species: 'Sheep' })] }),
      recorded
    );

    await deleteAllSpeciesRecordsAction(deps, 'Rabbit');

    expect(recorded.replaced).toHaveLength(0);
    expect(recorded.backups).toHaveLength(0);
    expect(recorded.notifications).toEqual(['Rabbit already has zero records.']);
  });

  it('reports a refused replace and keeps the failure labelled for the species', async () => {
    const recorded = recordedState();
    const deps = makeDeps(mixedRabbitSnapshot(), recorded, { failReplace: true });

    await deleteAllSpeciesRecordsAction(deps, 'Rabbit');

    expect(recorded.replaced).toHaveLength(0);
    expect(recorded.failures).toHaveLength(1);
    expect(recorded.failures[0].action).toBe('delete all Rabbit records');
    expect(recorded.reloads).toBe(0);
  });
});

describe('a purge the store refuses', () => {
  it('reports a refused testing-data purge under its own label and reloads nothing', async () => {
    const recorded = recordedState();
    const deps = makeDeps(mixedRabbitSnapshot(), recorded, { failReplace: true });

    await deleteSpeciesTestingDataAction(deps, 'Rabbit');

    expect(recorded.failures).toHaveLength(1);
    expect(recorded.failures[0].action).toBe('delete Rabbit testing data');
    expect(recorded.reloads).toBe(0);
    expect(recorded.notifications).toEqual([]);
  });

  it('reports a refused non-testing purge without claiming the removal happened', async () => {
    const recorded = recordedState();
    const deps = makeDeps(mixedRabbitSnapshot(), recorded, { failReplace: true });

    await deleteSpeciesNonTestingDataAction(deps, 'Rabbit');

    expect(recorded.failures).toHaveLength(1);
    expect(recorded.failures[0].action).toBe('remove Rabbit non-testing data');
    expect(recorded.reloads).toBe(0);
    expect(recorded.notifications).toEqual([]);
  });

  it('names the destination species when a migration is refused', async () => {
    const recorded = recordedState();
    const deps = makeDeps(mixedRabbitSnapshot(), recorded, { failReplace: true });

    await expect(
      migrateAnimalsSpeciesAction(deps, ['rabbit-real-1'], 'Sheep')
    ).resolves.toBeNull();

    expect(recorded.failures).toHaveLength(1);
    expect(recorded.failures[0].action).toBe('migrate stock to Sheep');
    // The action paints a progress note before the migration runs, so the note is there; the
    // refusal is reported as a failure and no success line follows it.
    expect(recorded.notifications).toEqual(['Moving 1 animal to Sheep…']);
  });

  it('reports a refused sample-herd load and a refused sample purge', async () => {
    const loadRecorded = recordedState();
    await addSampleDataForSpeciesAction(
      makeDeps(mixedRabbitSnapshot(), loadRecorded, { failReplace: true }),
      ['Rabbit']
    );
    const purgeRecorded = recordedState();
    await removeAllSampleDataAction(
      makeDeps(mixedRabbitSnapshot(), purgeRecorded, { failReplace: true })
    );

    expect(loadRecorded.failures.map((f) => f.action)).toEqual(['load sample data']);
    expect(purgeRecorded.failures.map((f) => f.action)).toEqual(['remove all sample data']);
    expect(loadRecorded.notifications).toEqual([]);
    expect(purgeRecorded.notifications).toEqual([]);
  });
});

describe('the hook-only destructive actions', () => {
  it('reports a refused per-species dataset seed with the species in the label', async () => {
    const recorded = recordedState();
    const deps = makeDeps(mixedRabbitSnapshot(), recorded, { failReplace: true });
    const { result } = renderHook(() => useSpeciesDataActions(deps));

    await act(async () => {
      await result.current.seedSpeciesSampleData('Rabbit');
    });

    expect(recorded.failures.map((f) => f.action)).toEqual(['load Rabbit testing dataset']);
    expect(recorded.notifications).toEqual([]);
  });

  it('reports a refused clear-all and keeps the records the store still holds', async () => {
    const recorded = recordedState();
    const deps = makeDeps(mixedRabbitSnapshot(), recorded, { failReplace: true });
    const { result } = renderHook(() => useSpeciesDataActions(deps));

    await act(async () => {
      await result.current.clearAllRecordsKeepSpecies();
    });

    expect(recorded.failures.map((f) => f.action)).toEqual(['clear all animal data']);
    expect(recorded.replaced).toHaveLength(0);
    expect(recorded.notifications).toEqual([]);
  });

  it('reports a refused factory restore instead of announcing new starter herds', async () => {
    const recorded = recordedState();
    const deps = makeDeps(mixedRabbitSnapshot(), recorded, { failReplace: true });
    const { result } = renderHook(() => useSpeciesDataActions(deps));

    await act(async () => {
      await result.current.restoreFactoryDefaults();
    });

    expect(recorded.failures.map((f) => f.action)).toEqual(['restore factory defaults']);
    expect(recorded.reloads).toBe(0);
    expect(recorded.notifications).toEqual([]);
  });
});

describe('an action with nothing to do', () => {
  it('says a purge found nothing instead of writing an empty replacement', async () => {
    const recorded = recordedState();
    const deps = makeDeps(mixedRabbitSnapshot(), recorded);
    const { result } = renderHook(() => useSpeciesDataActions(deps));

    await act(async () => {
      await result.current.deleteSpeciesNonTestingData('Goat');
      await result.current.deleteAllSpeciesRecords('Goat');
      await result.current.deleteSpeciesTestingData('Goat');
    });

    expect(recorded.replaced).toHaveLength(0);
    expect(recorded.notifications).toEqual([
      'No non-testing records found in Goat.',
      'Goat already has zero records.',
      'No testing records found in Goat.',
    ]);
  });

  it('seeds every predefined species when the store has no snapshot yet', async () => {
    const recorded = recordedState();
    const deps = makeDeps(mixedRabbitSnapshot(), recorded);
    deps.snapshotRef = { current: null };
    const { result } = renderHook(() => useSpeciesDataActions(deps));

    await act(async () => {
      await result.current.seedAllPredefinedSpecies();
    });

    expect(recorded.replaced).toHaveLength(1);
    expect(recorded.replaced[0].speciesProfiles.length).toBe(PREDEFINED_SPECIES_PRESETS.length);
    expect(recorded.notifications[0]).toContain('all');
  });

  it('does nothing at all when the store has not loaded a snapshot yet', async () => {
    const recorded = recordedState();
    const deps = makeDeps(mixedRabbitSnapshot(), recorded);
    deps.snapshotRef = { current: null };
    const { result } = renderHook(() => useSpeciesDataActions(deps));

    await act(async () => {
      await result.current.seedSpeciesSampleData('Rabbit');
      await result.current.deleteSpeciesTestingData('Rabbit');
      await result.current.deleteSpeciesNonTestingData('Rabbit');
      await result.current.deleteAllSpeciesRecords('Rabbit');
      await result.current.clearAllRecordsKeepSpecies();
      await result.current.removeAllSampleData();
      await result.current.addSampleData(['Rabbit']);
    });

    expect(recorded.replaced).toHaveLength(0);
    expect(recorded.backups).toHaveLength(0);
    expect(recorded.notifications).toEqual([]);
    expect(recorded.failures).toEqual([]);
  });
});

describe('moving a selected animal to another species', () => {
  it('clears the selection it moved and says how many animals left', async () => {
    const recorded = recordedState();
    const deps = makeDeps(
      mixedRabbitSnapshot(),
      recorded
    );
    deps.selectedAnimalId = 'rabbit-real-1';
    const { result } = renderHook(() => useSpeciesDataActions(deps));

    await act(async () => {
      await result.current.migrateAnimalsSpecies(['rabbit-real-1'], 'Sheep');
    });

    expect(recorded.replaced.length).toBe(1);
    expect(recorded.selectedAnimalId).toBeNull();
    expect(recorded.reloads).toBe(1);
    expect(recorded.notifications.join(' ')).toContain('Moved 1 animal to Sheep.');
  });
});

describe('seeding every predefined species', () => {
  it('installs the full sample workspace and keeps an existing species memo', async () => {
    const recorded = recordedState();
    const base = makeEmptySnapshot({
      speciesProfiles: [
        {
          ...makeEmptySnapshot().speciesProfiles[0],
          name: 'Rabbit',
          memoText: 'Keep this note',
          memoUpdatedAt: '2026-01-01T00:00:00.000Z',
        },
      ],
    });
    const deps = makeDeps(base, recorded);

    await seedAllPredefinedSpeciesAction(deps);

    const next = recorded.replaced.at(-1)!;
    expect(next.speciesProfiles).toHaveLength(PREDEFINED_SPECIES_PRESETS.length);
    expect(next.animals.length).toBeGreaterThan(0);
    expect(next.animals.every((a) => isSampleTestingId(a.id))).toBe(true);
    const rabbit = next.speciesProfiles.find((p) => p.name === 'Rabbit');
    expect(rabbit?.memoText).toBe('Keep this note');
    expect(rabbit?.memoUpdatedAt).toBe('2026-01-01T00:00:00.000Z');
    expect(recorded.notifications[0]).toContain(
      `${PREDEFINED_SPECIES_PRESETS.length} predefined species`
    );
    expect(recorded.reloads).toBe(1);
  });

  it('reports a failed seed without reloading', async () => {
    const recorded = recordedState();
    const deps = makeDeps(makeEmptySnapshot(), recorded, { failReplace: true });

    await seedAllPredefinedSpeciesAction(deps);

    expect(recorded.failures).toHaveLength(1);
    expect(recorded.failures[0].action).toBe('load predefined testing herds');
    expect(recorded.reloads).toBe(0);
  });
});

afterEach(() => {
  clearSandboxModuleOverrides();
});

describe('the global sample-data pair', () => {
  it('loads a sample herd only for the species the owner picked', async () => {
    const recorded = recordedState();
    const deps = makeDeps(makeEmptySnapshot(), recorded);

    await addSampleDataForSpeciesAction(deps, ['Rabbit']);

    const next = recorded.replaced.at(-1)!;
    expect(next.animals.length).toBeGreaterThan(0);
    expect(next.animals.every((a) => isSampleTestingId(a.id) && a.species === 'Rabbit')).toBe(
      true
    );
    expect(recorded.notifications).toEqual([
      `Loaded sample data for Rabbit (${next.animals.length} sample animals).`,
    ]);
    expect(recorded.reloads).toBe(1);
  });

  it('writes every sample row Getting Started offers, for every species', async () => {
    for (const preset of PREDEFINED_SPECIES_PRESETS) {
      const recorded = recordedState();
      const deps = makeDeps(makeEmptySnapshot(), recorded);

      await addSampleDataForSpeciesAction(deps, [preset.name]);

      const next = recorded.replaced.at(-1)!;
      const bundle = buildSampleDataForSpecies(preset.name)!;
      // The count Getting Started previews: the bundle's animals, photos, pens, breedings, chores,
      // care logs, shows and fleece (feed follows the module switch, which is off in this test).
      const offered =
        bundle.animals.length +
        bundle.animalPhotos.length +
        bundle.cages.length +
        bundle.breedings.length +
        bundle.tasks.length +
        bundle.careLogs.length +
        bundle.shows.length +
        bundle.woolHarvests.length;
      expect(countSpeciesTestingRecords(next, preset.name), `${preset.name} seeded rows`).toBe(
        offered
      );
    }
  });

  it('asks for a species instead of writing an empty sample choice', async () => {
    const recorded = recordedState();
    const deps = makeDeps(makeEmptySnapshot(), recorded);

    await addSampleDataForSpeciesAction(deps, ['   ']);

    expect(recorded.replaced).toHaveLength(0);
    expect(recorded.notifications).toEqual([
      'Choose at least one species before loading sample data.',
    ]);
  });

  it('builds a sample herd for a custom species too', async () => {
    const recorded = recordedState();
    const deps = makeDeps(makeEmptySnapshot(), recorded);

    await addSampleDataForSpeciesAction(deps, ['Alpaca-Not-A-Preset']);

    const next = recorded.replaced.at(-1)!;
    expect(next.animals.length).toBeGreaterThan(0);
    expect(recorded.notifications).toEqual([
      `Loaded sample data for Alpaca-Not-A-Preset (${next.animals.length} sample animals).`,
    ]);
  });

  it('removes every sample row in one write and leaves the keeper’s own records alone', async () => {
    const recorded = recordedState();
    const deps = makeDeps(mixedRabbitSnapshot(), recorded);

    await removeAllSampleDataAction(deps);

    const next = recorded.replaced.at(-1)!;
    expect(next.animals.map((a) => a.id)).toEqual(['rabbit-real-1', 'sheep-real-1']);
    expect(recorded.backups).toHaveLength(1);
    expect(recorded.reloads).toBe(1);
    // The keeper's own record was selected before the purge; a sample row is not selected, so the
    // selection survives.
    expect(recorded.selectedAnimalId).toBe('rabbit-real-1');
    expect(recorded.notifications).toEqual([
      'Removed 2 sample animals and 2 sample records across 1 species. Your own records were not touched.',
    ]);
  });

  it('keeps the keeper’s own chore and says the link was cleared', async () => {
    const recorded = recordedState();
    const sampleTask = buildFullPredefinedSampleSnapshot().tasks[0];
    const withAttached: WorkspaceSnapshot = {
      ...mixedRabbitSnapshot(),
      tasks: [
        {
          ...sampleTask,
          id: 'task-keeper-1',
          species: 'Rabbit',
          linkedAnimalId: 'seed-rabbit-1',
          linkedAnimalName: 'Seed One',
        },
      ],
    };
    const deps = makeDeps(withAttached, recorded);

    await removeAllSampleDataAction(deps);

    const next = recorded.replaced.at(-1)!;
    const keptTask = next.tasks.find((task) => task.id === 'task-keeper-1');
    expect(keptTask?.linkedAnimalId).toBe('');
    expect(keptTask?.linkedAnimalName).toBe('Seed One');
    expect(recorded.notifications[0]).toContain(
      '1 attached record was kept, link cleared.'
    );
  });

  it('clears the selection when the selected animal was a sample row', async () => {
    const recorded = recordedState();
    const deps = makeDeps(mixedRabbitSnapshot(), recorded);
    deps.selectedAnimalId = 'seed-rabbit-1';

    await removeAllSampleDataAction(deps);

    expect(recorded.selectedAnimalId).toBeNull();
  });

  it('removes an edited sample animal too and says the edit went with it', async () => {
    const recorded = recordedState();
    const deps = makeDeps(
      makeEmptySnapshot({
        speciesProfiles: [makeSpeciesProfile('Rabbit'), makeSpeciesProfile('Goat')],
        animals: [
          makeAnimal('seed-rabbit-1', { species: 'Rabbit' }),
          makeAnimal('seed-goat-1', {
            species: 'Goat',
            updatedAt: '2026-01-16T12:00:00.000Z',
          }),
        ],
      }),
      recorded
    );

    await removeAllSampleDataAction(deps);

    const next = recorded.replaced.at(-1)!;
    expect(next.animals.map((a) => a.id)).toEqual([]);
    expect(recorded.backups).toHaveLength(1);
    expect(recorded.reloads).toBe(1);
    expect(recorded.notifications).toEqual([
      "Removed 2 sample animals and 2 sample records across 2 species. Your own records were not touched. Including 1 edited sample animal — editing doesn't make a sample animal yours.",
    ]);
  });

  it('says there is nothing to remove when no sample rows are left', async () => {
    const recorded = recordedState();
    const deps = makeDeps(
      makeEmptySnapshot({ animals: [makeAnimal('rabbit-real-1', { species: 'Rabbit' })] }),
      recorded
    );

    await removeAllSampleDataAction(deps);

    expect(recorded.replaced).toHaveLength(0);
    expect(recorded.backups).toHaveLength(0);
    expect(recorded.notifications).toEqual(['No sample records found to remove.']);
  });
});

describe('finishing Getting Started', () => {
  it('records the empty choice with the workspace name and completion stamp', async () => {
    const recorded = recordedState();
    const deps = makeDeps(makeEmptySnapshot(), recorded);

    await completeGettingStartedAction(deps, {
      workspaceName: '  Willow   Bend ',
      speciesNames: ['Rabbit'],
      mode: 'empty',
    });

    const next = recorded.replaced.at(-1)!;
    expect(next.settings.workspaceName).toBe('Willow Bend');
    expect(next.settings.workspaceNameOnboarded).toBe(true);
    expect(next.settings.setupCompletedAt).toBe('2026-11-30T00:00:00.000Z');
    expect(next.settings.initialWorkspaceMode).toBe('empty');
    expect(next.speciesProfiles.map((p) => p.name)).toEqual(['Rabbit']);
    expect(next.animals).toHaveLength(0);
    expect(recorded.notifications).toEqual([
      'Workspace ready. Register your first animal when you are.',
    ]);
  });

  it('moves the default species to the first kept profile when the current default is not kept', async () => {
    const recorded = recordedState();
    const deps = makeDeps(
      makeEmptySnapshot({
        speciesProfiles: [
          makeSpeciesProfile('Rabbit'),
          makeSpeciesProfile('Goat'),
          makeSpeciesProfile('Sheep'),
        ],
      }),
      recorded
    );

    await completeGettingStartedAction(deps, {
      workspaceName: '',
      speciesNames: ['Sheep', 'Goat'],
      mode: 'empty',
    });

    const next = recorded.replaced.at(-1)!;
    expect(next.speciesProfiles.map((p) => p.name)).toEqual(['Goat', 'Sheep']);
    expect(next.settings.defaultSpecies).toBe('Goat');
  });

  it('seeds the chosen species when the sample herd is the choice', async () => {
    const recorded = recordedState();
    const deps = makeDeps(makeEmptySnapshot(), recorded);

    await completeGettingStartedAction(deps, {
      workspaceName: '',
      speciesNames: ['Rabbit'],
      mode: 'sample',
    });

    const next = recorded.replaced.at(-1)!;
    expect(next.settings.initialWorkspaceMode).toBe('sample');
    expect(next.settings.workspaceName).toBe('My Workspace');
    expect(next.animals.length).toBeGreaterThan(0);
    expect(next.animals.every((a) => isSampleTestingId(a.id) && a.species === 'Rabbit')).toBe(
      true
    );
    // Sample seed toast suppressed: the persistent slim home bar ('Sample herd added.' +
    // Delete dropdown) is the confirmation, so no dismissible duplicate notification.
    expect(recorded.notifications).toEqual([]);

    // The same six-generation set the other two doors write: the photo and the fleece are part of
    // it, and the stored count matches what Getting Started promised on the step before.
    const bundle = buildSampleDataForSpecies('Rabbit')!;
    expect(next.animalPhotos).toHaveLength(bundle.animalPhotos.length);
    expect(next.animalPhotos[0]?.animalId).toBe(bundle.animalPhotos[0]?.animalId);
    expect(next.woolHarvests).toHaveLength(bundle.woolHarvests.length);
    expect(next.shows).toHaveLength(bundle.shows.length);
    expect(countAllSpeciesRecords(next, 'Rabbit')).toBe(
      bundle.animals.length +
        bundle.animalPhotos.length +
        bundle.cages.length +
        bundle.breedings.length +
        bundle.tasks.length +
        bundle.careLogs.length +
        bundle.shows.length +
        bundle.woolHarvests.length
    );
  });

  it('writes the sample feed rows when the feed module is switched on', async () => {
    setSandboxModuleOverride('feed', 'active');
    const recorded = recordedState();
    const deps = makeDeps(makeEmptySnapshot(), recorded);

    await completeGettingStartedAction(deps, {
      workspaceName: 'Feed Farm',
      speciesNames: ['Rabbit'],
      mode: 'sample',
    });

    const next = recorded.replaced.at(-1)!;
    const bundle = buildSampleDataForSpecies('Rabbit')!;
    expect(bundle.feedBatches.length).toBeGreaterThan(0);
    expect(next.feedBatches).toHaveLength(bundle.feedBatches.length);
    expect(next.feedAllocations).toHaveLength(bundle.feedAllocations.length);
  });

  it('reports a refused setup write and does not reload', async () => {
    const recorded = recordedState();
    const deps = makeDeps(makeEmptySnapshot(), recorded, { failReplace: true });

    await completeGettingStartedAction(deps, {
      workspaceName: 'Willow Bend',
      speciesNames: ['Rabbit'],
      mode: 'empty',
    });

    expect(recorded.failures).toHaveLength(1);
    expect(recorded.failures[0].action).toBe('finish workspace setup');
    expect(recorded.reloads).toBe(0);
  });
});

describe('reloading sample data (audit #1 finding #7)', () => {
  it('preserves an edited sample animal and keeper memo, with a safety backup first', async () => {
    const bundle = buildSampleDataForSpecies('Rabbit')!;
    const edited = {
      ...bundle.animals[0],
      name: 'My Edited Sample',
      updatedAt: '2026-02-01T00:00:00.000Z',
    };
    const profile = {
      ...makeSpeciesProfile('Rabbit'),
      memoText: 'Keeper memo',
      memoUpdatedAt: '2026-02-01T00:00:00.000Z',
    };
    const recorded = recordedState();
    const deps = makeDeps(
      makeEmptySnapshot({ speciesProfiles: [profile], animals: [edited] }),
      recorded
    );

    await addSampleDataForSpeciesAction(deps, ['Rabbit']);

    expect(recorded.backups).toHaveLength(1);
    const next = recorded.replaced.at(-1)!;
    expect(next.animals.find((a) => a.id === edited.id)?.name).toBe('My Edited Sample');
    expect(next.speciesProfiles.find((p) => p.name === 'Rabbit')?.memoText).toBe('Keeper memo');
    expect(recorded.notifications.join(' ')).toMatch(/already here and kept/);
  });

  it('does not load when the safety backup fails', async () => {
    const recorded = recordedState();
    const deps = makeDeps(mixedRabbitSnapshot(), recorded);
    deps.saveSafetyRollingBackup = async () => {
      throw new Error('no copies landed');
    };

    await addSampleDataForSpeciesAction(deps, ['Rabbit']);

    expect(recorded.replaced).toHaveLength(0);
    expect(recorded.failures.map((f) => f.action)).toEqual(['load sample data']);
    expect(recorded.notifications).toEqual([]);
  });

  it('skips the safety copy when the workspace holds only sample data', async () => {
    const recorded = recordedState();
    const deps = makeDeps(makeEmptySnapshot(), recorded);

    await addSampleDataForSpeciesAction(deps, ['Rabbit']);
    expect(recorded.backups).toHaveLength(0);
    deps.snapshotRef.current = recorded.replaced.at(-1)!;
    await addSampleDataForSpeciesAction(deps, ['Rabbit']);

    expect(recorded.replaced).toHaveLength(2);
    expect(recorded.backups).toHaveLength(0);
  });

  it('keeps the safety copy when loading over keeper records', async () => {
    const recorded = recordedState();
    const deps = makeDeps(mixedRabbitSnapshot(), recorded);

    await addSampleDataForSpeciesAction(deps, ['Rabbit']);

    expect(recorded.backups).toHaveLength(1);
  });
});

describe('sample removal sync cleanup (audit #244 finding #2)', () => {
  it('writes delete ops, queues cleared parent links, drops superseded ops and prunes conflicts', async () => {
    const snapshot = makeEmptySnapshot({
      animals: [
        makeAnimal('seed-rabbit-1', { species: 'Rabbit', name: 'Seed One' }),
        makeAnimal('seed-rabbit-2', { species: 'Rabbit', name: 'Seed Two' }),
        makeAnimal('rabbit-real-1', {
          species: 'Rabbit',
          name: 'Real One',
          sireId: 'seed-rabbit-1',
        }),
      ],
    });
    const oldSeedOp: SyncOperation = {
      op_id: 'op-old-seed',
      entity_type: 'animal',
      entity_uuid: 'seed-rabbit-1',
      device_id: 'device-peer',
      timestamp: '2026-01-01T00:00:00.000Z',
      logical_counter: 1,
      record_rev: 2,
      field_name: '__create__',
      new_value: true,
    };
    const pendingKeeperOp: SyncOperation = {
      op_id: 'op-pending-keeper',
      entity_type: 'animal',
      entity_uuid: 'rabbit-real-1',
      device_id: 'device-peer',
      timestamp: '2026-01-01T00:00:01.000Z',
      logical_counter: 2,
      record_rev: 1,
      field_name: 'notes',
      new_value: 'Pending keeper note',
    };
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
    const removedConflict: SyncConflictEntry = {
      ...conflictBase,
      conflict_id: 'conflict-removed',
      entity_uuid: 'seed-rabbit-1',
      winning_value: 'Seed One',
      losing_value: 'Seed Two',
    };
    const keptConflict: SyncConflictEntry = {
      ...conflictBase,
      conflict_id: 'conflict-kept',
      entity_uuid: 'rabbit-real-1',
      winning_value: 'seed-rabbit-1',
      losing_value: '',
    };
    await replaceSyncOperationsInIdb([oldSeedOp, pendingKeeperOp]);
    await appendSyncConflictsToIdb([removedConflict, keptConflict]);
    const recorded = recordedState();
    const deps = makeDeps(snapshot, recorded);
    deps.recordOutboxOps = async (ops) => {
      recorded.outboxOps.push(...ops);
      await queueSyncOperations([...ops]);
    };

    await removeAllSampleDataAction(deps);

    const deletes = recorded.outboxOps.filter((op) => op.field_name === '__delete__');
    expect(deletes.map((op) => op.entity_uuid).sort()).toEqual([
      'seed-rabbit-1',
      'seed-rabbit-2',
    ]);
    expect(
      recorded.outboxOps.some(
        (op) =>
          op.entity_uuid === 'rabbit-real-1' &&
          op.field_name === 'sireId' &&
          op.new_value === ''
      )
    ).toBe(true);
    const durableOps = await loadAllSyncOperationsFromIdb();
    expect(durableOps.some((op) => op.op_id === oldSeedOp.op_id)).toBe(false);
    expect(durableOps.some((op) => op.op_id === pendingKeeperOp.op_id)).toBe(true);
    expect(
      durableOps.some(
        (op) =>
          op.entity_uuid === 'rabbit-real-1' &&
          op.field_name === 'sireId' &&
          op.new_value === ''
      )
    ).toBe(true);
    const conflicts = await loadAllSyncConflictsFromIdb();
    expect(conflicts.some((c) => c.conflict_id === removedConflict.conflict_id)).toBe(false);
    expect(conflicts.some((c) => c.conflict_id === keptConflict.conflict_id)).toBe(true);

    await replaceSyncOperationsInIdb([]);
    const remaining = await loadAllSyncConflictsFromIdb();
    if (remaining.length > 0) {
      await deleteSyncConflictsFromIdb(remaining.map((c) => c.conflict_id));
    }
  });
});
