/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Isolated Engine Extraction Rehearsal Gate & Shared Text-Format Codec Tests.
 * PART 2 — FOR AI / DEVELOPERS: IMP-072, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02. The object and its `prose/imp-072.ts` are unchanged; `IMPROVEMENTS.md`
 * must render identically, and `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_072: ImprovementEntry = {
  id: 'IMP-072',
  title: 'Isolated Engine Extraction Rehearsal Gate & Shared Text-Format Codec Tests',
  category: 'stability-pwa',
  release: 'alpha-3',
  source: 'session',
  files: [
    'scripts/rehearse-engine-extraction.ts',
    'package.json',
    '.github/workflows/ci.yml',
    'src/engine/__tests__/textFormats.test.ts',
  ],
  invariants: [
    {
      filePath: 'package.json',
      requiredSubstrings: ['"verify:extraction": "tsx scripts/rehearse-engine-extraction.ts"'],
    },
    {
      filePath: '.github/workflows/ci.yml',
      requiredSubstrings: ['npm run verify:extraction'],
    },
    {
      filePath: 'scripts/rehearse-engine-extraction.ts',
      requiredSubstrings: ["'src/engine'", "'src/features'", "'src/utils'", "'tsconfig.engine.json'"],
    },
  ],
};
