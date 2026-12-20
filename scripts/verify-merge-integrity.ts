/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A landing can record that it merged `main` and still keep its own tree, which
 * silently deletes every file main gained in the meantime. This gate reads the landing merges and
 * names the files that vanished (or whose newer copy was dropped), so the next update restores them
 * instead of carrying the loss on.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Merge-integrity gate (`npm run verify:merge-integrity`). The analysis lives in
 * `scripts/lib/merge-integrity.ts` so `src/domain/__tests__/mergeIntegrityAudit.test.ts` can drive it
 * against real merges in a throwaway repository; this file is the CLI (config, ref, printing, exit).
 *
 * `main` is advanced by pushing a chat branch's tip. Three landing merges on 2026-12-02 (`8956134b`,
 * `4e191c53`, `87b67eee`) recorded `origin/main` as their second parent while their tree was
 * byte-identical to the first parent: the merge integrated nothing, so every path main had added
 * since the fork disappeared from main's tree. Full account: `docs/agent/rules/LANDING.md`.
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { analyzeMergeIntegrity, type MergeIntegrityConfig } from './lib/merge-integrity';

const ROOT = process.cwd();
const CONFIG_PATH = 'scripts/merge-integrity.json';
// HEAD first: the landings a push is about to carry exist only on this branch, so auditing origin/main
// alone would check every merge except the ones being landed.
const REFS = ['HEAD', 'origin/main', 'FETCH_HEAD'];

const config = JSON.parse(fs.readFileSync(path.join(ROOT, CONFIG_PATH), 'utf8')) as MergeIntegrityConfig;
const ref = REFS.find(
  (candidate) =>
    spawnSync('git', ['rev-parse', '--verify', '--quiet', `${candidate}^{commit}`], { cwd: ROOT }).status === 0
);
const sinceFlagIdx = process.argv.indexOf('--since');
const sinceFromArg = sinceFlagIdx !== -1 ? process.argv[sinceFlagIdx + 1]?.trim() : undefined;
const since = sinceFromArg || process.env.MERGE_INTEGRITY_SINCE?.trim() || undefined;
const { problems, notes } = analyzeMergeIntegrity({ root: ROOT, ref, since, config });

for (const note of notes) process.stdout.write(`[verify:merge-integrity] ${note}\n`);
if (problems.length > 0) {
  process.stdout.write(
    `[verify:merge-integrity] FAIL — a landing lost files or edits that had already landed:\n${problems
      .map((problem) => `  - ${problem}`)
      .join('\n')}\n`
  );
  process.exit(1);
}
process.stdout.write(
  '[verify:merge-integrity] PASS — every restored path is in the tree, and no audited merge dropped a path or overwrote the other side\u2019s edits.\n'
);
