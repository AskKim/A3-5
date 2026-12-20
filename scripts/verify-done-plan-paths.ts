#!/usr/bin/env tsx
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A plan row marked `[DONE]` says the work is in the tree. This check reads
 * every `[DONE]` row of the plans in `AskKim/staging` `plans/` and fails when a repo path the row
 * names is not in the tree, naming the plan, line, row and path. It exists because three `[DONE]`
 * rows on 2026-12-20 named an OPFS SQLite adapter, a probe and a writer lease that were never on
 * `main` (`docs/agent/findings/DEFECT_DONE_WITHOUT_CHECK_SWEEP_FRESH_EYES_2026-12-20.md`).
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
 *   3. Each path is checked with `existsSync` against the repo root. A missing path is printed as
 *      `plans/<file>:<line> row <id>: <path>`, where `<id>` is the token before the first word of
 *      the description (`S1`, `B1`, `C1`), or `line <n>` when the row carries no id.
 * It never edits plans or source. Exit 1 on a missing path or a missing plans folder; PASS prints
 * the row, file and path counts. `--plans <dir>` reads another plans folder for a proof run.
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
  readonly summary: string;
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

/** Pure check over one repo tree and one plans folder. */
export function checkDonePlanPaths(root: string, plansDir: string): DonePlanPathResult {
  const planFiles = fs
    .readdirSync(plansDir)
    .filter((name) => name.endsWith('.yaml') || name.endsWith('.yml'))
    .sort();
  const problems: DonePlanPathProblem[] = [];
  let rowsChecked = 0;
  let pathsChecked = 0;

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
        problems.push({ file: `plans/${planFile}`, line: index + 1, row, missingPath });
      }
    });
  }

  const summary =
    `[verify:done-plan-paths] PASS — every path named by ${rowsChecked} [DONE] row(s) in ` +
    `${planFiles} plan file(s) exists in the tree (${pathsChecked} path citation(s)).`;
  return { problems, rowsChecked, planFiles: planFiles.length, pathsChecked, summary };
}

/** The value after one flag, or `null` when the flag is absent or carries no value. */
function flagValue(name: string): string | null {
  const index = process.argv.indexOf(name);
  if (index === -1) return null;
  const value = process.argv[index + 1];
  return value === undefined || value.startsWith('--') ? null : value;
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

  const result = checkDonePlanPaths(root, plansDir);
  if (result.problems.length > 0) {
    console.error(
      `[verify:done-plan-paths] FAIL — ${result.problems.length} missing path(s) named by [DONE] rows ` +
        `(${result.rowsChecked} row(s) in ${result.planFiles} plan file(s)):`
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
