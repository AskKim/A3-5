/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-511, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS: Lazily resolved prose for one entry.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_511: ImprovementProse = {
  summary:
    'The show editor panel is 654 lines of dialog inside `SpeciesDashboardScreen` and reads roughly forty field and result-state variables, so this pass carved the one piece that needs none of them: the heading row — the Award-marked title that switches between "Log {species} Show, Results & E-Legs" and "Edit Show & Results — {species}", the explanation line, and the close button with its disabled state while a submit is in flight. It is now `src/components/speciesDashboard/SpeciesShowEditorHeader.tsx`, moved verbatim, taking the screen from 2,942 to 2,924 lines. `editingShowId`, `showSubmitLock.isSubmitting` and `closeShowEditor` stay in the screen and arrive as props. Equivalence was rendered: identical HTML with the editor opened (163,019 B), with the show-name field edited (163,041 B) and after cancelling back to the list (118,242 B, SHA-256 `64cfd385…`) — the same on both trees, nothing normalised.',
  userIntent:
    'The editor heading is the first thing a breeder reads when logging a show, and it was buried 650 lines into the screen. Lifting it is a start on the dialog, but the panel\'s size is the real finding: it reads about forty state variables and needs its own stateful pass rather than a markup move.',
  restorePlaybook: [
    'Keep `editingShowId` and `showSubmitLock` in the screen: the header only reads them to pick the title and disable close.',
    'Keep `closeShowEditor` in the screen: it resets the editor fields and closes the dialog.',
    'The header is inside the dialog\'s `<form>`; it stays a plain `<div>` row with no submit control of its own.',
    'Re-run the render comparison after a move: editor opened, field edited and cancelled must hash identically against a merge-base worktree.',
    'The rest of the panel — the show fields, the results table, the E-Leg vault and the footer — still renders inline and is the species-dashboard row\'s remaining work.',
  ],
};
