/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-568, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_568: ImprovementProse = {
  summary:
    '`src/components/EconomicsLedgerScreen.tsx` was 2,845 lines, and almost all of it was markup for four sections and five modals. Five regions moved verbatim into `src/components/economics/`: the header bar and section tabs (`EconomicsHeaderBar.tsx`, 340), the expenses/receipts/P&L tab (`LedgerTab.tsx`, 677) with its KPI cards, category breakdown, filter bar, ledger table and per-animal/litter margins, the meat-and-pelt tab (`ProcessingTab.tsx`, 441), the 4-H/FFA project tab (`ProjectsTab.tsx`, 473) with its inline feed-log drawer, and the overlay stack (`EconomicsModals.tsx`, 1,148) holding the ledger editor, receipt lightbox, harvest editor, project editor and the completion report preview. Each region is wrapped in a fragment and keeps its own conditional, so no element is added or removed and every tab and modal still renders in the same place; the screen keeps every hook, handler, submit lock, dialog ref and piece of state and hands them down as bindings, so defaults, thresholds, money and date formatting, validation order and copy are untouched. The screen is 784 lines. A render harness drives the screen through 18 states — the ledger tab, a search, type/category/date filters, the row delete confirm, the entry editor open and typed, the processing tab and its status filter, the harvest editor open and closed, the project tab with its feed drawer and unit select, the project editor open and closed, the mileage tab and the return to the ledger — and serialises `container.innerHTML` for each; a worktree pinned at `453baacc` and the new tree both produce 294,333 bytes of markup with SHA-256 `8c3a49bb…` and a 306,439-byte JSON dump with SHA-256 `661c6659…`, byte-identical under `cmp`. `crypto.randomUUID` is seeded with a counter and both runs ran on the same UTC day, so no path, timestamp or id was normalised. Five new suites (20 tests) cover the header bar, the ledger tab, the processing tab, the projects tab and the overlay stack through the screen.',
  userIntent:
    'Let someone change one economics section — its KPIs, its filter bar, or a modal field — without scrolling through three thousand lines of markup, and let each section be tested on its own.',
  restorePlaybook: [
    'The five modules are presentation-only: they take bindings and render them. Do not import React state, the workspace store or `EconomicsLedgerScreen` into them — the screen owns behaviour, the modules own markup.',
    'The screen keeps one `{...{ … }}` spread per module and the spread is generated from the module interface. When a prop is added, add the matching local in the screen; a silent rename shows up as a type error at the call site.',
    'The conditionals moved with their markup: each tab still renders `{activeTab === … && (…)}` and each modal still renders its own `{open && (…)}`, so the screen’s return is a flat list in the original order. Moving a conditional back to the screen would change the fragment nesting.',
    'The modules re-declare the screen’s small local unions (`EconomicsTab`, `LedgerTypeFilter`) and derive the domain row types with `ReturnType<…>` because `economicsLedger.ts` keeps them unexported. Do not export them from the screen: that would create a module→screen import.',
    'Re-run the 18-state harness before touching these modules: it compares full `innerHTML`, so any reordering, added wrapper or changed formatting fails loudly. Update the pinned tip in the prose only with a fresh byte count and hash.',
  ],
};
