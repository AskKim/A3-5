/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Shows and feed. Saving a show adjusts each entered animal's leg count; feed
 * lots and allocations move stock with them, and an old tag photo can be purged for biosecurity.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Show and feed-inventory writes, extracted from `useWorkspaceStore` as a sub-hook (Q7 slice:
 * shows and feed inventory).
 *
 * These actions share `entityCrudController`'s queue → revision → outbox → reload order, but three of
 * them cascade into another record: a show result changes an animal's legs, an allocation consumes
 * batch stock (and optionally tops up a cage), and deleting either reverses it. The cascades run
 * inside the same queued mutation, so a failure rolls the whole change back.
 */

import { ADAPTER_NOT_READY_MESSAGE } from '../../domain/models/helpers';
import { useCallback, useEffect, useMemo, useRef, type MutableRefObject } from 'react';
import {
  normalizeFeedPurgeWindowDays,
  todayDateIso,
  type Animal,
  type CageLocation,
  type FeedAllocation,
  type FeedBatch,
  type FeedPurgeWindowDays,
  type ShowEvent,
  type WorkspaceSnapshot,
} from '../../domain/models';
import { formatByteSizePure } from '../../domain/imageOptimizationSpec';
import {
  computeShowLegDeltas,
  mergeEnteredAnimalIdsWithResults,
  normalizeShowResults,
} from '../../domain/showResults';
import {
  createOutboxOperation,
  diffEntityFieldsToOperations,
  type SyncOperation,
} from '../../domain/syncOutbox';
import { localSaveNotice } from '../../app/localSaveNotice';
import { deleteEntityRecord, saveEntityRecord, type EntityCrudPorts } from './entityCrudController';
import { runMutation, type SliceCorePorts } from './slicePorts';

/** The record calls these actions need; the store's full `StorageAdapter` satisfies them. */
interface ShowFeedAdapterPort {
  saveAnimal(animal: Animal): Promise<void>;
  saveCage(cage: CageLocation): Promise<void>;
  saveShow(show: ShowEvent): Promise<void>;
  deleteShow(showId: string): Promise<void>;
  saveFeedBatch(batch: FeedBatch): Promise<void>;
  saveFeedBatchesBatch(batches: FeedBatch[]): Promise<void>;
  deleteFeedBatch(batchId: string): Promise<void>;
  saveFeedAllocation(allocation: FeedAllocation): Promise<void>;
  deleteFeedAllocation(allocationId: string): Promise<void>;
}

export interface ShowFeedActionsDeps extends SliceCorePorts {
  /** W1 P4: the feed-tag auto-purge trigger reads these from the store shell. */
  loading?: boolean;
  ready?: boolean;
  wiped?: boolean;
  entityCrudPorts: EntityCrudPorts;
  adapterRef: MutableRefObject<ShowFeedAdapterPort | null>;
}

/** Applies one show's leg-count delta to every entered animal that moved. */
export async function applyShowLegDeltasAction(
  deps: ShowFeedActionsDeps,
  previousResults: ShowEvent['results'],
  nextResults: ShowEvent['results'],
  snapshotForLegs: WorkspaceSnapshot | null,
  timestamp: string,
  ops: SyncOperation[]
): Promise<void> {
  const legDeltas = computeShowLegDeltas(previousResults, nextResults);
  if (legDeltas.size === 0 || !snapshotForLegs) return;
  for (const [animalId, delta] of legDeltas.entries()) {
    const animal = snapshotForLegs.animals.find((a) => a.id === animalId);
    if (!animal) continue;
    const nextLegs = Math.max(0, (animal.legsCount || 0) + delta);
    if (nextLegs === animal.legsCount) continue;
    const animalRev = deps.nextEntityRev(animal.id, animal._rev);
    const nextAnimal: Animal = {
      ...animal,
      legsCount: nextLegs,
      _rev: animalRev,
      updatedAt: timestamp,
    };
    await requireAdapter(deps.adapterRef).saveAnimal(nextAnimal);
    ops.push(
      ...diffEntityFieldsToOperations({
        entityType: 'animal',
        previous: animal,
        next: nextAnimal,
        deviceId: deps.deviceId,
        nextCounter: deps.allocateNextLogicalCounter,
        timestamp,
        recordRev: animalRev,
      })
    );
  }
}

export async function saveShowAction(
  deps: ShowFeedActionsDeps,
  draft: Omit<ShowEvent, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }
): Promise<boolean> {
  const saved = await saveEntityRecord(
    deps.entityCrudPorts,
    {
      entityType: 'show',
      readRows: (snap) => snap?.shows,
      build: (show, base): ShowEvent => {
        const cleanResults = normalizeShowResults(show.results ?? [], { dropEmpty: true });
        return {
          ...show,
          ...base,
          name: show.name.trim(),
          enteredAnimalIds: mergeEnteredAnimalIdsWithResults(
            show.enteredAnimalIds ?? [],
            cleanResults
          ),
          results: cleanResults.length > 0 ? cleanResults : undefined,
        };
      },
      persist: (show) => requireAdapter(deps.adapterRef).saveShow(show),
      describe: (show) => `Show "${show.name}" saved.`,
      failureLabel: (show) => `save show "${show.name}"`,
      cascade: ({ row: show, prev, snapshot: currentSnapshot, timestamp, ops }) =>
        applyShowLegDeltasAction(
          deps,
          prev?.results,
          show.results,
          currentSnapshot,
          timestamp,
          ops
        ),
    },
    draft
  );
  return saved !== null;
}

async function deleteShowAction(deps: ShowFeedActionsDeps, id: string): Promise<void> {
  return deleteEntityRecord(
    deps.entityCrudPorts,
    {
      entityType: 'show',
      readRows: (snap) => snap?.shows,
      remove: (showId) => requireAdapter(deps.adapterRef).deleteShow(showId),
      message: 'Show removed.',
      failureLabel: 'delete show',
      cascade: ({ target, snapshot: currentSnapshot, timestamp, ops }) =>
        applyShowLegDeltasAction(deps, target?.results, undefined, currentSnapshot, timestamp, ops),
    },
    id
  );
}

async function saveFeedBatchAction(
  deps: ShowFeedActionsDeps,
  batchDraft: Omit<FeedBatch, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }
): Promise<boolean> {
  const saved = await saveEntityRecord(
    deps.entityCrudPorts,
    {
      entityType: 'feedBatch',
      readRows: (snap) => snap?.feedBatches,
      build: (batch, base) => ({
        ...batch,
        ...base,
        brand: batch.brand.trim(),
        productName: batch.productName.trim(),
        lotNumber: batch.lotNumber.trim(),
        millCode: (batch.millCode || '').trim(),
        manufactureDateIso: (batch.manufactureDateIso || '').trim(),
        purchaseDateIso: batch.purchaseDateIso || todayDateIso(),
        bagCount: Math.max(0, Number(batch.bagCount) || 0),
        bagWeightValue: Math.max(0, Number(batch.bagWeightValue) || 0),
        bagWeightUnit: (batch.bagWeightUnit || '').trim() || 'lbs',
        totalQuantity: Math.max(0, Number(batch.totalQuantity) || 0),
        remainingQuantity: Math.max(0, Number(batch.remainingQuantity) || 0),
        lowStockThreshold: Math.max(0, Number(batch.lowStockThreshold) || 0),
        supplierName: (batch.supplierName || '').trim(),
        notes: (batch.notes || '').trim(),
      }),
      persist: (batch) => requireAdapter(deps.adapterRef).saveFeedBatch(batch),
      describe: (batch) =>
        batch.lotNumber
          ? `Saved feed batch ${batch.brand || batch.productName} (Lot ${batch.lotNumber}).`
          : `Saved feed batch ${batch.brand || batch.productName}.`,
      failureLabel: (batch) => `save feed batch ${batch.brand || batch.productName}`,
    },
    batchDraft
  );
  return saved !== null;
}

async function deleteFeedBatchAction(
  deps: ShowFeedActionsDeps,
  id: string
): Promise<void> {
  return deleteEntityRecord(
    deps.entityCrudPorts,
    {
      entityType: 'feedBatch',
      readRows: (snap) => snap?.feedBatches,
      remove: (batchId) => requireAdapter(deps.adapterRef).deleteFeedBatch(batchId),
      message: 'Feed batch and linked allocations removed.',
      failureLabel: 'delete feed batch',
      cascade: async ({ snapshot: currentSnapshot, timestamp, ops }) => {
        const linkedAllocations = (currentSnapshot?.feedAllocations ?? []).filter(
          (allocation) => allocation.feedBatchId === id
        );
        for (const allocation of linkedAllocations) {
          await requireAdapter(deps.adapterRef).deleteFeedAllocation(allocation.id);
          ops.push(
            createOutboxOperation({
              entityType: 'feedAllocation',
              entityUuid: allocation.id,
              deviceId: deps.deviceId,
              logicalCounter: deps.allocateNextLogicalCounter(),
              fieldName: '__delete__',
              newValue: true,
              timestamp,
              recordRev: deps.nextEntityRev(allocation.id, allocation._rev),
            })
          );
        }
      },
    },
    id
  );
}

async function logFeedAllocationAction(
  deps: ShowFeedActionsDeps,
  allocationDraft: Omit<FeedAllocation, 'id' | 'createdAt' | 'updatedAt'> & { id?: string },
  options?: { syncLinkedCageFeed?: boolean }
): Promise<boolean> {
  const saved = await saveEntityRecord(
    deps.entityCrudPorts,
    {
      entityType: 'feedAllocation',
      readRows: (snap) => snap?.feedAllocations,
      build: (allocation, base, snap): FeedAllocation | null => {
        const batch = (snap?.feedBatches ?? []).find((b) => b.id === allocation.feedBatchId);
        if (!batch) return null;
        return {
          ...allocation,
          ...base,
          quantity: Math.max(0, Number(allocation.quantity) || 0),
          unit: (allocation.unit || '').trim() || batch.bagWeightUnit || 'lbs',
          dateIso: allocation.dateIso || todayDateIso(),
          targetLabel: (allocation.targetLabel || '').trim() || 'General Facility',
          notes: (allocation.notes || '').trim(),
        };
      },
      onAborted: () => deps.notify('Selected feed batch no longer exists.'),
      persist: (allocation) => requireAdapter(deps.adapterRef).saveFeedAllocation(allocation),
      describe: (allocation) =>
        `Logged ${allocation.quantity} ${allocation.unit} feed allocation to ${allocation.targetLabel}.`,
      failureLabel: () => 'log feed allocation',
      cascade: async ({ row: allocation, prev, snapshot: currentSnapshot, timestamp, ops }) => {
        const batch = (currentSnapshot?.feedBatches ?? []).find(
          (b) => b.id === allocation.feedBatchId
        );
        if (!batch) return;
        if (!prev && allocation.quantity > 0) {
          const { applyFeedAllocationToBatch } = await import('../../domain/feedInventory');
          const batchRev = deps.nextEntityRev(batch.id, batch._rev);
          const updatedBatch: FeedBatch = {
            ...applyFeedAllocationToBatch(batch, allocation.quantity, timestamp),
            _rev: batchRev,
          };
          await requireAdapter(deps.adapterRef).saveFeedBatch(updatedBatch);
          ops.push(
            ...diffEntityFieldsToOperations({
              entityType: 'feedBatch',
              previous: batch,
              next: updatedBatch,
              deviceId: deps.deviceId,
              nextCounter: deps.allocateNextLogicalCounter,
              timestamp,
              recordRev: batchRev,
            })
          );
        }

        if (
          options?.syncLinkedCageFeed &&
          allocation.targetType === 'cage' &&
          allocation.targetId
        ) {
          const targetCage = currentSnapshot?.cages.find((c) => c.id === allocation.targetId);
          if (targetCage) {
            const cageRev = deps.nextEntityRev(targetCage.id, targetCage._rev);
            const lotSummary = batch.lotNumber
              ? `${batch.brand || batch.productName} (Lot ${batch.lotNumber})`
              : `${batch.brand} ${batch.productName}`.trim();
            const nextCageStock =
              Math.round(((Number(targetCage.feedStockRemaining) || 0) + allocation.quantity) * 100) /
              100;
            const updatedCage: CageLocation = {
              ...targetCage,
              feedLotName: lotSummary,
              feedStockRemaining: nextCageStock,
              feedStockUnit: allocation.unit,
              _rev: cageRev,
              updatedAt: timestamp,
            };
            await requireAdapter(deps.adapterRef).saveCage(updatedCage);
            ops.push(
              ...diffEntityFieldsToOperations({
                entityType: 'cage',
                previous: targetCage,
                next: updatedCage,
                deviceId: deps.deviceId,
                nextCounter: deps.allocateNextLogicalCounter,
                timestamp,
                recordRev: cageRev,
              })
            );
          }
        }
      },
    },
    allocationDraft
  );
  return saved !== null;
}

async function deleteFeedAllocationAction(
  deps: ShowFeedActionsDeps,
  id: string
): Promise<void> {
  const target = deps.snapshotRef.current?.feedAllocations?.find(
    (allocation) => allocation.id === id
  );
  if (!target) return;
  await deleteEntityRecord(
    deps.entityCrudPorts,
    {
      entityType: 'feedAllocation',
      readRows: (snap) => snap?.feedAllocations,
      remove: (allocationId) => requireAdapter(deps.adapterRef).deleteFeedAllocation(allocationId),
      message: 'Feed allocation removed and batch stock restored.',
      failureLabel: 'delete feed allocation',
      cascade: async ({ target: allocation, snapshot: currentSnapshot, timestamp, ops }) => {
        if (!allocation || allocation.quantity <= 0) return;
        const batch = (currentSnapshot?.feedBatches ?? []).find(
          (b) => b.id === allocation.feedBatchId
        );
        if (!batch) return;
        const { reverseFeedAllocationFromBatch } = await import('../../domain/feedInventory');
        const batchRev = deps.nextEntityRev(batch.id, batch._rev);
        const restoredBatch: FeedBatch = {
          ...reverseFeedAllocationFromBatch(batch, allocation.quantity, timestamp),
          _rev: batchRev,
        };
        await requireAdapter(deps.adapterRef).saveFeedBatch(restoredBatch);
        ops.push(
          ...diffEntityFieldsToOperations({
            entityType: 'feedBatch',
            previous: batch,
            next: restoredBatch,
            deviceId: deps.deviceId,
            nextCounter: deps.allocateNextLogicalCounter,
            timestamp,
            recordRev: batchRev,
          })
        );

        // Undo the cage sync done at log time: only the pen linked to this lot,
        // and only when its hopper still holds at least this allocation.
        if (allocation.targetType === 'cage' && allocation.targetId) {
          const targetCage = (currentSnapshot?.cages ?? []).find(
            (c) => c.id === allocation.targetId
          );
          const lotSummary = batch.lotNumber
            ? `${batch.brand || batch.productName} (Lot ${batch.lotNumber})`
            : `${batch.brand} ${batch.productName}`.trim();
          const currentStock = Math.max(0, Number(targetCage?.feedStockRemaining) || 0);
          if (
            targetCage &&
            (targetCage.feedLotName || '').trim() === lotSummary &&
            currentStock >= allocation.quantity
          ) {
            const cageRev = deps.nextEntityRev(targetCage.id, targetCage._rev);
            const nextStock = Math.round((currentStock - allocation.quantity) * 100) / 100;
            const empty = nextStock <= 0;
            const updatedCage: CageLocation = {
              ...targetCage,
              feedStockRemaining: empty ? undefined : nextStock,
              feedLotName: empty ? '' : targetCage.feedLotName,
              _rev: cageRev,
              updatedAt: timestamp,
            };
            await requireAdapter(deps.adapterRef).saveCage(updatedCage);
            ops.push(
              ...diffEntityFieldsToOperations({
                entityType: 'cage',
                previous: targetCage,
                next: updatedCage,
                deviceId: deps.deviceId,
                nextCounter: deps.allocateNextLogicalCounter,
                timestamp,
                recordRev: cageRev,
              })
            );
          }
        }
      },
    },
    id
  );
}

/** Purges indexed feed-tag photos past the biosecurity window, keeping lot numbers. */
async function runFeedTagBiosecurityAutoPurgeAction(
  deps: ShowFeedActionsDeps,
  options?: { windowDays?: FeedPurgeWindowDays; silent?: boolean; todayIso?: string }
): Promise<{ purgedCount: number; reclaimedBytes: number }> {
  return runMutation(deps, async () => {
    const currentSnapshot = deps.snapshotRef.current;
    if (!currentSnapshot) return { purgedCount: 0, reclaimedBytes: 0 };
    const effectiveWindow = normalizeFeedPurgeWindowDays(
      options?.windowDays ?? currentSnapshot.settings.feedTagPurgeWindowDays
    );
    if (effectiveWindow === 0) {
      if (!options?.silent) {
        deps.notify('Biosecurity auto-purge is set to Manual Only (0 days).');
      }
      return { purgedCount: 0, reclaimedBytes: 0 };
    }
    const ts = deps.nowIsoUtc();
    const { purgeExpiredFeedTagPhotosPure } = await import('../../domain/feedInventory');
    const result = purgeExpiredFeedTagPhotosPure(currentSnapshot.feedBatches ?? [], effectiveWindow, {
      todayIso: options?.todayIso ?? todayDateIso(),
      nowIso: ts,
    });
    if (result.purgedCount === 0) {
      if (!options?.silent) {
        deps.notify(`No indexed feed tag photos older than ${effectiveWindow} days needed purging.`);
      }
      return { purgedCount: 0, reclaimedBytes: 0 };
    }
    try {
      const prevById = new Map((currentSnapshot.feedBatches ?? []).map((b) => [b.id, b]));
      const changedBatches: FeedBatch[] = [];
      const ops: SyncOperation[] = [];
      for (const nextBatch of result.nextBatches) {
        const prev = prevById.get(nextBatch.id);
        if (!prev || prev.tagPhotoPurgedAtIso === nextBatch.tagPhotoPurgedAtIso) continue;
        const rev = deps.nextEntityRev(nextBatch.id, prev._rev);
        const bumped: FeedBatch = {
          ...nextBatch,
          _rev: rev,
        };
        changedBatches.push(bumped);
        ops.push(
          ...diffEntityFieldsToOperations({
            entityType: 'feedBatch',
            previous: prev,
            next: bumped,
            deviceId: deps.deviceId,
            nextCounter: deps.allocateNextLogicalCounter,
            timestamp: ts,
            recordRev: rev,
          })
        );
      }
      if (changedBatches.length > 0) {
        await requireAdapter(deps.adapterRef).saveFeedBatchesBatch(changedBatches);
        await deps.recordOutboxOps(ops);
        await deps.reloadFromAdapter();
      }
      if (!options?.silent) {
        deps.notify(
          localSaveNotice(
            `Biosecurity purge reclaimed ${formatByteSizePure(result.reclaimedBytes)} across ${result.purgedCount} indexed feed tag photo${result.purgedCount === 1 ? '' : 's'} (lot numbers kept intact).`
          )
        );
      }
      return { purgedCount: result.purgedCount, reclaimedBytes: result.reclaimedBytes };
    } catch (err) {
      deps.reportPersistenceFailure('purge expired feed tag photos', err);
      return { purgedCount: 0, reclaimedBytes: 0 };
    }
  });
}

interface ShowFeedActions {
  saveShow: (
    draft: Omit<ShowEvent, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }
  ) => Promise<boolean>;
  deleteShow: (id: string) => Promise<void>;
  saveFeedBatch: (
    draft: Omit<FeedBatch, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }
  ) => Promise<boolean>;
  deleteFeedBatch: (id: string) => Promise<void>;
  logFeedAllocation: (
    draft: Omit<FeedAllocation, 'id' | 'createdAt' | 'updatedAt'> & { id?: string },
    options?: { syncLinkedCageFeed?: boolean }
  ) => Promise<boolean>;
  deleteFeedAllocation: (id: string) => Promise<void>;
  runFeedTagBiosecurityAutoPurge: (options?: {
    windowDays?: FeedPurgeWindowDays;
    silent?: boolean;
    todayIso?: string;
  }) => Promise<{ purgedCount: number; reclaimedBytes: number }>;
}

export function useShowAndFeedActions(deps: ShowFeedActionsDeps): ShowFeedActions {
  const ports = useMemo<ShowFeedActionsDeps>(() => deps, Object.values(deps));

  const saveShow = useCallback(
    (draft: Omit<ShowEvent, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }) =>
      saveShowAction(ports, draft),
    [ports]
  );
  const deleteShow = useCallback((id: string) => deleteShowAction(ports, id), [ports]);
  const saveFeedBatch = useCallback(
    (draft: Omit<FeedBatch, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }) =>
      saveFeedBatchAction(ports, draft),
    [ports]
  );
  const deleteFeedBatch = useCallback((id: string) => deleteFeedBatchAction(ports, id), [ports]);
  const logFeedAllocation = useCallback(
    (
      draft: Omit<FeedAllocation, 'id' | 'createdAt' | 'updatedAt'> & { id?: string },
      options?: { syncLinkedCageFeed?: boolean }
    ) => logFeedAllocationAction(ports, draft, options),
    [ports]
  );
  const deleteFeedAllocation = useCallback(
    (id: string) => deleteFeedAllocationAction(ports, id),
    [ports]
  );
  const runFeedTagBiosecurityAutoPurge = useCallback(
    (options?: { windowDays?: FeedPurgeWindowDays; silent?: boolean; todayIso?: string }) =>
      runFeedTagBiosecurityAutoPurgeAction(ports, options),
    [ports]
  );

  // Feed-tag biosecurity auto-purge trigger (W1 P4): the once-per-session ref and the 2.5 s effect
  // that calls the purge after the workspace is ready. Moved out of `useWorkspaceStore` unchanged,
  // with the same hook order, guards, timer, hidden-tab skip and dependency list.
  const feedAutoPurgeRanRef = useRef<boolean>(false);
  useEffect(() => {
    if (
      deps.loading ||
      !deps.ready ||
      deps.wiped ||
      feedAutoPurgeRanRef.current
    ) {
      return;
    }
    const currentSnapshot = deps.snapshotRef.current;
    if (!currentSnapshot) return;
    const windowDays = normalizeFeedPurgeWindowDays(currentSnapshot.settings.feedTagPurgeWindowDays);
    if (
      windowDays <= 0 ||
      !(currentSnapshot.feedBatches ?? []).some(
        (b) => !b.tagPhotoPurgedAtIso && (b.tagPhotoThumbnailDataUrl || b.tagPhotoDataUrl)
      )
    ) {
      feedAutoPurgeRanRef.current = true;
      return;
    }
    const timer = setTimeout(() => {
      if (feedAutoPurgeRanRef.current) return;
      feedAutoPurgeRanRef.current = true;
      if (typeof document < 'u' && document.visibilityState === 'hidden') return;
      void runFeedTagBiosecurityAutoPurge({ silent: true, windowDays });
    }, 2500);
    return () => clearTimeout(timer);
  }, [
    deps.loading,
    deps.ready,
    deps.wiped,
    runFeedTagBiosecurityAutoPurge,
  ]);

  return {
    saveShow,
    deleteShow,
    saveFeedBatch,
    deleteFeedBatch,
    logFeedAllocation,
    deleteFeedAllocation,
    runFeedTagBiosecurityAutoPurge,
  };
}

function requireAdapter<T>(ref: { current: T | null }): T {
  const adapter = ref.current;
  if (!adapter) throw new Error(ADAPTER_NOT_READY_MESSAGE);
  return adapter;
}
