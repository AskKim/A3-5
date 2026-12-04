/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The full sweep now runs the PreFlight launcher instead of only linting it and
 * previewing its environment. It reads the remaining steps, follows each prompt, records every step
 * with the runner that performed it and the severity it left open, and prints the launcher's own
 * wart table at the end. The sweep is still forbidden to change source — but the launcher's run
 * record, its step reports and its single-use line rewrites are the run's output, not a source edit.
 * PART 2 — FOR AI / DEVELOPERS: IMP-587, allocated from `claims/IMP-587.json` (claimToken below).
 *
 * The sweep was defined on 2026-11-27 with the launcher reduced to `preflight:lint` plus
 * `preflight-run-context.mjs --dry-run`, and the same commit wrote "Report only: never auto-fix" as
 * a blanket prohibition — so the 25 sweep-track prompt steps were never executed by a sweep, and the
 * ledger (`docs/handoff-state.json`) was only ever written by hand-driven runs. `--dry-run` is a
 * probe, not a skip: it previews the environment, while `--plan` previews the work.
 *
 * What changed: `preflight-log.mjs` gains a read-only `--plan --platform <runner>` mode that prints
 * the remaining sweep-track steps in phase order with the prompt and report each one owns (using
 * `trackOf`, the retired single-use set and the branch+version ledger key), writing nothing and
 * taking no lock; AGENTS.md's sweep contract names the launcher's record as allowed output and adds
 * the four-step drive (plan → follow each prompt → log it with `--platform` and `--severity` →
 * `preflight:report -- --write`); the portable mirror carries the same rule without the paths.
 *
 * Deliberately not done: no source change, no step ticked on the owner's behalf, and no reset of a
 * ledger stamped for another branch — a state file keyed to a branch is reported, never overwritten.
 */
import type { ImprovementEntry } from '../types';

export const IMP_587: ImprovementEntry = {
  id: 'IMP-587',
  claimToken: 'a2f762f8-a609-4b87-b273-edd72127452d',
  title: 'The Full Sweep Drives The Launcher Instead Of Previewing It',
  category: 'ci-tooling',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-12-03',
  status: 'active',
  files: [
    'AGENTS.md',
    'docs/FULL_SWEEP_SKILL.md',
    'prompts/preflight/uni/scripts/preflight-log.mjs',
    'prompts/preflight/uni/scripts/sweep-status.mjs',
    'prompts/preflight/uni/pf-launcher-uni-plain-words-readme.md',
    'src/domain/__tests__/preflightPlan.test.ts',
    'src/domain/improvements/entries/imp-587.ts',
    'src/domain/improvements/prose/imp-587.ts',
    'src/domain/improvements/entries/index.ts',
    'src/domain/improvements/rationales.ts',
    'src/domain/improvements/claims/IMP-587.json',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'prompts/preflight/uni/scripts/preflight-log.mjs',
      requiredSubstrings: [
        "args.includes('--plan')",
        'read_only: true',
        'planSteps(state, steps, planPlatform, retired)',
        'PLATFORM_NOT_ALLOWED',
        'STATE_BRANCH_MISMATCH',
        'PROGRESS LAUNCHER COMPLETE',
      ],
    },
    {
      filePath: 'prompts/preflight/uni/scripts/sweep-status.mjs',
      requiredSubstrings: ['export function completedStepIds', 'export function planSteps'],
    },
    {
      filePath: 'src/domain/__tests__/preflightPlan.test.ts',
      requiredSubstrings: [
        "expect(ids).toEqual(['a2', 'b1', 'b2'])",
        "expect(json.total).toBe(4)",
        "expect(snapshot(dir)).toEqual(before)",
        "PLATFORM_NOT_ALLOWED [b1]",
      ],
    },
    {
      filePath: 'docs/agent/FULL_SWEEP_RUNBOOK.md',
      requiredSubstrings: [
        'Step 6 drives the launcher',
        'preflight-log.mjs --plan --platform',
        "The launcher's own run record is the",
      ],
    },
  ],
};
