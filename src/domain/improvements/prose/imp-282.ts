/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-282, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_282: ImprovementProse = {
  summary: '`useShowAndFeedActions.ts` takes the show placement (with its leg deltas) and the feed batch/allocation writes plus the feed-tag biosecurity auto-purge. `useCollectionActions.ts` takes the collections that all repeat the same save/delete shape — ledgers, processing logs, project books, contacts, waitlists, reservations, wool, mileage, journal, judges — together with JSON/ZIP backup import and the reservation-sale hand-off, behind the `SliceCorePorts` bundle. `useSyncActions.ts` takes the delta import and P2P outbox reconcile, cloud app-folder sync with its manual/retry controls, the pre-upgrade verified backup, backup-folder connect/reauthorize/disconnect, the archived herd bundles and the wiped-storage recovery; the one effect that publishes the background scheduler stays beside the call. The store keeps state, the write queue and the frozen return literal.',
  userIntent: 'The last three groups still inside `useWorkspaceStore` were the show/feed writes, the dozen record collections that all share one save/delete shape, and every device-transfer action. Splitting them leaves the store as state, persistence and the frozen return literal, so each group can be read and tested on its own.',
  restorePlaybook: [
    'Slices take the shared `SliceCorePorts` bundle and add only their own narrow ports; never pass the 86-member `StorageAdapter`.',
    'The sync slice never owns the write queue: `enqueueStoreMutation` and the outbox helpers arrive through `SliceCorePorts`, so retry policy has one home.',
    'The background scheduler ref is published by one effect; keep it next to the `useSyncActions` call so it cannot read the scheduler before the call runs.',
    'After any slice, run `npm run verify:contract` plus the affected hook suites; the frozen return literal is never edited.',
  ],
};
