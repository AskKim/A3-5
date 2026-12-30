SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

**Last-Edited Timestamp:** 2026-12-30

# MODULE-CHART-2 — Memo row leaves a dead Memo button on All Species Home

**Status:** FIXED — commit `32611fb15`, merged as `9252c03a0` (2026-12-30).

## PART 1 — FOR HUMANS

Shape 68 follow-chart walk on the admin-on build from `origin/main` `adda0bc07d29f39ee50dfe4b4887c50afa4de8c3`. No app code, test, or gate changed.

**Modules hidden, one at a time, through Admin → Hide Module Helper → The switch → Test Hide:** `memo`, `herd`, `breeding`. Each was restored with `Reset Sandbox Overrides` before the next was hidden. No module was left hidden.

**Result: `herd` PASS, `breeding` PASS, `memo` FAIL.**

### `memo` — Species memo

Row hideNote:

> `Route id — hiding it removes the memo screen, its dashboard cards, and the home-panel reminder that opens it. The change lands at the next build.`

Expected dependents before hiding: top nav `Memo Pad`; hamburger menu `Memo Pad`; phone More sheet `Memo`; Home All Species species card `Memo` button and memo reminder; Species Hub `Memo Pad` card; `/memo/` route.

What left with the module: top nav `Memo Pad`, menu `Memo Pad`, phone More `Memo`, and the Species Hub `Memo Pad` card all left. Opening `/memo/` landed at `/` (`My Workspace — All Species`). Settings had no memo entry before or after. No Home memo reminder was showing before or after because no memo text was saved.

**Defect kept:** the Home All Species species card still showed the `Memo` button (aria-label `Open Rabbit memo pad`) after `memo` was hidden. Clicking it did nothing: the URL stayed `/` and the screen stayed `My Workspace — All Species`, with no memo editor and no message. A dependent stayed visible and led nowhere.

**Source:** `src/components/home/HomeSpeciesCard.tsx:128-136` renders the `Memo` button without an `isAppRouteEnabled('memo')` guard. `HomeSpeciesScreen.tsx:205-214` suppresses the memo reminder alert when `memo` is hidden, but the button is not suppressed.

**Switch back on:** `Reset Sandbox Overrides` cleared the override. The `memo` row returned to `memo Content Active — Test Hide`, the sandbox banner left, and the top nav `Memo Pad`, menu `Memo Pad`, phone More `Memo`, and hub `Memo Pad` card returned. The Home `Memo` button opened `/memo/`. The app was as it was.

### `herd` — Herd Registry

Row hideNote:

> `Route id — hiding it removes the registry and every card that links to it. The change lands at the next build.`

Expected dependents before hiding: top nav `Herd`; phone bottom bar `Herd`; Species Hub `QUICK ACTIONS` `Herd`, the `Rabbit Herd 293 (11 active)` card, and the `Open Herd` quick-tour step; `/herd/` route. The menu, Settings and phone More sheet had no `Herd` entry before or after.

What left with the module: top nav `Herd` and phone bottom bar `Herd` left. Species Hub `QUICK ACTIONS` went from `Customize`, `Bench`, `Herd`, `Breeding`, `Tasks` to `Customize`, `Bench`, `Breeding`, `Tasks`, `Pedigree`. The `Rabbit Herd 293 (11 active)` card left, and the quick tour changed from `Open Herd` to `Walk the barn with Bench` / `Try Bench`. No `Herd` words were left on the hub. Opening `/herd/` landed at `/`. Home was unchanged (it had no `Herd` dependent). PASS.

**Switch back on:** `Reset Sandbox Overrides` cleared the override. The `herd` row returned to `herd Content Active — Test Hide`; top nav `Herd`, phone bottom bar `Herd`, the hub `Herd` quick action and `Rabbit Herd` card returned; `/herd/` opened the Herd screen again.

### `breeding` — Breeding lab

Row hideNote:

> `Route id — also removed from the dashboard quick actions. The change lands at the next build.`

Expected dependents before hiding: top nav `Breeding Record`; phone bottom bar `Breeding`; Home summary `Gestations 1`, `1 DOE DUE SOON`, `View Breeding`, and Week Ahead breeding counts; Species Hub `QUICK ACTIONS` `Breeding`, the `Kindlings 2 active` card, the `Upcoming Kindlings & Breeding Record` block with `Open Breeding Record`, and the `Tasks + Breedings` hub block wording; `/breeding/` route. The menu, Settings and phone More sheet had no `Breeding` entry before or after.

What left with the module: top nav `Breeding Record` and phone bottom bar `Breeding` left. Home summary lost `Gestations 1` (left `Species 1`, `Open Tasks 5`, `Startup Home`). Home alerts lost `1 DOE DUE SOON` and `View Breeding`; `1 DUE / OVERDUE TASK`, `Tasks →`, and the task row stayed because Tasks stayed active. Week Ahead changed from `1 overdue · 0 today · 1 upcoming` to `Clear` / `Nothing in the next 7 days. Expand for Next 14 Days.`; the breeding-linked tasks and breedings are filtered when breeding is hidden (`HomeWeekAheadAgenda.tsx` comment and lines 66-80). Species Hub `QUICK ACTIONS` lost `Breeding` (now `Customize`, `Bench`, `Herd`, `Tasks`, `Pedigree`); the `Kindlings 2 active` card, the `Upcoming Kindlings & Breeding Record` block, and `Open Breeding Record` left; hub block labels changed from `Daily Chores` / `Tasks + Breedings` and `Show Season` / `Tasks + Breedings` to `Tasks only`. The sample-data line still said `3 breedings` because the records stayed. Opening `/breeding/` landed at `/`. PASS.

**Switch back on:** `Reset Sandbox Overrides` cleared the override. The `breeding` row returned to `breeding Content Active — Test Hide`; `Gestations 1`, `1 DOE DUE SOON`, `View Breeding`, the Week Ahead count, top nav `Breeding Record`, phone bottom bar `Breeding`, the hub `Breeding` quick action, `Kindlings` card and `Open Breeding Record` block returned; `/breeding/` opened the Breeding Record screen again.

## PART 2 — FOR AI / DEVELOPERS

**Build stamp:** admin-on dev-preview build (`GITHUB_REPOSITORY=AskKim/A3-5 DEV_PAGES_REPO=AskKim/A3-5 npm run build`) from `origin/main` `adda0bc07d29f39ee50dfe4b4887c50afa4de8c3`. `dist/build.json`: entry `assets/index-CdkUngwY.js`, `appVersion` `0.1.0-alpha.4`, `builtAt` `2026-12-30T08:39:26.545Z`, `commit` `adda0bc0`, `dev` false. Admin menu item `Admin` was present.

**Mode:** Cloud browser on the chat preview hostname `https://pv-ed4127ff97ba-agent37-316edef3-efc5-4ea1-be43-223e18cbcf77.freebuff.site/`; sample herd onboarding completed (`293 rabbits, 3 breedings, 7 tasks`); desktop 1280 × 900 and phone 390 × 844. Switch used: Admin → Hide Module Helper → `The switch` → row `memo` / `herd` / `breeding` `Content Active — Test Hide` → `Test Hide`. Banner after each hide: `Sandbox preview active (1 override) — local to this browser only; source code is unchanged.` Restore used `Reset Sandbox Overrides`; each row returned to `Content Active — Test Hide` with no override and no banner.

**Row source:** `src/app/adminModuleReference.ts` — `memo` at lines 470-479, `herd` at 363-372, `breeding` at 385-394.

### Numbered walk results

| # | Module | Place checked | Exact words before hiding | Exact words after hiding | Verdict |
| --- | --- | --- | --- | --- | --- |
| 1 | `memo` | Top nav and hamburger menu (1280 × 900) | Nav: `All Species`, `Dashboard`, `Herd`, `Bench`, `Breeding Record`, `Pedigree`, `Memo Pad`. Menu: `Settings`, `Developer`, `Import / Export`, `Admin`, `Memo Pad`, `Refresh app`, `Search (coming soon)`, `Documentation (coming soon)`. | Nav: `All Species`, `Dashboard`, `Herd`, `Bench`, `Breeding Record`, `Pedigree`; no `Memo Pad`. Menu: `Settings`, `Developer`, `Import / Export`, `Admin`, `Refresh app`, `Search (coming soon)`, `Documentation (coming soon)`; no `Memo Pad`. | PASS — both left. |
| 2 | `memo` | Home All Species species card | `Species (1)`; `Rabbit`; `Open Hub`; `Memo` button (aria-label `Open Rabbit memo pad`). | Same card still showed `Memo` (aria-label `Open Rabbit memo pad`). Clicking it stayed at `/` with `My Workspace — All Species`; no memo screen, no message. | **FAIL** — dead control stayed behind. |
| 3 | `memo` | Species Hub and `/memo/` route | Hub had `Memo Pad` / `Open the permanent Memo Pad` card. `/memo/` opened the memo screen. | No `Memo Pad` card; `hubMemoCount` 0 memo lines in hub main. `/memo/` landed at `/` (`My Workspace — All Species`). | PASS — card and route left. |
| 4 | `memo` | Settings and phone More sheet (390 × 844) | Settings had no memo entry. More sheet: `Find (quick jump search)`, `All Species`, `Tasks`, `Bench`, `Memo`, `Import`, `Settings`, `Customize bar`, `Reset to default`. | Settings had no memo entry (only `Memory` words). More sheet: `Find (quick jump search)`, `All Species`, `Tasks`, `Bench`, `Import`, `Settings`, `Customize bar`, `Reset to default`; no `Memo`. | PASS — More `Memo` left. |
| 5 | `memo` | Restore `Reset Sandbox Overrides` | — | Row `memo Content Active — Test Hide`, no banner. Nav and menu `Memo Pad`, More `Memo`, hub `Memo Pad` card returned. Home `Memo` button opened `/memo/`. | PASS — app restored. |
| 6 | `herd` | Top nav, phone bottom bar, menu, Settings, phone More sheet | Nav: `All Species`, `Dashboard`, `Herd`, `Bench`, `Breeding Record`, `Pedigree`, `Memo Pad`. Phone bottom bar: `Dashboard`, `Herd`, `Breeding`, `Pedigree`, `More (current screen inside)`. Menu, Settings, More sheet had no `Herd`. | Nav: `All Species`, `Dashboard`, `Bench`, `Breeding Record`, `Pedigree`, `Memo Pad`; no `Herd`. Phone bottom bar: `Dashboard`, `Breeding`, `Pedigree`, `All Species`, `More`; no `Herd`. Menu, Settings, More sheet unchanged with no `Herd`. | PASS — nav and phone bar left. |
| 7 | `herd` | Home, Species Hub, `/herd/` route | Home had no `Herd`. Hub `QUICK ACTIONS`: `Customize`, `Bench`, `Herd`, `Breeding`, `Tasks`; card `Rabbit Herd` / `293 (11 active)`; tour step `Open Herd`. `/herd/` opened `Herd`. | Home unchanged. Hub `QUICK ACTIONS`: `Customize`, `Bench`, `Breeding`, `Tasks`, `Pedigree`; no `Rabbit Herd` card; tour step `Walk the barn with Bench` / `Try Bench`. No `Herd` lines in hub main. `/herd/` landed at `/`. | PASS — hub dependents and route left. |
| 8 | `herd` | Restore `Reset Sandbox Overrides` | — | Row `herd Content Active — Test Hide`, no banner. Nav `Herd`, phone bar `Herd`, hub `Herd` quick action and `Rabbit Herd` card returned; `/herd/` opened `Herd`. | PASS — app restored. |
| 9 | `breeding` | Top nav, phone bottom bar, menu, Settings, phone More sheet | Nav included `Breeding Record`; phone bottom bar included `Breeding`. Menu, Settings, More sheet had no `Breeding`. | Nav: `All Species`, `Dashboard`, `Herd`, `Bench`, `Pedigree`, `Memo Pad`; no `Breeding Record`. Phone bottom bar: `Dashboard`, `Herd`, `Pedigree`, `All Species`, `More`; no `Breeding`. Menu, Settings, More sheet unchanged with no `Breeding`. | PASS — nav and phone bar left. |
| 10 | `breeding` | Home summary, alerts, Week Ahead | Summary: `Species 1`, `Gestations 1`, `Open Tasks 5`, `Startup Home`. Alerts: `1 DOE DUE SOON` / `Copper Creek Crimson Clover — Due in 2 days` / `View Breeding`, and `1 DUE / OVERDUE TASK` / `Tasks →`. Week Ahead: `1 overdue · 0 today · 1 upcoming`. | Summary: `Species 1`, `Open Tasks 5`, `Startup Home`; no `Gestations`. Alerts: `1 DUE / OVERDUE TASK` / `Tasks →` stayed; no `1 DOE DUE SOON`, no `View Breeding`. Week Ahead: `Clear` / `Nothing in the next 7 days. Expand for Next 14 Days.` | PASS — breeding summary, alert and agenda items left. |
| 11 | `breeding` | Species Hub and `/breeding/` route | `QUICK ACTIONS`: `Customize`, `Bench`, `Herd`, `Breeding`, `Tasks`. Cards `Kindlings` / `2 active`, block `Upcoming Kindlings & Breeding Record` with `Open Breeding Record`. Hub labels: `Daily Chores` / `Tasks + Breedings`, `Show Season` / `Tasks + Breedings`. `/breeding/` opened `Breeding Record`. | `QUICK ACTIONS`: `Customize`, `Bench`, `Herd`, `Tasks`, `Pedigree`. No `Kindlings` card, no `Upcoming Kindlings & Breeding Record`, no `Open Breeding Record`. Labels: `Daily Chores` / `Tasks only`, `Show Season` / `Tasks only`. Sample line still `3 breedings`. `/breeding/` landed at `/`. | PASS — hub dependents and route left. |
| 12 | `breeding` | Restore `Reset Sandbox Overrides` | — | Row `breeding Content Active — Test Hide`, no banner. `Gestations 1`, `1 DOE DUE SOON`, `View Breeding`, Week Ahead count, nav and phone bar `Breeding`, hub `Breeding` quick action, `Kindlings` card and `Open Breeding Record` block returned; `/breeding/` opened `Breeding Record`. | PASS — app restored. |

### Why the `memo` row fails

The row says hiding `memo` removes the memo screen, its dashboard cards, and the home-panel reminder. The screen, hub card, top nav, menu, More sheet entry, and `/memo/` route do leave, and the reminder alert is suppressed in `HomeSpeciesScreen.tsx:205-214`. But the All Species Home species card still renders the separate `Memo` button (`HomeSpeciesCard.tsx:128-136`) without a `memo` guard. With `memo` hidden, that button stays visible and clicking it calls `onOpenSpecies(sp.name, 'memo')`, which the hidden route sends back to `/`: a dead control. The row needs the button removed (gate it on `isAppRouteEnabled('memo')` like the other memo doors), or the chart row must name the button. No other dependent stayed behind for `herd` or `breeding`.
