/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The economics screen is now a composition shell over four section panels and one overlay stack, and its markup is byte-identical.
 * PART 2 — FOR AI / DEVELOPERS: IMP-568, the `src/components/EconomicsLedgerScreen.tsx` slice of `handoff-component-decomposition`'s much-larger-than-1,000 cluster, allocated from `claims/IMP-568.json`.
 *
 * Five regions moved verbatim into `src/components/economics/`: the header bar and section tabs
 * (`EconomicsHeaderBar.tsx`), the expenses/receipts/P&L tab (`LedgerTab.tsx`), the meat-and-pelt tab
 * (`ProcessingTab.tsx`), the 4-H/FFA project tab (`ProjectsTab.tsx`) and the overlay stack
 * (`EconomicsModals.tsx`: ledger editor, receipt lightbox, harvest editor, project editor, completion
 * report preview). Each region is wrapped in a fragment, so the element tree is unchanged; the
 * screen keeps every hook, handler, lock and piece of state and passes them down as bindings.
 * 2,845 → 784 lines.
 */
import type { ImprovementEntry } from '../types';

export const IMP_568: ImprovementEntry = {
  id: 'IMP-568',
  claimToken: '1e689baa-c3aa-422d-bc62-af06ed119ec5',
  title: 'The Economics Screen Is A Composition Shell',
  category: 'species-ux',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/components/EconomicsLedgerScreen.tsx',
    'src/components/economics/EconomicsHeaderBar.tsx',
    'src/components/economics/LedgerTab.tsx',
    'src/components/economics/ProcessingTab.tsx',
    'src/components/economics/ProjectsTab.tsx',
    'src/components/economics/EconomicsModals.tsx',
    'src/components/__tests__/economicsHeaderBar.render.test.tsx',
    'src/components/__tests__/ledgerTab.render.test.tsx',
    'src/components/__tests__/processingTab.render.test.tsx',
    'src/components/__tests__/projectsTab.render.test.tsx',
    'src/components/__tests__/economicsModals.render.test.tsx',
    'src/components/__tests__/support/economicsFixture.tsx',
    'src/domain/improvements/entries/imp-568.ts',
    'src/domain/improvements/prose/imp-568.ts',
    'src/domain/improvements/claims/IMP-568.json',
  ],
  invariants: [
    {
      filePath: 'src/components/economics/EconomicsHeaderBar.tsx',
      requiredSubstrings: ['export function EconomicsHeaderBar(', 'aria-selected={activeTab ==='],
      forbiddenSubstrings: ["from '../EconomicsLedgerScreen'"],
    },
    {
      filePath: 'src/components/economics/LedgerTab.tsx',
      requiredSubstrings: ['export function LedgerTab(', 'Gross Revenue'],
      forbiddenSubstrings: ["from '../EconomicsLedgerScreen'"],
    },
    {
      filePath: 'src/components/economics/ProcessingTab.tsx',
      requiredSubstrings: ['export function ProcessingTab(', 'Scheduled butcher dates'],
      forbiddenSubstrings: ["from '../EconomicsLedgerScreen'"],
    },
    {
      filePath: 'src/components/economics/ProjectsTab.tsx',
      requiredSubstrings: ['export function ProjectsTab(', 'Feed unit'],
      forbiddenSubstrings: ["from '../EconomicsLedgerScreen'"],
    },
    {
      filePath: 'src/components/economics/EconomicsModals.tsx',
      requiredSubstrings: ['export function EconomicsModals(', 'Close ledger modal'],
      forbiddenSubstrings: ["from '../EconomicsLedgerScreen'"],
    },
    {
      filePath: 'src/components/EconomicsLedgerScreen.tsx',
      requiredSubstrings: [
        "from './economics/EconomicsHeaderBar'",
        "from './economics/LedgerTab'",
        "from './economics/ProcessingTab'",
        "from './economics/ProjectsTab'",
        "from './economics/EconomicsModals'",
      ],
      forbiddenSubstrings: ['aria-selected={activeTab ==='],
    },
  ],
};
