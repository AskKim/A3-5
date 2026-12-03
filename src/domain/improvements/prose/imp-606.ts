/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-606, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without these
 * strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_606: ImprovementProse = {
  summary:
    '`src/components/FeedLedgerScreen.tsx` was 2,558 lines: the header and KPI strip, the three inventory tabs, the batch editor modal and the tag-photo lightbox written inline around 500 lines of hooks, handlers and locks. Eight modules now live in `src/components/feed-ledger/`: `FeedLedgerHeader.tsx` 263 (back-to-hub link, title block, export and recall actions, the biosecurity recall banner, the KPI strip and the three section tabs), `FeedLedgerInventoryTab.tsx` 467 (search box, filter chips, feed batch cards with mill lot rows, stock progress, tag-photo lifecycle status, the inline recall editor and card actions), `FeedLedgerAllocationsTab.tsx` 458 (the allocation form with cage-feed sync and the allocation history table with its delete confirmations), `FeedLedgerBiosecurityTab.tsx` 493 (the tag-photo auto-purge policy, the lot traceability lookup and the offline manufacturer emergency directory), `FeedLedgerBatchModal.tsx` 590 (the pre-compression OCR capture box, OCR candidate chips, mill lot override fields, brand and product, bag and quantity math, cost, review and save), `FeedLedgerTagPhotoLightbox.tsx` 105 (the full tag-photo lightbox dialog), `feedLedgerTypes.ts` 161 (the props interface, tab and filter unions, the batch form draft and its pure builders) and `useFeedLedgerBindings.tsx` 720 (every hook, derived summary, handler, lock, probe and reset gate, returning typed bindings). Each panel takes a `Pick<FeedLedgerBindings, …>` slice and the screen passes it the named props, so the screen keeps the composition and is now 175 lines. Over 12 states — empty ledger, default, a search hit and an empty result, the four stock/recall/photo filters, the allocations tab, the biosecurity tab, the inline recall editor and the tag-photo lightbox — the dump is byte-identical to a worktree pinned at the pre-split tip da803519: 225,465 B of JSON, SHA-256 `77389fb2bcfe410c3fca7ccee9e4d4b35daaee0467412e7e6b985b8422817c15`, with `crypto.randomUUID` seeded from a counter, the clock frozen at 2026-12-03T12:00:00Z and no process-global normalisation needed. No default, threshold, ordering, rounding, copy string or log text changed; the existing feed-ledger render and workflow suites stay green.',
  userIntent:
    'The decomposition row listed FeedLedgerScreen as the largest remaining surface with its sections already delimited by comments and its tab guards, so splitting at those seams was the same shape as the console, settings, hub and judge screens without touching a handler.',
  restorePlaybook: [
    'The panels take a `Pick<FeedLedgerBindings, ...>` slice; adding a field to a panel means adding it to that slice in the panel and to the hook return, and `<Panel {...bindings} />` never needs editing.',
    '`feedLedgerTypes.ts` owns `FeedLedgerScreenProps`, the tab and filter unions and the pure draft builders, so panels can name them without importing the screen back, which would be a cycle.',
    'The hook owns state, batch/id maps and the submit locks; a panel never declares state, so a new preference is one `useState` and one returned binding in `useFeedLedgerBindings.tsx`.',
    'The equivalence harness lives outside the repo: reuse the fixture builders at the head of `src/components/__tests__/feedLedger.render.test.tsx`, seed `crypto.randomUUID` from a counter, freeze the clock, then run it in a worktree pinned at da803519 and on the new tree and `cmp` the dumps.',
    'Drive the tabs through their `role="tab"` names (Inventory & Lots, Intake Allocations, Biosecurity) and the filters through their button names; the search box is labelled "Search feed batches by brand, product, lot number, or supplier".',
  ],
};
