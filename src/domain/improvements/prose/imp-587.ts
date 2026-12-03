/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-587, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_587: ImprovementProse = {
  summary:
    'A full sweep was written as three phases of evidence, but its Preflight row only linted the launcher and asked a probe to describe the environment — so the twenty-five prompt steps the launcher owns, and the ledger it writes, never ran inside a sweep. The same commit that defined the sweep also wrote "report only: never auto-fix", which read as a ban on the launcher writing its own run record even though the launcher had rewritten its single-use lines and logged to `docs/handoff-state.json` from its first day. The sweep now drives the launcher: `preflight-log.mjs --plan` prints the remaining steps for the runner in phase order with their prompt and report paths, each step is recorded with `--platform` and the `--severity` counts it leaves open, and the run ends by printing the wart table that number produces. The probe stays where it belongs — a pre-check that names the environment — and the ban is narrowed to what it always meant: source, commits and pushes.',
  userIntent:
    'The owner traced the sweep back to its definition commit and asked why the launcher it was written to call had been reduced to a lint and a dry-run; they wanted a sweep on Freebuff to run Phase A, Phase B and the report, while the two Google platforms keep their bracket behaviour.',
  restorePlaybook: [
    'Keep `--plan` read-only: it must read the ledger and print, never write a lock or a history entry, or a sweep would invent progress it did not make.',
    'Keep the plan filtered by `trackOf(...) === \'preflight\'`: the five release-track steps belong to `pf-release-uni.md` and the release gate, and a sweep that ran them would file a release as a sweep step.',
    'Keep `--platform` and `--severity` mandatory on the real logging call: a step without a runner or without counts makes the wart table lie, and the launcher was built to refuse both.',
    'Keep the bracket a gate, not advice: `preflight-log.mjs` refuses a step whose `runners` do not name the logging platform (`PLATFORM_NOT_ALLOWED`), because otherwise an ai-studio run could file a Phase B step as done and the ledger would say a local block ran where no shell existed.',
    'Keep plan completeness on `sweepStatus.completedStepIds` (branch + version, not HEAD) so a plan cannot disagree with the release gate about what a sweep finished.',
    'Do not delete the read-only probe: `preflight-run-context.mjs --dry-run` is the pre-check that names branch, version and runtime before the first step; the ban is on treating it as the run.',
    'If a state file names another branch, report it and leave it alone: `docs/handoff-state.json` is branch-keyed, and resetting it for a chat branch would erase another run\'s record.',
  ],
};
