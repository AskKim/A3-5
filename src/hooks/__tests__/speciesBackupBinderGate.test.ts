/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A species backup used to carry printable binder files even after the binder
 * module was switched off, and the saved line mentioned them. This test pins both builds: with the
 * module on, the archive holds a binder file and the line names it; with it off, the archive holds no
 * binder file and the line holds no binder word.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Defect BIND-2 (`src/hooks/workspaceStore/useSpeciesDataActions.ts`). The action did not pass
 * `includeBinders`, so `buildCompleteBackupZipFiles` fell back to its `true` default and wrote binder
 * files from a module the keeper had switched off.
 *
 * The test reads the options the action really passed, then builds the archive with the real domain
 * builder from those same options, so it proves the wiring and the archive together. Both cases failed
 * on the old tree, because the action passed no `includeBinders` at all: the "off" case then had the
 * builder's `true` default write a `binder/` file, and the "on" case could not be pinned either. The
 * "on" case stays so the gate cannot be satisfied by switching binders off everywhere.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { WorkspaceSnapshot } from '../../domain/models';
import { buildCompleteBackupZipFiles } from '../../domain/backupArchive';
import { makeAnimal, makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import { buildCompleteBackupZipToOpfsTmpOffThread } from '../../storage/offThreadWorkerClient';
import { downloadTempOpfsExport } from '../../utils/webFileActions';
import { createBudgetedPhotoCache } from '../workspaceStore/usePhotoCache';
import {
  exportTimestampedSpeciesBackupAction,
  type SpeciesDataActionsDeps,
} from '../workspaceStore/useSpeciesDataActions';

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

vi.mock('../../utils/webFileActions', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../utils/webFileActions')>();
  return { ...actual, downloadTempOpfsExport: vi.fn(async () => undefined) };
});

/** Module ids this file hides or forces on; the real predicate handles every other id. */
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

interface Recorded {
  notifications: string[];
  exported: Array<[string, string | undefined]>;
}

function makeDeps(snapshot: WorkspaceSnapshot, recorded: Recorded): SpeciesDataActionsDeps {
  return {
    enqueueStoreMutation: (task) => task(),
    snapshotRef: { current: snapshot },
    deviceId: 'device-test',
    nextEntityRev: (_id, rev) => (rev ?? 0) + 1,
    allocateNextLogicalCounter: () => 1,
    nowIsoUtc: () => '2026-12-10T00:00:00.000Z',
    recordOutboxOps: async () => {},
    reloadFromAdapter: async () => {},
    notify: (message) => recorded.notifications.push(message),
    reportPersistenceFailure: () => {},
    adapterRef: { current: { replaceSnapshot: async () => {} } },
    snapshot,
    saveSafetyRollingBackup: async () => {},
    photoCacheRef: { current: createBudgetedPhotoCache() },
    selectedAnimalId: null,
    pedigreeAnimalId: null,
    setSelectedAnimalId: () => {},
    setPedigreeAnimalId: () => {},
    clearLocalSyncAndBackupReminderState: async () => {},
    hydrateSnapshotForExport: async (target) => target!,
    recordBackupExport: async (format, fileName) => {
      recorded.exported.push([format, fileName]);
    },
    setPedigreeGenerations: () => {},
    setActiveSpeciesName: () => {},
    setRoute: () => {},
  };
}

function snapshotWithOneRabbit(): WorkspaceSnapshot {
  return makeEmptySnapshot({ animals: [makeAnimal('rabbit-1')] });
}

beforeEach(() => {
  vi.mocked(buildCompleteBackupZipToOpfsTmpOffThread).mockClear();
  vi.mocked(downloadTempOpfsExport).mockClear();
  HIDDEN_MODULES.clear();
  FORCED_MODULES.clear();
});

/** Runs the action and hands back the archive options it really passed to the builder. */
async function exportAndReadOptions() {
  const recorded: Recorded = { notifications: [], exported: [] };
  const snapshot = snapshotWithOneRabbit();
  await exportTimestampedSpeciesBackupAction(makeDeps(snapshot, recorded), 'Rabbit', 'manual');

  const call = vi.mocked(buildCompleteBackupZipToOpfsTmpOffThread).mock.calls[0];
  expect(call).toBeTruthy();
  return { options: call![2], snapshot, recorded };
}

describe('a species backup and the binder module (BIND-2)', () => {
  it('holds a binder file, and names it, when the binder export is on', async () => {
    FORCED_MODULES.add('binder-export');

    const { options, snapshot, recorded } = await exportAndReadOptions();

    expect(options).toMatchObject({ includeBinders: true });

    const built = buildCompleteBackupZipFiles(snapshot, 'Rabbit', options);
    const binderPaths = Object.keys(built.zipFiles).filter((path) => path.startsWith('binder/'));
    expect(binderPaths.length).toBeGreaterThan(0);
    expect(built.binderCount).toBe(binderPaths.length);
    expect(recorded.notifications[0]).toContain('Printable Binder included');
  });

  it('writes no binder file, and says no binder word, when the binder export is off', async () => {
    HIDDEN_MODULES.add('binder-export');

    const { options, snapshot, recorded } = await exportAndReadOptions();

    expect(options).toMatchObject({ includeBinders: false });

    const built = buildCompleteBackupZipFiles(snapshot, 'Rabbit', options);
    const binderPaths = Object.keys(built.zipFiles).filter((path) => path.startsWith('binder/'));
    expect(binderPaths).toEqual([]);
    expect(built.binderCount).toBe(0);
    expect(recorded.notifications[0]).not.toMatch(/binder/i);
    // The sentence still reads whole: it ends on the counts the archive reported.
    expect(recorded.notifications[0]).toContain('(3 animals, 2 photos)');
  });
});
