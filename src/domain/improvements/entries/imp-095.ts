/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Cloud-Sync Settings & PKCE Actions Moved Into a Sub-Hook.
 * PART 2 — FOR AI / DEVELOPERS: IMP-095, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 2 of the file-size handoff). The object and its
 * `prose/imp-095.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_095: ImprovementEntry = {
  id: 'IMP-095',
  title: 'Cloud-Sync Settings & PKCE Actions Moved Into a Sub-Hook',
  category: 'diagnostics-sync',
  release: 'alpha-3',
  source: 'session',
  files: [
    'src/hooks/workspaceStore/useCloudSyncActions.ts',
    'src/hooks/__tests__/cloudSyncActions.test.ts',
    'src/hooks/useWorkspaceStore.ts',
    'docs/plans/handoff-modularity-reusability.yaml',
    'MODULES.md',
  ],
  invariants: [
    {
      filePath: 'src/hooks/workspaceStore/useCloudSyncActions.ts',
      requiredSubstrings: [
        'export function useCloudSyncActions',
        'CLOUD_SYNC_CLIENT_PORT',
        'cloudSyncProviderLabel',
        'startCloudSyncPkceAction',
      ],
      rationale:
        'The provider label and the injectable client port are what keep the four actions testable; recreating the label inline is how OneDrive and Drive toasts drift apart.',
    },
    {
      filePath: 'src/hooks/useWorkspaceStore.ts',
      requiredSubstrings: ["from './workspaceStore/useCloudSyncActions'"],
      forbiddenSubstrings: ['const startCloudSyncPkce = useCallback('],
      rationale:
        'Re-inlining an auth control would split the settings write from the state mirror and can strand a token without an enabled provider.',
    },
    {
      filePath: 'src/hooks/__tests__/cloudSyncActions.test.ts',
      requiredSubstrings: [
        'held in memory only',
        'persists provider, client id and enabled before redirecting',
      ],
      rationale:
        'Memory-only tokens are a privacy promise, and persisting settings before redirecting is what lets the OAuth callback find its provider.',
    },
  ],
};
