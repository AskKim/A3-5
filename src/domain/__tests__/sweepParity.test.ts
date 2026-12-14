/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Sweep-table parity tests: the third leg of `verify:sweep-parity` reads the Phase 1 table in
 * `AGENTS.md` and refuses a table that skips a gate CI runs or that runs the suite twice.
 *
 * The gate is driven for real against a throwaway workspace, because the failure worth catching is
 * the one the repo's own table committed — a gate CI runs that the sweep never named — and because a
 * check that only ever reads the repository's current table cannot show that it fails at all.
 *
 * Each case calls the exported `checkSweepParity(root)` in this process against its own fixture
 * directory: the gate is a pure function of a root, so a child Node start per case bought nothing and
 * cost 3.8 s. One CLI case stays, because the exit code and the printed lines are what a sweep reads.
 */

import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { type SweepParityReport, checkSweepParity } from '../../../scripts/verify-sweep-parity';

const ROOT = process.cwd();
const SCRIPT = join(ROOT, 'scripts/verify-sweep-parity.ts');
// The one CLI case keeps the loader path: each fixture cwd has no `node_modules` to resolve `tsx` from.
const TSX_LOADER = join(ROOT, 'node_modules/tsx/dist/loader.mjs');

/** A chain, its CI twin, and the five build-only gates the script knows by name. */
const PACKAGE = {
  scripts: {
    verify: 'npm run lint && npm run verify:improvements && npm run verify:coverage',
    lint: 'tsc --noEmit',
    'verify:improvements': 'tsx scripts/improvements.ts',
    'verify:coverage': 'vitest run --coverage',
    build: 'vite build',
    'verify:chunks': 'tsx scripts/chunks.ts',
    'verify:hidden-omission': 'tsx scripts/hidden.ts',
    'verify:reflow-browser': 'tsx scripts/reflow-browser.ts',
    'verify:site-identity': 'tsx scripts/identity.ts',
    'preflight:lint': 'node preflight.mjs',
  },
};

const CI = `name: CI
on: [push]
jobs:
  verify:
    runs-on: ubuntu-latest
    steps:
      - name: Lint
        run: npm run lint
      - name: Registry and suite
        run: |
          npm run verify:improvements
          npm run verify:coverage
      - name: Build
        run: npm run build
      - name: Chunk graph
        run: npm run verify:chunks
      - name: Hidden modules
        run: npm run verify:hidden-omission
      - name: Reflow browser
        run: npm run verify:reflow-browser
      - name: Site identity
        run: npm run verify:site-identity -- --base="/fixture/"
      - name: Browser reflow
        run: npm run verify:reflow-browser
`;

const TABLE = `| # | Step | Command |
| --- | --- | --- |
| 1 | Install | \`npm ci\` |
| 2 | Typecheck | \`npm run lint\` (\`tsc --noEmit\`) |
| 3 | Aggregate | \`npm run verify\` — the chain once |
| 4 | Build | \`npm run build\` |
| 4b | Chunk graph | \`npm run verify:chunks\` |
| 4c | Hidden modules | \`npm run verify:hidden-omission\` |
| 4d | Site identity | \`npm run verify:site-identity -- --base="/fixture/"\` |
| 4e | Reflow browser | \`npm run verify:reflow-browser\` |`;

/** The release workflow: one aggregate gate step, then the build and the gates that read it. */
const RELEASE = `name: Release
on: [workflow_dispatch]
jobs:
  release-pwa:
    runs-on: ubuntu-latest
    steps:
      - name: Tests and every gate
        run: |
          npm test
          npm run verify:gates
      - name: Build
        run: npm run build -- --base=/
      - name: Bundle gates
        run: |
          npm run verify:chunks
          npm run verify:hidden-omission
`;

/** The APK workflow: the same aggregate, a build, and nothing hand-picked. */
const ANDROID = `name: Build Android APK
on: [push]
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - name: Install, tests and every gate
        run: |
          npm ci
          npm test
          npm run verify:gates
      - name: Build
        run: npm run build -- --base=/
`;

/** The shape the release shipped with: a hand-picked subset and no aggregate. */
const withoutAggregate = (release: string) =>
  release.replace('          npm run verify:gates\n', '          npm run verify:improvements\n');

const withExtraGate = (release: string) =>
  release.replace(
    '          npm run verify:gates\n',
    '          npm run verify:gates\n          npm run verify:improvements\n'
  );

const withoutHiddenModules = (table: string) =>
  table
    .split('\n')
    .filter((line) => !line.includes('Hidden modules'))
    .join('\n');

/** The shape a workspace has once `verify:gates` is the parallel runner reading `scripts/gates.json`. */
const LISTS_PACKAGE = {
  scripts: {
    verify: 'npm run verify:gates && npm run verify:coverage',
    'verify:gates': 'tsx scripts/run-gates.ts',
    lint: 'tsc --noEmit',
    'verify:improvements': 'tsx scripts/improvements.ts',
    'verify:coverage': 'vitest run --coverage',
    build: 'vite build',
    'verify:chunks': 'tsx scripts/chunks.ts',
    'verify:hidden-omission': 'tsx scripts/hidden.ts',
    'verify:reflow-browser': 'tsx scripts/reflow-browser.ts',
    'verify:site-identity': 'tsx scripts/identity.ts',
    'preflight:lint': 'node preflight.mjs',
  },
};

/**
 * A throwaway workspace whose Phase 1 table is `table`, whose release workflow is `release` and whose
 * APK workflow is `android`; `gates` writes the optional `scripts/gates.json` list.
 */
function fixture(
  table = TABLE,
  release: string | null = RELEASE,
  android: string | null = ANDROID,
  pkg: typeof PACKAGE = PACKAGE,
  gates: string[] | null = null
): string {
  const dir = mkdtempSync(join(tmpdir(), 'sweep-parity-'));
  mkdirSync(join(dir, '.github/workflows'), { recursive: true });
  mkdirSync(join(dir, 'docs/agent/rules'), { recursive: true });
  writeFileSync(join(dir, 'package.json'), JSON.stringify(pkg, null, 2));
  if (gates !== null) {
    mkdirSync(join(dir, 'scripts'), { recursive: true });
    writeFileSync(join(dir, 'scripts/gates.json'), JSON.stringify(gates, null, 2));
  }
  writeFileSync(join(dir, '.github/workflows/ci.yml'), CI);
  if (release !== null) writeFileSync(join(dir, '.github/workflows/release.yml'), release);
  if (android !== null) writeFileSync(join(dir, '.github/workflows/build-android-apk.yml'), android);
  writeFileSync(
    join(dir, 'docs/agent/rules/FULL_SWEEP_RUNBOOK.md'),
    `# Rules\n\n## Full sweep\n\n### Phase 1 — The repo's own gates\n\n${table}\n\n### Phase 2 — Environment\n\nReport.\n`
  );
  return dir;
}

/** The gate run in this process against `dir`; `problems` joined as one report for the assertions. */
const check = (dir: string): SweepParityReport & { report: string } => {
  const result = checkSweepParity(dir);
  return { ...result, report: result.problems.join('\n') };
};

describe('sweep-table parity', () => {
  it('accepts a table that names the aggregate and every build-only gate', () => {
    const res = check(fixture());
    expect(res.problems).toEqual([]);
    expect(res.summary).toContain('[verify:sweep-parity] PASS');
  });

  it('fails when CI runs a build-only gate the table never names', () => {
    const res = check(fixture(withoutHiddenModules(TABLE)));
    expect(res.problems.length).toBeGreaterThan(0);
    expect(res.report).toContain('verify:hidden-omission');
    expect(res.report).toContain('build-only gate');
  });

  it('fails when a command cell runs the bare test script', () => {
    const res = check(fixture(`${TABLE}\n| 4f | Tests | \`npm test\` (\`vitest run\`) |`));
    expect(res.report).toContain('runs a bare `npm test`');
  });

  it('is not satisfied by prose that merely mentions the command', () => {
    const res = check(
      fixture(`${withoutHiddenModules(TABLE)}\n\nThe hidden-module gate is \`npm run verify:hidden-omission\`.`)
    );
    expect(res.problems.length).toBeGreaterThan(0);
    expect(res.report).toContain('verify:hidden-omission');
  });

  it('is not satisfied by an unbackticked mention inside the command cell', () => {
    const table = TABLE.replace(
      '| 4c | Hidden modules | `npm run verify:hidden-omission` |',
      '| 4c | Hidden modules | run npm run verify:hidden-omission after the build |'
    );
    expect(table).not.toContain('`npm run verify:hidden-omission` |');
    const res = check(fixture(table));
    expect(res.report).toContain('verify:hidden-omission');
  });

  it('fails when the release hand-picks gates instead of running the aggregate', () => {
    const res = check(fixture(TABLE, withoutAggregate(RELEASE)));
    expect(res.report).toContain('npm run verify:gates');
    expect(res.report).toContain('verify:improvements');
  });

  it('fails when the release runs a chain gate on its own beside the aggregate', () => {
    const res = check(fixture(TABLE, withExtraGate(RELEASE)));
    expect(res.report).toContain('verify:improvements');
    expect(res.report).toContain('on its own beside the aggregate');
  });

  it('fails when the APK workflow hand-picks gates instead of running the aggregate', () => {
    const res = check(fixture(TABLE, RELEASE, withoutAggregate(ANDROID)));
    expect(res.report).toContain('build-android-apk.yml');
    expect(res.report).toContain('npm run verify:gates');
    expect(res.report).toContain('verify:improvements');
  });

  it('fails when a shipping workflow is missing', () => {
    const res = check(fixture(TABLE, RELEASE, null));
    expect(res.report).toContain('build-android-apk.yml');
  });

  it('fails when the release workflow is missing', () => {
    const res = check(fixture(TABLE, null));
    expect(res.report).toContain('release.yml');
  });

  it('expands verify:gates from scripts/gates.json when the script calls run-gates.ts', () => {
    const green = check(fixture(TABLE, RELEASE, ANDROID, LISTS_PACKAGE, ['lint', 'verify:improvements']));
    expect(green.problems).toEqual([]);
    expect(green.summary).toContain('[verify:sweep-parity] PASS');

    // A gate the list names and CI never runs is drift the expansion has to expose.
    const ghost = check(fixture(TABLE, RELEASE, ANDROID, LISTS_PACKAGE, ['lint', 'verify:ghost']));
    expect(ghost.report).toContain('verify:ghost');
  });

  it('fails when a row promises a gate CI never runs', () => {
    const res = check(fixture(`${TABLE}\n| 4e | Ghost | \`npm run verify:ghost\` |`));
    expect(res.report).toContain('verify:ghost');
    expect(res.report).toContain('CI never does');
  });

  it('CLI smoke: the script still prints the PASS line and exits 0 on a green fixture', () => {
    const res = spawnSync(process.execPath, ['--import', TSX_LOADER, SCRIPT], {
      cwd: fixture(),
      encoding: 'utf8',
    });
    expect(res.status).toBe(0);
    expect(res.stdout).toContain('[verify:sweep-parity] PASS');
  });
});
