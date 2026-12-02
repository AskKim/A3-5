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
    },
    {
      filePath: 'scripts/chunk-budget.json',
      requiredSubstrings: ['"dataChunkKiB":'],
    },
    {
      filePath: 'prompts/preflight/uni/scripts/readme.md',
      requiredSubstrings: ['preflight-lint.mjs', 'No dependencies.'],
    },
  ],
};
