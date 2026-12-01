/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-153, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_153: ImprovementProse = {
  summary: '`npm run verify:plans` (`scripts/verify-plans.ts`) reads every `handoff-*.yaml` and `plan-*.yaml` in `docs/plans/`, treats a file with no `[WIP]`/`[TODO]` step as finished, and fails with the file name plus the one-line fix `git rm docs/plans/<file>`; files that are still open are listed in the PASS line. It is wired into `npm run verify` and into `ci.yml` as its own step, so a finished file can no longer linger silently.',
  userIntent: 'Finished plans and handoffs were meant to be deleted as they finished, but nothing enforced it: a completed handoff stayed in `docs/plans/` and came back on every startup as an `EXISTING INCOMPLETE:` notice, so the rule lived only in prose.',
  restorePlaybook: [
    'A `handoff-*`/`plan-*` file with no `[WIP]`/`[TODO]` line is finished: delete it instead of leaving it for the next startup notice.',
    'Keep the gate inside `npm run verify` and as its own CI step; on failure it reports the file name and the `git rm` fix.',
  ],
};
