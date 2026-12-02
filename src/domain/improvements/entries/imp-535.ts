/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The native bridge's eight failure arms now run in tests, so a refused
 * native export, print, vault snapshot or back-press handler is proven to report instead of
 * disappearing.
 * PART 2 — FOR AI / DEVELOPERS: IMP-535, row 1 of `handoff-dead-catch-arms`.
 */
import type { ImprovementEntry } from '../types';

export const IMP_535: ImprovementEntry = {
  id: 'IMP-535',
  claimToken: '11466b3f-1ffc-4931-b5fb-4a04e18582b1',
  title: 'The Native Bridge Failure Arms Actually Run',
  category: 'diagnostics-sync',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/native/pedigreeBridgeDeadArms.test.ts',
    'src/domain/improvements/claims/IMP-535.json',
    'src/domain/improvements/entries/imp-532.ts',
    'src/domain/improvements/prose/imp-532.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/native/pedigreeBridgeDeadArms.test.ts',
      requiredSubstrings: ['BACK_HANDLER_ERROR', 'IOS_SYNC_SNAPSHOT_FAILED', 'ANDROID_POST_MESSAGE_FAILED', 'WEB_SHARE_FALLBACK'],
    },
  ],
};
