/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-200, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_200: ImprovementProse = {
  summary: 'Adds feedLedger.render.test.tsx against three lots, two allocations, two cages and one breeding. The empty ledger is rendered first (zeroed KPIs, no export, the add-first card and the allocations prompt). With stock, the KPI strip covers units, active/finished counts, spend in cents, lots/feeds, low stock and the retained-photo footprint; the recall banner names its flagged lot and its Trace Exposed Pens button switches tabs with the lot prefilled; the cards show the low-stock and depleted badges, the recall note and the purged-photo line. Search plus all four stock filters are exercised including the no-match message, as are the inline Flag Recall note save, Clear Recall Flag, the two-step batch delete, the purchase editor (blank-name error, then bag math to total quantity, cents, protein rounding, and a refused save that keeps the draft) and an edit that keeps the batch id. The allocations tab covers the preselected batch, a cage save with the sync-linked-cage option, a litter label built from the pairing, a free-text barn group, opening an animal from an allocation row and the confirmed allocation delete. The biosecurity tab covers the purge window radio writing settings silently, the purge button and its window, a no-match lot query, the chip-driven trace with linked pens and animals, and the manufacturer directory search with its copy-phone state. FeedLedgerScreen goes 33.7% to 73.9% statements (lines 74.9%, branches 60.2%); components rise to 48.1/41.8/37.3/49.4, so component floors move to 47/40/36/48. Totals 66.8/57.15/55.2/68.42 stay inside the global floors.',
  userIntent: 'The feed ledger is the only record of which mill lot went into which pen, so a filter that hid a low-stock or recall-flagged batch, a delete that fired without confirmation, or a recall note that saved as the wrong flag would quietly break a traceback during a feed problem. None of those paths had been executed.',
  restorePlaybook: [
    'The allocation form preselects the first batch with stock left, so the batch select already holds b1 on mount; the empty-selection branch only renders when the species has no batches at all.',
    'The quantity input is required with min 0.01 and step 0.25, so jsdom rejects round numbers as a step mismatch and silently blocks the submit; the suite enters values like 25.01 to reach the save path.',
    'The purge button reads Purging... while its submit lock is busy, so a second purge in one test has to wait for the button name rather than click by the original label.',
    'The allocation target label for a litter uses the herd names, not the breeding record\'s cached dam/sire names.',
  ],
};
