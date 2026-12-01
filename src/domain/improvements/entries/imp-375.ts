/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The folder README that documents the preflight scripts is now named the way
 * that folder requires, so `npm run preflight:lint` is green again instead of failing on a capital
 * letter in a filename.
 * PART 2 — FOR AI / DEVELOPERS: IMP-375. Registered through `./index.ts`, which is generated; do not
 * move it back into a `registry-part-0N.ts` file.
 */

import type { ImprovementEntry } from '../types';

export const IMP_375: ImprovementEntry = {
  id: 'IMP-375',
  claimToken: '0a4c8a05-5029-4f3a-a2b6-c3ce5946f6b0',
  title: 'The Preflight Scripts Folder Keeps Its Lowercase Rule',
  category: 'ci-tooling',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-01',
  status: 'active',
  files: ['prompts/preflight/uni/scripts/readme.md', 'docs/README.md'],
  invariants: [
    {
      filePath: 'docs/README.md',
      requiredSubstrings: ['prompts/preflight/uni/scripts/readme.md'],
      rationale:
        'The docs index is the only prose pointer to the script documentation; repointing it is what keeps the rename from leaving a dead link behind.',
    },
    {
      filePath: 'scripts/chunk-budget.json',
      requiredSubstrings: ['"dataChunkKiB":'],
      rationale:
        'The newest entry pins the shape of the data budget, not its number: the ceiling is derived from the registry source size, so no ledger entry has to move this token.',
    },
    {
      filePath: 'prompts/preflight/uni/scripts/readme.md',
      requiredSubstrings: ['preflight-lint.mjs', 'No dependencies.'],
      rationale:
        'The linter name and the zero-dependency rule are what a reader opens this file for; if it loses either it no longer documents the folder it sits in.',
    },
  ],
};
