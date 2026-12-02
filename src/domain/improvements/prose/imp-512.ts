/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-512, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS: Lazily resolved prose for one entry.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_512: ImprovementProse = {
  summary:
    'The show editor\'s medication-withdrawal warning — the amber alert that names the show date, lists each conflicting animal with its medication summary and clearance date, and offers Adjust Selection or Save Show Anyway — is now `src/components/speciesDashboard/SpeciesShowWithdrawalWarning.tsx`, moved verbatim, taking `SpeciesDashboardScreen` from 2,924 to 2,883 lines. The pending-warning state and the submit lock stay in the screen and arrive as props; the module keeps the `hasConflict` early return, so it renders nothing when there is no conflict. Equivalence was rendered: identical HTML with the editor opened (163,019 B, SHA-256 `a19af436…`), a show field edited (163,041 B, `16143df4…`) and cancelled (118,242 B, `64cfd385…`), and nothing was normalised. The conflict branch is not reachable from the sample workspace, so it is covered by the cage-and-show suite, which drives the "Medication Withdrawal Overlaps" alert and passes unchanged.',
  userIntent:
    'This is the warning a breeder must read before saving a show entry whose withdrawal period has not cleared. It was buried in a 620-line dialog that mixes show fields, per-animal results and E-Leg uploads; lifting it leaves the results table and the field grid as the panel\'s remaining units.',
  restorePlaybook: [
    'Keep `pendingShowWithdrawalWarning` in the screen: the save flow sets it and the warning\'s buttons clear it or force the save.',
    'Keep `executeSaveShow` in the screen and pass it as `onSaveAnyway`; the warning must not own the write.',
    'Keep the `h3`/`p` copy exact — the cage-and-show suite asserts the headline text.',
    'Re-run the render comparison after a move: editor opened, field edited and cancelled must hash identically against a merge-base worktree.',
    'What remains of the panel is the show field grid, the per-animal results table with its E-Leg vault, and the footer.',
  ],
};
