/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Bring @types/node Up To The Installed Node Major.
 * PART 2 — FOR AI / DEVELOPERS: IMP-196, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 3 of the file-size handoff). The object and its
 * `prose/imp-196.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_196: ImprovementEntry = {
  id: 'IMP-196',
  title: 'Bring @types/node Up To The Installed Node Major',
  category: 'ci-tooling',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-28',
  status: 'active',
  files: [
    'package.json',
    'package-lock.json',
    'src/domain/improvements/registry-part-05.ts',
    'IMPROVEMENTS.md',
    'PROMPT_CHANGES.md',
  ],
  invariants: [
    {
      filePath: 'package.json',
      requiredSubstrings: ['"@types/node": "^26'],
      rationale:
        'The pin is the whole change; a stray downgrade would quietly re-type the tooling against Node 22 APIs and nobody would notice until a new script fails on an API the types never had.',
    },
  ],
};
