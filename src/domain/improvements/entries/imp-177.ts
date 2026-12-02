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
      rationale:
        'Both failure modes and the two leniencies are the whole gate: dropping any of them lets a README silently lose a module or cite a moved file.',
    },
    {
      filePath: 'package.json',
      requiredSubstrings: [
        '"verify:readmes": "tsx scripts/verify-readmes.ts"',
        'npm run verify:readmes',
      ],
      rationale:
        'A gate without an npm entry point is not run by anyone, and it must stay chained into the umbrella `verify` command.',
    },
    {
      filePath: '.github/workflows/ci.yml',
      requiredSubstrings: ['npm run verify:readmes'],
      rationale:
        'CI must run the README gate too, or the local umbrella is the only place that notices README drift.',
    },
    {
      filePath: 'src/utils/README.md',
      requiredSubstrings: [
        'webFileActions.ts',
        'webPdfActions.ts',
        'swap boundary',
        "utils: ['engine']",
      ],
      rationale:
        'The import rule and the two swap files are the facts a reuser cannot infer from the code, which is why the README exists at all.',
    },
    {
      filePath: 'src/features/reminders/index.ts',
      requiredSubstrings: ['Delivery belongs', 'IMP-170'],
      rationale:
        'The header must keep scheduling and delivery apart and point at the entry that records the split; a barrel that claims delivery is a trap for the next person wiring a channel.',
    },
  ],
};
