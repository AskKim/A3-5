/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Storage Housekeeping Is Its Own Store Slice.
 * PART 2 — FOR AI / DEVELOPERS: IMP-285, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 4 of the file-size handoff). The object and its
 * `prose/imp-285.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_285: ImprovementEntry = {
  id: 'IMP-285',
  title: 'Storage Housekeeping Is Its Own Store Slice',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-30',
  status: 'active',
  files: [
    'src/hooks/useWorkspaceStore.ts',
    'src/hooks/workspaceStore/useDiagnosticsMaintenance.ts',
    'src/hooks/__tests__/diagnosticsMaintenance.test.ts',
    'src/domain/improvements/registry-part-05.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/hooks/useWorkspaceStore.ts',
      requiredSubstrings: ['useDiagnosticsMaintenance({', 'resetSelections: () => {'],
      forbiddenSubstrings: ['const analyzePhotoStorageFootprint = useCallback('],
    },
    {
      filePath: 'src/hooks/workspaceStore/useDiagnosticsMaintenance.ts',
      requiredSubstrings: [
        'export interface DiagnosticsMaintenanceStoragePort',
        'purgeCorruptedCachesAndRecoverAction',
        'rebuildCleanDatabase',
        'saveSafetyRollingBackup',
      ],
    },
    {
      filePath: 'src/hooks/__tests__/diagnosticsMaintenance.test.ts',
      requiredSubstrings: ['pruneOrphanAnimalPhotosAction', 'purgeCorruptedCachesAndRecoverAction'],
    },
    {
      filePath: 'scripts/chunk-budget.json',
      requiredSubstrings: [
        '"chunkCount"',
        '"staticEdges"',
        '"largestChunkKiB"',
        '"precacheKiB"',
        '"maxKiB"',
        '"dataChunkKiB"',
      ],
    },
  ],
};
