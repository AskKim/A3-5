/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The survey page's path-scoped table names each rule file that carries one
 * directory's rules. A row left by a rename points at a file that is gone, and the render drops it;
 * these tests prove the gate refuses it too, including a row the spec never listed.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Drives `scripts/lib/path-scoped-table.ts` (`pathScopedRowProblems`), the check `verify:agent-config`
 * runs over every row of `docs/agent/rules/PLATFORM_RULES_FINDINGS.md`'s path-scoped table.
 */

import { describe, expect, it } from 'vitest';
import { PATH_SCOPED_HEADER, pathScopedRowProblems } from '../../../scripts/lib/path-scoped-table';

const PAGE = [
  '# Findings',
  '',
  '| Primer | Bytes | Read by |',
  '| --- | --- | --- |',
  '| `AGENTS.md` | 22,156 | all tools |',
  '',
  '| Path-scoped rule file | Bytes | Read by |',
  '| --- | --- | --- |',
  '| `.cursor/rules/engine-and-features.mdc` | 1,396 | Cursor |',
  '| `.cursor/rules/renamed-wrapper.mdc` | 50 | Cursor |',
  '',
  'Prose after the table.',
  '',
].join('\n');

const inTree = new Set(['.cursor/rules/engine-and-features.mdc', '.cursor/rules/renamed-wrapper.mdc']);

describe('path-scoped table rows', () => {
  it('passes every row whose file is in the tree', () => {
    expect(pathScopedRowProblems(PAGE, (rel) => inTree.has(rel))).toEqual([]);
  });

  it('names a row whose file is gone, even when no spec entry mentions that path', () => {
    const problems = pathScopedRowProblems(PAGE, (rel) => rel !== '.cursor/rules/renamed-wrapper.mdc');
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain('.cursor/rules/renamed-wrapper.mdc');
    expect(problems[0]).toContain('not in the tree');
  });

  it('does not read rows of another table on the page', () => {
    const problems = pathScopedRowProblems(PAGE, (rel) => rel !== 'AGENTS.md');
    expect(problems).toEqual([]);
  });

  it('fails when the path-scoped table header is gone', () => {
    const withoutTable = PAGE.split('\n').slice(0, 6).join('\n');
    expect(pathScopedRowProblems(withoutTable, () => true)).toEqual([
      'the path-scoped table header is gone, so its rows cannot be checked',
    ]);
  });

  it('pins the header the render and the gate share', () => {
    expect(PAGE).toContain(PATH_SCOPED_HEADER);
  });
});
