/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The update machinery's quiet half now has tests — clearing a broken build's
 * caches, the "nobody to ask" answer, an offline tab staying quiet, and the worker's own callbacks.
 * PART 2 — FOR AI / DEVELOPERS: IMP-567, the PWA update-manager remainder suite.
 */

import type { ImprovementEntry } from '../types';

export const IMP_567: ImprovementEntry = {
  id: 'IMP-567',
  claimToken: '42708b05-103a-4519-9925-5c6c95811ac4',
  title: 'The Update Machinery Answers Even When Nothing Happens',
  category: 'stability-pwa',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/storage/pwaUpdateManager.ts',
    'src/storage/__tests__/pwaUpdateRemainder.test.ts',
    'docs/plans/handoff-coverage-pwa-update.yaml',
    'src/domain/improvements/claims/IMP-567.json',
    'src/domain/improvements/entries/imp-567.ts',
    'src/domain/improvements/prose/imp-567.ts',
    'IMPROVEMENTS.md',
    'PROMPT_CHANGES.md',
    'EXTRACTION_INVENTORY.md',
  ],
  invariants: [
    {
      filePath: 'src/storage/pwaUpdateManager.ts',
      requiredSubstrings: [
        'export async function purgePrecacheCaches',
        'export function initPwaUpdater',
        'export function usePwaUpdateStatus',
      ],
    },
    {
      filePath: 'src/storage/__tests__/pwaUpdateRemainder.test.ts',
      requiredSubstrings: [
        'deletes only the workbox and precache caches and reports how many went',
        'answers unavailable when no fetch implementation exists',
        'stops the focus auto-check while the owner has marked the device offline',
      ],
    },
  ],
};
