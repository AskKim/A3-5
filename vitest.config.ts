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

export default defineConfig({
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
      // Ratchet, re-measured 2026-11-30 from the full 236-file run over all of src/** after the
      // JSON-fallback slice (unimported files count, so a new file cannot float in untested):
      // st 76.31, br 65.48, fn 68.61, ln 78.24. Each floor is the measured value minus one point,
      // rounded down: close enough
      // that a regression fails on the next run, with enough room that the one-function wobble
      // between two runs of the same suite does not turn the gate red on its own.
      thresholds: {
        statements: 75,
        branches: 64,
        functions: 68,
        lines: 77,
        // Per-area floors stop one area's gains paying for another's gaps: components are the
        // thinnest shell (63.78% st) and domain the most mature (88.08% st), so a global average
        // alone would let new untested screens ride on tested domain code. Measured on the same
        // 254-file run: domain 88.08/73.50/87.28/90.52, components 63.78/55.64/55.10/65.45,
        // storage 73.27/64.01/73.58/75.07, hooks 81.27/66.59/75.91/83.07, engine
        // 76.44/67.08/82.77/79.05. Every area floor sits at the measured value minus one point,
        // rounded down: domain 87/72/86/89, components 62/54/54/64, storage 72/63/72/74, hooks
        // 80/65/74/82, engine 75/66/81/78. The OPFS salvage suite (IMP-373) and the merged main
        // tree together earned the rises.
        'src/domain/**': { statements: 87, branches: 72, functions: 86, lines: 89 },
        'src/components/**': { statements: 62, branches: 54, functions: 54, lines: 64 },
        'src/storage/**': { statements: 72, branches: 63, functions: 72, lines: 74 },
        'src/hooks/**': { statements: 80, branches: 65, functions: 74, lines: 82 },
        'src/engine/**': { statements: 75, branches: 66, functions: 81, lines: 78 },
      },
    },
  },
});
