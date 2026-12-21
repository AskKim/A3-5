#!/usr/bin/env tsx
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A plan row marked `[DONE]` says the work is in the tree. This check reads
 * every `[DONE]` row of the plans in `AskKim/staging` `plans/` and fails when a repo path the row
 * names is not in the tree, naming the plan, line, row and path. A missing path passes only when
 * `scripts/done-plan-paths-allowlist.json` lists that plan file, row, and path with a reason
 * (`moved`, `retired`, or `renamed`); an unnamed missing path keeps failing. It exists because
 * three `[DONE]` rows on 2026-12-20 named an OPFS SQLite adapter, a probe and a writer lease that
 * were never on `main` (`docs/agent/findings/DEFECT_DONE_WITHOUT_CHECK_SWEEP_FRESH_EYES_2026-12-20.md`).
 * Run it with `npm run verify:done-plan-paths`; pass `--plans <dir>` to read plans from another
 * folder (default: `$STAGING_PLANS_DIR`, then `../staging/plans` beside this repository).
 *
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Done-plan path gate (`scripts/verify-done-plan-paths.ts`, `npm run verify:done-plan-paths`).
 *
 * Plans live read-only in `AskKim/staging` `plans/` (YAML), outside this repo, so the check reads
 * a local checkout of that folder and proves the paths against this repo's own tree.
 *   1. A row is a YAML list-item line whose tag is `[DONE]` (leading whitespace, `-`, optional `"`).
 *   2. Paths are tokens under a repo top-level folder (`src/`, `scripts/`, `docs/`, `public/`,
 *      `android-wrapper/`, `.github/`, `prompts/`, `rules/`) with a file extension, plus the named
 *      root files in `ROOT_FILES`. The whole row line is scanned: the missing path can sit in the
 *      body after the `|` (S1 named `sqliteOpfsVfsAdapter.ts` there).
 *   3. Each path is checked with `existsSync` against the repo root. A missing path passes when an
 *      allowlist entry matches its exact `planFile`, `row`, and `path`; otherwise it is printed as
 *      `plans/<file>:<line> row <id>: <path>`, where `<id>` is the token before the first word of
 *      the description (`S1`, `B1`, `C1`), or `line <n>` when the row carries no id.
 *   4. `scripts/done-plan-paths-allowlist.json` holds `entries` with `planFile`, `row`, `path`,
 *      `reason` (`moved`, `retired`, or `renamed`), and `currentPath` when moved or renamed. The
 *      file is read on every run, and an invalid entry fails the check.
 * It never edits plans or source. Exit 1 on a missing path, a missing plans folder or an invalid
 * allowlist; PASS prints the row, file, path and allowlisted counts. `--plans <dir>` reads another
 * plans folder for a proof run.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/** Top-level folders whose files belong to this repo; a token must start with one of these. */
const REPO_PREFIX = '(?:src|scripts|docs|public|android-wrapper|\\.github|prompts|rules)';
/** File extensions treated as a path citation rather than prose or a version. */
const FILE_EXT =
  '(?:tsx?|jsx?|mjs|cjs|jsonc?|md|markdown|ya?ml|rs|kt|kts|gradle|css|scss|html?|wasm|sql|txt|svg|png|jpe?g|webp|ico|zip|toml|sh|py|xml|plist|bat|cmd|ps1|conf|cfg|ini)';
/** A slash path under a repo top-level folder, with a file extension. */
const SLASH_PATH = new RegExp(
  `(?<![A-Za-z0-9_./-])(${REPO_PREFIX}/[A-Za-z0-9_./-]+\\.${FILE_EXT})(?![A-Za-z0-9_./-])`,
  'g'
);
/** Root files a row names without a folder; the first segment alone cannot identify them. */
const ROOT_FILES = [
  'package.json',
  'package-lock.json',
  'tsconfig.json',
  'vite.config.ts',
  'index.html',
  'KNOWLEDGE_BASE.md',
  'THIRD_PARTY_NOTICES.md',
  'MODULES.md',
  'EXTRACTION_INVENTORY.md',
  'AGENTS.md',
  'ARCHITECTURE.md',
  'ROADMAP.md',
  'README.md',
  'LICENSE',
  'NOTICE',
] as const;
const ROOT_PATH = new RegExp(
  `(?<![A-Za-z0-9_./-])(${ROOT_FILES.map((name) => name.replace(/[.]/g, '\\.')).join('|')})(?![A-Za-z0-9_./-])`,
  'g'
);
/** A `[DONE]` row: a YAML list item, optionally quoted, tagged `[DONE]`. */
const DONE_ROW = /^\s*-\s*"?\[DONE\]/;
/** The row id after the first `|`: `S1`, `B2`, `W5`, `C1` and the like. */
const ROW_ID = /^([A-Z]{1,4}\d+[a-z]?)(?:\s|$)/;

export interface DonePlanPathProblem {
  readonly file: string;
  readonly line: number;
  readonly row: string;
  readonly missingPath: string;
}

export interface DonePlanPathResult {
  readonly problems: DonePlanPathProblem[];
  readonly rowsChecked: number;
  readonly planFiles: number;
  readonly pathsChecked: number;
  readonly allowlisted: number;
  readonly summary: string;
}

export type DonePlanPathAllowlistReason = 'moved' | 'retired' | 'renamed';

export interface DonePlanPathAllowlistEntry {
  readonly planFile: string;
  readonly row: string;
  readonly path: string;
  readonly reason: DonePlanPathAllowlistReason;
  readonly currentPath?: string;
}

interface DonePlanPathsAllowlistFile {
  readonly entries: readonly DonePlanPathAllowlistEntry[];
}

const ALLOWLIST_REASONS: readonly DonePlanPathAllowlistReason[] = ['moved', 'retired', 'renamed'];

const allowlistKey = (planFile: string, row: string, missingPath: string): string =>
  `${planFile}\u0000${row}\u0000${missingPath}`;

function nonEmptyString(value: unknown, label: string): string {
  if (typeof value !== 'string' || value.trim() === '') {
    throw new Error(`${label} must be a non-empty string`);
  }
  return value.trim();
}

/** Read and validate the allowlist file next to this check. */
export function readDonePlanPathsAllowlist(file: string): DonePlanPathAllowlistEntry[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    throw new Error(`cannot read allowlist ${file}: ${detail}`);
  }
  if (parsed === null || typeof parsed !== 'object' || !Array.isArray((parsed as DonePlanPathsAllowlistFile).entries)) {
    throw new Error(`allowlist ${file} must have an entries array`);
  }
  const rawEntries = (parsed as DonePlanPathsAllowlistFile).entries as readonly unknown[];
  const seen = new Set<string>();
  return rawEntries.map((raw, index) => {
    if (raw === null || typeof raw !== 'object') {
      throw new Error(`allowlist entry ${index + 1} must be an object`);
    }
    const record = raw as Record<string, unknown>;
    const planFile = nonEmptyString(record.planFile, `allowlist entry ${index + 1} planFile`);
    const row = nonEmptyString(record.row, `allowlist entry ${index + 1} row`);
    const missingPath = nonEmptyString(record.path, `allowlist entry ${index + 1} path`);
    const reasonValue = record.reason;
    if (typeof reasonValue !== 'string' || !ALLOWLIST_REASONS.includes(reasonValue as DonePlanPathAllowlistReason)) {
      throw new Error(`allowlist entry ${index + 1} reason must be moved, retired, or renamed`);
    }
    const reason = reasonValue as DonePlanPathAllowlistReason;
    const currentPath =
      record.currentPath === undefined
        ? undefined
        : nonEmptyString(record.currentPath, `allowlist entry ${index + 1} currentPath`);
    if ((reason === 'moved' || reason === 'renamed') && currentPath === undefined) {
      throw new Error(`allowlist entry ${index + 1} with reason ${reason} needs currentPath`);
    }
    const key = allowlistKey(planFile, row, missingPath);
    if (seen.has(key)) {
      throw new Error(`allowlist entry ${index + 1} duplicates ${planFile} row ${row}: ${missingPath}`);
    }
    seen.add(key);
    return { planFile, row, path: missingPath, reason, ...(currentPath === undefined ? {} : { currentPath }) };
  });
}

/** Paths one row line names, de-duplicated in reading order. */
export function pathsNamedByRow(line: string): string[] {
  const seen = new Set<string>();
  const paths: string[] = [];
  for (const pattern of [SLASH_PATH, ROOT_PATH]) {
    for (const match of line.matchAll(pattern)) {
      const found = match[1].replace(/[.,;:]+$/, '');
      if (seen.has(found)) continue;
      seen.add(found);
      paths.push(found);
    }
  }
  return paths;
}

/** Pure check over one repo tree, one plans folder, and an optional allowlist. */
export function checkDonePlanPaths(
  root: string,
  plansDir: string,
  allowlist: readonly DonePlanPathAllowlistEntry[] = []
): DonePlanPathResult {
  const planFiles = fs
    .readdirSync(plansDir)
    .filter((name) => name.endsWith('.yaml') || name.endsWith('.yml'))
    .sort();
  const allowlistedKeys = new Set(allowlist.map((entry) => allowlistKey(entry.planFile, entry.row, entry.path)));
  const problems: DonePlanPathProblem[] = [];
  let rowsChecked = 0;
  let pathsChecked = 0;
  let allowlisted = 0;

  for (const planFile of planFiles) {
    const lines = fs.readFileSync(path.join(plansDir, planFile), 'utf8').split('\n');
    lines.forEach((line, index) => {
      if (!DONE_ROW.test(line)) return;
      rowsChecked += 1;
      const pipe = line.indexOf('|');
      const afterPipe = pipe === -1 ? '' : line.slice(pipe + 1).trim();
      const idMatch = ROW_ID.exec(afterPipe);
      const row = idMatch ? idMatch[1] : `line ${index + 1}`;
      for (const missingPath of pathsNamedByRow(line)) {
        pathsChecked += 1;
        if (fs.existsSync(path.join(root, ...missingPath.split('/')))) continue;
        if (allowlistedKeys.has(allowlistKey(planFile, row, missingPath))) {
          allowlisted += 1;
          continue;
        }
        problems.push({ file: `plans/${planFile}`, line: index + 1, row, missingPath });
      }
    });
  }

  const summary =
    `[verify:done-plan-paths] PASS — every path named by ${rowsChecked} [DONE] row(s) in ` +
    `${planFiles.length} plan file(s) exists in the tree or is allowlisted ` +
    `(${pathsChecked} path citation(s), ${allowlisted} allowlisted).`;
  return { problems, rowsChecked, planFiles: planFiles.length, pathsChecked, allowlisted, summary };
}

/** The value after one flag, or `null` when the flag is absent or carries no value. */
function flagValue(name: string): string | null {
  const index = process.argv.indexOf(name);
  if (index === -1) return null;
  const value = process.argv[index + 1];
  return value === undefined || value.startsWith('--') ? null : value;
}

function loadAllowlistOrExit(root: string): DonePlanPathAllowlistEntry[] {
  const file = path.join(root, 'scripts', 'done-plan-paths-allowlist.json');
  try {
    return readDonePlanPathsAllowlist(file);
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    console.error(`[verify:done-plan-paths] FAIL — ${detail}`);
    process.exit(1);
  }
}

function main(): void {
  const root = process.cwd();
  const plansArgument = flagValue('--plans');
  const envPlans = process.env.STAGING_PLANS_DIR?.trim();
  const plansDir =
    plansArgument !== null
      ? path.resolve(root, plansArgument)
      : envPlans !== undefined && envPlans !== ''
        ? path.resolve(envPlans)
        : path.resolve(root, '../staging/plans');

  if (!fs.existsSync(plansDir) || !fs.statSync(plansDir).isDirectory()) {
    console.error(
      `[verify:done-plan-paths] FAIL — plans folder not found at ${plansDir}. ` +
        'Clone AskKim/staging beside this repo (../staging) or pass --plans <dir>.'
    );
    process.exit(1);
  }

  const allowlist = loadAllowlistOrExit(root);
  const result = checkDonePlanPaths(root, plansDir, allowlist);
  if (result.problems.length > 0) {
    console.error(
      `[verify:done-plan-paths] FAIL — ${result.problems.length} missing path(s) named by [DONE] rows ` +
        `(${result.rowsChecked} row(s) in ${result.planFiles} plan file(s); ` +
        `${result.allowlisted} allowlisted citation(s)):`
    );
    for (const problem of result.problems) {
      console.error(`  - ${problem.file}:${problem.line} row ${problem.row}: ${problem.missingPath}`);
    }
    process.exit(1);
  }
  console.log(result.summary);
}

if (
  process.argv[1] !== undefined &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))
) {
  main();
}
