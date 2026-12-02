/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-442, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_442: ImprovementProse = {
  summary:
    'The preflight collection asked an agent to run it whole, but three of the steps it named did not exist: release-recovery, platform-check on the web/PWA/Android surfaces, and data-lifecycle for erase, quota and engine parity. The guides that did exist also pointed at work nothing performed: `a11y-setup` completed while the baseline it promised was never written, `ci-guide` printed its conclusions instead of a report, and `release-check` still listed the versions and the `npm run verify` body it had outgrown. The lint those steps rely on only checked structure too: a completed step with no report, a report with no completed step, a triage family nobody owns and a gate no prompt can reach all read green as long as the filenames matched. The collection now has all three tracks, the a11y and CI reports, and a lint that fails on each of those four holes, so a promise in the prompts and a check in the scripts are the same promise.',
  userIntent:
    'The owner asked for the whole preflight prompt collection, answered six scoping questions, and needed the steps, gates and reports to hold together while they were away from the keyboard.',
  restorePlaybook: [
    'Restore the manifest, schema, lint, step files and reports from git as one set: the steps, the `coverage` register and the lint rules were written against each other, and a partial restore leaves a rule that names a step which no longer exists.',
    'Keep the report pointers stable: `reports/a11y-baseline.md`, `reports/a11y-check.md` and `reports/ci-health.md` are the paths a completed step and the lint both resolve, so moving one without the other breaks the pointer in the direction the lint checks.',
    "Keep `release-recovery` free of `human_signoff`: the recovery step is agent-executable by design, and its owner rows live in `release-plan`'s `HUMAN_ITEMS` block instead; making it a gate would put a human in the way of a recovery.",
    'Keep the new steps\' browser rows marked `UNVERIFIED` until a real sweep writes them: `reports/a11y-baseline.md` and `reports/a11y-check.md` were rebuilt from the two machine gates, and claiming a browser pass that did not happen is the defect the report contract exists to prevent.',
    'Run `npm run preflight:gen -- --write` after any manifest edit, then `npm run preflight:lint`; the launcher, template and `pf-release-uni.md` are derived, and a hand edit there fails `verify:readmes`.',
  ],
};
