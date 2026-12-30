SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

**Last-Edited Timestamp:** 2026-12-30

# MODULE-CHART-CALENDAR — Calendar row says the screen has no door, but hiding it removes several doors and words

**Status:** FIXED — the `calendar` row words in `src/app/moduleReferenceTable.ts` now name the five word losses and no longer claim there is no door in the app (commit `38ceff5d1`, merged as `d23ff0ffe`, 2026-12-30).

## PART 1 — FOR HUMANS

Module-chart walk on the admin-on build from `origin/main` `37508e53b` (the `e-legs` close-out lands as `2fd7bfe39`; the build uses the status-line commit `29e96ddb`). No app code, test, or gate changed.

**Row tested, in Admin → Hide Module Helper → Module reference:**

> `calendar` — `Hidden by Kim’s decision of 2026-12-14: Calendar stays off for now, and it has no door in the app, so switching it on alone opens a screen nobody can reach until that door is built. Hides the Calendar screen and its screen chunk; show, task and breeding records stay, and the breeding calendar in Breeding keeps its own month grid.`

`calendar` ships hidden by default and its screen is build-stubbed, so the walk used the all-modules audit build with dev preview on (`GITHUB_REPOSITORY=AskKim/A3-5 DEV_PAGES_REPO=AskKim/A3-5 npm run build:audit`), like the `e-legs` walk, then switched `calendar` with **Test Show** and **Test Hide**.

**Result: FAIL.** The row's “it has no door in the app” is contradicted at both widths, and one Settings help word changes.

- **Phone More sheet has a `Calendar` entry**, which opens the Calendar screen (`/calendar/`). Seen at 390 × 844: `More screens / Find (quick jump search) / All Species / Tasks / Calendar / Bench / Memo / Import / Settings / Customize bar / Reset to default`. After hiding `calendar`, the `Calendar` entry leaves. The row says there is no door.
- **Phone bottom-bar Customize offers `Calendar` in every slot** at 390 × 844: `Slot 1 / All Species / Dashboard / Herd / Breeding / Pedigree / Tasks / Calendar / Bench / Memo / Import / Settings` (same list in Slots 2–4). It leaves when `calendar` is hidden.
- **Rabbit hub QUICK ACTIONS → `Customize` offers `Calendar` in every slot** at 1280 × 900: `Slot 1 / Bench / Herd / Breeding / Pedigree / Tasks / Memo / Calendar` (same in Slots 2–4). It leaves when `calendar` is hidden, so a keeper can pin Calendar as a hub quick-action door.
- **Quick-Jump Finder shows a `Calendar` screen result** at 1280 × 900: searching `calendar` shows `Calendar / Open screen / SCREEN / 1 match`. When hidden it shows `No matches for 'calendar'. Try an ear #, name, or screen.` with `0 matches`.
- **Shortcuts Help (`?`) loses the words `calendar sync`** in the Settings shortcut row at 1280 × 900: `App preferences, calendar sync, appearance & diagnostics` becomes `App preferences, appearance & diagnostics`. The row does not name this.

**What goes that the row covers:** the Calendar screen (`Calendar — Rabbit`; `Shows and entry deadlines, open tasks, and breedings, on one month. Reading only — each record is changed on its own screen.`; `Back to Home`; `December 2026`; `Today`; `Month`; `Agenda`; `Moon Phases`; `Holidays`; `Events: 6`; `Shows: 1`; `Tasks: 3`; `Due: 0`; filters `Shows`, `Tasks`, `Breedings`; and its events such as `Show: Pacific Northwest ARBA All-Breed Show` and `Bred: Copper Creek Crimson Clover × Copper Creek Firestorm`), seen at 1280 × 900 and 390 × 844. Its route is unreachable when hidden; a direct `/calendar/` load shows the static `This page is not here` page.

**What stays:** the Breeding calendar keeps its own month grid exactly (`Breeding Calendar — Rabbit`; `Rabbit Breeding & Moon Calendar`; `Track bred dates, due dates, kindlings, weaning targets, tasks, shows, offline moon phases & seasonal holidays.`; `Month Events: 5`; `Due: 0`; `Kindlings: 1`; `Tasks: 3`; `Wean targets: 0`; `Bred: 1`) at 1280 × 900. Show, task, and breeding records stay: Home still shows `Species 1`, `Gestations 1`, `Open Tasks 5`; the hub sample line still reads `293 rabbits, 3 breedings, 7 tasks, 1 photo, 13 cages, 8 care logs, 2 shows`. Top nav and the desktop Menu have no `Calendar` entry before or after; they contain no `Calendar` words.

**Switch back on:** `calendar` returned with **Test Show** after the walk and has no saved override after the final **Test Hide**; the row reads `calendar Content Hidden — Test Show`, no sandbox banner.

## PART 2 — FOR AI / DEVELOPERS

**Build stamp:** admin-on all-modules audit build (`GITHUB_REPOSITORY=AskKim/A3-5 DEV_PAGES_REPO=AskKim/A3-5 npm run build:audit`) from `origin/main` `29e96ddb` (the status-line commit; app code same as `37508e53b`). `dist/build.json`: entry `assets/index-_TQ3l5zH.js`, `appVersion` `0.1.0-alpha.4`, `builtAt` `2026-12-30T11:28:19.091Z`, `commit` `29e96ddb`, `dev` false. `dist/hidden-omitted.json`: `omitted` `[]`, `auditBuild` true, `devPreview` true, `stubs` `[]`.

**Mode:** headless Chromium (Playwright) against the local preview on `http://127.0.0.1:3023/`; sample herd onboarding completed (`293 rabbits, 3 breedings, 7 tasks, 1 photo, 13 cages, 8 care logs, 2 shows`); desktop 1280 × 900 and phone 390 × 844. Switch state was checked in Admin → Hide Module Helper → `The switch`: `calendar Content Hidden — Test Show` → **Test Show** → `calendar Content Active — sandbox — Test Hide` (banner `Sandbox preview active (1 override) — local to this browser only; source code is unchanged.`) → **Test Hide** → `calendar Content Hidden — Test Show`, no banner. Active and hidden surfaces were recorded with the same browser-local override key (`pedigree.dev.moduleStatusOverrides.v1`).

**Row source:** `src/app/moduleReferenceTable.ts:510-520`; the exact `hideNote` is at line 519.

### Numbered walk results

| # | Module | Place checked | Width | Exact words with `calendar` active | Exact words after hiding `calendar` | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `calendar` | Admin → Hide Module Helper → `The switch` | 1280 × 900 | Row `calendar Content Active — sandbox — Test Hide`; banner `Sandbox preview active (1 override) — local to this browser only; source code is unchanged.` | Row `calendar Content Hidden — Test Show`; overrides cleared; no banner. | PASS — switch state. |
| 2 | `calendar` | Phone More sheet | 390 × 844 | `More screens`; `Find (quick jump search)`; `All Species`; `Tasks`; `Calendar`; `Bench`; `Memo`; `Import`; `Settings`; `Customize bar`; `Reset to default`. | `More screens`; `Find (quick jump search)`; `All Species`; `Tasks`; `Bench`; `Memo`; `Import`; `Settings`; `Customize bar`; `Reset to default`; no `Calendar`. | **FAIL** — a door exists, contradicting “no door in the app”. `MobileBottomNavEnhanced.tsx:67` filters `ROUTES.calendar` through `isAppRouteEnabled`. |
| 3 | `calendar` | Phone More → `Customize bar` | 390 × 844 | `Pick which enabled screens stay pinned to the bottom bar...`; each of Slots 1–4 lists `All Species`, `Dashboard`, `Herd`, `Breeding`, `Pedigree`, `Tasks`, `Calendar`, `Bench`, `Memo`, `Import`, `Settings`. | Each slot list omits `Calendar`. | **FAIL** — unnamed door option. |
| 4 | `calendar` | Rabbit hub QUICK ACTIONS → `Customize` | 1280 × 900 | `Slot 1`–`Slot 4` each list `Bench`, `Herd`, `Breeding`, `Pedigree`, `Tasks`, `Memo`, `Calendar`. | Each slot list omits `Calendar`: `Bench`, `Herd`, `Breeding`, `Pedigree`, `Tasks`, `Memo`. | **FAIL** — unnamed door option. `QuickActionThumbBar.tsx` filters `ALL_DASHBOARD_QUICK_ACTIONS` through `isAppRouteEnabled`. |
| 5 | `calendar` | Quick-Jump Finder (`/` or Ctrl+K) | 1280 × 900 | Search `calendar` shows `Calendar` / `Open screen` / `SCREEN`; `1 result shown`; `1 match`. | Search `calendar` shows `No matches for 'calendar'. Try an ear #, name, or screen.`; `0 matches`. | **FAIL** — unnamed door. `quickJump/shared.ts:25` has the calendar screen keywords. |
| 6 | `calendar` | Shortcuts Help (`?` or footer `Shortcuts (?)`) | 1280 × 900 | Settings row: `Settings` / `App preferences, calendar sync, appearance & diagnostics` / `S`. | Settings row: `Settings` / `App preferences, appearance & diagnostics` / `S`. | **FAIL** — unnamed keeper-facing word loss (`calendar sync`). `ShortcutsHelpDialog.tsx:102`. |
| 7 | `calendar` | Calendar screen (`/calendar/`, opened from the phone More `Calendar` entry) | 390 × 844 and 1280 × 900 | Header `Calendar — Rabbit`; description `Shows and entry deadlines, open tasks, and breedings, on one month. Reading only — each record is changed on its own screen.`; `Back to Home`; `December 2026`; `Today`; `Month`; `Agenda`; `Moon Phases`; `Holidays`; `Events: 6`; `Shows: 1`; `Tasks: 3`; `Due: 0`; filters `Shows`, `Tasks`, `Breedings`; grid events `Bred: Copper Creek Crimson Clover × Copper Creek Firestorm`, `Show: Pacific Northwest ARBA All-Breed Show`. | No door opens the screen in-app; a direct `/calendar/` load shows `This page is not here`. | PASS — the screen leaves as claimed. |
| 8 | `calendar` | Breeding Record → `Breeding Calendar` dialog | 1280 × 900 | `Breeding Calendar — Rabbit`; `Rabbit Breeding & Moon Calendar`; `Track bred dates, due dates, kindlings, weaning targets, tasks, shows, offline moon phases & seasonal holidays.`; `Month Events: 5`; `Due: 0`; `Kindlings: 1`; `Tasks: 3`; `Wean targets: 0`; `Bred: 1`. | Same heading, intro and counts; `Month Events: 5`, `Due: 0`, `Kindlings: 1`, `Tasks: 3`, `Wean targets: 0`, `Bred: 1`. | PASS — the breeding calendar keeps its own month grid. |
| 9 | `calendar` | Home counts and hub sample line | 1280 × 900 and 390 × 844 | `Species 1`; `Gestations 1`; `Open Tasks 5`; hub sample line `293 rabbits, 3 breedings, 7 tasks, 1 photo, 13 cages, 8 care logs, 2 shows`; hub card `1 upcoming · 2 recorded for Rabbit`. | Same counts and sample line; no record removed. | PASS — show, task and breeding records stay. |
| 10 | `calendar` | Top nav and desktop Menu | 1280 × 900 | `All Species`, `Dashboard`, `Herd`, `Bench`, `Breeding Record`, `Pedigree`, `Memo Pad`, `More`; Menu `Settings`, `Developer`, `Import / Export`, `Admin`, `Memo Pad`, `Refresh app`, `Search (coming soon)`, `Documentation (coming soon)`. No `Calendar` entry before or after. | Same top nav and Menu; no `Calendar`. | PASS / no change. |

### Why the `calendar` row fails

The row says `calendar` “has no door in the app, so switching it on alone opens a screen nobody can reach until that door is built.” In this build the screen is reachable from three doors: the phone More sheet `Calendar` entry (`MobileBottomNavEnhanced.tsx:67`), the hub QUICK ACTIONS `Customize` picker (`QuickActionThumbBar.tsx`), and Quick-Jump Finder (`quickJump/shared.ts:25`); the phone bottom-bar `Customize bar` also offers `Calendar`. Hiding `calendar` removes all of them, and also changes the Shortcuts Help Settings row from `App preferences, calendar sync, appearance & diagnostics` to `App preferences, appearance & diagnostics` (`ShortcutsHelpDialog.tsx:102`). The screen removal, breeding-calendar claim, and record-stay claim hold.

**Row words corrected:** the `calendar` row now names the doors that leave with the module — the phone More `Calendar` entry, the phone `Customize bar` and hub `QUICK ACTIONS` → `Customize` `Calendar` options, the Quick-Jump `Calendar` result, and the Shortcuts Help `calendar sync` words — and says the screen returns when the door is built (follow-up docs commit).
