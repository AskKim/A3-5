/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The breeder CRM, the animal photo gallery, the sync-outbox merge, the feed
 * ledger, the suggestions backlog, the mileage panel, the service worker and the two residue files
 * now have tests over the paths they were missing — the largest dark surfaces left after IMP-582.
 * PART 2 — FOR AI / DEVELOPERS: IMP-592, the execution of `handoff-coverage-gaps-6` from the measured
 * 2026-12-03 report on 114da462 (ClientCrmScreen 72.38 %, AnimalPhotoGallery 56.68 %, syncOutbox
 * merge 57.33 %, FeedLedgerScreen 74.86 %, SuggestionsBacklogScreen 46.74 %, MileageTaxPanel 38.29 %,
 * `sw.ts` 0 %, webSqliteAdapter 91.04 %, HerdScreen 93.23 % lines).
 * Allocated from `claims/IMP-592.json` (claimToken below). Registered through the generated
 * `./index.ts`; do not move this entry into a `registry-0N.ts` part file.
 */

import type { ImprovementEntry } from '../types';

export const IMP_592: ImprovementEntry = {
  id: 'IMP-592',
  claimToken: '7d0b3f5f-e7b7-4d8d-b047-1c242964487c',
  title: 'The CRM, Photo Gallery, Outbox Merge, Feed Ledger, Backlog, Mileage Panel And Service Worker Are Tested',
  category: 'ci-tooling',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-03',
  status: 'active',
  files: [
    'src/components/__tests__/clientCrmWorkflows.render.test.tsx',
    'src/components/__tests__/animalPhotoGalleryEdges.render.test.tsx',
    'src/components/__tests__/herdScreenResiduals.render.test.tsx',
    'src/domain/__tests__/syncOutboxMergeResolution.test.ts',
    'src/components/__tests__/feedLedgerWorkflows.render.test.tsx',
    'src/components/__tests__/suggestionsBacklogWorkflows.render.test.tsx',
    'src/components/__tests__/mileageTaxPanelWorkflows.render.test.tsx',
    'src/__tests__/serviceWorker.test.ts',
    'src/storage/__tests__/webSqliteAdapterResiduals.test.ts',
    'docs/plans/handoff-coverage-gaps-6.yaml',
    'src/domain/improvements/claims/IMP-592.json',
    'src/domain/improvements/entries/imp-592.ts',
    'src/domain/improvements/prose/imp-592.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/components/__tests__/clientCrmWorkflows.render.test.tsx',
      requiredSubstrings: ['Ada Lovelace', 'No reservations match the current filter.'],
    },
    {
      filePath: 'src/components/__tests__/animalPhotoGalleryEdges.render.test.tsx',
      requiredSubstrings: ['Could not decode 1 file(s)', 'Close photo viewer'],
    },
    {
      filePath: 'src/components/__tests__/herdScreenResiduals.render.test.tsx',
      requiredSubstrings: ['Willow — Spring Classic', 'withdrawalClearDateIso'],
    },
    {
      filePath: 'src/domain/__tests__/syncOutboxMergeResolution.test.ts',
      requiredSubstrings: ['newConflicts', 'conflict_id'],
    },
    {
      filePath: 'src/components/__tests__/feedLedgerWorkflows.render.test.tsx',
      requiredSubstrings: ['rabbit-feed-ledger-', 'Purging...'],
    },
    {
      filePath: 'src/components/__tests__/suggestionsBacklogWorkflows.render.test.tsx',
      requiredSubstrings: ['Copied 1 pending idea(s)', '### Critical Queue'],
    },
    {
      filePath: 'src/components/__tests__/mileageTaxPanelWorkflows.render.test.tsx',
      requiredSubstrings: ['$82.50', 'rabbit-mileage-tax-2026.csv'],
    },
    {
      filePath: 'src/__tests__/serviceWorker.test.ts',
      requiredSubstrings: ['shared=1', 'Page not found'],
    },
    {
      filePath: 'src/storage/__tests__/webSqliteAdapterResiduals.test.ts',
      requiredSubstrings: ['Local SQLite (WASM + Test Vault)', 'SQLit'],
    },
  ],
};
