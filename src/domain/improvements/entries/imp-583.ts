/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A sync change is no longer dropped from the outbox as "already exported"
 * because the browser refused one small storage write while the change was being numbered.
 * PART 2 — FOR AI / DEVELOPERS: IMP-583, the monotonic half of the logical counter.
 */
import type { ImprovementEntry } from '../types';

export const IMP_583: ImprovementEntry = {
  id: 'IMP-583',
  claimToken: '60c88143-ddfb-4263-a724-511e924b5145',
  title: 'A Logical Counter Never Reverses Under A Refused Storage Write',
  category: 'diagnostics-sync',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/storage/localSyncChannels.ts',
    'src/storage/__tests__/logicalCounterMonotonic.test.ts',
    'src/domain/improvements/claims/IMP-583.json',
    'src/domain/improvements/entries/imp-583.ts',
    'src/domain/improvements/prose/imp-583.ts',
    'IMPROVEMENTS.md',
    'EXTRACTION_INVENTORY.md',
  ],
  invariants: [
    {
      filePath: 'src/storage/localSyncChannels.ts',
      requiredSubstrings: [
        'const next = Math.max(candidate, lastIssuedLogicalCounter + 1);',
        'let lastIssuedLogicalCounter = 0;',
      ],
    },
    {
      filePath: 'src/storage/__tests__/logicalCounterMonotonic.test.ts',
      requiredSubstrings: [
        'keeps an operation clear of the watermark a delta file already carried',
        'hands out strictly increasing counters across refusal, recovery and no-storage',
      ],
    },
  ],
};
