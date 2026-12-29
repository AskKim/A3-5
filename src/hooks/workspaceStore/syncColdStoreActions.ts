/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Restoring, downloading and deleting offloaded animal bundles, plus the
 * wiped-storage recovery reset.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Cold-store bundle and wipe-recovery actions, split out of `useSyncActions` by concern.
 */
import { useCallback } from 'react';
import { requireAdapter } from '../../domain/models/helpers';
import {
  clearPriorUseSentinel,
  deleteOpfsColdBundle,
  listOpfsVaultBackups,
  loadOpfsColdBundle,
  readOpfsColdBundleBlob,
} from '../../storage/opfsStorage';
import { getAdjustedNowIsoUtc } from '../../storage/storageProtection';
import { invalidateSpeciesSelectorCache } from './speciesSelectors';
import { clearPhotoCache } from './usePhotoCache';
import { loadBackupVault } from './slicePorts';
import type { SyncActionsDeps } from './syncActionTypes';

export function useSyncColdStoreActions(deps: SyncActionsDeps) {
  const {
    adapterRef,
    snapshotRef,
    syncOperationsRef,
    photoCacheRef,
    wipedRecoveryContext,
    restoreOpfsVaultBackupUnqueued,
    clearLocalSyncAndBackupReminderState,
    refreshVaultAndColdStore,
    setSnapshot,
    setWipedRecoveryContext,
    setSelectedAnimalId,
    setPedigreeAnimalId,
    setActiveSpeciesName,
    setRoute,
    nextEntityRev,
    notify,
    reloadFromAdapter,
    reportPersistenceFailure,
    enqueueStoreMutation,
  } = deps;

  const restoreColdStoreBundle = useCallback(
    async (
      coldKey: string,
      options?: { restoreToActiveStatus?: boolean; deleteColdBundleAfterRestore?: boolean }
    ) => {
      return enqueueStoreMutation(async () => {
        const freshBase = adapterRef.current
          ? await adapterRef.current.loadSnapshot({ lightweightPhotos: true })
          : snapshotRef.current;
        if (!freshBase) return;
        try {
          invalidateSpeciesSelectorCache();
          const [loaded, { mergeRestoredBundleIntoSnapshot }] = await Promise.all([
            loadOpfsColdBundle(coldKey, freshBase.settings),
            loadBackupVault(),
          ]);
          if (!loaded) {
            notify('The offloaded animals could not be loaded or verified.');
            return;
          }
          const merged = mergeRestoredBundleIntoSnapshot(freshBase, loaded.unpacked, options);
          await requireAdapter(adapterRef).replaceSnapshot(merged.nextSnapshot);
          // A conflicting record was left as it is, so this was not a clean merge: keep the
          // archive instead of deleting the only copy of what the user might still want.
          const keepColdBundleForConflicts =
            options?.deleteColdBundleAfterRestore !== false && merged.skippedConflictCount > 0;
          if (options?.deleteColdBundleAfterRestore !== false && !keepColdBundleForConflicts) {
            await deleteOpfsColdBundle(coldKey);
          }
          clearPhotoCache(photoCacheRef);
          setWipedRecoveryContext(null);
          await reloadFromAdapter();
          const conflictNote = keepColdBundleForConflicts
            ? ` ${merged.skippedConflictCount} existing record(s) were kept as they are (${merged.skippedAnimalCount} animal(s), ${merged.skippedPhotoCount} photo(s), ${merged.skippedCareLogCount} care log(s)); the offloaded animals were left in this browser.`
            : '';
          notify(
            `Restored ${merged.restoredAnimalCount} animal(s), ${merged.restoredPhotoCount} photo(s), and ${merged.restoredCareLogCount} care log(s).${conflictNote}${merged.refusedPhotoNote}`
          );
        } catch (err) {
          reportPersistenceFailure('restore offloaded animals', err);
          throw err;
        }
      });
    },
    [enqueueStoreMutation, reloadFromAdapter, notify, reportPersistenceFailure]
  );
  const downloadColdStoreBundle = useCallback(
    async (coldKey: string) => {
      const res = await readOpfsColdBundleBlob(coldKey);
      if (!res) {
        const message = 'Could not find the saved offload file. Reload and try again.';
        notify(message);
        throw new Error(message);
      }
      const { downloadBlobDirect } = await import('@utils/webFileActions');
      await downloadBlobDirect(res.fileName, res.blob);
      notify(`Downloaded ${res.fileName}.`);
    },
    [notify]
  );
  const deleteColdStoreBundle = useCallback(
    async (coldKey: string) => {
      return enqueueStoreMutation(async () => {
        let archiveDeleted = false;
        try {
          await deleteOpfsColdBundle(coldKey);
          archiveDeleted = true;
          const currentSnap = snapshotRef.current;
          if (currentSnap) {
            const ts = getAdjustedNowIsoUtc();
            const staleStubs = currentSnap.animals
              .filter((a) => a.offloadedColdKey === coldKey)
              .map((a) => ({
                ...a,
                offloadedColdKey: '',
                offloadedAtIso: '',
                _rev: nextEntityRev(a.id, a._rev),
                updatedAt: ts,
              }));
            if (staleStubs.length > 0) {
              await requireAdapter(adapterRef).saveAnimalsBatch(staleStubs);
            }
          }
          await reloadFromAdapter();
          notify('Deleted the offloaded animals from this browser.');
        } catch (err) {
          if (archiveDeleted) {
            await reloadFromAdapter().catch(() => undefined);
            reportPersistenceFailure('delete offloaded animals', err, { partial: true });
          } else {
            reportPersistenceFailure('delete offloaded animals', err);
          }
          throw err;
        }
      });
    },
    [enqueueStoreMutation, nextEntityRev, reloadFromAdapter, notify, reportPersistenceFailure]
  );
  const restoreLatestOpfsOnWipedRecovery = useCallback(async () => {
    return enqueueStoreMutation(async () => {
      let targetKey = wipedRecoveryContext?.latestOpfsBackup?.key;
      if (!targetKey) {
        const list = await listOpfsVaultBackups();
        targetKey = list[0]?.key;
      }
      if (!targetKey) {
        notify('No local backup found to restore.');
        return;
      }
      await restoreOpfsVaultBackupUnqueued(targetKey);
    });
  }, [enqueueStoreMutation, wipedRecoveryContext, restoreOpfsVaultBackupUnqueued, notify]);
  /** Rebuilds the local database after wiped storage: either with the sample herds or empty. */
  const runWipedRecoveryReset = useCallback(
    async (initialSeed: 'sample' | 'empty') => {
      return enqueueStoreMutation(async () => {
        try {
          clearPriorUseSentinel();
          clearPhotoCache(photoCacheRef);
          const adapter = requireAdapter(adapterRef);
          const options = { lightweightPhotos: true, initialSeed } as const;
          const fresh = adapter.rebuildCleanDatabase
            ? await adapter.rebuildCleanDatabase(options)
            : await adapter.initialize(options);
          await clearLocalSyncAndBackupReminderState();
          snapshotRef.current = fresh;
          setSnapshot(fresh);
          setWipedRecoveryContext(null);
          setSelectedAnimalId(null);
          setPedigreeAnimalId(null);
          setActiveSpeciesName(fresh.settings.defaultSpecies || 'Rabbit');
          setRoute('home');
          await refreshVaultAndColdStore();
          notify(
            initialSeed === 'sample'
              ? `Reloaded the sample herds (${fresh.animals.length} sample animals).`
              : 'Started over with an empty workspace — your preset species are ready.'
          );
        } catch (err) {
          reportPersistenceFailure(
            initialSeed === 'sample' ? 'reload sample starter herds' : 'start over empty',
            err
          );
          setWipedRecoveryContext(null);
          throw err;
        }
      });
    },
    [
      enqueueStoreMutation,
      clearLocalSyncAndBackupReminderState,
      refreshVaultAndColdStore,
      notify,
      reportPersistenceFailure,
      setWipedRecoveryContext,
    ]
  );
  const startFreshAfterWipedRecovery = useCallback(
    () => runWipedRecoveryReset('sample'),
    [runWipedRecoveryReset]
  );
  const startOverEmptyAfterWipedRecovery = useCallback(
    () => runWipedRecoveryReset('empty'),
    [runWipedRecoveryReset]
  );

  return {
    restoreColdStoreBundle,
    downloadColdStoreBundle,
    deleteColdStoreBundle,
    restoreLatestOpfsOnWipedRecovery,
    startFreshAfterWipedRecovery,
    startOverEmptyAfterWipedRecovery,
  };
}
