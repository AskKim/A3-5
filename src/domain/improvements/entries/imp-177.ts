/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Folder READMEs Are Gated, Starting With `src/utils`.
 * PART 2 — FOR AI / DEVELOPERS: IMP-177, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 3 of the file-size handoff). The object and its
 * `prose/imp-177.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_177: ImprovementEntry = {
  id: 'IMP-177',
  title: 'Folder READMEs Are Gated, Starting With `src/utils`',
  category: 'ci-tooling',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-28',
  status: 'active',
  files: [
    'src/utils/README.md',
    'scripts/verify-readmes.ts',
    'scripts/README.md',
    'package.json',
    '.github/workflows/ci.yml',
    'src/features/reminders/index.ts',
    'src/domain/improvements/registry-part-05.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'scripts/verify-readmes.ts',
      requiredSubstrings: ['never named', 'exists in no folder', 'TEST_FILE', 'ELISION'],
    },
    {
      filePath: 'package.json',
      requiredSubstrings: [
        '"verify:readmes": "tsx scripts/verify-readmes.ts"',
        'npm run verify:readmes',
      ],
    },
    {
      filePath: '.github/workflows/ci.yml',
      requiredSubstrings: ['npm run verify:readmes'],
    },
    {
      filePath: 'src/utils/README.md',
      requiredSubstrings: [
        'webFileActions.ts',
        'webPdfActions.ts',
        'swap boundary',
        "utils: ['engine']",
      ],
    },
    {
      filePath: 'src/features/reminders/index.ts',
      requiredSubstrings: ['Delivery belongs', 'IMP-170'],
    },
  ],
};
