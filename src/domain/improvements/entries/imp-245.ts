/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Cover the Developer Console Telemetry, OPFS Tools and Phrase-Gated Resets.
 * PART 2 — FOR AI / DEVELOPERS: IMP-245, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 4 of the file-size handoff). The object and its
 * `prose/imp-245.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_245: ImprovementEntry = {
  id: 'IMP-245',
  title: 'Cover the Developer Console Telemetry, OPFS Tools and Phrase-Gated Resets',
  category: 'diagnostics-sync',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-29',
  status: 'active',
  files: [
    'vitest.config.ts',
    'scripts/chunk-budget.json',
    'src/components/__tests__/developmentScreen.deep.render.test.tsx',
    'src/domain/improvements/registry-part-05.ts',
    'docs/plans/handoff-coverage-ratchet.yaml',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'vitest.config.ts',
      requiredSubstrings: ['thresholds:', "'src/components/**'"],
      rationale:
        'This entry carries the current component floors; without them the developer console suite could be deleted while the gate still passed at the old, lower numbers.',
    },
    {
      filePath: 'src/components/__tests__/developmentScreen.deep.render.test.tsx',
      requiredSubstrings: ['Run Export Canary Probe', 'Arm Destructive Controls', 'Record Validated Event'],
      rationale:
        'The canary, the destructive arming gate and the validated diagnostic trigger are the three controls that can misreport storage health or erase data; a renamed control should fail the suite rather than silently stop being exercised.',
    },
  ],
};
