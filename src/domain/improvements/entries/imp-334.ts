/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The workspace-store split is closed: state, ports, wiring and the 200-key
 * return stay, and a test stops any hook body from growing past 80 lines again. The 2026-12-01
 * sync-outbox slice moved the max-rev index, its hydration and the retention bound into
 * `useSyncOutbox.ts`, taking the store from 1,790 to 1,710 lines with the hook order unchanged; the
 * species-profile slice now takes the shared `sliceCorePorts` bundle instead of re-listing its ten
 * capabilities, and `slicePorts.test.ts` proves that wiring at compile time. The rolling and OPFS
 * restore paths take one memoized restore bundle, so neither can skip the photo-cache clear. The
 * OAuth-callback effect moved to `useCloudOAuthCallbackEffect.ts`, so its unmount cleanup travels
 * with it and the connected-folder label is the toast helper `useCloudSyncActions` already exports
 * instead of a second copy of the provider ternary.
 * PART 2 — FOR AI / DEVELOPERS: IMP-334, allocated from `claims/IMP-334.json` (claimToken below).
 * Registered through the generated `./index.ts`; do not move it into a `registry-part-0N.ts` file.
 */
import type { ImprovementEntry } from '../types';

export const IMP_334: ImprovementEntry = {
  id: 'IMP-334',
  claimToken: '712a5637-8bcb-4d65-9400-562fb0ce7c4c',
  title: 'Close the Workspace Store Split at the Wiring Boundary',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-30',
  status: 'active',
  files: [
    'src/hooks/workspaceStore/README.md',
    'src/hooks/__tests__/storeSliceBoundary.test.ts',
    'src/hooks/useWorkspaceStore.ts',
    'src/hooks/workspaceStore/useSyncOutbox.ts',
    'src/hooks/workspaceStore/useCloudOAuthCallbackEffect.ts',
    'src/hooks/__tests__/cloudOAuthCallbackEffect.test.tsx',
    'docs/plans/handoff-workspace-store-slices.yaml',
    'src/domain/improvements/claims/IMP-334.json',
    'src/domain/improvements/entries/imp-334.ts',
    'scripts/chunk-budget.json',
    'MODULES.md',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/hooks/__tests__/storeSliceBoundary.test.ts',
      requiredSubstrings: [
        'const MAX_INLINE_LINES = 80;',
        "const BOUNDARY_BLOCKS = new Set(['sliceCorePorts']);",
        'REQUIRED_INLINE_BLOCKS',
      ],
      rationale:
        'A ceiling with no named exception would force the port bundle out of the store, and a scan with no floor could pass by measuring nothing.',
    },
    {
      filePath: 'src/hooks/workspaceStore/README.md',
      requiredSubstrings: ['The boundary (the split is closed)', 'No new body in the store.'],
      rationale:
        'The next author reads the map before adding a slice; the closure and the rule have to be on that page, not only in a test failure message.',
    },
  ],
};
