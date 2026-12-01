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
  files: [
    'docs/HOW_TO_CREATE_A_RELEASE.md',
    '.github/WORKFLOWS_GUIDE.md',
    'README.md',
    'docs/WORKFLOW_DEPLOYMENT.md',
    'prompts/preflight/uni/human-review-needed.md',
    'prompts/preflight/uni/run/release-plan.md',
    'prompts/preflight/uni/run/release-check.md',
    'prompts/preflight/uni/run/read/release-check-readme.md',
    'src/app/adminDocs/PRE_RELEASE_DEVICE_VERIFICATION.md',
    'docs/plans/handoff-v3-pin-readiness.yaml',
    'src/domain/releaseCopyAudit.ts',
    'src/domain/__tests__/releaseCopyAudit.test.ts',
    'scripts/audit-docs.ts',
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
    {
      filePath: 'src/app/adminDocs/PRE_RELEASE_DEVICE_VERIFICATION.md',
      requiredSubstrings: ['Never pin it with a pushed tag', '## Phase 5'],
      rationale:
        'This file is rendered inside Admin → Pre-release verification, so its Phase 5 wording is the release instruction an operator actually reads there; a bare "pin the tag" step sends them to push one.',
    },
    {
      filePath: 'prompts/preflight/uni/run/release-check.md',
      requiredSubstrings: ['created by the release dispatch', 'never push it'],
      rationale:
        'The tag-mechanics bullet is the prompt an agent follows at release time; without the owner of the tag named there, a passing version check reads as permission to tag the commit itself.',
    },
    {
      filePath: 'src/domain/__tests__/releaseCopyAudit.test.ts',
      requiredSubstrings: ['fails on each way a page can tell a reader to push the tag', 'passes on the warnings this repo keeps', 'finds nothing in the rendered Admin page and prompt corpus on this tree'],
      rationale:
        'The gate is only as good as the proof it bites: the first two cases are the instruction/warning pair the owner asked for, and the last one fails `npm test` if the real surfaces drift even when `audit:docs` is not run.',
    },
    {
      filePath: 'scripts/audit-docs.ts',
      requiredSubstrings: ['findPushTagInstructions', 'RELEASE_COPY_SCOPES', 'rendered copy telling a reader to push a tag'],
      rationale:
        'The two scopes are the copies the app renders, the negation rule is what separates a warning from an instruction, and the section title is what puts the finding in the report; three pinned sentences cannot cover two whole surfaces, and CI already runs this gate.',
    },
  ],
};
