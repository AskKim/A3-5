SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# WALK-CALENDAR-1 — Calendar screen keeper walk at 390 × 844 touch and 1280 × 900 — 2026-12-22

**Last-Edited Timestamp:** 2026-12-22
**Job:** `WALK-CALENDAR-1`, a keeper walk of the Calendar screen on `AskKim/A3-5` current `main` at 390 × 844 touch and 1280 × 900. The keeper is three weeks into rabbit keeping with a sample Rabbit workspace and opens Calendar to see the month's shows, open tasks and breedings.
**Preview commit walked:** `origin/main` `ee1965293` on 2026-12-22. **Keeper build:** `npm run build` (base `/`), `build.json` commit `ee196529`, entry `assets/index-DEVjrvPG.js`, `builtAt 2026-12-22T10:33:54.076Z`, served on the chat preview host at `https://pv-dd1896676ede-agent37-3ace9913-8136-40c2-a1aa-768733ec5c3b.freebuff.site/` (port 3001, `vite preview`). **Screen-walk build:** `npm run build:audit` (all modules present, base `/`) on the same commit, entry `assets/index-ChNeYa9c.js`, `builtAt 2026-12-22T10:37:13.937Z`, with the browser-local module override `{"calendar":"active"}` in `pedigree.dev.moduleStatusOverrides.v1` so the otherwise hidden Calendar screen could open. After-fix checks used the same audit build rebuilt from the fix tree, entry `assets/index-OCM1SnI7.js`, `builtAt 2026-12-22T10:43:49.439Z`.
**Why the audit build:** the keeper build omits `CalendarScreen` (`hidden-omitted.json` lists id `calendar`), `MODULE_STATUS.calendar` is `hidden`, and `docs/agent/state/MODULE_KEEP_OFF.md` records that Calendar stays off by Kim's decision and has no door in the app. On the keeper build `/calendar/` and `?route=calendar` both land on Home with `That link needs a screen this app does not include. It opens on the home screen instead.` The Calendar screen itself was therefore walked in the audit build with the override on, on the same seeded workspace.
**Workspace used:** the Rabbit sample workspace loaded through Getting Started (`Explore with a sample herd`, `Finish setup`): `327 records across 1 species`, Rabbit. December 2026 holds 6 events: `Show: Pacific Northwest ARBA All-Breed Show` (Dec 1), `Palpation Check: Copper Creek Crimson Clover (× Copper Creek Firestorm)` (Dec 7), `Kindling: Copper Creek Rabbitry Ember Cross × Copper Creek Rabbitry Regent` (Dec 10, 5 live, 1 stillborn), `Pre-Kindling Health & Bedding Check: Copper Creek Crimson Clover` (Dec 20), `Place Nestbox: Copper Creek Crimson Clover (× Copper Creek Firestorm)` (Dec 21, with `Winter Solstice`), and `Due (Kindling): Copper Creek Crimson Clover × Copper Creek Firestorm` (Dec 24, `Gestation 31d · Kindling check and kit count`). `Due: 1`, `Shows: 1`, `Tasks: 3`. The entry deadline for the January show sits on Jan 1, 2027.
**Screenshots:** `docs/agent/findings/walk-calendar-1-2026-12-22/`.
**Commits:** fix 1 `a97413e54` (code, test and regenerated `KNOWLEDGE_BASE.md`), landed in merge `a06b36e65`; this findings page, screenshots, README row and wire entry in a later docs landing.

## Before and after at a glance

| # | Before | After |
| --- | --- | --- |
| 0 | ![390 keeper build: /calendar/ lands on Home with the screen-not-included notice](walk-calendar-1-2026-12-22/before-keeper-390-calendar-not-in-build.webp) | Calendar stays off in the keeper build by owner decision; see Needs the owner. |
| 1 | ![390: January 2027 opens with the Selected date panel on Jan 1 but no day cell pressed](walk-calendar-1-2026-12-22/audit-390-calendar-next-month.webp) | ![390: January 2027 opens with Jan 1 pressed and the Selected date panel on Jan 1](walk-calendar-1-2026-12-22/after-390-calendar-next-month.webp) |
| 1 | ![1280: December grid and Selected date panel](walk-calendar-1-2026-12-22/audit-1280-calendar-dec.webp) | ![1280: January 2027 with Jan 1 pressed and its events in the panel](walk-calendar-1-2026-12-22/after-1280-calendar-next-month.webp) |

## PART 1 — FOR HUMANS

### Findings

| # | Finding | Where seen | Evidence | Status |
| --- | --- | --- | --- | --- |
| 1 | **CALENDAR-HIDDEN-1** — The keeper build does not include the Calendar screen, and there is no door to it when the module is switched on. Opening `/calendar/` or `?route=calendar` lands on Home with `That link needs a screen this app does not include. It opens on the home screen instead.` This matches the recorded owner decision in `MODULE_KEEP_OFF.md`, so it was not changed. | Keeper build, 390 | `before-keeper-390-calendar-not-in-build.webp`; `dist/hidden-omitted.json` names `calendar`; `contentPluginManifest.ts` sets `defaultStatus: 'hidden'` | **Owner decision** — needs the owner; not changed. |
| 2 | **CALENDAR-MONTH-SELECTION** — Pressing `Next month` moved the month to January 2027, but the selection stayed on a December date. The `Selected date` panel fell back to `Jan 1, 2027`, while the grid pressed no day (`aria-pressed` true count 0). A keeper saw a date in the panel that no cell highlighted. | Audit build, 390 and 1280 | Before: `audit-390-calendar-next-month.webp`; after: `after-390-calendar-next-month.webp`, `after-1280-calendar-next-month.webp` | **Fixed** in `a97413e54`, landed in `a06b36e65`. Seen in browser at 390 and 1280. |
| 3 | **CALENDAR-LONG-HOLIDAY-WRAP** — Long holiday labels break mid-word in the 44 px phone cells. `Juneteenth` in June 2027 wraps as `Juneteent` / `h` inside a 40 px chip at 8 px text. Other long holiday names (`Summer Solstice`, `Thanksgiving`, `Presidents' Day`) can wrap the same way. The selected-day panel shows the full holiday name. | Audit build, 390, June 2027 | `audit-390-calendar-juneteenth-cell.webp`, `audit-390-calendar-empty-month.webp` | **Owner call** — needs shorter phone labels or a chip design decision; not changed. |
| 4 | **CALENDAR-SHORT-LABELS** — On the phone cell, `Pre-Kindling Health & Bedding Check` (Dec 20) shows as `Kindling`, because the short-label rule matches `/kindl/i` before `/health|check/i`; `Palpation Check` shows as `Palp`. A novice may read `Kindling` as the kindling event itself, not a task to do before it. | Audit build, 390, December 2026 | `audit-390-calendar-dec-full.webp`; title attribute on Dec 20 cell is `Pre-Kindling Health & Bedding Check: Copper Creek Crimson Clover` | **Owner call** — wording choice; not changed. |
| 5 | **CALENDAR-COUNT-CHIPS** — The counts `Events: 6`, `Shows: 1`, `Tasks: 3`, `Due: 1` are styled as outline pills beside the real toggle buttons but are static `<span>` elements, not controls. There is no legend for the event chip colours or short words. | Audit build, 390 and 1280 | `audit-390-calendar-dec-full.webp`, `audit-1280-calendar-dec.webp` | **Owner call** — decide whether these are plain counts or filters; not changed. |
| 6 | **CALENDAR-EMPTY-MONTH-WORDS** — In March–June 2027 (0 events) the Month view keeps the day panel on its first day and says `Nothing dated for Rabbit on this day…`; only Agenda says `Nothing dated in June 2027 for Rabbit. Add a show, task, or breeding to put it on the calendar.` | Audit build, 390, June 2027 | `audit-390-calendar-empty-month.webp`, `audit-390-calendar-empty-agenda.webp` | **Owner call** — wording; not changed. |

### What changed

- **Fix 1 — month navigation selects a day in the new month.** `src/components/CalendarScreen.tsx`: `todayMonthKey` and a `moveMonth(delta)` helper set the month and set the selected date to today when the target is the current month, otherwise to the first day (`<month>-01`). `Previous month` and `Next month` call it. A new test in `src/components/__tests__/calendarScreen.render.test.tsx` first failed (1 failed / 6 passed), then passed (7/7): after `Next month` exactly one day cell is pressed, its `aria-description` is the first day of the new month, and the `Selected date` panel heading is that date. Pressing `Previous month` back to December 2026 presses today, Dec 22, again.

### What I saw in the browser

- **Keeper build, 390:** `/calendar/` landed on Home with the notice about a screen this app does not include. The keeper has no Calendar door on Home, All Species or Dashboard.
- **Audit build, 390 touch, December 2026:** Calendar heading `Calendar — Rabbit`, subtitle `Shows and entry deadlines, open tasks, and breedings, on one month. Reading only — each record is changed on its own screen.`, `December 2026`, `Today`, `Month` / `Agenda`, `Moon Phases`, `Holidays`, counts `Events: 6`, `Shows: 1`, `Tasks: 3`, `Due: 1`. Grid cells are 44 px wide, 68–70 px tall; page width 380 / 380; 49 visible buttons, 0 under 44 × 44 px under touch emulation. No sideways scroll and no overlapping cells.
- **Tapping a day with a due event:** tapping Dec 24 pressed that cell and the `Selected date` panel reads `Dec 24, 2026`, `🌕 Full Moon ★`, `Due (Kindling): Copper Creek Crimson Clover × Copper Creek Firestorm`, `Gestation 31d · Kindling check and kit count`. At 390 the panel sits below the fold after the tap, so the keeper scrolls down to read it; at 1280 the panel is beside the grid. Tapping Dec 22 shows `Nothing dated for Rabbit on this day. Add a show, task, or breeding to put it on the calendar.`
- **Agenda view:** six rows in date order for December 2026: Dec 1 show, Dec 7 palpation check, Dec 10 kindling (`5 live, 1 stillborn`), Dec 20 pre-kindling health and bedding check, Dec 21 nestbox task, Dec 24 due kindling. Each row shows the readable date, title and subtitle.
- **Toggles:** `Moon Phases` off removes the moon emoji from the grid and the `Full Moon` line from the day panel; `Holidays` off removes `Winter Solstice` and the other holiday chips. Both switch back on cleanly.
- **Empty month:** June 2027 shows `Events: 0`, `Shows: 0`, `Tasks: 0`, `Due: 0`; holiday chips still show on the grid; the day panel shows `Jun 1, 2027`, `🌘 Waning Crescent` and the day's `Nothing dated…` sentence. Agenda shows the month-empty sentence quoted in finding 6.
- **1280, December 2026:** grid 809 × 528 px, day cells 108 × 92 px, page 1270 / 1270, panel beside the grid; chip text such as `Show: Pacific Northwest ARBA…` is clipped with an ellipsis at two lines and the full text is in the chip's `title` and the selected-day panel. No sideways scroll or overlapping cells.
- **Console:** 0 warnings, 0 errors and 0 page errors in the audit-build runs.
- **After fix 1:** at 390 and 1280, `Next month` to January 2027 presses `2027-01-01` and the panel reads `Jan 1, 2027`, `🌗 Last Quarter`, `New Year's Day`, `Entry Deadline: Pacific Northwest ARBA All-Breed Show`; `Previous month` returns to December 2026 with `2026-12-22` pressed and the panel on `Dec 22, 2026`. Page width stays 380 / 380 at 390 and 1270 / 1270 at 1280.

### Needs the owner — decisions, not changed

1. **Calendar is off in the keeper build.** It stays `hidden` by the recorded decision and has no door even when switched on. Decide whether to bring Calendar back, add a door first, or keep it off.
2. **Phone short labels:** `Kindling` on a pre-kindling health check and `Palp` for a palpation check; decide whether these shortenings are clear to a novice or need different words.
3. **Long holiday labels** break mid-word in 44 px cells (`Juneteenth` → `Juneteent` / `h`); decide whether to shorten phone holiday labels or change the chip.
4. **Count pills** look like filter chips but do nothing, and there is no colour or short-word legend; decide whether to make them filters, restyle them as plain counts, or add a legend.
5. **Empty month in Month view** only says `Nothing dated for Rabbit on this day…`; decide whether the day panel should name the month when the whole month is empty.

## PART 2 — FOR AI / DEVELOPERS

**Scope:** Calendar screen only (`src/components/CalendarScreen.tsx` and its test). No change to boot-locked files (`src/main.tsx`, `src/App.tsx`, `index.html`), `prompts/master_system_prompt.md`, rule pages, memory ceilings, budgets, deploy files, module status, keep-off list, `AskKim/Pedigree`, or the folders `export/`, `import/`, `upload/` and `old/`. No budget or ceiling was raised. One fix landed through the Merge Train.

**Code anchors:**
- `src/components/CalendarScreen.tsx`: `todayMonthKey`, `moveMonth(delta)` (uses `shiftMonthKey`, picks `today` when the target month is today's month, else `<month>-01`); `Previous month` and `Next month` buttons call `moveMonth(-1)` and `moveMonth(1)`.
- `src/components/__tests__/calendarScreen.render.test.tsx`: imports `formatReadableDate`; new test `highlights the first day of the new month and shows it in the day panel` computes the next month with `Date.UTC`, clicks `Next month`, expects exactly one day cell with `aria-pressed="true"` and `aria-description` equal to the next month's first day, and expects the `Selected day` panel heading to be `formatReadableDate(nextFirst)`.

**Reproduction of before state (audit build `assets/index-ChNeYa9c.js`, Rabbit sample workspace, 390 touch):**
- Finding 2: clicked `Next month` from December 2026. Month label read `January 2027`; the `Selected day` panel read `Jan 1, 2027`; `Array.from(document.querySelectorAll('button[aria-description]')).filter(b => b.getAttribute('aria-pressed') === 'true')` was empty. Screenshot `audit-390-calendar-next-month.webp`.
- Finding 3: navigated to June 2027 (six `Next month` clicks). Cell `button[aria-description="2027-06-19"]` is 44 × 52 px; its holiday chip is 40 × 26 px, 8 px font, `Juneteenth` wrapped inside 38 px content width. Screenshot `audit-390-calendar-juneteenth-cell.webp`.

**After state (audit build `assets/index-OCM1SnI7.js`, same workspace and viewports):**
- 390 and 1280: `Next month` from December 2026 gives month `January 2027`, pressed day `["2027-01-01"]`, panel `SELECTED DATE / Jan 1, 2027 / 🌗 Last Quarter / New Year's Day / Entry Deadline: Pacific Northwest ARBA All-Breed Show`; `Previous month` returns to `December 2026`, pressed day `["2026-12-22"]`, panel `Dec 22, 2026`. Screenshots `after-390-calendar-next-month.webp`, `after-1280-calendar-next-month.webp`. Page widths 380 / 380 and 1270 / 1270.

**Checks:**
- Focused test `src/components/__tests__/calendarScreen.render.test.tsx`: red first (1 failed / 6 passed), then 7 / 7 passed.
- `npx tsc --noEmit` PASS; `npx oxlint --config .oxlintrc.json` on the two changed files PASS (0 warnings, 0 errors); `npm run build:audit` PASS; `node prompts/preflight/uni/scripts/gen-preflight.mjs --check` PASS; `npm run verify:landing-tree` PASS before the queue push.
- Branch `queue-1797936282000-a97413e54` (commit `a97413e54`) landed as merge `a06b36e65`, confirmed by `git merge-base --is-ancestor` against `origin/main`.
- `verify:coverage` not run locally (CI-owned).

**Limits:** the keeper build does not ship Calendar, so keeper-facing screen evidence comes from the audit build on the same commit with the browser-local `calendar: active` override; the keeper-build evidence is the Home landing notice. One workspace (the Rabbit sample herd) was walked; a workspace with no events and a custom species was not seeded because June 2027 in the sample herd already shows zero events. The 390 screenshots use Chromium with `Emulation.setTouchEmulationEnabled` so the `(hover: none)` 44 px rule applies.
