/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-493, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without these
 * strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_493: ImprovementProse = {
  summary:
    'The cages block is the largest thing left on the species hub (~590 lines), so it was taken in the largest self-contained slice: its header and toolbar. The drag handle, the "{species} Cages & Pens (n)" title with the #n position, the subtitle\'s over-capacity / maintenance-due / low-feed flags, the Board/List switch, Expand, QR cards and Add Location are now `src/components/speciesDashboard/SpeciesCagesHeader.tsx`, moved verbatim, taking `SpeciesDashboardScreen` from 3,742 to 3,651 lines. The screen keeps `cageViewMode`, `showNewCageForm`, the all-housed QR print (which still walks `facilityBoardModel.sections` for occupants before setting the print state) and the reorder controls, passed in as props, so the header cannot reset state that lives in the screen. Equivalence was rendered, not asserted: the hub rendered at the merge base and on this tree with the sample workspace produced identical HTML on every path — board view (118,242 bytes, SHA-256 `64cfd385…`), List view (103,739 bytes, `07743469…`), back to Board (same hash as board), the new-cage form open (120,207 bytes, `a9430ed1…`) and closed (back to `64cfd385…`), the empty-species hub (10,041 bytes, `2adaaf1a…`) — with the same title, subtitle, aria-pressed state, the QR button present only when someone is housed, and the QR dialog opening on both sides.',
  userIntent:
    'The cages block is where a breeder changes housing most often, and its header row carried every control while sitting above a 500-line board. Lifting the header means a change to the Board/List switch or the Add Location button no longer means scrolling past the board markup, and it leaves the block\'s two remaining pieces (the new-cage form and the board/list body) as their own clearly-sized units for later passes.',
  restorePlaybook: [
    'Keep `cageViewMode` and `showNewCageForm` in the screen: the board/list body and the new-cage form read them, and a child that owned the view mode would remount the board on every toggle.',
    'Keep the QR handler in the screen: it flattens `facilityBoardModel.sections` into the housed animals and calls `handlePrintCageCardsForAnimals`, which sets the batch print options and the print state.',
    'Keep `reorderControls` as a prop rather than calling `renderReorderControls()` inside the child; it closes over the block id and drag wiring.',
    'The over-capacity and maintenance flags come from `cagesOccupancySummary` and `facilityBoardModel.totals`; pass the primitives so the child stays presentational.',
    'Re-run the render comparison after a move: board, list, form open/closed and the empty-species hub must hash identically against a merge-base worktree, and the cage-and-show suite must pass untouched.',
    'What remains of this block is the new-cage form and the board/list body; each is its own slice with an entry.',
  ],
};
