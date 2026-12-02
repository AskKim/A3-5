/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-382, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_382: ImprovementProse = {
  summary:
    '`verify:gates` keeps every gate it had, in the same order, and adds one trailing `node -e` print: `[verify:gates] PASS — every gate in this half is green.` and `[verify:gates] Coverage floor NOT run by this command: this half alone is not a full verification; the verify script runs it next, or run verify:coverage on its own.` The wording says "not run yet" rather than "not run", so it stays true when the same half runs inside `npm run verify` and the coverage floor follows. `verify:coverage` gained the mirror print behind its `vitest run --coverage`: `[verify:coverage] PASS — the suite and the coverage floor are green.` then `[verify:coverage] Gate half NOT run by this command: this half alone is not a full verification; the verify script runs it first, or run verify:gates on its own.` The `&&` keeps it off a failed run, so it never claims a pass over a red suite. Both lines say "by this command" rather than "yet": inside `npm run verify` both halves do run, so the first wording printed "Gate half NOT run yet" after the gates had passed — a false line in the one log that most needs to be trustworthy. CI runs the coverage half as a step of its own, inside a job whose gate steps run beside it, so `ci.yml` sets `VERIFY_GATES_SEPARATE=1` and that step says the gate row is its own steps in the same job: the step still names what it skipped, without implying the job skipped it. `scripts/README.md` gained the matching sentence, so the documented contract and the terminal output agree. No gate was added, reordered or removed, no suite runs twice, and each statement is emitted by the half that cannot know the other outcome. `AGENTS.md` §5.3 now carries the runner case this chat kept hitting: when the coverage half cannot finish inside a five-minute cloud shell at all, the agent runs the gates, the build, the chunk graph and hidden-omission gates plus the test file that covers the change, and reports coverage as *not run* — a timeout is not a pass, and a green gates half is never the full verification. Two companions landed beside it in §6, both learned the same way: an older tree is measured in a `git worktree` rather than with `git stash -u`, which can sweep untracked work out of the tree and which the harness refuses for that reason, and a chunk budget a merge raised is re-recorded with the merge SHA and the measured delta named in the commit, so an inherited raise is recorded instead of blamed on the local fix.',
  userIntent:
    'Splitting `verify` into `verify:gates` and `verify:coverage` let each half finish inside a five-minute shell, but it also made a green half look like a full verification: the gates half ended on its last gate and said nothing about the coverage floor, and the coverage half ended on its totals and said nothing about the gates. The owner asked for the split to be honest rather than merged back, naming both halves so neither one could be quoted as the pass on its own.',
  restorePlaybook: [
    'Keep each notice inside its own half (both scripts, never `verify`): only a half that cannot know the other outcome should say it is outstanding, otherwise the wording has to guess which context it is in.',
    'Write the notice without the `npm run <script>` form. `verify:sweep-parity` expands a chain body by matching exactly that pattern, so a notice phrased that way would be counted as a gate and fail the parity check with a phantom duplicate.',
    'Do not "fix" the split by merging the halves again: each one has to fit a five-minute shell, and the notice is what keeps the short half honest.',
    'Phrase each notice as what its own command did not do ("not run by this command"), never as what has not happened yet: under `npm run verify` both halves run, so a "not yet" line about the gates prints after the gates have already passed.',
  ],
};
