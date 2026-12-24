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
      if (!snapshot.animals.some((a) => a.offloadedColdKey) || !isOpfsSupported()) return snapshot;
      const { bundles, snapshot: restored } = (
        await loadBackupVault()
      ).rebuildColdStoreBundlesFromRestoredSnapshot(snapshot);
      for (const bundle of bundles) {
        // The rebuilt snapshot already stubs these animals out; if a bundle never lands, the
        // import must stop rather than install stubs whose archive does not exist.
        if (!(await saveOpfsColdBundle(bundle.indexEntry, bundle.zipBytes))) {
          throw new Error(
            'An offloaded-animals archive from this backup could not be saved, so the import was stopped and your current herd is unchanged.'
          );
        }
      }
      if (bundles.length) {
        await refreshVaultAndColdStore?.();
      }
      return restored;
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
          // A replace owns the whole workspace, so an empty field in the backup must stay empty.
          // Passing the current settings as the fallback lent the old barn's breeder name to the
          // restored one, and the next pedigree or certificate printed a name the backup never held.
          const parsed = (await loadSyncAndExports()).parseWorkspaceBackupJsonWithStamp(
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
          notifyImportInstalled(
            notify,
            installed,
            mode,
            installed.snapshot.animals,
            installed.snapshot.animalPhotos.length,
            'JSON',
            'UUID/Timestamp sync complete'
          );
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
          const parsed = await (await loadOffThreadWorkerClient()).parseBackupArchiveOffThread(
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
            const { nextSnapshot, unmatchedSkipped, photosAdded, photosUpdated } = (
              await import('../../domain/backupArchive')
            ).mergePhotosOnlyIntoSnapshot(currentSnapshot, parsed.photos, parsed.manifestEntries);
            await requireAdapter(adapterRef).replaceSnapshot(nextSnapshot);
            await reloadFromAdapter();
            clearStorageFullKnown();
            logImport(
              'info',
              `photos-only archive merged "${fileName}" (+${photosAdded} added, ${photosUpdated} updated)`
            );
            notify(
              `Photos archive merged: +${photosAdded} added, ${photosUpdated} updated${unmatchedSkipped > 0 ? ` (${unmatchedSkipped} unmatched skipped)` : ''}.`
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
          const { animals } = parsed.snapshot;
          logImport(
            'info',
            mode === 'replace'
              ? `full archive restored "${fileName}" (${animals.length} animals, ${parsed.photosReconstructed} photos)`
              : `archive merged "${fileName}" (+${installed.merged?.animalsAdded ?? 0} added, ${installed.merged?.photosMerged ?? 0} photos merged)`
          );
          // A one-photo or one-animal backup is common, so the sentence must not say
          // "1 animals".
          notifyImportInstalled(
            notify,
            installed,
            mode,
            animals,
            parsed.photosReconstructed,
            parsed.sourceFormat.toUpperCase(),
            'Merge complete'
          );
          // The card keeps the counts; the toast above is only the passing note.
          return installed.summaryLines;

        } catch (err) {
          logImport(
            'error',
            `Archive import failed for "${fileName}" (${bytes.byteLength} bytes, mode=${mode})`,
            err
          );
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

/** The success toast both import doors share; only the counts, source word and merge prefix differ. */
function notifyImportInstalled(
  notify: (message: string) => void,
  installed: NonNullable<Awaited<ReturnType<typeof installImportedSnapshot>>>,
  mode: 'merge' | 'replace',
  animals: Parameters<typeof formatAnimalCountsByHerd>[0],
  photos: number,
  source: string,
  mergePrefix: string
): void {
  const alertSuffix = installed.alertMessage ? ` ${installed.alertMessage}` : '';
  const merged = installed.merged;
  notify(
    mode === 'replace'
      ? `Restored ${formatAnimalCountsByHerd(animals)} & ${photos} photo${photos === 1 ? '' : 's'} from ${source} backup.${alertSuffix}`
      : `${mergePrefix}: +${merged?.animalsAdded ?? 0} added, ${merged?.animalsUpdated ?? 0} updated${installed.mergeSuffix ?? ''}, ${merged?.photosMerged ?? 0} photos merged.${alertSuffix}`
  );
}

/** This family's diagnostic line; a memory failure is filed under memory, the rest under storage. */
function logImport(level: 'info' | 'error', message: string, error?: unknown): void {
  logDiagnosticEvent({
    level,
    category: error && isMemoryLikeError(error) ? 'memory' : 'storage',
    message,
    error,
  });
}

function requireAdapter<T>(ref: { current: T | null }): T {
  if (!ref.current) throw new Error(ADAPTER_NOT_READY_MESSAGE);
  return ref.current;
}
