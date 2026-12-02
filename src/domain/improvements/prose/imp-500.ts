/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-500, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS: Lazily resolved prose for one entry.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_500: ImprovementProse = {
  summary:
    'The shows block is ~300 lines and its editor state and reorder wiring run through the list, so this pass took its self-contained header row: the drag handle, the "Shows & Events" title with its block number, the subtitle naming the species, the reorder controls and the Add Show button. It is now `src/components/speciesDashboard/SpeciesShowsHeader.tsx`, moved verbatim, taking `SpeciesDashboardScreen` to 3,471 lines. `showEditorOpen`, `openNewShowEditor` and `renderReorderControls()` stay in the screen and arrive as props, so the editor\'s open state and the drag wiring are unchanged. Equivalence was rendered: identical HTML with the shows list in place (118,242 B, SHA-256 `64cfd385…`) and after clicking Add Show (163,019 B, `a19af436…`), including the button\'s `aria-expanded` going from `false` to `true` on both trees.',
  userIntent:
    'The shows heading carried the Add Show control and the block\'s drag affordance above a long list of show rows. Lifting it keeps a change to that row from meaning a scroll past every show, and leaves the editor and the row list as their own units for later passes.',
  restorePlaybook: [
    'Keep `showEditorOpen` in the screen: the editor panel below the header and the Add Show button\'s aria-expanded both read it.',
    'Keep `renderReorderControls()` in the screen and pass its result: it closes over the block id and the drag handlers.',
    'Keep the header above the empty-state check so "No shows scheduled" still renders under the same heading.',
    'Re-run the render comparison after a move: the hub with a show listed and with the editor opened must hash identically against a merge-base worktree.',
    'What remains of the shows block is the show row list and its editor; then the feed block.',
  ],
};
