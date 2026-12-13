#!/usr/bin/env tsx
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Stops a landing that would push `main` over the bundle ceiling.
 *
 * `verify:chunks` only reads a `dist/`, and for a long time the only place that built one was the
 * Pages deploy — so a branch could land over the ceiling and `main` stayed red until someone built
 * it by hand. This runs the same build the deploy runs, then the same budget check, inside the
 * Merge Train, before the merge is pushed. A branch that would arrive over the ceiling is
 * quarantined with one clear line: the ceiling, the measured value and the biggest file in it.
 *
 * PART 2 — FOR AI / DEVELOPERS: `npm run verify:bundle-budget`, one step in
 * `scripts/merge-train.ts#defaultRunChecks`.
 *
 * Build parity is the point. The deploy builds with `--base=/<repo>/` and the dev-preview identity
 * policy (`DEV_PAGES_REPO` names the repo), which decides how big `sitemap.xml` is and therefore how
 * many bytes land in the precache. This script reproduces that from the environment the train
 * already has: the repo from `GITHUB_REPOSITORY` (or the git remote), the base from it, and the
 * identity env passed through untouched. A build here is therefore the deploy's build, not a
 * different one with a different size.
 *
 * Exit codes: 0 under every ceiling, 1 over one (or the build failed), 2 the environment is wrong.
 */

import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(import.meta.dirname, '..');

/** `owner/name` from the environment, else from the git remote, else the dev-preview default. */
export function repositoryName(): string {
  const fromEnv = process.env.GITHUB_REPOSITORY ?? '';
  if (/^[^/]+\/[^/]+$/.test(fromEnv)) return fromEnv;
  const remote = spawnSync('git', ['remote', 'get-url', 'origin'], { cwd: ROOT, encoding: 'utf8' });
  const match = (remote.stdout ?? '').match(/github\.com[:/]([^/]+\/[^/]+?)(?:\.git)?\s*$/);
  return match ? match[1] : 'AskKim/A3-5';
}

/** The dev-preview path this repo is published at, e.g. `/A3-5/`; the deploy builds the same base. */
export function previewBase(repository: string): string {
  return process.env.BASE_PATH ?? `/${repository.split('/')[1] ?? 'A3-5'}/`;
}

/**
 * One line for the train's quarantine reason (140 characters once the status is written), built from
 * the check's own failure lines so the number quoted is the number measured.
 *
 * The check already says what is over and by how much; `verify-chunk-graph.ts` names the biggest file
 * in the precache and boot sets, which is the file that grew. This keeps the first such line and
 * drops the guidance paragraphs.
 */
export function summariseBudgetFailure(stderr: string): string {
  const lines = stderr
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.startsWith('- '));
  const first = lines[0];
  if (!first) return 'the bundle budget check failed without naming a ceiling';
  return first.replace(/^-\s*/, '');
}

export function verifyBundleBudget(repository = repositoryName(), base = previewBase(repository)): number {
  const build = spawnSync('npx', ['vite', 'build', '--base', base], {
    cwd: ROOT,
    encoding: 'utf8',
    env: { ...process.env, GITHUB_REPOSITORY: repository },
  });

  if (build.status !== 0) {
    const tail = `${build.stderr ?? ''}\n${build.stdout ?? ''}`
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .slice(-6)
      .join('\n');
    console.error(`[verify:bundle-budget] FAIL — the build failed, so no budget could be measured:\n${tail}`);
    return 1;
  }
  console.log(`[verify:bundle-budget] built the tree the deploy would build (base ${base}).`);

  const check = spawnSync('npx', ['tsx', 'scripts/verify-chunk-graph.ts'], {
    cwd: ROOT,
    encoding: 'utf8',
    env: process.env,
  });

  if (check.stdout) process.stdout.write(check.stdout);
  if (check.stderr) process.stderr.write(check.stderr);

  if (check.status === 0) {
    console.log('[verify:bundle-budget] PASS — a merge of this tree stays under every bundle ceiling.');
    return 0;
  }

  const reason = summariseBudgetFailure(check.stderr ?? '');
  console.error(`[verify:bundle-budget] FAIL — this tree is over a bundle ceiling: ${reason}`);
  console.error(
    '[verify:bundle-budget] The deploy would go red after the merge. Cut the growth (lazy-load, split, or drop what nothing reachable uses); do not re-record the ceiling on the way past.'
  );
  return 1;
}

if (process.argv[1] !== undefined && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exit(verifyBundleBudget());
}
