#!/usr/bin/env tsx
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Runs the whole unit suite and fails only when a test that is red is not
 * already written down in `docs/agent/known-red-tests.json`. A test on that list is printed with its
 * reason and does not stop the merge. The list can only shrink: this check refuses a list that names
 * a test the list on `main` does not already name, so nobody can hide a new failure by adding a row.
 *
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Known-red test baseline (`scripts/verify-test-baseline.ts`).
 *
 * The required `Test, Typecheck & Build` check runs about forty static gates but not the unit suite,
 * so `main` could show the required check green while `Coverage` was red. This gate closes that hole
 * without moving the coverage floor (the owner's 2026-12-11 ruling keeps `Coverage` report-only): it
 * runs the suite, collects the failing test ids, and compares them with the committed list.
 *
 * A test id is `<file relative to the repo root> > <fullName from the vitest JSON report>`. A test
 * file that fails without naming a failed test (an import error, an unhandled rejection) is recorded
 * as `<file> > (test file failed without a named test)`, because a red suite with no red test would
 * otherwise read as green.
 *
 *   - the current list must exist, parse, and carry a non-empty `reason` and a `YYYY-MM-DD` `added`
 *     for every entry; a duplicate id is a failure;
 *   - the base list is the same file on `origin/main`: every current id must already be in it, so
 *     the list can only shrink. A branch that adds the file for the first time is a seeding run:
 *     the base has no file, the run says `SEEDING`, and later runs are strict;
 *   - `--results <file>` reads a prepared vitest JSON report (CI reuses the coverage run's report;
 *     the fixture tests use it too) instead of running the suite again;
 *   - the suite runs once, with the JSON reporter, into a temporary file outside the tree. A listed
 *     failure is reported and not fatal; a failure that is not listed exits 1; a listed test that is
 *     green now is reported so the list can be shortened in the same change.
 *   - the report is evidence, not an optional input: a missing/unreadable report, invalid JSON, or a
 *     report with no non-empty `testResults` array exits 2 instead of passing as "0 failing tests".
 *
 * Exit codes: 0 all failures are listed (or none), 1 an unlisted failure or a list that grew or is
 * malformed, 2 the check could not be evaluated (base unreadable, suite could not start, no report,
 * or a malformed/empty report).
 * Exit 2 is never a pass.
 *
 * The comparison is exported as pure functions, so `src/domain/__tests__/testBaseline.test.ts`
 * proves the gate fails on an unlisted failure and on a grown list without a suite run per case.
 */

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/** One test already known red on `main`, with why it is red and when it was written down. */
export interface KnownRedEntry {
  test: string;
  reason: string;
  added: string;
}

/** What the committed list says, or why it cannot be used. */
export interface KnownRedList {
  entries: KnownRedEntry[];
  problems: string[];
}

/** The five-line answer the check prints and acts on. */
export interface BaselineComparison {
  failing: string[];
  listed: string[];
  unlisted: string[];
  grown: string[];
  greenListed: string[];
}

const LIST_PATH = 'docs/agent/known-red-tests.json';
const SUITE_ERROR_SUFFIX = ' > (test file failed without a named test)';
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/** One `docs/agent/known-red-tests.json` document as data; a bad row is a problem, not a skip. */
export function parseKnownRed(raw: unknown): KnownRedList {
  const problems: string[] = [];
  if (typeof raw !== 'object' || raw === null) {
    return { entries: [], problems: ['the list is not a JSON object with a "tests" array'] };
  }
  const tests = (raw as { tests?: unknown }).tests;
  if (!Array.isArray(tests)) {
    return { entries: [], problems: ['the list has no "tests" array'] };
  }
  const entries: KnownRedEntry[] = [];
  const seen = new Set<string>();
  tests.forEach((row, index) => {
    if (typeof row !== 'object' || row === null) {
      problems.push(`entry ${index + 1} is not an object`);
      return;
    }
    const { test, reason, added } = row as Record<string, unknown>;
    if (typeof test !== 'string' || test.trim() === '') {
      problems.push(`entry ${index + 1} has no "test" id`);
      return;
    }
    if (typeof reason !== 'string' || reason.trim() === '') {
      problems.push(`entry ${index + 1} ("${test}") has no "reason"`);
    }
    if (typeof added !== 'string' || !DATE_RE.test(added)) {
      problems.push(`entry ${index + 1} ("${test}") needs an "added" date as YYYY-MM-DD`);
    }
    if (seen.has(test)) problems.push(`entry ${index + 1} repeats "${test}"`);
    seen.add(test);
    entries.push({ test, reason: typeof reason === 'string' ? reason : '', added: typeof added === 'string' ? added : '' });
  });
  return { entries, problems };
}

/** Every failing test id in a vitest JSON report, including a file that failed with no named test. */
export function failingTests(report: unknown, root: string = process.cwd()): string[] {
  const results = (report as { testResults?: unknown }).testResults;
  if (!Array.isArray(results)) return [];
  const ids: string[] = [];
  for (const suite of results) {
    if (typeof suite !== 'object' || suite === null) continue;
    const suiteRecord = suite as { name?: unknown; status?: unknown; assertionResults?: unknown };
    if (typeof suiteRecord.name !== 'string') continue;
    const absolute = path.isAbsolute(suiteRecord.name)
      ? suiteRecord.name
      : path.resolve(root, suiteRecord.name);
    const relative = path.relative(root, absolute).split(path.sep).join('/');
    const assertions = Array.isArray(suiteRecord.assertionResults) ? suiteRecord.assertionResults : [];
    let named = 0;
    for (const assertion of assertions) {
      if (typeof assertion !== 'object' || assertion === null) continue;
      const row = assertion as { fullName?: unknown; status?: unknown };
      if (row.status !== 'failed') continue;
      named += 1;
      const fullName = typeof row.fullName === 'string' ? row.fullName : '';
      ids.push(`${relative} > ${fullName}`);
    }
    if (named === 0 && suiteRecord.status === 'failed') ids.push(`${relative}${SUITE_ERROR_SUFFIX}`);
  }
  return ids;
}

/** The comparison as data: never prints, never exits, never reads the clock or the disk. */
export function compareFailures(
  failing: string[],
  entries: KnownRedEntry[],
  baseIds: string[] | null
): BaselineComparison {
  const uniqueFailing = [...new Set(failing)].sort();
  const listedIds = new Set(entries.map((entry) => entry.test));
  const listed = uniqueFailing.filter((id) => listedIds.has(id));
  const unlisted = uniqueFailing.filter((id) => !listedIds.has(id));
  const failingSet = new Set(uniqueFailing);
  const greenListed = entries.map((entry) => entry.test).filter((id) => !failingSet.has(id));
  const grown = baseIds === null ? [] : entries.map((entry) => entry.test).filter((id) => !baseIds.includes(id));
  return { failing: uniqueFailing, listed, unlisted, grown, greenListed };
}

function fail(code: number, message: string): never {
  process.stdout.write(`[verify:test-baseline] ${code === 2 ? 'BLOCKED' : 'FAIL'} — ${message}\n`);
  process.exit(code);
}

function git(root: string, args: string[]): { status: number; output: string } {
  const result = spawnSync('git', args, { cwd: root, encoding: 'utf8' });
  return { status: result.status ?? 1, output: `${result.stdout ?? ''}${result.stderr ?? ''}` };
}

/** The list file inside one commit, or `null` when that commit has no such file. */
function listAtRef(root: string, ref: string, listRel: string): string | null | undefined {
  const read = git(root, ['show', `${ref}:${listRel}`]);
  if (read.status === 0) return read.output;
  if (/does not exist in|exists on disk, but not in|path .* does not exist/i.test(read.output)) return null;
  return undefined;
}

/** Parse one raw list for its ids; a malformed base list cannot be trusted for the growth check. */
function idsOf(raw: string, label: string): string[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (error) {
    // The list is this gate's input, so a parse failure must stop the run and name the file.
    fail(2, `${label} is not valid JSON: ${String(error)}`);
  }
  const list = parseKnownRed(parsed);
  if (list.problems.length > 0) {
    fail(2, `${label} cannot be read, so the list cannot be compared: ${list.problems.join('; ')}`);
  }
  return list.entries.map((entry) => entry.test);
}

function runSuite(root: string): string {
  const outputFile = path.join(os.tmpdir(), `pedigree-test-baseline-${process.pid}.json`);
  fs.rmSync(outputFile, { force: true });
  const result = spawnSync(
    'npm',
    ['run', '--silent', 'test', '--', '--reporter=json', `--outputFile=${outputFile}`],
    { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 25 * 60 * 1000 }
  );
  if (!fs.existsSync(outputFile)) {
    const detail = `${result.stdout ?? ''}${result.stderr ?? ''}`.trim().split('\n').slice(-4).join('\n');
    fail(2, `the suite produced no JSON report (exit ${result.status ?? 'unknown'}).\n${detail}`);
  }
  const raw = fs.readFileSync(outputFile, 'utf8');
  fs.rmSync(outputFile, { force: true });
  return raw;
}

function argValue(args: string[], name: string): string | undefined {
  const at = args.indexOf(name);
  return at >= 0 && args[at + 1] ? args[at + 1] : undefined;
}

function main(): void {
  const args = process.argv.slice(2);
  const root = path.resolve(argValue(args, '--root') ?? process.cwd());
  const listRel = LIST_PATH;
  const listFile = path.resolve(root, listRel);

  if (!fs.existsSync(listFile)) {
    fail(1, `${listRel} is missing. The known-red list is the only thing that keeps a listed red test from blocking a merge.`);
  }
  const current = parseKnownRed(JSON.parse(fs.readFileSync(listFile, 'utf8')) as unknown);
  if (current.problems.length > 0) {
    fail(1, `${listRel} is malformed:\n  - ${current.problems.join('\n  - ')}`);
  }

  let baseIds: string[] | null = null;
  const baseFile = argValue(args, '--base-file');
  let baseLabel = '';
  if (baseFile !== undefined) {
    const absolute = path.resolve(root, baseFile);
    baseLabel = baseFile;
    baseIds = fs.existsSync(absolute) ? idsOf(fs.readFileSync(absolute, 'utf8'), baseFile) : null;
  } else {
    const refs = ['origin/main', 'main', 'FETCH_HEAD'];
    let raw: string | null | undefined;
    for (const ref of refs) {
      raw = listAtRef(root, ref, listRel);
      if (raw !== undefined) {
        baseLabel = ref;
        break;
      }
    }
    if (raw === undefined) {
      git(root, ['fetch', '--depth=1', '--quiet', 'origin', 'main']);
      for (const ref of ['origin/main', 'FETCH_HEAD']) {
        raw = listAtRef(root, ref, listRel);
        if (raw !== undefined) {
          baseLabel = ref;
          break;
        }
      }
    }
    if (raw === undefined) {
      fail(2, 'cannot read the list on origin/main. Fetch main, because growth cannot be judged without it.');
    }
    baseIds = raw === null ? null : idsOf(raw, `${listRel} on ${baseLabel}`);
  }

  if (baseIds !== null) {
    const baseSet = new Set(baseIds);
    const grown = current.entries.map((entry) => entry.test).filter((id) => !baseSet.has(id));
    if (grown.length > 0) {
      process.stdout.write(
        `[verify:test-baseline] FAIL — ${listRel} grew from ${baseIds.length} to ${current.entries.length} ` +
          `entr${current.entries.length === 1 ? 'y' : 'ies'} against ${baseLabel}. The list may only shrink: fix a listed test instead of listing a new one.\n`
      );
      for (const id of grown) process.stdout.write(`  + ${id}\n`);
      process.exit(1);
    }
  }

  const resultsArg = argValue(args, '--results');
  let rawReport: string;
  if (resultsArg !== undefined) {
    try {
      rawReport = fs.readFileSync(path.resolve(root, resultsArg), 'utf8');
    } catch (error) {
      // A missing or unreadable report is blocked evidence, not a pass; fail(2) names the path below.
      fail(
        2,
        `cannot read the vitest JSON report at ${resultsArg}: ${error instanceof Error ? error.message : String(error)}`
      );
    }
  } else {
    rawReport = runSuite(root);
  }
  let report: unknown;
  try {
    report = JSON.parse(rawReport);
  } catch (error) {
    // The suite report is this gate's only evidence, so an unreadable one must stop the run.
    fail(2, `the vitest JSON report is not valid JSON: ${String(error)}`);
  }
  if (report === null || typeof report !== 'object' || Array.isArray(report)) {
    fail(2, 'the vitest JSON report is not an object with testResults');
  }
  const testResults = (report as { testResults?: unknown }).testResults;
  if (!Array.isArray(testResults) || testResults.length === 0) {
    fail(2, 'the vitest JSON report has no testResults; the suite did not run or the report was truncated');
  }

  const comparison = compareFailures(failingTests(report, root), current.entries, baseIds);
  const total = (report as { numTotalTests?: unknown }).numTotalTests;

  if (comparison.unlisted.length > 0) {
    process.stdout.write(
      `[verify:test-baseline] FAIL — ${comparison.unlisted.length} failing test(s) are not on ${listRel}:\n`
    );
    for (const id of comparison.unlisted) process.stdout.write(`  x ${id}\n`);
    process.stdout.write(
      '  A new red test blocks the merge. Fix it, or have the owner add it with a real reason.\n'
    );
    process.exit(1);
  }

  if (baseIds === null) {
    process.stdout.write(
      `[verify:test-baseline] SEEDING — ${baseLabel || 'the base'} has no ${listRel}, so this run records the first list. ` +
        'Every later run may only shrink it.\n'
    );
  }
  for (const id of comparison.listed) {
    const entry = current.entries.find((candidate) => candidate.test === id);
    process.stdout.write(`[verify:test-baseline] LISTED ${id} — ${entry?.reason ?? 'no reason'}\n`);
  }
  if (comparison.greenListed.length > 0) {
    process.stdout.write(
      `[verify:test-baseline] NOTE — ${comparison.greenListed.length} listed test(s) are green now; remove them from ${listRel} when you can:\n`
    );
    for (const id of comparison.greenListed) process.stdout.write(`  - ${id}\n`);
  }
  const ran = typeof total === 'number' ? `${total} test(s)` : 'the suite';
  process.stdout.write(
    comparison.failing.length === 0
      ? `[verify:test-baseline] PASS — ${ran} ran and none failed. The list may only shrink.\n`
      : `[verify:test-baseline] PASS — ${ran} ran, ${comparison.failing.length} failed, and all of them are on the known-red list. The list may only shrink.\n`
  );
}

if (process.argv[1] !== undefined && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
