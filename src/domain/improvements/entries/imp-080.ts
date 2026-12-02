/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Dev Lucide ESM Resolution, Boot Graph Decoupling & Parallel SQLite Startup Hydration.
 * PART 2 — FOR AI / DEVELOPERS: IMP-080, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 2 of the file-size handoff). The object and its
 * `prose/imp-080.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_080: ImprovementEntry = {
  id: 'IMP-080',
  title: 'Dev Lucide ESM Resolution, Boot Graph Decoupling & Parallel SQLite Startup Hydration',
  category: 'stability-pwa',
  release: 'alpha-3',
  source: 'session',
  files: [
    'vite.config.ts',
    'src/domain/models.ts',
    'src/domain/backupVault.ts',
    'src/domain/sampleData.ts',
    'src/domain/carrierGenetics.ts',
    'src/domain/calendarExport.ts',
    'src/domain/journal.ts',
    'src/domain/judgeNotebook.ts',
    'src/domain/mileageTaxLog.ts',
    'src/domain/backupStatus.ts',
    'src/domain/upgradeGate.ts',
    'src/domain/archiveInspector.ts',
    'src/features/ics-calendar/icsBuilder.ts',
    'src/storage/pwaUpdateManager.ts',
    'src/storage/capturedIdeasStore.ts',
    'src/storage/storageProtection.ts',
    'src/storage/opfsStorage.ts',
    'src/storage/webSqliteAdapter.ts',
    'src/app/pedigreeAppWiring.ts',
    'src/hooks/useWorkspaceStore.ts',
  ],
  invariants: [
    {
      filePath: 'vite.config.ts',
      requiredSubstrings: ['lucide-react.mjs'],
    },
    {
      filePath: 'src/domain/models.ts',
      requiredSubstrings: [
        'export const CURRENT_BACKUP_SCHEMA_VERSION',
        'export function isSampleTestingId',
        'export function reconcileCarrierTraitLists',
      ],
    },
    {
      filePath: 'src/storage/webSqliteAdapter.ts',
      // IMP-447 removed the boot-time sampleData import entirely: an empty workspace now boots as
      // `buildEmptyShellSnapshot()`, so the lazy-load guarantee is that the adapter no longer
      // reaches for sample data at all.
      requiredSubstrings: ['Promise.all([', 'buildEmptyShellSnapshot'],
      forbiddenSubstrings: ['buildFullPredefinedSampleSnapshot'],
    },
    {
      filePath: 'src/storage/opfsStorage.ts',
      requiredSubstrings: ["import('../domain/backupVault')"],
    },
    {
      filePath: 'src/domain/journal.ts',
      requiredSubstrings: ['@engine/codecs/textFormats'],
    },
    {
      filePath: 'src/domain/calendarExport.ts',
      requiredSubstrings: ['@engine/primitives/crypto'],
    },
  ],
};
