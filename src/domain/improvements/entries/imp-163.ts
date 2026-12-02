/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Mount the Photo Gallery, Home Hub and Migration Modal, and Guard the OCR Scanner.
 * PART 2 — FOR AI / DEVELOPERS: IMP-163, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 3 of the file-size handoff). The object and its
 * `prose/imp-163.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_163: ImprovementEntry = {
  id: 'IMP-163',
  title: 'Mount the Photo Gallery, Home Hub and Migration Modal, and Guard the OCR Scanner',
  category: 'ci-tooling',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-28',
  status: 'active',
  files: [
    'vitest.config.ts',
    'src/components/__tests__/photoHomeMigration.render.test.tsx',
    'src/storage/__tests__/pedigreeOcrGuards.test.ts',
    'src/domain/improvements/registry-part-05.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'vitest.config.ts',
      requiredSubstrings: ['thresholds:', "'src/components/**'", "'src/storage/**'"],

    },
    {
      filePath: 'src/storage/__tests__/pedigreeOcrGuards.test.ts',
      requiredSubstrings: ['SVG vector files are blocked for security', 'pdf_unsupported', 'manual_empty'],

    },
    {
      filePath: 'src/components/__tests__/photoHomeMigration.render.test.tsx',
      requiredSubstrings: ['Remove', 'Save Workspace Name', 'Confirm Cross-Species Migration'],

    },
  ],
};
