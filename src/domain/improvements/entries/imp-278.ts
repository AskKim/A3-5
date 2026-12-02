/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Species Backups and Migration Leave the Store Function.
 * PART 2 — FOR AI / DEVELOPERS: IMP-278, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 4 of the file-size handoff). The object and its
 * `prose/imp-278.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_278: ImprovementEntry = {
  id: 'IMP-278',
  title: 'Species Backups and Migration Leave the Store Function',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-30',
  status: 'active',
  files: [
    'src/hooks/workspaceStore/useSpeciesBackupAndMigration.ts',
    'src/hooks/useWorkspaceStore.ts',
    'src/hooks/__tests__/speciesBackupAndMigration.test.ts',
    'src/hooks/workspaceStore/README.md',
    'EXTRACTION_INVENTORY.md',
    'MODULES.md',
    'src/domain/improvements/registry-part-05.ts',
    'IMPROVEMENTS.md',
    'docs/code-spaghetti-audit.md',
  ],
  invariants: [
    {
      filePath: 'src/hooks/workspaceStore/useSpeciesBackupAndMigration.ts',
      requiredSubstrings: [
        'export async function migrateAnimalsSpeciesAction',
        'saveSafetyRollingBackup(currentSnapshot)',
        'replaceSnapshot(result.snapshot)',
      ],
      forbiddenSubstrings: ["from '../../hooks/useWorkspaceStore'"],
      rationale:
        'A whole-species rewrite must take the safety snapshot first and never import the store it was split out of.',
    },
    {
      filePath: 'src/hooks/useWorkspaceStore.ts',
      requiredSubstrings: ['useSpeciesBackupAndMigration({'],
      forbiddenSubstrings: ['const migrateAnimalsSpecies = useCallback('],
      rationale:
        'A second inline migration would skip the safety snapshot and the selection cleanup the slice owns.',
    },
  ],
};
