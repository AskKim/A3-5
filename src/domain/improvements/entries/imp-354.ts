/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Shows, Feed Lots and the Biosecurity Purge Are Tested Where They Cascade.
 * PART 2 — FOR AI / DEVELOPERS: IMP-354. Shows, Feed Lots and the Biosecurity Purge Are Tested Where They Cascade. Registered through
 * `./index.ts`; never move it into a `registry-part-0N.ts`.
 */
import type { ImprovementEntry } from '../types';

export const IMP_354: ImprovementEntry = {
    id: 'IMP-354',
    claimToken: '89198ce4-74a6-4fed-806a-3fbfd56ef513',
    title: 'Shows, Feed Lots and the Biosecurity Purge Are Tested Where They Cascade',
    category: 'workflow-polish',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
    files: [
      'src/hooks/__tests__/showAndFeedActions.test.ts',
      'vitest.config.ts',
      'scripts/chunk-budget.json',
      'src/domain/improvements/entries/imp-354.ts',
      'docs/plans/handoff-coverage-ratchet.yaml',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/hooks/__tests__/showAndFeedActions.test.ts',
        requiredSubstrings: [
          'Selected feed batch no longer exists.',
          'Biosecurity auto-purge is set to Manual Only (0 days).',
          'Feed allocation removed and batch stock restored.',
        ],
      },
      {
        filePath: 'vitest.config.ts',
        requiredSubstrings: [
          "'src/hooks/**': { statements:",
          "'src/storage/**': { statements:",
          "'src/components/**': { statements:",
        ],
      },
      {
        filePath: 'src/hooks/workspaceStore/useShowAndFeedActions.ts',
        requiredSubstrings: ['export async function saveShowAction', 'purgeExpiredFeedTagPhotosPure'],
      },
      {
        filePath: 'scripts/chunk-budget.json',
        requiredSubstrings: ['"dataChunkKiB":'],
      },
    ],
};
