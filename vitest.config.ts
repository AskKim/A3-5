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
      // Ratchet, re-measured 2026-11-30 from the full 236-file run over all of src/** after the
      // JSON-fallback slice (unimported files count, so a new file cannot float in untested):
      // st 76.04, br 65.34, fn 68.40, ln 77.95. Each floor is the measured value minus one point,
      // rounded down: close enough
      // that a regression fails on the next run, with enough room that the one-function wobble
      // between two runs of the same suite does not turn the gate red on its own.
      thresholds: {
        statements: 75,
        branches: 64,
        functions: 67,
        lines: 76,
        // Per-area floors stop one area's gains paying for another's gaps: components are the
        // thinnest shell (63.08% st) and domain the most mature (87.87% st), so a global average
        // alone would let new untested screens ride on tested domain code. Measured on the same
        // 236-file run: domain 87.95/73.45/87.08/90.41, components 63.21/55.35/54.84/64.88,
        // storage 69.72/61.49/71.17/71.53, hooks 81.03/66.50/74.98/82.88, engine
        // 75.15/65.31/81.51/77.93. Every area floor sits at the measured value minus one point,
        // rounded down: domain 86/72/86/89, components 62/54/53/63, storage 68/60/70/70, hooks
        // 80/65/73/81, engine 74/64/80/76. The JSON-fallback suite earned all four storage points.
        'src/domain/**': { statements: 86, branches: 72, functions: 86, lines: 89 },
        'src/components/**': { statements: 62, branches: 54, functions: 53, lines: 63 },
        'src/storage/**': { statements: 68, branches: 60, functions: 70, lines: 70 },
        'src/hooks/**': { statements: 80, branches: 65, functions: 73, lines: 81 },
        'src/engine/**': { statements: 74, branches: 64, functions: 80, lines: 76 },
      },
    },
  },
});
