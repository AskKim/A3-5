/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-376, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk. Moved here by S2 of `handoff-registry-prose-split`.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_376: ImprovementProse = {
  summary: '`docs/HOW_TO_CREATE_A_RELEASE.md` now opens with the owner decision that every release is a manual dispatch, attributes the verification, packaging, tag creation and publish to the Run workflow press, and retires its "Option C: trigger via Git Tag" (`git tag` + `git push origin`) in favour of a warning that a pushed tag starts the run with none of the form\'s inputs. `.github/WORKFLOWS_GUIDE.md` and `README.md` list the workflow as manual dispatch only and say never to push a `v*` tag; `docs/WORKFLOW_DEPLOYMENT.md` gained the same line for `release.yml` and stopped claiming that pushing or merging to `release` executes the Pages deployment. The two preflight prompts (`human-review-needed.md` sign-off step 3 and `run/release-plan.md` cut plan) now tell the human to press Run workflow with **Also create an official GitHub Release & tag** ticked instead of pushing a tag. The open Alpha 3 pin row carries the same wording, so the tag it describes is created by the owner\'s dispatch rather than by an agent. `release.yml` still lists `push: tags: v*.*.*`, and the owner decision on 2026-12-01 is to leave every workflow exactly as it is, so the copy states the risk rather than changing the pipeline. A follow-up sweep of the two copies the app renders found the same leftover: the Admin operator page said the operator should "pin the new version tag", its sign-off line said "publishing the version tag", and the public prompt corpus\' `run/release-check.md` gave the tag rule without naming who creates the tag. Those now name the **Run workflow** press and say never to push the tag, and `run/read/release-check-readme.md` says "the exact commit you intend to release" so no step reads as an instruction to tag. Three invariants pinned three sentences, so the rule is also enforced: `scripts/audit-docs.ts` (`npm run audit:docs -- --check`, a step CI already runs) walks every `.md` under `prompts/` and `src/app/adminDocs/` and reports a line that tells a reader to push, pin, tag or `git push` the release tag — six instruction shapes, one line-scoped negation rule so the warnings above pass. It rides in the existing docs audit rather than a new `verify:*` script because `verify:sweep-parity` fails a chain member CI never runs, and the owner\'s standing decision is to leave the workflows exactly as they are. Proved both ways: the tree passes at 66 rendered files, and a probe line `Push the v0.1.0-alpha.3 tag to release it.` dropped into `prompts/` fails with that file and line named (the first draft only matched a bare `push the tag`, so the probe caught a real hole).',
  userIntent: 'The owner releases by opening Actions → Release PWA & Android Bundle → Run workflow and filling the form. Four documents and two preflight prompts still described a release as something that happens when a `v*.*.*` tag is pushed, and the Alpha 3 pin handoff told whoever ran it to tag the commit — a step that would start `release.yml` outside the owner\'s press.',
  restorePlaybook: [
    'Keep the release path described as one manual press: `workflow_dispatch` with the version in the form, never a local `git tag` + `git push`.',
    'The `push: tags: v*.*.*` trigger stays (owner decision 2026-12-01: leave the workflows exactly as they are), so keep the "never push a tag" warnings as the safeguard; drop them only if the owner later removes the trigger.',
    'Do not describe the release as automatic in any surface: the owner dispatches it, and `docs/HUMAN_ACK.md` rows are ticked at that same press.',
  ],
};
