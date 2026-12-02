/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-495, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without these
 * strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_495: ImprovementProse = {
  summary:
    'The cages board/list body is the largest remaining piece of the species hub (~430 lines) and its per-cage editing, assignment and pending-confirmation state is interleaved with the markup — the edit form, the assign select and the confirm row all read `editingCageId`, `cageAssignLock` and `pendingCageAssignConfirm` inside the same map. Rather than move that state with a fragment of the row (which is how a split starts resetting an open edit form), this pass took the piece that genuinely has no state: the occupant chips. Each cage\'s housed animals are now `src/components/speciesDashboard/CageOccupantChips.tsx` — the name button that opens the animal and the × that removes it — moved verbatim, taking `SpeciesDashboardScreen` from 3,651 to 3,622 lines. The per-animal unassign lock (`cageAssignLock.isKeyLocked(\'unassign:<id>\')`) and the store call still live in the screen, passed as `isUnassignBusy` and `onUnassign`, so a chip cannot bypass the lock. Equivalence was rendered, not asserted: the hub rendered at the merge base and on this tree produced identical HTML in board view and after switching to List, and after clicking a chip\'s remove button and an animal name — same hashes on every step, the same `assignAnimalToCage` arguments for the removal, and the same animal-open call count.',
  userIntent:
    'The list view is what a breeder scans when checking who is where, and the chips were the one part of a cage row that could move without dragging editing state along. The rest of the row — the edit button, the inline capacity/section form, the assignment select and the pending-confirmation prompt — stays in the screen until a pass can move that state together with its markup.',
  restorePlaybook: [
    'Keep the unassign lock in the screen: `isUnassignBusy` reads `cageAssignLock.isKeyLocked(`unassign:${animalId}`)` and `onUnassign` is `handleUnassignFromCage`, which runs the store call inside the lock.',
    'Keep `occupants`, `cageId` and `cageLabel` as props rather than recomputing occupancy inside the child; the list body derives them from `cagesOccupancySummary.byCageId`.',
    'Do not move the cage edit form or the assignment select into this module: they own `editingCageId`, `editingCageLabel`, `editingCageSection`, `editingCageCapacity` and `pendingCageAssignConfirm`, and moving the markup without that state would reset an open edit.',
    'Re-run the render comparison after a move: board view, list view and the chip actions must hash identically against a merge-base worktree.',
    'What remains of the cages block is its new-cage form and the rest of the list/board body; then the shows and feed blocks.',
  ],
};
