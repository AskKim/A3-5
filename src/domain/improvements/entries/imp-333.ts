/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The store split is finished on purpose, not abandoned. What is left in the
 * giant hook is the part that cannot move without moving the contract: state, the persistence
 * primitives, the port bundle, the wiring calls and the 200-key return.
 * PART 2 — FOR AI / DEVELOPERS: IMP-333, allocated from `claims/IMP-333.json` (claimToken below).
 * Registered through `./index.ts`; do not move it into a `registry-part-0N.ts` file.
 */
import type { ImprovementEntry } from '../types';

export const IMP_333: ImprovementEntry = {
  id: 'IMP-333',
  claimToken: '7f137ba7-c8fd-4d48-92c9-19c283847048',
  title: 'The Store Split Ends Where the Contract Begins',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-30',
  status: 'active',
  files: [
    'src/hooks/useWorkspaceStore.ts',
    'src/hooks/workspaceStore/README.md',
    'EXTRACTION_INVENTORY.md',
    'src/domain/improvements/claims/IMP-333.json',
    'MODULES.md',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/hooks/workspaceStore/README.md',
      requiredSubstrings: [
        'What stays in the store',
        'Slicing stops at the contract',
      ],
      rationale:
        'The boundary is the only thing that keeps this from being sliced again in six months: state, the port bundle, the wiring calls and the return literal stay, because moving any of them moves the 200-key contract rather than behaviour.',
    },
    {
      filePath: 'src/hooks/useWorkspaceStore.ts',
      requiredSubstrings: [
        'Public surface: the 200-key contract consumed through the store context',
        'const sliceCorePorts = useMemo<SliceCorePorts>(',
      ],
      rationale:
        'These two markers are the bottom of the store: the port bundle every slice is wired with and the return literal the contract freezes. A slice that reaches past them is a slice that owns state.',
    },
  ],
};
