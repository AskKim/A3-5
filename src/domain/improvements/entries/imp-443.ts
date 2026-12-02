/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A browser share into Pedigree now says what happened — in the worker console
 * and in the app's own diagnostics — instead of leaving an empty inbox and no explanation.
 * PART 2 — FOR AI / DEVELOPERS: IMP-443, row 4 of `handoff-error-logging`. Allocated from
 * `claims/IMP-443.json` (claimToken below). Registered through the generated `./index.ts`; do not
 * move this entry into a `registry-0N.ts` part file.
 */

import type { ImprovementEntry } from '../types';

export const IMP_443: ImprovementEntry = {
  id: 'IMP-443',
  claimToken: 'c2e44137-9f05-4249-9727-40e9c008aefc',
  title: 'A Shared File Says Whether It Arrived',
  category: 'stability-pwa',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/sw.ts',
    'src/domain/shareTargetIntake.ts',
    'src/domain/__tests__/shareTargetIntake.test.ts',
    'src/app/ports/incomingFile.tsx',
    'src/app/ports/__tests__/incomingFilePort.test.ts',
    'src/domain/improvements/claims/IMP-443.json',
    'src/domain/improvements/entries/imp-443.ts',
    'src/domain/improvements/prose/imp-443.ts',
    'docs/plans/handoff-error-logging.yaml',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/sw.ts',
      requiredSubstrings: [
        'handleSharedFiles',
        'describeShareIntake',
        'SHARE_INTAKE_MESSAGE_TYPE',
        'client.postMessage',
        'SHARE_INBOX_MAX_FILE_BYTES',
      ],
    },
    {
      filePath: 'src/domain/shareTargetIntake.ts',
      requiredSubstrings: [
        'intakeSharedFiles',
        'describeShareIntake',
        "'unreadable-body'",
        "'storage-failure'",
        'skippedCount',
      ],
    },
    {
      filePath: 'src/app/ports/incomingFile.tsx',
      requiredSubstrings: ['applyShareIntakeNotice', 'installShareIntakeObserver', 'Share intake:'],
    },
    {
      filePath: 'src/domain/__tests__/shareTargetIntake.test.ts',
      requiredSubstrings: ['unreadable-body', 'storage-failure', 'too-large', 'text-only'],
    },
    {
      filePath: 'src/app/ports/__tests__/incomingFilePort.test.ts',
      requiredSubstrings: ['applyShareIntakeNotice', 'Share intake:'],
    },
  ],
};
