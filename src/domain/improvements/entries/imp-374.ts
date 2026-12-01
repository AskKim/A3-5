/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The full-sweep instructions ran the whole test suite twice, and nothing checked
 * that the instructions still named every gate. Both are fixed here.
 * PART 2 — FOR AI / DEVELOPERS: IMP-374. Registered through `./index.ts`, which is generated; do not
 * move it into a `registry-part-0N.ts` file.
 */
import type { ImprovementEntry } from '../types';

export const IMP_374: ImprovementEntry = {
  id: 'IMP-374',
  claimToken: 'e3b3fdc6-2896-4132-88d5-8329a103ed04',
  title: 'One Suite Run Per Sweep, and a Sweep Table the Parity Gate Can Police',
  category: 'ci-tooling',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-01',
  status: 'active',
  userIntent:
    'The owner asked for row 4 of the sweep table to be folded into the aggregate so nobody runs the test suite twice, and for a check that a CI gate cannot go missing from the sweep table again — `verify:hidden-omission` had been one.',
  summary:
    'Deletes the "Tests | `npm test`" row from the Phase 1 table in `AGENTS.md` and gives the suite run to the aggregate row, which already runs `verify:coverage` — a sweep that followed both rows executed every test file twice. The remaining rows renumber (invariant gates 4, aggregate 5, preflight 6, metadata 7, build 8, chunk graph 8b, hidden modules 8c, subpath build 9, site identity 9b) so no row cites a stale number, and the aggregate row states outright that a bare suite run never belongs beside it.',
  files: [
    'scripts/verify-sweep-parity.ts',
    'AGENTS.md',
    'scripts/README.md',
    'src/domain/improvements/claims/IMP-374.json',
  ],
  invariants: [
    {
      filePath: 'scripts/verify-sweep-parity.ts',
      requiredSubstrings: ['Phase 1', 'SWEEP_ONLY', 'the full-sweep table'],
      rationale:
        'The third leg is only real while it reads the Phase 1 section, can name the one gate the sweep runs that CI does not, and reports drift in the table rather than in a list nobody opens.',
    },
    {
      filePath: 'AGENTS.md',
      requiredSubstrings: ['| 8c | Hidden modules |', 'folded into the coverage step so it runs once'],
      rationale:
        'The hidden-module gate needs its own row because no aggregate covers it, and the aggregate row must keep saying that the suite runs once inside `verify:coverage` — that sentence is the instruction the deleted row used to contradict.',
    },
    {
      filePath: 'scripts/README.md',
      requiredSubstrings: ['never names a gate CI runs'],
      rationale:
        'The gate table is where a sweep author learns what the check does; it claimed the sweep-document comparison before the code made it, and now has to keep describing it.',
    },
  ],
  restorePlaybook: [
    'Add a gate to the `verify` chain and to `ci.yml` together, then name it in the Phase 1 table — `npm run verify:sweep-parity` fails from whichever of the three lists is missing it.',
    'A build-only gate is not covered by the aggregate row: `BUILD_ONLY` exempts it from the chain, so it needs its own Phase 1 step, and the sweep-table leg is what refuses the omission.',
    'Never reintroduce a bare `npm test` step, in the table or the chain: `verify:coverage` runs every test file once, and the parity gate now reads the sweep table for the second execution.',
    '`preflight:lint` is the only sweep command CI does not run, because `preflight.yml` owns it; it lives in `SWEEP_ONLY` with that reason rather than in a silent skip.',
  ],
};
