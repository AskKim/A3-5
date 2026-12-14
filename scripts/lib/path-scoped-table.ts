/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The survey page lists the rule files that carry one directory's rules in a
 * small table, beside the byte figure of each. A row left behind by a rename names a file that is
 * gone, and nothing else on the page notices it when that path is no longer in the spec. This module
 * holds the one check the gate runs over every row the page carries.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The path-scoped table of `docs/agent/rules/PLATFORM_RULES_FINDINGS.md`. `regen:agent-config` measures its
 * rows from `SCOPED_RULES`, writes one for a scoped file the page lacks, and drops a row whose file is
 * gone; `verify:agent-config` calls `pathScopedRowProblems` so a hand-edited row naming a path not in
 * the tree fails the gate even when no `SCOPED_RULES` entry mentions that path. A row is
 * `| \`.cursor/rules/android-wrapper.mdc\` | 1,585 | Cursor (android wrapper) |` — a backticked path in
 * the first cell — and only rows between this header and the next non-`|` line are read, so the primer
 * table above it is never touched.
 */

export const PATH_SCOPED_HEADER = '| Path-scoped rule file | Bytes | Read by |';

/**
 * Every row of the path-scoped table whose path `exists` rejects, plus a problem when the table's
 * header is gone. Rows of other tables on the page are not read.
 */
export function pathScopedRowProblems(page: string, exists: (rel: string) => boolean): string[] {
  const lines = page.split('\n');
  const headerAt = lines.indexOf(PATH_SCOPED_HEADER);
  if (headerAt === -1) {
    return ['the path-scoped table header is gone, so its rows cannot be checked'];
  }
  let lastRow = headerAt + 1;
  while (lines[lastRow + 1]?.startsWith('|')) lastRow += 1;
  const problems: string[] = [];
  for (let at = headerAt + 1; at <= lastRow; at += 1) {
    const rel = /^\|\s*`([^`]+)`\s*\|/.exec(lines[at] ?? '')?.[1];
    if (rel === undefined) continue;
    if (!exists(rel)) {
      problems.push(
        `the path-scoped table names \`${rel}\`, which is not in the tree; run \`npm run regen:agent-config\` or restore the file`
      );
    }
  }
  return problems;
}
