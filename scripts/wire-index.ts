#!/usr/bin/env tsx
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Rebuilds the wire index page from the author files. Run it when a file changed
 * by hand or when a check tells you the page is stale; `npm run verify:wire-index` fails instead of
 * quietly fixing it.
 *
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Index generator (`scripts/wire-index.ts`).
 *
 * `npm run wire:index` writes `docs/agent/team/wire/INDEX.md` from the six author files, in roster
 * order, one row each: the file, its newest entry's date and time, and a one-line gist of that entry.
 * `--check` writes nothing and prints the same problems `npm run verify:wire-index` fails on, which is
 * how the gate and the fix stay one implementation.
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkWireIndex, writeIndex, WireRefusal } from './lib/teamWire';

function main(): void {
  const checkOnly = process.argv.includes('--check');
  if (checkOnly) {
    const { problems, summary } = checkWireIndex(process.cwd());
    if (problems.length > 0) {
      console.error(`[wire:index] STALE — ${problems.length} problem(s):`);
      for (const problem of problems) console.error(`  - ${problem}`);
      process.exit(1);
    }
    console.log(summary.replace('[verify:wire-index]', '[wire:index]'));
    return;
  }
  try {
    const { file, text } = writeIndex(process.cwd());
    const rows = text.split('\n').filter((line) => line.startsWith('| [')).length;
    console.log(`[wire:index] PASS — ${file} rebuilt from ${rows} author file(s).`);
  } catch (error) {
    if (error instanceof WireRefusal) {
      console.error(`[wire:index] FAIL — ${error.message}`);
      process.exit(1);
    }
    throw error;
  }
}

if (process.argv[1] !== undefined && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))) {
  main();
}
