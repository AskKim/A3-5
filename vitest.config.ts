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
    exclude: [...configDefaults.exclude, 'import/**', 'old/**', 'android-wrapper/**'],
    coverage: {
      provider: 'v8',
      // json-summary keeps coverage/coverage-summary.json, so "which file is the biggest
      // uncovered pot" is answered from the last run instead of a full re-measurement.
      reporter: ['text-summary', 'json-summary'],
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['src/**/__tests__/**', 'src/**/*.d.ts'],
      // Ratchet, re-measured 2026-11-28 from a full 177-file run over all of src/** (unimported
      // files count, so a new file cannot float in untested): st 67.26, br 57.57, fn 55.79,
      // ln 68.89. Each floor is the measured value minus one point, rounded down: close enough
      // that a regression fails on the next run, with enough room that the one-function wobble
      // between two runs of the same suite does not turn the gate red on its own.
      thresholds: {
        statements: 66,
        branches: 56,
        functions: 54,
        lines: 67,
        // Per-area floors stop one area's gains paying for another's gaps: components are the
        // thinnest shell (48.73% st) and domain the most mature (86.04% st), so a global average
        // alone would let new untested screens ride on tested domain code. Measured on the same
        // run: domain 86.04/71.68/85.80/88.44, components 48.73/42.37/38.12/50.07, storage
        // 61.30/48.10/55.11/63.08, hooks 49.19/38.20/46.78/50.10, engine 74.32/64.45/80.33/77.11.
        'src/domain/**': { statements: 85, branches: 70, functions: 84, lines: 87 },
        'src/components/**': { statements: 47, branches: 41, functions: 37, lines: 49 },
        'src/storage/**': { statements: 60, branches: 47, functions: 54, lines: 62 },
        'src/hooks/**': { statements: 48, branches: 37, functions: 45, lines: 49 },
        'src/engine/**': { statements: 73, branches: 63, functions: 79, lines: 76 },
      },
    },
  },
});
