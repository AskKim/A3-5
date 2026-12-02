/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Cover the Crash Logger Boot Wiring and Memory Sampler.
 * PART 2 — FOR AI / DEVELOPERS: IMP-176, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 3 of the file-size handoff). The object and its
 * `prose/imp-176.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_176: ImprovementEntry = {
  id: 'IMP-176',
  title: 'Cover the Crash Logger Boot Wiring and Memory Sampler',
  category: 'diagnostics-sync',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-28',
  status: 'active',
  files: [
    'vitest.config.ts',
    'src/storage/__tests__/crashLoggerGlobals.test.ts',
    'src/domain/improvements/registry-part-05.ts',
    'docs/plans/handoff-coverage-ratchet.yaml',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'vitest.config.ts',
      requiredSubstrings: ['thresholds:', 'statements:', 'branches:'],
      rationale:
        'The numeric floors themselves are pinned by the newest entry that raised them (IMP-212); this entry only asserts the gate still declares global thresholds, so the boot-wiring suite cannot be deleted while the gate quietly stops checking anything.',
    },
    {
      filePath: 'src/storage/__tests__/crashLoggerGlobals.test.ts',
      requiredSubstrings: [
        'installGlobalCrashHandlers',
        "'unhandledrejection'",
        'pedigree_session_heartbeat_v1',
      ],
      rationale:
        'The install call, the rejection listener and the heartbeat key are the three pieces that prove this suite exercises the boot path rather than the helpers alongside it.',
    },
  ],
};
