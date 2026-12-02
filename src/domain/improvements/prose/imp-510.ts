/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-510, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS: Lazily resolved prose for one entry.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_510: ImprovementProse = {
  summary:
    'The "Shows & Events" list — the empty state and every show row with its earned-legs and E-Leg Vault badges, sanctioning body, date, location, entry deadline, notes, its Entry Form / Remark Cards / edit / delete buttons and its E-Leg thumbnails — is now `src/components/speciesDashboard/SpeciesShowsList.tsx`, moved verbatim, taking `SpeciesDashboardScreen` from 3,129 to 2,942 lines. It reads no editor state: `shows`, `openShowDocumentPreview`, `openEditShowEditor`, `store.deleteShow`, `herdById`, `onOpenAnimal` and the E-Leg lightbox setter stayed in the screen and arrive as props, so the editor panel below is untouched. Equivalence was rendered: identical HTML with a show listed (118,242 B, SHA-256 `64cfd385…`), with the entry-form document preview opened (135,939 B, `8b25c7e2…`) and with the show editor opened (180,698 B, `bd7b0f51…`).',
  userIntent:
    'The show rows carried four different actions and an E-Leg gallery inline in the hub. Lifting them leaves the editor and the hub\'s render loop as the only show-related code in the screen.',
  restorePlaybook: [
    'Keep the document-preview, edit and delete handlers in the screen: they open the preview state, seed the editor fields and write through the store.',
    'Keep `herdById` and `onOpenAnimal` in the screen and pass them: the rows resolve each entered animal by id and open it.',
    'Keep the E-Leg lightbox state in the screen and pass `setELegLightbox`: the modal is rendered by the screen.',
    'Re-run the render comparison after a move: the list, the document preview and the editor must hash identically against a merge-base worktree.',
    'The show editor panel itself still renders inline in the screen; it is the row\'s remaining unit.',
  ],
};
