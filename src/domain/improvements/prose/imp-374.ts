/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-374, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk. Moved here by S2 of `handoff-registry-prose-split`.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_374: ImprovementProse = {
  summary: 'Deletes the "Tests | `npm test`" row from the Phase 1 table in `AGENTS.md` and gives the suite run to the aggregate row, which already runs `verify:coverage` — a sweep that followed both rows executed every test file twice. The remaining rows renumber (invariant gates 4, aggregate 5, preflight 6, metadata 7, build 8, chunk graph 8b, hidden modules 8c, subpath build 9, site identity 9b) so no row cites a stale number, and the aggregate row states outright that a bare suite run never belongs beside it. Follow-up (2026-12-01): the table leg reads the section as table rows and counts only a backticked `npm run` in the command cell, so prose that names a gate can no longer stand in for a step, and `src/domain/__tests__/sweepParity.test.ts` drives the real script against a throwaway workspace — the passing table, a missing build-only gate, a bare suite row, a prose-only mention, an unbackticked mention in the command cell, and a row promising a gate CI never runs.',
  userIntent: 'The owner asked for row 4 of the sweep table to be folded into the aggregate so nobody runs the test suite twice, and for a check that a CI gate cannot go missing from the sweep table again — `verify:hidden-omission` had been one.',
  restorePlaybook: [
    'Add a gate to the `verify` chain and to `ci.yml` together, then name it in the Phase 1 table — `npm run verify:sweep-parity` fails from whichever of the three lists is missing it.',
    'A build-only gate is not covered by the aggregate row: `BUILD_ONLY` exempts it from the chain, so it needs its own Phase 1 step, and the sweep-table leg is what refuses the omission.',
    'Never reintroduce a bare `npm test` step, in the table or the chain: `verify:coverage` runs every test file once, and the parity gate now reads the sweep table for the second execution.',
    '`preflight:lint` is the only sweep command CI does not run, because `preflight.yml` owns it; it lives in `SWEEP_ONLY` with that reason rather than in a silent skip.',
  ],
};
