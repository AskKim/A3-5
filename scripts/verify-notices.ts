#!/usr/bin/env tsx
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The third-party notices tables drifted from the lockfile three times in one
 * day because nothing checked them. This gate reads `package-lock.json` and fails when either
 * `THIRD_PARTY_NOTICES.md` or `public/THIRD_PARTY_NOTICES.txt` is missing a package, has the wrong
 * version or licence, disagrees with the other file, or carries a count or date stamp that does not
 * match its rows. Run `npm run verify:notices -- --write` to rebuild both tables and the stamp from
 * the lockfile instead of editing them by hand.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Notice-table gate (`scripts/verify-notices.ts`). The expected list is the production dependency
 * tree reachable from `packages[""].dependencies` in `package-lock.json`, following each node's
 * `dependencies` and skipping any node with `"dev": true`. Dev-only packages are left out on
 * purpose: they are build and test tools (Vite, Vitest, Tailwind, Playwright and the rest; 567
 * lockfile entries today) and do not ship in the app, while the notices header promises the
 * production dependency tree and both tables already cover zero dev-only packages. Optional and
 * peer dependency edges are not walked; the current production tree has no optional-only nodes and
 * every peer dependency is already a root dependency. Read-only by default; `--write` replaces only
 * the two tables and their stamp, keeping the rest of each file unchanged.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const MD_PATH = 'THIRD_PARTY_NOTICES.md';
export const TXT_PATH = 'public/THIRD_PARTY_NOTICES.txt';
const LOCK_PATH = 'package-lock.json';
const MD_HEADER = '| Package | Version | Licence |';
const MD_SEPARATOR = '| --- | --- | --- |';
const TXT_HEADER = 'Package\tVersion\tLicence';
const STAMP_RE = /\((\d+) packages on (\d{4}-\d{2}-\d{2})\)/;

export interface ExpectedPackage {
  name: string;
  version: string;
  license: string;
}

interface TableRow {
  version: string;
  license: string;
}

interface ParsedTable {
  rows: Map<string, TableRow>;
  rowCount: number;
  stamp: { count: number; date: string } | null;
  problems: string[];
  parsed: boolean;
}

interface CheckResult {
  problems: string[];
  count: number;
}

interface WriteResult extends CheckResult {
  date: string;
}

type UnknownRecord = Record<string, unknown>;

function asRecord(value: unknown): UnknownRecord | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as UnknownRecord)
    : null;
}

function asString(value: unknown): string | null {
  return typeof value === 'string' && value.trim() !== '' ? value.trim() : null;
}

function isRealDate(date: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  );
}

function todayDate(): string {
  return new Date().toISOString().slice(0, 10);
}

/** Build the production dependency tree from a parsed lockfile. */
export function productionPackages(lockRaw: unknown): { packages: ExpectedPackage[]; problems: string[] } {
  const problems: string[] = [];
  const lock = asRecord(lockRaw);
  const packages = lock ? asRecord(lock.packages) : null;
  const root = packages ? asRecord(packages['']) : null;
  const rootDependencies = root ? asRecord(root.dependencies) : null;
  if (!packages || !rootDependencies) {
    return {
      packages: [],
      problems: [`${LOCK_PATH} has no packages[""] dependency map to read the production tree from`],
    };
  }

  const expected = new Map<string, ExpectedPackage>();
  const visiting = new Set<string>();

  const findKey = (name: string): string | null => {
    const direct = `node_modules/${name}`;
    if (Object.prototype.hasOwnProperty.call(packages, direct)) return direct;
    const nested = Object.keys(packages)
      .filter((key) => key.endsWith(`/node_modules/${name}`))
      .sort((a, b) => a.length - b.length || a.localeCompare(b));
    return nested[0] ?? null;
  };

  const walk = (name: string): void => {
    if (visiting.has(name)) return;
    const key = findKey(name);
    const node = key ? asRecord(packages[key]) : null;
    if (!node) {
      problems.push(`${LOCK_PATH} has no entry for production dependency "${name}"`);
      return;
    }
    if (node.dev === true) return;
    const version = asString(node.version);
    const license = asString(node.license);
    if (version === null || license === null) {
      problems.push(
        `${LOCK_PATH}: production package "${name}" has ${version === null ? 'no version' : 'no licence'}`
      );
      return;
    }
    const known = expected.get(name);
    if (known) {
      if (known.version !== version || known.license !== license) {
        problems.push(
          `${LOCK_PATH} has more than one production entry for "${name}" (${known.version}, ${known.license} and ${version}, ${license})`
        );
      }
      return;
    }
    expected.set(name, { name, version, license });
    visiting.add(name);
    const dependencies = asRecord(node.dependencies);
    if (dependencies) {
      for (const dependency of Object.keys(dependencies).sort()) walk(dependency);
    }
    visiting.delete(name);
  };

  for (const dependency of Object.keys(rootDependencies).sort()) walk(dependency);
  return { packages: [...expected.values()].sort((a, b) => a.name.localeCompare(b.name)), problems };
}

function parseStamp(text: string, rel: string, problems: string[]): { count: number; date: string } | null {
  const match = STAMP_RE.exec(text);
  if (!match) {
    problems.push(`${rel}: no "(<count> packages on <date>)" stamp`);
    return null;
  }
  return { count: Number(match[1]), date: match[2] ?? '' };
}

function parseRows(
  cells: string[],
  rel: string,
  lineNumber: number,
  rows: Map<string, TableRow>,
  problems: string[]
): boolean {
  if (cells.length !== 3) {
    problems.push(`${rel}:${lineNumber}: table row must have package, version and licence columns`);
    return false;
  }
  const name = cells[0]?.trim() ?? '';
  const version = cells[1]?.trim() ?? '';
  const license = cells[2]?.trim() ?? '';
  if (name === '' || version === '' || license === '') {
    problems.push(`${rel}:${lineNumber}: table row has an empty package, version or licence`);
    return false;
  }
  if (rows.has(name)) {
    problems.push(`${rel}:${lineNumber}: duplicate table row for "${name}"`);
    return false;
  }
  rows.set(name, { version, license });
  return true;
}

function parseMarkdown(text: string): ParsedTable {
  const lines = text.split(/\r?\n/);
  const problems: string[] = [];
  const rows = new Map<string, TableRow>();
  const headerIndex = lines.indexOf(MD_HEADER);
  if (headerIndex === -1) {
    return {
      rows,
      rowCount: 0,
      stamp: parseStamp(text, MD_PATH, problems),
      problems: [`${MD_PATH}: no "${MD_HEADER}" table header`, ...problems],
      parsed: false,
    };
  }
  if (lines[headerIndex + 1] !== MD_SEPARATOR) {
    problems.push(`${MD_PATH}:${headerIndex + 2}: expected "${MD_SEPARATOR}" below the table header`);
  }
  let rowCount = 0;
  for (let index = headerIndex + 2; index < lines.length; index += 1) {
    const line = lines[index] ?? '';
    if (!line.startsWith('|')) break;
    rowCount += 1;
    const cells = line.split('|').slice(1, -1);
    parseRows(cells, MD_PATH, index + 1, rows, problems);
  }
  const stamp = parseStamp(text, MD_PATH, problems);
  return { rows, rowCount, stamp, problems, parsed: true };
}

function parsePlain(text: string): ParsedTable {
  const lines = text.split(/\r?\n/);
  const problems: string[] = [];
  const rows = new Map<string, TableRow>();
  const headerIndex = lines.indexOf(TXT_HEADER);
  if (headerIndex === -1) {
    return {
      rows,
      rowCount: 0,
      stamp: parseStamp(text, TXT_PATH, problems),
      problems: [`${TXT_PATH}: no "${TXT_HEADER.replace(/\t/g, ' / ')}" table header`, ...problems],
      parsed: false,
    };
  }
  let rowCount = 0;
  for (let index = headerIndex + 1; index < lines.length; index += 1) {
    const line = lines[index] ?? '';
    if (line === '' || line.startsWith('Non-NPM')) break;
    rowCount += 1;
    parseRows(line.split('\t'), TXT_PATH, index + 1, rows, problems);
  }
  const stamp = parseStamp(text, TXT_PATH, problems);
  return { rows, rowCount, stamp, problems, parsed: true };
}

function readText(root: string, rel: string): { text: string | null; problem: string | null } {
  try {
    return { text: fs.readFileSync(path.join(root, ...rel.split('/')), 'utf8'), problem: null };
  } catch {
    // A missing or unreadable file is reported to the caller as a problem.
    return { text: null, problem: `${rel} is missing` };
  }
}

/** Every problem the gate reports for `root`; an empty list is a pass. */
export function checkNotices(root: string = process.cwd()): CheckResult {
  const lock = readText(root, LOCK_PATH);
  if (lock.text === null) return { problems: [lock.problem ?? `${LOCK_PATH} is missing`], count: 0 };
  let lockRaw: unknown;
  try {
    lockRaw = JSON.parse(lock.text) as unknown;
  } catch {
    // Invalid JSON is reported as a problem instead of throwing.
    return { problems: [`${LOCK_PATH} is not valid JSON`], count: 0 };
  }
  const expectedResult = productionPackages(lockRaw);
  const problems = [...expectedResult.problems];
  const expected = new Map(expectedResult.packages.map((entry) => [entry.name, entry]));

  const mdRead = readText(root, MD_PATH);
  const txtRead = readText(root, TXT_PATH);
  if (mdRead.text === null) problems.push(mdRead.problem ?? `${MD_PATH} is missing`);
  if (txtRead.text === null) problems.push(txtRead.problem ?? `${TXT_PATH} is missing`);
  if (mdRead.text === null || txtRead.text === null) {
    return { problems, count: expectedResult.packages.length };
  }

  const md = parseMarkdown(mdRead.text);
  const txt = parsePlain(txtRead.text);
  problems.push(...md.problems, ...txt.problems);

  for (const [rel, table] of [
    [MD_PATH, md],
    [TXT_PATH, txt],
  ] as const) {
    const expectedNames = new Set(expected.keys());
    for (const entry of expectedResult.packages) {
      const row = table.rows.get(entry.name);
      if (!row) {
        problems.push(
          `${rel}: missing package "${entry.name}" (lockfile has ${entry.version}, ${entry.license}); run \`npm run verify:notices -- --write\``
        );
        continue;
      }
      if (row.version !== entry.version) {
        problems.push(
          `${rel}: "${entry.name}" version is ${row.version}, but ${LOCK_PATH} has ${entry.version}`
        );
      }
      if (row.license !== entry.license) {
        problems.push(
          `${rel}: "${entry.name}" licence is ${row.license}, but ${LOCK_PATH} has ${entry.license}`
        );
      }
    }
    for (const name of [...table.rows.keys()].sort()) {
      if (!expectedNames.has(name)) {
        problems.push(
          `${rel}: package "${name}" is not in the production dependency tree from ${LOCK_PATH}`
        );
      }
    }
    if (table.stamp) {
      if (table.stamp.count !== table.rowCount) {
        problems.push(
          `${rel}: stamp says ${table.stamp.count} package(s) but the table has ${table.rowCount} row(s)`
        );
      }
      if (!isRealDate(table.stamp.date)) {
        problems.push(`${rel}: stamp date "${table.stamp.date}" is not a real calendar date`);
      }
    }
  }

  if (md.parsed && txt.parsed) {
    const names = new Set([...md.rows.keys(), ...txt.rows.keys()]);
    for (const name of [...names].sort()) {
      const inMd = md.rows.get(name);
      const inTxt = txt.rows.get(name);
      if (inMd && !inTxt) {
        problems.push(`${MD_PATH} and ${TXT_PATH} disagree: "${name}" is missing from ${TXT_PATH}`);
      } else if (!inMd && inTxt) {
        problems.push(`${MD_PATH} and ${TXT_PATH} disagree: "${name}" is missing from ${MD_PATH}`);
      } else if (inMd && inTxt && (inMd.version !== inTxt.version || inMd.license !== inTxt.license)) {
        problems.push(
          `${MD_PATH} and ${TXT_PATH} disagree on "${name}": the Markdown table has ${inMd.version}, ${inMd.license}; the plain-text table has ${inTxt.version}, ${inTxt.license}`
        );
      }
    }
    if (md.stamp && txt.stamp && (md.stamp.count !== txt.stamp.count || md.stamp.date !== txt.stamp.date)) {
      problems.push(
        `${MD_PATH} and ${TXT_PATH} disagree on the stamp: Markdown has "(${md.stamp.count} packages on ${md.stamp.date})", plain text has "(${txt.stamp.count} packages on ${txt.stamp.date})"`
      );
    }
  }

  return { problems, count: expectedResult.packages.length };
}

/** Problems only; kept beside `checkNotices` for tests and small callers. */
export function noticesProblems(root: string = process.cwd()): string[] {
  return checkNotices(root).problems;
}

function replaceMarkdownTable(
  text: string,
  rows: readonly ExpectedPackage[],
  date: string
): { text: string | null; problems: string[] } {
  const lines = text.split(/\r?\n/);
  const problems: string[] = [];
  const headerIndex = lines.indexOf(MD_HEADER);
  if (headerIndex === -1) return { text: null, problems: [`${MD_PATH}: no "${MD_HEADER}" table header`] };
  if (lines[headerIndex + 1] !== MD_SEPARATOR) {
    problems.push(`${MD_PATH}: expected "${MD_SEPARATOR}" below the table header`);
  }
  if (problems.length > 0) return { text: null, problems };
  const start = headerIndex + 2;
  let end = start;
  while (end < lines.length && (lines[end] ?? '').startsWith('|')) end += 1;
  lines.splice(
    start,
    end - start,
    ...rows.map((entry) => `| ${entry.name} | ${entry.version} | ${entry.license} |`)
  );
  let out = lines.join('\n');
  if (!STAMP_RE.test(out)) {
    return { text: null, problems: [`${MD_PATH}: no "(<count> packages on <date>)" stamp to update`] };
  }
  out = out.replace(STAMP_RE, `(${rows.length} packages on ${date})`);
  return { text: out, problems: [] };
}

function replacePlainTable(
  text: string,
  rows: readonly ExpectedPackage[],
  date: string
): { text: string | null; problems: string[] } {
  const lines = text.split(/\r?\n/);
  const headerIndex = lines.indexOf(TXT_HEADER);
  if (headerIndex === -1) {
    return { text: null, problems: [`${TXT_PATH}: no "${TXT_HEADER.replace(/\t/g, ' / ')}" table header`] };
  }
  const start = headerIndex + 1;
  let end = start;
  while (end < lines.length && (lines[end] ?? '') !== '' && !(lines[end] ?? '').startsWith('Non-NPM')) {
    end += 1;
  }
  lines.splice(start, end - start, ...rows.map((entry) => `${entry.name}\t${entry.version}\t${entry.license}`));
  let out = lines.join('\n');
  if (!STAMP_RE.test(out)) {
    return { text: null, problems: [`${TXT_PATH}: no "(<count> packages on <date>)" stamp to update`] };
  }
  out = out.replace(STAMP_RE, `(${rows.length} packages on ${date})`);
  return { text: out, problems: [] };
}

/** Rebuild both tables and the stamp from the lockfile. `date` defaults to today in UTC. */
export function writeNotices(root: string = process.cwd(), date: string = todayDate()): WriteResult {
  if (!isRealDate(date)) {
    return { problems: [`date "${date}" is not a real calendar date`], count: 0, date };
  }
  const lock = readText(root, LOCK_PATH);
  if (lock.text === null) return { problems: [lock.problem ?? `${LOCK_PATH} is missing`], count: 0, date };
  let lockRaw: unknown;
  try {
    lockRaw = JSON.parse(lock.text) as unknown;
  } catch {
    // Invalid JSON is reported as a problem instead of throwing.
    return { problems: [`${LOCK_PATH} is not valid JSON`], count: 0, date };
  }
  const expectedResult = productionPackages(lockRaw);
  if (expectedResult.problems.length > 0) {
    return { problems: expectedResult.problems, count: expectedResult.packages.length, date };
  }

  const mdRead = readText(root, MD_PATH);
  const txtRead = readText(root, TXT_PATH);
  if (mdRead.text === null || txtRead.text === null) {
    const problems = [mdRead.problem, txtRead.problem].filter((problem): problem is string => problem !== null);
    return { problems, count: expectedResult.packages.length, date };
  }

  const nextMd = replaceMarkdownTable(mdRead.text, expectedResult.packages, date);
  const nextTxt = replacePlainTable(txtRead.text, expectedResult.packages, date);
  const problems = [...nextMd.problems, ...nextTxt.problems];
  if (problems.length > 0 || nextMd.text === null || nextTxt.text === null) {
    return { problems, count: expectedResult.packages.length, date };
  }
  fs.writeFileSync(path.join(root, ...MD_PATH.split('/')), nextMd.text, 'utf8');
  fs.writeFileSync(path.join(root, ...TXT_PATH.split('/')), nextTxt.text, 'utf8');
  return { problems: [], count: expectedResult.packages.length, date };
}

export function run(root: string = process.cwd(), args: readonly string[] = process.argv.slice(2)): number {
  if (args.includes('--write')) {
    const result = writeNotices(root);
    if (result.problems.length > 0) {
      console.error(`[verify:notices] FAIL — ${result.problems.length} problem(s), nothing written:`);
      for (const problem of result.problems) console.error(`  - ${problem}`);
      return 1;
    }
    console.log(
      `[verify:notices] WROTE — ${result.count} production package(s) written to ${MD_PATH} and ${TXT_PATH}, stamp "(${result.count} packages on ${result.date})".`
    );
    return 0;
  }

  const result = checkNotices(root);
  if (result.problems.length > 0) {
    console.error(`[verify:notices] FAIL — ${result.problems.length} problem(s):`);
    for (const problem of result.problems) console.error(`  - ${problem}`);
    return 1;
  }
  console.log(
    `[verify:notices] PASS — ${result.count} production package(s) match package-lock.json in ${MD_PATH} and ${TXT_PATH}, and the count and date stamp match the rows.`
  );
  return 0;
}

if (process.argv[1] !== undefined && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exit(run());
}
