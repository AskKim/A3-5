/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: One file now owns keeping the open barn in step with the database — the full
 * reload, the quiet reload when another tab saves, and the photo/ancestor trim when the tab is hidden.
 * PART 2 — FOR AI / DEVELOPERS: IMP-320. Registered through `./index.ts`; do not move it into a
 * `registry-part-0N.ts` file.
 */
import type { ImprovementEntry } from '../types';

export const IMP_320: ImprovementEntry = {
  id: 'IMP-320',
  title: 'Snapshot Reload Earns Its Own Slice',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-30',
  status: 'active',
  files: [
    'src/hooks/workspaceStore/useSnapshotReload.ts',
    'src/hooks/__tests__/snapshotReload.test.ts',
    'src/hooks/useWorkspaceStore.ts',
    'src/domain/improvements/registry-part-02.ts',
    'src/hooks/workspaceStore/README.md',
    'MODULES.md',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/hooks/workspaceStore/useSnapshotReload.ts',
      requiredSubstrings: [
        'export function useSnapshotReload',
        'reloadFromAdapterSilently',
        'reconcileReloadSelections',
      ],
      rationale:
        'Both reload paths must stay in this module: the cross-tab and freeze-resume effects call the silent one, and the slice-core port is the full one.',
    },
    {
      filePath: 'src/hooks/useWorkspaceStore.ts',
      requiredSubstrings: [
        'const { reloadFromAdapter, reloadFromAdapterSilently } = useSnapshotReload({',
        'reloadFromAdapter,',
      ],
      rationale:
        'The hook must be built before `sliceCorePorts`; a later call would hand the slices a stale reload and the memo would capture an undefined port.',
    },
    {
      filePath: 'src/hooks/__tests__/snapshotReload.test.ts',
      requiredSubstrings: ['drops every selection whose record vanished in the reload'],
      rationale:
        'The reload is the only place a deleted record can empty the user selection; losing this case lets a deleted animal stay open on another device.',
    },
  ],
};
