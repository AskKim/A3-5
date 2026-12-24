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

import { ADAPTER_NOT_READY_MESSAGE } from '../../domain/models/helpers';
import type { CollectionActionsDeps } from './collectionActionDeps';

import {
  buildEmptyFallbackSettings,
  formatAnimalCountsByHerd,
} from '../../domain/models';

import {
  isMemoryLikeError,
  logDiagnosticEvent,
} from '../../storage/crashLogger';

import {
  clearStorageFullKnown,
} from '../../storage/storageProtection';
import {
  BackupImportPorts,
  installImportedSnapshot,
} from './backupImportController';

import {
  invalidateSpeciesSelectorCache,
} from './speciesSelectors';
import {
  clearPhotoCache,
} from './usePhotoCache';

import { useCallback, useMemo } from 'react';
import { loadBackupVault, loadOffThreadWorkerClient, loadSyncAndExports } from './slicePorts';
import { isOpfsSupported, saveOpfsColdBundle } from '../../storage/opfsStorage';

export function useCollectionBackupImportActions(deps: CollectionActionsDeps) {
  const {
    adapterRef,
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
    refreshVaultAndColdStore,
  } = deps;

  /**
   * Puts restored offloaded animals back into the Offloaded animals store: one cold-store bundle
   * per original cold key, with the original key and offload time, so the Hub count and Herd
   * counts match the workspace before the backup.
   */
  const restoreOffloadedColdBundles = useCallback(
    async (snapshot: import('../../domain/models').WorkspaceSnapshot) => {
      if (!snapshot.animals.some((a) => a.offloadedColdKey)) return snapshot;
      if (!isOpfsSupported()) return snapshot;
      const { rebuildColdStoreBundlesFromRestoredSnapshot } = await loadBackupVault();
      const rebuilt = rebuildColdStoreBundlesFromRestoredSnapshot(snapshot);
      for (const bundle of rebuilt.bundles) {
        await saveOpfsColdBundle(bundle.indexEntry, bundle.zipBytes);
      }
      if (rebuilt.bundles.length > 0) {
        await refreshVaultAndColdStore?.();
      }
      return rebuilt.snapshot;
    },
    [refreshVaultAndColdStore]
  );

  const backupImportPorts = useMemo<BackupImportPorts>(
    () => ({
      snapshotRef,
      saveSafetyRollingBackup,
      clearPhotoCache: () => clearPhotoCache(photoCacheRef),
      replaceSnapshot: (next) => requireAdapter(adapterRef).replaceSnapshot(next),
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
          const { parseWorkspaceBackupJsonWithStamp } = await loadSyncAndExports();
          // A replace owns the whole workspace, so an empty field in the backup must stay empty.
          // Passing the current settings as the fallback lent the old barn's breeder name to the
          // restored one, and the next pedigree or certificate printed a name the backup never held.
          const parsed = parseWorkspaceBackupJsonWithStamp(
            jsonText,
            mode === 'replace' ? buildEmptyFallbackSettings() : currentSnapshot.settings
          );
          const incoming = await restoreOffloadedColdBundles(parsed.snapshot);
          const installed = await installImportedSnapshot(backupImportPorts, {
            mode,
            incoming,
            safetyNote: 'Backup Copy before JSON replace',
            restore: { format: 'json' },
            warnings: parsed.readWarnings,
          });
          if (!installed) return;
          clearStorageFullKnown();
          const alertSuffix = installed.alertMessage ? ` ${installed.alertMessage}` : '';
          if (mode === 'replace') {
            notify(
              `Restored ${formatAnimalCountsByHerd(installed.snapshot.animals)} & ${installed.snapshot.animalPhotos.length} photo${installed.snapshot.animalPhotos.length === 1 ? '' : 's'} from JSON backup.${alertSuffix}`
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
    [enqueueStoreMutation, backupImportPorts, notify, reportPersistenceFailure, restoreOffloadedColdBundles]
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
          const { parseBackupArchiveOffThread } = await loadOffThreadWorkerClient();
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
            await requireAdapter(adapterRef).replaceSnapshot(photoMerge.nextSnapshot);
            await reloadFromAdapter();
            clearStorageFullKnown();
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
            incoming: await restoreOffloadedColdBundles(parsed.snapshot),
            safetyNote: 'Backup Copy before archive replace',
            restore: { fileName, format: parsed.sourceFormat },
            warnings: parsed.readWarnings,
          });
          if (!installed) return;
          clearStorageFullKnown();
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
              `Restored ${formatAnimalCountsByHerd(parsed.snapshot.animals)} & ${parsed.photosReconstructed} photo${parsed.photosReconstructed === 1 ? '' : 's'} from ${parsed.sourceFormat.toUpperCase()} backup.${alertSuffix}`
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
    [enqueueStoreMutation, backupImportPorts, notify, restoreOffloadedColdBundles]
  );

  return {
    importJsonBackup,
    importBackupArchiveBytes,
  };
}

function requireAdapter<T>(ref: { current: T | null }): T {
  const adapter = ref.current;
  if (!adapter) throw new Error(ADAPTER_NOT_READY_MESSAGE);
  return adapter;
}
