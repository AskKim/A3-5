/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The OPFS leaf that every storage path imports finally has tests, so its
 * handle hygiene and its quota retry are pinned instead of hoped for.
 * PART 2 — FOR AI / DEVELOPERS: IMP-336. Registered through the generated `./index.ts`.
 */
import type { ImprovementEntry } from '../types';

export const IMP_336: ImprovementEntry = {
  id: 'IMP-336',
  claimToken: 'b98cea48-e536-4ecb-90ab-31bc2e84b59c',
  title: 'OPFS Leaf Pinned by Fake-Handle Tests',
  category: 'stability-pwa',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-30',
  status: 'active',
  files: [
    'src/engine/storage/__tests__/opfsStream.test.ts',
    'docs/plans/handoff-opfs-storage.yaml',
    'src/domain/improvements/entries/imp-336.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/engine/storage/__tests__/opfsStream.test.ts',
      requiredSubstrings: [
        'setOpfsRootResolverForTest',
        'writeTempOpfsFileStreamed',
        "name: 'QuotaExceededError'",
      ],
      rationale:
        'A leaf test that stopped using the root resolver would have to reach for a real browser, and the quota case is the only proof that a full disk still returns the file.',
    },
  ],
};
