/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-299, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_299: ImprovementProse = {
  summary: '`verify:coverage` is `vitest run --coverage` — the same files under the same config, instrumented, with the per-area floors attached — so the bare pass bought nothing. `npm run verify` now runs `lint`, the invariant gates and then `verify:coverage` once, and `ci.yml` runs the coverage step alone. The merge-blocking property is unchanged because the coverage run is the test run: a failing test still fails the job. IMP-008 pinned the literal `npm test` token in `ci.yml`, and superseded entries are still evaluated, so its invariant is re-pinned to `npm run verify:coverage` rather than replaced; this entry forbids the duplicate from returning in either file.',
  userIntent: '`npm run verify` ran the whole vitest suite as `npm test` and then again inside `verify:coverage`, and `ci.yml` repeated the same pair, so every sweep spent about half its time executing the same files twice for one coverage number.',
  restorePlaybook: [
    'Keep one test execution per sweep. A plain suite run is `verify:coverage`; do not reintroduce a bare `npm test` beside it in either the verify chain or `ci.yml`.',
    'A new gate belongs in the verify chain and as its own `ci.yml` step, but never as a second full suite run — the coverage gate already executes every test file.',
  ],
};
