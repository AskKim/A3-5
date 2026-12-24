#!/usr/bin/env tsx
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The ask line's index page is generated, so it is never out of date and never
 * hand-edited. This check fails when the page no longer matches the author files, and tells you the one
 * command that fixes it.
 *
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Generated-index gate (`npm run verify:ask-index`).
 *
 * `docs/agent/team/ask/INDEX.md` is rebuilt from the six author files by `npm run ask:index`. The page
 * is the one place a reader can see what each author last asked or answered, so a stale page is a
 * wrong page. It fails on:
 *   1. a path missing from the repository: an author file, the folder, or `INDEX.md` itself;
 *   2. a file in the folder that is not on the roster, which the index cannot represent;
 *   3. a page whose bytes differ from what the files render to — a hand edit or a new entry appended
 *      without the helper.
 *
 * Every failure line names `docs/agent/team/ask/INDEX.md` and the fix, `npm run ask:index`. The
 * comparison is the same function the generator writes with, so the gate cannot demand one page and the
 * fix produce another.
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkAskIndex } from './lib/teamAsk';

function main(): void {
  const { problems, summary } = checkAskIndex(process.cwd());
  if (problems.length > 0) {
    console.error(`[verify:ask-index] FAIL — ${problems.length} problem(s) with the generated ask index:`);
    for (const problem of problems) console.error(`  - ${problem}`);
    console.error('[verify:ask-index] fix: run `npm run ask:index` (or `npm run ask:append` to add an entry).');
    process.exit(1);
  }
  console.log(summary);
}

if (process.argv[1] !== undefined && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))) {
  main();
}
