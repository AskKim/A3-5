/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-388, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_388: ImprovementProse = {
  summary:
    '`.githooks/pre-commit` runs `sh scripts/post-git-merge.sh --stage`, which re-renders `IMPROVEMENTS.md`, `PROMPT_CHANGES.md` and `MODULES.md` from the registry and sources and then stages those three with the commit being created. `post-git-merge.sh` gained the `--stage` mode (and its header now names the third caller); `install-git-hooks.mjs` documents it. The post-merge and post-rewrite hooks are unchanged, so a plain merge still rebuilds after the fact — the new hook covers the commit that carries a hand-resolved merge, which fires no `post-merge` at all. The renderer also stopped warning its way out of the job: with `node_modules` absent it used to print one line and exit 0, and every step ran inside `|| true`, so a merge could report success with the pre-merge ledger still in the tree — the dirty `IMPROVEMENTS.md` a resumed chat found. It now checks each step, prints a `STALE RENDERS` block naming the files and the recovery commands, and exits 1, which in `--stage` mode makes `pre-commit` refuse the commit that would have carried the stale render.',
  userIntent:
    'Two merges in one session were resolved by hand and committed with `git commit`, which fires `post-merge` for neither, so the committed IMPROVEMENTS.md and MODULES.md were the pre-merge renders. `verify` caught it only after the push, reddening main twice and costing two fix-forward commits. The renders should not be able to leave the working tree stale in the first place.',
  restorePlaybook: [
    'Keep the rebuild in `pre-commit` on every commit: it is idempotent, it costs a few seconds, and it is the only hook a hand-resolved merge fires.',
    'If a commit ever lands with a stale render anyway, run `npm run regen:ledgers` and `npx tsx scripts/list-modules.ts --write` and commit the result — never hand-edit either file.',
    'A clone that never ran `npm run prepare` has no hooks at all; CI still runs `verify`, so the guard degrades from immediate to after-the-push rather than disappearing.',
    'The hook needs `node_modules`: a merge or commit made before `npm ci` now ends with the `STALE RENDERS` block instead of a quiet stale ledger. Install, run the render it names, then commit.',
  ],
};
