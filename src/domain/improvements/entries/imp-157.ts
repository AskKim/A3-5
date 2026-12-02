/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Mount the Memo, Wool, Mileage and Founder Species Panels.
 * PART 2 — FOR AI / DEVELOPERS: IMP-157, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 3 of the file-size handoff). The object and its
 * `prose/imp-157.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_157: ImprovementEntry = {
  id: 'IMP-157',
  title: 'Mount the Memo, Wool, Mileage and Founder Species Panels',
  category: 'ci-tooling',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-28',
  status: 'active',
  files: [
    'vitest.config.ts',
    'src/components/__tests__/speciesPanels.render.test.tsx',
    'src/domain/improvements/registry-part-05.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'vitest.config.ts',
      requiredSubstrings: ['thresholds:', "'src/components/**'", "'src/hooks/**'"],
      rationale:
        'A later entry pins the current numbers, so this one only guards the shape: the per-area thresholds must keep existing, because without them the suites could be deleted while the global gate still passed.',
    },
    {
      filePath: 'src/components/__tests__/speciesPanels.render.test.tsx',
      requiredSubstrings: ['Confirm Clear', 'Founder-Loss Ledger', 'Save Harvest'],
      rationale:
        'These three assertions are the only proof that the clear-notes gate, the tab switch and the harvest form actually render; dropping them would leave the suite counting mounts instead of behaviour.',
    },
  ],
};
