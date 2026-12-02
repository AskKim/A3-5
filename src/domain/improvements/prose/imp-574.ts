/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-574, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_574: ImprovementProse = {
  summary:
    "`src/components/JudgeNotebookScreen.tsx` was 2,821 lines: the header, KPI strip, four section panels, three editors and two print previews all sat in one return, and roughly six hundred lines of state and handlers sat above it. Nine render regions moved verbatim into `src/components/judge/` — the header and action bar with the re-enable banner, the double-booking warning, the judging overview metrics and the section tab bar (`JudgeHeader.tsx`, 299), the shows and bid pipeline with its search, status, timeframe and year filters (`JudgeShowsTab.tsx`, 394), the contract pipeline table with its agreement preview button (`JudgeContractsTab.tsx`, 144), the expense and mileage register (`JudgeExpensesTab.tsx`, 271), the host-club contact register (`JudgeClubsTab.tsx`, 210), the show/bid editor (`JudgeAssignmentModal.tsx`, 582 — the largest, because the form itself is long), the club contact editor (`JudgeClubModal.tsx`, 217), the judging-expense editor (`JudgeExpenseModal.tsx`, 287) and both printable previews (`JudgePrintPreviews.tsx`, 63). The section union and the three form states moved to `judge/judgeNotebookTypes.ts` (69) and the bid-status tint switch to `judge/judgeStatusTone.ts` (25). Every panel is wrapped in a fragment and keeps its own `activeTab` or `open` guard, so no element is added or removed and each section still renders where it did; the screen keeps every hook, state value, submit lock and dialog ref, so defaults, thresholds, guard order, sort order, money and date formatting and copy are untouched. The screen is 897 lines. A render harness drives it through 26 states — the activation gate, the overview, four shows filters each on and off, the assignment editor new/typed/validation/edit/delete-confirm, the contracts tab and its agreement preview, the expenses tab with search and category filters, the expense editor edit/typed/new/delete-confirm, the clubs tab with its editor and delete-confirm, and the annual summary preview — and serialises `container.innerHTML` for each; a worktree pinned at `c5d6e970` and the new tree both produce 736,780 bytes with SHA-256 `f9d8c021ebd4374d13de375d1a5d21825101e77aaa27c9d3f37d524e520f5502`, byte-identical under `cmp`. The clock is frozen at 2026-12-02T09:00:00Z and `crypto.randomUUID` is seeded with a counter; nothing else is normalised. Nine new suites (31 tests) cover the nine extracted modules through the screen.",
  userIntent:
    "Let someone change one judge-notebook panel — a filter, an editor field, a print preview — without scrolling through nearly three thousand lines that mix nine regions with the state they share.",
  restorePlaybook: [
    'The panels are presentation-only: they take bindings and render them. Do not import the workspace store, a hook or `JudgeNotebookScreen` into them — the screen owns state and handlers, the panels own markup.',
    'The section guard lives inside each panel (`{activeTab === \'expenses\' && (...)}`), wrapped in a fragment, so the shell renders all panels unconditionally and the DOM stays identical. Keep the guard with the markup when moving it again.',
    '`judge/judgeNotebookTypes.ts` is types only and `judge/judgeStatusTone.ts` is a pure switch; both are shared by the panels and the shell and must stay free of runtime state.',
    'Any change to copy, filter order, money or date formatting must be made in the panel that owns it, and re-verified with the 26-state render dump before landing.',
  ]
};
