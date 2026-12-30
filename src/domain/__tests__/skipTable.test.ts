/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The reading map budgets large files by the byte figure in its skip table. The
 * render writes that figure and the gate checks it, and these tests prove both read a row the same way
 * — so the gate now catches a hand-edited figure in any row, not only the three files it used to name.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Drives `scripts/lib/skip-table.ts` (`parseSkipTableRow`, `rewriteSkipTableRow`, `skipTableRows`,
 * `skipTableFigureProblems`): the shared row shape behind `regen:agent-config` and `verify:agent-config`.
 */

import { describe, expect, it } from 'vitest';
import {
  parseSkipTableRow,
  rewriteSkipTableRow,
  skipTableFigureProblems,
  skipTableRows,
} from '../../../scripts/lib/skip-table';

const PAGE = [
  '# Map',
  '',
  '| File | Bytes | Ask it this way instead |',
  '| --- | --- | --- |',
  '| `MODULES.md` | 70,570 | `npm run list:modules` |',
  '| `docs/agent/MERGE_INTEGRITY.md` | 14,012 | read it |',
  '| `FREEBUFF.md` | Freebuff delta only | 7,279 |',
  '',
  'Prose between the tables.',
  '',
  '<!-- BEGIN:AGENT_SIZES -->',
  '| `CLAUDE.md` | Claude Code; generated digest + delta | 2,905 |',
  '<!-- END:AGENT_SIZES -->',
  '',
].join('\n');

const measureFrom = (sizes: Record<string, number>) => (rel: string): number | undefined => sizes[rel];

describe('parseSkipTableRow', () => {
  it('splits a skip row into its path, figure, spacing and prose', () => {
    const row = parseSkipTableRow('| `MODULES.md` | 70,570 | `npm run list:modules` |');
    expect(row?.path).toBe('MODULES.md');
    expect(row?.bytes).toBe(70_570);
    expect(row?.prefix).toBe('| `MODULES.md` | ');
    expect(row?.suffix).toBe(' |');
    expect(row?.rest).toBe(' `npm run list:modules` |');
  });

  it('is not fooled by a sizes-table row, whose figure sits a column later', () => {
    expect(parseSkipTableRow('| `CLAUDE.md` | Claude Code; generated digest + delta | 2,905 |')).toBeNull();
    expect(parseSkipTableRow('| `FREEBUFF.md` | Freebuff delta only | 7,279 |')).toBeNull();
  });

  it('ignores the header, the separator, prose and a digit run too large to be a byte figure', () => {
    expect(parseSkipTableRow('| File | Bytes | Ask it this way instead |')).toBeNull();
    expect(parseSkipTableRow('| --- | --- | --- |')).toBeNull();
    expect(parseSkipTableRow('Prose between the tables.')).toBeNull();
    expect(parseSkipTableRow('')).toBeNull();
    expect(parseSkipTableRow(`| \`HUGE.md\` | ${'9'.repeat(400)} | note |`)).toBeNull();
  });
});

describe('rewriteSkipTableRow', () => {
  it('replaces the figure with thousands separators and keeps the prose', () => {
    expect(rewriteSkipTableRow('| `MODULES.md` | 70,570 | `npm run list:modules` |', 1_234)).toBe(
      '| `MODULES.md` | 1,234 | `npm run list:modules` |'
    );
  });

  it('returns a line that is not a skip row unchanged', () => {
    const sizesRow = '| `CLAUDE.md` | Claude Code; generated digest + delta | 2,905 |';
    expect(rewriteSkipTableRow(sizesRow, 1)).toBe(sizesRow);
  });
});

describe('skipTableRows', () => {
  it('collects exactly the skip rows a page carries, in order, and returns empty when none match', () => {
    expect(skipTableRows(PAGE).map((row) => row.path)).toEqual(['MODULES.md', 'docs/agent/MERGE_INTEGRITY.md']);
    expect(skipTableRows('No table rows here.\n| `FREEBUFF.md` | Freebuff delta only | 7,279 |')).toEqual([]);
  });
});

describe('skipTableFigureProblems', () => {
  const sizes = { 'MODULES.md': 70_570, 'docs/agent/MERGE_INTEGRITY.md': 14_012 };

  it('reports nothing when every figure matches its file', () => {
    expect(skipTableFigureProblems(PAGE, measureFrom(sizes))).toEqual([]);
  });

  it('catches a hand-edited figure in a row that is not one of the named ledgers', () => {
    const edited = PAGE.replace('| `docs/agent/MERGE_INTEGRITY.md` | 14,012 |', '| `docs/agent/MERGE_INTEGRITY.md` | 1 |');
    const problems = skipTableFigureProblems(edited, measureFrom(sizes));
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain('docs/agent/MERGE_INTEGRITY.md');
    expect(problems[0]).toContain('14,012');
  });

  it('reports a row whose file is not in the tree', () => {
    const problems = skipTableFigureProblems(PAGE, measureFrom({ 'MODULES.md': 70_570 }));
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain('not in the tree');
  });
});
