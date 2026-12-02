/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Pages Publication Pipeline Is a Gated Invariant, Not Prose.
 * PART 2 — FOR AI / DEVELOPERS: IMP-284, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 4 of the file-size handoff). The object and its
 * `prose/imp-284.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_284: ImprovementEntry = {
  id: 'IMP-284',
  title: 'The Pages Publication Pipeline Is a Gated Invariant, Not Prose',
  category: 'stability-pwa',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-30',
  status: 'active',
  files: [
    'scripts/verify-pages-publication.ts',
    'package.json',
    '.github/workflows/ci.yml',
    'scripts/README.md',
    'src/domain/improvements/registry-part-05.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'scripts/verify-pages-publication.ts',
      requiredSubstrings: ['oven-sh/setup-bun@v2', 'actions/deploy-pages@v4', 'workflow_dispatch'],
    },
    {
      filePath: '.github/workflows/deploy-pages.yml',
      requiredSubstrings: ['oven-sh/setup-bun@v2', 'bun install', 'bun scripts/verify-site-identity.ts'],
    },
  ],
};
