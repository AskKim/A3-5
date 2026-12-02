/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-513, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS: Lazily resolved prose for one entry.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_513: ImprovementProse = {
  summary:
    'The show editor\'s per-animal results section — one row per entered animal with the placement select, award toggles, judge name and notes, legs and points, the withdrawal flag, the E-Leg vault (upload button, attachment previews, per-attachment remove buttons, the per-animal photo busy spinner) and the row removal — is now `src/components/speciesDashboard/SpeciesShowResultsEditor.tsx`, moved verbatim, taking `SpeciesDashboardScreen` from 2,883 to 2,596 lines. The results state, the herd lookup, the withdrawal map and every update/upload handler stayed in the screen and arrive as props (`showAnimalIds` and its setter, `showResultsByAnimalId`, `herdById`, `showDateWithdrawalByAnimalId`, `updateAnimalShowResult`, `toggleAnimalShowAward`, `handleUploadELegFiles`, `showPhotoBusyAnimalId`, `showName`, `baseId`, the E-Leg lightbox setter), so a placement change or an upload writes exactly where it wrote before. Equivalence was rendered: identical HTML with the editor opened (163,019 B, SHA-256 `a19af436…`), a show field edited (163,041 B, `16143df4…`) and cancelled (118,242 B, `64cfd385…`), nothing normalised. The results rows only render once an animal is entered, which the sample workspace does not do from a new show, so that markup is covered by the cage-and-show suite, which asserts the placement, judge-note and E-Leg controls and passes unchanged.',
  userIntent:
    'This is the table where placements, awards and E-Leg certificates are recorded. Lifting it out of the dialog leaves the show field grid and the save/cancel footer as the panel\'s only inline pieces, and the dialog stops being one 620-line block.',
  restorePlaybook: [
    'Keep the results state in the screen: `showResultsByAnimalId` is also read by the save path, which builds `results: Object.values(showResultsByAnimalId)`.',
    'Keep `updateAnimalShowResult` and `toggleAnimalShowAward` in the screen: they own the default result shape and the max-E-Leg trim.',
    'Keep `handleUploadELegFiles` and `showPhotoBusyAnimalId` in the screen: they write through the store and drive the upload spinner per animal.',
    'Re-run the render comparison after a move: editor opened, field edited and cancelled must hash identically against a merge-base worktree.',
    'What remains of the panel is the show field grid (name, location, sanctioning body, dates, notes, entered-animal picker) and the save/cancel footer.',
  ],
};
