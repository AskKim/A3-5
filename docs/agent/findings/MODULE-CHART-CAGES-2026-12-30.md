SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

**Last-Edited Timestamp:** 2026-12-30

# MODULE-CHART-CAGES — Cages row omits the hub chore and task words, the Bench lane wording and the Shortcuts Help row change

**Status:** FIXED — commit `967404ded`, merged as `d641b969d` (2026-12-30).

## PART 1 — FOR HUMANS

Module-chart walk on the admin-on build from `origin/main` `cb8c9f775` plus the `youth-ffa-books` docs commit `3685d6a3b`. No app code, test, or gate changed.

**Row tested, in Admin → Hide Module Helper → Module reference:**

> `cages` — `Hidden by Kim’s HIDE-CAGES-1 ruling (2026-12-15) for V3. No route: while hidden the species hub cage block and its over-capacity alert, the animal profile/list/editor cage fields and the Bench cage walkthrough, row filter and cage move leave the app; Bench runs its animal walkthrough lane over stored cage assignments. Stored cages and cage assignments, backups, CSV import/export and restores stay untouched.`

`cages` ships hidden by default, so the walk used the all-modules audit build with dev preview on (`GITHUB_REPOSITORY=AskKim/A3-5 DEV_PAGES_REPO=AskKim/A3-5 npm run build:audit`), like the earlier rows, then switched `cages` with **Test Show** and **Test Hide**. `cage-cards` stayed active so the facility board's cage-card buttons were visible in both runs.

**Result: FAIL.** The row gets the no-route fact, the hub cage block loss, the animal profile/list/editor cage fields, the Bench cage lane and the stored-data stay right. It leaves out the hub `Daily Chores` and task-hint words that change, the `Bench Mode` description change, the Bench lane's visible wording changes, the Shortcuts Help Bench row change and the full-screen facility board that leaves with the hub block.

- **The species hub cage block leaves as claimed.** At 1280 × 900 and 390 × 844 `Rabbit Cages & Pens (13)`, `Visual hutch-row board`, `Board`, `Expand`, `Over Cap (0)`, `Open Spots (2)`, `Print All Cage Cards`, the pen cards and their print/edit buttons are gone when `cages` is hidden.
- **The full-screen facility board is not named in the hide note.** At 1280 × 900 `Expand` opens `Rabbit Facility Pen & Hutch-Row Board` with `13 pens across 6 sections · 11/16 total occupancy` and its own `Over Cap`, `Open Spots` and `Print All Cage Cards` controls. Hidden, `Expand` is gone with the hub block and the board cannot be opened.
- **The animal profile, list and editor cage fields leave as claimed.** At 1280 × 900 and 390 × 844 Herd rows lose their `· Hutch R-08` suffix, the animal page loses `Hutch R-08` from its identity line, and the editor loses the `Cage / Pen Location` field. The `Cage Card` button stays because it belongs to cage cards, not to cage assignments.

**What goes that the row covers:** the species hub Cages & Pens block and its `Over Cap` and `Open Spots` filters, the full-screen facility board's opener and board, the Herd row cage suffixes, the animal profile cage location, the editor `Cage / Pen Location` field, and the Bench `Cage Move` focus mode, `Cage / Pen Move` select, cage row filter and cage walkthrough queue.

**What stays:** the Herd list, animal profile, editor, `Cage Card` button, Bench animal lane, and the stored sample cage count `13 cages`; the sample profile still has 13 cages after hiding `cages`. Home, Settings, Quick-Jump Finder and the phone More sheet show no cage change; Quick-Jump Finder returns `No matches for 'cage'` in both runs. Hub `Customize` slots keep `Bench`, `Herd`, `Breeding` and `Tasks`; no cage slot entry is added or removed. No route exists for `cages`.

**What the row omits or gets wrong:**
- **Hub chore and task words change.** At 1280 × 900 and 390 × 844 the `Daily Chores` block line changes from `Tasks + Breedings + Cages` to `Tasks + Breedings`, and the task hint changes from `Tap any checkbox cage-side to mark completed` to `Tap any checkbox to mark completed`.
- **The `Bench Mode` description changes.** At 390 × 844 the hub `Customize` slot for `Bench Mode` changes from `Tasks + Breedings + Cages` to `Tasks + Breedings`.
- **Bench lane words change, not only the controls.** At 1280 × 900 and 390 × 844 the description changes from `Walk down each cage row and log weights, body condition scores, nail trims, or cage moves with auto-advance.` to `Log weights, body condition scores, and nail trims for each animal with auto-advance.` The queue heading changes from `Cage Walkthrough Queue (11)` to `Animal Walkthrough Queue (11)`, the save button changes from `Save & Next Cage` to `Save & Next Animal`, and the working line changes from `Working on Copper Creek Crimson Clover · Hutch R-06 · #1 of 11` to `Working on Cinnamon Hollow Ember · #1 of 11`. The `Cage Move` focus option, `Cage / Pen Move` select and `Unassigned Animals Only` option leave.
- **Shortcuts Help changes its Bench description.** At 1280 × 900 the Bench row changes from `Fast sequential cage-row entry for weights, BCS, trims & moves` to `Fast sequential animal entry for weights, BCS & nail trims`.
- **Herd search loses `or cage` from its accessible name.** At 1280 × 900 the search input's accessible name changes from `Search Rabbit by name, Ear Number, registration, GC number, breed, variety, notes, or cage` to the same name ending `notes`; the visible placeholder stays `Name, Ear Number, reg, breed…`.

**Row words can fix this:** the app's cage gates hold; the row needs to name the hub `Daily Chores` and task-hint changes, the `Bench Mode` description change, the Bench queue, save, working-line and description changes, the Shortcuts Help Bench wording, the full-screen facility board, and the Herd search name loss. No app code change is needed.

**Switch back on:** `cages` was shown with **Test Show** for the active run and returned with **Test Hide** to its default hidden state. Both walk overrides (`cage-cards`, `cages`) were cleared with **Test Hide**; the override key is removed and no sandbox banner remains.

## PART 2 — FOR AI / DEVELOPERS

**Build stamp:** admin-on all-modules audit build (`GITHUB_REPOSITORY=AskKim/A3-5 DEV_PAGES_REPO=AskKim/A3-5 npm run build:audit`) from the branch tree at `3685d6a3` (the `youth-ffa-books` docs commit on top of `origin/main` `cb8c9f775`). `dist/build.json`: entry `assets/index-rDqTtltv.js`, `appVersion` `0.1.0-alpha.4`, `builtAt` `2026-12-30T15:58:42.648Z`, `commit` `3685d6a3`, `dev` false. `dist/hidden-omitted.json`: `omitted` `[]`, `auditBuild` true, `devPreview` true, `stubs` `[]`.

**Mode:** headless Chromium (Playwright) against the local preview on `http://127.0.0.1:3023/`; sample herd onboarding completed (`293 rabbits, 3 breedings, 7 tasks, 1 photo, 13 cages, 8 care logs, 2 shows`); desktop 1280 × 900 and phone 390 × 844. Browser-local overrides used `pedigree.dev.moduleStatusOverrides.v1`: active run `{"cage-cards":"active","cages":"active"}`; hidden run `{"cage-cards":"active"}`; final state `null` (key removed). The main profile used **Test Show** / **Test Hide** on Admin → Hide Module Helper → `The switch`; the final mobile comparison set the same override key directly and cleared it.

**Row source:** `src/app/moduleReferenceTable.ts:576-587`; manifest route-less panel entry at `src/app/contentPluginManifest.ts:113`; shared-code note at `src/app/moduleSharedCode.ts`.

**Source note (not triggered in the sample):** the over-capacity alert was not shown because the sample reports `Over Cap (0)`, `13 pens across 6 sections · 11/16 total occupancy`. The alert is gated by `isAppRouteEnabled('cages')` in `SpeciesAttentionAlerts.tsx:139-158` and `HomeSpeciesCardAlerts.tsx:203-221`; the hub header's over-capacity words are in `SpeciesCagesHeader.tsx:122-127`.

### Numbered walk results

| # | Module | Place checked | Width | Exact words with `cages` active | Exact words after hiding `cages` | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `cages` | Admin → Hide Module Helper → `The switch` | 1280 × 900 and 390 × 844 | **Test Show** → active override; banner `Sandbox preview active (2 overrides) — local to this browser only; source code is unchanged.` | **Test Hide** → hidden override removed; final overrides `null`; no banner. | PASS — switch state; overrides restored. |
| 2 | `cages` | Species hub → `Rabbit Cages & Pens` block | 1280 × 900 and 390 × 844 | `Rabbit Cages & Pens (13)`; `Visual hutch-row board`; `Board`; `Expand`; `Over Cap (0)`; `Open Spots (2)`; `Print All Cage Cards`; pen cards and print/edit buttons. | Entire block absent; no `Board`, `Expand`, `Over Cap`, `Open Spots` or `Print All Cage Cards`; no cage pen cards. | PASS — hub cage block leaves as claimed. |
| 3 | `cages` | Species hub → `Expand` full-screen facility board | 1280 × 900 | `Rabbit Facility Pen & Hutch-Row Board`; `13 pens across 6 sections · 11/16 total occupancy`; `Over Cap`; `Open Spots`; `Print All Cage Cards`. | `Expand` absent; board not reachable. | **FAIL** — unnamed full-screen board loss; `SpeciesDashboardOverlays.tsx:630-660` gates it with `cages` (`SpeciesCagesHeader.tsx:82-90`). |
| 4 | `cages` | Species hub → `Daily Chores` block and task hint | 1280 × 900 and 390 × 844 | `Tasks + Breedings + Cages`; `Tap any checkbox cage-side to mark completed`. | `Tasks + Breedings`; `Tap any checkbox to mark completed`. | **FAIL** — unnamed hub chore and task-hint wording loss (`tasksBlock.tsx:241-244`). |
| 5 | `cages` | Rabbit hub → `Customize` → `Bench Mode` slot | 390 × 844 | `Bench Mode` with `Tasks + Breedings + Cages`. | `Bench Mode` with `Tasks + Breedings`. | **FAIL** — unnamed Customize description loss. |
| 6 | `cages` | Herd list, animal page and editor | 1280 × 900 and 390 × 844 | Herd rows end `· Hutch R-08`; animal page identity has `· Hutch R-08`; editor has `Cage / Pen Location` with `Hutch R-08: 1/2`. | Herd rows have no cage suffix; animal identity has no `Hutch`; editor has no `Cage / Pen Location` or cage select. | PASS — cage fields leave as claimed. |
| 7 | `cages` | Herd search field accessible name | 1280 × 900 | `Search Rabbit by name, Ear Number, registration, GC number, breed, variety, notes, or cage`; visible placeholder `Name, Ear Number, reg, breed…`. | `Search Rabbit by name, Ear Number, registration, GC number, breed, variety, notes`; placeholder unchanged. | **FAIL** — unnamed accessible-name word loss (`HerdFilterBar.tsx`). |
| 8 | `cages` | Bench header, controls and queue | 1280 × 900 and 390 × 844 | `Walk down each cage row and log weights, body condition scores, nail trims, or cage moves with auto-advance.`; `Cage Move`; `Cage / Pen Move`; `Unassigned Animals Only`; `Save & Next Cage`; `Cage Walkthrough Queue (11)`; `Working on Copper Creek Crimson Clover · Hutch R-06 · #1 of 11`. | `Log weights, body condition scores, and nail trims for each animal with auto-advance.`; `All Fields` only; `Save & Next Animal`; `Animal Walkthrough Queue (11)`; `Working on Cinnamon Hollow Ember · #1 of 11`. No `Cage Move`, `Cage / Pen Move` or `Unassigned Animals Only`. | **FAIL** — row names the controls but not the description, queue, save and working-line wording changes (`BenchHeaderSection.tsx:166-170, 343-347`; `BenchQueueList.tsx:53-55`; `BenchEntryCard.tsx:541-551, 742-745`). |
| 9 | `cages` | Shortcuts Help → Bench row | 1280 × 900 | `Bench` — `Fast sequential cage-row entry for weights, BCS, trims & moves`. | `Bench` — `Fast sequential animal entry for weights, BCS & nail trims`. | **FAIL** — unnamed Shortcuts Help wording (`ShortcutsHelpDialog.tsx:59, 90-94`). |
| 10 | `cages` | Home, Settings, Import/Export, Quick-Jump Finder | 1280 × 900 and 390 × 844 | No cage words on Home, Settings or Import/Export; Quick-Jump search `cage` returns `No matches for 'cage'`, `0 matches`. | Same result; no cage words; Quick-Jump still `No matches for 'cage'`, `0 matches`. | PASS — no change. |
| 11 | `cages` | Phone More sheet | 390 × 844 | `More screens`; `Find (quick jump search)`; `All Species`; `Tasks`; `Bench`; `Memo`; `Import`; `Settings`; `Customize bar`; `Reset to default`. No cage entry. | Same sheet and entries; no cage entry. | PASS — no change. |
| 12 | `cages` | Rabbit hub QUICK ACTIONS and `Customize` slots | 1280 × 900 and 390 × 844 | Quick-action buttons `Bench`, `Herd`, `Breeding`, `Tasks`; slots list `Bench`, `Herd`, `Breeding`, `Tasks`; no cage slot entry. | Same quick-action buttons and slot lists; no cage slot entry. | PASS — slot lists unchanged; see row 5 for `Bench Mode` words. |
| 13 | `cages` | Stored cage data after hiding `cages` | 1280 × 900 | Sample data line `13 cages`; stored assignments show as `Hutch R-06` and similar. | Sample data line still `13 cages`; re-showing `cages` restores the same cage cards and assignments. | PASS — stored cages and assignments stay. |

### Why the `cages` row fails

The row says hiding `cages` removes the hub cage block and alert, the animal profile/list/editor cage fields, and the Bench cage walkthrough, row filter and cage move, while Bench runs its animal walkthrough lane and stored cage data stays. Those losses and stays hold. The row leaves out the hub `Daily Chores` line `Tasks + Breedings + Cages` and task hint `Tap any checkbox cage-side to mark completed` changing, the `Bench Mode` slot description changing, the full-screen facility board leaving with the hub block, the Bench description and queue/save/working-line wording changing, the Shortcuts Help Bench description changing, and the Herd search accessible name losing `or cage`. No app code change is needed: the row can name these losses.

**Row words corrected:** the `cages` row now names the `Daily Chores` and `Bench Mode` wording changes, the full-screen `Rabbit Facility Pen & Hutch-Row Board`, the Bench description, queue, save and working-line changes, the Shortcuts Help Bench wording, and the herd search accessible-name loss, while keeping the no-route, hub cage block, animal cage field, Bench lane and stored-data facts (follow-up docs commit).
