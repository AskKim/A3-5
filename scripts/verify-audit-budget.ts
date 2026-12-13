/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The all-modules build (`npm run build:audit`) ships every module, including
 * the ones the release hides, and it is what the hidden-build scenarios and `REFLOW_AUDIT=1` read. No
 * gate measured it, so it could grow run after run with nothing to compare it to. This one does: it
 * reads that build's own numbers and fails when any of them passes the ceiling recorded for it.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `npm run verify:audit-budget` — needs an audit `dist/` and refuses anything else, because a release
 * build measured against audit ceilings would pass while proving nothing. It checks three things,
 * each against `auditBuild` in `scripts/chunk-budget.json`:
 *
 *   - chunk count (`dist/assets/*.js`), the file the browser must fetch each time one is opened;
 *   - the largest code chunk, with the declared data chunks (`dataChunks`) left out, because those
 *     are prose and have their own derived ceiling in the release budget;
 *   - total JavaScript, so a hundred small extra chunks cannot hide under a flat largest-chunk line.
 *
 * `--write-audit-budget` re-records the three numbers, exactly like `verify-chunk-graph.ts
 * --write-budget`: it belongs in the commit that makes the cut, never in the commit that hides one.
 *
 * `--build` makes this one command measure a build nobody has to prepare: it runs `npm run
 * build:audit`, checks the result, and rebuilds the release bundle in a `finally`-shaped tail so
 * `dist/` is never left as an audit build. That form is what `scripts/gates.json` and CI run
 * (`npm run verify:audit-budget -- --build`), because a gate that needs a `dist/` nobody produced is
 * a gate no automated run can pass — which is how this ceiling stayed red for a day.
 *
 * Run from `scripts/verify-hidden-builds.ts` after its scenarios (no `--build`: that script has just
 * built the audit bundle), or on its own with `--build`. Exit codes: 0 under every ceiling, 1 over
 * one (or a build failed), 2 the dist is not an audit build or the budget has no `auditBuild` block.
 */

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const DIST = path.join(ROOT, 'dist');
const BUDGET_PATH = path.join(ROOT, 'scripts', 'chunk-budget.json');

interface AuditBudget {
  reason?: string;
  chunkCount: number;
  largestChunkKiB: number;
  totalJsKiB: number;
}

interface ChunkBudgetFile {
  dataChunks?: readonly string[];
  auditBuild?: AuditBudget;
}

const toKiB = (bytes: number) => Math.ceil(bytes / 1024);

/** A refusal this script reports itself (exit 2); thrown, so a `--build` run can restore `dist/` first. */
class AuditRefusal extends Error {}

function fail(message: string): never {
  throw new AuditRefusal(message);
}

/** `dist/hidden-omitted.json` is the build's own statement that it ships every module. */
function assertAuditBuild(): void {
  const marker = path.join(DIST, 'hidden-omitted.json');
  if (!fs.existsSync(marker)) {
    fail('there is no `dist/hidden-omitted.json`, so there is no build to measure — run `npm run build:audit` first.');
  }
  const manifest = JSON.parse(fs.readFileSync(marker, 'utf8')) as { auditBuild?: boolean };
  if (manifest.auditBuild !== true) {
    fail(
      'the `dist/` in front of this gate is a release build (`hidden-omitted.json` says `auditBuild: false`), and this gate only measures the all-modules build — run `npm run build:audit` first, and rebuild the release copy afterwards.'
    );
  }
}

function measure(): { chunkCount: number; largestName: string; largestKiB: number; totalJsKiB: number } {
  const budget = JSON.parse(fs.readFileSync(BUDGET_PATH, 'utf8')) as ChunkBudgetFile;
  const dataChunks = budget.dataChunks ?? [];
  const assets = path.join(DIST, 'assets');
  const files = fs.readdirSync(assets).filter((file) => file.endsWith('.js'));
  if (files.length === 0) fail(`\`${path.relative(ROOT, assets)}\` holds no JavaScript, so nothing could be measured.`);
  const sizes = files.map((file) => ({ file, bytes: fs.statSync(path.join(assets, file)).size }));
  const isData = (file: string) => dataChunks.some((name) => file.startsWith(`${name}-`) || file === `${name}.js`);
  const code = sizes.filter((entry) => !isData(entry.file)).sort((left, right) => right.bytes - left.bytes);
  const largest = code[0] ?? sizes.sort((left, right) => right.bytes - left.bytes)[0];
  return {
    chunkCount: sizes.length,
    largestName: largest.file,
    largestKiB: toKiB(largest.bytes),
    totalJsKiB: toKiB(sizes.reduce((sum, entry) => sum + entry.bytes, 0)),
  };
}

/** Measure the `dist/` in front of this gate and judge it. Returns the exit code. */
function checkAuditBudget(): number {
  assertAuditBuild();
  const budget = JSON.parse(fs.readFileSync(BUDGET_PATH, 'utf8')) as ChunkBudgetFile;
  const measured = measure();

  if (process.argv.includes('--write-audit-budget')) {
    budget.auditBuild = {
      reason:
        budget.auditBuild?.reason ??
        'The all-modules build (`npm run build:audit`) ships every hidden module, and the hidden-build scenarios and `REFLOW_AUDIT=1` read it, so its own size is recorded here and checked by `npm run verify:audit-budget`.',
      chunkCount: measured.chunkCount,
      largestChunkKiB: measured.largestKiB,
      totalJsKiB: measured.totalJsKiB,
    };
    fs.writeFileSync(BUDGET_PATH, `${JSON.stringify(budget, null, 2)}\n`);
    console.log(
      `[verify:audit-budget] WROTE scripts/chunk-budget.json auditBuild — ${measured.chunkCount} chunk(s), largest ${measured.largestKiB} KiB (${measured.largestName}), ${measured.totalJsKiB} KiB of JavaScript.`
    );
    return 0;
  }

  if (!budget.auditBuild) {
    fail(
      '`scripts/chunk-budget.json` has no `auditBuild` block, so the all-modules build has no ceiling — record it with `npx tsx scripts/verify-audit-budget.ts --write-audit-budget` in the commit that sets it.'
    );
  }

  const ceilings: readonly { label: string; measured: number; ceiling: number; unit: string }[] = [
    { label: 'chunk count', measured: measured.chunkCount, ceiling: budget.auditBuild.chunkCount, unit: '' },
    {
      label: `largest code chunk (${measured.largestName})`,
      measured: measured.largestKiB,
      ceiling: budget.auditBuild.largestChunkKiB,
      unit: ' KiB',
    },
    { label: 'total JavaScript', measured: measured.totalJsKiB, ceiling: budget.auditBuild.totalJsKiB, unit: ' KiB' },
  ];

  const failures = ceilings.filter((entry) => entry.measured > entry.ceiling);
  const warnings = ceilings.filter((entry) => entry.measured < entry.ceiling * 0.95);

  for (const warning of warnings) {
    console.warn(
      `[verify:audit-budget] WARNING — ${warning.label}: ${warning.measured}${warning.unit} is well under the ${warning.ceiling}${warning.unit} ceiling — tighten it with --write-audit-budget in the commit that made the cut.`
    );
  }

  if (failures.length > 0) {
    console.error(`[verify:audit-budget] FAIL — ${failures.length} audit-build ceiling(s) crossed:`);
    for (const entry of failures) {
      console.error(
        `  - ${entry.label}: ${entry.measured}${entry.unit} exceeds the ${entry.ceiling}${entry.unit} audit-build ceiling`
      );
    }
    console.error(
      '[verify:audit-budget] The audit build is the all-modules build, so a cut belongs in what it ships or in how it is chunked — not in this file. Re-record with --write-audit-budget only when the cut is in the same commit.'
    );
    return 1;
  }

  console.log(
    `[verify:audit-budget] PASS — all-modules build: ${measured.chunkCount} chunk(s), largest code chunk ${measured.largestKiB} KiB (${measured.largestName}), ${measured.totalJsKiB} KiB of JavaScript — every audit-build ceiling held.`
  );
  return 0;
}

/** Run one npm build script, keeping the caller's environment and adding only what the mode needs. */
function runBuild(script: string, extraEnv: NodeJS.ProcessEnv): { ok: boolean; output: string } {
  const result = spawnSync('npm', ['run', script], {
    cwd: ROOT,
    encoding: 'utf8',
    env: { ...process.env, NODE_ENV: 'production', ...extraEnv },
  });
  return { ok: result.status === 0, output: `${result.stdout ?? ''}${result.stderr ?? ''}` };
}

const builds = process.argv.includes('--build');
let exitCode = 0;

if (builds) {
  console.log('[verify:audit-budget] --build: building the all-modules bundle (`npm run build:audit`)');
  const auditBuild = runBuild('build:audit', { PEDIGREE_HIDDEN_AUDIT: '1' });
  if (!auditBuild.ok) {
    console.error(
      `[verify:audit-budget] FAIL — the all-modules build failed, so no ceiling could be measured:\n${auditBuild.output
        .split('\n')
        .slice(-8)
        .join('\n')}`
    );
    exitCode = 1;
  }
}

if (exitCode === 0) {
  try {
    exitCode = checkAuditBudget();
  } catch (error) {
    if (!(error instanceof AuditRefusal)) throw error;
    console.error(`[verify:audit-budget] FAIL — ${error.message}`);
    exitCode = 2;
  }
}

if (builds) {
  // `dist/` belongs to the release build: this gate measures a mode nobody ships, and leaving its
  // output in place would judge the next reader's tree against an audit build.
  const env: NodeJS.ProcessEnv = { ...process.env };
  delete env.PEDIGREE_HIDDEN_AUDIT;
  const restore = runBuild('build', env);
  if (!restore.ok) {
    console.error(
      `[verify:audit-budget] FAIL — the release build could not be restored into dist/:\n${restore.output
        .split('\n')
        .slice(-8)
        .join('\n')}`
    );
    if (exitCode === 0) exitCode = 1;
  } else {
    console.log('[verify:audit-budget] restored the release build in dist/.');
  }
}

process.exit(exitCode);
