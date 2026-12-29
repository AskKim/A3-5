/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Splits a spreadsheet file into rows the way Excel writes them, so a quoted
 * cell may hold a line break and a leading byte-order mark is dropped.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * One shared row reader for the CSV importers (kindling and tasks; consolidated from two private
 * copies, 2026-12-29 duplicate-helper triage). The size limit and row cap are the shared CSV
 * constants; the refusal sentences are passed in, so each importer keeps its own wording. The task
 * importer also refuses an unclosed quote; the kindling importer leaves that check off.
 */

import { MAX_CSV_ROWS, MAX_CSV_TEXT_BYTES } from '../inputSanitization';

/** Refusal sentences and the optional unclosed-quote check for one CSV importer. */
export interface CsvRowLimits {
  /** Thrown when the raw text is larger than `MAX_CSV_TEXT_BYTES`. */
  readonly tooLargeMessage: string;
  /** Thrown when the file has more than `MAX_CSV_ROWS` data rows. */
  readonly tooManyRowsMessage: string;
  /** When set, an unclosed quote throws this sentence after the final row is read. */
  readonly unclosedQuoteMessage?: string;
}

/** Reads a whole file: a quoted cell may hold a line break, so rows are joined, not split blindly. */
export function readCsvFileRows(raw: string, limits: CsvRowLimits): string[] {
  if (new TextEncoder().encode(raw).byteLength > MAX_CSV_TEXT_BYTES) {
    throw new Error(limits.tooLargeMessage);
  }
  const rows: string[] = [];
  const pushRow = (value: string) => {
    if (!value.trim()) return;
    rows.push(value.replace(/\r$/, ''));
    if (rows.length > MAX_CSV_ROWS + 1) throw new Error(limits.tooManyRowsMessage);
  };
  let row = '';
  let quoted = false;
  let cellStart = true;
  const text = raw.replace(/^\uFEFF/, '');
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') {
        row += '""';
        i++;
        continue;
      }
      if (ch === '"') quoted = false;
      row += ch;
      continue;
    }
    if (ch === '"' && cellStart) quoted = true;
    if (ch === '\n') {
      pushRow(row);
      row = '';
      cellStart = true;
      continue;
    }
    cellStart = ch === ',';
    row += ch;
  }
  if (quoted && limits.unclosedQuoteMessage) throw new Error(limits.unclosedQuoteMessage);
  pushRow(row);
  return rows;
}
