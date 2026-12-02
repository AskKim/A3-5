/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-570.
 * PART 2 — FOR AI / DEVELOPERS: Lazily resolved prose, see `loadImprovementsProse()`.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_570: ImprovementProse = {
  summary:
    'Number and integer fields were coerced with `Number(cell.replace(/,/g, ""))`, which assumes every comma is a thousands separator. A European export quotes its decimals precisely because the comma is also the column separator: `"12,5"` arrived intact and was read as 125, `"2,50"` as 250, and `"1.234,56"` as 1.234 — a ten-fold error in a weight, with no row issue raised. `parseCsvNumber` now treats a comma as a thousands separator only when it groups exactly three digits (`1,234`, `1,234.56`), reads a grouping-dot form (`1.234,56`) correctly, and returns NaN for an arrangement it cannot read (`1,23,4`) so the row fails with a message instead of importing a guess.',
  userIntent:
    'A weight that imports ten times too heavy is invisible in the table and wrong in every downstream calculation — growth curves, dosage, judging. The import is the one place it can be caught.',
  restorePlaybook: [
    'Keep the conservative rule: `1,234` stays 1234 because a US-locale export means thousands. Only a comma that does not group three digits is treated as a decimal mark.',
    'An unreadable arrangement must land as a row error, not a number: the last test case asserts `issues` is 1 and no record was produced.',
    'Quoted values are already trimmed by the parser, which is a documented import normalisation policy (noted in IMP-561) — untouched here.',
  ],
};
