/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Judge's Notebook is a composition shell over nine panels; its markup is byte-identical.
 * PART 2 — FOR AI / DEVELOPERS: IMP-574, the `JudgeNotebookScreen` slice of the decomposition row. The module map and the proof live in `improvements/prose/imp-574.ts`.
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
    'src/components/README.md',
  ],  invariants: [
    {
      filePath: 'src/components/judge/JudgeHeader.tsx',
      requiredSubstrings: ['export function JudgeHeader(', 'Judging overview metrics'],
      forbiddenSubstrings: ["from '../JudgeNotebookScreen'"],
    },
    {
      filePath: 'src/components/judge/JudgeShowsTab.tsx',
      requiredSubstrings: ['export function JudgeShowsTab(', 'Search shows and bids'],
      forbiddenSubstrings: ["from '../JudgeNotebookScreen'"],
    },
    {
      filePath: 'src/components/judge/JudgeContractsTab.tsx',
      requiredSubstrings: ['export function JudgeContractsTab(', 'Show contracts'],
      forbiddenSubstrings: ["from '../JudgeNotebookScreen'"],
    },
    {
      filePath: 'src/components/judge/JudgeExpensesTab.tsx',
      requiredSubstrings: ['export function JudgeExpensesTab(', 'Search judging expenses'],
      forbiddenSubstrings: ["from '../JudgeNotebookScreen'"],
    },
    {
      filePath: 'src/components/judge/JudgeClubsTab.tsx',
      requiredSubstrings: ['export function JudgeClubsTab(', 'Search host clubs'],
      forbiddenSubstrings: ["from '../JudgeNotebookScreen'"],
    },
    {
      filePath: 'src/components/judge/JudgeAssignmentModal.tsx',
      requiredSubstrings: ['export function JudgeAssignmentModal(', 'Save Assignment'],
      forbiddenSubstrings: ["from '../JudgeNotebookScreen'"],
    },
    {
      filePath: 'src/components/judge/JudgeClubModal.tsx',
      requiredSubstrings: ['export function JudgeClubModal(', 'Save Club Contact'],
      forbiddenSubstrings: ["from '../JudgeNotebookScreen'"],
    },
    {
      filePath: 'src/components/judge/JudgeExpenseModal.tsx',
      requiredSubstrings: ['export function JudgeExpenseModal(', 'Save Expense'],
      forbiddenSubstrings: ["from '../JudgeNotebookScreen'"],
    },
    {
      filePath: 'src/components/judge/JudgePrintPreviews.tsx',
      requiredSubstrings: ['export function JudgePrintPreviews(', 'PrintPreviewModal'],
      forbiddenSubstrings: ["from '../JudgeNotebookScreen'"],
    },
    {
      filePath: 'src/components/judge/judgeNotebookTypes.ts',
      requiredSubstrings: ['export type JudgeTabId', 'export interface AssignmentFormState'],
    },
    {
      filePath: 'src/components/judge/judgeStatusTone.ts',
      requiredSubstrings: ['export function getBidStatusToneClass('],
    },
    {
      filePath: 'src/components/JudgeNotebookScreen.tsx',
      requiredSubstrings: ["from './judge/JudgeHeader'", "from './judge/JudgeShowsTab'"],
      forbiddenSubstrings: ['Judging overview metrics'],
    },
  ],
};
