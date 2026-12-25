/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The sync outbox keeps its own books — how long an operation may stay queued
 * and which revision each entity has already reached — so the store body only has to enqueue work.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Extracted from `useWorkspaceStore` (component-decomposition slice: sync outbox). It owns the
 * retention plan, the per-entity revision index and the one-time hydration of that index; the store
 * keeps the `syncOperations` state and passes it in as a port, so the order of operations — and the
 * outbox's persisted form — is exactly what it was when this lived inline.
 */
import { useCallback, useRef } from 'react';
import type { Dispatch, MutableRefObject, SetStateAction } from 'react';
import { bumpRecordRevision, SyncOperation } from '../../domain/syncOutbox';
import { planSyncOperationRetention } from '../../domain/syncRetention';
import { logDiagnosticEvent } from '../../storage/crashLogger';
import { getExportedSyncCounter, loadAllSyncOperationsFromIdb, replaceSyncOperationsInIdb } from '../../storage/localSyncChannels';

interface UseSyncOutboxOptions {
  syncOperationsRef: MutableRefObject<SyncOperation[]>;
  setSyncOperations: Dispatch<SetStateAction<SyncOperation[]>>;
  deviceId?: string;
}

export function useSyncOutbox({ syncOperationsRef, setSyncOperations, deviceId }: UseSyncOutboxOptions) {
  const maxRevByEntityRef = useRef<Map<string, number>>(new Map());
  const maxRevIndexReadyRef = useRef<boolean>(false);
  const maxRevIndexPromiseRef = useRef<Promise<void> | null>(null);
  const syncOperationsHydratedRef = useRef<boolean>(false);

  // Bound the sync outbox on every full rewrite; the storage layer stays policy-free.
  const replaceSyncOperationsWithRetention = useCallback(async (operations: SyncOperation[]): Promise<SyncOperation[]> => {
    const { retained, dropped } = planSyncOperationRetention(
      operations,
      undefined,
      undefined,
      deviceId ? { localDeviceId: deviceId, exportedUpTo: getExportedSyncCounter(deviceId) } : undefined
    );
    if (dropped.length > 0) {
      logDiagnosticEvent({
        level: 'info',
        category: 'storage',
        message: `Sync outbox retention pruned ${dropped.length} expired operation(s), ${retained.length} retained.`,
      });
    }
    await replaceSyncOperationsInIdb(retained);
    return retained;
  }, [deviceId]);

  const rebuildMaxRevIndex = useCallback((ops: SyncOperation[]) => {
    const map = new Map<string, number>();
    for (const op of ops) {
      if (typeof op.record_rev === 'number' && Number.isFinite(op.record_rev)) {
        const prev = map.get(op.entity_uuid) ?? 0;
        if (op.record_rev > prev) {
          map.set(op.entity_uuid, op.record_rev);
        }
      }
    }
    maxRevByEntityRef.current = map;
    maxRevIndexReadyRef.current = true;
  }, []);

  const mergeMaxRevIndex = useCallback((ops: SyncOperation[]) => {
    const map = maxRevByEntityRef.current;
    for (const op of ops) {
      if (typeof op.record_rev === 'number' && Number.isFinite(op.record_rev)) {
        const prev = map.get(op.entity_uuid) ?? 0;
        if (op.record_rev > prev) {
          map.set(op.entity_uuid, op.record_rev);
        }
      }
    }
    maxRevIndexReadyRef.current = true;
  }, []);

  const loadSyncOperationsFromIdbAndIndex = useCallback(async (): Promise<SyncOperation[]> => {
    const ops = await loadAllSyncOperationsFromIdb();
    mergeMaxRevIndex(ops);
    return ops;
  }, [mergeMaxRevIndex]);

  const ensureMaxRevIndexInitialized = useCallback((): Promise<void> => {
    if (maxRevIndexReadyRef.current) return Promise.resolve();
    if (!maxRevIndexPromiseRef.current) {
      maxRevIndexPromiseRef.current = loadAllSyncOperationsFromIdb()
        .then((ops) => {
          mergeMaxRevIndex(ops);
          if (syncOperationsHydratedRef.current) {
            syncOperationsRef.current = ops;
            setSyncOperations(ops);
          }
        })
        .catch((err) => {
          logDiagnosticEvent({
            level: 'warn',
            category: 'storage',
            message:
              'Corrective action: Failed loading local sync outbox on startup — initialized empty outbox queue',
            error: err,
          });
          maxRevIndexReadyRef.current = true;
        })
        .finally(() => {
          maxRevIndexPromiseRef.current = null;
        });
    }
    return maxRevIndexPromiseRef.current;
  }, [mergeMaxRevIndex, setSyncOperations, syncOperationsRef]);

  /** A wiped or reset workspace starts its revision index over; a fresh index counts as ready. */
  const clearMaxRevIndex = useCallback(() => {
    maxRevByEntityRef.current.clear();
    maxRevIndexReadyRef.current = true;
  }, []);

  const nextEntityRev = useCallback((entityUuid: string, currentRev?: number): number => {
    const revArg = typeof currentRev === 'number' && Number.isFinite(currentRev) ? currentRev : 0;
    const revIndexed = maxRevByEntityRef.current.get(entityUuid) ?? 0;
    const maxSeen = revArg > revIndexed ? revArg : revIndexed;
    return bumpRecordRevision({ _rev: maxSeen });
  }, []);

  return {
    replaceSyncOperationsWithRetention,
    rebuildMaxRevIndex,
    mergeMaxRevIndex,
    loadSyncOperationsFromIdbAndIndex,
    ensureMaxRevIndexInitialized,
    nextEntityRev,
    clearMaxRevIndex,
    syncOperationsHydratedRef,
  };
}
