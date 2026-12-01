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
 * `IMPROVEMENTS.md`, `PROMPT_CHANGES.md` and `MODULES.md` are renders, not sources, and parallel
 * chats regenerate them constantly. `.gitattributes` marks all three `merge=ours`, which is inert
 * until a clone defines the driver — so this script sets `merge.ours.driver` and
 * `core.hooksPath=.githooks`. A merge then keeps the local render and `.githooks/post-merge` /
 * `post-rewrite` rebuild it from the merged registry, which is the only correct resolution of a
 * ledger conflict. `.githooks/pre-commit` runs the same rebuild and stages the result, because a
 * merge whose conflicts are resolved by hand is committed with `git commit`, which fires no
 * `post-merge` at all.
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

if (process.env.CI) {
  log('CI run — skipped.');
  process.exit(0);
}

const git = (...args) => execFileSync('git', args, { stdio: 'pipe' }).toString().trim();
/** An unset key makes `git config --get` exit 1, so read it defensively. */
const read = (key) => {
  try {
    return git('config', '--get', key);
  } catch {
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
  log('merge mechanics already in place.');
} catch (error) {
  // A read-only or unusual checkout must not fail `npm install`.
  console.warn(`[git-hooks] could not configure this clone: ${error instanceof Error ? error.message : error}`);
}
