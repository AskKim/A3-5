/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Route Feed-Ledger CSV Escaping Through a Dependency-Free Cell Codec.
 * PART 2 — FOR AI / DEVELOPERS: IMP-263, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 4 of the file-size handoff). The object and its
 * `prose/imp-263.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_263: ImprovementEntry = {
  id: 'IMP-263',
  title: 'Route Feed-Ledger CSV Escaping Through a Dependency-Free Cell Codec',
  category: 'backup-safety',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-29',
  status: 'active',
  files: [
    'src/engine/codecs/csvCells.ts',
    'src/engine/codecs/textFormats.ts',
    'src/engine/primitives/sanitization.ts',
    'src/domain/feedInventory.ts',
    'scripts/chunk-budget.json',
    'EXTRACTION_INVENTORY.md',
    'src/domain/improvements/registry-part-05.ts',
    'IMPROVEMENTS.md',
    'docs/code-spaghetti-audit.md',
  ],
  invariants: [
    {
      filePath: 'src/domain/feedInventory.ts',
      requiredSubstrings: ["from '@engine/codecs/csvCells'", 'escapeCsvCell'],
      forbiddenSubstrings: ['function escapeCsvCell('],
      rationale:
        'The import is the fix and the local definition is the regression: a private escaper here silently drops the formula-injection guard from the feed ledger again.',
    },
    {
      filePath: 'src/engine/codecs/csvCells.ts',
      requiredSubstrings: ['sanitizeCsvFormulaCell', 'escapeCsvCellWithLimit'],
      forbiddenSubstrings: ["from 'fflate'", "from 'node:", 'document.', 'window.'],
      rationale:
        'This module exists because it has no dependencies: adding a ZIP, DOM or Node import here re-inflates the boot closure that made the original one-line fix impossible.',
    },
  ],
};
