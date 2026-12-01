/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The owner publishes every release by pressing Run workflow themselves. Several
 * guides still told a reader that pushing a `v*` tag releases the build, which is the one thing that
 * can start a release without that press. They all say the same thing now.
 * PART 2 — FOR AI / DEVELOPERS: IMP-376, allocated from `claims/IMP-376.json` (claimToken below).
 * Registered through the generated `./index.ts`; do not move this entry into a `registry-part-0N.ts`
 * file. Documentation, prompt copy and one plan row only — no workflow, script, gate or runtime
 * behaviour changed.
 */

import type { ImprovementEntry } from '../types';

export const IMP_376: ImprovementEntry = {
  id: 'IMP-376',
  claimToken: '3447c4ed-d6c0-4291-a3e0-7d59459ee46c',
  title: 'A Release Is A Manual Dispatch, Not A Pushed Tag',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-12-01',
  status: 'active',
  userIntent:
    'The owner releases by opening Actions → Release PWA & Android Bundle → Run workflow and filling the form. Four documents and two preflight prompts still described a release as something that happens when a `v*.*.*` tag is pushed, and the Alpha 3 pin handoff told whoever ran it to tag the commit — a step that would start `release.yml` outside the owner\'s press.',
  summary:
    '`docs/HOW_TO_CREATE_A_RELEASE.md` now opens with the owner decision that every release is a manual dispatch, attributes the verification, packaging, tag creation and publish to the Run workflow press, and retires its "Option C: trigger via Git Tag" (`git tag` + `git push origin`) in favour of a warning that a pushed tag starts the run with none of the form\'s inputs. `.github/WORKFLOWS_GUIDE.md` and `README.md` list the workflow as manual dispatch only and say never to push a `v*` tag; `docs/WORKFLOW_DEPLOYMENT.md` gained the same line for `release.yml` and stopped claiming that pushing or merging to `release` executes the Pages deployment. The two preflight prompts (`human-review-needed.md` sign-off step 3 and `run/release-plan.md` cut plan) now tell the human to press Run workflow with **Also create an official GitHub Release & tag** ticked instead of pushing a tag. The open Alpha 3 pin row carries the same wording, so the tag it describes is created by the owner\'s dispatch rather than by an agent. `release.yml` still lists `push: tags: v*.*.*`, and the owner decision on 2026-12-01 is to leave every workflow exactly as it is, so the copy states the risk rather than changing the pipeline.',
  files: [
    'docs/HOW_TO_CREATE_A_RELEASE.md',
    '.github/WORKFLOWS_GUIDE.md',
    'README.md',
    'docs/WORKFLOW_DEPLOYMENT.md',
    'prompts/preflight/uni/human-review-needed.md',
    'prompts/preflight/uni/run/release-plan.md',
    'docs/plans/handoff-v3-pin-readiness.yaml',
    'EXTRACTION_INVENTORY.md',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'docs/HOW_TO_CREATE_A_RELEASE.md',
      requiredSubstrings: ['every release is a manual dispatch', 'Never push a `v*.*.*` tag'],
      rationale:
        'This is the guide a future reader opens first; without the owner decision at the top it drifts back into describing a tag push as the way to release.',
    },
    {
      filePath: 'README.md',
      requiredSubstrings: ['Manual dispatch only — never push a `v*` tag'],
      rationale:
        'The workflow table is what most readers see before they ever open the release guide, and it used to name the tag trigger as a supported path.',
    },
    {
      filePath: 'prompts/preflight/uni/human-review-needed.md',
      requiredSubstrings: ['Do not push the tag yourself'],
      rationale:
        'The sign-off step is the last instruction a human follows before releasing; an instruction to push the tag there is the one place the mistake would actually be made.',
    },
  ],
  restorePlaybook: [
    'Keep the release path described as one manual press: `workflow_dispatch` with the version in the form, never a local `git tag` + `git push`.',
    'The `push: tags: v*.*.*` trigger stays (owner decision 2026-12-01: leave the workflows exactly as they are), so keep the "never push a tag" warnings as the safeguard; drop them only if the owner later removes the trigger.',
    'Do not describe the release as automatic in any surface: the owner dispatches it, and `docs/HUMAN_ACK.md` rows are ticked at that same press.',
  ],
};
