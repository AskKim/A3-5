import { afterEach, describe, expect, it, vi } from 'vitest';
import type { WorkspaceSnapshot } from '../../domain/models';
import { makeAnimal, makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import { downloadTempOpfsExport } from '@utils/webFileActions';
import { buildCompleteBackupZipToOpfsTmpOffThread } from '../../storage/offThreadWorkerClient';
import { buildSpeciesZipBackupFileName } from '../../domain/syncAndExports';
import {
  exportTimestampedSpeciesBackupAction,
  migrateAnimalsSpeciesAction,
  type SpeciesBackupAndMigrationDeps,
} from '../workspaceStore/useSpeciesBackupAndMigration';

vi.mock('@utils/webFileActions', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@utils/webFileActions')>();
  return { ...actual, downloadTempOpfsExport: vi.fn(async () => {}) };
});

vi.mock('../../storage/offThreadWorkerClient', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../storage/offThreadWorkerClient')>();
  return {
    ...actual,
    buildCompleteBackupZipToOpfsTmpOffThread: vi.fn(async () => ({
      opfsTempFileName: null,
      blob: null,
      animalCount: 3,
      photoCount: 2,
      binderCount: 1,
    })),
  };
});

vi.mock('../../domain/syncAndExports', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../domain/syncAndExports')>();
  return {
    ...actual,
    buildSpeciesZipBackupFileName: vi.fn(
      (_workspaceName: string, speciesName: string, reason: string) =>
        `herd-${speciesName}-${reason}.zip`
    ),
  };
});

/** Module ids this file switches off or forces on; the real predicate handles every other id. */
const { HIDDEN_MODULES, FORCED_MODULES } = vi.hoisted(() => ({
  HIDDEN_MODULES: new Set<string>(),
  FORCED_MODULES: new Set<string>(),
}));

vi.mock('@engine/primitives/appConfig', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@engine/primitives/appConfig')>();
  return {
    ...actual,
    isModuleEnabled: (config: Parameters<typeof actual.isModuleEnabled>[0], id: string) => {
      if (HIDDEN_MODULES.has(id)) return false;
      return FORCED_MODULES.has(id) || actual.isModuleEnabled(config, id);
    },
  };
});

afterEach(() => {
  HIDDEN_MODULES.clear();
  FORCED_MODULES.clear();
});

function createDeps(snapshot: WorkspaceSnapshot | null = makeEmptySnapshot()) {
  const replaced: WorkspaceSnapshot[] = [];
  const recordOutboxOps = vi.fn(async () => {});
  const recordBackupExport = vi.fn(async () => {});
  const hydrateSnapshotForExport = vi.fn(async (target: WorkspaceSnapshot) => target);
  const saveSafetyRollingBackup = vi.fn(async () => {});
  const reloadFromAdapter = vi.fn(async () => {});
  const notify = vi.fn();
  const reportPersistenceFailure = vi.fn();
  const clearedSelection: Array<string | null> = [];
  const clearedPedigree: Array<string | null> = [];

  const deps: SpeciesBackupAndMigrationDeps = {
    enqueueStoreMutation: async (task) => task(),
    snapshotRef: { current: snapshot },
    adapterRef: {
      current: {
        replaceSnapshot: async (next) => {
          replaced.push(next);
        },
      },
    },
    deviceId: 'device-test',
    allocateNextLogicalCounter: () => 1,
    recordOutboxOps,
    reloadFromAdapter,
    notify,
    reportPersistenceFailure,
    saveSafetyRollingBackup,
    snapshot,
    hydrateSnapshotForExport,
    recordBackupExport,
    selectedAnimalId: null,
    pedigreeAnimalId: null,
    setSelectedAnimalId: (id) => {
      clearedSelection.push(id);
    },
    setPedigreeAnimalId: (id) => {
      clearedPedigree.push(id);
    },
  };

  return {
    deps,
    replaced,
    recordOutboxOps,
    recordBackupExport,
    hydrateSnapshotForExport,
    saveSafetyRollingBackup,
    reloadFromAdapter,
    notify,
    reportPersistenceFailure,
    clearedSelection,
    clearedPedigree,
  };
}

describe('exportTimestampedSpeciesBackupAction', () => {
  it('exportTimestampedSpeciesBackupAction does nothing when the workspace is not loaded', async () => {
    const h = createDeps(null);

    await exportTimestampedSpeciesBackupAction(h.deps, 'Rabbit');

    expect(buildSpeciesZipBackupFileName).not.toHaveBeenCalled();
    expect(h.notify).not.toHaveBeenCalled();
  });

  it('builds a species-scoped archive, downloads it and records the export', async () => {
    // `binder-export` is hidden in the shipped build; this case is the binder-inclusive archive.
    FORCED_MODULES.add('binder-export');
    const h = createDeps();

    await exportTimestampedSpeciesBackupAction(h.deps, 'Rabbit', 'manual');

    expect(buildSpeciesZipBackupFileName).toHaveBeenCalledWith(
      'Meadowbrook Rabbitry',
      'Rabbit',
      'manual'
    );
    expect(h.hydrateSnapshotForExport).toHaveBeenCalledWith(h.deps.snapshot, 'Rabbit');
    expect(buildCompleteBackupZipToOpfsTmpOffThread).toHaveBeenCalledWith(
      h.deps.snapshot,
      'Rabbit',
      {
        backupScope: 'species',
        backupReason: 'manual',
        targetSpecies: 'Rabbit',
        includeBinders: true,
      }
    );
    expect(downloadTempOpfsExport).toHaveBeenCalledWith(
      'herd-Rabbit-manual.zip',
      expect.objectContaining({ animalCount: 3 }),
      'application/zip'
    );
    expect(h.recordBackupExport).toHaveBeenCalledWith('zip', 'herd-Rabbit-manual.zip');
    expect(h.notify).toHaveBeenCalledWith(
      'Saved Rabbit backup archive: herd-Rabbit-manual.zip (3 animals, 2 photos, records CSV, Printable Binder included)'
    );
  });

  it('asks for no binders while the binder-export module is hidden', async () => {
    const h = createDeps();

    await exportTimestampedSpeciesBackupAction(h.deps, 'Rabbit', 'manual');

    expect(buildCompleteBackupZipToOpfsTmpOffThread).toHaveBeenCalledWith(
      h.deps.snapshot,
      'Rabbit',
      expect.objectContaining({ includeBinders: false })
    );
  });
});

describe('migrateAnimalsSpeciesAction', () => {
  it('does nothing when no animals are selected and the whole species was not asked for', async () => {
    const h = createDeps();

    const result = await migrateAnimalsSpeciesAction(h.deps, [], 'Sheep');

    expect(result).toBeNull();
    expect(h.saveSafetyRollingBackup).not.toHaveBeenCalled();
    expect(h.replaced).toHaveLength(0);
  });

  it('takes a safety snapshot, rewrites the snapshot, records the delta and reports the count', async () => {
    const snapshot = makeEmptySnapshot({
      animals: [makeAnimal('animal-1'), makeAnimal('animal-2'), makeAnimal('animal-3')],
    });
    const h = createDeps(snapshot);

    const result = await migrateAnimalsSpeciesAction(h.deps, ['animal-1', 'animal-2'], 'Sheep');

    expect(result?.animalsMigrated).toBe(2);
    expect(result?.targetSpecies).toBe('Sheep');
    expect(h.saveSafetyRollingBackup).toHaveBeenCalledTimes(1);
    expect(h.replaced).toHaveLength(1);
    expect(h.replaced[0].animals.map((a) => a.species)).toEqual(['Sheep', 'Sheep', 'Rabbit']);
    expect(h.recordOutboxOps).toHaveBeenCalledTimes(1);
    expect(h.reloadFromAdapter).toHaveBeenCalledTimes(1);
    expect(h.notify.mock.calls.map((c) => c[0])).toEqual([
      'Moving 2 animals to Sheep…',
      'Moved 2 animals to Sheep.',
    ]);
  });

  it('clears only the selections that moved species', async () => {
    const snapshot = makeEmptySnapshot({
      animals: [makeAnimal('animal-1'), makeAnimal('animal-2')],
    });
    const h = createDeps(snapshot);
    h.deps.selectedAnimalId = 'animal-1';
    h.deps.pedigreeAnimalId = 'animal-2';

    await migrateAnimalsSpeciesAction(h.deps, ['animal-1'], 'Sheep');

    expect(h.clearedSelection).toEqual([null]);
    expect(h.clearedPedigree).toEqual([]);
  });

  it('reports a failed write and returns null without claiming success', async () => {
    const snapshot = makeEmptySnapshot({ animals: [makeAnimal('animal-1')] });
    const h = createDeps(snapshot);
    h.deps.adapterRef.current = {
      replaceSnapshot: async () => {
        throw new Error('write failed');
      },
    };

    const result = await migrateAnimalsSpeciesAction(h.deps, ['animal-1'], 'Sheep');

    expect(result).toBeNull();
    expect(h.reportPersistenceFailure).toHaveBeenCalledWith(
      'migrate stock to Sheep',
      expect.any(Error)
    );
    // The busy note paints before the write, so a refused write still leaves it on screen.
    expect(h.notify.mock.calls.map((c) => c[0])).toEqual(['Moving 1 animal to Sheep…']);
  });
});
