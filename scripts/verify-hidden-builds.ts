/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Builds the app with modules hidden, four ways, and checks the result the same
 * way a release is checked: is every omitted screen really gone, and does the chunk graph still hold?
 * Run it before shipping a release whose `MODULE_STATUS` hides anything. It takes a few minutes
 * because each flip is a full production build, and it always puts the switch back and rebuilds the
 * all-active bundle before it exits.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `npm run verify:hidden-builds` — deliberately **not** in the `verify` chain or in CI: the chain is
 * about the all-active bundle, and three extra production builds on every workflow would buy a
 * release mode CI never builds. `verify:sweep-parity` therefore sees nothing to reconcile.
 *
 * Each scenario edits exactly one file, `src/app/moduleHiderIds.ts`, flipping the named ids from
 * `'active'` to `'hidden'`, then runs `npm run build`, `npm run verify:hidden-omission`,
 * `npm run verify:hidden-boot` and `npm run verify:chunks` against that `dist/`. The boot gate runs
 * here because it is the only place a hidden build ever exists: CI and the gates build the all-active
 * bundle, where nothing is hidden and the boot closure has nothing to judge. The `all-content`
 * scenario found a hidden module in boot once; without this line nothing re-tests it. The original
 * bytes are kept in memory and written back in a `finally`, which also refuses to overwrite the file
 * if something else changed it while the script ran — a hand edit made mid-run is a person's work,
 * not this script's to discard.
 *
 * What each flip is for: the admin cascade proves an owned screen follows its owner and that the
 * omission gate agrees; all fifteen content modules is the worst case for the chunk graph, where a
 * frozen cycle collapses into a subset of itself and must warn rather than fail (IMP-398);
 * `stub-shapes` proves the route-less shapes — a lazy modal's chunk leaving through a dynamic-import
 * redirect, and a panel shared by a format family applying only once every id in that family is off.
 *
 * The old `route-less` flip (ocr-parser) is retired rather than kept: that module is hidden at rest,
 * and a flip assumes an all-active tree, so the scenario could only ever throw. Its payload proof is
 * the all-active build's own `verify:hidden-omission`, which records the 6.8 MB engine leaving.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {
  CONTENT_MODULE_IDS,
  FRAMEWORK_MODULE_IDS,
  MODULE_STATUS,
} from '../src/app/moduleHiderIds.ts';

const ROOT = path.resolve(import.meta.dirname, '..');
const HIDER = path.join(ROOT, 'src', 'app', 'moduleHiderIds.ts');

const ALL_MODULE_IDS: readonly string[] = [...FRAMEWORK_MODULE_IDS, ...CONTENT_MODULE_IDS];

interface Scenario {
  readonly id: string;
  readonly label: string;
  readonly hide: readonly string[];
}

const SCENARIOS: readonly Scenario[] = [
  // The ids here must be `active` at rest, or the scenario flips nothing and this script refuses it.
  // `breeding` owns `growth` in `MODULE_OWNERS`, so hiding the owner must take the child out with it;
  // `memo` is an independent live screen that keeps the graph the shape the old three-screen cascade
  // had. When the hidden set moves again, re-point this list at modules the release still ships.
  {
    id: 'owner-cascade',
    label: 'breeding and growth (breeding owns growth), with memo as an independent live screen',
    hide: ['breeding', 'growth', 'memo'],
  },
  {
    id: 'all-content',
    label: 'every content module (the worst case for the chunk graph)',
    hide: [...CONTENT_MODULE_IDS],
  },
  {
    id: 'stub-shapes',
    label:
      'healthReference, ics-calendar and every importer (lazy modals stubbed and the shared importer panel stubbed once its whole family is off)',
    hide: ['healthReference', 'ics-calendar', 'csv-importer', 'herdboss', 'evans-importer'],
  },
];

interface GateResult {
  readonly ok: boolean;
  readonly summary: string;
  readonly failures: readonly string[];
  readonly staleWarnings: number;
  readonly shortenedWarnings: number;
}

interface ScenarioResult {
  readonly scenario: Scenario;
  readonly buildOk: boolean;
  readonly omission: GateResult;
  readonly boot: GateResult;
  readonly chunks: GateResult;
}

const RELATIVE_HIDER = path.relative(ROOT, HIDER);

function fail(message: string): never {
  throw new Error(message);
}

function escapeForRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Flip the named ids to `hidden`, touching nothing else in the file. */
function withHidden(source: string, ids: readonly string[]): string {
  let next = source;
  for (const id of ids) {
    if (!ALL_MODULE_IDS.includes(id)) {
      fail(`"${id}" is not a registered module id — see FRAMEWORK_MODULE_IDS / CONTENT_MODULE_IDS`);
    }
    if (MODULE_STATUS[id as keyof typeof MODULE_STATUS] === 'hidden') {
      // Already hidden on this tree — the release ships without it whatever this scenario asks for,
      // so there is nothing to flip. The scenario is still valid: what it audits is the build this
      // hide list produces, not the word it started from. The caller fails a scenario that changes
      // nothing, so this cannot quietly turn an audit into a no-op.
      continue;
    }
    if (MODULE_STATUS[id as keyof typeof MODULE_STATUS] !== 'active') {
      fail(`"${id}" has no usable status word in MODULE_STATUS`);
    }
    const pattern = new RegExp(`^(\\s*)'?${escapeForRegExp(id)}'?:\\s*'active',`, 'gm');
    const matches = next.match(pattern) ?? [];
    if (matches.length !== 1) {
      fail(`expected exactly one MODULE_STATUS line for "${id}", found ${matches.length}`);
    }
    next = next.replace(pattern, `$1'${id}': 'hidden',`);
  }
  return next;
}

function runNpm(args: readonly string[], env?: NodeJS.ProcessEnv): { ok: boolean; output: string } {
  try {
    const output = execFileSync('npm', [...args], {
      cwd: ROOT,
      encoding: 'utf8',
      stdio: 'pipe',
      env: { ...process.env, ...env },
    });
    return { ok: true, output };
  } catch (error) {
    // Returned { ok: false, output } lets caller report build failure details.
    const failure = error as { stdout?: string; stderr?: string; message?: string };
    return {
      ok: false,
      output: `${failure.stdout ?? ''}${failure.stderr ?? ''}${failure.stdout ? '' : (failure.message ?? '')}`,
    };
  }
}

function gateResult(args: readonly string[], tag: string): GateResult {
  const { ok, output } = runNpm(args);
  const lines = output.split('\n').map((line) => line.trimEnd());
  const summary = [...lines].reverse().find((line) => line.startsWith(`[${tag}] PASS`) || line.startsWith(`[${tag}] FAIL`));
  return {
    ok,
    summary: summary ?? (ok ? 'ran without a verdict line' : 'failed without a verdict line'),
    failures: lines.filter((line) => line.startsWith(`[${tag}] FAIL`) || line.startsWith('  - ') || line.startsWith('  + ')),
    staleWarnings: lines.filter((line) => line.includes('stale allowlist entry')).length,
    shortenedWarnings: lines.filter((line) => line.includes('frozen cycle shortened by a hidden build')).length,
  };
}

function restore(original: string): boolean {
  const onDisk = fs.existsSync(HIDER) ? fs.readFileSync(HIDER, 'utf8') : '';
  if (onDisk === original) return true;
  const flipped = SCENARIOS.some((scenario) => {
    try {
      return onDisk === withHidden(original, scenario.hide);
    } catch {
      // Absence is the answer: missing manifest means scenario did not match.
      return false;
    }
  });
  if (!flipped) {
    console.error(
      `[verify:hidden-builds] REFUSING to restore ${RELATIVE_HIDER}: it changed while this script ran and the change is not ours. Inspect it before rebuilding.`
    );
    return false;
  }
  fs.writeFileSync(HIDER, original);
  return fs.readFileSync(HIDER, 'utf8') === original;
}

function parseOnly(argv: readonly string[]): readonly string[] | null {
  const index = argv.indexOf('--only');
  if (index === -1) return null;
  const wanted = argv[index + 1];
  if (!wanted) fail('--only needs a scenario id');
  const ids = wanted.split(',').map((value) => value.trim()).filter(Boolean);
  for (const id of ids) {
    if (!SCENARIOS.some((scenario) => scenario.id === id)) {
      fail(`unknown scenario "${id}"; known: ${SCENARIOS.map((scenario) => scenario.id).join(', ')}`);
    }
  }
  return ids;
}

const original = fs.readFileSync(HIDER, 'utf8');
const only = parseOnly(process.argv.slice(2));
const scenarios = only ? SCENARIOS.filter((scenario) => only.includes(scenario.id)) : SCENARIOS;
const results: ScenarioResult[] = [];
let restoreOk = true;
let audit: GateResult | null = null;

try {
  for (const scenario of scenarios) {
    console.log(`[verify:hidden-builds] ${scenario.id}: ${scenario.label}`);
    const flipped = withHidden(original, scenario.hide);
    if (flipped === original) {
      fail(`scenario "${scenario.id}" hides nothing this tree still ships; every id it names is already hidden at rest`);
    }
    fs.writeFileSync(HIDER, flipped);
    const build = runNpm(['run', 'build'], { NODE_ENV: 'production' });
    if (!build.ok) {
      console.error(build.output.split('\n').slice(-20).join('\n'));
    }
    const omission = gateResult(['run', 'verify:hidden-omission'], 'verify:hidden-omission');
    // The boot closure of a hidden build: a module the flip took out of the UI must not still be
    // fetched before the first paint.
    const boot = gateResult(['run', 'verify:hidden-boot'], 'verify:hidden-boot');
    const chunks = gateResult(['run', 'verify:chunks'], 'verify:chunks');
    results.push({ scenario, buildOk: build.ok, omission, boot, chunks });
  }
} finally {
  restoreOk = restore(original);
  if (restoreOk) {
    // The all-modules build is the one mode nobody ships and, until this gate, nothing measured. It
    // is built here because this command already owns "build a mode and judge it"; the release build
    // goes back on disk afterwards, so `dist/` is never left as an audit build.
    console.log('[verify:hidden-builds] building the all-modules bundle for its own size gate');
    const auditBuild = runNpm(['run', 'build:audit'], { NODE_ENV: 'production' });
    if (!auditBuild.ok) console.error(auditBuild.output.split('\n').slice(-20).join('\n'));
    // `--build`: the gate derives its total ceiling from the release build's own size, so it owns
    // both builds rather than measuring this audit `dist/` alone. It leaves the release build behind.
    audit = auditBuild.ok
      ? gateResult(['run', 'verify:audit-budget', '--', '--build'], 'verify:audit-budget')
      : null;

    console.log(`[verify:hidden-builds] restored ${RELATIVE_HIDER}; rebuilding the all-active bundle`);
    const rebuild = runNpm(['run', 'build'], { NODE_ENV: 'production' });
    if (!rebuild.ok) {
      console.error(rebuild.output.split('\n').slice(-20).join('\n'));
      restoreOk = false;
    }
  }
}

let failures = 0;
for (const result of results) {
  const verdict = result.buildOk && result.omission.ok && result.boot.ok && result.chunks.ok;
  if (!verdict) failures += 1;
  console.log(`[verify:hidden-builds] ${verdict ? 'PASS' : 'FAIL'} — ${result.scenario.id}`);
  console.log(`  build            ${result.buildOk ? 'ok' : 'failed'}`);
  console.log(`  omission         ${result.omission.summary}`);
  console.log(`  boot             ${result.boot.summary}`);
  console.log(`  chunks           ${result.chunks.summary}`);
  console.log(
    `  cycle warnings   ${result.chunks.staleWarnings} stale, ${result.chunks.shortenedWarnings} shortened`
  );
  for (const line of [...result.omission.failures, ...result.boot.failures, ...result.chunks.failures]) {
    console.log(`  ${line}`);
  }
}
if (audit !== null) {
  if (!audit.ok) failures += 1;
  console.log(`[verify:hidden-builds] ${audit.ok ? 'PASS' : 'FAIL'} — audit-build size`);
  console.log(`  budget           ${audit.summary}`);
  for (const line of audit.failures) console.log(`  ${line}`);
} else if (restoreOk) {
  failures += 1;
  console.log('[verify:hidden-builds] FAIL — audit-build size (the all-modules build did not build)');
}
if (!restoreOk) failures += 1;

console.log(
  `[verify:hidden-builds] ${failures === 0 ? 'PASS' : 'FAIL'} — ${results.length} hidden build(s), ${failures} problem(s); ${RELATIVE_HIDER} ${restoreOk ? 'is back to all-active' : 'was NOT restored'}`
);
process.exit(failures === 0 ? 0 : 1);
