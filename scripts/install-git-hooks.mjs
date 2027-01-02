#!/usr/bin/env node
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Installs the repo-local Git hooks, so generated ledgers rebuild themselves
 * instead of stopping a merge on a rendered file.
 * PART 2 — FOR AI / DEVELOPERS: `npm run prepare` entry point.
 *
 * Repo-local merge mechanics for generated files (`npm run prepare`).
 *
 * `MODULES.md` and `KNOWLEDGE_BASE.md` are renders, not sources, and parallel
 * chats regenerate them constantly. `.gitattributes` marks them `merge=ours`, which is inert
 * until a clone defines the driver — so this script sets `merge.ours.driver` and
 * `core.hooksPath=.githooks`. A merge then keeps the local render and `.githooks/post-merge` /
 * `post-rewrite` rebuild it from the merged sources, which is the only correct resolution of a
 * ledger conflict. `.githooks/pre-commit` runs the same rebuild and stages the result, because a
 * merge whose conflicts are resolved by hand is committed with `git commit`, which fires no
 * `post-merge` at all.
 *
 * Two more generated files get a mechanical merge here: `scripts/chunk-budget.json` via the
 * `merge=budget` driver (the larger measurement per key, so a merge can never loosen a ceiling), and
 * the append-only audit log via git's own `merge=union`. `.githooks/pre-push` is installed by the
 * `core.hooksPath` above; it blocks a direct push to `main` (the Merge Train is `main`'s only writer)
 * and a push carrying conflict markers, while the merged-tree `verify:gates` run belongs to
 * `scripts/merge-train.ts`, which is the process that actually advances `main`.
 *
 * Idempotent, and a no-op outside a Git checkout or in CI (where nothing is committed back).
 */

import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';

const quiet = process.argv.includes('--quiet');
const log = (message) => {
  if (!quiet) console.log(`[git-hooks] ${message}`);
};

if (!existsSync('.git')) {
  log('no .git here — skipped.');
  process.exit(0);
}

const isCI = !!process.env.CI;
if (isCI) {
  log('CI run — hooks skipped, but merge drivers still configured.');
}

const git = (...args) => execFileSync('git', args, { stdio: 'pipe' }).toString().trim();
/** An unset key makes `git config --get` exit 1, so read it defensively. */
const read = (key) => {
  try {
    return git('config', '--get', key);
  } catch {
    // An unset git key exits 1: treat it as empty so the hook installs it.
    return '';
  }
};

try {
  if (read('core.hooksPath') !== '.githooks') {
    git('config', 'core.hooksPath', '.githooks');
    log('core.hooksPath=.githooks (post-merge/post-rewrite/pre-commit regeneration).');
  }
  if (read('merge.ours.driver') !== 'true') {
    git('config', 'merge.ours.driver', 'true');
    log('merge.ours.driver=true (generated ledgers keep the local render).');
  }
  const BUDGET_DRIVER = 'node scripts/merge-chunk-budget.mjs %O %A %B';
  if (read('merge.budget.driver') !== BUDGET_DRIVER) {
    git('config', 'merge.budget.driver', BUDGET_DRIVER);
    log('merge.budget.driver set (a conflicted chunk budget keeps the larger measurement).');
  }
  log('merge mechanics already in place.');
} catch (error) {
  // A read-only or unusual checkout must not fail `npm install`.
  console.warn(`[git-hooks] could not configure this clone: ${error instanceof Error ? error.message : error}`);
}
