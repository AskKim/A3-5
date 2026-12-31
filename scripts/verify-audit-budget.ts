/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The all-modules build (`npm run build:audit`) ships every module, including
 * the ones the release hides, and it is what the hidden-build scenarios and `REFLOW_AUDIT=1` read.
 * This gate bounds its weight. Its JavaScript total is not a hand-raised number: the ceiling is the
 * release build's own total plus one stated allowance, so the release growing lifts the ceiling by
 * the same bytes and only the dev-only weight has to fit inside the allowance.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `npm run verify:audit-budget -- --build` (the form in `scripts/gates.json` and CI) owns both
 * builds: it builds the all-modules bundle and measures it, then builds the release bundle and
 * measures its total JavaScript, and only then judges. Two builds, because one `dist/` cannot hold
 * both directions and this gate is the only place that needs both at once. `dist/` is left as the
 * keeper release build, never as an audit build or the dev preview, even when the caller's
 * environment sets `DEV_PAGES_REPO` (the Merge Train does): the release total must be the keeper's
 * and `verify:bundle-budget --reuse-keeper-dist` reuses this `dist/` as the keeper tree.
 *
 * It checks three things:
 *
 *   - chunk count (`dist/assets/*.js`), against `auditBuild.chunkCount` — a hard number, because a
 *     chunk costs a fetch, not a byte;
 *   - the largest code chunk, with the declared data chunks (`dataChunks`) left out, against
 *     `auditBuild.largestChunkKiB`, because those are prose and have their own derived ceiling;
 *   - total JavaScript, against **the release build's own total + `AUDIT_ALLOWANCE_KIB`**. This one
 *     is derived, not recorded: until this change it was a hand number that the shipped app's growth
 *     and the hidden modules' growth both pushed, so a page like Storage Stress had to raise it, and
 *     the next branch that added JavaScript quarantined on a ceiling nobody had moved yet.
 *
 * `auditBuild.totalJsKiB` in `scripts/chunk-budget.json` stays a RECORD of the last measured total
 * (and `releaseTotalJsKiB` the release total it was measured beside) so a reader can see the absolute
 * figure and repeat the arithmetic. Neither is a cap.
 *
 * `--write-audit-budget` re-records those two absolutes. It needs `--build`, because the release
 * total cannot be measured from an audit `dist/`.
 *
 * Run from `scripts/verify-hidden-builds.ts` after its scenarios (with `--build`: that script has
 * just put a hidden build in `dist/`, not an audit one). Exit codes: 0 under every ceiling, 1 over
 * one (or a build failed), 2 the dist is not an audit build or the budget has no `auditBuild` block.
 */

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { buildNpmCommand } from './lib/processCommand';

const ROOT = path.resolve(import.meta.dirname, '..');
const DIST = path.join(ROOT, 'dist');
const BUDGET_PATH = path.join(ROOT, 'scripts', 'chunk-budget.json');

/**
 * How much JavaScript the all-modules build may carry ON TOP OF the release build's own total.
 *
 * What it covers: every dev-only screen the release omits — Admin and its cluster (the module chart,
 * the Hide Module Helper, Prompts Directory, Suggestion Backlog, Admin Workflows, the Run page,
 * Storage Stress) and the hidden content modules the audit build ships and the release does not
 * (economics, judge, client CRM, reports, feed, journal, shows, genetics, calendar, e-LEGS, the
 * 4-H/FFA record books, the binder and card exports, and the prompt corpus their directory page
 * renders). Measured on 2026-12-13: release 3,465 KiB, all-modules 5,472 KiB, a real difference of
 * 2,007 KiB. 2,112 leaves 105 KiB — enough for a new dev-only screen or two, and a bound on the rest.
 *
 * The prompt corpus is 711 KiB of that difference, so a large run of prompt additions eats this
 * headroom before it reaches the data ceiling in `chunk-budget.json` (`prompts-prose`). If that
 * becomes the line that stops ordinary work, split the corpus rather than raise this number.
 */
const AUDIT_ALLOWANCE_KIB = 2112;

interface AuditBudget {
  reason?: string;
  chunkCount: number;
  largestChunkKiB: number;
  /** The last measured all-modules total. A record, never a ceiling. */
  totalJsKiB: number;
  /** The release total measured beside it, so a reader can repeat the ceiling arithmetic. */
  releaseTotalJsKiB?: number;
  totalJsKiBReason?: string;
}

interface ChunkBudgetFile {
  dataChunks?: readonly string[];
  auditBuild?: AuditBudget;
}

const toKiB = (bytes: number) => Math.ceil(bytes / 1024);

/** A refusal this script reports itself (exit 2); thrown, so the builds can still be restored. */
class AuditRefusal extends Error {}

function fail(message: string): never {
  throw new AuditRefusal(message);
}

/** `dist/hidden-omitted.json` is the build's own statement that it ships every module. */
function assertAuditBuild(): void {
  const marker = path.join(DIST, 'hidden-omitted.json');
  if (!fs.existsSync(marker)) {
    fail('the all-modules build wrote no `dist/hidden-omitted.json`, so there is nothing to measure.');
  }
  const manifest = JSON.parse(fs.readFileSync(marker, 'utf8')) as { auditBuild?: boolean };
  if (manifest.auditBuild !== true) {
    fail(
      'the `dist/` in front of this gate is a release build (`hidden-omitted.json` says `auditBuild: false`), and this gate only measures the all-modules build.'
    );
  }
}

interface AuditMeasurement {
  chunkCount: number;
  largestName: string;
  largestKiB: number;
  totalBytes: number;
  totalJsKiB: number;
}

function measureAudit(): AuditMeasurement {
  assertAuditBuild();
  const budget = JSON.parse(fs.readFileSync(BUDGET_PATH, 'utf8')) as ChunkBudgetFile;
  const dataChunks = budget.dataChunks ?? [];
  const assets = path.join(DIST, 'assets');
  const files = fs.readdirSync(assets).filter((file) => file.endsWith('.js'));
  if (files.length === 0) fail(`\`${path.relative(ROOT, assets)}\` holds no JavaScript, so nothing could be measured.`);
  const sizes = files.map((file) => ({ file, bytes: fs.statSync(path.join(assets, file)).size }));
  const isData = (file: string) => dataChunks.some((name) => file.startsWith(`${name}-`) || file === `${name}.js`);
  const code = sizes.filter((entry) => !isData(entry.file)).sort((left, right) => right.bytes - left.bytes);
  const largest = code[0] ?? sizes.sort((left, right) => right.bytes - left.bytes)[0];
  const totalBytes = sizes.reduce((sum, entry) => sum + entry.bytes, 0);
  return {
    chunkCount: sizes.length,
    largestName: largest.file,
    largestKiB: toKiB(largest.bytes),
    totalBytes,
    totalJsKiB: toKiB(totalBytes),
  };
}

/** The released bundle's own total JavaScript: the other half of the derived ceiling. */
function measureReleaseTotalBytes(): number {
  const assets = path.join(DIST, 'assets');
  const files = fs.readdirSync(assets).filter((file) => file.endsWith('.js'));
  if (files.length === 0) fail(`\`${path.relative(ROOT, assets)}\` holds no JavaScript after the release build.`);
  return files.reduce((sum, file) => sum + fs.statSync(path.join(assets, file)).size, 0);
}

/** Judge the measured all-modules build. Returns the exit code. */
function checkAuditBudget(measured: AuditMeasurement, releaseTotalBytes: number): number {
  const budget = JSON.parse(fs.readFileSync(BUDGET_PATH, 'utf8')) as ChunkBudgetFile;

  if (!budget.auditBuild) {
    fail(
      '`scripts/chunk-budget.json` has no `auditBuild` block, so the all-modules build has no ceiling — record it with `npx tsx scripts/verify-audit-budget.ts --build --write-audit-budget` in the commit that sets it.'
    );
  }

  if (process.argv.includes('--write-audit-budget')) {
    if (process.env.A35_BASELINE_WRITE !== '1') {
      console.error('[verify:audit-budget] FAIL — baseline was not rewritten: --write-audit-budget requires A35_BASELINE_WRITE=1 set by hand in your shell. No npm script sets it, so a gate cannot rewrite its own baseline.');
      process.exit(1);
    }
    budget.auditBuild = {
      reason:
        budget.auditBuild.reason ??
        'The all-modules build (`npm run build:audit`) ships every hidden module, and the hidden-build scenarios and `REFLOW_AUDIT=1` read it, so its own size is recorded here and checked by `npm run verify:audit-budget`.',
      chunkCount: measured.chunkCount,
      largestChunkKiB: measured.largestKiB,
      totalJsKiB: measured.totalJsKiB,
      releaseTotalJsKiB: toKiB(releaseTotalBytes),
      totalJsKiBReason: budget.auditBuild.totalJsKiBReason,
    };
    fs.writeFileSync(BUDGET_PATH, `${JSON.stringify(budget, null, 2)}\n`);
    console.log(
      `[verify:audit-budget] WROTE scripts/chunk-budget.json auditBuild — ${measured.chunkCount} chunk(s), largest ${measured.largestKiB} KiB (${measured.largestName}), ${measured.totalJsKiB} KiB of JavaScript beside a ${toKiB(releaseTotalBytes)} KiB release total.`
    );
    return 0;
  }

  // Derived, never recorded: the release's own bytes plus the one allowance above.
  const totalCeilingBytes = releaseTotalBytes + AUDIT_ALLOWANCE_KIB * 1024;
  const totalCeilingKiB = toKiB(totalCeilingBytes);
  const headroomKiB = ((totalCeilingBytes - measured.totalBytes) / 1024).toFixed(1);

  const ceilings: readonly { label: string; measured: number; ceiling: number; unit: string }[] = [
    { label: 'chunk count', measured: measured.chunkCount, ceiling: budget.auditBuild.chunkCount, unit: '' },
    {
      label: `largest code chunk (${measured.largestName})`,
      measured: measured.largestKiB,
      ceiling: budget.auditBuild.largestChunkKiB,
      unit: ' KiB',
    },
    { label: 'total JavaScript', measured: measured.totalJsKiB, ceiling: totalCeilingKiB, unit: ' KiB' },
  ];

  const failures = ceilings.filter((entry) => entry.measured > entry.ceiling);
  const warnings = ceilings.filter((entry) => entry.measured < entry.ceiling * 0.95);

  for (const warning of warnings) {
    console.warn(
      `[verify:audit-budget] WARNING — ${warning.label}: ${warning.measured}${warning.unit} is well under the ${warning.ceiling}${warning.unit} ceiling — tighten it with --build --write-audit-budget in the commit that made the cut.`
    );
  }

  if (failures.length > 0) {
    console.error(`[verify:audit-budget] FAIL — ${failures.length} audit-build ceiling(s) crossed:`);
    for (const entry of failures) {
      console.error(
        `  - ${entry.label}: ${entry.measured}${entry.unit} exceeds the ${entry.ceiling}${entry.unit} audit-build ceiling`
      );
    }
    if (failures.some((entry) => entry.label === 'total JavaScript')) {
      console.error(
        `[verify:audit-budget] The total ceiling is the release's own ${toKiB(releaseTotalBytes)} KiB + the ${AUDIT_ALLOWANCE_KIB} KiB dev-only allowance, so a release that grew already moved it. Over the line means the dev-only screens grew: cut a hidden screen's bytes, or raise AUDIT_ALLOWANCE_KIB with the measurement in the same commit.`
      );
    } else {
      console.error(
        '[verify:audit-budget] The audit build is the all-modules build, so a cut belongs in what it ships or in how it is chunked — not in this file. Re-record with --write-audit-budget only when the cut is in the same commit.'
      );
    }
    return 1;
  }

  console.log(
    `[verify:audit-budget] PASS — all-modules build: ${measured.chunkCount} chunk(s), largest code chunk ${measured.largestKiB} KiB (${measured.largestName}), ${measured.totalJsKiB} KiB of JavaScript against a derived ceiling of ${totalCeilingKiB} KiB (release ${toKiB(releaseTotalBytes)} KiB + ${AUDIT_ALLOWANCE_KIB} KiB allowance; ${headroomKiB} KiB spare).`
  );
  return 0;
}

/** Run one npm build script, keeping the caller's environment and adding only what the mode needs. */
function runBuild(script: string, extraEnv: NodeJS.ProcessEnv): { ok: boolean; output: string } {
  const npm = buildNpmCommand(['run', script]);
  const result = spawnSync(npm.command, npm.args, {
    cwd: ROOT,
    encoding: 'utf8',
    shell: npm.shell,
    env: { ...process.env, NODE_ENV: 'production', ...extraEnv },
  });
  const error = result.error ? `\n${result.error.message}` : '';
  return {
    ok: result.status === 0,
    output: `${result.stdout ?? ''}${result.stderr ?? ''}${error}`,
  };
}

function tail(output: string, lines = 8): string {
  return output.split('\n').slice(-lines).join('\n');
}

if (!process.argv.includes('--build')) {
  console.error(
    '[verify:audit-budget] FAIL — this gate derives the all-modules ceiling from the release build\u2019s own total, and one `dist/` cannot hold both builds. Run `npm run verify:audit-budget -- --build` (the form in scripts/gates.json and CI), which builds both and leaves the release build in `dist/`.'
  );
  process.exit(2);
}

let exitCode = 0;
let measured: AuditMeasurement | null = null;
let releaseTotalBytes = 0;

console.log('[verify:audit-budget] --build: building the all-modules bundle (`npm run build:audit`)');
const auditBuild = runBuild('build:audit', { PEDIGREE_HIDDEN_AUDIT: '1' });
if (!auditBuild.ok) {
  console.error(`[verify:audit-budget] FAIL — the all-modules build failed:\n${tail(auditBuild.output)}`);
  exitCode = 1;
} else {
  try {
    measured = measureAudit();
  } catch (error) {
    if (!(error instanceof AuditRefusal)) throw error;
    console.error(`[verify:audit-budget] FAIL — ${error.message}`);
    exitCode = 2;
  }
}

// The ceiling half. It is also what puts the shipped tree back in `dist/`: this gate measures a mode
// nobody ships, and leaving its output in place would judge the next reader's tree against it.
console.log('[verify:audit-budget] --build: building the keeper release bundle, whose own total sets the ceiling');
// `runBuild` spreads `process.env` under `extraEnv`, so an unset variable is overridden with an empty
// string rather than deleted. The dev-preview identity makes `npm run build` ship the Admin cluster
// (114 chunks) instead of the keeper tree (107 chunks), so a reused `dist/` would fail the keeper
// budget with the preview count.
const env: NodeJS.ProcessEnv = { ...process.env, PEDIGREE_HIDDEN_AUDIT: '', DEV_PAGES_REPO: '' };
const releaseBuild = runBuild('build', env);
if (!releaseBuild.ok) {
  console.error(`[verify:audit-budget] FAIL — the release build failed:\n${tail(releaseBuild.output)}`);
  if (exitCode === 0) exitCode = 1;
} else {
  try {
    releaseTotalBytes = measureReleaseTotalBytes();
    console.log('[verify:audit-budget] restored the release build in dist/.');
  } catch (error) {
    if (!(error instanceof AuditRefusal)) throw error;
    console.error(`[verify:audit-budget] FAIL — ${error.message}`);
    if (exitCode === 0) exitCode = 2;
  }
}

if (exitCode === 0 && measured !== null) {
  try {
    exitCode = checkAuditBudget(measured, releaseTotalBytes);
  } catch (error) {
    if (!(error instanceof AuditRefusal)) throw error;
    console.error(`[verify:audit-budget] FAIL — ${error.message}`);
    exitCode = 2;
  }
}

process.exit(exitCode);
