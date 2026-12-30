SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

**Last-Edited Timestamp:** 2026-12-30

# MODULE-CHART-YOUTH-4H-BOOKS — 4-H project books row misstates the tab and New Project Book gate and omits hub, ledger and report wording changes

**Status:** FIXED — row words corrected in commit `4b3888529`, merged as `0a1fb0779` (2026-12-30). Only the row words were fixed; the app itself was not changed.

## PART 1 — FOR HUMANS

Module-chart walk on the admin-on build from `origin/main` `a059403c2` plus the QR-codes status-line commit `aec484b56` (merged as `5304ec664`). No app code, test, or gate changed.

**Row tested, in Admin → Hide Module Helper → Module reference:**

> `youth-4h-books` — `Hidden because 4-H project books belong to the hidden Economics ledger. No route of its own: a slice of the economics screen, gated where the 4-H books tab, list and New Book button are drawn. With it off, 4-H books are neither listed nor created; FFA books are unaffected.`

`youth-4h-books` ships hidden by default, so the walk used the all-modules audit build with dev preview on (`GITHUB_REPOSITORY=AskKim/A3-5 DEV_PAGES_REPO=AskKim/A3-5 npm run build:audit`), like the earlier rows, then switched `youth-4h-books` with **Test Show** and **Test Hide**. `economics`, `reports` and `youth-ffa-books` stayed active so the shared ledger, reports and FFA book surfaces were visible in both runs. One 4-H book (`Walk 4-H Book`) and one FFA book (`Walk FFA Book`) were created while `youth-4h-books` was on, so the list filter could be checked with real cards.

**Result: FAIL.** The row gets the no-route fact and the 4-H book card loss right, but it says the tab and New Book button are gated when both stay under FFA, and it says FFA is unaffected when FFA wording changes across the hub, ledger, modal and Reports screen. It also leaves out the hub tile, the shared heading and modal word changes, and the ledger link field.

- **The shared Project Books tab stays.** At 1280 × 900 and 390 × 844 the tab reads `4-H / FFA Project Books (2)` active and `FFA Project Books (1)` hidden. It is not gated off while `youth-ffa-books` is on; only the 4-H words leave.
- **The New Project Book button stays.** At 1280 × 900 and 390 × 844 `New Project Book` is drawn in both runs. Hidden, it opens `Create FFA Project Book`, defaults to FFA, and still creates an FFA book. The row says the New Book button is gated.
- **The 4-H card, 4-H organization option and 4-H ledger link option do leave.** The `4-H · 2026 Active Walk 4-H Book` card disappears and the `FFA · 2026 Active Walk FFA Book` card stays. The modal loses `4-H Youth Project`, and the ledger link select loses `4-H — Walk 4-H Book (2026)`. This part of the row holds.

**What goes that the row covers:** the 4-H project book card in the Economics project list, the 4-H organization choice in the project book modal, the 4-H choice in the ledger entry's project-book link select, and the 4-H label words throughout the project book flow.

**What stays:** the `New Project Book` button, the shared project-book tab (renamed), the FFA book card `FFA · 2026 Active Walk FFA Book`, FFA creation through the same modal, `FFA SAE / Project` and `Other Youth Livestock Club` organization options, the FFA ledger link option `FFA — Walk FFA Book (2026)`, and the 28-report Reports catalog. Home, Settings, Herd toolbar, animal page, Bench, Import/Export, the phone More sheet, hub quick-action `Customize` slots, Quick-Jump Finder and Shortcuts Help show no `4-H` or `FFA` change or word loss; Quick-Jump Finder returns `No matches for '4-H'` and `No matches for 'FFA'` in both runs. No route exists for `youth-4h-books`.

**What the row omits or gets wrong:**
- **Species hub tile and count change.** At 1280 × 900 and 390 × 844 the tile reads `Economics & 4-H / FFA Ledger` with `0 ledger · 0 yield · 2 4-H / FFA` active, and `Economics & FFA Ledger` with `0 ledger · 0 yield · 1 FFA` hidden.
- **Economics heading and subtitle change.** At 1280 × 900 and 390 × 844 the heading reads `Rabbit Economics, Yields & 4-H / FFA Books` active and `Rabbit Economics, Yields & FFA Books` hidden. The subtitle loses `4-H / FFA` and reads `... printable FFA youth project record books.` hidden.
- **Project book modal wording and field label change.** At 1280 × 900 the active modal has title `Create 4-H / FFA Project Book`, organization options `4-H Youth Project`, `FFA SAE / Project`, `Other Youth Livestock Club`, and `Club / FFA Chapter`. Hidden it has title `Create FFA Project Book`, no `4-H Youth Project` option, and `FFA Chapter`.
- **Empty-state words change.** With no books in the tab, at 1280 × 900 the active empty state reads `No 4-H / FFA Project Record Books Yet` and `Create 4-H / FFA Project Book`; hidden it reads `No FFA Project Record Books Yet` and `Create FFA Project Book`.
- **Ledger entry modal link field changes.** At 1280 × 900 the active field is `Link 4-H / FFA Project Book (optional)` with both `FFA — Walk FFA Book (2026)` and `4-H — Walk 4-H Book (2026)` options. Hidden it is `Link FFA Project Book (optional)` with only the FFA option.
- **Reports screen wording changes.** At 1280 × 900 and 390 × 844 the catalog still has `28 reports`, but the category changes from `Youth / 4-H / FFA` to `Youth / FFA` and the report title changes from `4-H / FFA Youth Project Books (Rabbit)` to `FFA Youth Project Books (Rabbit)`.

**Row words can fix this:** the 4-H card, 4-H organization option and 4-H ledger link do leave, and no 4-H book can be created. The shared tab, the New Project Book button and FFA book creation stay. The row needs to name the hub tile, heading, tab, modal, empty-state, ledger link and report wording changes instead of saying the tab and New Book button are gated and FFA is unaffected.

**Switch back on:** `youth-4h-books` was shown with **Test Show** for the active run and returned with **Test Hide** to its default hidden state. All four walk overrides (`economics`, `reports`, `youth-ffa-books`, `youth-4h-books`) were cleared with **Test Hide**; the override key is removed and no sandbox banner remains.

## PART 2 — FOR AI / DEVELOPERS

**Build stamp:** admin-on all-modules audit build (`GITHUB_REPOSITORY=AskKim/A3-5 DEV_PAGES_REPO=AskKim/A3-5 npm run build:audit`) from the branch tree at `aec484b5` (QR-codes status-line commit on top of `origin/main` `a059403c2`). `dist/build.json`: entry `assets/index-DurGYaLB.js`, `appVersion` `0.1.0-alpha.4`, `builtAt` `2026-12-30T15:20:58.505Z`, `commit` `aec484b5`, `dev` false. `dist/hidden-omitted.json`: `omitted` `[]`, `auditBuild` true, `devPreview` true, `stubs` `[]`.

**Mode:** headless Chromium (Playwright) against the local preview on `http://127.0.0.1:3023/`; sample herd onboarding completed (`293 rabbits, 3 breedings, 7 tasks, 1 photo, 13 cages, 8 care logs, 2 shows`); desktop 1280 × 900 and phone 390 × 844. Browser-local overrides used `pedigree.dev.moduleStatusOverrides.v1`: active run `{"economics":"active","reports":"active","youth-ffa-books":"active","youth-4h-books":"active"}`; hidden run `{"economics":"active","reports":"active","youth-ffa-books":"active"}`; final state `null` (key removed). Two books were created through the UI in the active run (`Walk 4-H Book`, organization `4-H`; `Walk FFA Book`, organization `FFA`) and stayed in the browser profile for the hidden run.

**Row source:** `src/app/moduleReferenceTable.ts:554-564`; shared-code note at `src/app/moduleSharedCode.ts:84-88`; manifest route-less panel entry at `src/app/contentPluginManifest.ts:110`.

**Source note (not opened in the walk):** the same shared label also changes the empty-species-dashboard quick action `Economics, Yields & 4-H / FFA Books` → `Economics, Yields & FFA Books` (`SpeciesDashboardEmptyState.tsx:51-72`) and the restore-inspection count label `4-H / FFA: N` → `FFA: N` (`HubRestoreInspectionPanel.tsx:254-257`).

### Numbered walk results

| # | Module | Place checked | Width | Exact words with `youth-4h-books` active | Exact words after hiding `youth-4h-books` | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `youth-4h-books` | Admin → Hide Module Helper → `The switch` | 1280 × 900 and 390 × 844 | **Test Show** → active override; banner `Sandbox preview active (4 overrides) — local to this browser only; source code is unchanged.` | **Test Hide** → hidden override removed; final overrides `null`; no banner. | PASS — switch state; overrides restored. |
| 2 | `youth-4h-books` | Species hub → Economics tile | 1280 × 900 and 390 × 844 | `Economics & 4-H / FFA Ledger`; `0 ledger · 0 yield · 2 4-H / FFA`. | `Economics & FFA Ledger`; `0 ledger · 0 yield · 1 FFA`. | **FAIL** — unnamed tile and count wording loss (`SpeciesPulseStrip.tsx:97-106, 283-289`). |
| 3 | `youth-4h-books` | Economics screen heading and subtitle | 1280 × 900 and 390 × 844 | `Rabbit Economics, Yields & 4-H / FFA Books`; subtitle ends `printable 4-H / FFA youth project record books.` | `Rabbit Economics, Yields & FFA Books`; subtitle ends `printable FFA youth project record books.` | **FAIL** — unnamed heading and subtitle wording loss (`EconomicsHeaderBar.tsx:159-168`). |
| 4 | `youth-4h-books` | Economics → Project Books tab | 1280 × 900 and 390 × 844 | Tab `4-H / FFA Project Books (2)`. | Tab `FFA Project Books (1)` remains; tab does not leave while FFA is on. | **FAIL** — row says the 4-H books tab is gated (`EconomicsHeaderBar.tsx:123-133, 303-319`). |
| 5 | `youth-4h-books` | Economics → Project Books list with one book per organization | 1280 × 900 and 390 × 844 | Cards `FFA · 2026 Active Walk FFA Book` and `4-H · 2026 Active Walk 4-H Book`; tab count `2`. | Only `FFA · 2026 Active Walk FFA Book`; tab count `1`; 4-H card gone. | PASS — 4-H book not listed; FFA book stays. |
| 6 | `youth-4h-books` | Economics → `New Project Book` button and modal | 1280 × 900 and 390 × 844 | Button `New Project Book`; modal title `Create 4-H / FFA Project Book`; organizations `4-H Youth Project`, `FFA SAE / Project`, `Other Youth Livestock Club`; field `Club / FFA Chapter`. | Button `New Project Book` stays; modal title `Create FFA Project Book`; organizations `FFA SAE / Project`, `Other Youth Livestock Club`; field `FFA Chapter`; FFA book creation works. | **FAIL** — row says New Book is gated and FFA is unaffected; button stays, modal words change, 4-H option leaves (`EconomicsHeaderBar.tsx:223-237`; `ProjectBookModal.tsx:34, 54-59`; `useEconomicsModals.ts:46-55`). |
| 7 | `youth-4h-books` | Economics → empty Project Books tab (before books were created) | 1280 × 900 | `No 4-H / FFA Project Record Books Yet`; `Create 4-H / FFA Project Book`. | `No FFA Project Record Books Yet`; `Create FFA Project Book`. | **FAIL** — unnamed empty-state wording loss (`ProjectsTab.tsx:117-152`). |
| 8 | `youth-4h-books` | Economics → Expenses, Receipts & P&L → `Add Expense / Income` → project-book link field | 1280 × 900 | `Link 4-H / FFA Project Book (optional)`; options `FFA — Walk FFA Book (2026)` and `4-H — Walk 4-H Book (2026)`. | `Link FFA Project Book (optional)`; option `FFA — Walk FFA Book (2026)` only. | **FAIL** — unnamed ledger link field and 4-H option loss (`LedgerEntryModal.tsx:149-160`; `useEconomicsModals.ts:46-49`). |
| 9 | `youth-4h-books` | Reports screen catalog | 1280 × 900 and 390 × 844 | `Rabbit Only · 28 reports · Unit: Pounds & Oz`; category `Youth / 4-H / FFA`; report `4-H / FFA Youth Project Books (Rabbit)`. | Still `28 reports`; category `Youth / FFA`; report `FFA Youth Project Books (Rabbit)`. | **FAIL** — unnamed Reports category and title wording loss (`useReportsScreen.ts:85-93`). |
| 10 | `youth-4h-books` | Home, Settings, Herd toolbar, animal page, Bench, Import/Export | 1280 × 900 | No `4-H` or `FFA` words on Home, Settings, Herd toolbar, animal page, Bench or Import/Export. | Same surfaces; no `4-H` or `FFA` words. | PASS — no change. |
| 11 | `youth-4h-books` | Phone More sheet | 390 × 844 | `More screens`; `Find (quick jump search)`; `All Species`; `Reports`; `Tasks`; `Bench`; `Memo`; `Economics`; `Import`; `Settings`; `Customize bar`; `Reset to default`. No `4-H` or `FFA` words. | Same sheet and entries; no `4-H` or `FFA` words. | PASS — no change. |
| 12 | `youth-4h-books` | Rabbit hub QUICK ACTIONS and `Customize` slots | 1280 × 900 and 390 × 844 | Quick-action buttons `Bench`, `Herd`, `Breeding`, `Tasks`; each slot lists `Bench`, `Herd`, `Breeding`, `Tasks`; no `4-H` or `FFA` slot entry. | Same quick-action buttons and slot lists; no `4-H` or `FFA` slot entry. | PASS — slot lists unchanged; see row 2 for the tile wording. |
| 13 | `youth-4h-books` | Quick-Jump Finder and Shortcuts Help | 1280 × 900 | Search `4-H` and `FFA`: `No matches for '4-H'` / `No matches for 'FFA'`, `0 matches`; Shortcuts Help lists `Economics & Yields` and has no `4-H` or `FFA` words. | Same no-match results and same Shortcuts Help words. | PASS — no change. |

### Why the `youth-4h-books` row fails

The row says 4-H project books are a slice of the economics screen, gated where the 4-H books tab, list and New Book button are drawn, and that hiding it stops 4-H books from being listed or created while FFA is unaffected. The 4-H card, 4-H organization option and 4-H ledger link option do leave, so 4-H books are not listed or created. But the shared `Project Books` tab and `New Project Book` button stay under FFA and only lose the 4-H words; FFA wording changes on the hub tile, Economics heading and subtitle, tab, modal, empty state, ledger link field and Reports category and report title. No app code change is needed: the row can name these losses and the gating that actually happens.

**Row words corrected:** the `youth-4h-books` row now names the 4-H card, 4-H option and 4-H ledger link losses, the FFA-only `New Project Book` and modal wording, the shared renamed tab, the FFA card and link stay, the hub tile, Economics heading and subtitle, empty state, ledger link field and Reports category and report name changes, and keeps no route, no 4-H book listed or created, and FFA books unaffected (follow-up docs commit).
