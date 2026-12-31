/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Applying sync operations that arrive from another device, over LAN or from
 * the cloud folder, and building the local delta file to send.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Delta merge actions, split out of `useSyncActions` by concern. Registered through the write queue
 * so a merge can never race a save.
 */
import { useCallback } from 'react';
import { requireAdapter } from '../../domain/models/helpers';
import type { P2pReconciliationSummary } from '../../domain/p2pSyncProtocol';
import type { SyncOperation } from '../../domain/syncOutbox';
import {
  appendSyncConflictsToIdb,
  buildDeltaFilePayload,
  recordExportedSyncOperations,
  safeDeltaDeviceSegment,
} from '../../storage/localSyncChannels';
import { getAdjustedNowIsoUtc } from '../../storage/storageProtection';
import { invalidateSpeciesSelectorCache } from './speciesSelectors';
import type { SyncActionsDeps } from './syncActionTypes';

export function useSyncDeltaActions(deps: SyncActionsDeps) {
  const {
    adapterRef,
    snapshot,
    replaceSyncOperationsWithRetention,
    rebuildMaxRevIndex,
    loadSyncOperationsFromIdbAndIndex,
    syncOperationsRef,
    syncOperationsHydratedRef,
    snapshotRef,
    syncOperations,
    setSyncOperations,
    setSyncConflicts,
    deviceId,
    notify,
    reloadFromAdapter,
    reportPersistenceFailure,
    enqueueStoreMutation,
  } = deps;

  const deltaSyncDeps = [
    snapshot,
    deviceId,
    enqueueStoreMutation,
    loadSyncOperationsFromIdbAndIndex,
    rebuildMaxRevIndex,
    reloadFromAdapter,
    notify,
    reportPersistenceFailure,
  ];
  const importDeltaOperations = useCallback(
    async (incomingOps: SyncOperation[]) => {
      return enqueueStoreMutation(async () => {
        const currentSnapshot = snapshotRef.current ?? snapshot;
        if (!currentSnapshot) return;
        try {
          invalidateSpeciesSelectorCache();
          const baseOps = syncOperationsHydratedRef.current
            ? syncOperationsRef.current
            : await loadSyncOperationsFromIdbAndIndex();
          const { mergeDeltaOperations } = await import('../../domain/syncOutbox/merge');
          const result = mergeDeltaOperations(
            currentSnapshot,
            baseOps,
            incomingOps,
            deviceId
          );
          if (
            result.appliedOpCount === 0 &&
            result.newConflicts.length === 0 &&
            result.mergedOperations.length <= baseOps.length
          ) {
            notify('Delta sync checked — no new changes from other devices needed to be applied.');
            return;
          }
          await requireAdapter(adapterRef).replaceSnapshot(result.nextSnapshot);
          const retainedRaw = await replaceSyncOperationsWithRetention(result.mergedOperations);
          const retainedOps = Array.isArray(retainedRaw) ? retainedRaw : result.mergedOperations;
          rebuildMaxRevIndex(retainedOps);
          if (syncOperationsHydratedRef.current) {
            syncOperationsRef.current = retainedOps;
            setSyncOperations(retainedOps);
          }
          if (result.newConflicts.length > 0) {
            await appendSyncConflictsToIdb(result.newConflicts);
            setSyncConflicts((prev) => [...result.newConflicts, ...prev]);
          }
          await reloadFromAdapter();
          notify(
            result.newConflicts.length > 0
              ? `Merged ${result.appliedOpCount} field operation(s); ${result.newConflicts.length} field collision(s) logged for review.`
              : `Merged ${result.appliedOpCount} field operation(s) cleanly with zero collisions.`
          );
        } catch (err) {
          reportPersistenceFailure('apply delta sync operations', err);
          throw err;
        }
      });
    },
    deltaSyncDeps
  );
  const reconcileP2pOutboxOps = useCallback(
    async (
      incomingOps: SyncOperation[],
      peerDeviceId?: string
    ): Promise<P2pReconciliationSummary> => {
      return enqueueStoreMutation(async () => {
        const currentSnapshot = snapshotRef.current ?? snapshot;
        const [{ mergeDeltaOperations }, { summarizeTaskReconciliation }] = await Promise.all([
          import('../../domain/syncOutbox/merge'),
          import('../../domain/p2pSyncProtocol'),
        ]);
        if (!currentSnapshot) {
          return summarizeTaskReconciliation({
            peerDeviceId: peerDeviceId || 'peer',
            receivedOps: incomingOps,
            appliedOpCount: 0,
            newConflicts: [],
            reconciledAtIso: getAdjustedNowIsoUtc(),
          });
        }
        try {
          const baseOps = syncOperationsHydratedRef.current
            ? syncOperationsRef.current
            : await loadSyncOperationsFromIdbAndIndex();
          const { mergeDeltaOperations } = await import('../../domain/syncOutbox/merge');
          const result = mergeDeltaOperations(
            currentSnapshot,
            baseOps,
            incomingOps,
            deviceId
          );
          if (result.appliedOpCount > 0 || result.newConflicts.length > 0 || result.mergedOperations.length > baseOps.length) {
            if (result.appliedOpCount > 0) {
              await requireAdapter(adapterRef).replaceSnapshot(result.nextSnapshot);
            }
            const retainedRaw = await replaceSyncOperationsWithRetention(result.mergedOperations);
            const retainedOps = Array.isArray(retainedRaw) ? retainedRaw : result.mergedOperations;
            rebuildMaxRevIndex(retainedOps);
            if (syncOperationsHydratedRef.current) {
              syncOperationsRef.current = retainedOps;
              setSyncOperations(retainedOps);
            }
            if (result.newConflicts.length > 0) {
              await appendSyncConflictsToIdb(result.newConflicts);
              setSyncConflicts((prev) => [...result.newConflicts, ...prev]);
            }
            if (result.appliedOpCount > 0) {
              await reloadFromAdapter();
            }
            notify(
              result.newConflicts.length > 0
                ? `LAN P2P merged ${result.appliedOpCount} op(s); ${result.newConflicts.length} conflict(s) logged.`
                : `LAN P2P merged ${result.appliedOpCount} op(s) cleanly.`
            );
          }
          return summarizeTaskReconciliation({
            peerDeviceId: peerDeviceId || 'peer',
            receivedOps: incomingOps,
            appliedOpCount: result.appliedOpCount,
            newConflicts: result.newConflicts,
            reconciledAtIso: getAdjustedNowIsoUtc(),
          });
        } catch (err) {
          reportPersistenceFailure('reconcile LAN P2P outbox', err);
          throw err;
        }
      });
    },
    deltaSyncDeps
  );
  const buildLocalDeltaJsonPayload = useCallback((): { filename: string; content: string; markExported?: () => void } => {
    const payload = buildDeltaFilePayload(deviceId, syncOperations);
    return {
      filename: `delta_${safeDeltaDeviceSegment(deviceId)}.json`,
      content: JSON.stringify(payload, null, 2),
      // Call only after the share/download actually succeeds (Helium 6.7).
      markExported: () => recordExportedSyncOperations(payload.operations),
    };
  }, [deviceId, syncOperations]);

  return { importDeltaOperations, reconcileP2pOutboxOps, buildLocalDeltaJsonPayload };
}
