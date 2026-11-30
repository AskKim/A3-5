/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The preflight tool now signs its own Phase A and Phase B exits, so a
 * Freebuff run can walk both blocks in one pass instead of restarting at a retired first step.
 * PART 2 — FOR AI / DEVELOPERS: IMP-323, allocated from `claims/IMP-323.json` (claimToken below).
 */
import type { ImprovementEntry } from '../types';

export const IMP_323: ImprovementEntry = {
  id: 'IMP-323',
  claimToken: '2822e2e6-8bc9-45b9-9c41-60fb7adb9d2d',
  title: 'The Tool Signs Its Own Phase Exit',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-30',
  summary:
    '`preflight-log.mjs` now derives the phase exits from the manifest and its own history instead of leaving them to a runner: when the last runnable Phase A step is logged it writes `ai_studio_status`, the UTC timestamp, the commit sha, `improvement_log_anchor`, `phase_a_scope_hash` and a Phase B `resume_cursor`, prints `PHASE_A_EXIT`, and does the same for Phase B (`PHASE_B_EXIT`) once that block finishes. Branch and version are read from the run (`--branch`/`--version`, else git and `package.json`), and a change re-arms both phases while keeping `history[]`, so a run on a feature branch no longer files completions under whatever branch last wrote the file. Retired single-use steps are parsed from the launcher (`AGENT_SKIP_LINE`) and count as satisfied, so a fresh branch does not need a step whose prompt line is gone, and `resume_step_id` stops pointing at one. The tree-fact helpers (`phaseAScopeHash`, `anchorSummary`, `retiredStepIds`) moved to `state-facts.mjs` so the writer and the reader cannot disagree about what the fields mean.',
  userIntent:
    'The owner pointed out that freebuff is named in both the Phase A and Phase B brackets and is meant to pass through both in one run, yet every run restarted at the top of Phase A. The exits were prose telling a runner to hand-edit `docs/handoff-state.json`, and the full sweep only validates that file against its schema, so nothing surfaced the gap.',
  files: [
    'prompts/preflight/uni/scripts/preflight-log.mjs',
    'prompts/preflight/uni/scripts/preflight-state.mjs',
    'prompts/preflight/uni/scripts/sweep-status.mjs',
    'prompts/preflight/uni/scripts/state-facts.mjs',
    'prompts/preflight/uni/pf-launcher-uni.md',
    'prompts/preflight/uni/templates/pf-launcher-uni-clean.md',
    'src/domain/__tests__/preflightPhasePassthrough.test.ts',
    'src/domain/improvements/entries/imp-323.ts',
    'src/domain/improvements/entries/index.ts',
    'EXTRACTION_INVENTORY.md',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'prompts/preflight/uni/scripts/preflight-log.mjs',
      requiredSubstrings: ['PHASE_A_EXIT', 'PHASE_B_EXIT', 'PHASE_REARMED', 'phaseStatus'],
      rationale:
        'The writer is the fix: without these the exit fields exist only as prose and the gate reads a state no runner wrote.',
    },
    {
      filePath: 'prompts/preflight/uni/scripts/sweep-status.mjs',
      requiredSubstrings: ['phaseStatus', 'nextMissingStepId'],
      rationale:
        'Phase completeness and the next runnable step are answered in one place, so the writer, the reader and the release guard cannot disagree.',
    },
    {
      filePath: 'prompts/preflight/uni/scripts/state-facts.mjs',
      requiredSubstrings: ['phaseAScopeHash', 'anchorSummary', 'retiredStepIds'],
      rationale:
        'Both scripts import these facts; a second copy is how the writer and reader drift apart again.',
    },
    {
      filePath: 'src/domain/__tests__/preflightPhasePassthrough.test.ts',
      requiredSubstrings: ['PHASE_A_EXIT', 'PHASE_REARMED', 'sweep_incomplete'],
      rationale:
        'The pass-through claim is only real if a test drives the actual script and reads the state it wrote.',
    },
    {
      filePath: 'prompts/preflight/uni/pf-launcher-uni.md',
      requiredSubstrings: ['Written by the tool'],
      rationale:
        'The launcher must stop asking a runner to hand-edit the state, or it reintroduces the gap the writer closed.',
    },
  ],
  restorePlaybook: [
    'A phase exit is written by the tool that logged the last step of that phase, never by a runner editing `docs/handoff-state.json` by hand.',
    'Completeness is answered once: `phaseStatus`/`sweepStatus` in `sweep-status.mjs`, with retired single-use steps excluded because their prompt lines are gone.',
    'The branch and version a run is filed under come from the run itself; a mismatch re-arms both phases rather than attributing new work to the old branch.',
    'A pass-through claim is covered by a test that drives the real script: a freebuff run that finishes Phase A must leave `ai_studio_status` completed and the cursor on the first runnable Phase B step.',
  ],
};
