#!/usr/bin/env tsx
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Rebuilds the ask index page from the author files. Run it when a file changed
 * by hand or when a check tells you the page is stale; `npm run verify:ask-index` fails instead of
 * quietly fixing it.
 *
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Index generator (`scripts/ask-index.ts`).
 *
 * `npm run ask:index` writes `docs/agent/team/ask/INDEX.md` from the six author files, in roster
 * order, one row each: the file, its newest entry's date and time, how many of that author's questions
 * are still open, and a one-line gist of the newest entry. `--check` writes nothing and prints the same
 * problems `npm run verify:ask-index` fails on, which is how the gate and the fix stay one
 * implementation.
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkAskIndex, writeAskIndex, WireRefusal } from './lib/teamAsk';

function main(): void {
  const checkOnly = process.argv.includes('--check');
  if (checkOnly) {
    const { problems, summary } = checkAskIndex(process.cwd());
    if (problems.length > 0) {
      console.error(`[ask:index] STALE — ${problems.length} problem(s):`);
      for (const problem of problems) console.error(`  - ${problem}`);
      process.exit(1);
    }
    console.log(summary.replace('[verify:ask-index]', '[ask:index]'));
    return;
  }
  try {
    const { file, text } = writeAskIndex(process.cwd());
    const rows = text.split('\n').filter((line) => line.startsWith('| [')).length;
    console.log(`[ask:index] PASS — ${file} rebuilt from ${rows} author file(s).`);
  } catch (error) {
    if (error instanceof WireRefusal) {
      console.error(`[ask:index] FAIL — ${error.message}`);
      process.exit(1);
    }
    throw error;
  }
}

if (process.argv[1] !== undefined && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))) {
  main();
}
