/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: `npm run verify` is two halves so each fits a short shell, and a green
 * `verify:gates` used to print nothing about the other half — so its output could be quoted as a
 * full pass while the coverage floor had never run. The gates half now ends by saying exactly that.
 * PART 2 — FOR AI / DEVELOPERS: IMP-382, allocated from `claims/IMP-382.json` (claimToken below).
 * Registered through the generated `./index.ts`; never move this entry into a `registry-part-0N.ts`.
 * The written explanation is in `../prose/imp-382.ts`, resolved lazily by `loadImprovementsProse()`,
 * because a session entry's prose is not boot payload. The notice itself is one trailing `node -e`
 * print in `verify:gates`: no gate is added, removed or reordered, so neither half gets slower.
 * `verify:sweep-parity` reads a chain body as `npm run` calls only, so the print is not counted as a
 * gate — and the printed text avoids the `npm run <script>` form for that same reason.
 */
import type { ImprovementEntry } from '../types';

export const IMP_382: ImprovementEntry = {
  id: 'IMP-382',
  claimToken: 'b78d8a64-47b8-44df-953e-89058d1a2588',
  title: 'The Gates Half Says the Coverage Floor Has Not Run',
  category: 'ci-tooling',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-01',
  status: 'active',
  files: [
    'package.json',
    'scripts/README.md',
    'src/domain/improvements/prose/imp-382.ts',
    'EXTRACTION_INVENTORY.md',
  ],
  invariants: [
    {
      filePath: 'package.json',
      requiredSubstrings: ['Coverage floor NOT run yet'],
      rationale:
        'The whole honesty fix is the printed line; a future tidy-up of the chain that drops the trailing print silently restores a green half that reads like a full pass.',
    },
    {
      filePath: 'scripts/README.md',
      requiredSubstrings: ['quoted as a full pass'],
      rationale:
        'The scripts index is where a reader learns what each half proves; it must keep saying that a green `verify:gates` is not the full verification.',
    },
  ],
};
