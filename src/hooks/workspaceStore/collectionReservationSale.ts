/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Completes a reservation sale from the collection actions.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Reservation-sale wiring for `useCollectionActions.ts`. Kept in its own unit so the thin composer
 * only joins the concern hooks.
 */
import { requireAdapter } from '../../domain/models/helpers';
import type { CollectionActionsDeps } from './collectionActionDeps';
import { useReservationSale } from './useReservationSale';
import { getAdjustedNowIsoUtc } from '../../storage/storageProtection';

export function useCollectionReservationSale(deps: CollectionActionsDeps) {
  const {
    adapterRef,
    snapshot,
    snapshotRef,
    deviceId,
    nextEntityRev,
    allocateNextLogicalCounter,
    notify,
    reportPersistenceFailure,
    enqueueStoreMutation,
    reloadFromAdapter,
    recordOutboxOps,
  } = deps;

  const { completeReservationSale } = useReservationSale({
    enqueueStoreMutation,
    snapshotRef,
    fallbackSnapshot: snapshot,
    getAdapter: () => requireAdapter(adapterRef),
    deviceId,
    nextEntityRev,
    allocateNextLogicalCounter,
    nowIsoUtc: getAdjustedNowIsoUtc,
    recordOutboxOps,
    reloadFromAdapter,
    notify,
    reportPersistenceFailure,
  });

  return { completeReservationSale };
}
