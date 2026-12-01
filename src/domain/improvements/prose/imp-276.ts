/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-276, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_276: ImprovementProse = {
  summary: 'Logged the backlog\'s protection flag and prose note as a drift invariant on `docs/plans/suggestions-backlog.md`, so `verify:improvements` — and therefore `npm run verify` and CI — now fails with a restore playbook if either disappears.',
  userIntent: 'The backlog was marked never-delete with a line-1 flag and a prose note, but nothing failed if a sync or cleanup pass dropped them; `verify:plans` only ever saw an empty backlog. The protection was a comment, not a check.',
  restorePlaybook: [
    'Put `<!-- DO_NOT_REMOVE_WITHOUT_CONFIRMATION: true -->` back on line 1 of `docs/plans/suggestions-backlog.md`.',
    'Restore the **Protection Flag** note: this file is permanent project documentation, never a finished `handoff-*` / `plan-*` file to delete, and an empty list is its correct resting state.',
    'Removing completed items from the list below is still the only edit that empties it; never delete, move, rename or clear the file itself.',
  ],
};
