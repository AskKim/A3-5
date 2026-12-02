/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-538.
 * PART 2 — FOR AI / DEVELOPERS: Lazily resolved prose, see `loadImprovementsProse()`.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_538: ImprovementProse = {
  summary:
    'A gate failure that appears only after a merge — a duplicate rationale key from a renumber, a documentation row the landed tree never checked, a conflicted chunk budget, a doubled audit line — costs a repair run and looks like the merging chat caused it. Each was a fact stored where a person had to remember it, so each is now a tool: `--fix-ids` moves an entry\'s prose module and `INVARIANT_RATIONALES` keys with the renumber, `pre-merge:check --merged` runs the whole gate chain on a throwaway worktree containing `HEAD` merged with the fetched `origin/main`, `.githooks/pre-push` runs that check before the push leaves the machine, `scripts/chunk-budget.json` merges by taking the larger measurement per key, and the append-only audit log merges by union.',
  userIntent:
    'The reported cost was not one red gate; it was the repeated pattern of landing green, merging, and inheriting someone else\'s red with no way to tell whose it was. Every fix here answers the question at the moment it is askable — before the push, or in the generator that performed the rename — instead of adding a paragraph of rules that is paid on every request and remembered by nobody.',
  restorePlaybook: [
    'Keep the local-only nature: the pre-push hook is installed by `npm run prepare` and an unreachable remote or a missing `node_modules` skips it with a printed reason, never a silent pass.',
    '`--merged` must stay opt-in and must keep the plain `origin/main` check working; the pre-push hook and `handoff:sync` both depend on the existing exit codes, and 2 still means unevaluated.',
    'The budget driver may only raise a value (max per numeric key) and union lists; a resolution that lowers a ceiling is the one thing it must never do.',
    'Both new merge attributes are inert until `scripts/install-git-hooks.mjs` defines `merge.budget.driver`; without `npm run prepare`, git falls back to a normal conflict and nothing is lost.',
  ],
};
