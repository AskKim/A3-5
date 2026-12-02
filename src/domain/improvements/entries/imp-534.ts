/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The three component failure arms — a refused copy, a refused full-photo
 * load and a refused support bundle — now render in tests and assert what the user sees.
 * PART 2 — FOR AI / DEVELOPERS: IMP-534, row 4 of `handoff-dead-catch-arms`.
 */
import type { ImprovementEntry } from '../types';

export const IMP_534: ImprovementEntry = {
  id: 'IMP-534',
  claimToken: '09b3c8c1-4693-4ac6-b871-7e1da9e3dac0',
  title: 'Component Failure Arms Show The User What Failed',
  category: 'stability-pwa',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/components/__tests__/printPreviewCopyFailure.render.test.tsx',
    'src/components/__tests__/animalPhotoGalleryHydrationFailure.render.test.tsx',
    'src/components/__tests__/crashErrorBoundaryBundleFailure.render.test.tsx',
    'src/domain/improvements/claims/IMP-534.json',
    'src/domain/improvements/entries/imp-534.ts',
    'src/domain/improvements/prose/imp-534.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/components/__tests__/printPreviewCopyFailure.render.test.tsx',
      requiredSubstrings: ['Could Not Copy Summary'],
    },
    {
      filePath: 'src/components/__tests__/animalPhotoGalleryHydrationFailure.render.test.tsx',
      requiredSubstrings: ['Could not load full photo'],
    },
  ],
};
