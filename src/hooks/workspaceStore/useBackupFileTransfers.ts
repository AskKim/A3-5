/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Getting whole databases in and out of the browser — a platform export, a
 * SQLite file — without ever letting a bad file replace the live workspace silently.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Backup file transfers and platform import apply, extracted from `useWorkspaceStore`
 * (Q7 slice: backup file transfers).
 *
 * Three rules live here:
 * 1. A SQLite export is refused when the serialized database holds no animals but the live workspace
 *    does. That mismatch is the symptom of a save still in flight, and shipping an empty file over a
 *    full herd is unrecoverable.
 * 2. Every file that replaces the workspace is inspected first (`inspectSqliteRestoreBytes`) and the
 *    import writes a safety rolling backup before the adapter is asked to accept the bytes.
 * 3. A platform import merges instead of replacing: conflicts are resolved by the caller's choices,
 *    imported animals get attention flags, and the resulting snapshot still goes through the same
 *    safety-backup-free path only because it is a merge, not a replacement.
 *
 * The transfer functions are plain actions over ports; `useBackupFileTransfers` is the memoised
 * adapter the store spreads its shared ports into.
 */
import { useCallback } from 'react';
import type { AnimalPhoto, WorkspaceSnapshot } from '../../domain/models';
import type { PreRestoreArchiveInspection } from '../../domain/archiveInspector';
import type { ConflictSelectionMap } from '../../domain/importers/conflictResolver';
import type {
  PlatformImportApplySummary,
  PlatformImportPreview,
} from '../../domain/importers/importerTypes';
import { applyImportConflictAttentionFlags } from '../../domain/animalConflicts';
import { hasWorkspaceDataToProtect } from '../../domain/backupStatus';
import { formatByteSizePure } from '../../domain/imageOptimizationSpec';
import { getAdjustedNowIsoUtc } from '../../storage/storageProtection';
import { logDiagnosticEvent } from '../../storage/crashLogger';
import { invalidateSpeciesSelectorCache } from './speciesSelectors';
import { clearPhotoCache } from './usePhotoCache';
import { nextPaint } from './paintBeforeWrite';
import { runMutation } from './slicePorts';

/** The adapter reads and writes a backup file needs; the full `StorageAdapter` satisfies them. */
export interface BackupFileTransferStoragePort {
  replaceSnapshot(snapshot: WorkspaceSnapshot): Promise<void>;
  saveSettings(settings: WorkspaceSnapshot['settings']): Promise<void>;
  exportRawSqliteBytes(): Promise<Uint8Array | null>;
  inspectRawSqliteBytes?(
    bytes: Uint8Array,
    options?: { lightweightPhotos?: boolean }
  ): Promise<WorkspaceSnapshot>;
  importRawSqliteBytes?(
    bytes: Uint8Array,
    options?: { lightweightPhotos?: boolean }
  ): Promise<WorkspaceSnapshot>;
}

/** The banner the store raises when an import left animals that need a human decision. */
interface ImportConflictAlertDetail {
  message: string;
  speciesNames: string[];
  conflictedCount: number;
}

export interface BackupFileTransfersDeps {
  snapshot: WorkspaceSnapshot | null;
  snapshotRef: { current: WorkspaceSnapshot | null };
  adapterRef: { current: BackupFileTransferStoragePort | null };
  writeQueueRef: { current: Promise<unknown> };
  photoCacheRef: Parameters<typeof clearPhotoCache>[0];
  enqueueStoreMutation: <T>(task: () => Promise<T>) => Promise<T>;
  reloadFromAdapter: () => Promise<void>;
  saveSafetyRollingBackup: (targetSnapshot: WorkspaceSnapshot, note?: string) => Promise<void>;
  clearLocalSyncAndBackupReminderState: () => Promise<void>;
  refreshStorageStatus: () => void;
  refreshVaultAndColdStore: () => void;
  notify: (message: string) => void;
  reportPersistenceFailure: (actionLabel: string, err: unknown) => void;
  setSnapshot: (snapshot: WorkspaceSnapshot) => void;
  setWipedRecoveryContext: (context: null) => void;
  setImportConflictAlert: (alert: ImportConflictAlertDetail | null) => void;
  setActiveSpeciesName: (name: string) => void;
}

/**
 * How many records of one collection the write added: an id the workspace already held is not a
 * new record, so a re-import of the same file answers zero.
 */
function countNewRecordIds(
  before: ReadonlyArray<{ id: string }>,
  after: ReadonlyArray<{ id: string }>
): number {
  const seen = new Set(before.map((record) => record.id));
  let added = 0;
  for (const record of after) {
    if (!seen.has(record.id)) added += 1;
  }
  return added;
}

/** Every collection the hub's merge button may add to; the preview names these as its records. */
function countNewRecords(
  before: WorkspaceSnapshot,
  after: WorkspaceSnapshot
): number {
  return (
    countNewRecordIds(before.breedings, after.breedings) +
    countNewRecordIds(before.careLogs, after.careLogs) +
    countNewRecordIds(before.tasks, after.tasks) +
    countNewRecordIds(before.cages, after.cages) +
    countNewRecordIds(before.shows, after.shows)
  );
}

/**
 * Animals whose weight the write filled in or changed. A spreadsheet's `Weight` column becomes
 * `animal.weightGrams` and adds no care entry, so this is where a keeper's weights are counted: the
 * animals, not the file's rows, decide the number, and a re-import of the same weight adds none.
 */
function countWeightsLanded(before: WorkspaceSnapshot, after: WorkspaceSnapshot): number {
  const weightBefore = new Map(before.animals.map((animal) => [animal.id, animal.weightGrams]));
  let landed = 0;
  for (const animal of after.animals) {
    if (animal.weightGrams <= 0) continue;
    const was = weightBefore.get(animal.id);
    if (was === undefined || was !== animal.weightGrams) landed += 1;
  }
  return landed;
}

/** Sire and dam links among the animals a snapshot holds. */
function countParentLinks(snapshot: WorkspaceSnapshot): number {
  const ids = new Set(snapshot.animals.map((animal) => animal.id));
  let links = 0;
  for (const animal of snapshot.animals) {
    if (animal.sireId && ids.has(animal.sireId)) links += 1;
    if (animal.damId && ids.has(animal.damId)) links += 1;
  }
  return links;
}

/** Parent links the write added: what the herd holds now, less what it held before. */
function countParentLinksLanded(before: WorkspaceSnapshot, after: WorkspaceSnapshot): number {
  return Math.max(0, countParentLinks(after) - countParentLinks(before));
}

/** What one merge added to the herd, in the numbers the import toast is allowed to print. */
export interface PlatformImportGained {
  readonly animals: number;
  readonly parentLinks: number;
  readonly weights: number;
  readonly breedings: number;
  readonly careJournalEntries: number;
}

function countOf(count: number, one: string, many: string): string {
  return `${count} ${count === 1 ? one : many}`;
}

/**
 * The sentence a keeper reads after a merge. Every number is something the write added, and every
 * zero names what it is zero of in the words the screens use (`care journal`, not `logs`), so a
 * keeper is never told zero while the data moved.
 */
export function describePlatformImportComplete(
  platformName: string,
  gained: PlatformImportGained
): string {
  return (
    `${platformName} import complete: ${countOf(gained.animals, 'new animal', 'new animals')} ` +
    `(${countOf(gained.parentLinks, 'parent link', 'parent links')}), ` +
    `${countOf(gained.weights, 'weight', 'weights')} saved on the animals, ` +
    `${countOf(gained.breedings, 'breeding', 'breedings')}, ` +
    `${countOf(gained.careJournalEntries, 'care journal entry', 'care journal entries')}`
  );
}

interface BackupFileTransfers {
  applyPlatformImportPreview: (
    preview: PlatformImportPreview,
    optimizedPhotos?: AnimalPhoto[],
    conflictSelections?: ConflictSelectionMap
  ) => Promise<PlatformImportApplySummary | void>;
  exportSqliteBytes: () => Promise<Uint8Array | null>;
  inspectSqliteRestoreBytes: (
    bytes: Uint8Array,
    fileName?: string
  ) => Promise<PreRestoreArchiveInspection>;
  importSqliteBytes: (bytes: Uint8Array) => Promise<void>;
}

/**
 * Read the SQLite bytes only after every queued write has settled. A zero-animal file is rejected
 * when the live snapshot still holds animals: that pair means the serialize raced a pending save.
 */
export async function exportSqliteBytesAction(
  deps: Pick<BackupFileTransfersDeps, 'writeQueueRef' | 'snapshotRef' | 'adapterRef'>
): Promise<Uint8Array | null> {
  await deps.writeQueueRef.current.catch(() => undefined);
  const adapter = deps.adapterRef.current!;
  const bytes = await adapter.exportRawSqliteBytes();
  const liveAnimalCount = deps.snapshotRef.current?.animals.length ?? 0;
  if (bytes && liveAnimalCount > 0 && adapter.inspectRawSqliteBytes) {
    const inspected = await adapter.inspectRawSqliteBytes(bytes, { lightweightPhotos: true });
    if (inspected.animals.length === 0) {
      throw new Error(
        `Blocked empty SQLite export: serialized database has 0 animals while ${liveAnimalCount} animal(s) are loaded in memory. Please wait for pending saves or export a JSON backup.`
      );
    }
  }
  return bytes;
}

/** Compare an incoming file with the live workspace before anything is replaced. */
export async function inspectSqliteRestoreBytesAction(
  deps: Pick<BackupFileTransfersDeps, 'snapshot' | 'snapshotRef' | 'adapterRef'>,
  bytes: Uint8Array,
  fileName = 'backup.sqlite'
): Promise<PreRestoreArchiveInspection> {
  const adapter = deps.adapterRef.current!;
  if (!adapter.inspectRawSqliteBytes) {
    throw new Error('SQLite inspection is unavailable in this browser.');
  }
  const incomingSnap = await adapter.inspectRawSqliteBytes(bytes, { lightweightPhotos: true });
  const baseSnap = deps.snapshotRef.current ?? deps.snapshot ?? incomingSnap;
  const { inspectSnapshotBeforeRestorePure } = await import('../../domain/archiveInspector');
  return inspectSnapshotBeforeRestorePure(incomingSnap, baseSnap, {
    fileName,
    sourceFormat: 'sqlite',
  });
}

/**
 * Replace the workspace with a SQLite file. The safety rolling backup is written first, the incoming
 * settings are stripped of the old reminder state, and the sync outbox is cleared so the restored
 * rows are not re-uploaded as edits.
 */
export async function importSqliteBytesAction(
  deps: BackupFileTransfersDeps,
  bytes: Uint8Array
): Promise<void> {
  return runMutation(deps, async () => {
    const currentSnapshot = deps.snapshotRef.current;
    try {
      invalidateSpeciesSelectorCache();
      if (currentSnapshot && hasWorkspaceDataToProtect(currentSnapshot)) {
        await deps.saveSafetyRollingBackup(currentSnapshot, 'Pre-SQLite-import safety snapshot');
      }
      clearPhotoCache(deps.photoCacheRef);
      const adapter = deps.adapterRef.current!;
      if (!adapter.importRawSqliteBytes) {
        throw new Error('SQLite import is unavailable in this browser.');
      }
      const snap = await adapter.importRawSqliteBytes(bytes, { lightweightPhotos: true });
      if (snap.settings.lastBackupMeta || snap.settings.backupReminderSnoozedUntilMs) {
        const cleanedSettings = {
          ...snap.settings,
          lastBackupMeta: undefined,
          backupReminderSnoozedUntilMs: undefined,
        };
        await adapter.saveSettings(cleanedSettings);
        snap.settings = cleanedSettings;
      }
      await deps.clearLocalSyncAndBackupReminderState();
      deps.snapshotRef.current = snap;
      deps.setSnapshot(snap);
      deps.setWipedRecoveryContext(null);
      void deps.refreshStorageStatus();
      void deps.refreshVaultAndColdStore();
      deps.notify(
        `Loaded SQLite database (${snap.animals.length} animal${snap.animals.length === 1 ? '' : 's'}, ${(snap.animalPhotos ?? []).length} photo${(snap.animalPhotos ?? []).length === 1 ? '' : 's'}).`
      );
    } catch (err) {
      deps.reportPersistenceFailure('load SQLite database file', err);
      throw err;
    }
  });
}

export function useBackupFileTransfers(deps: BackupFileTransfersDeps): BackupFileTransfers {
  const {
    snapshot,
    snapshotRef,
    adapterRef,
    writeQueueRef,
    photoCacheRef,
    enqueueStoreMutation,
    reloadFromAdapter,
    saveSafetyRollingBackup,
    clearLocalSyncAndBackupReminderState,
    refreshStorageStatus,
    refreshVaultAndColdStore,
    notify,
    reportPersistenceFailure,
    setSnapshot,
    setWipedRecoveryContext,
    setImportConflictAlert,
    setActiveSpeciesName,
  } = deps;

  const applyPlatformImportPreview = useCallback(
    async (
      preview: PlatformImportPreview,
      optimizedPhotos: AnimalPhoto[] = [],
      conflictSelections: ConflictSelectionMap = {}
    ) => {
      return enqueueStoreMutation(async (): Promise<PlatformImportApplySummary | void> => {
        const currentSnapshot = snapshotRef.current;
        if (!currentSnapshot) return;

        try {
          invalidateSpeciesSelectorCache();
          // This door has no shared installer, so it clears the previous file's sentence itself.
          setImportConflictAlert(null);
          const { resolveAnimalsWithConflictChoices } =
            await import('../../domain/importers/conflictResolver');
          const resolvedAnimals = resolveAnimalsWithConflictChoices(
            preview.animals,
            currentSnapshot,
            conflictSelections
          );

          let localAdjustedSnapshot = currentSnapshot;
          let incomingSpeciesProfiles = preview.newSpeciesProfiles;
          if (preview.newSpeciesProfiles.length > 0) {
            const ts = getAdjustedNowIsoUtc();
            const offset = preview.newSpeciesProfiles.length;
            incomingSpeciesProfiles = preview.newSpeciesProfiles.map((sp, idx) => ({
              ...sp,
              sortOrder: idx,
              updatedAt: ts,
            }));
            localAdjustedSnapshot = {
              ...currentSnapshot,
              speciesProfiles: currentSnapshot.speciesProfiles.map((sp, idx) => ({
                ...sp,
                sortOrder: idx + offset,
              })),
            };
          }

          const incoming: WorkspaceSnapshot = {
            settings: localAdjustedSnapshot.settings,
            speciesProfiles: incomingSpeciesProfiles,
            animals: resolvedAnimals,
            animalPhotos: optimizedPhotos,
            cages: preview.cages,
            breedings: preview.breedings,
            tasks: preview.tasks,
            careLogs: preview.careLogs,
            shows: preview.shows,
            feedBatches: [],
            feedAllocations: [],
            ledgerEntries: [],
            processingLogs: [],
            youthProjectBooks: [],
            clientContacts: [],
            waitlistEntries: [],
            animalReservations: [],
            woolHarvests: [],
            mileageLogs: [],
            journalEntries: [],
            judgeClubs: [],
            judgeAssignments: [],
            judgeExpenses: [],
          };
          const { mergeWorkspaceSnapshots } = await import('../../domain/syncAndExports');
          const merged = mergeWorkspaceSnapshots(localAdjustedSnapshot, incoming);
          const importedIds = new Set(resolvedAnimals.map((a) => a.id));
          const flagRes = applyImportConflictAttentionFlags(merged.snapshot.animals, importedIds);
          let finalSnapshot: WorkspaceSnapshot = {
            ...merged.snapshot,
            animals: flagRes.animals,
          };
          // Importing a species' records removes that species' sample rows in the same single
          // write: merge mode must never leave the sample herd standing beside the real one. The
          // loop lives in the sample-data module, so it loads with the purge it runs, not at boot.
          const removedSampleNote = await (async (): Promise<string> => {
            if (preview.speciesDetected.length === 0) return '';
            const { purgeImportedSpeciesSamplesPure } = await import('../../domain/sampleData');
            const purge = purgeImportedSpeciesSamplesPure(finalSnapshot, preview.speciesDetected);
            finalSnapshot = purge.snapshot;
            return purge.note;
          })();
          notify(`Merging ${resolvedAnimals.length} ${preview.platformName} animals into the local database…`);
          // Paint the note before the write takes the main thread.
          await nextPaint();
          await adapterRef.current!.replaceSnapshot(finalSnapshot);
          await reloadFromAdapter();
          if (flagRes.alertMessage) {
            const spNames = Array.from(
              new Set(
                flagRes.animals
                  .filter((a) => flagRes.conflictedAnimalIds.includes(a.id))
                  .map((a) => a.species)
              )
            );
            setImportConflictAlert({
              message: flagRes.alertMessage,
              speciesNames: spNames,
              conflictedCount: flagRes.conflictedAnimalIds.length,
            });
            logDiagnosticEvent({
              level: 'warn',
              category: 'storage',
              message: `${preview.platformName} import conflict alert: ${flagRes.alertMessage}`,
            });
          }
          if (preview.speciesDetected.length === 1) {
            setActiveSpeciesName(preview.speciesDetected[0]);
          } else if (preview.newSpeciesProfiles.length > 0) {
            setActiveSpeciesName(preview.newSpeciesProfiles[0].name);
          }
          const origPhotoBytes = optimizedPhotos.reduce((acc, p) => acc + p.originalBytes, 0);
          const storedPhotoBytes = optimizedPhotos.reduce((acc, p) => acc + p.storedBytes, 0);
          const photoSummary =
            optimizedPhotos.length > 0
              ? `, ${optimizedPhotos.length} optimized photos (${formatByteSizePure(
                  origPhotoBytes
                )} → ${formatByteSizePure(storedPhotoBytes)})`
              : '';
          const newSpSummary =
            preview.newSpeciesProfiles.length > 0
              ? `, +${preview.newSpeciesProfiles.length} custom species (${preview.newSpeciesProfiles
                  .map((s) => s.name)
                  .join(', ')})`
              : '';
          // The same sentences the native restore prints, so neither door loses a value in silence.
          const warningNote = preview.warnings.join(' ');
          // The counts are read from the two snapshots, so the toast and the hub report what the herd
          // gained rather than what the file offered: a second import of the same file adds nothing
          // and says so, and the weights a spreadsheet stores on the animals get their own number.
          const gained: PlatformImportGained = {
            animals: countNewRecordIds(currentSnapshot.animals, finalSnapshot.animals),
            parentLinks: countParentLinksLanded(currentSnapshot, finalSnapshot),
            weights: countWeightsLanded(currentSnapshot, finalSnapshot),
            breedings: countNewRecordIds(currentSnapshot.breedings, finalSnapshot.breedings),
            careJournalEntries: countNewRecordIds(currentSnapshot.careLogs, finalSnapshot.careLogs),
          };
          notify(
            `${describePlatformImportComplete(preview.platformName, gained)}${photoSummary}${newSpSummary}.${removedSampleNote}${
              warningNote && ` ${warningNote}`
            }${
              flagRes.alertMessage ? ` ${flagRes.alertMessage}` : ''
            }`
          );
          return {
            platformName: preview.platformName,
            animalCount: gained.animals,
            weightCount: gained.weights,
            recordCount: countNewRecords(currentSnapshot, finalSnapshot),
          };
        } catch (err) {
          reportPersistenceFailure(`import ${preview.platformName} data`, err);
          throw err;
        }
      });
    },
    [enqueueStoreMutation, reloadFromAdapter, notify, reportPersistenceFailure]
  );

  const exportSqliteBytes = useCallback(
    () => exportSqliteBytesAction({ writeQueueRef, snapshotRef, adapterRef }),
    [writeQueueRef, snapshotRef, adapterRef]
  );

  const inspectSqliteRestoreBytes = useCallback(
    (bytes: Uint8Array, fileName = 'backup.sqlite') =>
      inspectSqliteRestoreBytesAction({ snapshot, snapshotRef, adapterRef }, bytes, fileName),
    [snapshot, snapshotRef, adapterRef]
  );

  const importSqliteBytes = useCallback(
    (bytes: Uint8Array) =>
      importSqliteBytesAction(
        {
          snapshot,
          snapshotRef,
          adapterRef,
          writeQueueRef,
          photoCacheRef,
          enqueueStoreMutation,
          reloadFromAdapter,
          saveSafetyRollingBackup,
          clearLocalSyncAndBackupReminderState,
          refreshStorageStatus,
          refreshVaultAndColdStore,
          notify,
          reportPersistenceFailure,
          setSnapshot,
          setWipedRecoveryContext,
          setImportConflictAlert,
          setActiveSpeciesName,
        },
        bytes
      ),
    [
      snapshot,
      snapshotRef,
      adapterRef,
      writeQueueRef,
      photoCacheRef,
      enqueueStoreMutation,
      reloadFromAdapter,
      saveSafetyRollingBackup,
      clearLocalSyncAndBackupReminderState,
      refreshStorageStatus,
      refreshVaultAndColdStore,
      notify,
      reportPersistenceFailure,
      setSnapshot,
      setWipedRecoveryContext,
      setImportConflictAlert,
      setActiveSpeciesName,
    ]
  );

  return { applyPlatformImportPreview, exportSqliteBytes, inspectSqliteRestoreBytes, importSqliteBytes };
}
