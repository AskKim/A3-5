// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The species-data arms the older suites leave untested — saving a species
 * backup, dropping cached photos for the animals a purge deletes, a sample choice that names no
 * known species, and the two Getting Started finishes nobody had driven.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Residual coverage for `src/hooks/workspaceStore/useSpeciesDataActions.ts`. `speciesDataActions`,
 * `speciesBackupAndMigration` and `speciesAdminWrites` stay untouched; this file owns the dark arms
 * those three leave: the export helper that lives in this file, the photo-cache sweep, the
 * unknown-species sample choice, the import-mode finish and the missing-snapshot guard.
 */

import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AnimalPhoto, WorkspaceSnapshot } from '../../domain/models';
import { makeAnimal, makeEmptySnapshot, makeSpeciesProfile } from '../../domain/__tests__/testFixtures';
import { buildFullPredefinedSampleSnapshot } from '../../domain/sampleData';

vi.mock('../../storage/offThreadWorkerClient', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../storage/offThreadWorkerClient')>();
  return {
    ...actual,
    buildCompleteBackupZipToOpfsTmpOffThread: vi.fn(async () => ({
      opfsTempFileName: null,
      blob: null,
      animalCount: 4,
      photoCount: 2,
      binderCount: 1,
    })),
  };
});

vi.mock('@utils/webFileActions', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@utils/webFileActions')>();
  return { ...actual, downloadTempOpfsExport: vi.fn(async () => undefined) };
});

import { buildCompleteBackupZipToOpfsTmpOffThread } from '../../storage/offThreadWorkerClient';
import { downloadTempOpfsExport } from '@utils/webFileActions';
import { createBudgetedPhotoCache } from '../workspaceStore/usePhotoCache';
import {
  addSampleDataForSpeciesAction,
  completeGettingStartedAction,
  deleteSpeciesTestingDataAction,
  exportTimestampedSpeciesBackupAction,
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
  exported: Array<[string, string | undefined]>;
  hydratedFor: Array<string | undefined>;
  activeSpeciesNames: string[];
  routes: string[];
}

function emptyRecorded(): Recorded {
  return {
    notifications: [],
    failures: [],
    backups: [],
    replaced: [],
    reloads: 0,
    exported: [],
    hydratedFor: [],
    activeSpeciesNames: [],
    routes: [],
  };
}

function makeDeps(
  snapshot: WorkspaceSnapshot | null,
  recorded: Recorded,
  options: { failReplace?: boolean; photoCache?: ReturnType<typeof createBudgetedPhotoCache> } = {}
): SpeciesDataActionsDeps {
  return {
    enqueueStoreMutation: (task) => task(),
    snapshotRef: { current: snapshot },
    deviceId: 'device-test',
    nextEntityRev: (_id, rev) => (rev ?? 0) + 1,
    allocateNextLogicalCounter: () => 1,
    nowIsoUtc: () => '2026-12-10T00:00:00.000Z',
    recordOutboxOps: async () => {},
    reloadFromAdapter: async () => {
      recorded.reloads += 1;
    },
    notify: (message) => recorded.notifications.push(message),
    reportPersistenceFailure: (action, error) => recorded.failures.push({ action, error }),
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
    photoCacheRef: { current: options.photoCache ?? createBudgetedPhotoCache() },
    selectedAnimalId: null,
    pedigreeAnimalId: null,
    setSelectedAnimalId: () => {},
    setPedigreeAnimalId: () => {},
    clearLocalSyncAndBackupReminderState: async () => {},
    hydrateSnapshotForExport: async (target, filterSpecies) => {
      recorded.hydratedFor.push(filterSpecies);
      return target!;
    },
    recordBackupExport: async (format, fileName) => {
      recorded.exported.push([format, fileName]);
    },
    setPedigreeGenerations: () => {},
    setActiveSpeciesName: (name) => {
      recorded.activeSpeciesNames.push(name);
    },
    setRoute: (route) => {
      recorded.routes.push(route);
    },
  };
}

function photoFor(id: string, animalId: string): AnimalPhoto {
  return {
    id,
    species: 'Rabbit',
    animalId,
    isPrimary: true,
    sortOrder: 0,
    caption: '',
    originalFileName: `${id}.jpg`,
    mimeType: 'image/jpeg',
    width: 32,
    height: 32,
    originalBytes: 128,
    storedBytes: 96,
    thumbnailDataUrl: 'data:image/jpeg;base64,AA',
    dataUrl: 'data:image/jpeg;base64,AA',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  };
}

beforeEach(() => {
  vi.mocked(downloadTempOpfsExport).mockClear();
  vi.mocked(buildCompleteBackupZipToOpfsTmpOffThread).mockClear();
});

describe('saving a species backup archive', () => {
  it('writes the species-scoped ZIP, records the export and names the counts', async () => {
    const recorded = emptyRecorded();
    const deps = makeDeps(makeEmptySnapshot({ animals: [makeAnimal('rabbit-1')] }), recorded);

    await exportTimestampedSpeciesBackupAction(deps, 'Rabbit', 'pre-remove-species');

    expect(vi.mocked(buildCompleteBackupZipToOpfsTmpOffThread)).toHaveBeenCalledTimes(1);
    const [, speciesArg, optionsArg] = vi.mocked(buildCompleteBackupZipToOpfsTmpOffThread).mock
      .calls[0];
    expect(speciesArg).toBe('Rabbit');
    expect(optionsArg).toMatchObject({
      backupScope: 'species',
      backupReason: 'pre-remove-species',
      targetSpecies: 'Rabbit',
    });
    expect(recorded.hydratedFor).toEqual(['Rabbit']);
    expect(vi.mocked(downloadTempOpfsExport)).toHaveBeenCalledTimes(1);
    const [fileName, , mime] = vi.mocked(downloadTempOpfsExport).mock.calls[0];
    expect(mime).toBe('application/zip');
    expect(recorded.exported).toEqual([['zip', fileName]]);
    expect(recorded.notifications[0]).toContain('Saved Rabbit backup archive:');
    expect(recorded.notifications[0]).toContain('4 animals, 2 photos');
  });

  it('defaults the reason to a manual backup when the caller names none', async () => {
    const recorded = emptyRecorded();
    const deps = makeDeps(makeEmptySnapshot(), recorded);

    await exportTimestampedSpeciesBackupAction(deps, 'Rabbit');

    const[, , optionsArg] = vi.mocked(buildCompleteBackupZipToOpfsTmpOffThread).mock.calls[0];
    expect(optionsArg).toMatchObject({ backupReason: 'manual' });
  });

  it('does nothing at all before a workspace snapshot is loaded', async () => {
    const recorded = emptyRecorded();
    const deps = makeDeps(null, recorded);

    await exportTimestampedSpeciesBackupAction(deps, 'Rabbit');

    expect(vi.mocked(buildCompleteBackupZipToOpfsTmpOffThread)).not.toHaveBeenCalled();
    expect(recorded.exported).toEqual([]);
    expect(recorded.notifications).toEqual([]);
  });

  it('runs the export through the hook callback the store wires up', async () => {
    const recorded = emptyRecorded();
    const deps = makeDeps(makeEmptySnapshot({ animals: [makeAnimal('rabbit-1')] }), recorded);
    const { result } = renderHook(() => useSpeciesDataActions(deps));

    await act(async () => {
      await result.current.exportTimestampedSpeciesBackup('Rabbit', 'manual');
    });

    expect(recorded.exported).toHaveLength(1);
    expect(recorded.notifications).toHaveLength(1);
  });
});

describe('a purge that removes photographed animals', () => {
  it('keeps the cached bytes of a photo the keeper wrote on a sample animal', async () => {
    const recorded = emptyRecorded();
    const cache = createBudgetedPhotoCache();
    const dropSpy = vi.spyOn(cache, 'delete');
    const snapshot = makeEmptySnapshot({
      animals: [
        makeAnimal('seed-rabbit-1', { species: 'Rabbit' }),
        makeAnimal('rabbit-real-1', { species: 'Rabbit' }),
      ],
      animalPhotos: [
        photoFor('photo-seed', 'seed-rabbit-1'),
        photoFor('photo-real', 'rabbit-real-1'),
      ],
    });
    const deps = makeDeps(snapshot, recorded, { photoCache: cache });

    await deleteSpeciesTestingDataAction(deps, 'Rabbit');

    expect(recorded.replaced).toHaveLength(1);
    const kept = recorded.replaced[0].animalPhotos;
    expect(kept.map((photo) => photo.id).sort()).toEqual(['photo-real', 'photo-seed']);
    expect(kept.find((photo) => photo.id === 'photo-seed')?.animalId).toBe('');
    expect(kept.find((photo) => photo.id === 'photo-real')?.animalId).toBe('rabbit-real-1');
    expect(dropSpy).not.toHaveBeenCalled();
    expect(recorded.notifications[0]).toContain('Deleted Rabbit testing data');
  });

  it('clears the pedigree selection when the removed animal was the one it showed', async () => {
    const recorded = emptyRecorded();
    const snapshot = makeEmptySnapshot({
      animals: [makeAnimal('seed-rabbit-1', { species: 'Rabbit' })],
    });
    const cleared: Array<string | null> = [];
    const deps: SpeciesDataActionsDeps = {
      ...makeDeps(snapshot, recorded),
      pedigreeAnimalId: 'seed-rabbit-1',
      setPedigreeAnimalId: (id) => {
        cleared.push(id);
      },
    };

    await act(async () => {
      await deleteSpeciesTestingDataAction(deps, 'Rabbit');
    });

    expect(cleared).toEqual([null]);
  });
});

describe('the migration guards', () => {
  it('refuses a request that names no animals and does not ask for the whole species', async () => {
    const recorded = emptyRecorded();
    const deps = makeDeps(makeEmptySnapshot(), recorded);

    await expect(migrateAnimalsSpeciesAction(deps, [], 'Sheep')).resolves.toBeNull();

    expect(recorded.backups).toEqual([]);
    expect(recorded.replaced).toEqual([]);
  });

  it('refuses a whole-species migration once the store holds no snapshot', async () => {
    const recorded = emptyRecorded();
    const deps = makeDeps(null, recorded);

    await expect(
      migrateAnimalsSpeciesAction(deps, [], 'Sheep', { migrateEntireSpecies: true })
    ).resolves.toBeNull();

    expect(recorded.failures).toEqual([]);
    expect(recorded.replaced).toEqual([]);
  });
});

describe('seeding the testing datasets', () => {
  it('loads one species dataset with its dismissals cleared and drops its sample task ids', async () => {
    const recorded = emptyRecorded();
    const base = makeEmptySnapshot();
    const snapshot = {
      ...base,
      settings: {
        ...base.settings,
        ignoredTaskIds: ['seed-rabbit-task-1'],
        dismissedTaskGroupKeys: { rabbit: '2026-01-01' },
      },
    };
    const deps = makeDeps(snapshot, recorded);
    const { result } = renderHook(() => useSpeciesDataActions(deps));

    await act(async () => {
      await result.current.seedSpeciesSampleData('Rabbit');
    });

    expect(recorded.replaced).toHaveLength(1);
    expect(recorded.replaced[0].settings.dismissedTaskGroupKeys?.rabbit).toBeUndefined();
    expect(recorded.notifications[0]).toContain('Loaded 6-generation testing dataset for Rabbit.');
  });

  it('seeds every species with the sample task ids dropped from the ignored list', async () => {
    const recorded = emptyRecorded();
    const base = makeEmptySnapshot();
    const snapshot = {
      ...base,
      settings: { ...base.settings, ignoredTaskIds: ['seed-rabbit-task-1', 'keeper-task-9'] },
    };
    const deps = makeDeps(snapshot, recorded);

    await seedAllPredefinedSpeciesAction(deps);

    const written = recorded.replaced[0];
    expect(written.settings.ignoredTaskIds).toEqual(['keeper-task-9']);
    expect(written.settings.dismissedTaskGroupKeys).toEqual({});
  });
});

describe('the hook-only whole-workspace resets', () => {
  it('clears the records and keeps the species profiles', async () => {
    const recorded = emptyRecorded();
    const deps = makeDeps(makeEmptySnapshot({ animals: [makeAnimal('rabbit-1')] }), recorded);
    const { result } = renderHook(() => useSpeciesDataActions(deps));

    await act(async () => {
      await result.current.clearAllRecordsKeepSpecies();
    });

    const written = recorded.replaced[0];
    expect(written.animals).toEqual([]);
    expect(written.speciesProfiles.length).toBeGreaterThan(0);
    expect(recorded.notifications).toEqual([
      'Deleted all animal, photo, breeding, and task data across all species.',
    ]);
  });

  it('restores the factory workspace and sends the keeper home', async () => {
    const recorded = emptyRecorded();
    const deps = makeDeps(makeEmptySnapshot({ animals: [makeAnimal('rabbit-1')] }), recorded);
    const { result } = renderHook(() => useSpeciesDataActions(deps));

    await act(async () => {
      await result.current.restoreFactoryDefaults();
    });

    expect(recorded.replaced).toHaveLength(1);
    expect(recorded.routes).toEqual(['home']);
    expect(recorded.activeSpeciesNames.length).toBe(1);
    expect(recorded.notifications).toEqual([
      'Restored app to factory settings, theme palette, and 9 starter species herds.',
    ]);
  });

  it('finishes Getting Started through the callback the store exposes', async () => {
    const recorded = emptyRecorded();
    const deps = makeDeps(makeEmptySnapshot(), recorded);
    const { result } = renderHook(() => useSpeciesDataActions(deps));

    await act(async () => {
      await result.current.completeGettingStarted({
        workspaceName: 'Night Farm',
        speciesNames: ['Rabbit'],
        mode: 'empty',
      });
    });

    expect(recorded.replaced).toHaveLength(1);
    expect(recorded.routes).toEqual(['home']);
    expect(recorded.notifications).toEqual([
      'Workspace ready. Register your first animal when you are.',
    ]);
  });

  it('opens the deep-linked Herd screen once setup closes', async () => {
    const recorded = emptyRecorded();
    const deps = makeDeps(makeEmptySnapshot(), recorded);
    window.history.replaceState({ pendingSetupRoute: 'herd' }, '', '/');
    try {
      await completeGettingStartedAction(deps, {
        workspaceName: 'Night Farm',
        speciesNames: ['Rabbit'],
        mode: 'empty',
      });
      expect(window.history.state?.pendingSetupRoute).toBeNull();
    } finally {
      window.history.replaceState({}, '', '/');
    }

    expect(recorded.routes).toEqual(['herd']);
  });
});

describe('a sample choice with only blank names', () => {
  it('trims the names away and asks for a species instead of writing', async () => {
    const recorded = emptyRecorded();
    const deps = makeDeps(makeEmptySnapshot(), recorded);

    await addSampleDataForSpeciesAction(deps, ['   ', '\t', '']);

    expect(recorded.notifications).toEqual([
      'Choose at least one species before loading sample data.',
    ]);
    expect(recorded.replaced).toEqual([]);
    expect(recorded.reloads).toBe(0);
  });
});

describe('finishing Getting Started on the import path', () => {
  it('records the choice and points the keeper at an import instead of seeding herds', async () => {
    const recorded = emptyRecorded();
    const deps = makeDeps(makeEmptySnapshot(), recorded);

    await completeGettingStartedAction(deps, {
      workspaceName: 'Night Farm',
      speciesNames: ['Rabbit'],
      mode: 'import',
    });

    expect(recorded.replaced).toHaveLength(1);
    const written = recorded.replaced[0];
    expect(written.settings.workspaceName).toBe('Night Farm');
    expect(written.settings.workspaceNameOnboarded).toBe(true);
    expect(written.animals).toEqual([]);
    expect(recorded.activeSpeciesNames).toEqual([]);
    expect(recorded.notifications).toEqual([
      'Workspace ready. Choose a file or platform to import your records.',
    ]);
  });

  it('writes nothing when the store has no snapshot yet', async () => {
    const recorded = emptyRecorded();
    const deps = makeDeps(null, recorded);

    await completeGettingStartedAction(deps, {
      workspaceName: 'Night Farm',
      speciesNames: ['Rabbit'],
      mode: 'empty',
    });

    expect(recorded.replaced).toEqual([]);
    expect(recorded.notifications).toEqual([]);
  });
});

describe('purges that clear sample links', () => {
  it('keeps several keeper chores linked to sample animals and says how many records were kept', async () => {
    const recorded = emptyRecorded();
    const sampleTask = buildFullPredefinedSampleSnapshot().tasks[0];
    const base = makeEmptySnapshot({
      speciesProfiles: [makeSpeciesProfile('Rabbit')],
      animals: [makeAnimal('seed-rabbit-1', { species: 'Rabbit' })],
    });
    const snapshot: WorkspaceSnapshot = {
      ...base,
      tasks: [1, 2].map((n) => ({
        ...sampleTask,
        id: `task-keeper-${n}`,
        species: 'Rabbit',
        linkedAnimalId: 'seed-rabbit-1',
        linkedAnimalName: 'Seed One',
      })),
    };
    const deps = makeDeps(snapshot, recorded);

    await removeAllSampleDataAction(deps);

    const next = recorded.replaced.at(-1)!;
    expect(next.tasks).toHaveLength(2);
    expect(next.tasks.every((task) => task.linkedAnimalId === '')).toBe(true);
    expect(recorded.notifications[0]).toContain(
      '2 attached records were kept, link cleared.'
    );
  });

  it('keeps a real animal linked to a sample parent and clears the sample parent link', async () => {
    const recorded = emptyRecorded();
    const snapshot = makeEmptySnapshot({
      speciesProfiles: [makeSpeciesProfile('Rabbit')],
      animals: [
        makeAnimal('seed-rabbit-1', { species: 'Rabbit' }),
        makeAnimal('rabbit-real-1', {
          species: 'Rabbit',
          sireId: 'seed-rabbit-1',
          damId: '',
        }),
      ],
    });
    const deps = makeDeps(snapshot, recorded);

    await removeAllSampleDataAction(deps);

    const next = recorded.replaced.at(-1)!;
    const kept = next.animals.find((animal) => animal.id === 'rabbit-real-1');
    expect(kept).toBeTruthy();
    expect(kept?.sireId).toBe('');
    expect(next.animals).toHaveLength(1);
    expect(recorded.notifications[0]).toContain('Removed 1 sample animals');
    expect(recorded.notifications[0]).toContain('Cleared 1 sample parent link on real animals.');
  });
});
