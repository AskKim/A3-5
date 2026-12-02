/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Sets how the test runner runs: module aliases, environment and coverage floors.
 * PART 2 — FOR AI / DEVELOPERS: Vitest config: @engine/@features/@app/@domain aliases, jsdom environment, coverage provider and per-area thresholds.
 */

import { availableParallelism } from 'node:os';
import path from 'node:path';
import { configDefaults, defineConfig } from 'vitest/config';

/**
 * The per-area coverage shards: `npm run coverage:domain` (and components, storage, hooks, engine) run
 * one area's test files with coverage scoped to that area, so a five-minute shell gets an answer
 * instead of a timeout. The floors stay in `thresholds` below, and only the whole suite can judge
 * them: every other area's tests cover this area too, so a slice measures genuinely less (2026-12-01 —
 * engine reads 38.23% statements alone against 76.46% in the aggregate, storage 69.94% against
 * 73.40%). A shard therefore reports coverage and enforces no floor at all; `verify:coverage` stays
 * the gate, and a shard writes its report under `coverage/shards/<area>/` rather than over the
 * whole-suite `coverage/coverage-summary.json`.
 */
const COVERAGE_AREAS = ['domain', 'components', 'storage', 'hooks', 'engine'] as const;

// A typo in the area name must fail loudly: an include that matches nothing has nothing to measure and
// would otherwise report a green shard that ran no file at all.
const areaName = process.env.COVERAGE_AREA;
if (areaName && !COVERAGE_AREAS.some((area) => area === areaName)) {
  throw new Error(`COVERAGE_AREA="${areaName}" is not one of: ${COVERAGE_AREAS.join(', ')}`);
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
    // S3b trial measured 2026-11-30: isolate:false runs 126s against 185s, but 16 files / 98 tests
    // fail on shared module state (see handoff-repo-ergonomics.yaml), so it stays off until that
    // triage is its own slice.
    isolate: true,
    // Vitest sizes itself from `availableParallelism()`, but this suite leaves a core for the
    // coverage reporter on the two-core sandbox: the untouched config ran verify:coverage in 275s.
    // Two forks fill both cores and finish it in 168s (275s -> 168s), so the floor is two workers. The cap of
    // four is what stops a many-core runner starting a fork per core: every fork carries a jsdom
    // world, so past a handful the machine swaps and the run gets slower, not faster. The default
    // forks pool stays — a `--pool=threads` trial was quicker but surfaced an order-dependent
    // timezone failure in the model date-parsing tests, which is a real defect to fix, not a knob.
    maxWorkers: Math.min(4, Math.max(2, availableParallelism() - 1)),
    exclude: [...configDefaults.exclude, 'import/**', 'old/**', 'android-wrapper/**'],
    coverage: {
      provider: 'v8',
      // json-summary keeps coverage/coverage-summary.json, so "which file is the biggest
      // uncovered pot" is answered from the last run instead of a full re-measurement.
      reporter: ['text-summary', 'json-summary'],
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['src/**/__tests__/**', 'src/**/*.d.ts'],
      // Floors stay where they are; the measurement beside them is refreshed so the next raise is cut
      // from a current run instead of a stale one. 2026-12-02, the full 283-file / 2,601-test run over
      // all of src/** (unimported files count, so a new file cannot float in untested): st 78.75,
      // br 67.30, fn 70.81, ln 80.77 — every floor still sits below the measured value minus one
      // point, which is what leaves room for the one-function wobble between two runs of the same
      // suite without turning the gate red on its own.
      // Floors are the measured run minus one point, truncated, never hand-rounded: 2026-12-02,
      // the full 372-file / 3,447-test run over all of src/** measured global
      // 83.03/71.24/74.98/85.04, domain 90.63/76.23/88.83/92.68, components 70.83/63.82/60.79/72.78,
      // storage 87.96/74.19/88.22/90.17, hooks 86.75/71.65/79.80/88.61, engine 82.00/71.73/90.03/84.93,
      // so each floor below is the measured value − 1 point.
      thresholds: {
        statements: 82,
        branches: 70,
        functions: 73,
        lines: 84,
        // Per-area floors stop one area's gains paying for another's gaps: components are the
        // thinnest shell (67.80% st) and domain the most mature (88.91% st), so a global average
        // alone would let new untested screens ride on tested domain code. Measured on the same
        // 298-file run, aggregated from its own coverage-summary.json: domain 88.91/73.75/87.62/91.26,
        // components 67.80/60.29/58.02/69.70, storage 77.72/67.22/76.00/79.81, hooks
        // 84.43/70.17/78.66/86.22, engine 77.17/68.41/83.05/79.94. Each floor still sits below its
        // area's measured value minus one point: domain 87/72/86/89, components 66/59/57/68, storage
        // 76/66/75/78, hooks 80/65/74/82, engine 75/66/81/78. The OPFS suites (IMP-373, IMP-378), the
        // species hub cage/show suite (IMP-386) and the captured-idea store suite (IMP-449) earned the
        // earlier rises; the import/export hub's encrypted exports, photos archive, delta guards and
        // folder sync earned the first components rise to 65/57/55/67 (IMP-476, measured at
        // 66.67/58.56/56.98/68.49 against 64.44/56.97/55.86/66.08 with that suite taken out), and the
        // merged tip then measured 67.80/60.29/58.02/69.70, which earns the second step to
        // 66/59/57/68 recorded here.
        'src/domain/**': { statements: 89, branches: 75, functions: 87, lines: 91 },
        'src/components/**': { statements: 69, branches: 62, functions: 59, lines: 71 },
        'src/storage/**': { statements: 86, branches: 73, functions: 87, lines: 89 },
        'src/hooks/**': { statements: 85, branches: 70, functions: 78, lines: 87 },
        'src/engine/**': { statements: 81, branches: 70, functions: 89, lines: 83 },
      },
    },
  },
});

// A shard (see COVERAGE_AREAS) measures one area only and drops every floor: its total is that
// area's own coverage, which is genuinely lower than the whole suite's because the other areas' tests
// cover it too, so a floor here would be a false verdict either way. The aggregate run — the default
// path, every CI run and `verify:coverage` — keeps the full include and every floor above.
if (areaName) {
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
