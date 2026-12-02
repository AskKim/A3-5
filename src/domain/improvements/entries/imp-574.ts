/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Judge's Notebook is now a composition shell over nine panels and a shared type surface, and its markup is byte-identical.
 * PART 2 — FOR AI / DEVELOPERS: IMP-574 — `JudgeNotebookScreen.tsx` (2,821 → 897 lines) split into `src/components/judge/`; see the prose entry for the state matrix and hashes.
 */
import type { ImprovementEntry } from '../types';

export const IMP_574: ImprovementEntry = {
  id: 'IMP-574',
  claimToken: '64fa2bec-0bc1-4164-aa7a-73585dd268cf',
  title: "The Judge's Notebook Is A Composition Shell",
  category: 'species-ux',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/components/JudgeNotebookScreen.tsx',
    'src/components/judge/JudgeHeader.tsx',
    'src/components/judge/JudgeShowsTab.tsx',
    'src/components/judge/JudgeContractsTab.tsx',
    'src/components/judge/JudgeExpensesTab.tsx',
    'src/components/judge/JudgeClubsTab.tsx',
    'src/components/judge/JudgeAssignmentModal.tsx',
    'src/components/judge/JudgeClubModal.tsx',
    'src/components/judge/JudgeExpenseModal.tsx',
    'src/components/judge/JudgePrintPreviews.tsx',
    'src/components/judge/judgeNotebookTypes.ts',
    'src/components/judge/judgeStatusTone.ts',
    'src/components/__tests__/judgeHeader.render.test.tsx',
    'src/components/__tests__/judgeShowsTab.render.test.tsx',
    'src/components/__tests__/judgeContractsTab.render.test.tsx',
    'src/components/__tests__/judgeExpensesTab.render.test.tsx',
    'src/components/__tests__/judgeClubsTab.render.test.tsx',
    'src/components/__tests__/judgeAssignmentModal.render.test.tsx',
    'src/components/__tests__/judgeClubModal.render.test.tsx',
    'src/components/__tests__/judgeExpenseModal.render.test.tsx',
    'src/components/__tests__/judgePrintPreviews.render.test.tsx',
    'src/components/__tests__/support/judgeFixture.tsx',
    'src/components/README.md',
    'src/domain/improvements/entries/imp-574.ts',
    'src/domain/improvements/prose/imp-574.ts',
    'src/domain/improvements/claims/IMP-574.json',
  ],
  invariants: [
    { filePath: 'src/components/judge/JudgeHeader.tsx', requiredSubstrings: ['export function JudgeHeader(', 'Judging overview metrics'] },
    { filePath: 'src/components/judge/JudgeShowsTab.tsx', requiredSubstrings: ['export function JudgeShowsTab(', 'Search shows and bids'] },
    { filePath: 'src/components/judge/JudgeContractsTab.tsx', requiredSubstrings: ['export function JudgeContractsTab(', 'Show contracts'] },
    { filePath: 'src/components/judge/JudgeExpensesTab.tsx', requiredSubstrings: ['export function JudgeExpensesTab(', 'Search judging expenses'] },
    { filePath: 'src/components/judge/JudgeClubsTab.tsx', requiredSubstrings: ['export function JudgeClubsTab(', 'Search host clubs'] },
    { filePath: 'src/components/judge/JudgeAssignmentModal.tsx', requiredSubstrings: ['export function JudgeAssignmentModal(', 'Save Assignment'] },
    { filePath: 'src/components/judge/JudgeClubModal.tsx', requiredSubstrings: ['export function JudgeClubModal(', 'Save Club Contact'] },
    { filePath: 'src/components/judge/JudgeExpenseModal.tsx', requiredSubstrings: ['export function JudgeExpenseModal(', 'Save Expense'] },
    { filePath: 'src/components/judge/JudgePrintPreviews.tsx', requiredSubstrings: ['export function JudgePrintPreviews(', 'PrintPreviewModal'] },
    { filePath: 'src/components/judge/judgeNotebookTypes.ts', requiredSubstrings: ['export type JudgeTabId'] },
    { filePath: 'src/components/judge/judgeStatusTone.ts', requiredSubstrings: ['export function getBidStatusToneClass('] },
    { filePath: 'src/components/JudgeNotebookScreen.tsx', requiredSubstrings: ["from './judge/JudgeHeader'", "from './judge/JudgePrintPreviews'"], forbiddenSubstrings: ['Judging overview metrics'] },
  ],
};
