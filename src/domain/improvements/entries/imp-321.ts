/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The idle housekeeping — the monthly vault backup and the read-back canary —
 * now lives in one small module with its own gate, instead of a 110-line effect inside the store.
 * PART 2 — FOR AI / DEVELOPERS: IMP-321. Registered through `./index.ts`; do not move it into a
 * `registry-part-0N.ts` file.
 */
import type { ImprovementEntry } from '../types';

export const IMP_321: ImprovementEntry = {
  id: 'IMP-321',
  title: 'Idle Backup and Export Canary Leave the Store',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-30',
  status: 'active',
  files: [
    'src/hooks/workspaceStore/useIdleMaintenance.ts',
    'src/hooks/__tests__/idleMaintenance.test.ts',
    'src/hooks/useWorkspaceStore.ts',
    'src/domain/improvements/registry-part-02.ts',
    'src/hooks/workspaceStore/README.md',
    'MODULES.md',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/hooks/workspaceStore/useIdleMaintenance.ts',
      requiredSubstrings: [
        'export function useIdleMaintenance',
        "assertForegroundOrPause('Monthly OPFS Backup')",
        'shouldRunIdleMaintenance',
      ],
      rationale:
        'The pause checks before the backup and before the canary are what keep this effect from writing while the app is backgrounded on a phone.',
    },
    {
      filePath: 'src/hooks/useWorkspaceStore.ts',
      requiredSubstrings: [
        'useIdleMaintenance({',
        'hasSnapshot: hasSnapshotReady',
      ],
      rationale:
        'The store owns the snapshot gate and the in-flight ref; the effect must be called with them rather than reading module state.',
    },
    {
      filePath: 'src/hooks/__tests__/idleMaintenance.test.ts',
      requiredSubstrings: ['never writes a backup while wiped storage is being recovered'],
      rationale:
        'Writing a monthly backup over a workspace that is being recovered from wiped storage is the one destructive outcome this gate exists to prevent.',
    },
  ],
};
