/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Crash Log Stays Capped While the App Is Open.
 * PART 2 — FOR AI / DEVELOPERS: IMP-277, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 4 of the file-size handoff). The object and its
 * `prose/imp-277.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_277: ImprovementEntry = {
  id: 'IMP-277',
  title: 'The Crash Log Stays Capped While the App Is Open',
  category: 'diagnostics-sync',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-30',
  status: 'active',
  files: [
    'src/storage/crashLogger.ts',
    'src/storage/__tests__/crashLoggerWritePruning.test.ts',
    'src/domain/improvements/registry-part-05.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/storage/crashLogger.ts',
      requiredSubstrings: [
        'RETENTION_PRUNE_EVERY_N_WRITES',
        'scheduleRetentionPrune()',
        'retentionPruneInFlight',
      ],
      rationale:
        'Without the write counter the prune runs only at boot and on a config change, so a long session grows past the cap again.',
    },
    {
      filePath: 'src/storage/__tests__/crashLoggerWritePruning.test.ts',
      requiredSubstrings: [
        'prunes the IndexedDB store back to the 500-entry cap',
        'drops entries older than the retention window without waiting for a restart',
      ],
      rationale:
        'Both limits need a test that keeps logging inside one session — a boot-time prune passes a weaker test.',
    },
  ],
};
