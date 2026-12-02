/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Give useBarnStore Section Banners and Move the Inline Return Closures Out.
 * PART 2 — FOR AI / DEVELOPERS: IMP-150, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 2 of the file-size handoff). The object and its
 * `prose/imp-150.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_150: ImprovementEntry = {
  id: 'IMP-150',
  title: 'Give useBarnStore Section Banners and Move the Inline Return Closures Out',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-28',
  status: 'active',
  files: [
    'src/hooks/useWorkspaceStore.ts',
    'src/hooks/workspaceStore/storeNoticeActions.ts',
    'src/hooks/workspaceStore/useReservationSale.ts',
    'src/hooks/__tests__/storeNoticeActions.test.ts',
    'src/hooks/__tests__/reservationSale.test.ts',
    'src/hooks/workspaceStore/README.md',
    'src/domain/improvements/registry-part-05.ts',
    'IMPROVEMENTS.md',
    'MODULES.md',
    'EXTRACTION_INVENTORY.md',
  ],
  invariants: [
    {
      filePath: 'src/hooks/useWorkspaceStore.ts',
      requiredSubstrings: ['createStoreNoticeActions', 'completeReservationSale'],
      rationale:
        'The notice closures and the sale workflow must stay in their slices; recreating them inline would put the `return {` literal back in the business of building behaviour.',
    },
    {
      filePath: 'src/hooks/__tests__/storeContract.keys.json',
      requiredSubstrings: ['clearStatusMessage', 'locateConflictsInHerd', 'completeReservationSale'],
      rationale:
        'These keys survived a move of their implementation, which is exactly what the frozen snapshot is there to prove.',
    },
  ],
};
