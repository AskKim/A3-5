/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Vault State Moves to Its Own Slice.
 * PART 2 — FOR AI / DEVELOPERS: IMP-123, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 2 of the file-size handoff). The object and its
 * `prose/imp-123.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_123: ImprovementEntry = {
  id: 'IMP-123',
  title: 'Vault State Moves to Its Own Slice',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-28',
  status: 'active',
  files: [
    'src/hooks/workspaceStore/vaultSlice.tsx',
    'src/components/ImportExportHubScreen.tsx',
    'src/App.tsx',
    'src/domain/improvementRegistry.ts',
  ],
  invariants: [
    {
      filePath: 'src/hooks/workspaceStore/vaultSlice.tsx',
      requiredSubstrings: ['VaultSliceProvider', 'useVaultSlice', 'vaultBackupCount'],
      rationale:
        'The slice is the only place the vault counts are derived; losing it hands the panels back their per-render filtering.',
    },
    {
      filePath: 'src/components/ImportExportHubScreen.tsx',
      requiredSubstrings: ['useVaultSlice'],
      forbiddenSubstrings: ['onSaveManualOpfsVaultBackup?:', 'opfsVaultBackups?:'],
      rationale:
        'The hub reads vault state from the slice; reinstating optional vault props restarts prop drilling.',
    },
  ],
};
