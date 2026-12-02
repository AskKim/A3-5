/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The recovery half of browser file storage is now proven end to end — a backup
 * can be read back as JSON or a download and deleted once, herd archives survive a lost or corrupted
 * folder index, the evidence that a returning breeder's data was wiped survives a bad sentinel, and a
 * broken IndexedDB database is still salvaged into a readable dump before any reset.
 * PART 2 — FOR AI / DEVELOPERS: IMP-373. Registered through `./index.ts`, which is generated; do not
 * move it back into a `registry-part-0N.ts` file.
 */

import type { ImprovementEntry } from '../types';

export const IMP_373: ImprovementEntry = {
  id: 'IMP-373',
  claimToken: 'dffcff64-66a4-47a5-b5c1-278f72fa007b',
  title: 'The Recovery Path Is Tested, Not Just Written',
  category: 'backup-safety',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-01',
  status: 'active',
  files: [
    'src/storage/__tests__/opfsStorageSalvage.test.ts',
    'vitest.config.ts',
    'scripts/chunk-budget.json',
  ],
  invariants: [
    {
      filePath: 'src/storage/__tests__/opfsStorageSalvage.test.ts',
      requiredSubstrings: [
        'readOpfsVaultBackupRawJson',
        'rebuilds a lost or corrupt archive index',
        'dumpIndexedDbDatabaseToOpfs',
        'inspectOpfsNamespaces',
      ],
      rationale:
        'These four cover the promises that only matter after a failure; a suite that drops one of them still passes and still reads as full recovery coverage.',
    },
    {
      filePath: 'vitest.config.ts',
      requiredSubstrings: ["'src/storage/**': { statements:"],
      rationale:
        'The storage floor is the number this suite earned; leaving it at 70 lets a later slice remove the recovery suite without the gate noticing. The number itself now lives in IMP-444 so the next ratchet edits one place.',
    },
    {
      filePath: 'scripts/chunk-budget.json',
      requiredSubstrings: ['"dataChunkKiB":'],
      rationale:
        'The entry prose is registry data, so the data-chunk ceiling has to move with it; the pin belongs to the newest entry only.',
    },
  ],
};
