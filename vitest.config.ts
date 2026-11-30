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
      // Ratchet, re-measured 2026-11-30 from the full 224-file run over all of src/** (unimported
      // files count, so a new file cannot float in untested): st 75.59, br 64.91, fn 67.71,
      // ln 77.51. Each floor is the measured value minus one point, rounded down: close enough
      // that a regression fails on the next run, with enough room that the one-function wobble
      // between two runs of the same suite does not turn the gate red on its own.
      thresholds: {
        statements: 74,
        branches: 63,
        functions: 66,
        lines: 76,
        // Per-area floors stop one area's gains paying for another's gaps: components are the
        // thinnest shell (63.08% st) and domain the most mature (87.87% st), so a global average
        // alone would let new untested screens ride on tested domain code. Measured on the same
        // 224-file run: domain 87.87/73.40/86.90/90.34, components 63.08/54.92/54.67/64.79,
        // storage 67.89/59.40/68.82/69.86, hooks 79.91/65.19/74.19/81.71, engine
        // 75.04/65.22/81.42/77.75. Storage earned all four points in the startup-recovery slice
        // (IMP-294), so its floor is 66/58/67/68; the deferred-maintenance slice (IMP-295) carried
        // hooks branches and functions across a whole point, so those move to 64/73 while their
        // statements and lines stay at 78/80. Domain, components, engine and the global floor keep
        // theirs because nothing there moved.
        'src/domain/**': { statements: 86, branches: 71, functions: 85, lines: 88 },
        'src/components/**': { statements: 62, branches: 53, functions: 53, lines: 63 },
        'src/storage/**': { statements: 66, branches: 58, functions: 67, lines: 68 },
        'src/hooks/**': { statements: 78, branches: 64, functions: 73, lines: 80 },
        'src/engine/**': { statements: 73, branches: 63, functions: 79, lines: 76 },
      },
    },
  },
});
