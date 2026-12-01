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
  summary: '`docs/HOW_TO_CREATE_A_RELEASE.md` now opens with the owner decision that every release is a manual dispatch, attributes the verification, packaging, tag creation and publish to the Run workflow press, and retires its "Option C: trigger via Git Tag" (`git tag` + `git push origin`) in favour of a warning that a pushed tag starts the run with none of the form\'s inputs. `.github/WORKFLOWS_GUIDE.md` and `README.md` list the workflow as manual dispatch only and say never to push a `v*` tag; `docs/WORKFLOW_DEPLOYMENT.md` gained the same line for `release.yml` and stopped claiming that pushing or merging to `release` executes the Pages deployment. The two preflight prompts (`human-review-needed.md` sign-off step 3 and `run/release-plan.md` cut plan) now tell the human to press Run workflow with **Also create an official GitHub Release & tag** ticked instead of pushing a tag. The open Alpha 3 pin row carries the same wording, so the tag it describes is created by the owner\'s dispatch rather than by an agent. `release.yml` still lists `push: tags: v*.*.*`; removing that trigger is a live-workflow edit that needs the owner\'s own go-ahead, so the copy states the risk instead of changing the pipeline.',
  userIntent: 'The owner releases by opening Actions → Release PWA & Android Bundle → Run workflow and filling the form. Four documents and two preflight prompts still described a release as something that happens when a `v*.*.*` tag is pushed, and the Alpha 3 pin handoff told whoever ran it to tag the commit — a step that would start `release.yml` outside the owner\'s press.',
  restorePlaybook: [
    'Keep the release path described as one manual press: `workflow_dispatch` with the version in the form, never a local `git tag` + `git push`.',
    'If the tag trigger is ever removed from `release.yml`, drop the "never push a tag" warnings in the same change — a warning about a trigger that no longer exists becomes noise.',
    'Do not describe the release as automatic in any surface: the owner dispatches it, and `docs/HUMAN_ACK.md` rows are ticked at that same press.',
  ],
};
