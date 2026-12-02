/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Write Down What Every Depth Gate Fails On.
 * PART 2 — FOR AI / DEVELOPERS: IMP-213, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 3 of the file-size handoff). The object and its
 * `prose/imp-213.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_213: ImprovementEntry = {
  id: 'IMP-213',
  title: 'Write Down What Every Depth Gate Fails On',
  category: 'ci-tooling',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-28',
  status: 'active',
  files: [
    'docs/decisions/0002-platform-depth-gates.md',
    'docs/README.md',
    'EXTRACTION_INVENTORY.md',
    'MODULES.md',
    'src/domain/improvements/registry-part-05.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'docs/decisions/0002-platform-depth-gates.md',
      requiredSubstrings: ['--write-budget', 'verify:android', 'vitest.config.ts'],
      rationale:
        'Those three name the re-measure path, the static Android gate and the coverage floors; losing them turns the page into prose that no longer matches what CI enforces.',
    },
    {
      filePath: 'docs/README.md',
      requiredSubstrings: ['0002-platform-depth-gates.md'],
      rationale:
        'An ADR that is not on the documentation map is an ADR nobody finds.',
    },
  ],
};
