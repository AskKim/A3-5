/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-601, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without these
 * strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_601: ImprovementProse = {
  summary:
    '`src/components/ClientCrmScreen.tsx` was 2,669 lines: header, five KPI cards and the reminder board, a tab bar with search and per-tab filters, three tab panels and five dialogs, all written inline around 33 pieces of local state and seven locks. Twelve modules now live in `src/components/client-crm/`: `ClientCrmHeader.tsx` 263 (header actions, the five KPI cards and the follow-up/deposit reminder board), `CrmWorkspace.tsx` 167 (tab bar, CSV export, search and the three filter selects, framing the three tabs), `ReservationsTab.tsx` 220 (deposit progress, balances, pickup dates, the agreement/payment/complete-sale/edit/delete actions), `WaitlistTab.tsx` 215 (ranked inquiries, the stock-match panel and promote-to-hold), `ClientsTab.tsx` 174 (directory cards with contact preferences, tags and per-client counts), `ClientFormDialog.tsx` 224, `WaitlistFormDialog.tsx` 319, `ReservationFormDialog.tsx` 375, `PaymentDialog.tsx` 127 and `CompleteSaleDialog.tsx` 145 (the five editors, including the active-withdrawal disclosure), `crmSelectors.ts` 140 (the client lookup, reservable-stock and open-pairing builders, the three tab filters and the next queue rank, as pure functions the screen still memoises) and `crmTypes.ts` 261 (props, tab/filter unions, the three drafts, the cents parsers and the `CrmBindings` surface). Each panel takes a `Pick<CrmBindings, ...>` slice and the screen keeps every hook, handler, lock and dialog ref, so it is now 853 lines and only composes. Over 13 states — default, the cancelled filter, the waitlist tab, an expanded stock match, the directory tab and its search, the client/waitlist/reservation editors, the payment dialog, the complete-sale dialog, the sales-agreement preview and the empty workspace — the dump is byte-identical to a worktree pinned at the pre-split tip: 333,756 B of JSON, SHA-256 `9f6dba42…`, clock frozen at 2026-11-01T12:00:00Z, `crypto.randomUUID` seeded from a counter (the CRM never calls it, so 0 ids were drawn). No copy string, ordering, rounding, default or log text changed.',
  userIntent:
    'The decomposition row listed ClientCrmScreen as the largest remaining component at 2,669 lines. Its regions were already delimited by comments and by a tab switch, its dialogs each had their own boolean and lock, and every handler stayed on the screen — the same seams the console, hub, judge and settings splits cut along, which is why the split can be proved by a byte-identical dump instead of review by eye.',
  restorePlaybook: [
    'Panels take a `Pick<CrmBindings, ...>` slice; adding an input means adding it to that pick list and to `CrmBindings` in `crmTypes.ts`, never passing the whole object.',
    '`crmTypes.ts` owns `ClientCrmScreenProps`, the tab/filter unions, the three drafts, the cents parsers and `CrmBindings`, so panels can name the shapes without importing the screen back (which would be a cycle).',
    'The screen owns state, locks, `useAccessibleDialog` refs and every handler; a panel never declares state, so a new field is one `useState` plus one entry in the `bindings` literal.',
    '`crmSelectors.ts` holds the pure filter/map bodies; the screen keeps the `useMemo` calls and their dependency lists, so memo identity and re-render behaviour are unchanged.',
    'The equivalence harness is built from `src/components/__tests__/clientCrm.render.test.tsx` (its `crmSnapshot()` fixtures, `activeDataFrom()` helper and no-op handlers); run it once in a worktree at the pre-change tip and once on the new tree, then `cmp` the dumps.',
    'The five dialogs render nothing when their draft or record is null — keep that guard inside the panel so the screen\'s mount list stays one line per dialog.',
  ],
};
