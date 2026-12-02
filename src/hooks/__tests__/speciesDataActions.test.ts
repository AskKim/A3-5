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
 */

import { describe, expect, it } from 'vitest';
import { isSampleTestingId, PREDEFINED_SPECIES_PRESETS, type WorkspaceSnapshot } from '../../domain/models';
import { makeAnimal, makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import { createBudgetedPhotoCache } from '../workspaceStore/usePhotoCache';
import {
  addSampleDataForSpeciesAction,
  completeGettingStartedAction,
  deleteAllSpeciesRecordsAction,
  deleteSpeciesNonTestingDataAction,
  deleteSpeciesTestingDataAction,
  removeAllSampleDataAction,
  seedAllPredefinedSpeciesAction,
  type SpeciesDataActionsDeps,
} from '../workspaceStore/useSpeciesDataActions';

interface Recorded {
  notifications: string[];
  failures: Array<{ action: string; error: unknown }>;
  backups: WorkspaceSnapshot[];
  replaced: WorkspaceSnapshot[];
  reloads: number;
  selectedAnimalId: string | null;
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
    recordOutboxOps: async () => {},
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

describe('global sample data and workspace setup', () => {
  it('removes only the sample rows in one write and reports the counts', async () => {
    const recorded = recordedState();
    const deps = makeDeps(mixedRabbitSnapshot(), recorded);

    await removeAllSampleDataAction(deps);

    expect(recorded.backups).toHaveLength(1);
    const written = recorded.replaced.at(-1)!;
    expect(written.animals.map((animal) => animal.id)).toEqual([
      'rabbit-real-1',
      'sheep-real-1',
    ]);
    expect(recorded.notifications.join(' ')).toMatch(
      /Removed 2 sample animals and 2 sample records across 1 species/
    );
  });

  it('says so instead of writing when the workspace holds no sample rows', async () => {
    const snapshot = makeEmptySnapshot({
      animals: [makeAnimal('rabbit-real-1', { species: 'Rabbit', name: 'Real One' })],
    });
    const recorded = recordedState();
    await removeAllSampleDataAction(makeDeps(snapshot, recorded));
    expect(recorded.replaced).toHaveLength(0);
    expect(recorded.notifications.at(-1)).toMatch(/No sample records found/);
  });

  it('loads the named species sample herds through the one global action', async () => {
    const recorded = recordedState();
    await addSampleDataForSpeciesAction(
      makeDeps(makeEmptySnapshot(), recorded),
      ['Rabbit']
    );
    const written = recorded.replaced.at(-1)!;
    expect(written.animals.length).toBeGreaterThan(0);
    expect(written.animals.every((animal) => isSampleTestingId(animal.id))).toBe(true);
    expect(recorded.notifications.at(-1)).toMatch(/Loaded sample data for Rabbit/);
  });

  it('refuses an empty species selection without writing', async () => {
    const recorded = recordedState();
    await addSampleDataForSpeciesAction(makeDeps(makeEmptySnapshot(), recorded), []);
    expect(recorded.replaced).toHaveLength(0);
    expect(recorded.notifications.at(-1)).toMatch(/Choose at least one species/);
  });

  it('records an empty-workspace setup without seeding samples', async () => {
    const recorded = recordedState();
    await completeGettingStartedAction(makeDeps(makeEmptySnapshot(), recorded), {
      workspaceName: 'Maple Hill',
      speciesNames: ['Rabbit'],
      mode: 'empty',
    });
    const written = recorded.replaced.at(-1)!;
    expect(written.settings.workspaceName).toBe('Maple Hill');
    expect(written.settings.setupCompletedAt).toBe('2026-11-30T00:00:00.000Z');
    expect(written.settings.initialWorkspaceMode).toBe('empty');
    expect(written.animals.filter((animal) => isSampleTestingId(animal.id))).toHaveLength(0);
    expect(recorded.notifications.at(-1)).toMatch(/Workspace ready/);
  });

  it('seeds the sample herds only when the keeper chose them', async () => {
    const recorded = recordedState();
    await completeGettingStartedAction(makeDeps(makeEmptySnapshot(), recorded), {
      workspaceName: '',
      speciesNames: ['Rabbit'],
      mode: 'sample',
    });
    const written = recorded.replaced.at(-1)!;
    expect(written.settings.workspaceName).toBe('My Workspace');
    expect(written.settings.initialWorkspaceMode).toBe('sample');
    expect(written.animals.length).toBeGreaterThan(0);
    expect(recorded.notifications.at(-1)).toMatch(/sample herds loaded/);
  });
});
