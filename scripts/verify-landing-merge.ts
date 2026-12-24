/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The fast landing-merge check reads only the landing merge commit and its two
 * parents. It fails when the merge deletes a file main already had or restores an older copy of a
 * file the other side had changed, so the same fact is proven on every landing without scanning
 * full history.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Landing-merge integrity gate (`npm run verify:landing-merge`). The analysis lives in
 * `scripts/lib/merge-integrity-landing.ts`; this file is the thin CLI (config, printing, exit).
 * The full-history audit remains available as `npm run verify:merge-integrity`.
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { analyzeLandingMerge, type LandingMergeConfig } from './lib/merge-integrity-landing';

const ROOT = process.cwd();
const CONFIG_PATH = 'scripts/merge-integrity.json';
const REFS = ['HEAD', 'origin/main', 'FETCH_HEAD'];

const parsed = fs.existsSync(path.join(ROOT, CONFIG_PATH))
  ? (JSON.parse(fs.readFileSync(path.join(ROOT, CONFIG_PATH), 'utf8')) as Partial<LandingMergeConfig>)
  : {};
const config: LandingMergeConfig = {
  mustExist: parsed.mustExist ?? [],
  ignorePathPrefixes: parsed.ignorePathPrefixes ?? [],
  regeneratedPaths: parsed.regeneratedPaths ?? [],
  allowedDrops: parsed.allowedDrops ?? [],
};
const ref = REFS.find(
  (candidate) =>
    spawnSync('git', ['rev-parse', '--verify', '--quiet', `${candidate}^{commit}`], { cwd: ROOT }).status === 0
);
if (ref === undefined) {
  process.stdout.write(
    '[verify:landing-merge] FAIL — no commit ref (HEAD, origin/main or FETCH_HEAD) could be resolved, so no landing merge could be audited.\n'
  );
  process.exit(1);
}
const { problems, notes } = analyzeLandingMerge({ root: ROOT, ref, config });

for (const note of notes) process.stdout.write(`[verify:landing-merge] ${note}\n`);
if (problems.length > 0) {
  process.stdout.write(
    `[verify:landing-merge] FAIL — a landing merge lost files or edits that had already landed:\n${problems
      .map((problem) => `  - ${problem}`)
      .join('\n')}\n`
  );
  process.exit(1);
}
process.stdout.write(
  '[verify:landing-merge] PASS — the landing merge kept every file and newer copy its parents had; only the merge commit and its two parents were read.\n'
);
