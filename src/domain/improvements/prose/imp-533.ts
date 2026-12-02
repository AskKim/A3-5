/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-533, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_533: ImprovementProse = {
  summary:
    'The facility board drew every pen with one 549-line `renderPenCard` function that read the board edit draft, the assignment confirmation and the feed and maintenance handlers straight out of its enclosing scope. That body is now a component tree: `facility/FacilityPenCard.tsx` renders the article, accent border, occupant chips, feed strip, maintenance strip and open-task line in the original order; `facility/FacilityPenEditDraft.tsx` holds the inline editor and the `CageEditDraft` shape plus `buildEditDraftFromCage`; `facility/FacilityPenAssignment.tsx` holds the + Assign select and the IMP-028 over-capacity confirmation. The board kept its state, its async handlers and its filter, and passes each binding down as a prop with its original name, so the JSX moved unchanged and `renderPenCard` is now a 24-prop element that returns `<FacilityPenCard />`. FacilityPenBoard went from 1,222 lines to 669. Eleven renders taken from a worktree at 33a3cc18 and from the new tree are byte-identical with nothing normalised — the board with pens, the edit draft open, the draft with a changed label, the assignment confirmation, three board filters, and the herd list, filter, search and bulk selection that prove the earlier state hook still behaves the same — and `facilityPenCard.render.test.tsx` covers the card text plus the print, open-animal, unassign, edit, assign, confirm, feed and maintenance wiring.',
  userIntent:
    'Break the board’s biggest function into named parts without changing a single pixel or a single handler, so an agent or a reader can work on the pen card without holding the whole board in view.',
  restorePlaybook: [
    'The card receives the board’s state rather than owning it: `editingCageId`, `editDraft`, `pendingCageAssignConfirm` and their setters stay in `FacilityPenBoard`, so the board’s `useSpeciesReset` still clears them.',
    'The edit button in the card switches the draft on via `buildEditDraftFromCage(cage)`; that helper now lives in `FacilityPenEditDraft.tsx` with the `CageEditDraft` type it produces.',
    'The assignment component renders both the select and the confirmation, keeping the original guards: the select only when `onAssignAnimalToCage && candidateAnimals.length > 0`, the alert only when `pendingConfirm`.',
    'Eleven snapshots compare equal against 33a3cc18 — board, editor open, editor changed, assignment confirm, three filters, herd list, herd filter, herd search and herd bulk. Re-run them before touching class strings, child order or aria-labels.',
  ],
};
