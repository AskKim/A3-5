/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-197, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_197: ImprovementProse = {
  summary: 'Adds judgeNotebook.render.test.tsx against three shows, two expenses and one host club. The activation gate is exercised in both directions: without enableJudgeNotebook and without records the notebook offers Enable The Judge\'s Notebook and calls onUpdateSettings, and with the flag on the KPI strip, tab counts, card badges and fee line render. The shows tab covers search plus bid, contract and timeframe filters, the Mark Bid Accepted quick patch through onSaveJudgeAssignment, the assignment editor (blank-name error, end-date-before-start error, trimmed save with fee, per diem, miles and default sanctioning body, then an edit that keeps the id), and a cancelled-then-confirmed delete. The expenses tab covers search and category filters, the pending-reimbursement label, the reimbursement toggle, an edit that keeps the id, a confirmed delete, and a new expense that maps dollars to cents and carries the reimbursable and tax flags. The clubs tab covers search into the empty state, creation with a blank-name error and trimmed fields, editing the role title, and a confirmed delete. JudgeNotebookScreen goes 24.7% to 72.6% statements (lines 79.0%, branches 67.8%); components rise to 46.8/40.0/35.5/48.1, so component floors move to 45/38/34/47. Totals 66.46/56.62/54.46/68.06 stay inside the global floors.',
  userIntent: 'A judge reads this screen to know which bids are still open, which contracts are unsigned, what the weekend actually paid, and who the host club secretary is. None of those tables, filters or two-step deletes had been executed, so a filter that hid an unsigned contract or a delete that fired without confirmation could not have been caught.',
  restorePlaybook: [
    'The notebook only renders its workspace when settings.enableJudgeNotebook is true; the gate test passes the flag off with no records to see the activation card instead.',
    'The shared submit lock keeps an editor button reading Saving... during its post-settle cooldown, so the second editor in a test waits for the real button name before clicking it.',
    'Club cards render their assignment count inside the sanctioning-body line, so the count is matched as a substring rather than an exact string.',
    'The fixture keeps two shows on the same dates, but the date-conflict banner needs a pair the detector recognises; the suite does not assert that banner.',
  ],
};
