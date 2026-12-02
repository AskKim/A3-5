/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-525.
 * PART 2 — FOR AI / DEVELOPERS: Lazily resolved prose for one entry.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_525: ImprovementProse = {
  summary:
    'The last two pieces of the animal editor left the modal. The genetics body — the species genotype field, the locus builder and its preset staging, the rufus intensity reading, and the hidden-trait carrier disclosures with their clearance proofs — is now `src/components/animalEditor/AnimalEditorGeneticsSection.tsx`, moved verbatim with every value, setter and handler passed in under the name it already had. The form state is one reducer: `src/components/animalEditor/useAnimalEditorForm.ts` owns the 41 fields the form edits, with an action type per field, the same initial values the `useState` initialisers produced (including the archived-parent, weight, price and carrier defaults) and setters that still accept a plain value or an updater, memoised so memoised children do not churn. The modal keeps its remaining 13 `useState` declarations — prompts, staged photos, the conflict banner and the submit lock — because they are not form fields. The modal went from 2,447 to 2,005 lines. Equivalence was rendered against a worktree at `303a003b` with the same snapshots as the prior slice: edit-open (27,227 B `1d4aceb4…`), Sold (28,526 B `d6fb0ac4…`), create-open (24,081 B `c11c9123…`), create-named (24,088 B `e338dd17…`) and archive-prompt-after-Sold (2,980 B `e032867b…`) hash byte-identically, nothing normalised. `animalEditorForm.test.tsx` covers the hook: edited-animal seeding, create defaults, field isolation, updater setters and setter stability.',
  userIntent:
    'The modal is now a composer of five animal-editor modules plus a reducer for what it edits; the row is finished and the handoff no longer carries AnimalEditorModal work.',
  restorePlaybook: [
    'Keep the hook call where the old `useState` block was: its initial values read the same props, and its setters are referenced by `applyLatestRemoteAnimalToForm` and the save path.',
    'Keep prompts, staged photos and the submit lock as local `useState`: moving them into the form reducer would change when they reset, which is a behaviour change, not a move.',
    'Re-run the five-snapshot comparison against a worktree at the pre-change commit and require identical hashes before landing.',
    'The remaining handoff rows are HerdScreen, the large-file cluster and the LOW cleanup; AnimalEditorModal is closed.',
  ],
};
