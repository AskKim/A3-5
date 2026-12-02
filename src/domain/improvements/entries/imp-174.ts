/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Cover the Crash Logger Config, Toasts and Retention.
 * PART 2 — FOR AI / DEVELOPERS: IMP-174, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 3 of the file-size handoff). The object and its
 * `prose/imp-174.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_174: ImprovementEntry = {
  id: 'IMP-174',
  title: 'Cover the Crash Logger Config, Toasts and Retention',
  category: 'diagnostics-sync',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-28',
  status: 'active',
  files: [
    'vitest.config.ts',
    'src/storage/__tests__/crashLogger.test.ts',
    'src/domain/improvements/registry-part-05.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'vitest.config.ts',
      requiredSubstrings: ['thresholds:', 'statements:', 'branches:'],
      rationale:
        'The numeric floors themselves are pinned by the newest entry that raised them (IMP-212); this entry only asserts the gate still declares global thresholds, so the crash-logger suite cannot be deleted while the gate quietly stops checking anything.',
    },
    {
      filePath: 'src/storage/__tests__/crashLogger.test.ts',
      requiredSubstrings: ["import 'fake-indexeddb/auto'", 'writeEmergencySessionTraceSync', 'QuotaExceededError'],
      rationale:
        'The IDB shim, the synchronous trace write and the quota reclassification are the three behaviours that only exist because a crash destroys the normal async path.',
    },
  ],
};
