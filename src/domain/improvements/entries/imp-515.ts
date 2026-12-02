/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The offline pedigree scanner, its review panel, the image optimizer and the
 * two storage seams a backup leans on now have tests, closing the largest holes IMP-490 left.
 * PART 2 — FOR AI / DEVELOPERS: IMP-515, the execution of `handoff-coverage-gaps-3` from the measured
 * 2026-12-02 suite (scanner 15.0 %, panel 0.7 %, optimizer 26.1 %, storage protection 67.7 %,
 * browser adapters 59.2 % lines). Allocated from `claims/IMP-515.json` (claimToken below). Registered
 * through the generated `./index.ts`; do not move this entry into a `registry-0N.ts` part file.
 */

import type { ImprovementEntry } from '../types';

export const IMP_515: ImprovementEntry = {
  id: 'IMP-515',
  claimToken: '94cfd873-ca2a-41f0-bbcd-a8bafbf86767',
  title: 'The Pedigree Scanner, The Image Optimizer And The Storage Seams Are Tested',
  category: 'ci-tooling',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/storage/__tests__/pedigreeOcrScanner.test.ts',
    'src/components/__tests__/pedigreeOcrScannerPanel.render.test.tsx',
    'src/storage/__tests__/webImageOptimizer.test.ts',
    'src/storage/__tests__/storageProtection.test.ts',
    'src/engine/storage/__tests__/browserStorageAdapters.test.ts',
    'docs/plans/handoff-coverage-gaps-3.yaml',
    'src/domain/improvements/claims/IMP-515.json',
    'src/domain/improvements/entries/imp-515.ts',
    'src/domain/improvements/prose/imp-515.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/storage/__tests__/pedigreeOcrScanner.test.ts',
      requiredSubstrings: ['PDF Page 1 (Searchable Text)', 'timed out after 25s', 'native-text-detector'],
    },
    {
      filePath: 'src/components/__tests__/pedigreeOcrScannerPanel.render.test.tsx',
      requiredSubstrings: ['Inspect Raw OCR Text', 'Stage 2 Scanned Animals to Import Review Queue'],
    },
    {
      filePath: 'src/storage/__tests__/webImageOptimizer.test.ts',
      requiredSubstrings: ['data:image/webp;base64,', 'reoptimizeAnimalPhotoRecord'],
    },
    {
      filePath: 'src/storage/__tests__/storageProtection.test.ts',
      requiredSubstrings: ['probeNetworkConnectivity', 'resetConnectivityStateForTests'],
    },
    {
      filePath: 'src/engine/storage/__tests__/browserStorageAdapters.test.ts',
      requiredSubstrings: ['rethrows a non-quota write failure', 'MemoryStorageAdapter'],
    },
  ],
};
