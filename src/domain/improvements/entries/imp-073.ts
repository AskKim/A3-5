/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Shared Canvas/OCR Decoding, SQLite Statement Cleanup & Workflow Modularity Gates.
 * PART 2 — FOR AI / DEVELOPERS: IMP-073, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02. The object and its `prose/imp-073.ts` are unchanged; `IMPROVEMENTS.md`
 * must render identically, and `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_073: ImprovementEntry = {
  id: 'IMP-073',
  title: 'Shared Canvas/OCR Decoding, SQLite Statement Cleanup & Workflow Modularity Gates',
  category: 'stability-pwa',
  release: 'alpha-3',
  source: 'session',
  files: [
    'src/utils/canvasUtils.ts',
    'src/storage/pedigreeOcrScanner.ts',
    'src/storage/feedTagOcr.ts',
    'src/storage/webImageOptimizer.ts',
    'src/storage/webSqliteAdapter.ts',
    '.github/workflows/ci.yml',
    '.github/workflows/deploy-pages.yml',
    '.github/workflows/build-android-apk.yml',
    '.github/workflows/guardrails.yml',
    '.github/workflows/export_repo_to_md.yml',
  ],
  invariants: [
    {
      filePath: 'src/utils/canvasUtils.ts',
      requiredSubstrings: [
        'decodeBlobToCanvasSource',
        'buildContrastGrayscaleCanvas',
        'releaseCanvas',
      ],
    },
    {
      filePath: 'src/storage/webSqliteAdapter.ts',
      requiredSubstrings: ['try {', 'stmt.free();', '} finally {'],
    },
    {
      filePath: '.github/workflows/deploy-pages.yml',
      requiredSubstrings: ['bun run verify:layers', 'bun run verify:engine', 'bun run verify:extraction'],
    },
    {
      filePath: '.github/workflows/build-android-apk.yml',
      // The APK build now runs the whole chain instead of naming three gates, which covers these
      // three and every gate added later; the aggregate is the stronger token to hold.
      requiredSubstrings: ['npm run verify:gates'],
    },
  ],
};
