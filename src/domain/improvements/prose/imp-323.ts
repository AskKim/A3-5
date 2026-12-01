/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-323, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk. Moved here by S2 of `handoff-registry-prose-split`.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_323: ImprovementProse = {
  summary: '`preflight-log.mjs` now derives the phase exits from the manifest and its own history instead of leaving them to a runner: when the last runnable Phase A step is logged it writes `ai_studio_status`, the UTC timestamp, the commit sha, `improvement_log_anchor`, `phase_a_scope_hash` and a Phase B `resume_cursor`, prints `PHASE_A_EXIT`, and does the same for Phase B (`PHASE_B_EXIT`) once that block finishes. Branch and version are read from the run (`--branch`/`--version`, else git and `package.json`), and a change re-arms both phases while keeping `history[]`, so a run on a feature branch no longer files completions under whatever branch last wrote the file. Retired single-use steps are parsed from the launcher (`AGENT_SKIP_LINE`) and count as satisfied, so a fresh branch does not need a step whose prompt line is gone, and `resume_step_id` stops pointing at one. The tree-fact helpers (`phaseAScopeHash`, `anchorSummary`, `retiredStepIds`) moved to `state-facts.mjs` so the writer and the reader cannot disagree about what the fields mean.',
  userIntent: 'The owner pointed out that freebuff is named in both the Phase A and Phase B brackets and is meant to pass through both in one run, yet every run restarted at the top of Phase A. The exits were prose telling a runner to hand-edit `docs/handoff-state.json`, and the full sweep only validates that file against its schema, so nothing surfaced the gap.',
  restorePlaybook: [
    'A phase exit is written by the tool that logged the last step of that phase, never by a runner editing `docs/handoff-state.json` by hand.',
    'Completeness is answered once: `phaseStatus`/`sweepStatus` in `sweep-status.mjs`, with retired single-use steps excluded because their prompt lines are gone.',
    'The branch and version a run is filed under come from the run itself; a mismatch re-arms both phases rather than attributing new work to the old branch.',
    'A pass-through claim is covered by a test that drives the real script: a freebuff run that finishes Phase A must leave `ai_studio_status` completed and the cursor on the first runnable Phase B step.',
  ],
};
