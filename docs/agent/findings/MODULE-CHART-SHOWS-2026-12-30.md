SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

**Last-Edited Timestamp:** 2026-12-30

# MODULE-CHART-SHOWS — Shows & Events row says the hub card keeps its counts, but the whole card leaves

**Status:** FIXED — row words corrected in commit `ff24a44e1`, merged as `2fa0f27b4` (2026-12-30). Only the row words were fixed; the app itself was not changed.

## PART 1 — FOR HUMANS

Shape 69 module-chart walk on the admin-on build from `origin/main` `7c9dec03f`. No app code, test, or gate changed.

**Row tested, in Admin → Hide Module Helper → Module reference:**

> `shows` — `Hidden by Kim’s ruling (2026-12-13): Shows goes out of sight and returns later with legs and judges. Hides the Shows & Events screen and its screen chunk, the "Open Shows & Events" button on the species hub card (the card keeps its upcoming and recorded counts), and the show columns and metrics in the Male and Female reports; show records stay and the judge notebook in judge is unaffected.`

`shows` ships hidden in this build (`MODULE_STATUS` inherits `hidden` from the manifest). To see what hiding it removes, the switch walk first pressed **Test Show** for `shows` (row `shows Content Active — sandbox — Test Hide`, banner `Sandbox preview active (1 override) — local to this browser only; source code is unchanged.`), recorded the surfaces at 1280 × 900 and 390 × 844, then pressed **Test Hide** (row returned to `shows Content Hidden — Test Show`, override cleared, no banner).

**Result: FAIL.** The row has one direct contradiction and omits several keeper-facing removals.

- **The row says the species hub card keeps its upcoming and recorded counts.** When `shows` is hidden, the whole `Shows & Events` card leaves: the heading, the `1 upcoming · 2 recorded for Rabbit` line, and the `Open Shows & Events` button all go. Only the button was named; the card and its counts do not stay. Seen at 1280 × 900 and 390 × 844.
- The row does not name the Species Hub pulse-strip **`Shows`** tile (`Shows` / `1`), which leaves at both widths.
- The row does not name the hub block-mode label change: `Tasks + Shows + Breedings` became `Tasks + Breedings` at both widths.
- The row does not name the phone More sheet **`Shows`** entry, which leaves at 390 × 844.
- The row does not name the Tasks screen **`Show Season Kickoff`** seasonal checklist, which leaves the Seasonal Checklists menu.
- The row does not name the animal-page care-journal changes: heading `Weights, Show Legs & Care Journal (1 entry)` becomes `Weights & Care Journal (1 entry)`; the `Show / Leg` care-log type leaves; the `Earned Official Show Leg (+1 leg)` button and `3 legs now` note leave.
- The row does not name the animal editor field **`Show Legs Won`**, which leaves (and `Grand Champion #`, gated in source).
- The row does not name the Breeding Calendar losses: `Shows: 1` and `Entry deadlines: 0` counts leave, `Month Events: 6` becomes `5`, the selected-day sentence drops `, or shows`, and show events leave the calendar.

**What stays that the row does not mention:** the animal profile still shows `Show Legs / GC`, `3 legs`, `Grand Champion GC-NZR-201 (3 legs)`, and the `Show Honors, GC Progress & E-Leg Certificates` block with `Shows: 2 · Awards: BOB · BOV`, `100% toward 3-leg GC`, and both show entries. The hub sample line still reads `... 2 shows`, and the Breeding Calendar intro sentence still says `tasks, shows, offline moon phases`. That matches “show records stay”; the row does not name the profile honors block that remains visible.

**Not seen by eye:** `reports` and `judge` also ship hidden in this build, so the Male/Female report show columns and the judge notebook could not be opened without bringing a second module on. Source for the report claim is `useReportsScreen.ts:129` and `reportGenerators.ts:139-145`; no `shows` gate touches the judge notebook.

**Switch back on:** `shows` returned with **Test Show** after the walk and has no saved override after the final **Test Hide**; the row reads `shows Content Hidden — Test Show`, no sandbox banner. Show records did not change: profile showed the same `Shows: 2 · Awards: BOB · BOV` after hiding, and all surfaces returned with Test Show.

## PART 2 — FOR AI / DEVELOPERS

**Build stamp:** admin-on dev-preview build (`GITHUB_REPOSITORY=AskKim/A3-5 DEV_PAGES_REPO=AskKim/A3-5 npm run build`) from `origin/main` `7c9dec03f`. `dist/build.json`: entry `assets/index-DwRbmVbc.js`, `appVersion` `0.1.0-alpha.4`, `builtAt` `2026-12-30T09:44:05.045Z`, `commit` `7c9dec03`, `dev` false. Admin menu item `Admin` was present.

**Mode:** Cloud browser on the chat preview hostname `https://pv-156372fd3acb-agent37-c7e3b5fc-de4a-49c9-92fa-beb5667ebbe4.freebuff.site/`; sample herd onboarding completed (`293 rabbits, 3 breedings, 7 tasks, 1 photo, 13 cages, 8 care logs, 2 shows`); desktop 1280 × 900 and phone 390 × 844. Switch used: Admin → Hide Module Helper → `The switch` → row `shows Content Hidden — Test Show` → **Test Show** → row `shows Content Active — sandbox — Test Hide` → **Test Hide**. No other module was switched.

**Row source:** `src/app/moduleReferenceTable.ts:489-498`; the exact `hideNote` is at line 497.

### Numbered walk results

| # | Module | Place checked | Width | Exact words with `shows` active | Exact words after hiding `shows` | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `shows` | Species Hub pulse strip | 1280 × 900 and 390 × 844 | Button `Shows` / `1` in the metric strip. | Tile absent; hub contains no `Shows` tile. | **FAIL** — unnamed removal. |
| 2 | `shows` | Species Hub `Shows & Events` card | 1280 × 900 and 390 × 844 | `Shows & Events` / `#3` / `1 upcoming · 2 recorded for Rabbit` / button `Open Shows & Events`. | Whole card absent: no heading, no `1 upcoming · 2 recorded for Rabbit`, no `Open Shows & Events`. | **FAIL** — contradicts “the card keeps its upcoming and recorded counts”. `otherBlocks.tsx:245-249` returns `null` for the block. |
| 3 | `shows` | Species Hub block-mode labels (`Rabbit Hub Modules`) | 1280 × 900 and 390 × 844 | `Daily Chores` / `Tasks + Breedings`; `Show Season` / `Tasks + Shows + Breedings`; `Minimal` / `Tasks only`. | `Daily Chores` / `Tasks + Breedings`; `Show Season` / `Tasks + Breedings`; `Minimal` / `Tasks only`. | **FAIL** — unnamed removal of `Shows` from the mode label. |
| 4 | `shows` | Top nav, hamburger menu, Home, phone bottom bar | 1280 × 900 and 390 × 844 | Top nav: `All Species`, `Dashboard`, `Herd`, `Bench`, `Breeding Record`, `Pedigree`, `Memo Pad`. Menu: `Settings`, `Developer`, `Import / Export`, `Admin`, `Memo Pad`, `Refresh app`, `Search (coming soon)`, `Documentation (coming soon)`. Home: no show words. Phone bottom bar: `Dashboard`, `Herd`, `Breeding`, `Pedigree`, `More`. | Same top nav, menu, Home and phone bottom bar; no `Shows` entry before or after. | PASS / no change. |
| 5 | `shows` | Phone More sheet | 390 × 844 | `More screens`; `Find (quick jump search)`; `All Species`; `Tasks`; `Shows`; `Bench`; `Memo`; `Import`; `Settings`; `Customize bar`; `Reset to default`. | `More screens`; `Find (quick jump search)`; `All Species`; `Tasks`; `Bench`; `Memo`; `Import`; `Settings`; `Customize bar`; `Reset to default`; no `Shows`. | **FAIL** — unnamed removal. |
| 6 | `shows` | Shows & Events route `/shows/` | 1280 × 900 (with `shows` hidden) | Row claims the screen and its chunk leave. | Opening `/shows/` shows page title `This page is not here`, main empty; no Shows & Events screen. | PASS — screen gone as claimed. |
| 7 | `shows` | Tasks → `Seasonal Checklists` menu | 1280 × 900 | `Choose a seasonal barn checklist to preview`; `Winter Freeze Prep`; `Summer Heat Prep`; `Show Season Kickoff`; `Spring Sanitize`. | `Choose a seasonal barn checklist to preview`; `Winter Freeze Prep`; `Summer Heat Prep`; `Spring Sanitize`; no `Show Season Kickoff`. | **FAIL** — unnamed removal. `TasksScreen.tsx:185-190` filters `show-season`. |
| 8 | `shows` | Herd → animal profile (`Copper Creek Firestorm`) care journal | 1280 × 900 | Heading `Weights, Show Legs & Care Journal (1 entry)`; care type select offers `Show / Leg`; button `Earned Official Show Leg (+1 leg)`, `3 legs now`, note `Saves the leg now as its own entry. Save Entry saves the form; leaving this alone adds no leg.` | Heading `Weights & Care Journal (1 entry)`; care type select options `Weight Check`, `Palpation`, `Ultrasound`, `Health / Vet`, `Health Score / BCS`, `Grooming & Hoof`, `Journal Note` (no `Show / Leg`); no `Earned Official Show Leg (+1 leg)`, no `3 legs now`. | **FAIL** — unnamed removals. `HerdCareJournal.tsx:222-231,425-456`. |
| 9 | `shows` | Herd → animal profile (`Copper Creek Firestorm`) show honors | 1280 × 900 | `Show Legs / GC`; `3 legs`; `Grand Champion GC-NZR-201 (3 legs)`; `Show Honors, GC Progress & E-Leg Certificates`; `Shows: 2 · Awards: BOB · BOV`; `100% toward 3-leg GC`; entries `Pacific Northwest ARBA All-Breed Show · ARBA · Jan 17, 2027 · County Fairgrounds Pavilion` and `· Dec 9, 2026`, `+1 leg`. | Same show honors and entry lines stayed; `Judge: Sample ARBA Judge — Best of breed on type and shoulder.` stayed. | **Observation** — stays by design (ungated, `AnimalProfileShows.tsx` comment); row says records stay but does not name the honors block that remains. |
| 10 | `shows` | Herd → animal profile → `Edit` dialog | 1280 × 900 | Field label `Show Legs Won` present. | Field label `Show Legs Won` absent (`AnimalEditorBasicFields.tsx:154`); `Grand Champion #` under More details is gated the same way in source (`AnimalEditorDetailsFields.tsx:180`). | **FAIL** — unnamed removal of `Show Legs Won`. |
| 11 | `shows` | Breeding Record → `Breeding Calendar` dialog | 1280 × 900 | `Month Events: 6`; `Bred: 1`; `Shows: 1`; `Entry deadlines: 0`; selected-date line `No rabbit breeding events, tasks, or shows are scheduled on this date. Pick another date, or log a pairing or add a task with a date to fill the day.`; show events on the grid. | `Month Events: 5`; `Bred: 1`; no `Shows:` count, no `Entry deadlines:` count; selected-date line `No rabbit breeding events or tasks are scheduled on this date. Pick another date, or log a pairing or add a task with a date to fill the day.`; no show events on the grid. Intro still says `tasks, shows, offline moon phases & seasonal holidays.` | **FAIL** — unnamed removals; intro word `shows` stays. `useBreedingCalendarPanel.ts:152-153`, `BreedingCalendarPanelPart2.tsx:51-59`, `BreedingCalendarPanelPart4.tsx:123`. |
| 12 | `shows` | Restore / switch state | 1280 × 900 | Row `shows Content Active — sandbox — Test Hide`; banner `Sandbox preview active (1 override)`. | After Test Hide: row `shows Content Hidden — Test Show`; overrides `null`; no banner. Records intact: profile still `Shows: 2 · Awards: BOB · BOV`; hub sample line still `... 2 shows`; hub preset label `Show Season` and `Show Health Watch` unchanged. | PASS — records stay and the app is back to built state. |

### Why the `shows` row fails

The row says hiding `shows` removes the `Open Shows & Events` button **and the hub card keeps its upcoming and recorded counts**. In this build the whole card is gated at `src/components/speciesHubBlocks/otherBlocks.tsx:245-249` (`if (!isAppRouteEnabled('shows')) return null;`), so the heading, the counts, and the button all leave. The row also omits the pulse-strip `Shows` tile (`SpeciesPulseStrip.tsx:157-169`), the `Tasks + Shows + Breedings` label change, the phone More `Shows` entry, the `Show Season Kickoff` seasonal pack, the care-journal Show Leg controls, the animal-editor `Show Legs Won` field, and the Breeding Calendar show count/deadline/cell changes. Show records do stay: the animal profile still shows `Shows: 2 · Awards: BOB · BOV` while `shows` is hidden, and the sample-data line still counts `2 shows`.

**Row words corrected:** the `shows` row now names these removals and keeps the records-stay and honors-block wording (follow-up docs commit).
