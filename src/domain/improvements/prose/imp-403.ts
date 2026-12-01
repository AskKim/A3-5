/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-403, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_403: ImprovementProse = {
  summary:
    '`npm run pre-merge:check` adds a read-only gate report on the commit you are about to merge: it fetches `origin/main`, creates a detached worktree at that SHA in the OS temp directory, symlinks the working tree\'s `node_modules` into it, and runs every command in the `verify:gates` chain there — in chain order, read out of `package.json` so the list cannot drift. Each gate prints PASS or FAIL; a red gate quotes its first failing line, and the run closes with exit 0 (main green), 1 (main already red, naming which gates) or 2 (could not evaluate: fetch failed, no `node_modules`, worktree refused). The worktree is removed on the way out, `--keep` leaves it for inspection, `--ref <commit>` checks something other than the default, and `--no-fetch` reuses the previous fetch. A gate that cannot find a module the fetched `package.json` declares is reported as `STALE`, not `FAIL`: the fetched commit is fine and this clone\'s install is behind, so the run closes with exit 2 (`npm ci`) instead of blaming main. `npm run handoff:sync` runs it by itself, with `--no-fetch`, whenever `origin/main` is ahead — the only moment a merge is pending — so nobody has to remember it, and its exit 2 fails the sync instead of printing a green line. About twenty seconds, because the coverage floor deliberately stays out of it.',
  userIntent:
    '`main` in this project moves every few minutes, and parallel chats kept landing commits that were red on arrival: a claim token naming a different claim\'s token, an entry saved under the previous id, a new prompt with stale count pins, a module no README or inventory listed. Every one of those was only discovered after the merge — at which point `npm run verify` blames the merged tree, the repair mixes into a commit whose message is about something else, and the next chat inherits a red `main` to re-diagnose. The two states are genuinely different and were being read as one: "main is broken" and "my merge broke it". Running the gates against the fetched commit separates them, and it costs one tool call, which is the only reason it can be run at all in a five-minute shell. Being a command nobody remembers is how a pre-merge check ends up post-merge, so it also hangs off `handoff:sync`: the step that already fetches main and tells you a merge is pending now reports whether that merge is landing on red — and a gate run it could not evaluate fails the sync rather than reading as green.',
  restorePlaybook: [
    'Run it before every merge of `origin/main`, not after a rejected push: `npm run pre-merge:check`. Exit 1 means the merge will carry those gates in; they are still yours to repair before anything lands, so fix them before merging rather than after.',
    'Never let it run the gates in the working tree — the whole value is that the tree being checked is the one being merged. The `--detach` worktree plus the temp-directory path is what guarantees that; keep both.',
    'The gate list is parsed out of `scripts["verify:gates"]` in `package.json`, split on `&&`, so a new gate added to the chain is checked for free and flags such as `audit:docs -- --check` survive. A hardcoded list here would go stale silently.',
    'It symlinks `node_modules` rather than installing, so it measures gate state and not dependency state: a `Cannot find module` for a package the fetched `package.json` declares is marked `STALE` and ends the run with exit 2 naming `npm ci`. Do not widen that branch — an undeclared missing module, or one failure among others, stays a real red, and the exit code must stay 2 so a stale install is never read as green. After a lockfile change, a dependency-level failure means nothing until `npm ci` has run in the real tree — and because a symlink is not matched by a `.gitignore` `node_modules/` entry, the gates run with a per-process `core.excludesFile` naming it, or `verify:agent-config` calls the fetched tree dirty and reports a red it does not have.',
    'Keep the coverage floor out. `verify:coverage` takes minutes and this check is meant to sit inside a single shell call; the post-merge `npm run verify` is where the floor belongs.',
    'The automatic wiring spawns this with `--no-fetch` and only when `behind > 0`: reusing the sync fetch and skipping a merge-free tree is what keeps `handoff:sync` at about twenty seconds. In `handoff-sync.ts` anything other than exit 0 or 1 becomes the sync\'s own exit 2 — collapsing that into a warning or a PASS is the one change that would make the wiring worse than none.',
  ],
};
