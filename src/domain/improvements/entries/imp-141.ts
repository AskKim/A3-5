/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Barn Store Cascade Controllers and One Shared Slice-Port Bundle.
 * PART 2 — FOR AI / DEVELOPERS: IMP-141, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 2 of the file-size handoff). The object and its
 * `prose/imp-141.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_141: ImprovementEntry = {
  id: 'IMP-141',
  title: 'Barn Store Cascade Controllers and One Shared Slice-Port Bundle',
  category: 'stability-pwa',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-28',
  status: 'active',
  files: [
    'src/hooks/workspaceStore/entityCrudController.ts',
    'src/hooks/workspaceStore/slicePorts.ts',
    'src/hooks/__tests__/slicePorts.test.ts',
    'src/hooks/__tests__/entityCrudController.test.ts',
    'src/hooks/useWorkspaceStore.ts',
    'IMPROVEMENTS.md',
    'MODULES.md',
    'docs/plans/handoff-modularity-reusability.yaml',
    'src/domain/improvements/registry-part-05.ts',
  ],
  invariants: [
    {
      filePath: 'src/hooks/workspaceStore/slicePorts.ts',
      requiredSubstrings: ['SliceCorePorts', 'SLICE_CORE_PORT_KEYS', 'createSliceCorePorts'],
      rationale:
        'The shared bundle and its key list are the wiring contract; a slice that needs a new shared capability must take it from here, not from the store.',
    },
    {
      filePath: 'src/hooks/workspaceStore/entityCrudController.ts',
      requiredSubstrings: ['EntitySaveCascadeContext', 'EntityDeleteCascadeContext', 'afterSave'],
      rationale:
        'Cascades must run inside the same queue slot and operations batch as the row that caused them, or a crash between the two writes leaves related rows permanently out of step.',
    },
    {
      filePath: 'src/hooks/useWorkspaceStore.ts',
      requiredSubstrings: ['sliceCorePorts'],
      rationale:
        'The store must keep spreading the shared bundle into every slice instead of wiring one by hand.',
    },
    {
      filePath: 'src/hooks/workspaceStore/useShowAndFeedActions.ts',
      requiredSubstrings: ['applyShowLegDeltasAction'],
      rationale:
        'Show leg maths stays one helper used by both save and delete (IMP-282).',
    },
  ],
};
