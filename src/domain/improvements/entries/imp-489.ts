/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The hooks coverage floor is met again, and four files that no test had ever
 * opened — the capability card, the help modal, the cloud folder panel and the PDF adapter — now
 * have tests that would fail if they broke.
 * PART 2 — FOR AI / DEVELOPERS: IMP-489, the execution of `handoff-coverage-gaps` from the measured
 * 2026-12-02 suite. Allocated from `claims/IMP-489.json` (claimToken below). Registered through the
 * generated `./index.ts`; do not move this entry into a `registry-0N.ts` part file.
 */

import type { ImprovementEntry } from '../types';

export const IMP_489: ImprovementEntry = {
  id: 'IMP-489',
  claimToken: 'a9b1d1f4-5baa-4e54-8bf6-f5c33b1a5cef',
  title:
    'The Hooks Floor Holds, And Four Untested Screens Speak For Themselves',
  category: 'ci-tooling',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/hooks/workspaceStore/storeFacades.ts',
    'src/hooks/__tests__/useKeyboardInset.test.ts',
    'src/hooks/workspaceStore/__tests__/storeFacades.test.ts',
    'src/components/__tests__/DeviceCapabilityCard.test.tsx',
    'src/components/__tests__/HelpDocumentationModal.test.tsx',
    'src/components/__tests__/CloudAppFolderSyncPanel.test.tsx',
    'src/utils/__tests__/webPdfActions.test.ts',
    'docs/plans/handoff-coverage-gaps.yaml',
    'src/domain/improvements/claims/IMP-489.json',
    'src/domain/improvements/entries/imp-489.ts',
    'src/domain/improvements/prose/imp-489.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/hooks/workspaceStore/storeFacades.ts',
      requiredSubstrings: [
        'export const selectShellFacade',
        'export const selectDataFacade',
        'export type WorkspaceStoreFacadeCoverage',
      ],
    },
    {
      filePath: 'src/hooks/__tests__/useKeyboardInset.test.ts',
      requiredSubstrings: [
        '--kb-inset',
        'publishes the covered height once mounted',
        'renderHook',
      ],
    },
    {
      filePath: 'src/components/__tests__/DeviceCapabilityCard.test.tsx',
      requiredSubstrings: [
        'Apply Recommended Low-Memory Settings',
        'Reopen Device Capability Details',
      ],
    },
    {
      filePath: 'src/components/__tests__/CloudAppFolderSyncPanel.test.tsx',
      requiredSubstrings: [
        'Reset Circuit Breaker & Retry Sync',
        'Clear Memory Token',
      ],
    },
    {
      filePath: 'src/utils/__tests__/webPdfActions.test.ts',
      requiredSubstrings: [
        'rasterDataUrlToPdfJpeg',
        'buildAndDownloadPdfDocument',
      ],
    },
  ],
};
