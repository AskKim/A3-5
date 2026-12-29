/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The listeners that keep the open barn in step with other tabs and the file system, and trim memory when the tab hides.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The four reload-related effects, split out of `useSnapshotReload.ts`. They keep the same order,
 * cleanup and guards: one cross-tab subscription, one database change subscription, the prior-use
 * sentinel sync, and the freeze lifecycle that trims photo and ancestor caches on hide and catches
 * remote-tab writes on return.
 */
import { useEffect, useRef } from 'react';
import {
  reloadAfterFactoryWipe,
  subscribeCrossTabDbCommits,
} from '../../storage/localSyncChannels';
import { subscribeDatabaseChange } from '../../storage/databaseChange';
import { markPriorUseSentinelFromSnapshot } from '../../storage/opfsStorage';
import { registerFreezeLifecycleListener } from '../../storage/backgroundFreezeCoordinator';
import { clearPhotoCache } from './usePhotoCache';
import { syncStaleAndReload } from './snapshotReloadActions';
import type { SnapshotReloadDeps } from './snapshotReloadDeps';
import type { SnapshotReloadEpochRefs } from './snapshotReloadActions';

export type SnapshotReloadWatcherDeps = Pick<
  SnapshotReloadDeps,
  | 'isLoading'
  | 'adapterRef'
  | 'photoCacheRef'
  | 'pedigreeAncestorCacheRef'
  | 'loadedPedigreeArchiveKeysRef'
  | 'snapshot'
  | 'wipedRecoveryContext'
  | 'enqueueStoreMutation'
  | 'notify'
>;

export function useSnapshotReloadWatchers(
  deps: SnapshotReloadWatcherDeps,
  refs: SnapshotReloadEpochRefs,
  reloadFromAdapterSilently: () => Promise<void>
): void {
  const {
    isLoading,
    adapterRef,
    photoCacheRef,
    pedigreeAncestorCacheRef,
    loadedPedigreeArchiveKeysRef,
    snapshot,
    wipedRecoveryContext,
    enqueueStoreMutation,
    notify,
  } = deps;
  const { latestDatabaseEpochRef, lastAppliedDatabaseEpochRef } = refs;

  // The highest change epoch this workspace has heard about, and the highest one already reflected
  // in the open snapshot. A save that patches the snapshot itself clears its own change event so
  // the listener does not re-read the whole database a second and third time.
  // Read by the cross-tab subscription below, which must not re-subscribe when loading flips:
  // it subscribes once at mount so a factory wipe is heard even during the first load, and
  // ordinary commits are ignored until loading finishes.
  const isLoadingRef = useRef(isLoading);
  isLoadingRef.current = isLoading;

  // Silently reload Tab B whenever another tab commits a new IndexedDB epoch. A factory wipe
  // in another tab is not a silent reload: drop this tab's copy and start over at first-run
  // instead of saving the erased herd back (audit #1 finding 6).
  useEffect(() => {
    return subscribeCrossTabDbCommits((event) => {
      if (event.reason === 'factory-wipe') {
        reloadAfterFactoryWipe();
        return;
      }
      if (isLoadingRef.current) return;
      notify('Another tab changed the data.');
      void enqueueStoreMutation(() => reloadFromAdapterSilently()).catch(() => {
        notify('Could not reload data. Try again.');
      });
    });
  }, [enqueueStoreMutation, notify, reloadFromAdapterSilently]);

  // One database owner, one change event. After every committed save or clear, whoever wrote it,
  // the open workspace re-reads the same copy, so Clear, Detonate, the Herd screen and the stress
  // page cannot show different rows and no reload is needed.
  useEffect(() => {
    if (isLoading) return;
    return subscribeDatabaseChange((event) => {
      if (event.epoch > latestDatabaseEpochRef.current) {
        latestDatabaseEpochRef.current = event.epoch;
      }
      void enqueueStoreMutation(async () => {
        if (event.epoch <= lastAppliedDatabaseEpochRef.current) return;
        await reloadFromAdapterSilently();
      }).catch(() => {
                    notify('Could not reload data. Try again.');
      });
    });
  }, [isLoading, enqueueStoreMutation, reloadFromAdapterSilently, notify]);

  // Keep prior-use sentinel synced with active non-wiped workspace data
  useEffect(() => {
    if (!snapshot || isLoading || wipedRecoveryContext?.detected) return;
    markPriorUseSentinelFromSnapshot(snapshot);
  }, [snapshot, isLoading, wipedRecoveryContext]);

  // Trim cached full-res photos & ancestor caches on hide, and catch remote-tab writes when returning visible
  useEffect(() => {
    return registerFreezeLifecycleListener({
      id: 'workspace-store-photo-cache-trim',
      onHidden: () => {
        clearPhotoCache(photoCacheRef);
        pedigreeAncestorCacheRef.current.clear();
        loadedPedigreeArchiveKeysRef.current.clear();
      },
      onVisible: () => {
        if (isLoading) return;
        const adapter = adapterRef.current;
        if (!adapter?.syncFromPersistedStorageIfStale) return;
        void enqueueStoreMutation(() => syncStaleAndReload(adapter, reloadFromAdapterSilently)).catch(
          () => {
            notify('Could not reload data. Try again.');
          }
        );
      },
    });
  }, [
    adapterRef,
    enqueueStoreMutation,
    isLoading,
    loadedPedigreeArchiveKeysRef,
    pedigreeAncestorCacheRef,
    photoCacheRef,
    notify,
    reloadFromAdapterSilently,
  ]);
}
