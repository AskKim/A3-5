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
      // Ratchet, re-measured 2026-11-30 from the full 219-file run over all of src/** (unimported
      // files count, so a new file cannot float in untested): st 74.53, br 63.57, fn 65.99,
      // ln 76.40. Each floor is the measured value minus one point, rounded down: close enough
      // that a regression fails on the next run, with enough room that the one-function wobble
      // between two runs of the same suite does not turn the gate red on its own.
      thresholds: {
        statements: 73,
        branches: 62,
        functions: 64,
        lines: 75,
        // Per-area floors stop one area's gains paying for another's gaps: components are the
        // thinnest shell (63.08% st) and domain the most mature (87.87% st), so a global average
        // alone would let new untested screens ride on tested domain code. Measured on the same
        // 219-file run: domain 87.87/73.39/86.90/90.34, components 63.08/54.92/54.67/64.79,
        // storage 62.08/48.59/56.55/63.89, hooks 76.90/62.47/72.02/78.64, engine
        // 75.04/65.22/81.42/77.75. Only hooks earned whole points in this ratchet (the sync
        // orchestration slice), so every other area keeps its floor; their headroom is not this
        // commit's to spend.
        'src/domain/**': { statements: 86, branches: 71, functions: 85, lines: 88 },
        'src/components/**': { statements: 62, branches: 53, functions: 53, lines: 63 },
        'src/storage/**': { statements: 61, branches: 47, functions: 55, lines: 62 },
        'src/hooks/**': { statements: 75, branches: 61, functions: 71, lines: 77 },
        'src/engine/**': { statements: 73, branches: 63, functions: 79, lines: 76 },
      },
    },
  },
});
