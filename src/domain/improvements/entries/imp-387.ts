/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The paper-scan OCR engine now ships with the app instead of being fetched from a
 * CDN, the print preview is sandboxed, and the release/CI plumbing says what it actually does.
 * PART 2 — FOR AI / DEVELOPERS: IMP-387. Registered through `./index.ts`, which is generated; prose
 * lives in `../prose/imp-387.ts`.
 */

import type { ImprovementEntry } from '../types';

export const IMP_387: ImprovementEntry = {
  id: 'IMP-387',
  claimToken: '76aa97cd-edfd-4565-8337-a0251bbee5b8',
  title: 'The Scan Engine Is Ours, And The Preview Cannot Run Script',
  category: 'stability-pwa',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-01',
  status: 'active',
  files: [
    'src/storage/ocrEngineAssets.ts',
    'public/ocr/worker.min.js',
    'public/ocr/tesseract-core-simd-lstm.wasm.js',
    'public/ocr/eng.traineddata.gz',
    'src/storage/pedigreeOcrScanner.ts',
    'src/storage/feedTagOcr.ts',
    'src/storage/__tests__/ocrEngineAssets.test.ts',
    'src/components/PrintPreviewModal.tsx',
    'src/components/__tests__/printPreview.render.test.tsx',
    'src/components/PedigreeOcrScannerPanel.tsx',
    'src/sw.ts',
    'vite.config.ts',
    'scripts/chunk-budget.json',
    '.github/workflows/ci.yml',
    '.github/workflows/preflight.yml',
    '.github/workflows/release.yml',
    '.github/dependabot.yml',
    'README.md',
    'THIRD_PARTY_NOTICES.md',
  ],
  invariants: [
    {
      filePath: 'src/storage/ocrEngineAssets.ts',
      requiredSubstrings: ['workerBlobURL: false', 'ocr/'],
    },
    {
      filePath: 'src/components/print-preview/PreviewStage.tsx',
      requiredSubstrings: ['sandbox="allow-same-origin"', 'referrerPolicy="no-referrer"'],
    },
    {
      filePath: 'src/sw.ts',
      requiredSubstrings: ['SHARE_INBOX_MAX_FILE_BYTES', 'ocr-engine'],
    },
    {
      filePath: '.github/workflows/ci.yml',
      requiredSubstrings: ['permissions:'],
    },
    {
      filePath: '.github/dependabot.yml',
      requiredSubstrings: ['package-ecosystem: github-actions'],
    },
  ],
};
