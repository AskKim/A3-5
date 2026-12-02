/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Gate the Retired Pre-Rename Brand Spelling.
 * PART 2 — FOR AI / DEVELOPERS: IMP-258, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 4 of the file-size handoff). The object and its
 * `prose/imp-258.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_258: ImprovementEntry = {
  id: 'IMP-258',
  title: 'Gate the Retired Pre-Rename Brand Spelling',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-29',
  status: 'active',
  files: [
    'scripts/verify-naming.ts',
    'package.json',
    '.github/workflows/ci.yml',
    'scripts/README.md',
  ],
  invariants: [
    {
      filePath: 'src/domain/namingPolicy.ts',
      requiredSubstrings: ['RETIRED_BRAND_PATTERN', 'ALLOW_MARKER', 'docs/archive/'],
      rationale:
        'The rule has to exist with its archive exemption and marker intact; deleting or hollowing it out would let the retired spelling return unnoticed.',
    },
    {
      filePath: 'package.json',
      requiredSubstrings: ['"verify:naming": "tsx scripts/verify-naming.ts"'],
      rationale:
        'A gate nobody runs protects nothing: the npm script is what puts it inside `npm run verify` and the CI chain.',
    },
  ],
};
