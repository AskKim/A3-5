/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Comparator tests for `npm run verify:test-baseline`: a gate that cannot be proved to fail is not a
 * gate. Each case runs the real CLI as a child process against a throwaway root, with a prepared
 * vitest JSON report, so the exit codes and printed lines are what CI will see.
 *
 * The three cases the work order asks for are here: an unlisted failure must fail, a listed failure
 * must pass, and a list that grew against its base must fail. A fourth case pins the red suite with
 * no named failing test, because that shape would otherwise read as green.
 */

import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = process.cwd();
const SCRIPT = join(ROOT, 'scripts/verify-test-baseline.ts');
const TSX_LOADER = join(ROOT, 'node_modules/tsx/dist/loader.mjs');
const LIST_REL = 'docs/agent/known-red-tests.json';
const FILE_REL = 'src/example/__tests__/sample.test.ts';
const FAILING_ID = `${FILE_REL} > sample suite keeps the save handler on the litter path`;

const LISTED = {
  tests: [
    {
      test: FAILING_ID,
      reason: 'fixture: the save handler is known red on main',
      added: '2026-12-13',
    },
  ],
};

/** A vitest JSON report with one failing test in one file. */
const report = (fullName: string, status = 'failed'): unknown => ({
  numTotalTests: 1,
  numFailedTests: status === 'failed' ? 1 : 0,
  testResults: [
    {
      name: join(ROOT, FILE_REL),
      status,
      assertionResults: [{ fullName, title: fullName, status, failureMessages: ['boom'] }],
    },
  ],
});

/** A throwaway repo root: the current list, the base list, and the prepared report. */
function fixture(current: unknown, base: unknown | null, vitest: unknown): string {
  const dir = mkdtempSync(join(tmpdir(), 'test-baseline-'));
  mkdirSync(join(dir, 'docs/agent'), { recursive: true });
  // The report names the repo root; move those paths inside the fixture root so the gate reads
  // the ids the same way it will in CI.
  const localReport = JSON.parse(JSON.stringify(vitest)) as { testResults?: { name: string }[] };
  if (Array.isArray(localReport.testResults)) {
    for (const suite of localReport.testResults) suite.name = suite.name.replace(ROOT, dir);
  }
  writeFileSync(join(dir, LIST_REL), JSON.stringify(current, null, 2));
  writeFileSync(join(dir, 'report.json'), JSON.stringify(localReport, null, 2));
  if (base !== null) writeFileSync(join(dir, 'base.json'), JSON.stringify(base, null, 2));
  return dir;
}

/** Run the real gate; the relative paths are resolved inside the fixture root. */
function run(dir: string, base = 'base.json') {
  return spawnSync(
    process.execPath,
    ['--import', TSX_LOADER, SCRIPT, '--root', dir, '--results', 'report.json', '--base-file', base],
    { cwd: ROOT, encoding: 'utf8' }
  );
}

describe('verify:test-baseline comparator', () => {
  it('fails when one test fails and is not on the list', () => {
    const res = run(fixture({ tests: [] }, { tests: [] }, report(`sample suite another test`)));
    expect(res.status).toBe(1);
    expect(res.stdout).toContain(`x ${FILE_REL} > sample suite another test`);
    expect(res.stdout).toContain('are not on');
  });

  it('passes when the failing test is on the list, and reports it', () => {
    const res = run(fixture(LISTED, LISTED, report(FAILING_ID.split(' > ')[1])));
    expect(res.status).toBe(0);
    expect(res.stdout).toContain(`LISTED ${FAILING_ID}`);
    expect(res.stdout).toContain('PASS');
  });

  it('fails when the list grew against the base list', () => {
    const res = run(fixture(LISTED, { tests: [] }, report(FAILING_ID.split(' > ')[1])));
    expect(res.status).toBe(1);
    expect(res.stdout).toContain('grew from 0 to 1');
    expect(res.stdout).toContain(`+ ${FAILING_ID}`);
  });

  it('fails when a test file is red without a named failing test', () => {
    const broken = { testResults: [{ name: join(ROOT, FILE_REL), status: 'failed', assertionResults: [] }] };
    const res = run(fixture({ tests: [] }, { tests: [] }, broken));
    expect(res.status).toBe(1);
    expect(res.stdout).toContain('(test file failed without a named test)');
  });

  it('seeds the list when the base has no list file, and says so', () => {
    const dir = fixture(LISTED, null, report(FAILING_ID.split(' > ')[1]));
    const res = run(dir, 'missing-base.json');
    expect(res.status).toBe(0);
    expect(res.stdout).toContain('SEEDING');
  });

  it('blocks a report with no testResults instead of reading it as zero failures', () => {
    for (const broken of [{}, { testResults: [] }, { testResults: 'not-an-array' }]) {
      const res = run(fixture({ tests: [] }, { tests: [] }, broken));
      expect(res.status).toBe(2);
      expect(res.stdout).toContain('BLOCKED');
      expect(res.stdout).toContain('has no testResults');
    }
  });

  it('blocks and names the file when the vitest JSON report is missing', () => {
    const dir = fixture({ tests: [] }, { tests: [] }, report('a sample'));
    rmSync(join(dir, 'report.json'));
    const res = run(dir);
    expect(res.status).toBe(2);
    expect(res.stdout).toContain('BLOCKED');
    expect(res.stdout).toContain('cannot read the vitest JSON report at report.json');
  });
});
