/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Cover the Diagnostics Repairs and Species Cleanup Writes.
 * PART 2 — FOR AI / DEVELOPERS: IMP-259, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 4 of the file-size handoff). The object and its
 * `prose/imp-259.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_259: ImprovementEntry = {
  id: 'IMP-259',
  title: 'Cover the Diagnostics Repairs and Species Cleanup Writes',
  category: 'diagnostics-sync',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-29',
  status: 'active',
  files: [
    'src/hooks/__tests__/diagnosticsAndCleanupWrites.test.tsx',
    'src/domain/improvements/registry-part-05.ts',
    'docs/plans/handoff-coverage-ratchet.yaml',
    'vitest.config.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/hooks/__tests__/diagnosticsAndCleanupWrites.test.tsx',
      requiredSubstrings: [
        'Database health repair complete (2 fix(es) applied safely with zero data loss).',
        'Purged 0 browser cache(s) & 0 service worker(s) and reset DB connection (1 animals intact).',
        'Could not restore factory defaults: disk full',
      ],
    },
    {
      filePath: 'vitest.config.ts',
      requiredSubstrings: ["'src/hooks/**': { statements: ", "'src/engine/**': { statements: "],
    },
  ],
};
