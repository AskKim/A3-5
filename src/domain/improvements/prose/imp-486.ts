/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-486, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without these
 * strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_486: ImprovementProse = {
  summary:
    '`SpeciesDashboardScreen` is 4,073 lines with 60 `useState` calls, and the Add Chore form — five inputs, the species-aware placeholder, the animal picker and the busy-state submit — was one inline block of it, sitting between the task toolbar and the chore list. It is now `src/components/speciesDashboard/NewTaskForm.tsx` (145 lines), moved verbatim and called from the same place with the same props, taking the screen from 4,073 to 4,008 lines. The field state deliberately stayed in the screen: the form is presentational, so cancelling and reopening it still keeps the category and priority a breeder last picked, which a child owning its own state would have reset on unmount. Equivalence was rendered, not asserted: a harness rendered the full screen at the merge base and on this tree with the sample workspace and the same store stub, serialising `document.body.innerHTML` with the form closed (117,503 bytes) and open (132,986 bytes) — SHA-256 `f28e4c9a…` over the 262,263-byte transcript on both sides — and an empty-title submit still called `saveTask` zero times on both. The three dashboard render suites (35 tests) pass unchanged.',
  userIntent:
    'The dashboard is the screen a breeder opens every day, and its size is why a one-field change meant reading a 150-line block of unrelated markup. Lifting the form is the first slice the plan asked for on this row: it removes a self-contained unit without touching state ownership, which is the part that can change behaviour. The remaining panels need their state moved with them, so they are the next slice, not this one.',
  restorePlaybook: [
    'Keep the field state in `SpeciesDashboardScreen` and pass it down: `NewTaskForm` is presentational, and making it own the state would reset category and priority on every close/open.',
    'Keep the prop names matching the variables the JSX used (`taskTitle`/`setTaskTitle`, `taskDueIso`/`setTaskDueIso`, …) so the markup stays the block that used to be inline and a diff stays readable.',
    'The submit lock stays with the screen\'s `submitTask`; the form only renders `isSubmitting` and calls `submitTask`, which no-ops on an empty title before it reaches the store.',
    'Re-run the render comparison after a move: closed and open HTML must hash identically against a merge-base worktree, and the dashboard render suites must pass untouched.',
    'The rest of this row (task board, reminders and breeding panels owning their state) is a separate slice with its own entry; do not fold it into this one.',
  ],
};
