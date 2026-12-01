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
};
