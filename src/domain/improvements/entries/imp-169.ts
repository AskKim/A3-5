/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Cover the Barn Scheduler Gantt Timeline.
 * PART 2 — FOR AI / DEVELOPERS: IMP-169, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 3 of the file-size handoff). The object and its
 * `prose/imp-169.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_169: ImprovementEntry = {
  id: 'IMP-169',
  title: 'Cover the Barn Scheduler Gantt Timeline',
  category: 'diagnostics-sync',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-28',
  status: 'active',
  files: [
    'vitest.config.ts',
    'src/components/__tests__/schedulerGantt.render.test.tsx',
    'src/domain/improvements/registry-part-05.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'vitest.config.ts',
      requiredSubstrings: ['thresholds:', "'src/components/**'", "'src/domain/**'"],
      rationale:
        'A later entry pins the current numbers, so this one only guards the shape: the per-area thresholds must keep existing, or the Gantt suite could be deleted while the global gate still passed.',
    },
    {
      filePath: 'src/components/__tests__/schedulerGantt.render.test.tsx',
      requiredSubstrings: [
        "role=\"button\"",
        'Apply 1 Smart Escalation',
        "getByLabelText('Paste peer delta JSON')",
      ],
      rationale:
        'The bar role, the escalation banner button and the manual-delta input are the three interactive surfaces this suite exists to protect.',
    },
  ],
};
