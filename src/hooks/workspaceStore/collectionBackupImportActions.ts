/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The the JSON and archive backup import installers half of the collection actions, kept beside the others so a
 * reader sees one family's save/delete pair instead of forty callbacks in one body.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Split out of `useCollectionActions` (IMP-4xx) with the code moved verbatim. It is still one hook
 * per family, taking the same `CollectionActionsDeps` bundle the composer takes, so every callback
 * keeps its identity rules and its dependency array untouched. Add a new action to the family it
 * belongs to here, not to the composer.
 */
import type { CollectionActionsDeps } from './collectionActionDeps';
import {
  CrmFollowUpReminder,
} from '../../domain/clientCrm';
import {
  normalizeJournalEntry,
} from '../../domain/journal';
import {
  normalizeJudgeAssignment,
  normalizeJudgeClubContact,
  normalizeJudgeExpense,
} from '../../domain/judgeNotebook';
import {
  normalizeMileageLog,
} from '../../domain/mileageTaxLog';
import {
  Animal,
  AnimalReservation,
  ClientContact,
  JournalEntry,
  JudgeAssignment,
  JudgeClubContact,
  JudgeExpense,
  LedgerEntry,
  MileageLog,
  ProcessingLog,
  WaitlistEntry,
  WoolHarvest,
  WorkspaceTask,
  YouthProjectBook,
  generateUuid,
  isSameSpecies,
  normalizeClientKind,
  normalizeLedgerCategory,
  normalizeLedgerEntryType,
  normalizePeltGrade,
  normalizePreferredContactMethod,
  normalizeProcessingStatus,
  normalizeReservationStatus,
  normalizeWaitlistIntent,
  normalizeWaitlistStatus,
  normalizeYouthOrgType,
  normalizeYouthProjectFeedLogs,
  todayDateIso,
  WorkspaceSnapshot,
  buildEmptyFallbackSettings,
} from '../../domain/models';
import {
  createOutboxOperation,
  diffEntityFieldsToOperations,
} from '../../domain/syncOutbox';
import {
  normalizeWoolHarvest,
} from '../../domain/woolFiber';
import {
  isMemoryLikeError,
  logDiagnosticEvent,
} from '../../storage/crashLogger';
import {
  allocateNextLogicalCounter,
} from '../../storage/localSyncChannels';
import {
  getAdjustedNowIsoUtc,
} from '../../storage/storageProtection';
import {
  BackupImportPorts,
  installImportedSnapshot,
} from './backupImportController';
import {
  deleteEntityRecord,
  saveEntityRecord,
} from './entityCrudController';
import {
  invalidateSpeciesSelectorCache,
} from './speciesSelectors';
import {
  clearPhotoCache,
} from './usePhotoCache';
import {
  useReservationSale,
} from './useReservationSale';
import { useCallback, useMemo } from 'react';

export function useCollectionBackupImportActions(deps: CollectionActionsDeps) {
  const {
    adapterRef,
    snapshot,
    snapshotRef,
    saveSafetyRollingBackup,
    notify,
    reportPersistenceFailure,
    enqueueStoreMutation,
    reloadFromAdapter,
    clearLocalSyncAndBackupReminderState,
    setWipedRecoveryContext,
    setImportConflictAlert,
    photoCacheRef,
  } = deps;

  const backupImportPorts = useMemo<BackupImportPorts>(
    () => ({
      snapshotRef,
      saveSafetyRollingBackup,
      clearPhotoCache: () => clearPhotoCache(photoCacheRef),
      replaceSnapshot: (next) => adapterRef.current!.replaceSnapshot(next),
      clearLocalSyncAndBackupReminderState,
      clearWipedRecoveryContext: () => setWipedRecoveryContext(null),
      reloadFromAdapter,
      setImportConflictAlert,
      logDiagnosticEvent,
    }),
    [saveSafetyRollingBackup, clearLocalSyncAndBackupReminderState, reloadFromAdapter]
  );

  const importJsonBackup = useCallback(
    async (jsonText: string, mode: 'merge' | 'replace'): Promise<string[] | undefined> => {
      return enqueueStoreMutation(async () => {
        const currentSnapshot = snapshotRef.current;
        if (!currentSnapshot) return;
        try {
          invalidateSpeciesSelectorCache();
          const { parseWorkspaceBackupJsonWithStamp } = await import('../../domain/syncAndExports');
          // A replace owns the whole workspace, so an empty field in the backup must stay empty.
          // Passing the current settings as the fallback lent the old barn's breeder name to the
          // restored one, and the next pedigree or certificate printed a name the backup never held.
          const parsed = parseWorkspaceBackupJsonWithStamp(
            jsonText,
            mode === 'replace' ? buildEmptyFallbackSettings() : currentSnapshot.settings
          );
          const incoming = parsed.snapshot;
          const installed = await installImportedSnapshot(backupImportPorts, {
            mode,
            incoming,
            safetyNote: 'Pre-JSON-replace safety snapshot',
            warnings: parsed.readWarnings,
          });
          if (!installed) return;
          const alertSuffix = installed.alertMessage ? ` ${installed.alertMessage}` : '';
          if (mode === 'replace') {
            notify(
              `Restored ${installed.snapshot.animals.length} animal${installed.snapshot.animals.length === 1 ? '' : 's'} & ${installed.snapshot.animalPhotos.length} photo${installed.snapshot.animalPhotos.length === 1 ? '' : 's'} from JSON backup.${alertSuffix}`
            );
          } else {
            notify(
              `UUID/Timestamp sync complete: +${installed.merged?.animalsAdded ?? 0} added, ${
                installed.merged?.animalsUpdated ?? 0
              } updated${installed.mergeSuffix ?? ''}, ${installed.merged?.photosMerged ?? 0} photos merged.${alertSuffix}`
            );
          }
          // The card keeps the counts; the toast above is only the passing note.
          return installed.summaryLines;
        } catch (err) {
          reportPersistenceFailure('import JSON backup', err);
          throw err;
        }
      });
    },
    [enqueueStoreMutation, backupImportPorts, notify, reportPersistenceFailure]
  );

  const importBackupArchiveBytes = useCallback(
    async (
      bytes: Uint8Array,
      fileName: string,
      mode: 'merge' | 'replace'
    ): Promise<string[] | undefined> => {
      return enqueueStoreMutation(async () => {
        const currentSnapshot = snapshotRef.current;
        if (!currentSnapshot) return;
        try {
          invalidateSpeciesSelectorCache();
          const { parseBackupArchiveOffThread } = await import('../../storage/offThreadWorkerClient');
          const parsed = await parseBackupArchiveOffThread(
            bytes,
            fileName,
            mode === 'replace' ? buildEmptyFallbackSettings() : currentSnapshot.settings
          );

          if (parsed.kind === 'photos_only') {
            if (mode === 'replace') {
              throw new Error(
                'This ZIP contains only animal photos (photos/manifest.json without herd tables). Use "Merge (.JSON / .ZIP)" to restore photos without wiping your records.'
              );
            }
            const { mergePhotosOnlyIntoSnapshot } = await import('../../domain/backupArchive');
            const photoMerge = mergePhotosOnlyIntoSnapshot(
              currentSnapshot,
              parsed.photos,
              parsed.manifestEntries
            );
            await adapterRef.current!.replaceSnapshot(photoMerge.nextSnapshot);
            await reloadFromAdapter();
            const skippedMsg =
              photoMerge.unmatchedSkipped > 0
                ? ` (${photoMerge.unmatchedSkipped} unmatched skipped)`
                : '';
            logDiagnosticEvent({
              level: 'info',
              category: 'storage',
              message: `Merged photos-only archive "${fileName}" (+${photoMerge.photosAdded} added, ${photoMerge.photosUpdated} updated)`,
            });
            notify(
              `Photos archive merged: +${photoMerge.photosAdded} added, ${photoMerge.photosUpdated} updated${skippedMsg}.`
            );
            return;
          }

          const installed = await installImportedSnapshot(backupImportPorts, {
            mode,
            incoming: parsed.snapshot,
            safetyNote: 'Pre-archive-replace safety snapshot',
            warnings: parsed.readWarnings,
          });
          if (!installed) return;
          const alertSuffix = installed.alertMessage ? ` ${installed.alertMessage}` : '';

          if (mode === 'replace') {
            logDiagnosticEvent({
              level: 'info',
              category: 'storage',
              message: `Restored full archive "${fileName}" (${parsed.snapshot.animals.length} animals, ${parsed.photosReconstructed} photos)`,
            });
            // A one-photo or one-animal backup is common, so the sentence must not say
            // "1 animals".
            notify(
              `Restored ${parsed.snapshot.animals.length} animal${parsed.snapshot.animals.length === 1 ? '' : 's'} & ${parsed.photosReconstructed} photo${parsed.photosReconstructed === 1 ? '' : 's'} from ${parsed.sourceFormat.toUpperCase()} backup.${alertSuffix}`
            );
          } else {
            logDiagnosticEvent({
              level: 'info',
              category: 'storage',
              message: `Merged archive "${fileName}" (+${
                installed.merged?.animalsAdded ?? 0
              } added, ${installed.merged?.photosMerged ?? 0} photos merged)`,
            });
            notify(
              `Merge complete: +${installed.merged?.animalsAdded ?? 0} added, ${
                installed.merged?.animalsUpdated ?? 0
              } updated${installed.mergeSuffix ?? ''}, ${installed.merged?.photosMerged ?? 0} photos merged.${alertSuffix}`
            );
          }
          // The card keeps the counts; the toast above is only the passing note.
          return installed.summaryLines;

        } catch (err) {
          logDiagnosticEvent({
            level: 'error',
            category: isMemoryLikeError(err) ? 'memory' : 'storage',
            message: `Archive import failed for "${fileName}" (${bytes.byteLength} bytes, mode=${mode})`,
            error: err,
          });
          throw err;
        }
      });
    },
    [enqueueStoreMutation, backupImportPorts, notify]
  );

  return {
    importJsonBackup,
    importBackupArchiveBytes,
  };
}
