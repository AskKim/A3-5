#!/usr/bin/env tsx
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Runs the whole unit suite and measures coverage only for the source files
 * that changed against the previous main. A shared-layer change, a coverage-infrastructure change,
 * a large diff or a manual full run measures the whole repo instead.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `npm run verify:coverage` entry. CI sets `COVERAGE_BASE_REF` (or passes `--base <ref>`) so a
 * push or landing measures coverage for the changed source files only while still running every
 * test file and writing the full `coverage/vitest-report.json` that `verify:test-baseline` reads.
 * Without a base ref the command is the unchanged whole-repo run (`verify`, local milestone runs
 * and workflow_dispatch). Floors in `vitest.config.ts` keep their values; a scoped slice cannot
 * judge a whole-area floor, so `vitest.config.ts` leaves the floors unjudged for that slice and
 * the full run (local `verify:coverage`, manual dispatch, daily measurement) judges them.
 *
 * Whole-repo coverage still runs for:
 *   - coverage measurement inputs (`vitest.config.ts`, `package.json`, lockfile, tsconfig files,
 *     this script, `verify-zero-coverage.ts`, `verify-test-baseline.ts`, `.github/workflows/ci.yml`);
 *   - shared layers `src/engine/**` and `src/features/**`, because a change there can move coverage
 *     in every area;
 *   - more than `MAX_SCOPED_FILES` changed source files;
 *   - a missing or zero base ref (first push), or a base whose merge base cannot be computed (for
 *     example a shallow clone CI could not deepen). Such a fallback logs a clear FALLBACK line
 *     with the reason and still runs the full coverage gate.
 */

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildNodeCliCommand } from './lib/processCommand.ts';

/** Above this many changed source files, one whole-repo measurement is cheaper and simpler. */
export const MAX_SCOPED_FILES = 40;

/** Shared layers whose changes can move coverage in untouched areas, so they keep the full run. */
const SHARED_LAYER_PREFIXES = ['packages/engine/', 'src/engine/', 'src/features/'] as const;

/** Files that change how coverage is measured; changing one falls back to the whole-repo run. */
const WHOLE_REPO_TRIGGER_PATHS = new Set([
  '.github/workflows/ci.yml',
  'package-lock.json',
  'package.json',
  'scripts/coverage-scope.ts',
  'scripts/verify-test-baseline.ts',
  'scripts/verify-zero-coverage.ts',
  'tsconfig.engine.json',
  'tsconfig.json',
  'vitest.config.ts',
]);

type CoverageMode = 'full' | 'scoped' | 'none';

interface CoverageScope {
  mode: CoverageMode;
  /** Repo-relative source files measured when `mode` is `scoped`. */
  include: string[];
  reason: string;
  /** True when scoping could not be computed, so the full run is an honest fallback. */
  fallback?: boolean;
}

interface CoverageScopeOptions {
  forceFull?: boolean;
  maxScopedFiles?: number;
}

/** Repo-relative path with Windows separators and a leading `./` removed. */
function normalizeRepoPath(input: string): string {
  return input.trim().replace(/\\/g, '/').replace(/^\.\//, '');
}

/** True for a file the aggregate coverage include measures. */
export function isCoveredSourceFile(input: string): boolean {
  const file = normalizeRepoPath(input);
  if (!file.startsWith('src/')) return false;
  if (!/\.(ts|tsx)$/.test(file)) return false;
  if (file.endsWith('.d.ts')) return false;
  if (file.includes('/__tests__/') || file.startsWith('src/__tests__/')) return false;
  if (/\.(test|spec)\.(ts|tsx)$/.test(file)) return false;
  return true;
}

/** Decide full, scoped or no-coverage collection for one diff's changed paths. */
export function resolveCoverageScope(
  changedPaths: readonly string[],
  options: CoverageScopeOptions = {}
): CoverageScope {
  const maxScopedFiles = options.maxScopedFiles ?? MAX_SCOPED_FILES;
  if (options.forceFull) {
    return { mode: 'full', include: [], reason: 'full coverage requested' };
  }
  const paths = [...new Set(changedPaths.map(normalizeRepoPath).filter(Boolean))].sort();
  if (paths.length === 0) {
    return { mode: 'none', include: [], reason: 'no files changed' };
  }
  const trigger = paths.find((file) => WHOLE_REPO_TRIGGER_PATHS.has(file));
  if (trigger !== undefined) {
    return { mode: 'full', include: [], reason: `measurement input changed: ${trigger}` };
  }
  const shared = paths.find(
    (file) =>
      isCoveredSourceFile(file) && SHARED_LAYER_PREFIXES.some((prefix) => file.startsWith(prefix))
  );
  if (shared !== undefined) {
    return { mode: 'full', include: [], reason: `shared layer changed: ${shared}` };
  }
  const include = paths.filter(isCoveredSourceFile);
  if (include.length === 0) {
    return { mode: 'none', include: [], reason: 'no changed src source files' };
  }
  if (include.length > maxScopedFiles) {
    return {
      mode: 'full',
      include: [],
      reason: `${include.length} changed source files exceed the scoped limit of ${maxScopedFiles}`,
    };
  }
  return {
    mode: 'scoped',
    include,
    reason: `${include.length} changed source file${include.length === 1 ? '' : 's'}`,
  };
}

interface GitResult {
  status: number;
  output: string;
}

function git(root: string, args: string[]): GitResult {
  const res = spawnSync('git', args, { cwd: root, encoding: 'utf8' });
  return {
    status: res.status ?? 1,
    output: `${res.stdout ?? ''}${res.stderr ?? ''}`.trim(),
  };
}

export function scopeFromGit(root: string, baseRef: string): CoverageScope {
  if (/^0+$/.test(baseRef)) {
    return { mode: 'full', include: [], reason: 'no previous main commit on this push', fallback: true };
  }
  const base = git(root, ['rev-parse', '--verify', `${baseRef}^{commit}`]);
  if (base.status !== 0) {
    return {
      mode: 'full',
      include: [],
      reason: `base ${baseRef} is not available in this clone`,
      fallback: true,
    };
  }
  const mergeBase = git(root, ['merge-base', base.output, 'HEAD']);
  if (mergeBase.status !== 0) {
    return {
      mode: 'full',
      include: [],
      reason: `no merge base between ${baseRef} and HEAD`,
      fallback: true,
    };
  }
  const diff = git(root, [
    'diff',
    '--name-only',
    '--diff-filter=ACMR',
    '-M',
    `${mergeBase.output}..HEAD`,
  ]);
  if (diff.status !== 0) {
    return { mode: 'full', include: [], reason: 'git diff against the base failed', fallback: true };
  }
  const changed = diff.output.split('\n').map((line) => line.trim()).filter(Boolean);
  return resolveCoverageScope(changed);
}

function printScope(scope: CoverageScope): void {
  if (scope.fallback) {
    console.log(
      `[coverage-scope] FALLBACK to full coverage run: coverage scoping could not be computed (${scope.reason}).`
    );
    console.log(
      '[coverage-scope] running the FULL coverage gate (all tests, coverage floor and zero-coverage check) instead of a scoped run.'
    );
    return;
  }
  const files = scope.include.length > 0 ? ` (${scope.include.join(', ')})` : '';
  console.log(`[coverage-scope] mode=${scope.mode} reason=${scope.reason}${files}`);
  if (scope.mode === 'scoped') {
    console.log(
      '[coverage-scope] scoped coverage measures only the changed source files; whole-area floors stay in vitest.config.ts and are judged by the full run.'
    );
  } else if (scope.mode === 'none') {
    console.log('[coverage-scope] no source file changed: running the full unit suite without coverage collection.');
  }
}

function runCommand(command: string, args: string[], root: string, env: NodeJS.ProcessEnv): number {
  const res = spawnSync(command, args, { cwd: root, env, stdio: 'inherit' });
  return res.status ?? 1;
}

function runVitest(root: string, args: string[], env: NodeJS.ProcessEnv): number {
  const cmd = buildNodeCliCommand(root, 'vitest', 'vitest', args);
  return runCommand(cmd.command, cmd.args, root, env);
}

function runZeroCoverage(root: string, env: NodeJS.ProcessEnv): number {
  const cmd = buildNodeCliCommand(root, 'tsx', 'tsx', ['scripts/verify-zero-coverage.ts']);
  return runCommand(cmd.command, cmd.args, root, env);
}

function argValue(args: readonly string[], name: string): string | undefined {
  const at = args.indexOf(name);
  return at >= 0 && args[at + 1] ? args[at + 1] : undefined;
}

function main(): void {
  const root = process.cwd();
  const args = process.argv.slice(2);
  const forceFull = args.includes('--full') || process.env.COVERAGE_FORCE_FULL === '1';
  const baseRef = (argValue(args, '--base') ?? process.env.COVERAGE_BASE_REF ?? '').trim();

  const scope =
    forceFull || baseRef === ''
      ? { mode: 'full' as const, include: [], reason: forceFull ? 'full coverage requested' : 'full coverage run' }
      : scopeFromGit(root, baseRef);
  printScope(scope);

  fs.mkdirSync(path.join(root, 'coverage'), { recursive: true });
  const baseEnv: NodeJS.ProcessEnv = { ...process.env };
  delete baseEnv.COVERAGE_SCOPE;
  delete baseEnv.COVERAGE_SCOPE_FILES;

  if (scope.mode === 'none') {
    fs.rmSync(path.join(root, 'coverage', 'coverage-summary.json'), { force: true });
    const status = runVitest(
      root,
      ['run', '--reporter=json', '--outputFile=coverage/vitest-report.json'],
      baseEnv
    );
    if (status !== 0) process.exit(status);
    console.log('\n[verify:coverage] PASS — the suite is green; no src file changed, so coverage was not collected.');
    console.log('[verify:coverage] Coverage floor NOT run by this command: run verify:coverage without a base ref for the whole-repo measurement.');
    return;
  }

  const env: NodeJS.ProcessEnv =
    scope.mode === 'scoped'
      ? { ...baseEnv, COVERAGE_SCOPE: 'scoped', COVERAGE_SCOPE_FILES: JSON.stringify(scope.include) }
      : baseEnv;
  const status = runVitest(
    root,
    [
      'run',
      '--coverage',
      '--coverage.reportOnFailure',
      '--reporter=json',
      '--outputFile=coverage/vitest-report.json',
    ],
    env
  );
  if (status !== 0) process.exit(status);
  const zeroStatus = runZeroCoverage(root, baseEnv);
  if (zeroStatus !== 0) process.exit(zeroStatus);

  if (scope.mode === 'scoped') {
    console.log(
      `\n[verify:coverage] PASS — the suite is green and coverage was reported for ${scope.include.length} changed source file${scope.include.length === 1 ? '' : 's'}.`
    );
    console.log(
      '[verify:coverage] Whole-area floors are not judged by a scoped run; the full run (no base ref, workflow_dispatch or the daily measurement) judges them.'
    );
    return;
  }

  console.log('\n[verify:coverage] PASS — the suite and the coverage floor are green.');
  console.log(
    '[verify:coverage] ' +
      (process.env.VERIFY_GATES_SEPARATE === '1'
        ? 'The gate row is its own steps in this job, not this one: coverage alone is not a full verification.'
        : 'Gate half NOT run by this command: this half alone is not a full verification; the verify script runs it first, or run verify:gates on its own.')
  );
}

if (process.argv[1] !== undefined && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
