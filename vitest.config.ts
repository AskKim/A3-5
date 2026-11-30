/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Sets how the test runner runs: module aliases, environment and coverage floors.
 * PART 2 — FOR AI / DEVELOPERS: Vitest config: @engine/@features/@app/@domain aliases, jsdom environment, coverage provider and per-area thresholds.
 */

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
    exclude: [...configDefaults.exclude, 'import/**', 'old/**', 'android-wrapper/**'],
    coverage: {
      provider: 'v8',
      // json-summary keeps coverage/coverage-summary.json, so "which file is the biggest
      // uncovered pot" is answered from the last run instead of a full re-measurement.
      reporter: ['text-summary', 'json-summary'],
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['src/**/__tests__/**', 'src/**/*.d.ts'],
      // Ratchet, re-measured 2026-11-28 from the full 179-file run over all of src/** (unimported
      // files count, so a new file cannot float in untested): st 67.92, br 58.23, fn 57.11,
      // ln 69.59. Each floor is the measured value minus one point, rounded down: close enough
      // that a regression fails on the next run, with enough room that the one-function wobble
      // between two runs of the same suite does not turn the gate red on its own.
      thresholds: {
        statements: 66,
        branches: 57,
        functions: 56,
        lines: 68,
        // Per-area floors stop one area's gains paying for another's gaps: components are the
        // thinnest shell (58.33% st) and domain the most mature (86.16% st), so a global average
        // alone would let new untested screens ride on tested domain code. Measured on the same
        // 193-file run: domain 87.69/73.13/86.82/90.17, components 63.01/54.53/54.56/64.72,
        // storage 61.97/48.30/55.91/63.76, hooks 60.81/46.73/54.19/62.17, engine
        // 74.55/64.76/80.51/77.29.
        'src/domain/**': { statements: 86, branches: 71, functions: 85, lines: 88 },
        'src/components/**': { statements: 61, branches: 53, functions: 53, lines: 63 },
        'src/storage/**': { statements: 60, branches: 47, functions: 54, lines: 62 },
        'src/hooks/**': { statements: 63, branches: 47, functions: 55, lines: 64 },
        'src/engine/**': { statements: 73, branches: 63, functions: 79, lines: 76 },
      },
    },
  },
});
