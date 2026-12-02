/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-504, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS: Lazily resolved prose for one entry.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_504: ImprovementProse = {
  summary:
    'The Cages & Pens list body — each location\'s row with its occupancy ratio, occupants, edit and remove buttons, the inline edit form, the quick-assign select and the over-capacity confirmation prompt — is now `src/components/speciesDashboard/SpeciesCagesList.tsx`, moved verbatim, taking `SpeciesDashboardScreen` from 3,471 to 3,240 lines. It moved whole rather than in pieces: the row markup and the state it reads (`editingCageId`, the editing label/section/capacity fields, `pendingCageAssignConfirm`, `cageAssignLock`) belong together, so the state stayed in the screen and arrives as values, setters, the lock and the four handlers. Nothing resets, and no busy key is bypassed. Equivalence was rendered: the hub at the merge base and on this tree produced identical HTML for the populated list (103,739 B, SHA-256 `07743469…`), edit entered (105,292 B, `3d3ba214…`), edit cancelled and edit saved (both back to `07743469…`, one `saveCage` call), the assign select with five candidates, and the assign action applied (103,727 B, `3b46a3b1…`, one `assignAnimalToCage` call). The empty-cage state is not reachable in the sample workspace; the cage-and-show suite covers it unchanged.',
  userIntent:
    'This was the largest piece left in the screen and the one every housing edit passes through. Lifting it whole keeps edit mode, the assign flow and the over-capacity prompt travelling together, so the screen composes instead of carrying 255 lines of row markup.',
  restorePlaybook: [
    'Keep `editingCageId` and the three editing fields in the screen: entering edit mode sets them from the cage, and saving reads them inside `handleSaveEditedCage`.',
    'Keep `cageAssignLock` in the screen: the row reads three of its keys (`cageId`, `edit:<id>`, `unassign:<id>`) to drive disabled states and the Assigning labels.',
    'Keep `handleQuickAssignSelect` and `handleConfirmOverCapacityAssign` in the screen: they raise and consume `pendingCageAssignConfirm` and write through the store inside the lock.',
    'Re-run the render comparison after a move: populated, edit entered, cancelled, saved and the assign action must hash identically against a merge-base worktree.',
    'What remains of the species-dashboard row is the shows row list and editor, and the feed block.',
  ],
};
