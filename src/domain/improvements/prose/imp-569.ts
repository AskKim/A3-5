/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-569.
 * PART 2 — FOR AI / DEVELOPERS: Lazily resolved prose, see `loadImprovementsProse()`.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_569: ImprovementProse = {
  summary:
    'The delimited parser opened a quoted region at every `"`, wherever it appeared, so a value with an inch mark inside an unquoted cell (`Rabbit,5" pipe`) started a quote that never closed: the rest of the file, including the next line and every row after it, was appended to that one cell and the remaining rows vanished. At the scale of a herd export that silently drops most of the import. A quote now opens a quoted region only at the start of a field, which is what RFC 4180 actually describes and keeps `"x,y"` and doubled `""` escaping working.',
  userIntent:
    'Notes with measurements are ordinary in this data ("5\\" ear span", "12\\" pipe"), and a spreadsheet that quietly loses the rows after the first inch mark is worse than one that refuses the file.',
  restorePlaybook: [
    'The reproduction is the first case in the test: a two-row table with an inch mark in each must come back as two rows, with the quote kept literally.',
    'The second case guards the other direction — a quoted delimiter and a doubled quote must still collapse — so "only a quote at field start" cannot regress into "quotes are ignored".',
    'A quote that appears after text inside an otherwise quoted field is still literal; the scanner only re-enters quoted mode at an empty cell, so `a"b` stays `a"b`.',
  ],
};
