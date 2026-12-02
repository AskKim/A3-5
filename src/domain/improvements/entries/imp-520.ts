/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Every way the phone, desktop or browser host can refuse a bridge call now has
 * a test that makes it refuse.
 * PART 2 — FOR AI / DEVELOPERS: IMP-520, row 1 of `handoff-error-reporting-2`.
 */
import type { ImprovementEntry } from '../types';

export const IMP_520: ImprovementEntry = {
  id: 'IMP-520',
  claimToken: 'ba4f43f2-b82f-490e-baf6-b3766ffc8163',
  title: 'Ten Bridge Failure Arms Finally Run',
  category: 'diagnostics-sync',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/engine/bridge/__tests__/platformBridgeFailureDiagnostics.test.ts',
    'src/domain/improvements/claims/IMP-520.json',
    'src/domain/improvements/entries/imp-520.ts',
    'src/domain/improvements/prose/imp-520.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/engine/bridge/__tests__/platformBridgeFailureDiagnostics.test.ts',
      requiredSubstrings: ['NATIVE_EXPORT_FAILED', 'IOS_STORAGE_BRIDGE_ERROR', 'getDiagnosticEvents()'],
    },
  ],
};
