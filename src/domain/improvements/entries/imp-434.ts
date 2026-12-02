/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: When the crash log cannot save or read its own history, it now says so on the
 * console instead of failing without a word — once, and without looping back into itself.
 * PART 2 — FOR AI / DEVELOPERS: IMP-434, row 3 of `handoff-error-logging`. Allocated from
 * `claims/IMP-434.json` (claimToken below). Registered through the generated `./index.ts`; do not move
 * this entry into a `registry-0N.ts` part file.
 */

import type { ImprovementEntry } from '../types';

export const IMP_434: ImprovementEntry = {
  id: 'IMP-434',
  claimToken: '33aa98a2-ee59-441d-b4e5-e6bcb9e1d8cb',
  title: 'The Crash Logger Says When Its Own Storage Fails',
  category: 'diagnostics-sync',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/storage/crashLogger.ts',
    'src/storage/__tests__/crashLoggerSelfReporting.test.ts',
    'src/domain/improvements/claims/IMP-434.json',
    'src/domain/improvements/entries/imp-434.ts',
    'src/domain/improvements/prose/imp-434.ts',
    'docs/plans/handoff-error-logging.yaml',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/storage/crashLogger.ts',
      requiredSubstrings: [
        'reportLoggerSelfFailure',
        'fallbackConsoleError = origConsoleError',
        'Diagnostic entry could not be persisted to IndexedDB',
        'Diagnostic history could not be cleared',
      ],
    },
    {
      filePath: 'src/storage/__tests__/crashLoggerSelfReporting.test.ts',
      requiredSubstrings: [
        'could not be persisted',
        'could not be read',
        'pruning failed',
        'could not be cleared',
      ],
    },
  ],
};
