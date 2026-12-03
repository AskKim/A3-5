/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-585, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for the merge-integrity pass: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders these words without them riding in
 * the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_585: ImprovementProse = {
  summary:
    'Landing merges on `main` kept recording `origin/main` as a parent while keeping the branch tree byte for byte, so every path main had added since the fork vanished and the next chat\'s merge applied the removal without a conflict; `git log -- <path>` then showed nothing because no commit deleted the file, a merge simply stopped carrying it. `npm run verify:merge-integrity` now checks the tree against the paths a landing has already dropped and audits every merge after a recorded cutoff for a deletion its other side never made, a whole-parent copy, or a per-file revert to the merge-base blob — naming the merge, the paths and which of the three happened. The dev HMR stub (now a tested module serving `VITE_HMR_CLIENT_STUB_SOURCE`), the deep-link notice (wired into startup hydration) and the rootless-browser page are restored, and `docs/agent/MERGE_INTEGRITY.md` writes the whole failure down.',
  userIntent:
    'Make a landing that silently discards files main already had a failing gate with the paths named, instead of a loss that only shows up days later as files that seem never to have existed.',
  restorePlaybook: [
    'When the gate names a merge and paths, restore them from the parent it names — `^1` or `^2`, whichever still has them — then merge `origin/main` again and land: the deletion is a merge accident, not a decision.',
    'A per-file revert has no deletion to undo: `git checkout <parent the gate named> -- <paths>` on the merge that still holds the stale copy, commit, then run the gate again — it reads the committed ref, so an uncommitted restore still reports. When the other side\'s copy no longer builds (the `8e0f3df0` module-reference files still import `MODULE_CHECK_LABELS`, which the module no longer exports), record those paths with that reason instead.',
    'Add `allowedDrops` only for a removal or resolution that was intended, or for a loss another chat still owns — name what has to be re-landed. An entry names the exact paths it excuses; another path the same merge drops, reverts or still holds stale keeps failing, and an entry that no longer matches a loss fails too.',
    '`mustExist` holds the paths this class of bug has already eaten; add a path only after restoring it, so the tree leg turns the next landing red immediately, even in CI\'s shallow checkout.',
    'Run the gate after the merge commit exists, not just before it: a merge that keeps a stale tree is itself the drop, and only a committed merge can be audited.',
  ],
};
