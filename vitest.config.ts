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
] as const;

// A typo in the area name must fail loudly: an include that matches nothing has nothing to measure and
// would otherwise report a green shard that ran no file at all.
const areaName = process.env.COVERAGE_AREA;
if (areaName && !COVERAGE_AREAS.some((area) => area === areaName)) {
  throw new Error(`COVERAGE_AREA="${areaName}" is not one of: ${COVERAGE_AREAS.join(', ')}`);
}

const SKIP_DIRS = new Set(['import', 'old', 'android-wrapper', 'node_modules']);
const JSDOM_ENV_RE = /@vitest-environment\s+jsdom/;
const JSDOM_SETUP = path.resolve(import.meta.dirname, 'vitest.setup.jsdom.ts');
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
function partitionTestProjects(scanRoot: string): TestProjectConfiguration[] {
  const rootDir = import.meta.dirname;
  const startDir = path.resolve(rootDir, scanRoot);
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

  walk(startDir);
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
        // Shared jsdom workers reuse one document, so one file's leftover markup is the next
        // file's stray element; this unmounts it after every test (see vitest.setup.jsdom.ts).
        ...(candidate.environment === 'jsdom' ? { setupFiles: [JSDOM_SETUP] } : {}),
      },
    }));
}

const config = defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, '.'),
      '@engine': path.resolve(import.meta.dirname, 'src/engine'),
      '@features': path.resolve(import.meta.dirname, 'src/features'),
      '@app': path.resolve(import.meta.dirname, 'src/app'),
      '@domain': path.resolve(import.meta.dirname, 'src/domain'),
    },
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
    exclude: [...configDefaults.exclude, 'import/**', 'old/**', 'android-wrapper/**'],
    projects: partitionTestProjects(
      areaName && areaName !== 'scripts' ? path.join('src', areaName) : 'src'
    ),
    coverage: {
      provider: 'v8',
      // json-summary keeps coverage/coverage-summary.json, so "which file is the biggest
      // uncovered pot" is answered from the last run instead of a full re-measurement.
      reporter: ['text-summary', 'json-summary'],
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['src/**/__tests__/**', 'src/**/*.d.ts'],
      // Every floor sits one point under the measured value, which leaves room for the one-function
      // wobble between two runs of the same suite without turning the gate red on its own.
      // Floors are the measured run minus one point, truncated, never hand-rounded: 2026-12-03,
      // the full 431-file run over all of src/** measured global 88.38/76.66/83.46/90.25, domain
      // 93.10/78.76/92.63/95.04, components 84.00/76.25/77.06/85.71, storage 90.13/76.07/90.46/92.21,
      // hooks 86.85/71.84/79.82/88.68, engine 86.58/76.43/91.40/89.17, so each floor below is the
      // measured value − 1 point.
      thresholds: {
        statements: 87,
        branches: 75,
        functions: 82,
        lines: 89,
        // Per-area floors stop one area's gains paying for another's gaps: components are the
        // thinnest shell and domain the most mature, so a global average alone would let new untested
        // screens ride on tested domain code. The coverage ratchet (handoff-coverage-post-split C8)
        // re-measured the whole tree on 2026-12-10 at tip 5ac88772 and raised only the floors with two
        // points of headroom, to floor(measured - 1): domain branches 79.96 to 78 and functions 94.25
        // to 93, components statements 85.31 to 84 and functions 78.48 to 77, storage 91.84/77.82/91.41
        // to 90/76/90, hooks 90.05/77.15/85.00/90.05 to 89/76/84/89. Domain statements (1.57 of
        // headroom) and lines, components branches (1.84) and lines (0.31), and storage lines (0.84)
        // kept their floors. The global floors and src/engine/** did not move: P4 of
        // handoff-v4-package-shell-and-gate-split owns the post-split floor set.
        'src/domain/**': { statements: 92, branches: 78, functions: 93, lines: 94 },
        'src/components/**': { statements: 84, branches: 75, functions: 77, lines: 84 },
        'src/storage/**': { statements: 90, branches: 76, functions: 90, lines: 91 },
        'src/hooks/**': { statements: 89, branches: 76, functions: 84, lines: 89 },
        'src/engine/**': { statements: 85, branches: 75, functions: 90, lines: 88 },
      },
    },
  },
});

// A shard (see COVERAGE_AREAS) measures one area only and drops every floor: its total is that
// area's own coverage, which is genuinely lower than the whole suite's because the other areas' tests
// cover it too, so a floor here would be a false verdict either way. The aggregate run — the default
// path, every CI run and `verify:coverage` — keeps the full include and every floor above.
if (areaName === 'scripts') {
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
