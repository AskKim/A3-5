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
      // Every floor below is derived from the measurement beside it, never hand-picked: floor =
      // measured − 1 point, truncated, which leaves room for the one-function wobble between two runs
      // of the same suite without turning the gate red on its own. Refreshed by IMP-573 (the ratchet's
      // closing slice) from the full 371-file / 3,430-test run over all of src/** on 2026-12-02
      // (unimported files count, so a new file cannot float in untested): st 83.06, br 71.26,
      // fn 75.02, ln 85.07.
      thresholds: {
        statements: 82,
        branches: 70,
        functions: 74,
        lines: 84,
        // Per-area floors stop one area's gains paying for another's gaps: components are the
        // thinnest shell (70.99% st) and domain the most mature (90.62% st), so a global average
        // alone would let new untested screens ride on tested domain code. Measured on the same
        // 371-file IMP-573 run, aggregated from its own coverage-summary.json: domain
        // 90.62/76.24/88.83/92.67, components 70.99/63.97/60.91/72.94, storage 87.96/74.19/88.22/90.17,
        // hooks 86.77/71.59/79.82/88.63, engine 82.00/71.73/90.03/84.93. Each floor is its area's
        // measured value minus one point: domain 89/75/87/91, components 69/62/59/71, storage
        // 86/73/87/89, hooks 85/70/78/87, engine 81/70/89/83. Earlier rises came from the OPFS suites
        // (IMP-373, IMP-378), the species hub cage/show suite (IMP-386), the captured-idea store
        // (IMP-449), the import/export hub's encrypted exports, photos archive, delta guards and
        // folder sync (IMP-476), and the coverage-ratchet slices IMP-549, IMP-554, IMP-556, IMP-558,
        // IMP-567, IMP-571 and IMP-573 that closed the backlog this file used to carry.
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
