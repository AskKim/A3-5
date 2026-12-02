/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-499, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS: Lazily resolved prose for one entry.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_499: ImprovementProse = {
  summary:
    'The Cages & Pens "Add Location" card — eleven fields, the collapsible feedlot / recurring-maintenance section, Cancel and Save Location with its spinner — is now `src/components/speciesDashboard/CagesNewCageForm.tsx`, moved verbatim, taking `SpeciesDashboardScreen` from 3,622 to 3,500 lines. Field state, the advanced-section flag and `submitCage` stayed in the screen and arrive as values, setters, `onToggleAdvanced` and `onSubmit`; passing a closure for the collapsible toggle (rather than a child-owned boolean) is what stops the section closing itself on the screen\'s re-render. Equivalence was rendered, not asserted: the hub rendered at the merge base and on this tree produced identical HTML with the form closed, opened, with every field populated (label, capacity, section, unit type), with the advanced section expanded, with a stock value typed, and collapsed again — 118,242 B / 120,207 B / 120,214 B / 122,202 B / 122,204 B / 120,214 B, same SHA-256 on each state and nothing normalised.',
  userIntent:
    'The new-location card was the last self-contained piece of the cages block, and it is where every housing change starts. It moves without touching the field state, so a half-typed label or an open advanced section behaves exactly as before while the screen stops carrying 150 lines of form markup.',
  restorePlaybook: [
    'Keep the eleven field values and setters in the screen: `cageLabel`, `cageCapacity`, `cageSection`, `cageUnitType`, the feedlot fields and the maintenance fields all reset through `submitCage`, which reads them.',
    'Keep `showCageAdvancedFields` in the screen and pass `onToggleAdvanced`; a child-owned boolean would lose its value on every parent render.',
    'Keep `cageSubmitLock` as the lock object passed through, not destructured into a bare boolean: the Save button reads `isSubmitting` for disabled, aria-busy, the spinner and its label.',
    'Re-run the render comparison after a move: closed, open, populated, advanced expanded and collapsed must hash identically against a merge-base worktree.',
    'What remains of the cages block is the rest of its list body (per-cage edit form, assign select, pending confirm); then the shows and feed blocks.',
  ],
};
