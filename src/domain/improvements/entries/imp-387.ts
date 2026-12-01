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
      rationale:
        'The library keeps a jsDelivr default in its own bundle; the explicit paths plus blob-URL off are the only thing that stops a remote worker load.',
    },
    {
      filePath: 'src/components/PrintPreviewModal.tsx',
      requiredSubstrings: ['sandbox="allow-same-origin"', 'referrerPolicy="no-referrer"'],
      rationale:
        'Removing the sandbox puts every generated document back on the app origin with IndexedDB in reach of one escaping miss.',
    },
    {
      filePath: 'src/sw.ts',
      requiredSubstrings: ['SHARE_INBOX_MAX_FILE_BYTES', 'ocr-engine'],
      rationale:
        'The share target is the one path that buffers a body before page code runs, and the engine cache is what makes the second scan work offline.',
    },
    {
      filePath: '.github/workflows/ci.yml',
      requiredSubstrings: ['permissions:'],
      rationale:
        'A workflow with no permissions block inherits the repository default, and this one runs on fork pull requests.',
    },
    {
      filePath: '.github/dependabot.yml',
      requiredSubstrings: ['package-ecosystem: github-actions'],
      rationale:
        'Advisory response is not a control while alerts are off and nothing opens a PR; the actions ecosystem is the one that can change what CI executes.',
    },
  ],
};
