/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The archive backup import door of the collection actions.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Moved verbatim out of `useCollectionBackupImportActions` (IMP-4xx): one hook per concern that
 * takes the same `CollectionActionsDeps` bundle the composer takes, so the callback identity rules
 * and dependency arrays are unchanged.
 */

import { useCallback } from 'react';
import type { ImportSummaryLine } from '../../domain/importedAnimalCompleteness';
import type { CollectionActionsDeps } from './collectionActionDeps';
import { buildEmptyFallbackSettings } from '../../domain/models';
import { requireAdapter } from '../../domain/models/helpers';
import { clearStorageFullKnown } from '../../storage/storageProtection';
import { installImportedSnapshot } from './backupImportController';
import { invalidateSpeciesSelectorCache } from './speciesSelectors';
import { loadOffThreadWorkerClient } from './slicePorts';
import {
  logImport,
  notifyImportInstalled,
  restoreOffloadedColdBundlesAction,
  useCollectionBackupImportPorts,
} from './collectionBackupImportPorts';


export function useCollectionArchiveBackupImport(deps: CollectionActionsDeps) {
  const {
    adapterRef,
    snapshotRef,
    notify,
    enqueueStoreMutation,
    reloadFromAdapter,
    refreshVaultAndColdStore,
  } = deps;

  const backupImportPorts = useCollectionBackupImportPorts(deps);
  const restoreOffloadedColdBundles = (snapshot: import('../../domain/models').WorkspaceSnapshot) =>
    restoreOffloadedColdBundlesAction(snapshot, refreshVaultAndColdStore);

  const importBackupArchiveBytes = useCallback(
    async (
      bytes: Uint8Array,
      fileName: string,
      mode: 'merge' | 'replace'
    ): Promise<ImportSummaryLine[] | undefined> => {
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
            const refusedNote = parsed.readWarnings?.length
              ? ` ${parsed.readWarnings.join(' ')}`
              : '';
            notify(
              `Photos archive merged: +${photosAdded} added, ${photosUpdated} updated${unmatchedSkipped > 0 ? ` (${unmatchedSkipped} unmatched skipped)` : ''}.${refusedNote}`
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
    [enqueueStoreMutation, backupImportPorts, notify, refreshVaultAndColdStore]
  );

  return { importBackupArchiveBytes };
}
