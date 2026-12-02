/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Cover the Gantt LAN Handshake Wiring.
 * PART 2 — FOR AI / DEVELOPERS: IMP-172, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 3 of the file-size handoff). The object and its
 * `prose/imp-172.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_172: ImprovementEntry = {
  id: 'IMP-172',
  title: 'Cover the Gantt LAN Handshake Wiring',
  category: 'diagnostics-sync',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-28',
  status: 'active',
  files: [
    'src/components/__tests__/schedulerGanttLan.render.test.tsx',
    'src/domain/improvements/registry-part-05.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/components/__tests__/schedulerGanttLan.render.test.tsx',
      requiredSubstrings: [
        "vi.mock('../../app/ports/p2pLanChannel'",
        'Paste host Offer code',
        'Push Outbox to Peer',
      ],
      rationale:
        'The port mock, the offer-code input and the connected-only push control are what make this a wiring test of the drawer rather than of the transport.',
    },
    {
      filePath: 'vitest.config.ts',
      requiredSubstrings: ['thresholds:', "'src/components/**'", "'src/engine/**'"],
      rationale:
        'The floors did not move in this change, so the entry only guards that the per-area thresholds still exist.',
    },
  ],
};
