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
      // Ratchet, re-measured 2026-11-28 from the full 183-file run over all of src/** (unimported
      // files count, so a new file cannot float in untested): st 69.26, br 59.42, fn 58.97,
      // ln 70.97. Each floor is the measured value minus one point, rounded down: close enough
      // that a regression fails on the next run, with enough room that the one-function wobble
      // between two runs of the same suite does not turn the gate red on its own.
      thresholds: {
        statements: 68,
        branches: 58,
        functions: 57,
        lines: 69,
        // Per-area floors stop one area's gains paying for another's gaps: components are the
        // thinnest shell (51.24% st) and domain the most mature (86.90% st), so a global average
        // alone would let new untested screens ride on tested domain code. Measured on the same
        // Merge of IMP-215 with the naming/diagnostics branch: domain 86.93/72.36/86.51/89.38,
        // components 55.00/47.94/45.12/56.57, storage 61.26/48.10/55.02/63.05,
        // hooks 49.19/38.20/46.78/50.10, engine 74.39/64.61/80.33/77.11.
        'src/domain/**': { statements: 85, branches: 71, functions: 85, lines: 88 },
        'src/components/**': { statements: 54, branches: 46, functions: 44, lines: 55 },
        'src/storage/**': { statements: 60, branches: 47, functions: 54, lines: 62 },
        'src/hooks/**': { statements: 48, branches: 37, functions: 45, lines: 49 },
        'src/engine/**': { statements: 73, branches: 63, functions: 79, lines: 76 },
      },
    },
  },
});
