/**
 * @license
 * SPDX-FileCopyrightText: 2024-2026 AskKim
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Runs the one check for row CLOCK-SKEW-UNSEEN-OFFLINE-1 (a clock that is slow
 * or fast, online warning on load, and the device-day care date guard). The main test suite does not run it.
 * PART 2 — FOR AI / DEVELOPERS: Standalone Vitest config for `checks/clock-skew-offline/` only.
 * The root `vitest.config.ts` scans `src/` and `scripts/` for `*.test.ts`, so this file is outside
 * the full suite, CI, `verify:coverage` and `verify:test-baseline`; it runs only by
 * `npm run check:clock-skew-offline`. The aliases mirror the root config so the check imports the
 * real app modules.
 */
import path from 'node:path';
import { defineConfig } from 'vitest/config';

const root = path.resolve(import.meta.dirname, '../..');

export default defineConfig({
  root,
  resolve: {
    alias: [
      { find: '@', replacement: root },
      {
        find: '@engine',
        replacement: path.resolve(root, 'node_modules/@askkim/offline-pwa-engine/src/engine'),
      },
      {
        find: '@features',
        replacement: path.resolve(root, 'node_modules/@askkim/offline-pwa-engine/src/features'),
      },
      { find: '@utils', replacement: path.resolve(root, 'src/utils') },
      { find: /^@app$/, replacement: path.resolve(root, 'src/app/index.ts') },
      { find: /^@app\//, replacement: `${path.resolve(root, 'src/app')}/` },
      { find: '@domain', replacement: path.resolve(root, 'src/domain') },
    ],
  },
  test: {
    environment: 'node',
    include: ['checks/clock-skew-offline/**/*.test.ts'],
    env: { TZ: 'America/Chicago' },
  },
});
