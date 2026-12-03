/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-600, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS: Lazily resolved prose for one entry.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_600: ImprovementProse = {
  summary:
    "Measured on 2026-12-03 while catching this chat up to `main`. `scripts/post-git-merge.sh` rebuilt the ledgers, the module list and the inventory counts after a merge, but not `KNOWLEDGE_BASE.md` or `docs/HUMAN_ACK.md` — the two derived documents whose own gates (`verify:knowledge-base`, `verify:human-ack`) compare them against the tree. A chat that merged and pushed therefore landed the pre-merge copy, `main`'s tip went red for the next chat, and the next cycle paid a repair run that looked like the merge had broken it; this chat repaired that tip twice in one morning before landing the cause. The check that should have caught it, `scripts/pre-merge-check.ts --merged`, rebuilt every render inside its throwaway worktree before running the gate chain, so `verify:knowledge-base` passed on a tree no commit carried and the staleness was invisible. Both renders are now part of the merge path and are staged with the commit that carries the merge (`--stage`, run from `pre-commit`), and the check refuses the commits being landed when their own renders are stale, naming the five commands that fix them. The verdict is taken at `HEAD`, never on the fetched tip: `origin/main` moves every few minutes here, a render the fetched tip needs is refreshed by the merge commit the pusher writes, and judging the merged tree made every push a red herring — measured, not assumed, after the first version blocked this chat's own claim push on a sibling's newer commit. A sibling landed the same render list earlier the same day and it was itself lost in a landing merge (taking `origin/main`'s `scripts/post-git-merge.sh` showed the old four-render list again), which is the second reason both halves are pinned here rather than left to habit. Regression: `src/domain/__tests__/postGitMergeHook.test.ts` (5 tests) drives the real shell script against a throwaway repository with `npx`/`node`/`npm` stubbed; against the hook as it stood the new case failed with `the merge renderer never asked for a knowledge-base render: expected '' to contain 'knowledge:write'`, and it is green after, with the adjacent arms pinned — a missing `node_modules`, a dying render step, `--stage` staging the fresh renders (including `docs/HUMAN_ACK.md`), and a refused `--stage` when nothing can render.",
  userIntent:
    'A chat merges `main`, sees every check pass, pushes, and the next chat opens to a red tip it did not cause — the failure looks like the merge broke it, so every chat after it pays a repair run and the ledger records the repair under the wrong commit.',
  restorePlaybook: [
    'Reproduce the masking: put an unrendered `KNOWLEDGE_BASE.md` in a commit, then run `npm run pre-merge:check -- --merged --no-fetch` against the old script — it printed `PASS verify:knowledge-base` because the render pass had rebuilt the file in the throwaway worktree. With the change it prints `FAIL — the commits being landed carry stale renders: KNOWLEDGE_BASE.md.` and exits 1.',
    'The verdict is computed from `git status --porcelain` in the throwaway worktree at `HEAD`, filtered to the render set (`IMPROVEMENTS.md`, `PROMPT_CHANGES.md`, `MODULES.md`, `EXTRACTION_INVENTORY.md`, `KNOWLEDGE_BASE.md`, `docs/HUMAN_ACK.md`, the entries/prose `index.ts` + `README.md`); the real checkout is never written to.',
    'Keep the two lists in step: a render added to `scripts/post-git-merge.sh` belongs in `RENDERED_PATHS` here too, or the check will pass a commit whose new render is stale — the same shape of hole this entry closes.',
    'Do not widen the verdict back to the merged tree. `origin/main` advances several commits a minute here, so a merged-tree verdict fails every push for a reason the pusher cannot fix with their own commit; the merge hook is what refreshes the fetched tip\'s renders, and it now covers both documents.',
  ],
};
