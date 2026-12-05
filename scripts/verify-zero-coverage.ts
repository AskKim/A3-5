/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Stops a whole source file from sitting completely untested while the overall coverage number still looks fine.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * verify:zero-coverage — fails any src/ file with at least MIN_STATEMENTS statements and 0% statement
 * coverage. Aggregate floors can hide a whole untested module; this gate cannot. Reads the
 * coverage/coverage-summary.json that `vitest run --coverage` writes, so it runs after verify:coverage's suite.
 */
import { existsSync, readFileSync } from 'node:fs';
import { relative } from 'node:path';
import { pathToFileURL } from 'node:url';

export const MIN_STATEMENTS = 50;

export interface SummaryEntry {
  statements?: { total: number; covered: number };
}

/** Repo-relative paths of src/ files that are large and entirely uncovered. */
export function findZeroCovered(summary: Record<string, SummaryEntry>, root: string): string[] {
  const out: string[] = [];
  for (const [key, entry] of Object.entries(summary)) {
    if (key === 'total' || !entry.statements) continue;
    const rel = key.startsWith('/') ? relative(root, key) : key;
    if (!rel.startsWith('src/')) continue;
    if (entry.statements.total >= MIN_STATEMENTS && entry.statements.covered === 0) out.push(rel);
  }
  return out.sort();
}

function main(): void {
  const path = 'coverage/coverage-summary.json';
  if (!existsSync(path)) {
    console.error(`[verify:zero-coverage] FAIL — ${path} is missing; run verify:coverage first.`);
    process.exit(1);
  }
  const summary = JSON.parse(readFileSync(path, 'utf8')) as Record<string, SummaryEntry>;
  const bad = findZeroCovered(summary, process.cwd());
  if (bad.length > 0) {
    console.error(
      `[verify:zero-coverage] FAIL — ${bad.length} file(s) with >= ${MIN_STATEMENTS} statements have 0% coverage:\n  ${bad.join('\n  ')}`
    );
    process.exit(1);
  }
  console.log(`[verify:zero-coverage] PASS — no src/ file with >= ${MIN_STATEMENTS} statements sits at 0%.`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
