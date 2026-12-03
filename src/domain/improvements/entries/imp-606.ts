/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The feed inventory and lot ledger screen is a composition shell. Its header and
 * KPI strip, its three tabs and its two dialogs now live in `src/components/feed-ledger/`, its state,
 * probes, locks and handlers live in one bindings hook, and the 2,558-line screen is 175 lines.
 * PART 2 — FOR AI / DEVELOPERS: IMP-606, the `FeedLedgerScreen` slice of
 * `handoff-component-decomposition`. Every moved block is byte-verbatim; the equivalence harness dumps
 * 12 states from a worktree pinned at the pre-split tip da803519 and from the landed tree and compares them.
 * Allocated from `claims/IMP-606.json` (claimToken below). Registered through the generated
 * `./index.ts`; do not move this entry into a `registry-0N.ts` part file.
 */

import type { ImprovementEntry } from '../types';

export const IMP_606: ImprovementEntry = {
  id: 'IMP-606',
  claimToken: 'fc2270cf-3e98-4e17-ad35-aada74854e6f',
  title: 'The Feed Ledger Screen Is A Composition Shell Over Named Panels',
  category: 'ci-tooling',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-03',
  status: 'active',
  files: [
    'src/components/FeedLedgerScreen.tsx',
    'src/components/feed-ledger/FeedLedgerHeader.tsx',
    'src/components/feed-ledger/FeedLedgerInventoryTab.tsx',
    'src/components/feed-ledger/FeedLedgerAllocationsTab.tsx',
    'src/components/feed-ledger/FeedLedgerBiosecurityTab.tsx',
    'src/components/feed-ledger/FeedLedgerBatchModal.tsx',
    'src/components/feed-ledger/FeedLedgerTagPhotoLightbox.tsx',
    'src/components/feed-ledger/feedLedgerTypes.ts',
    'src/components/feed-ledger/useFeedLedgerBindings.tsx',
    'docs/plans/handoff-component-decomposition.yaml',
    'src/domain/improvements/claims/IMP-606.json',
    'src/domain/improvements/entries/imp-602.ts',
    'src/domain/improvements/prose/imp-602.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/components/feed-ledger/FeedLedgerHeader.tsx',
      requiredSubstrings: [
        'export function FeedLedgerHeader',
        'Back to {speciesProfile.name} Hub',
        'Flagged Feed Lot',
      ],
    },
    {
      filePath: 'src/components/feed-ledger/FeedLedgerInventoryTab.tsx',
      requiredSubstrings: [
        'export function FeedLedgerInventoryTab',
        'Search feed batches by brand, product, lot number, or supplier',
        'Tag photo biosecurity-purged on',
      ],
    },
    {
      filePath: 'src/components/feed-ledger/FeedLedgerAllocationsTab.tsx',
      requiredSubstrings: ['export function FeedLedgerAllocationsTab', 'syncLinkedCageFeed'],
    },
    {
      filePath: 'src/components/feed-ledger/FeedLedgerBiosecurityTab.tsx',
      requiredSubstrings: [
        'export function FeedLedgerBiosecurityTab',
        'Lot Traceability &amp; Recall Exposure Lookup',
        'purgeWindowDays',
      ],
    },
    {
      filePath: 'src/components/feed-ledger/FeedLedgerBatchModal.tsx',
      requiredSubstrings: [
        'export function FeedLedgerBatchModal',
        'captureFeedTagWithPreCompressionOcr',
        'batchBrandInputRef',
      ],
    },
    {
      filePath: 'src/components/feed-ledger/FeedLedgerTagPhotoLightbox.tsx',
      requiredSubstrings: ['export function FeedLedgerTagPhotoLightbox', 'lightboxDialogRef'],
    },
    {
      filePath: 'src/components/feed-ledger/feedLedgerTypes.ts',
      requiredSubstrings: [
        'export interface FeedLedgerScreenProps',
        'export type FeedLedgerTab',
        'export function makeEmptyBatchDraft',
      ],
    },
    {
      filePath: 'src/components/feed-ledger/useFeedLedgerBindings.tsx',
      requiredSubstrings: [
        'export function useFeedLedgerBindings',
        'export type FeedLedgerBindings = ReturnType<typeof useFeedLedgerBindings>',
        'copiedPhoneTimerRef',
      ],
    },
    {
      filePath: 'src/components/FeedLedgerScreen.tsx',
      requiredSubstrings: [
        "from './feed-ledger/FeedLedgerHeader'",
        'useFeedLedgerBindings(props)',
      ],
    },
  ],
};
