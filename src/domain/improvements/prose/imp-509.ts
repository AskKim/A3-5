/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-509, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS: Lazily resolved prose for one entry.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_509: ImprovementProse = {
  summary:
    'The Feed Inventory & Lot Ledger card — heading row with its reorder controls and the Open Feed Ledger button, the recall-check banner, the three stock figures (active stock by unit, indexed lots, retained tag photos) and the first three lots with their low-stock colouring — is now `src/components/speciesDashboard/SpeciesFeedBlock.tsx`, moved verbatim, taking `SpeciesDashboardScreen` from 3,236 to 3,129 lines. `feedBatches`, the screen\'s own `feedSummary` memo, the reorder controls and `onNavigate` stay in the screen and arrive as props. Equivalence was rendered: identical HTML with eleven feed batches (118,242 B, SHA-256 `64cfd385…`), and Open Feed Ledger still calls `onNavigate(\'feed\')` exactly once on both trees.',
  userIntent:
    'The feed card was the last non-cages block still written inline in the hub. It reads only the summary memo and the batch list, so it moves without touching any state, and the screen\'s render loop keeps one branch per card.',
  restorePlaybook: [
    'Keep `feedSummary` in the screen: it is a memo over `feedBatches` and the purge window, and the block only reads it.',
    'Keep `renderReorderControls()` in the screen and pass its result: it closes over the block id and the drag handlers.',
    'The block is the card body only; the `<section>` wrapper with `dragProps` and `cardClass` stays in the render loop.',
    'Re-run the render comparison after a move: the hub with feed batches must hash identically against a merge-base worktree.',
  ],
};
