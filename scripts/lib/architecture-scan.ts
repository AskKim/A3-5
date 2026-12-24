/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: `src/domain/__tests__/modularLayerArchitecture.test.ts` walks the app tree
 * with this helper. `src/engine/__tests__/frameworkArchitecture.test.ts` keeps its own copy because
 * the framework test must pass in a tree without `scripts/`.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `scripts/lib/architecture-scan.ts` — the file walker (`walkNonTestTsFiles`) the app-side
 * architecture test imports. It reads the tree at call time, not at import time, so a test sees the
 * files that exist when it runs.
 *
 * Split in P2 of `handoff-v4-package-shell-and-gate-split`: `src/engine/__tests__/frameworkArchitecture
 * .test.ts` holds the framework half, `src/domain/__tests__/modularLayerArchitecture.test.ts` keeps the
 * Pedigree half. Only the Pedigree test imports this module, and nothing here may import the app or
 * the domain.
 */

import fs from 'node:fs';
import path from 'node:path';

export const ROOT_DIR = process.cwd();

/**
 * Every non-test `.ts`/`.tsx` file under `relDir`, sorted. Test folders and build output are skipped.
 * A missing scan root throws so a moved or deleted tree cannot pass silently with an empty list.
 */
export function walkNonTestTsFiles(relDir: string): string[] {
  const absDir = path.join(ROOT_DIR, relDir);
  if (!fs.existsSync(absDir)) {
    throw new Error(`[architecture-scan] scan root does not exist: ${relDir}`);
  }
  const results: string[] = [];
  for (const entry of fs.readdirSync(absDir, { withFileTypes: true })) {
    const childRel = path.posix.join(relDir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === '__tests__' || entry.name === 'node_modules' || entry.name === 'dist') {
        continue;
      }
      results.push(...walkNonTestTsFiles(childRel));
    } else if (
      entry.isFile() &&
      /\.(ts|tsx)$/.test(entry.name) &&
      !/\.test\.(ts|tsx)$/.test(entry.name)
    ) {
      results.push(childRel);
    }
  }
  return results.sort();
}
