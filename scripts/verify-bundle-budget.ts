#!/usr/bin/env tsx
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Stops a landing that would push `main` over a bundle ceiling, in both build
 * directions. `verify:chunks` only reads a `dist/`, and for a long time the only place that built one
 * was the Pages deploy — so a branch could land over the ceiling and `main` stayed red until someone
 * built it by hand. This runs the same builds the deploy and CI run, then the same budget check,
 * inside the Merge Train, before the merge is pushed. Two builds, because the tree has two ceilings:
 * the dev preview the deploy publishes (base `/<repo>/`, with the preview identity) and the keeper
 * build (base `/`, no preview identity) — and until this step measured the keeper too, a keeper
 * regression could only be found by CI after the merge. A branch that would arrive over either
 * ceiling is quarantined with one line: the direction, the ceiling, the measured value and the biggest
 * file in that set.
 *
 * PART 2 — FOR AI / DEVELOPERS: `npm run verify:bundle-budget`, one step in
 * `scripts/merge-train.ts#defaultRunChecks`.
 *
 * Build parity is the point. The deploy builds with `--base=/<repo>/`, the dev-preview identity
 * policy (`DEV_PAGES_REPO` names the repo), which decides how big `sitemap.xml` is and therefore how
 * many bytes land in the precache, and the Google Calendar OAuth client id from repository variables,
 * which embeds a 72-character string in the bundle. CI and the train do not receive that variable;
 * without a same-length placeholder CI measured 4976 KiB (pass) while the deploy measured 4977 KiB
 * (fail) on 2026-12-24. This script reproduces the deploy from the environment the train already has:
 * the repo from `GITHUB_REPOSITORY` (or the git remote), the base from it, `DEV_PAGES_REPO` set to
 * the same repo, and a 72-character placeholder OAuth id when none is set, so a run outside
 * `.github/workflows/land-queue.yml` measures the deploy's tree and not a keeper tree against the
 * preview's numbers. The keeper direction is the other way round: base `/`, `DEV_PAGES_REPO` and the
 * OAuth id removed from the child environment, so `isDevPreviewRepo()` is false and `verify:chunks`
 * reads the top-level block — the build the live site, CI and a local `npm run build` produce.
 *
 * `verify:chunks` prints its own `  - label: measured exceeds the ceiling — biggest file: …` lines,
 * and each direction's failure is re-printed here with the direction in front of the first of them,
 * because `summariseBudgetFailure` (the train's one-line quarantine reason) keeps exactly one line
 * and a number without its direction is the ambiguity
 * `AskKim/buffy` `agent/archive/state/BUDGET_DIRECTIONS.md` records.
 *
 * Exit codes: 0 under every ceiling in both directions, 1 over one (or a build failed), 2 the
 * environment is wrong.
 */

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(import.meta.dirname, '..');
const ASSETS = path.join(ROOT, 'dist', 'assets');

/** `owner/name` from the environment, else from the git remote, else the dev-preview default. */
export function repositoryName(): string {
  const fromEnv = process.env.GITHUB_REPOSITORY ?? '';
  if (/^[^/]+\/[^/]+$/.test(fromEnv)) return fromEnv;
  const remote = spawnSync('git', ['remote', 'get-url', 'origin'], { cwd: ROOT, encoding: 'utf8' });
  const match = (remote.stdout ?? '').match(/github\.com[:/]([^/]+)\/[^/]+?(?:\.git)?\s*$/);
  return match ? match[1] : 'AskKim/A3-5';
}

/** The dev-preview path this repo is published at, e.g. `/A3-5/`; the deploy builds the same base. */
export function previewBase(repository: string): string {
  return process.env.BASE_PATH ?? `/${repository.split('/')[1] ?? 'A3-5'}/`;
}

/** Same 72-byte length as the deploy's Google OAuth client id, so the dev-preview bundle is measured at deploy size. */
export const DEPLOY_OAUTH_PLACEHOLDER = '123456789012-abcdefghijklmnopqrstuvwxyz123456.apps.googleusercontent.com';

/** One build direction: what a measurement describes, and the environment that produces it. */
interface BudgetDirection {
  /** `dev-preview` or `keeper`; the word every line about this build carries. */
  readonly id: 'dev-preview' | 'keeper';
  /** How a failure names it: the direction and the base it was built at. */
  readonly label: string;
  /** The `--base` the build is given. */
  readonly base: string;
  /** Whether the dev-preview identity (`DEV_PAGES_REPO`) is set for the build. */
  readonly devPreview: boolean;
}

/**
 * The two directions, in the order they are measured: the deploy's tree first, because it is the one
 * the Pages site publishes, then the keeper tree, which is what CI and every local build produce.
 */
export function budgetDirections(repository: string = repositoryName()): readonly BudgetDirection[] {
  const deployBase = previewBase(repository);
  return [
    { id: 'dev-preview', label: `dev preview (base ${deployBase})`, base: deployBase, devPreview: true },
    { id: 'keeper', label: 'keeper (base /)', base: '/', devPreview: false },
  ];
}

/**
 * One line for the train's quarantine reason (140 characters once the status is written), built from
 * the check's own failure lines so the number quoted is the number measured.
 *
 * The check already says what is over and by how much; `verify-chunk-graph.ts` names the biggest file
 * in the precache and boot sets, which is the file that grew. This keeps the first such line and
 * drops the guidance paragraphs.
 */
export function summariseBudgetFailure(stderr: string): string {
  const lines = stderr
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.startsWith('- '));
  const first = lines[0];
  if (!first) return 'the bundle budget check failed without naming a ceiling';
  return first.replace(/^-\s*/, '');
}

/** The biggest emitted chunk, so a failure line always names a file even when the failing cell has none. */
function biggestEmittedChunk(): string | null {
  if (!fs.existsSync(ASSETS)) return null;
  const files = fs
    .readdirSync(ASSETS)
    .filter((file) => file.endsWith('.js'))
    .map((file) => ({ file, bytes: fs.statSync(path.join(ASSETS, file)).size }))
    .sort((left, right) => right.bytes - left.bytes);
  const largest = files[0];
  return largest ? `${largest.file} (${Math.ceil(largest.bytes / 1024)} KiB)` : null;
}

/** Said beside every budget refusal: the measurement is the branch on the merged tree, not alone. */
const BUDGET_MEASUREMENT_NOTE =
  'The numbers are measured on the branch as it stands on the merged tree; a branch measured alone can read lower.';

/** The count name a verify-chunks failure describes, for the direction being measured. */
function countNameFor(direction: 'dev' | 'keeper', detail: string): string {
  const head = detail.replace(/:\s*.*$/, '');
  if (/^(?:chunk count|static edges|largest chunk\b)/.test(head)) return `${direction} chunks`;
  if (/^(?:precache entries|precache size|precache lists|precache manifest|data chunk\b|data precache size)/.test(head)) {
    return `${direction} precache`;
  }
  if (/^boot closure\b/.test(head)) return `${direction} boot`;
  return `${direction} budget`;
}

/**
 * Every ceiling the check crossed in one direction, one line per over-ceiling number, labeled by
 * direction and by what it counts (`dev precache`, `dev chunks`, `keeper boot`, ...). Each line keeps
 * the check's measured value, its ceiling and the biggest file; a cell with no file of its own
 * (chunk count, static edges) gets the biggest emitted chunk appended, so a reader always has
 * somewhere to look. A failure with no named ceiling returns the no-ceiling sentence.
 */
export function budgetFailureLine(label: string, stderr: string): string {
  const direction: 'dev' | 'keeper' = /^dev preview\b/.test(label) ? 'dev' : 'keeper';
  const failures = stderr
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.startsWith('- '))
    .map((line) => line.replace(/^-\s*/, ''));
  if (failures.length === 0) return 'the bundle budget check failed without naming a ceiling';
  const biggest = biggestEmittedChunk();
  return failures
    .map((detail) => {
      const countName = countNameFor(direction, detail);
      if (/^boot closure gained\b/.test(detail)) {
        const chunks = detail.replace(/^[^:]+:\s*/, '').trim();
        return `${countName}: unlisted boot chunk(s): ${chunks} (not over size ceiling — group in vite.config.ts or lazy-load)`;
      }
      const withoutHead = detail.replace(/^[^:]+:\s*/, '');
      const withFile =
        withoutHead.includes('biggest file') || biggest === null
          ? withoutHead
          : `${withoutHead} — biggest file: ${biggest}`;
      return `${countName}: ${withFile}`;
    })
    .join('\n');
}

/** One over-ceiling KiB number from a `verify:chunks` failure line, with the overage worked out. */
export interface BudgetOverage {
  /** The count name, e.g. `precache size` or `largest chunk (index-ABC.js)`. */
  readonly what: string;
  /** Measured value in whole KiB, as the check printed it (rounded up). */
  readonly measuredKiB: number;
  /** Ceiling in whole KiB. */
  readonly ceilingKiB: number;
  /** Measured minus ceiling, in whole KiB. */
  readonly overKiB: number;
  /** Overage in bytes at 1,024 bytes per KiB (the check rounds sizes up to whole KiB). */
  readonly overBytes: number;
}

/** Every `…: XKiB exceeds the YKiB budget` failure line, parsed into numbers. */
export function budgetOverages(stderr: string): BudgetOverage[] {
  const overages: BudgetOverage[] = [];
  for (const raw of stderr.split('\n')) {
    const line = raw.trim().replace(/^-\s*/, '');
    const match = /^(.+?): (\d+)\s?KiB exceeds the (\d+)\s?KiB budget/.exec(line);
    if (!match) continue;
    const measuredKiB = Number(match[2]);
    const ceilingKiB = Number(match[3]);
    const overKiB = measuredKiB - ceilingKiB;
    if (overKiB <= 0) continue;
    overages.push({
      what: match[1],
      measuredKiB,
      ceilingKiB,
      overKiB,
      overBytes: overKiB * 1024,
    });
  }
  return overages;
}

/**
 * The ask Kim requires when a build is over a ceiling: the overage in bytes and KiB, the options tried
 * and their savings, and the smallest raise that would work. Printed beside each over-ceiling number
 * (owner rule, 2027-01-02: fit the current number first; a raise is its own request).
 */
export function budgetAskLines(label: string, stderr: string): string[] {
  const overages = budgetOverages(stderr);
  if (overages.length === 0) return [];
  const lines = [
    '[verify:bundle-budget] ASK FORMAT — the number is the limit, not a target. Fit it first: (1) load it only when its screen opens, (2) split it into a smaller chunk, (3) move shared code out of the first load, (4) cut the same number of bytes elsewhere in the same change. Bring a ceiling to Kim only when those steps are done, and send this ask:',
  ];
  for (const overage of overages) {
    lines.push(
      `  - Overage (${label}, ${overage.what}): over by ${overage.overKiB} KiB (${overage.overBytes} bytes; the check rounds up to whole KiB) — measured ${overage.measuredKiB} KiB against the ${overage.ceilingKiB} KiB ceiling.`
    );
    lines.push(
      `  - Options tried (${label}, ${overage.what}): name each step above and its measured saving in bytes and KiB, e.g. (1) loaded only when its screen opens — saved ___ B (___ KiB); (2) split into a smaller chunk — saved ___ B (___ KiB); (3) moved shared code out of the first load — saved ___ B (___ KiB); (4) cut the same bytes elsewhere — saved ___ B (___ KiB).`
    );
    lines.push(
      `  - Smallest raise that would work (${label}, ${overage.what}): ${overage.ceilingKiB} → ${overage.ceilingKiB + overage.overKiB} KiB (+${overage.overKiB} KiB = ${overage.overBytes} bytes). A raise is its own request, never part of a feature landing.`
    );
  }
  return lines;
}

/**
 * True only for the manifest a keeper (`base /`, no preview identity) release build writes. The dev
 * preview is also `auditBuild: false`, so checking that alone would reuse its Admin-carrying 114-chunk
 * tree as the keeper tree and fail the 112-chunk keeper ceiling with the preview's count.
 */
export function isReusableKeeperManifest(manifest: unknown): boolean {
  if (manifest === null || typeof manifest !== 'object') return false;
  const parsed = manifest as { auditBuild?: boolean; devPreview?: boolean };
  return parsed.auditBuild === false && parsed.devPreview === false;
}

/** True when `dist/hidden-omitted.json` confirms a keeper release build is already on disk. */
function hasReusableKeeperDist(): boolean {
  const marker = path.join(ROOT, 'dist', 'hidden-omitted.json');
  if (!fs.existsSync(marker)) return false;
  try {
    return isReusableKeeperManifest(JSON.parse(fs.readFileSync(marker, 'utf8')));
  } catch {
    // A malformed or unreadable marker means we cannot trust the existing dist/, so fall back to rebuilding.
    return false;
  }
}

/** The child environment for one direction; exported so the deploy-parity rules have a unit test. */
export function budgetBuildEnv(
  direction: BudgetDirection,
  repository: string,
  baseEnv: NodeJS.ProcessEnv = process.env
): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = { ...baseEnv, GITHUB_REPOSITORY: repository };
  if (direction.devPreview) {
    env.DEV_PAGES_REPO = repository;
    if (!env.VITE_GOOGLE_CALENDAR_OAUTH_CLIENT_ID) env.VITE_GOOGLE_CALENDAR_OAUTH_CLIENT_ID = DEPLOY_OAUTH_PLACEHOLDER;
  } else {
    delete env.DEV_PAGES_REPO;
    delete env.VITE_GOOGLE_CALENDAR_OAUTH_CLIENT_ID;
  }
  return env;
}

/** Build one direction, then measure it with `verify:chunks`. Returns the exit code, printing as it goes. */
function checkDirection(direction: BudgetDirection, repository: string, reuseDist = false): number {
  const env = budgetBuildEnv(direction, repository);

  if (reuseDist) {
    console.log(`[verify:bundle-budget] reusing existing ${direction.label} dist/.`);
  } else {
    const build = spawnSync('npx', ['vite', 'build', '--base', direction.base], {
      cwd: ROOT,
      encoding: 'utf8',
      env,
    });

    if (build.status !== 0) {
      const tail = `${build.stderr ?? ''}\n${build.stdout ?? ''}`
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean)
        .slice(-6)
        .join('\n');
      console.error(
        `[verify:bundle-budget] FAIL — the ${direction.label} build failed, so no budget could be measured:\n${tail}`
      );
      return 1;
    }
    console.log(`[verify:bundle-budget] built the ${direction.label} tree.`);
  }

  const check = spawnSync('npx', ['tsx', 'scripts/verify-chunk-graph.ts'], {
    cwd: ROOT,
    encoding: 'utf8',
    env,
  });

  if (check.stdout) process.stdout.write(check.stdout);

  if (check.status === 0) {
    console.log(`[verify:bundle-budget] PASS — the ${direction.label} tree is under every bundle ceiling.`);
    return 0;
  }

  // `verify:chunks` names each ceiling and its measurement; the direction, the count name and the
  // file are added here, one line per over-ceiling number.
  console.error(
    `[verify:bundle-budget] FAIL — the ${direction.label} tree is over a bundle ceiling, so the merge would carry it:`
  );
  for (const line of budgetFailureLine(direction.label, check.stderr ?? '').split('\n')) {
    console.error(`  - ${line}`);
  }
  for (const line of budgetAskLines(direction.label, check.stderr ?? '')) {
    console.error(line);
  }
  return 1;
}

function verifyBundleBudget(
  repository = repositoryName(),
  directions: readonly BudgetDirection[] = budgetDirections(repository),
  reuseKeeperDist = false
): number {
  const canReuseKeeper = reuseKeeperDist && hasReusableKeeperDist();
  const ordered = canReuseKeeper
    ? [...directions].sort((a, b) => (a.id === 'keeper' ? -1 : b.id === 'keeper' ? 1 : 0))
    : directions;

  let failed = false;
  for (const direction of ordered) {
    const reuse = canReuseKeeper && direction.id === 'keeper';
    const status = checkDirection(direction, repository, reuse);
    if (status !== 0) failed = true;
  }
  if (failed) {
    console.error(`[verify:bundle-budget] ${BUDGET_MEASUREMENT_NOTE}`);
    console.error(
      '[verify:bundle-budget] Cut the growth in that direction (lazy-load, split, or drop what nothing reachable uses); do not re-record the ceiling on the way past.'
    );
    return 1;
  }
  console.log(
    `[verify:bundle-budget] PASS — every direction is under its own ceiling (${ordered
      .map((direction) => direction.label)
      .join('; ')}), so a merge of this tree stays inside both budgets.`
  );
  return 0;
}

if (process.argv[1] !== undefined && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const reuseKeeperDist = process.argv.includes('--reuse-keeper-dist');
  process.exit(verifyBundleBudget(repositoryName(), undefined, reuseKeeperDist));
}
