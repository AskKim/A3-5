/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Cover the Photo Footprint Measurement and Cleanup Actions.
 * PART 2 — FOR AI / DEVELOPERS: IMP-252, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 4 of the file-size handoff). The object and its
 * `prose/imp-252.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_252: ImprovementEntry = {
  id: 'IMP-252',
  title: 'Cover the Photo Footprint Measurement and Cleanup Actions',
  category: 'stability-pwa',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-29',
  status: 'active',
  files: [
    'src/hooks/__tests__/photoMaintenanceActions.test.tsx',
    'src/domain/improvements/registry-part-05.ts',
    'docs/plans/handoff-coverage-ratchet.yaml',
    'vitest.config.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/hooks/__tests__/photoMaintenanceActions.test.tsx',
      requiredSubstrings: [
        'Photo check finished — zero orphan attachments found.',
        'No full-resolution photo payloads needed compacting.',
        'All animal photos already fit cleanly inside the active optimization preset.',
      ],
      rationale:
        'These three are the no-op answers a breeder sees most often; if one changes the panel would claim work it did not do, so each is pinned.',
    },
    {
      filePath: 'vitest.config.ts',
      requiredSubstrings: ["'src/hooks/**': { statements:", "'src/engine/**': { statements:"],
      rationale:
        'Shape tokens, not numbers: the newest entry that raises a floor owns its value, so an older pin would break the next ratchet. Deleting the block is what this catches.',
    },
  ],
};
