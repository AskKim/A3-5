/**
 * @license
 * SPDX-FileCopyrightText: 2024-2026 AskKim
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Runs the one check for defect SCHEMA-CHANGE-NO-VERSION-BUMP-1. It is not in
 * the main test suite and is not gated.
 * PART 2 — FOR AI / DEVELOPERS: Standalone Vitest config for `checks/schema-change-bump/` only.
 * The root `vitest.config.ts` scans `src/` and `scripts/` for `*.test.ts`, so this file is outside
 * the full suite, CI, `verify:coverage` and `verify:test-baseline`; it runs only by
 * `npm run check:schema-change-bump`. No app aliases are needed: the check reads git and the
 * workflow file.
 */
import path from 'node:path';
import { defineConfig } from 'vitest/config';

const root = path.resolve(import.meta.dirname, '../..');

export default defineConfig({
  root,
  test: {
    environment: 'node',
    include: ['checks/schema-change-bump/**/*.test.ts'],
  },
});
