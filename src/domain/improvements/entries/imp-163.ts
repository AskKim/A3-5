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
      rationale:
        'A later entry pins the current numbers, so this one only guards the shape: the per-area thresholds must keep existing, or the suites could be deleted while the global gate still passed.',
    },
    {
      filePath: 'src/storage/__tests__/pedigreeOcrGuards.test.ts',
      requiredSubstrings: ['SVG vector files are blocked for security', 'pdf_unsupported', 'manual_empty'],
      rationale:
        'The SVG refusal is a security guard and the manual-page fallback is the recovery path for an unreadable PDF; losing either assertion leaves both unverified.',
    },
    {
      filePath: 'src/components/__tests__/photoHomeMigration.render.test.tsx',
      requiredSubstrings: ['Remove', 'Save Workspace Name', 'Confirm Cross-Species Migration'],
      rationale:
        'These assert the delete confirmation gate, the first-run barn naming write and the migration review step, which are the three irreversible-looking actions in the batch.',
    },
  ],
};
