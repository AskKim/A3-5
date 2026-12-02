/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The boot path has tests for the link that names a pen or a chore, the crash
 * that recovers from a rolling backup, and the quiet tidy-up after the screen opens.
 * PART 2 — FOR AI / DEVELOPERS: IMP-558, the startup-hydration remainder suite.
 */

import type { ImprovementEntry } from '../types';

export const IMP_558: ImprovementEntry = {
  id: 'IMP-558',
  claimToken: 'a5add3fd-6ea6-4bee-938d-0ee161a6c7a9',
  title: 'The Boot Path Says What Happened',
  category: 'backup-safety',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/hooks/workspaceStore/useStartupHydration.ts',
    'src/hooks/__tests__/startupHydrationRemainder.test.ts',
    'docs/plans/handoff-coverage-startup-hydration.yaml',
    'src/domain/improvements/claims/IMP-558.json',
    'src/domain/improvements/entries/imp-558.ts',
    'src/domain/improvements/prose/imp-558.ts',
    'IMPROVEMENTS.md',
    'PROMPT_CHANGES.md',
    'EXTRACTION_INVENTORY.md',
  ],
  invariants: [
    {
      filePath: 'src/hooks/workspaceStore/useStartupHydration.ts',
      requiredSubstrings: [
        'export function resolveStartupLanding',
        'export async function loadStartupWorkspace',
        'export function useStartupHydration',
      ],
    },
    {
      filePath: 'src/hooks/__tests__/startupHydrationRemainder.test.ts',
      requiredSubstrings: [
        'opens the recovered workspace and says where it came from',
        'prunes expired resolved conflicts and keeps the rest on screen',
        'keeps the repaired workspace in memory when the re-save is refused',
      ],
    },
  ],
};
