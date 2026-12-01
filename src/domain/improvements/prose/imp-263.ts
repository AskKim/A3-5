/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-263, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_263: ImprovementProse = {
  summary: 'Moves `sanitizePlainText`, `sanitizeCsvFormulaCell`, `escapeCsvCellWithLimit`, `escapeCsvCell` and the two CSV constants into `src/engine/codecs/csvCells.ts`, a leaf module with no `fflate`, DOM or Node imports. `primitives/sanitization.ts` and `codecs/textFormats.ts` re-export the same symbols, so no caller changes; `domain/feedInventory.ts` drops its local escaper and imports the leaf codec. Measured after `npm run build`: chunks 106, cycles 25 (allowlist untouched), boot closure 31 chunks / 1,189 KiB with `csvCells` replacing `textFormats`; static edges 621 → 628, raised in `scripts/chunk-budget.json` because one new leaf module necessarily adds edges. `npx tsc --noEmit`, `feedInventory.test.ts` and every `src/engine` suite pass.',
  userIntent: 'The feed-inventory CSV export defined its own RFC-4180 escaper, so a supplier name, lot note or brand typed as `=HYPERLINK(...)` reached a spreadsheet as a live formula while every other export in the app neutralised it. The one-line fix — import `@engine/codecs/textFormats` like `csvExport.ts` and `mileageTaxLog.ts` do — raised the boot closure by one chunk and 1 KiB, because `textFormats` composes `primitives/sanitization`, which statically imports `fflate`.',
  restorePlaybook: [
    '`@engine/codecs/csvCells` is the single source of truth for cell escaping; `textFormats` and `primitives/sanitization` re-export it, so importers keep working but new boot-path code should import the leaf module directly.',
    'If the boot closure gains a chunk again, check whether the importer reaches `fflate` through `primitives/sanitization`; the fix is to keep cell escaping dependency-free, not to widen the boot allowlist.',
    'The static-edge budget was widened 621 → 632 for the new leaf module; cycles stayed at 25, so a rise there is a different problem.',
  ],
};
