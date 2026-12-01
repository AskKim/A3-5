/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A fix entry, in its own file.
 * PART 2 — FOR AI / DEVELOPERS: IMP-386. Registered through `./index.ts`; its prose lives in
 * `../prose/imp-386.ts`.
 */
import type { ImprovementEntry } from '../types';

export const IMP_386: ImprovementEntry = {
  id: 'IMP-386',
  title: 'A Gate Refuses A Pushed-Tag Release Instruction',
  category: 'ci-tooling',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-12-01',
  claimToken: '455785af-33ad-4778-b746-196477d860d1',
  files: [
    'scripts/verify-release-copy.ts',
    'scripts/README.md',
    'package.json',
    'EXTRACTION_INVENTORY.md',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'scripts/verify-release-copy.ts',
      requiredSubstrings: ['src/app/adminDocs', 'prompts', 'NEGATION'],
      rationale:
        'The two scopes are the copies the app renders and the negation rule is what separates a warning from an instruction; losing either turns the gate into a false-positive machine or a no-op.',
    },
    {
      filePath: 'package.json',
      requiredSubstrings: ['verify:release-copy'],
      rationale:
        'A script nothing runs is not a gate: the token must stay both as an npm script and inside the `verify:gates` chain CI calls.',
    },
    {
      filePath: 'scripts/README.md',
      requiredSubstrings: ['verify:release-copy'],
      rationale:
        '`audit:docs` requires every gate script to be indexed there, and the row is also what tells a reader the rule exists before they edit prompt copy.',
    },
  ],
};
