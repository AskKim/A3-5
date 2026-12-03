/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Closing the folder picker without choosing a folder no longer looks like a
 * dead button: the screen says the folder is not connected and that nothing was read or written.
 * PART 2 — FOR AI / DEVELOPERS: IMP-419 (click-through audit: silent cancel on the local folder sync).
 */
import type { ImprovementEntry } from '../types';

export const IMP_419: ImprovementEntry = {
  id: 'IMP-419',
  claimToken: 'cf000a6f-d192-465a-ac6e-c8f757296e75',
  title: 'A Cancelled Folder Picker Says So Instead Of Looking Untouched',
  category: 'stability-pwa',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-01',
  status: 'active',
  files: [
    'src/components/hub/HubSyncPanel.tsx',
    'src/components/hub/useHubImportActions.ts',
  ],
  invariants: [
    {
      filePath: 'src/components/hub/HubSyncPanel.tsx',
      requiredSubstrings: ['syncNeutral'],
    },
    {
      filePath: 'src/components/hub/useHubImportActions.ts',
      requiredSubstrings: ["'AbortError'"],
    },
  ],
};
