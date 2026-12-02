/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Judge's Notebook is now a composition shell over nine panels and a shared type surface, and its markup is byte-identical.
 * PART 2 — FOR AI / DEVELOPERS: IMP-574, the `src/components/JudgeNotebookScreen.tsx` slice of `handoff-component-decomposition`'s much-larger-than-1,000 cluster, allocated from `claims/IMP-574.json`.
 *
 * Nine render regions moved verbatim into `src/components/judge/`: the header and action bar with
 * the re-enable banner, the double-booking warning, the KPI strip and the tab bar (`JudgeHeader.tsx`),
 * the four section panels (`JudgeShowsTab.tsx`, `JudgeContractsTab.tsx`, `JudgeExpensesTab.tsx`,
 * `JudgeClubsTab.tsx`), the three editors (`JudgeAssignmentModal.tsx`, `JudgeClubModal.tsx`,
 * `JudgeExpenseModal.tsx`) and the two printable previews (`JudgePrintPreviews.tsx`). The section
 * union and the three form states moved to `judge/judgeNotebookTypes.ts`, and the bid-status tint
 * switch to `judge/judgeStatusTone.ts`. Each region keeps its own `activeTab`/`open` guard inside a
 * fragment, so the element tree is unchanged; the screen keeps every hook, state value, lock and
 * dialog ref and passes them down as bindings. 2,821 → 897 lines.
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
    {
      filePath: 'src/components/judge/JudgeHeader.tsx',
      requiredSubstrings: ['export function JudgeHeader(', 'Judging overview metrics', "aria-label=\"Judge's Notebook sections\""],
      forbiddenSubstrings: ["from '../JudgeNotebookScreen'"],
    },
    {
      filePath: 'src/components/judge/JudgeShowsTab.tsx',
      requiredSubstrings: ['export function JudgeShowsTab(', 'Search shows and bids', 'Mark Bid Accepted'],
      forbiddenSubstrings: ["from '../JudgeNotebookScreen'"],
    },
    {
      filePath: 'src/components/judge/JudgeContractsTab.tsx',
      requiredSubstrings: ['export function JudgeContractsTab(', 'Show contracts', 'View Agreement'],
      forbiddenSubstrings: ["from '../JudgeNotebookScreen'"],
    },
    {
      filePath: 'src/components/judge/JudgeExpensesTab.tsx',
      requiredSubstrings: ['export function JudgeExpensesTab(', 'Search judging expenses', 'Log Judging Expense'],
      forbiddenSubstrings: ["from '../JudgeNotebookScreen'"],
    },
    {
      filePath: 'src/components/judge/JudgeClubsTab.tsx',
      requiredSubstrings: ['export function JudgeClubsTab(', 'Search host clubs', 'Add Club Contact'],
      forbiddenSubstrings: ["from '../JudgeNotebookScreen'"],
    },
    {
      filePath: 'src/components/judge/JudgeAssignmentModal.tsx',
      requiredSubstrings: ['export function JudgeAssignmentModal(', 'Save Assignment', 'useAccessibleDialog'],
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
      requiredSubstrings: ['export type JudgeTabId', 'export interface AssignmentFormState', 'export interface ClubFormState', 'export interface ExpenseFormState'],
    },
    {
      filePath: 'src/components/judge/judgeStatusTone.ts',
      requiredSubstrings: ['export function getBidStatusToneClass('],
    },
    {
      filePath: 'src/components/JudgeNotebookScreen.tsx',
      requiredSubstrings: [
        "from './judge/JudgeHeader'",
        "from './judge/JudgeShowsTab'",
        "from './judge/JudgeContractsTab'",
        "from './judge/JudgeExpensesTab'",
        "from './judge/JudgeClubsTab'",
        "from './judge/JudgeAssignmentModal'",
        "from './judge/JudgeClubModal'",
        "from './judge/JudgeExpenseModal'",
        "from './judge/JudgePrintPreviews'",
      ],
      forbiddenSubstrings: ['Judging overview metrics'],
    },
  ],
};
