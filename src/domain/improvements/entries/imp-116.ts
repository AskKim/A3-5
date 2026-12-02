/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Timing Instrumentation for Restores.
 * PART 2 — FOR AI / DEVELOPERS: IMP-116, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 2 of the file-size handoff). The object and its
 * `prose/imp-116.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_116: ImprovementEntry = {
  id: 'IMP-116',
  title: 'Timing Instrumentation for Restores',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  files: [
    'src/utils/perfTiming.ts',
    'src/hooks/workspaceStore/restoreOrchestrator.ts',
    'src/utils/__tests__/perfTiming.test.ts',
  ],
  invariants: [
    {
      filePath: 'src/hooks/workspaceStore/restoreOrchestrator.ts',
      requiredSubstrings: ["appPerfTimings.time('restore:destructive'"],
      rationale:
        'Instrumentation that is not on the shared restore path measures nothing, because every restore goes through this function.',
    },
    {
      filePath: 'src/utils/perfTiming.ts',
      requiredSubstrings: ['createPerfTimingRecorder', 'while (kept.length > limit)'],
      rationale:
        'The ring bound is what keeps instrumentation from becoming its own memory leak.',
    },
  ],
};
