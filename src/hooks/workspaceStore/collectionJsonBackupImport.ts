/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The JSON backup import door of the collection actions.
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
import { clearStorageFullKnown } from '../../storage/storageProtection';
import { installImportedSnapshot } from './backupImportController';
import { invalidateSpeciesSelectorCache } from './speciesSelectors';
import { loadSyncAndExports } from './slicePorts';
import {
  notifyImportInstalled,
  restoreOffloadedColdBundlesAction,
  useCollectionBackupImportPorts,
} from './collectionBackupImportPorts';


export function useCollectionJsonBackupImport(deps: CollectionActionsDeps) {
  const {
    snapshotRef,
    notify,
    reportPersistenceFailure,
    enqueueStoreMutation,
    refreshVaultAndColdStore,
  } = deps;

  const backupImportPorts = useCollectionBackupImportPorts(deps);
  const restoreOffloadedColdBundles = (snapshot: import('../../domain/models').WorkspaceSnapshot) =>
    restoreOffloadedColdBundlesAction(snapshot, refreshVaultAndColdStore);

  const importJsonBackup = useCallback(
    async (jsonText: string, mode: 'merge' | 'replace'): Promise<ImportSummaryLine[] | undefined> => {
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
    [enqueueStoreMutation, backupImportPorts, notify, reportPersistenceFailure, refreshVaultAndColdStore]
  );

  return { importJsonBackup };
}
