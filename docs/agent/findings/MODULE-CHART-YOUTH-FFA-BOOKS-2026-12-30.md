SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

**Last-Edited Timestamp:** 2026-12-30

# MODULE-CHART-YOUTH-FFA-BOOKS — FFA project books row names the wrong tab and gate and says 4-H is unaffected when its wording changes

**Status:** Open, not fixed.

## PART 1 — FOR HUMANS

Module-chart walk on the admin-on build from `origin/main` `985513386` plus the `youth-4h-books` row-words commit `4b3888529`. No app code, test, or gate changed.

**Row tested, in Admin → Hide Module Helper → Module reference:**

> `youth-ffa-books` — `Hidden because FFA project books belong to the hidden Economics ledger. No route of its own: a slice of the economics screen, gated where the 4-H books tab, list and New Book button are drawn. With it off, FFA books are neither listed nor created; 4-H books are unaffected.`

`youth-ffa-books` ships hidden by default, so the walk used the all-modules audit build with dev preview on (`GITHUB_REPOSITORY=AskKim/A3-5 DEV_PAGES_REPO=AskKim/A3-5 npm run build:audit`), like the earlier rows, then switched `youth-ffa-books` with **Test Show** and **Test Hide**. `economics`, `reports` and `youth-4h-books` stayed active so the shared ledger, reports and 4-H book surfaces were visible in both runs. The browser profile held one 4-H book (`Walk 4-H Book`) and one FFA book (`Walk FFA Book`) from the prior walk, so the list filter could be checked with real cards.

**Result: FAIL.** The row gets the no-route fact and the FFA book card loss right, but it names the `4-H books tab` instead of the shared `4-H / FFA` tab, says the tab and New Book button are gated when both stay under 4-H, and says 4-H is unaffected when 4-H wording changes across the hub, ledger, modal and Reports screen. It also leaves out the `Other Youth Livestock Club` option that leaves the modal with FFA.

- **The shared Project Books tab stays.** At 1280 × 900 and 390 × 844 the tab reads `4-H / FFA Project Books (2)` active and `4-H Project Books (1)` hidden. It is not gated off while `youth-4h-books` is on; only the FFA words leave.
- **The New Project Book button stays.** At 1280 × 900 and 390 × 844 `New Project Book` is drawn in both runs. Hidden, it opens `Create 4-H Project Book`, defaults to 4-H, and still creates a 4-H book. The row says the New Book button is gated.
- **The FFA card, FFA organization option and FFA ledger link option do leave.** The `FFA · 2026 Active Walk FFA Book` card disappears and the `4-H · 2026 Active Walk 4-H Book` card stays. The modal loses `FFA SAE / Project`, and the ledger link select loses `FFA — Walk FFA Book (2026)`. This part of the row holds.

**What goes that the row covers:** the FFA project book card in the Economics project list, the FFA organization choice in the project book modal, the FFA choice in the ledger entry's project-book link select, and the FFA label words throughout the project book flow.

**What stays:** the `New Project Book` button, the shared project-book tab (renamed), the 4-H book card `4-H · 2026 Active Walk 4-H Book`, 4-H creation through the same modal, the `4-H Youth Project` organization option, the 4-H ledger link option `4-H — Walk 4-H Book (2026)`, and the 28-report Reports catalog. Home, Settings, Herd toolbar, animal page, Bench, Import/Export, the phone More sheet, hub quick-action `Customize` slots, Quick-Jump Finder and Shortcuts Help show no FFA change or word loss; Quick-Jump Finder returns `No matches for 'FFA'` and `No matches for '4-H'` in both runs. No route exists for `youth-ffa-books`.

**What the row omits or gets wrong:**
- **Species hub tile and count change.** At 1280 × 900 and 390 × 844 the tile reads `Economics & 4-H / FFA Ledger` with `0 ledger · 0 yield · 2 4-H / FFA` active, and `Economics & 4-H Ledger` with `0 ledger · 0 yield · 1 4-H` hidden.
- **Economics heading and subtitle change.** At 1280 × 900 and 390 × 844 the heading reads `Rabbit Economics, Yields & 4-H / FFA Books` active and `Rabbit Economics, Yields & 4-H Books` hidden. The subtitle loses `/ FFA` and reads `... printable 4-H youth project record books.` hidden.
- **Project book modal wording, field label and organization options change.** At 1280 × 900 the active modal has title `Create 4-H / FFA Project Book`, organization options `4-H Youth Project`, `FFA SAE / Project`, `Other Youth Livestock Club`, and `Club / FFA Chapter`. Hidden it has title `Create 4-H Project Book`, only the `4-H Youth Project` option (both `FFA SAE / Project` and `Other Youth Livestock Club` leave), and `Club / Chapter`.
- **Empty-state words change.** On a fresh sample profile with no books, at 1280 × 900 the active empty state reads `No 4-H / FFA Project Record Books Yet` and `Create 4-H / FFA Project Book`; hidden it reads `No 4-H Project Record Books Yet` and `Create 4-H Project Book`.
- **Ledger entry modal link field changes.** At 1280 × 900 the active field is `Link 4-H / FFA Project Book (optional)` with both `FFA — Walk FFA Book (2026)` and `4-H — Walk 4-H Book (2026)` options. Hidden it is `Link 4-H Project Book (optional)` with only the 4-H option.
- **Reports screen wording changes.** At 1280 × 900 and 390 × 844 the catalog still has `28 reports`, but the category changes from `Youth / 4-H / FFA` to `Youth / 4-H` and the report title changes from `4-H / FFA Youth Project Books (Rabbit)` to `4-H Youth Project Books (Rabbit)`.

**Row words can fix this:** the FFA card, FFA organization option and FFA ledger link do leave, and no FFA book can be created. The shared tab, the New Project Book button and 4-H book creation stay. The row needs to name the shared tab, the hub tile, heading, modal, empty-state, ledger link and report wording changes instead of naming the `4-H books tab`, saying the tab and New Book button are gated, and saying 4-H is unaffected. It should also name the loss of the `Other Youth Livestock Club` option.

**Switch back on:** `youth-ffa-books` was shown with **Test Show** for the active run and returned with **Test Hide** to its default hidden state. All four walk overrides (`economics`, `reports`, `youth-4h-books`, `youth-ffa-books`) were cleared with **Test Hide**; the override key is removed and no sandbox banner remains.

## PART 2 — FOR AI / DEVELOPERS

**Build stamp:** admin-on all-modules audit build (`GITHUB_REPOSITORY=AskKim/A3-5 DEV_PAGES_REPO=AskKim/A3-5 npm run build:audit`) from the branch tree at `4b388852` (the `youth-4h-books` row-words commit on top of `origin/main` `985513386`). `dist/build.json`: entry `assets/index-BY6jPOtm.js`, `appVersion` `0.1.0-alpha.4`, `builtAt` `2026-12-30T15:47:02.684Z`, `commit` `4b388852`, `dev` false. `dist/hidden-omitted.json`: `omitted` `[]`, `auditBuild` true, `devPreview` true, `stubs` `[]`.

**Mode:** headless Chromium (Playwright) against the local preview on `http://127.0.0.1:3023/`; sample herd onboarding completed (`293 rabbits, 3 breedings, 7 tasks, 1 photo, 13 cages, 8 care logs, 2 shows`); desktop 1280 × 900 and phone 390 × 844. Browser-local overrides used `pedigree.dev.moduleStatusOverrides.v1`: active run `{"economics":"active","reports":"active","youth-4h-books":"active","youth-ffa-books":"active"}`; hidden run `{"economics":"active","reports":"active","youth-4h-books":"active"}`; final state `null` (key removed). The profile held two walk books created through the UI in the prior round (`Walk 4-H Book`, organization `4-H`; `Walk FFA Book`, organization `FFA`). Empty-state words were checked on a fresh sample profile with the same active and hidden overrides.

**Row source:** `src/app/moduleReferenceTable.ts:565-576`; shared-code note at `src/app/moduleSharedCode.ts:89-93`; manifest route-less panel entry at `src/app/contentPluginManifest.ts:111`.

**Source note (not opened in the walk):** the same shared label also changes the empty-species-dashboard quick action `Economics, Yields & 4-H / FFA Books` → `Economics, Yields & 4-H Books` (`SpeciesDashboardEmptyState.tsx:51-72`) and the restore-inspection count label `4-H / FFA: N` → `4-H: N` (`HubRestoreInspectionPanel.tsx:254-257`). The modal organization filter sends `Other Youth Livestock Club` through the FFA flag (`ProjectBookModal.tsx:54-56`), which is why that option leaves with FFA.

### Numbered walk results

| # | Module | Place checked | Width | Exact words with `youth-ffa-books` active | Exact words after hiding `youth-ffa-books` | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `youth-ffa-books` | Admin → Hide Module Helper → `The switch` | 1280 × 900 and 390 × 844 | **Test Show** → active override; banner `Sandbox preview active (4 overrides) — local to this browser only; source code is unchanged.` | **Test Hide** → hidden override removed; final overrides `null`; no banner. | PASS — switch state; overrides restored. |
| 2 | `youth-ffa-books` | Species hub → Economics tile | 1280 × 900 and 390 × 844 | `Economics & 4-H / FFA Ledger`; `0 ledger · 0 yield · 2 4-H / FFA`. | `Economics & 4-H Ledger`; `0 ledger · 0 yield · 1 4-H`. | **FAIL** — unnamed tile and count wording loss (`SpeciesPulseStrip.tsx:97-106, 283-289`). |
| 3 | `youth-ffa-books` | Economics screen heading and subtitle | 1280 × 900 and 390 × 844 | `Rabbit Economics, Yields & 4-H / FFA Books`; subtitle ends `printable 4-H / FFA youth project record books.` | `Rabbit Economics, Yields & 4-H Books`; subtitle ends `printable 4-H youth project record books.` | **FAIL** — unnamed heading and subtitle wording loss (`EconomicsHeaderBar.tsx:159-168`). |
| 4 | `youth-ffa-books` | Economics → Project Books tab | 1280 × 900 and 390 × 844 | Tab `4-H / FFA Project Books (2)`. | Tab `4-H Project Books (1)` remains; tab does not leave while 4-H is on. | **FAIL** — row names the `4-H books tab` and says it is gated (`EconomicsHeaderBar.tsx:123-133, 303-319`). |
| 5 | `youth-ffa-books` | Economics → Project Books list with one book per organization | 1280 × 900 and 390 × 844 | Cards `FFA · 2026 Active Walk FFA Book` and `4-H · 2026 Active Walk 4-H Book`; tab count `2`. | Only `4-H · 2026 Active Walk 4-H Book`; tab count `1`; FFA card gone. | PASS — FFA book not listed; 4-H book stays. |
| 6 | `youth-ffa-books` | Economics → `New Project Book` button and modal | 1280 × 900 and 390 × 844 | Button `New Project Book`; modal title `Create 4-H / FFA Project Book`; organizations `4-H Youth Project`, `FFA SAE / Project`, `Other Youth Livestock Club`; field `Club / FFA Chapter`. | Button `New Project Book` stays; modal title `Create 4-H Project Book`; organization `4-H Youth Project` only (both `FFA SAE / Project` and `Other Youth Livestock Club` leave); field `Club / Chapter`; 4-H book creation works. | **FAIL** — row says New Book is gated and 4-H is unaffected; button stays, modal words change, FFA and Other Youth options leave (`EconomicsHeaderBar.tsx:223-237`; `ProjectBookModal.tsx:34, 54-59`; `useEconomicsModals.ts:46-55`). |
| 7 | `youth-ffa-books` | Economics → empty Project Books tab (fresh sample profile) | 1280 × 900 | `No 4-H / FFA Project Record Books Yet`; `Create 4-H / FFA Project Book`. | `No 4-H Project Record Books Yet`; `Create 4-H Project Book`. | **FAIL** — unnamed empty-state wording loss (`ProjectsTab.tsx:117-152`). |
| 8 | `youth-ffa-books` | Economics → Expenses, Receipts & P&L → `Add Expense / Income` → project-book link field | 1280 × 900 | `Link 4-H / FFA Project Book (optional)`; options `FFA — Walk FFA Book (2026)` and `4-H — Walk 4-H Book (2026)`. | `Link 4-H Project Book (optional)`; option `4-H — Walk 4-H Book (2026)` only. | **FAIL** — unnamed ledger link field and FFA option loss (`LedgerEntryModal.tsx:149-160`; `useEconomicsModals.ts:46-49`). |
| 9 | `youth-ffa-books` | Reports screen catalog | 1280 × 900 and 390 × 844 | `Rabbit Only · 28 reports · Unit: Pounds & Oz`; category `Youth / 4-H / FFA`; report `4-H / FFA Youth Project Books (Rabbit)`. | Still `28 reports`; category `Youth / 4-H`; report `4-H Youth Project Books (Rabbit)`. | **FAIL** — unnamed Reports category and title wording loss (`useReportsScreen.ts:85-93`). |
| 10 | `youth-ffa-books` | Home, Settings, Herd toolbar, animal page, Bench, Import/Export | 1280 × 900 | No `4-H` or `FFA` words on Home, Settings, Herd toolbar, animal page, Bench or Import/Export. | Same surfaces; no `4-H` or `FFA` words. | PASS — no change. |
| 11 | `youth-ffa-books` | Phone More sheet | 390 × 844 | `More screens`; `Find (quick jump search)`; `All Species`; `Reports`; `Tasks`; `Bench`; `Memo`; `Economics`; `Import`; `Settings`; `Customize bar`; `Reset to default`. No `4-H` or `FFA` words. | Same sheet and entries; no `4-H` or `FFA` words. | PASS — no change. |
| 12 | `youth-ffa-books` | Rabbit hub QUICK ACTIONS and `Customize` slots | 1280 × 900 and 390 × 844 | Quick-action buttons `Bench`, `Herd`, `Breeding`, `Tasks`; each slot lists `Bench`, `Herd`, `Breeding`, `Tasks`; no `FFA` or `4-H` slot entry. | Same quick-action buttons and slot lists; no `FFA` or `4-H` slot entry. | PASS — slot lists unchanged; see row 2 for the tile wording. |
| 13 | `youth-ffa-books` | Quick-Jump Finder and Shortcuts Help | 1280 × 900 | Search `FFA` and `4-H`: `No matches for 'FFA'` / `No matches for '4-H'`, `0 matches`; Shortcuts Help lists `Economics & Yields` and has no `4-H` or `FFA` words. | Same no-match results and same Shortcuts Help words. | PASS — no change. |

### Why the `youth-ffa-books` row fails

The row says FFA project books are a slice of the economics screen, gated where the `4-H books tab`, list and New Book button are drawn, and that hiding it stops FFA books from being listed or created while 4-H is unaffected. The FFA card, FFA organization option and FFA ledger link option do leave, so FFA books are not listed or created. But the shared `Project Books` tab and `New Project Book` button stay under 4-H and only lose the FFA words; the tab never carries the `4-H books tab` name; 4-H wording changes on the hub tile, Economics heading and subtitle, tab, modal, empty state, ledger link field and Reports category and report title; and `Other Youth Livestock Club` leaves the modal with FFA. No app code change is needed for the row-words fix: the row can name these losses and the gating that actually happens.

**Row words corrected:** the `youth-ffa-books` row now names the FFA card, FFA organization option and FFA ledger link losses, the shared tab staying as `4-H Project Books (1)`, `New Project Book` staying and opening `Create 4-H Project Book` with only the `4-H Youth Project` option and `Club / Chapter`, the `4-H · 2026 Active Walk 4-H Book` card and 4-H creation staying, `Link 4-H Project Book (optional)` keeping its 4-H option, the hub tile, Economics heading and subtitle, empty state, Reports category and report name changes, and the `28 reports` count (follow-up docs commit).

**Open question for Kim:** should the `Other Youth Livestock Club` option stay in the project book modal when `youth-ffa-books` is hidden, or is losing it with FFA acceptable?
