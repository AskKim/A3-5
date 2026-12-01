/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The coverage gate no longer goes red on a panel that is working. The
 * diagnostics panel fetches its improvements log only when asked, and on a busy test run that first
 * fetch needs longer than the one-second default the test waited, so a correct click looked like a
 * missing button.
 * PART 2 — FOR AI / DEVELOPERS: IMP-376. Registered through `./index.ts`, which is generated; do not
 * move it back into a `registry-part-0N.ts` file.
 */

import type { ImprovementEntry } from '../types';

export const IMP_376: ImprovementEntry = {
  id: 'IMP-376',
  claimToken: 'b746f5e6-0738-4449-bd8c-71e21529de16',
  title: 'The Lazy Registry Load Gets The Test Timeout Budget',
  category: 'ci-tooling',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-01',
  status: 'active',
  userIntent:
    '`npm run verify:coverage` was red on `diagnosticsAndSupportPanel.deep.render.test.tsx` → `loads the improvements log, filters by milestone and exports it`: after the "View Tracked Improvements" click the milestone row was reported missing. The panel is correct — it lazy-imports the 200+ kB `improvementRegistry` chunk on demand (IMP-063) — but that test waited with `waitFor`\'s one-second default while the first transform of that chunk alone takes about 2.5 s, and longer under the coverage run next to 254 other test files. A gate that fails on a working panel either gets skimmed past or gets "fixed" by deleting the assertion.',
  summary:
    'The single `waitFor` for the `All (n)` milestone button in that case now passes `{ timeout: 15000 }`, the file-level `testTimeout` already declared in `vitest.config.ts`, so the wait covers a cold lazy-chunk load instead of the 1 s default. Nothing else moved: the button must still appear with the exact `/^All \\(\\d+\\)$/` name, the three milestone buttons are still counted, and every export assertion is unchanged. Proof: the case passes alone on the old code in 2.5 s but failed inside the suite, and `npm run verify:coverage` now reports 254 files / 2,285 tests passing with the coverage floor intact.',
  files: [
    'src/components/__tests__/diagnosticsAndSupportPanel.deep.render.test.tsx',
    'src/domain/improvements/entries/imp-376.ts',
  ],
  invariants: [
    {
      filePath: 'src/components/__tests__/diagnosticsAndSupportPanel.deep.render.test.tsx',
      requiredSubstrings: ['View Tracked Improvements', 'timeout: 15000'],
      rationale:
        'The generous timeout belongs to the lazy-chunk wait and nowhere else; dropping it back to the default restores the red gate, and widening other waits would hide a real stall.',
    },
  ],
  restorePlaybook: [
    'Measure before moving a number: `npx vitest run src/components/__tests__/diagnosticsAndSupportPanel.deep.render.test.tsx -t "loads the improvements log"` takes about 2.5 s on a clear machine, which is the cold import of the `improvementRegistry` chunk, not a missing element.',
    'Keep the lazy import in `DiagnosticsAndSupportPanel.tsx` (IMP-063) and keep this wait at the file `testTimeout`; the fix is the wait, never eager-loading the registry into every screen that mounts diagnostics.',
  ],
};
