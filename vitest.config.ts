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
        // 187-file run: domain 87.46/72.87/86.65/89.95, components 59.70/51.59/49.81/61.36,
        // storage 61.95/48.20/55.96/63.75, engine 74.55/64.76/80.51/77.29; hooks re-measured
        // 2026-11-29 at 54.78/43.20/49.40/55.82 over the 191-file run.
        'src/domain/**': { statements: 86, branches: 71, functions: 85, lines: 88 },
        'src/components/**': { statements: 58, branches: 50, functions: 48, lines: 60 },
        'src/storage/**': { statements: 60, branches: 47, functions: 54, lines: 62 },
        'src/hooks/**': { statements: 53, branches: 42, functions: 48, lines: 54 },
        'src/engine/**': { statements: 73, branches: 63, functions: 79, lines: 76 },
      },
    },
  },
});
