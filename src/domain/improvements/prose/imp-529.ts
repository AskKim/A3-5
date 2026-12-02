/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-529.
 * PART 2 — FOR AI / DEVELOPERS: Lazily resolved prose for one entry.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_529: ImprovementProse = {
  summary:
    'The herd screen kept seven separate `useState` calls for list state — the search query, the filter tab, the sort order, the carrier filter mode and trait query, the ticked animal ids and the batch-delete confirmation. They are now one action-typed reducer in `src/components/herd/useHerdFilterState.ts`, with the same names, the same initial values (the tab still defaults to `Active` in a sample-only workspace and `all` otherwise) and memoised setters that accept a plain value or an updater, matching `useAnimalEditorForm`. `HerdFilterTab` and `HerdSortOption` moved into the hook module and are imported back into the screen, which went from 3,135 to 3,130 lines and from 46 to 39 `useState`. Equivalence was rendered from a worktree at `71a8b65d` with the herd registry\'s own fixture: the list (16,297 B `5256d872…`), a filter tab applied (10,814 B `e5c127c0…`), a search applied (9,419 B `6b3a9876…`), a sort applied (9,419 B `6b3a9876…`, identical because the search had narrowed the list to one row) and a bulk selection with the batch bar open (20,937 B `f6eaa914…`) all hash byte-identically, nothing normalised. `herdFilterState.test.tsx` covers the defaults, per-concern isolation, updater setters for the selection and flag, and setter stability. The `renderPenCard` extraction is still open and is recorded as such.',
  userIntent:
    'One hook owns what the herd list shows; the remaining HerdScreen row work is the pen-card extraction.',
  restorePlaybook: [
    'Keep the hook call after the sample-only memo: the tab default reads that memo, and moving it earlier would open a sample workspace on `all`.',
    'Keep `HerdFilterTab`/`HerdSortOption` exported from the hook module: the screen and the hook must share one definition or the filter comparisons drift.',
    'Re-run the five-snapshot comparison against a worktree at the pre-change commit before landing.',
    'Next slice: `renderPenCard` at `FacilityPenBoard.tsx:340` — extract it as a component with a prop interface over the board bindings; that work is recorded in the handoff row.',
  ],
};
