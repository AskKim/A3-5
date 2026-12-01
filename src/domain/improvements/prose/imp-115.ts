/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-115, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_115: ImprovementProse = {
  summary: 'Milestone 6 complete: `@vitest/coverage-v8` is installed at the vitest version, `vitest.config.ts` measures `src/**` (tests excluded) and enforces floors of 47% statements, 39% branches, 33% functions and 48% lines, and `npm run verify:coverage` joins `npm run verify`. Measuring over all of `src/**` matters: the first run without an explicit include only counted files a test happened to import and reported 71.88 / 59.73 / 69.09 / 74.07, while the honest figure over every source file is 48.01 / 40.31 / 34.35 / 49.23 — untested modules were simply absent. Floors sit a point under the honest numbers as a ratchet.',
  userIntent: 'Test count is not coverage: the suite could grow while whole modules stayed untested, and nothing in the pipeline would notice.',
  restorePlaybook: [
    'Coverage floors are a ratchet: raise them when the real numbers rise, lower them only with a recorded reason.',
    'Coverage measures `src/**` minus tests; do not exclude source to make a floor pass.',
  ],
};
