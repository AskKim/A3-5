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
      // Ratchet, re-measured 2026-11-30 from the full 222-file run over all of src/** (unimported
      // files count, so a new file cannot float in untested): st 75.37, br 64.80, fn 67.56,
      // ln 77.28. Each floor is the measured value minus one point, rounded down: close enough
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
        // 222-file run: domain 87.87/73.40/86.90/90.34, components 63.08/54.92/54.67/64.79,
        // storage 66.69/58.69/67.91/68.61, hooks 79.34/64.63/73.79/81.08, engine
        // 75.04/65.22/81.42/77.75. Hooks earned whole points in this ratchet (the SQLite restore
        // seam and boot routing), so their floor moved to 78/63/72/80; the ephemeral-mode slice
        // (IMP-292) lifted storage by a third of a point without earning another whole point, so
        // storage keeps 65/57/66/67 until a later slice crosses it, and domain, components and
        // engine keep theirs because nothing there moved.
        'src/domain/**': { statements: 86, branches: 71, functions: 85, lines: 88 },
        'src/components/**': { statements: 62, branches: 53, functions: 53, lines: 63 },
        'src/storage/**': { statements: 65, branches: 57, functions: 66, lines: 67 },
        'src/hooks/**': { statements: 78, branches: 63, functions: 72, lines: 80 },
        'src/engine/**': { statements: 73, branches: 63, functions: 79, lines: 76 },
      },
    },
  },
});
