/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-523.
 * PART 2 — FOR AI / DEVELOPERS: Lazily resolved prose for one entry.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_523: ImprovementProse = {
  summary:
    'Three blocks left `AnimalEditorModal` as presentational modules: the photo strip (file input, compression-savings line, error banner and staged thumbnails with remove) is `src/components/animalEditor/AnimalEditorPhotoSection.tsx`; the OPFS `/archives` offload prompt shown after a Sold/Deceased save is `AnimalEditorArchivePrompt.tsx`; and the species identity fields — breed with the species breed datalist, variety and cage/pen with the live occupancy reading — are `AnimalEditorSpeciesFields.tsx`. The modal keeps every piece of state, the image-optimizer call, the file input ref, the occupancy evaluation and the capacity warning, and hands them in as props; each module\'s markup is the moved block, byte for byte. Equivalence was rendered against a worktree at the pre-split tip `43183786` with the same sample snapshot: the editor opened for edit (27,227 B, `1d4aceb4…`), switched to Sold (28,526 B, `d6fb0ac4…`), opened for a new animal (24,081 B, `c11c9123…`), named (24,088 B, `e338dd17…`) and the archive prompt after saving Sold (2,980 B, `e032867b…`) all hash identically to the base, with nothing normalised. The 54 `useState` form fields and the genetics/carrier blocks stay in the modal and are recorded as separate handoff rows.',
  userIntent:
    'The animal editor is being taken apart the same way the show editor was: each self-contained block becomes a file the modal composes, without changing a single rendered attribute.',
  restorePlaybook: [
    'Move markup only, and pass the modal\'s own state and setters as props with their existing names: the guide here is that the diff of the module body against the old inline block is limited to the identifiers that became props.',
    'Keep the archive prompt behind `pendingOffloadPrompt`: it replaces the form, so its render state needs `opfsSupported`, an `onOffloadRetiredAnimal` and an `onSave` that returns an animal id to reach.',
    'Re-run the render comparison against a worktree at the pre-split commit: edit-open, Sold, create-open, create-named and archive-prompt must hash identically.',
    'The remaining slices are the genetics/carrier block and the form-state reducer; the handoff records both.',
  ],
};
