/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-386, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_386: ImprovementProse = {
  summary:
    'Adds `speciesDashboardCageAndShow.render.test.tsx` (5 cases) against the real hub screen. On the cage side, the suite flips the housing toggle to the list view (the quick-assign select does not exist on the board) and proves a full pen asks first: choosing an animal for a 1-capacity pen with one occupant raises the confirm panel, Cancel clears it and assigns nothing, and the same choice then reaches `onAssignAnimalToCage` only through Assign Anyway; a pen with room assigns straight through and the row remove control unassigns with an empty label. On the show side, a new show saves the trimmed name with the one ticked animal and no result rows, `submitShow` raises the medication-withdrawal alert for an animal whose care log clears after the show date (Adjust Selection clears it without saving, Save Show Anyway saves), and an existing show opens pre-filled in the edit dialog where an added BOS award reaches `onSaveShow` beside the stored BOB and the stored class placement.',
  userIntent:
    'Two of the screen\'s silent risks are decisions rather than layout: filling a pen past its capacity and entering a show while an animal is still inside a medication withdrawal window. Both are guarded by a confirm panel in the screen, and nothing tested that the panel appears, that cancel really cancels, or that the confirmed path carries the right arguments. The show editor also had no test that a stored show reopens with its results intact.',
  restorePlaybook: [
    'Switch the housing view to List before querying the assign select: the board view has no select, and a suite written against the board silently covers nothing.',
    'Build the herd fixture with `status: \'Active\'` and an explicit `cageLocation`: `isCageOccupyingAnimal` drops any other status, so a copied sample animal can leave the candidate list empty and the select unrendered.',
    'For the withdrawal conflict, give the care log a `withdrawalDays` that clears after the default show date instead of hand-writing an alert; the conflict is derived from the care log map the screen builds.',
  ],
};
