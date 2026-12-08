/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The reading map's skip table budgets a few large files by their size in bytes
 * so a reader knows what opening them costs. One row is written by the render and checked by the
 * gate, and when each had its own idea of what a row looks like, a figure could be rewritten by one
 * and refused by the other. This small module is the single definition both use.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * One skip-table row shape, shared by `scripts/regen-agent-config.ts` (which measures and rewrites
 * every row it can resolve during a render) and `scripts/verify-agent-config.ts` (which refuses a row
 * whose figure no longer matches the file). A row is
 * `| \`KNOWLEDGE_BASE.md\` | 125,127 | \`rg\` it for one answer |` — a backticked path in the first
 * cell, a byte figure in the second, prose after it.
 *
 * A sizes-table row such as `| \`FREEBUFF.md\` | Freebuff delta only | 7,279 |` does not match,
 * because the cell after the path holds prose rather than a figure; that table is owned by its own
 * render and this module never rewrites it.
 */

export interface SkipTableRow {
  /** Repository-relative path named by the row's first cell. */
  path: string;
  /** The byte figure the row states, with thousands separators stripped. */
  bytes: number;
  /** Everything before the figure, so a rewrite keeps the cell's own spacing. */
  prefix: string;
  /** The pipe that closes the figure cell. */
  suffix: string;
  /** The row's prose after the figure cell. */
  rest: string;
}

/** A backticked path, then a figure, then the closing pipe of that cell. */
const SKIP_TABLE_ROW = /^(\|\s*`([^`]+)`\s*\|\s*)(\d[\d,]*)(\s*\|)/;

/** The row on this line, or `null` when the line is any other kind of table row or prose. */
export function parseSkipTableRow(line: string): SkipTableRow | null {
  const match = SKIP_TABLE_ROW.exec(line);
  if (match === null) return null;
  const [, prefix = '', rowPath = '', digits = '', suffix = ''] = match;
  const bytes = Number(digits.replace(/,/g, ''));
  if (!Number.isFinite(bytes)) return null;
  return { path: rowPath, bytes, prefix, suffix, rest: line.slice(match[0].length) };
}

/** The same row with its figure replaced; a line that is not a skip row comes back unchanged. */
export function rewriteSkipTableRow(line: string, bytes: number): string {
  const row = parseSkipTableRow(line);
  if (row === null) return line;
  return `${row.prefix}${bytes.toLocaleString('en-US')}${row.suffix}${row.rest}`;
}

/** Every skip row in a page, in order. */
export function skipTableRows(text: string): SkipTableRow[] {
  return text
    .split('\n')
    .map(parseSkipTableRow)
    .filter((row): row is SkipTableRow => row !== null);
}

/**
 * Every skip row whose figure disagrees with what `measure` returns for its path, plus every row
 * naming a path `measure` cannot resolve. The caller supplies the measurement, so the gate reads the
 * tree while the render can also see the files it is about to write.
 */
export function skipTableFigureProblems(
  text: string,
  measure: (rel: string) => number | undefined
): string[] {
  const problems: string[] = [];
  for (const row of skipTableRows(text)) {
    const bytes = measure(row.path);
    if (bytes === undefined) {
      problems.push(`the skip row for \`${row.path}\` names a file that is not in the tree`);
      continue;
    }
    if (bytes !== row.bytes) {
      problems.push(
        `the skip row for \`${row.path}\` states ${row.bytes.toLocaleString('en-US')} B but the file measures ${bytes.toLocaleString('en-US')} B; run \`npm run regen:agent-config\``
      );
    }
  }
  return problems;
}
