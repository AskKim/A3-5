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
  userIntent:
    '`npm run preflight:lint` failed on `main` with `Uppercase name: prompts/preflight/uni/scripts/README.md`. Every file under `prompts/preflight/` must be lowercase — that tree is copied to other machines and platform prompt fetchers are case-sensitive — so the README that documented the scripts folder broke the rule the moment it was added.',
  summary:
    'Renames `prompts/preflight/uni/scripts/README.md` to `readme.md` and repoints the one link that named it, in `docs/README.md`. The linter is not relaxed and the file is not deleted: the documentation the folder gained stays, under a name the tree allows. `preflight:lint` goes from one failure to `PREFLIGHT_LINT_OK`, and `verify:readmes`/`audit:docs` keep passing because both find a readme by case-insensitive name. Probing found that the build regenerates `dist/prompts-manifest.json` from the prompts tree, so the rename reaches the in-app prompts directory with no second edit.',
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
      requiredSubstrings: ['"dataChunkKiB":', '"dataChunks": [', '"dataPrecacheKiB":'],
      rationale:
        'The budget keeps naming the data chunk and recording its last measurement, but the ceiling it is held to is derived from the registry source size, so this pin is the shape of the budget rather than a number a ledger entry has to move.',
    },
    {
      filePath: 'prompts/preflight/uni/scripts/readme.md',
      requiredSubstrings: ['preflight-lint.mjs', 'No dependencies.'],
      rationale:
        'The linter name and the zero-dependency rule are what a reader opens this file for; if it loses either it no longer documents the folder it sits in.',
    },
  ],
  restorePlaybook: [
    'Run `npm run preflight:lint` after adding any file under `prompts/preflight/`: it names the offending path, and the fix is the filename, not an exception in the linter.',
    'Keep folder documentation in the prompts tree under a lowercase name; `README.md` is fine in `src/`, `docs/` and `scripts/`, which the linter does not scan.',
  ],
};
