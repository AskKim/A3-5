/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Sets how the test runner runs: module aliases, environment and coverage floors.
 * PART 2 — FOR AI / DEVELOPERS: Vitest config: @engine/@features/@app/@domain aliases, jsdom environment, coverage provider and per-area thresholds.
 */

import fs from 'node:fs';
import { availableParallelism } from 'node:os';
import path from 'node:path';
import { configDefaults, defineConfig, type TestProjectConfiguration } from 'vitest/config';
import { promptsProsePlugin } from './scripts/vite-plugin-prompts-prose.ts';

/**
 * The per-area coverage shards: `npm run coverage:domain` (and components, storage, hooks, engine,
 * native) run one area's test files with coverage scoped to that area, so a five-minute shell gets an answer
 * instead of a timeout. The floors stay in `thresholds` below, and only the whole suite can judge
 * them: every other area's tests cover this area too, so a slice measures genuinely less (2026-12-01 —
 * engine reads 38.23% statements alone against 76.46% in the aggregate, storage 69.94% against
 * 73.40%). A shard therefore reports coverage and enforces no floor at all; `verify:coverage` stays
 * the gate, and a shard writes its report under `coverage/shards/<area>/` rather than over the
 * whole-suite `coverage/coverage-summary.json`.
 */
const COVERAGE_AREAS = [
  'domain',
  'components',
  'storage',
  'hooks',
  'engine',
  'native',
  'scripts',
  'app',
  'utils',
] as const;

// A typo in the area name must fail loudly: an include that matches nothing has nothing to measure and
// would otherwise report a green shard that ran no file at all.
const areaName = process.env.COVERAGE_AREA;
if (areaName && !COVERAGE_AREAS.some((area) => area === areaName)) {
  throw new Error(`COVERAGE_AREA="${areaName}" is not one of: ${COVERAGE_AREAS.join(', ')}`);
}

// Scoped coverage from `scripts/coverage-scope.ts`: CI measures only the changed source files on a
// push or landing while the whole suite still runs. Floors below keep every value; like an area
// shard, a changed-file slice cannot judge a whole-area floor, so that judgement stays on the full
// run (local verify:coverage without a base ref, workflow_dispatch, daily measurement).
let scopedCoverageFiles: string[] | null = null;
if (process.env.COVERAGE_SCOPE === 'scoped') {
  const raw = process.env.COVERAGE_SCOPE_FILES;
  if (!raw) throw new Error('COVERAGE_SCOPE=scoped requires COVERAGE_SCOPE_FILES from scripts/coverage-scope.ts');
  const parsed = JSON.parse(raw) as unknown;
  if (
    !Array.isArray(parsed) ||
    parsed.length === 0 ||
    !parsed.every((file) => typeof file === 'string' && file.startsWith('src/'))
  ) {
    throw new Error('COVERAGE_SCOPE_FILES must be a non-empty JSON array of src/ files');
  }
  scopedCoverageFiles = parsed;
}

const SKIP_DIRS = new Set(['import', 'old', 'android-wrapper', 'node_modules']);
const JSDOM_ENV_RE = /@vitest-environment\s+jsdom/;
const JSDOM_SETUP = path.resolve(import.meta.dirname, 'vitest.setup.jsdom.ts');
const FAKE_TIMERS_SETUP = path.resolve(import.meta.dirname, 'vitest.setup.faketimers.ts');
const NEEDS_ISOLATION_RE =
  /\bvi\.(mock|doMock|resetModules|stubGlobal|stubEnv)\s*\(|fake-indexeddb|Object\.defineProperty\(\s*(?:globalThis|window|navigator|document|URL)\b/;

/**
 * Partitions test suites into four projects by DOM environment (`node` vs `jsdom`) and module-state
 * isolation (`isolate: false` vs `isolate: true`) so pure/clean files reuse one worker environment
 * while suites that mock modules, replace globals or load `fake-indexeddb` stay isolated. Fake
 * timers are not on that list: `vi.useFakeTimers()` is undone by `vi.useRealTimers()` and by the
 * `cleanup()` every jsdom file already gets from `vitest.setup.jsdom.ts`, so isolating a whole file
 * for its fake timers bought nothing.
 */
function partitionTestProjects(scanRoots: string | string[]): TestProjectConfiguration[] {
  const rootDir = import.meta.dirname;
  const buckets = {
    nodeShared: [] as string[],
    jsdomShared: [] as string[],
    nodeIso: [] as string[],
    jsdomIso: [] as string[],
  };

  function walk(dir: string): void {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.isDirectory()) {
        if (!SKIP_DIRS.has(entry.name)) walk(path.join(dir, entry.name));
      } else if (/\.test\.tsx?$/.test(entry.name)) {
        const fullPath = path.join(dir, entry.name);
        const relPath = path.relative(rootDir, fullPath).split(path.sep).join('/');
        const source = fs.readFileSync(fullPath, 'utf8');
        const usesJsdom = JSDOM_ENV_RE.test(source);
        const needsIsolation = NEEDS_ISOLATION_RE.test(source);
        if (usesJsdom) {
          (needsIsolation ? buckets.jsdomIso : buckets.jsdomShared).push(relPath);
        } else {
          (needsIsolation ? buckets.nodeIso : buckets.nodeShared).push(relPath);
        }
      }
    }
  }

  for (const scanRoot of [scanRoots].flat()) walk(path.resolve(rootDir, scanRoot));
  for (const list of Object.values(buckets)) list.sort();

  const candidates: Array<{
    name: string;
    environment: 'node' | 'jsdom';
    isolate: boolean;
    include: string[];
  }> = [
    { name: 'node-shared', environment: 'node', isolate: false, include: buckets.nodeShared },
    { name: 'jsdom-shared', environment: 'jsdom', isolate: false, include: buckets.jsdomShared },
    { name: 'node-isolated', environment: 'node', isolate: true, include: buckets.nodeIso },
    { name: 'jsdom-isolated', environment: 'jsdom', isolate: true, include: buckets.jsdomIso },
  ];

  return candidates
    .filter((candidate) => candidate.include.length > 0)
    .map((candidate) => ({
      extends: true,
      test: {
        name: candidate.name,
        environment: candidate.environment,
        isolate: candidate.isolate,
        include: candidate.include,
        // jsdom-isolated suites mock modules, replace globals or load fake-indexeddb, and several
        // of them render large screens; a generous per-test timeout keeps a CPU-starved runner
        // from turning a slow (but passing) render into a red build. The 15s root default is too
        // tight for these under a full four-project parallel suite.
        ...(candidate.name === 'jsdom-isolated' ? { testTimeout: 30000 } : {}),
        // Shared jsdom workers reuse one document, so one file's leftover markup is the next
        // file's stray element; this unmounts it after every test (see vitest.setup.jsdom.ts).
        ...(candidate.environment === 'jsdom'
          ? { setupFiles: [JSDOM_SETUP, FAKE_TIMERS_SETUP] }
          : { setupFiles: [FAKE_TIMERS_SETUP] }),
      },
    }));
}

const config = defineConfig({
  // `PromptsDirectoryScreen` imports `virtual:prompts-prose`, which only a build plugin can load:
  // the same plugin the app build uses supplies the real gzipped corpus here, so a test renders the
  // screen with the same 111 files the build ships.
  plugins: [promptsProsePlugin()],
  resolve: {
    alias: [
      { find: '@', replacement: path.resolve(import.meta.dirname, '.') },
      { find: /^@askkim\/pedigree-host\/domain\/(.+)$/, replacement: `${path.resolve(import.meta.dirname, 'src/domain')}/$1` },
      { find: /^@askkim\/offline-pwa-engine\/engine\/(.+)$/, replacement: `${path.resolve(import.meta.dirname, 'node_modules/@askkim/offline-pwa-engine/src/engine')}/$1` },
      { find: '@askkim/offline-pwa-engine/engine/primitives', replacement: path.resolve(import.meta.dirname, 'node_modules/@askkim/offline-pwa-engine/src/engine/primitives/index.ts') },
      { find: '@askkim/offline-pwa-engine/engine/render', replacement: path.resolve(import.meta.dirname, 'node_modules/@askkim/offline-pwa-engine/src/engine/render/htmlDocument.ts') },
      { find: '@engine/react', replacement: path.resolve(import.meta.dirname, 'node_modules/@askkim/offline-pwa-engine/src/utils') },
      { find: '@engine', replacement: path.resolve(import.meta.dirname, 'node_modules/@askkim/offline-pwa-engine/src/engine') },
      { find: '@features', replacement: path.resolve(import.meta.dirname, 'node_modules/@askkim/offline-pwa-engine/src/features') },
      {
        find: /^@utils\/(canvasUtils|comboboxListPlacement|comboboxNav|perfTiming|useAccessibleDialog|useActionNotice|useAsyncSubmitLock|useKeyboardInset|useVirtualWindow)$/,
        replacement: `${path.resolve(import.meta.dirname, 'node_modules/@askkim/offline-pwa-engine/src/utils')}/$1`,
      },
      { find: '@utils', replacement: path.resolve(import.meta.dirname, 'src/utils') },
      // Explicit file: on Windows `src/app` + `.tsx` resolves to `src/App.tsx` through the
      // case-insensitive filesystem, so the barrel alias must name `index.ts` directly.
      {
        find: /^@app$/,
        replacement: path.resolve(import.meta.dirname, 'src/app/index.ts'),
      },
      {
        find: /^@app\//,
        replacement: `${path.resolve(import.meta.dirname, 'src/app')}/`,
      },
      { find: '@domain', replacement: path.resolve(import.meta.dirname, 'src/domain') },
    ],
  },
  test: {
    // The OPFS multi-vault restore test legitimately runs ~6s under a full parallel suite; the 5s
    // default turned a slow machine into a red build rather than a meaningful failure.
    testTimeout: 15000,
    // Root default stays isolated; clean suites opt into `isolate: false` inside `projects:` below.
    isolate: true,
    // Keep 2 workers on a 2-core VM, use every core a 4-core runner has, and cap at 8 so a
    // many-core host never spawns excess jsdom workers and swaps. The measured floor is the core
    // count, not 2: the 2026-12-08 baseline (availableParallelism() = 4, 275.0 s wall against a
    // 259.0 s sum of file durations, ~0.94 effective parallelism) showed the pool size was not the
    // thing serialising the run, and a 2-worker floor only under-used a 4-core host. Default forks
    // pool stays.
    maxWorkers: Math.min(8, Math.max(4, availableParallelism())),
    exclude: [...configDefaults.exclude, 'import/**', 'old/**', 'android-wrapper/**', 'packages/**'],
    projects: partitionTestProjects(
      areaName && areaName !== 'scripts' ? [path.join('src', areaName)] : ['src', 'scripts']
    ),
    coverage: {
      provider: 'v8',
      // json-summary keeps coverage/coverage-summary.json, so "which file is the biggest
      // uncovered pot" is answered from the last run instead of a full re-measurement.
      reporter: ['text-summary', 'json-summary'],
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['src/**/__tests__/**', 'src/**/*.d.ts'],
      // Every floor sits one point under the measured value, which leaves room for the one-function
      // wobble between two runs of the same suite without turning the gate red on its own. Floors
      // are the measured run minus one point, truncated, never hand-rounded.
      //
      // There is deliberately no global floor. A repo-wide average let one area's gains pay for
      // another's gaps — `src/components/**` sat at 77.1% functions while `src/domain/**` and
      // `src/engine/**` carried the average — and it would have fallen over on its own the moment the
      // framework moved out (P4, handoff-v4-package-shell-and-gate-split). Every layer that holds
      // logic now has its own floor, so a new untested screen cannot ride on tested engine code.
      //
      // Re-measured 2026-12-27 on this tree with a full `npm run verify:coverage` run (762 files):
      // domain 94.16/82.71/96.56/96.36, components 87.80/79.92/84.69/89.68, storage
      // 92.22/80.41/91.89/94.30, hooks 90.49/79.47/88.81/92.41, app 92.26/83.52/94.07/94.97,
      // utils 97.31/89.66/97.45/98.06 — each floor below is that measurement − 1 point.
      // Extracted `packages/engine` enforces its own floors in `packages/engine/vitest.config.ts`.
      thresholds: {
        'src/domain/**': { statements: 94, branches: 81, functions: 95, lines: 96 },
        'src/components/**': { statements: 86, branches: 78, functions: 83, lines: 88 },
        'src/storage/**': { statements: 92, branches: 78, functions: 91, lines: 94 },
        'src/hooks/**': { statements: 89, branches: 78, functions: 87, lines: 91 },
        'src/app/**': { statements: 89, branches: 76, functions: 87, lines: 89 },
        'src/utils/**': { statements: 92, branches: 83, functions: 93, lines: 93 },
      },
    },
  },
});

// A shard (see COVERAGE_AREAS) measures one area only and drops every floor: its total is that
// area's own coverage, which is genuinely lower than the whole suite's because the other areas' tests
// cover it too, so a floor here would be a false verdict either way. The aggregate run — the default
// path, every CI run and `verify:coverage` — keeps the full include and every floor above.
if (scopedCoverageFiles) {
  // Same files `scripts/coverage-scope.ts` selected, narrowed to the changed source files. The
  // aggregate include and every floor value above stay unchanged for the full run.
  config.test!.coverage!.include = scopedCoverageFiles;
  config.test!.coverage!.thresholds = undefined;
} else if (areaName === 'scripts') {
  config.test!.coverage!.include = ['scripts/**/*.ts'];
  config.test!.coverage!.exclude = ['scripts/**/__tests__/**', 'scripts/**/*.d.ts'];
  // Measured 2026-12-10 on the scripts shard after the C7 rows: 19.90/18.67/20.20/19.95. The ratchet
  // may raise this floor by at most the measured value minus 2 points, so it sits at 17/16/18/17 and
  // never mixes into a src/ floor.
  config.test!.coverage!.thresholds = {
    statements: 17,
    branches: 16,
    functions: 18,
    lines: 17,
  };
  config.test!.coverage!.reportsDirectory = 'coverage/shards/scripts';
} else if (areaName) {
  // The same file set the aggregate measures, narrowed to one area. A bare `src/<area>/**` also
  // matched the READMEs and the claim JSON there, and @vitest/coverage-v8 then printed a full
  // PARSE_ERROR stack for every one of them as it excluded them — 80+ red stacks on the domain shard
  // around a run that was green, which reads as a broken suite and is not one.
  config.test!.coverage!.include = [`src/${areaName}/**/*.{ts,tsx}`];
  config.test!.coverage!.thresholds = undefined;
  // `coverage/coverage-summary.json` is the whole suite's answer to "which file is the biggest
  // uncovered pot", so a slice must not leave its partial map there.
  config.test!.coverage!.reportsDirectory = `coverage/shards/${areaName}`;
}

export default config;
