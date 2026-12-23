SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Keeper walk, 2026-12-15: Reports and Economics

**Last-Edited Timestamp:** 2026-12-15

## PART 1 — FOR HUMANS

I walked Reports and then Economics as a keeper at phone width (390 × 844) and desktop width
(1280 × 900), on a local production build with the hidden-audit routes shipped. The workspace
was a fresh Rabbit workspace, `Reports Walk Rabbitry`. I turned Reports on through
Settings → Admin → Hide Module Helper (`Test Show reports`), filled the workspace, then turned
Economics on the same way (`Test Show economics`). Both stayed on through the browser-local
module override for the rest of the walk.

The workspace held three rabbits (`Atlas A101`, male, 9.5 lb; `Ruby R202`, doe, 8.75 lb; and
their kit `Pebble P303`, 2.25 lb), one breeding (Atlas × Ruby, bred Oct 20 2026, kindled Nov 20
with 5 live, 1 stillborn and 4 weaned), three care logs (Atlas weight check Dec 1 at 9.75 lb;
Atlas health/vet Nov 28, Ivermectin 0.2 mL Oral, 14 days; Ruby journal note Dec 10), four ledger
entries (Pellets 50 lb, $45.50 Feed, Dec 1, Tractor Supply; Vet wellness visit, $80 Vet, Nov 28,
Valley Vet linked to Atlas; Rabbit sale deposit, $120 income Animal Sale, Dec 5, Jane Buyer
linked to Pebble; Pine shavings, $18.25 Bedding, Dec 10, Farm Store, with a receipt photo), one
processed harvest (Holiday fryer batch, Dec 12, live 9.75 lb, dressed 5.85 lb, 60% dress-out,
Prime pelt 1, $12 cost, $45 meat, $15 pelt), and one mileage run (Dec 5 Feed & Supply Run, Home
Facility → Tractor Supply, round trip, 24.6 mi × $0.70 + $4.50 tolls = $21.72, Farm Truck).

Six small defects are fixed in `1b1aa2da0`; everything else below is left for Kim. Each fixed
item was written red-first and checked in the browser at both widths.

### Findings, most important first

1. **Fixed `1b1aa2da0` — a failed Reports CSV download failed silently.** Screen: Reports →
   any report → `Download CSV`, at 390 and 1280. When the browser refused the download
   (`URL.createObjectURL` threw), nothing appeared on screen: no alert, no status, no unhandled
   rejection. The old handler caught every error and discarded it
   (`src/components/ReportsScreen.tsx` `handleDownloadCsv`). Now the screen shows a dismissible
   alert with the reason: `Could not download CSV: Browser blocked the download` (`71` at 390,
   `73` at 1280); pressing `Dismiss` clears it. Red-first test in
   `src/components/__tests__/reportsJournalBench.render.test.tsx` failed before (no `alert` was
   found) and passed after; the red run was 4 files with 6 failed / 29 passed, and the fixed
   focused run was 8 files / 65 passed.

2. **Fixed `1b1aa2da0` — Economics `RECEIPT PHOTOS` counted receipts outside the date filter.**
   Screen: Economics → Expenses, Receipts & P&L, at 390 and 1280. With From and To both set to
   Dec 5 2026, the ledger correctly showed only the `Rabbit sale deposit` ($120, no receipt), but
   the KPI still read `RECEIPT PHOTOS 1` (`43` at 390, `44` at 1280). The old loop in
   `evaluateSpeciesEconomicsSummary` counted every receipt before checking
   `inRange(entry.dateIso)` (`src/domain/economicsLedger.ts`). The count now sits after the range
   check: the same Dec 5 filter shows `RECEIPT PHOTOS 0` (`75` at 390, `77` at 1280), and clearing
   the dates restores `1`. Red-first test in `src/domain/__tests__/economicsLedger.test.ts` failed
   before with `expected 1 to be +0` and passed after.

3. **Fixed `1b1aa2da0` — Reports promised CSV and Print included all rows while a row search was
   active.** Screen: Reports → Roster → search `Pebble` (or `Atlas`), at 390 and 1280. The footer
   read `(CSV & Print include all rows)` while the table and both exports were narrowed by the
   row search; the print preview held only the matching row, and the captured CSV held only that
   row (`30`, `31`). The footer now says `(CSV & Print match this search)` when
   `tableSearch` narrows `displayedRows`; with no narrowing it still says `(CSV & Print include
   all rows)`. After fix: `Viewing 1–1 of 1 rows (CSV & Print match this search)` at 390 (`78`)
   and 1280 (`72`). Red-first test in `reportsJournalBench.render.test.tsx` failed before and
   passed after.

4. **Fixed `1b1aa2da0` — My Owned Stock counted shows while the Shows module was hidden.** Screen:
   report generation for `my-owned-stock-report` with `showsModuleVisible: false`. The report
   still added a `Shows Recorded` metric from `ctx.snapshot.shows` even though every show column
   and metric is supposed to leave when `shows` is hidden. `buildReportBody` in
   `src/domain/reportGenerators.ts` now uses `ctx.speciesShows`, which is already gated on the
   shows switch. Red-first test in `src/domain/__tests__/reportGenerators.test.ts` failed before
   with `expected [ 'Owned Rabbit', …(2) ] to not include 'Shows Recorded'`; after the fix the
   hidden report omits it and the visible report keeps it. This one is proved at the domain
   level only: the walk workspace has no show record, so the browser pass did not seed one.

5. **Fixed `1b1aa2da0` — Economics advertised 4-H and FFA books while both youth modules were
   hidden.** Screen: Economics, at 390 and 1280. The title read `Rabbit Economics, Yields & 4-H
   Books` and the subtitle promised `printable 4-H / FFA youth project record books`, although
   the 4-H and FFA tabs and controls were off (`36`, `37` show the old empty screen). The header
   now reads `Rabbit Economics & Yields` with the subtitle ending at `meat & pelt harvest yields.`
   when neither youth module is on, and still names the active youth book organisations when
   either is on (`src/components/economics/EconomicsHeaderBar.tsx`). After fix: `74` at 390 and
   `76` at 1280; the page body contains no `4-H` or `FFA` text in the shipped hidden state.
   A new hidden-state render test in `economicsHiddenYouthCopy.render.test.tsx` failed before on
   the old heading and passed after.

6. **Fixed `1b1aa2da0` — Reports printed the raw weight-unit enum `lbs_oz`.** Screen: Reports
   header, at 390 and 1280. The header read `28 reports · Unit: lbs_oz` (`10`, `11`, `28`, `32`).
   It now maps the stored unit through `WEIGHT_UNIT_OPTIONS` and reads `Unit: lbs / oz` (`70`,
   `72`, `74`, `76`). Red-first test in `reportsJournalBench.render.test.tsx` failed before
   against `lbs_oz` and passed after.

7. **OPEN — Reports still lists reports for hidden modules, and some descriptions name hidden
   modules.** Screen: Reports → catalogue, at 390 and 1280 (`28`, `57`, `58`, `59`). With
   `economics`, `crm`, `youth-4h-books`, `youth-ffa-books` and `calendar` hidden, the catalogue
   still counts and lists `Economics & P&L`, `Meat & Pelt Yield`, `4-H / FFA Youth Project
   Books`, `Buyer Waitlist`, `Reservations`, and the Calendar entries. The hidden youth report
   opens and says only `No rabbit records matched this report.` (`59`), and the Male Report card
   still says it includes show summaries while show columns are hidden. This is a catalogue
   policy choice, not changed here: `buildReportCatalogForSpecies` in
   `src/domain/reportCatalog.ts` is a pure 28-entry list, and whether Reports should filter it by
   module switches (and reword descriptions when a module is hidden) is for Kim.

8. **OPEN — The ledger entry modal still offers a hidden 4-H / FFA project-book field, and lists
   every saved book regardless of the youth switches.** Screen: Economics → Add Expense / Income,
   at 390 (`38`). With both youth modules off the modal shows `Link 4-H / FFA Project Book
   (optional)` with only `None` in the select. The source at
   `src/components/economics/EconomicsModals.tsx:325-343` also maps all `youthProjectBooks`
   without filtering by `youth-4h-books` / `youth-ffa-books`, so saved books from a hidden
   organisation would still be listed. Hiding the field or filtering its options changes data
   entry behaviour, so it is an owner register row, not a silent change.

9. **OPEN — A failed Mileage `Export Tax CSV` shows the global background-task alert instead of an
   inline action notice.** Screen: Economics → Mileage & Tax Log → `Export Tax CSV`, at 390
   (`61`). The app raised `Background Task Did Not Finish / Error: … — Open Diagnostics` rather
   than an action notice like the ledger and processing exports. `MileageTaxPanel.tsx` does not
   wrap `handleExportCsv` in a local error handler; the failure copy and whether to use the
   screen's action notice are for Kim.

10. **OPEN — A processed harvest displays a later `Scheduled` date than its `Harvested` date.**
    Screen: Economics → Meat & Pelt Yields, at 390 and 1280 (`45`, `46`, `49`, `50`). The
    Holiday fryer batch was saved as `Processed` with `Harvested: Dec 12, 2026`, but the row also
    shows `Scheduled: Dec 15, 2026` because the scheduled date defaults to today. The harvest
    data is stored, but the extra line reads like a future appointment; whether to hide the
    Scheduled line for processed logs or require/blank the date is a wording/data-policy call.

11. **OPEN — The Rabbit hub card still names `Economics & 4-H Ledger` and counts `0 4-H` while
    the youth modules are hidden.** Screen: Rabbit hub, 390 and 1280 (observed when opening
    Economics from the hub: `Economics & 4-H Ledger · 4 ledger · 1 yield · 0 4-H`). The dashboard
    card is outside the two screen files this walk could edit; gating the 4-H word and count on
    `youth-4h-books` / `youth-ffa-books` is an owner register row.

12. **OPEN — Empty Reports use one generic sentence, including for hidden-module reports.**
    Screen: Reports → Roster with no animals (`12` at 1280, `13` at 390) and Youth report (`59`).
    The screen says `No rabbit records matched this report.` even when the empty cause is no
    animals, no data of that report type, or a module that is not enabled. The empty copy for
    each report is a wording choice, left open with finding 7.

13. **OPEN — With only one youth organisation on, ProjectsTab still names both 4-H and FFA.**
    Source observation in `src/components/economics/ProjectsTab.tsx`: the tab is gated correctly,
    but its empty heading (`No 4-H or FFA Project Record Books Yet`) and its button
    (`New 4-H / FFA Book`) name both organisations even when one switch is off. This state was
    not seeded in the browser walk; it is a small wording follow-up for the owner.

### What passes

- **Empty Reports:** at 390 and 1280 the screen shows the 28-report catalogue, the species
  switcher, audience/category/date filters, and the empty Roster message; controls fit and the
  page has no sideways scroll (`10`, `11`, `12`, `13`). The `From Date after To Date` warning
  appears at both widths with `Swap Dates` and `Clear`, and swapping or clearing works.
- **Populated Reports:** Roster shows 3 active, 2 adults, 1 non-adult (`29`, `32`); Breeding
  History shows 100% conception with 5 live / 4 weaned / 1 stillborn (`33`); Litter Survival
  shows 83.3% and 80.0% (`34`); Medicine shows 1 entry, cleared, 0 active holds (`35`);
  Economics & P&L (`57`) matches the ledger totals below; Meat & Pelt (`58`) shows 1 processed,
  60%, $60 value, $12 cost. The table scrolls sideways inside its own panel at 390; the page
  itself stayed 380 px wide inside a 390 px viewport.
- **Print and search:** row search narrows the table, and `Print / Save PDF` opens the print
  preview with only the displayed rows (`30`, `31`); the preview's share/save labels are present.
  The CSV download succeeds when the browser allows it and now reports a visible error when it
  does not (`71`, `73`).
- **Empty Economics:** at 390 and 1280 the three visible tabs are `Expenses, Receipts & P&L`,
  `Meat & Pelt Yields`, and `Mileage & Tax Log`; the empty ledger, processing log and mileage log
  each show their own empty state and add controls, and the page has no sideways scroll (`36`,
  `37`, `45`, `46`, `51`, `52`). The modal opens and closes at 390 (`38`, `39`, `47`, `48`, `53`,
  `54`).
- **Populated Economics:** ledger totals are `$180.00` revenue, `$155.75` expenses, `$24.25` net,
  `13.5%` margin, and one receipt photo (`40`); the four entries, linked animals and receipt edit
  are present (`42`). Processing and mileage tabs show the stored harvest and run totals
  (`49`, `50`, `55`, `56`). The fixed header and filtered receipt count are shown in `74`–`77`.
  The page stayed 380 px wide inside 390 and 1270 px inside 1280.

### What this walk did not check

- A real phone, touch scrolling, the virtual keyboard, a screen reader, another browser, or
  another species (Rabbit only).
- A second run from a truly empty workspace on the rebuilt audit bundle through onboarding; the
  empty states were captured before the fixes and the populated state after them. The six fixes
  do not change the empty layouts, and the rebuilt audit bundle was checked on the populated
  workspace at both widths.
- A saved youth project book in the ledger modal, or a show record in Reports; those source
  paths are covered by tests/source reading only where noted (findings 4 and 8).
- Successful tax CSV export in an actual OS save dialog; only the failure alert was exercised.
  No tax, accounting, or legal correctness of the computed figures was audited beyond matching
  the stored records.

### Screenshots

All 70 PNGs are under
[`docs/agent/state/reports-economics-walk-2026-12-15/`](../../agent/state/reports-economics-walk-2026-12-15/).
The key frames:

- Empty and setup: [`00`–`13`](../../agent/state/reports-economics-walk-2026-12-15/) (onboarding, Reports
  off/on, empty Reports and Roster); [`36`](../../agent/state/reports-economics-walk-2026-12-15/36-economics-empty-390.webp),
  [`37`](../../agent/state/reports-economics-walk-2026-12-15/37-economics-empty-1280.webp) (empty
  Economics before header fix); [`38`](../../agent/state/reports-economics-walk-2026-12-15/38-ledger-entry-modal-empty-390.webp)
  (ledger modal hidden 4-H field); [`45`](../../agent/state/reports-economics-walk-2026-12-15/45-processing-empty-390.webp),
  [`46`](../../agent/state/reports-economics-walk-2026-12-15/46-processing-empty-1280.webp),
  [`51`](../../agent/state/reports-economics-walk-2026-12-15/51-mileage-empty-390.webp),
  [`52`](../../agent/state/reports-economics-walk-2026-12-15/52-mileage-empty-1280.webp).
- Populated Reports: [`28`](../../agent/state/reports-economics-walk-2026-12-15/28-reports-populated-catalog-390.webp),
  [`29`](../../agent/state/reports-economics-walk-2026-12-15/29-roster-populated-390.webp),
  [`32`](../../agent/state/reports-economics-walk-2026-12-15/32-roster-populated-1280.webp),
  [`30`](../../agent/state/reports-economics-walk-2026-12-15/30-roster-search-pebble-390.webp),
  [`31`](../../agent/state/reports-economics-walk-2026-12-15/31-print-preview-search-390.webp),
  [`33`](../../agent/state/reports-economics-walk-2026-12-15/33-breeding-history-1280.webp),
  [`34`](../../agent/state/reports-economics-walk-2026-12-15/34-litter-survival-1280.webp),
  [`35`](../../agent/state/reports-economics-walk-2026-12-15/35-medicine-report-1280.webp),
  [`57`](../../agent/state/reports-economics-walk-2026-12-15/57-reports-economics-pnl-1280.webp),
  [`58`](../../agent/state/reports-economics-walk-2026-12-15/58-reports-meat-pelt-1280.webp),
  [`59`](../../agent/state/reports-economics-walk-2026-12-15/59-reports-youth-hidden-module-1280.webp).
- Before fixes: [`43`](../../agent/state/reports-economics-walk-2026-12-15/43-economics-date-filter-receipt-count-bug-390.webp),
  [`44`](../../agent/state/reports-economics-walk-2026-12-15/44-economics-date-filter-receipt-count-bug-1280.webp)
  (receipt count 1 in a no-receipt window); [`60`](../../agent/state/reports-economics-walk-2026-12-15/60-reports-download-csv-silent-failure-390.webp)
  (no error after CSV failure); [`61`](../../agent/state/reports-economics-walk-2026-12-15/61-mileage-export-silent-failure-390.webp)
  (generic background-task alert).
- Populated Economics: [`40`](../../agent/state/reports-economics-walk-2026-12-15/40-economics-populated-ledger-390.webp),
  [`42`](../../agent/state/reports-economics-walk-2026-12-15/42-ledger-edit-receipt-390.webp),
  [`49`](../../agent/state/reports-economics-walk-2026-12-15/49-processing-populated-390.webp),
  [`50`](../../agent/state/reports-economics-walk-2026-12-15/50-economics-ledger-with-processing-390.webp),
  [`55`](../../agent/state/reports-economics-walk-2026-12-15/55-mileage-populated-390.webp),
  [`56`](../../agent/state/reports-economics-walk-2026-12-15/56-mileage-annual-report-390.webp).
- After fixes (390 × 844 then 1280 × 900):
  [`70`](../../agent/state/reports-economics-walk-2026-12-15/70-reports-unit-search-footer-fixed-390.webp)
  (unit and search), [`78`](../../agent/state/reports-economics-walk-2026-12-15/78-reports-search-footer-fixed-390.webp)
  (search footer), [`71`](../../agent/state/reports-economics-walk-2026-12-15/71-reports-csv-error-visible-fixed-390.webp)
  (CSV error alert), [`72`](../../agent/state/reports-economics-walk-2026-12-15/72-reports-unit-search-footer-fixed-1280.webp),
  [`73`](../../agent/state/reports-economics-walk-2026-12-15/73-reports-csv-error-visible-fixed-1280.webp),
  [`74`](../../agent/state/reports-economics-walk-2026-12-15/74-economics-header-fixed-390.webp),
  [`75`](../../agent/state/reports-economics-walk-2026-12-15/75-economics-date-filter-receipts-fixed-390.webp),
  [`76`](../../agent/state/reports-economics-walk-2026-12-15/76-economics-header-fixed-1280.webp),
  [`77`](../../agent/state/reports-economics-walk-2026-12-15/77-economics-date-filter-receipts-fixed-1280.webp).

### Owner register rows

1. Reports catalogue hidden-module policy (finding 7): filter or keep the 28-report catalogue
   when `economics`, `crm`, `youth-4h-books`, `youth-ffa-books` or `calendar` are off; reword
   report descriptions that name hidden data (for example Male Report show summaries).
2. Ledger modal project-book field (finding 8): hide it when both youth modules are off, and
   filter its options by the active youth organisation.
3. Mileage export error presentation (finding 9): use the inline action notice or document the
   diagnostics alert.
4. Processed-harvest scheduled date (finding 10): hide the Scheduled line when Processed, or
   change the date-default rule.
5. Hub card hidden-module naming (finding 11): gate `Economics & 4-H Ledger` and `0 4-H` on the
   youth switches.
6. Empty Reports wording (finding 12): per-report or module-aware empty copy instead of the
   generic sentence.
7. ProjectsTab one-organisation wording (finding 13): name only the active youth organisation.

## PART 2 — FOR AI / DEVELOPERS

### Method and build

- Branch `freebuff/f03247d0c587ce65aa177294`, cut from `origin/main`
  `41338ace97f98b1da52b00a17739d1afd8c0c48b`; code fix commit `1b1aa2da0`.
- Audit production build for the browser walk:
  `GITHUB_REPOSITORY=AskKim/A3-5 DEV_PAGES_REPO=AskKim/A3-5 PEDIGREE_HIDDEN_AUDIT=1 npm run build`
  (exit 0) served from `dist/` by `vite preview` on port 3010. The browser was Playwright
  Chromium via the chat's preview browser; the workspace was `Reports Walk Rabbitry` on the
  preview origin, with browser-local overrides
  `pedigree.dev.moduleStatusOverrides.v1 = {"reports":"active","economics":"active"}`.
- Reports was enabled first with Settings → Admin → Hide Module Helper → Test Show `reports`;
  Economics was enabled next with Test Show `economics`. Data was created through the UI as
  listed in Part 1. Direct reloads of `/reports/` and `/economics/` in the hidden build serve the
  static 404 page; the walk navigated through the app's client-side links and hub cards.
- Local date 2026-12-15. Screen measurements and DOM text were read from the running page; the
  before/after screenshots are under
  [`docs/agent/state/reports-economics-walk-2026-12-15/`](../../agent/state/reports-economics-walk-2026-12-15/).

### Fixed findings and their proof

- **CSV failure alert — `src/components/ReportsScreen.tsx:103, 256-273, 501-514`.**
  - Failing-first: `npx vitest run src/components/__tests__/reportsJournalBench.render.test.tsx`
    failed before (no `alert` after a rejected `downloadTextFile`); after the fix the file passed
    14/14.
  - Fix: `csvError` state, `setCsvError` in the catch with the error message, role `alert`
    banner with `Dismiss`, cleared on report/species switch or a new attempt. The comment inside
    the catch records why the catch is not a silent catch for `verify:silent-catches`.
  - Browser proof: `URL.createObjectURL` was replaced with a throw; the alert text was
    `Could not download CSV: Browser blocked the download` at 390 and 1280 (`71`, `73`), and
    `Dismiss` removed it. Restoring the original method left subsequent downloads working.
- **Receipt count date window — `src/domain/economicsLedger.ts:491-516`.**
  - Failing-first: new test in `src/domain/__tests__/economicsLedger.test.ts` failed before with
    `expected 1 to be +0`; after the fix the suite passed 8/8.
  - Fix: moved the receipt-photo increment after `if (!inRange(entry.dateIso)) continue;`.
  - Browser proof: Dec 5–Dec 5 filter gave `RECEIPT PHOTOS 0` (`75`, `77`) and one visible
    ledger row `Rabbit sale deposit`; clearing the dates restored `1`.
- **CSV/Print scope footer — `src/components/ReportsScreen.tsx:318-322, 882`.**
  - Failing-first: new test using a two-animal tiny snapshot failed before when the footer still
    said `include all rows`; after the fix the suite passed 14/14.
  - Fix: `exportScopeNote` is `CSV & Print match this search` when
    `activeReport && tableSearch.trim() && displayedRows.length !== activeReport.rows.length`,
    otherwise `CSV & Print include all rows`.
  - Browser proof: search `Atlas` gave `Viewing 1–1 of 1 rows (CSV & Print match this search)` at
    390 (`78`) and 1280 (`72`); no-search footer keeps the all-rows wording in the render test.
- **Hidden Shows metric — `src/domain/reportGenerators.ts:198`.**
  - Failing-first: `reportGenerators.test.ts` hidden-shows test failed before with
    `expected [ 'Owned Rabbit', …(2) ] to not include 'Shows Recorded'`; after the fix the suite
    passed 12/12.
  - Fix: `const spShows = ctx.speciesShows;` instead of filtering `ctx.snapshot.shows` directly,
    so `myOwnedStockReport`'s `Shows Recorded` metric follows the same visibility gate as the
    show columns. The test asserts visible reports keep the metric.
  - Domain proof only; no show record was seeded in the walk workspace.
- **Economics header hidden youth copy — `src/components/economics/EconomicsHeaderBar.tsx:101-146`.**
  - Failing-first: new `src/components/__tests__/economicsHiddenYouthCopy.render.test.tsx` failed
    before with received heading `Rabbit Economics, Yields & 4-H Books`; after the fix it passed.
  - Fix: `youthBooksLabel` joins only enabled organisations; when neither is enabled the heading
    is `${species} Economics & Yields` and the subtitle stops before youth project books. When
    both are active the old wording is unchanged; the existing header suite stays green.
  - Browser proof: at 390 (`74`) and 1280 (`76`) the heading is `Rabbit Economics & Yields`, the
    subtitle names only expenses/receipts, P&L margins and meat/pelt yields, and no `4-H` or
    `FFA` text appears in the page body.
- **Reports weight unit label — `src/components/ReportsScreen.tsx:313-317, 343`.**
  - Failing-first: updated expectation in `reportsJournalBench.render.test.tsx` failed before
    against `lbs_oz`; after the fix the suite passed 14/14.
  - Fix: map `activeReport?.weightUnit || 'lbs_oz'` through `WEIGHT_UNIT_OPTIONS` to its
    `shortLabel` (`lbs / oz`).
  - Browser proof: header `Rabbit Only · 28 reports · Unit: lbs / oz` at 390 (`70`) and 1280
    (`72`), with no `lbs_oz` in page text.

### Open findings: code anchors and evidence

7. **Reports catalogue hidden modules.** `buildReportCatalogForSpecies` in
   `src/domain/reportCatalog.ts` always returns 28 entries; `ReportsScreen.tsx:49` renders them
   directly. Screenshots `28`, `57`, `58`, `59`. Policy row: filter by `isAppRouteEnabled` or
   leave the catalogue intact.
8. **Ledger modal project-book field.** `src/components/economics/EconomicsModals.tsx:325-343`
   always renders `Link 4-H / FFA Project Book (optional)` and maps all `youthProjectBooks`;
   screenshot `38`. Policy row: gate field and/or filter options by youth module switches.
9. **Mileage export failure.** `src/components/MileageTaxPanel.tsx` `handleExportCsv` has no
   local try/catch; the unhandled rejection reaches the global alert (`61`). Policy row: inline
   action notice vs global diagnostics copy.
10. **Processed harvest scheduled date.** Processing tab row shows both `Harvested: Dec 12, 2026`
    and `Scheduled: Dec 15, 2026` (`49`, `50`); the scheduled date defaults to today independent
    of processed status. Policy row: hide Scheduled for processed or change defaulting.
11. **Hub card naming.** Live Rabbit hub body contained
    `Economics & 4-H Ledger\n4 ledger · 1 yield · 0 4-H` with both youth modules hidden; the hub
    card is outside the two editable screens. Policy row: gate the 4-H word/count.
12. **Empty Reports copy.** Generic fallback comes from `buildReportBody` / `generateSpeciesReport`
    in `src/domain/reportGenerators.ts` (`No ${species} records matched this report.`); screenshots
    `12`, `13`, `59`. Policy row: per-report or module-aware empty copy.
13. **ProjectsTab one-org copy.** `src/components/economics/ProjectsTab.tsx` gates the tab and
    list but hardcodes `No 4-H or FFA Project Record Books Yet` and `New 4-H / FFA Book`; source
    observation only, not seeded in browser. Policy row: use the active organisation name.

### Checks run on the walk branch

| Command | Exit | Result |
| --- | --- | --- |
| Focused tests, red first (`economicsLedger`, `reportGenerators`, `reportsJournalBench`, new `economicsHiddenYouthCopy`) | 1 | 4 files, 6 failed / 29 passed |
| Focused tests after fix (8 files incl. economics header/ledger/modals/projects) | 0 | 8 files, 65 passed |
| `npx tsc --noEmit` | 0 | pass |
| `npm run build` | 0 | pass; precache 128 entries / 4418.22 KiB |
| `npm run verify:chunks` | 0 | PASS — 108 chunks, 621 static edges, 0 cycles, largest code chunk 372 KiB (`index-2hQFU0jH.js`), precache 128 entries / 4421 KiB, boot 25 chunks / 1205 KiB |
| `npm run verify:gates` | 0 | PASS — every gate in this half is green (after `npm run knowledge:write`) |
| `bun run test` on merged tip `6a29c6ab9` / `a0efb37fa` | 0 | 745 files, 8029 tests passed (merged onto `origin/main` `16b14adab`; main's two test files kept) |

The audit production build (`PEDIGREE_HIDDEN_AUDIT=1 npm run build`) also exited 0 before the
browser check. Landing state is recorded in the wire entry for this walk.
