/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-514.
 * PART 2 — FOR AI / DEVELOPERS: Lazily resolved prose for one entry.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_514: ImprovementProse = {
  summary:
    'The rest of the show editor panel body left `SpeciesDashboardScreen` in two modules: the show field grid — name, location, sanctioning body, date, entry deadline, notes, the archive toggle, the entered-animal checkbox picker and the photo error — is `src/components/speciesDashboard/SpeciesShowFieldsGrid.tsx`, and the footer — the entry hint plus Cancel and Save/Saving — is `SpeciesShowFooter.tsx`. The screen went from 2,596 to 2,385 lines and now hosts only the `p-5 overflow-y-auto` scroll container, the `<form>` and the five panel modules, so the panel body is no longer inline. Every field, setter and handler stays in the screen and arrives as props, including `showAnimalIds`/`setShowAnimalIds`, `showDateWithdrawalByAnimalId`, `animals`, `activeData.activeAnimals`, `activeData.speciesProfile`, `showSubmitLock`, `showPhotoBusyAnimalId`, `editingShowId`, `today`, `showResultsByAnimalId`, `openShowDocumentPreview`, `closeShowEditor` and `setPendingShowWithdrawalWarning`. The cut that broke last pass shared the scroll container with the results body; this pass keeps that container in the screen and moves only its children, so the JSX stays balanced. Equivalence was rendered against a worktree at the pre-split tip: identical HTML for the list (118,242 B, `64cfd385…`), the editor opened (163,019 B, `a19af436…`), a show field edited (163,041 B, `16143df4…`), an animal entered from the picker plus a date (170,563 B, `0fb9c26d…`), the form submitted (118,269 B, `3260e1ae…`) and the editor cancelled (163,382 B, `61115da8…`) — nothing normalised. The submit rendered the same post-submit notice as the base; the save persisting a new show into the list is covered by the cage-and-show suite passing unchanged, because the sample harness store never commits the write.',
  userIntent:
    'The show dialog is now a composer: header, field grid, results table, withdrawal warning and footer each live in their own file, and nothing in it renders inline in the dashboard screen any more.',
  restorePlaybook: [
    'Keep the scroll container in the screen: it also wraps the results editor and the withdrawal warning, so moving it alone unbalances the JSX — the mistake the previous pass made.',
    'Keep every field, setter and handler in the screen: they are shared with the save path, the withdrawal map and the entered-animal picker.',
    'Re-run the render comparison after a move: list, editor opened, field edited, animal entered, submitted and cancelled must hash identically against a worktree at the pre-split commit.',
    'What remains in the screen is the dialog shell, the form, the scroll container and the five module calls; the species-dashboard row is closed.',
  ],
};
