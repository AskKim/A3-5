// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Backup file transfer paths: rejected write queue, missing SQLite import support, rollback when
 * there was no prior snapshot, platform-import conflict alert, and sample-parent link remapping
 * across tasks, care logs and show results.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { AnimalPhoto, CareLog, ShowEvent, WorkspaceTask } from '../../domain/models';
import type { PlatformImportPreview } from '../../domain/importers/importerTypes';
import { makeAnimal, makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import { BoundedPhotoDataCache } from '../../storage/photoHydration';
import {
  applyPlatformImportPreviewAction,
  exportSqliteBytesAction,
  importSqliteBytesAction,
  resolvePlatformImportIncoming,
} from '../workspaceStore/backupFileTransferUnits';
import type {
  BackupFileTransferStoragePort,
  BackupFileTransfersDeps,
} from '../workspaceStore/backupFileTransferTypes';

const TS = '2026-02-04T00:00:00.000Z';

afterEach(() => {
  window.localStorage.clear();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

function makePreview(overrides: Partial<PlatformImportPreview> = {}): PlatformImportPreview {
  return {
    platformId: 'herdboss',
    platformName: 'HerdBoss',
    archiveNames: ['herdboss-export.json'],
    diagnostics: [],
    stagedPhotos: [],
    stagedPhotosRawBytes: 0,
    missingPhotoZipRefsCount: 0,
    deferredMediaCount: 0,
    deferredMediaBytes: 0,
    deferredMediaSampleNames: [],
    deferredManifestRowCount: 0,
    animalsWithMultipleImagesCount: 0,
    warnings: [],
    speciesDetected: [],
    newSpeciesProfiles: [],
    animals: [],
    matchedExistingAnimalsCount: 0,
    conflicts: [],
    parentLinksResolved: 0,
    placeholderAncestorsCreated: 0,
    cages: [],
    breedings: [],
    tasks: [],
    careLogs: [],
    shows: [],
    schemaDiagnosticReport: '',
    ...overrides,
  };
}

function createDeps(overrides: Partial<BackupFileTransfersDeps> = {}) {
  const snapshot = makeEmptySnapshot();
  const adapter: BackupFileTransferStoragePort = {
    replaceSnapshot: vi.fn(async () => {}),
    saveSettings: vi.fn(async () => {}),
    exportRawSqliteBytes: vi.fn(async () => new Uint8Array([1, 2, 3])),
    inspectRawSqliteBytes: vi.fn(async () => makeEmptySnapshot()),
    importRawSqliteBytes: vi.fn(async () => makeEmptySnapshot()),
  };
  const deps: BackupFileTransfersDeps = {
    snapshot,
    snapshotRef: { current: snapshot },
    adapterRef: { current: adapter },
    writeQueueRef: { current: Promise.resolve() },
    photoCacheRef: { current: new BoundedPhotoDataCache(4, 1024 * 1024) },
    enqueueStoreMutation: async (task) => task(),
    reloadFromAdapter: vi.fn(async () => {}),
    saveSafetyRollingBackup: vi.fn(async () => {}),
    clearLocalSyncAndBackupReminderState: vi.fn(async () => {}),
    refreshStorageStatus: vi.fn(),
    refreshVaultAndColdStore: vi.fn(),
    notify: vi.fn(),
    reportPersistenceFailure: vi.fn(),
    setSnapshot: vi.fn(),
    setWipedRecoveryContext: vi.fn(),
    setImportConflictAlert: vi.fn(),
    setActiveSpeciesName: vi.fn(),
    ...overrides,
  };
  return { deps, adapter, snapshot };
}

describe('backup file transfer guard paths', () => {
  it('continues an SQLite export after a rejected write queue', async () => {
    const { deps } = createDeps();
    deps.writeQueueRef.current = Promise.reject(new Error('queue failed'));

    const bytes = await exportSqliteBytesAction(deps);

    expect(Array.from(bytes ?? [])).toEqual([1, 2, 3]);
  });

  it('rejects an SQLite import this adapter cannot perform', async () => {
    const { deps, adapter } = createDeps();
    adapter.importRawSqliteBytes = undefined;

    await expect(importSqliteBytesAction(deps, new Uint8Array([1]))).rejects.toThrow(
      'This browser cannot load this database backup. Restore a JSON or ZIP backup instead.'
    );
    expect(deps.reportPersistenceFailure).toHaveBeenCalledWith(
      'load SQLite database file',
      expect.any(Error)
    );
  });

  it('rethrows without a rollback when settings fail and no snapshot was loaded before', async () => {
    const { deps, adapter } = createDeps();
    deps.snapshotRef.current = null;
    adapter.saveSettings = vi.fn(async () => {
      throw new Error('settings failed');
    });

    await expect(importSqliteBytesAction(deps, new Uint8Array([1]))).rejects.toThrow(
      'settings failed'
    );
    expect(adapter.replaceSnapshot).not.toHaveBeenCalled();
    expect(deps.reloadFromAdapter).not.toHaveBeenCalled();
  });
});

describe('platform import apply paths', () => {
  it('does nothing when no snapshot is loaded', async () => {
    const { deps } = createDeps();
    deps.snapshotRef.current = null;

    await expect(applyPlatformImportPreviewAction(deps, makePreview())).resolves.toBeUndefined();
    expect(deps.notify).not.toHaveBeenCalled();
  });

  it('raises the conflict alert when duplicate tattoos are imported', async () => {
    const { deps, adapter } = createDeps();
    const preview = makePreview({
      animals: [
        makeAnimal('imp-1', { tattoo: 'DUP', weightGrams: 0 }),
        makeAnimal('imp-2', { tattoo: 'DUP', weightGrams: 0 }),
      ],
    });

    const summary = await applyPlatformImportPreviewAction(deps, preview);

    expect(summary).toMatchObject({ platformName: 'HerdBoss', animalCount: 2 });
    expect(adapter.replaceSnapshot).toHaveBeenCalledTimes(1);
    expect(deps.setImportConflictAlert).toHaveBeenCalledWith(
      expect.objectContaining({
        conflictedCount: 2,
        message: expect.stringContaining('duplicate ID/tattoo'),
      })
    );
    const notices = vi.mocked(deps.notify).mock.calls.map(([message]) => message);
    expect(notices.some((message) => message.includes('duplicate ID/tattoo'))).toBe(true);
  });

  it('rewrites tasks, care logs and show results for skipped sample-parent animals', async () => {
    const seedSire = makeAnimal('seed-sire', { name: 'Sample Sire' });
    const kid = makeAnimal('imp-kid', { sireId: 'seed-sire', weightGrams: 0 });
    const takeover = makeAnimal('seed-rabbit-takeover', { name: 'Takeover', weightGrams: 0 });
    const other = makeAnimal('imp-other', { weightGrams: 0 });
    const current = {
      ...makeEmptySnapshot(),
      animals: [seedSire],
    };
    const preview = makePreview({
      animals: [kid, takeover, other],
      sampleParentChoice: 'skip',
      tasks: [
        {
          id: 't1',
          species: 'Rabbit',
          title: 'Chore',
          category: 'Care',
          priority: 'Normal',
          dueDateIso: '2026-02-01',
          linkedAnimalId: 'seed-rabbit-takeover',
          linkedAnimalName: '',
          linkedBreedingId: '',
          completed: false,
          createdAt: TS,
          updatedAt: TS,
        } satisfies WorkspaceTask,
      ],
      careLogs: [
        {
          id: 'c1',
          species: 'Rabbit',
          animalId: 'imp-kid',
          dateIso: '2026-02-01',
          type: 'Weight Check',
          title: 'Weight',
          weightGrams: 0,
          showLegEarned: false,
          notes: '',
          createdAt: TS,
          updatedAt: TS,
        } satisfies CareLog,
      ],
      shows: [
        {
          id: 's1',
          species: 'Rabbit',
          name: 'Show',
          location: '',
          sanctioningBody: '',
          eventDateIso: '2026-02-01',
          entryDeadlineIso: '',
          enteredAnimalIds: ['seed-rabbit-takeover', 'imp-other'],
          results: [
            {
              animalId: 'seed-rabbit-takeover',
              classPlacement: '',
              awards: [],
              judgeNotes: '',
              legsEarned: 0,
              eLegAttachments: [],
            },
            {
              animalId: 'imp-other',
              classPlacement: '',
              awards: [],
              judgeNotes: '',
              legsEarned: 0,
              eLegAttachments: [],
            },
          ],
          notes: '',
          createdAt: TS,
          updatedAt: TS,
        } satisfies ShowEvent,
        {
          id: 's2',
          species: 'Rabbit',
          name: 'No results',
          location: '',
          sanctioningBody: '',
          eventDateIso: '2026-02-02',
          entryDeadlineIso: '',
          enteredAnimalIds: ['imp-other'],
          notes: '',
          createdAt: TS,
          updatedAt: TS,
        } satisfies ShowEvent,
      ],
    });

    const plan = await resolvePlatformImportIncoming(
      { setImportConflictAlert: vi.fn() },
      preview,
      current,
      [],
      {}
    );

    expect(plan.incoming.tasks[0]?.linkedAnimalId).toBe('');
    expect(plan.incoming.careLogs[0]?.animalId).toBe('');
    expect(plan.incoming.shows[0]?.enteredAnimalIds).toEqual(['imp-other']);
    expect(plan.incoming.shows[0]?.results?.map((r) => r.animalId)).toEqual(['imp-other']);
    expect(plan.incoming.shows[1]?.results).toEqual([]);
    expect(plan.sampleChoiceNote).toContain('Skipped 2 flagged animals');
  });

  it('remaps sample-animal links and filters skipped links from photos and show rows', async () => {
    const seedSire = makeAnimal('seed-sire', { name: 'Sample Sire' });
    const takeover = makeAnimal('seed-rabbit-takeover', {
      name: 'Takeover',
      tattoo: 'T-1',
      weightGrams: 0,
    });
    const outsider = makeAnimal('imp-out', {
      name: 'Outsider',
      sireId: 'seed-sire',
      weightGrams: 0,
    });
    const current = { ...makeEmptySnapshot(), animals: [seedSire] };
    const photo: AnimalPhoto = {
      id: 'p1',
      species: 'Rabbit',
      animalId: 'seed-rabbit-takeover',
      isPrimary: true,
      sortOrder: 0,
      caption: '',
      originalFileName: 'p1.jpg',
      mimeType: 'image/jpeg',
      width: 10,
      height: 10,
      originalBytes: 100,
      storedBytes: 50,
      thumbnailDataUrl: '',
      dataUrl: '',
      createdAt: TS,
      updatedAt: TS,
    };
    const preview = makePreview({
      animals: [takeover, outsider],
      sampleParentChoice: 'keep-mine',
      tasks: [
        {
          id: 't1',
          species: 'Rabbit',
          title: 'Chore',
          category: 'Care',
          priority: 'Normal',
          dueDateIso: '2026-02-01',
          linkedAnimalId: 'seed-rabbit-takeover',
          linkedAnimalName: '',
          linkedBreedingId: '',
          completed: false,
          createdAt: TS,
          updatedAt: TS,
        } satisfies WorkspaceTask,
      ],
      careLogs: [
        {
          id: 'c1',
          species: 'Rabbit',
          animalId: 'seed-rabbit-takeover',
          dateIso: '2026-02-01',
          type: 'Weight Check',
          title: 'Weight',
          weightGrams: 0,
          showLegEarned: false,
          notes: '',
          createdAt: TS,
          updatedAt: TS,
        } satisfies CareLog,
      ],
      shows: [
        {
          id: 's1',
          species: 'Rabbit',
          name: 'Show',
          location: '',
          sanctioningBody: '',
          eventDateIso: '2026-02-01',
          entryDeadlineIso: '',
          enteredAnimalIds: ['seed-rabbit-takeover', 'imp-out'],
          results: [
            {
              animalId: 'seed-rabbit-takeover',
              classPlacement: '',
              awards: [],
              judgeNotes: '',
              legsEarned: 0,
              eLegAttachments: [],
            },
          ],
          notes: '',
          createdAt: TS,
          updatedAt: TS,
        } satisfies ShowEvent,
      ],
    });

    const plan = await resolvePlatformImportIncoming(
      { setImportConflictAlert: vi.fn() },
      preview,
      current,
      [photo],
      {}
    );
    const remappedId = plan.resolvedAnimals.find((a) => a.name === 'Takeover')?.id;

    expect(remappedId).toBeDefined();
    expect(plan.adjustedPhotos[0]?.animalId).toBe(remappedId);
    expect(plan.incoming.tasks[0]?.linkedAnimalId).toBe(remappedId);
    expect(plan.incoming.careLogs[0]?.animalId).toBe(remappedId);
    expect(plan.incoming.shows[0]?.enteredAnimalIds[0]).toBe(remappedId);
    expect(plan.incoming.shows[0]?.results?.[0]?.animalId).toBe(remappedId);
    expect(plan.sampleChoiceNote).toContain('matched a sample animal');
  });
});
