/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: When the crash screen cannot read your workspace it now says so — in the log
 * and inside the support bundle — instead of shipping a bundle that looks like your records were empty.
 * PART 2 — FOR AI / DEVELOPERS: IMP-422, row 2 of `handoff-error-logging`. Allocated from
 * `claims/IMP-422.json` (claimToken below). Registered through the generated `./index.ts`; do not move
 * this entry into a `registry-0N.ts` part file.
 */

import type { ImprovementEntry } from '../types';

export const IMP_422: ImprovementEntry = {
  id: 'IMP-422',
  claimToken: '6f5c8bab-07a7-4c39-9c5c-824af9ab4f55',
  title: 'The Crash Screen Says Why The Workspace Copy Is Missing',
  category: 'diagnostics-sync',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/components/CrashErrorBoundary.tsx',
    'src/storage/storageProtection.ts',
    'src/domain/supportBundle.ts',
    'src/components/__tests__/crashErrorBoundarySupportSnapshot.render.test.tsx',
    'src/domain/improvements/claims/IMP-422.json',
    'src/domain/improvements/entries/imp-422.ts',
    'src/domain/improvements/prose/imp-422.ts',
    'docs/plans/handoff-error-logging.yaml',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/components/CrashErrorBoundary.tsx',
      requiredSubstrings: ['Support snapshot unavailable', 'snapshotOmissionReason', 'omissionReason'],
    },
    {
      filePath: 'src/domain/supportBundle.ts',
      requiredSubstrings: ['Workspace Data:     Omitted —', 'snapshotOmissionReason'],
    },
    {
      filePath: 'src/storage/storageProtection.ts',
      requiredSubstrings: ['Rolling snapshot backup could not be read', 'logDiagnosticEvent'],
    },
    {
      filePath: 'src/components/__tests__/crashErrorBoundarySupportSnapshot.render.test.tsx',
      requiredSubstrings: [
        'Support snapshot unavailable',
        'Workspace Data:     Omitted —',
        'no rolling backup was found',
      ],
    },
  ],
};
