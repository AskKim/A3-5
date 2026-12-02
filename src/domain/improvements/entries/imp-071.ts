/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Engine Extraction Readiness: Core→Domain Rename, Engine Dependency Direction, Layer Audit Ratchet & Shared Text Encoders.
 * PART 2 — FOR AI / DEVELOPERS: IMP-071, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02. The object and its `prose/imp-071.ts` are unchanged; `IMPROVEMENTS.md`
 * must render identically, and `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_071: ImprovementEntry = {
  id: 'IMP-071',
  title: 'Engine Extraction Readiness: Core→Domain Rename, Engine Dependency Direction, Layer Audit Ratchet & Shared Text Encoders',
  category: 'stability-pwa',
  release: 'alpha-3',
  source: 'session',
  files: [
    'src/engine/binaryEncoding.ts',
    'src/engine/codecs/archiveAndCsvUtils.ts',
    'src/engine/codecs/textFormats.ts',
    'scripts/audit-layers.ts',
    'scripts/layer-allowlist.json',
    'tsconfig.engine.json',
    'package.json',
    '.github/workflows/ci.yml',
    'EXTRACTION_INVENTORY.md',
  ],
  invariants: [
    {
      filePath: 'src/engine/index.ts',
      requiredSubstrings: ["'./binaryEncoding'", "'./codecs/archiveAndCsvUtils'"],
      forbiddenSubstrings: ['../domain/'],
    },
    {
      filePath: 'src/engine/codecs/textFormats.ts',
      requiredSubstrings: ['escapeCsvCell', 'escapeCsvCellWithLimit', 'escapeIcsText', 'formatIcsAlarmTrigger'],
    },
    {
      filePath: 'package.json',
      requiredSubstrings: ['"verify:layers": "tsx scripts/audit-layers.ts"'],
    },
    {
      filePath: '.github/workflows/ci.yml',
      requiredSubstrings: ['npm run verify:layers', 'npm run verify:engine'],
    },
  ],
};
