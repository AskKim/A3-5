SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — Tap targets and contrast at phone width (2026-12-21)

**Last-Edited Timestamp:** 2026-12-21
**Job:** idle shape 21 from `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`: tap targets and contrast at phone width. Fix row landed after the first walk.
**Base:** fresh `AskKim/A3-5` `origin/main` `294cea41c` plus this CSS/colour row; first walk was on `dffa93d12`. Measure at 390 × 844 with touch emulation on the Rabbit sample workspace, default active theme `Dark · Woodland`; page stamp repo `294cea41c` / page `445d72bd`.
**Outcome:** after the fix row, 112 findings: 112 controls sit closer than 8 px to a neighbour (25 severe under 4 px, 87 tight at 4–7.9 px), 0 text contrast failures and 0 controls under 44 × 44. The first walk had 176 findings: 175 controls too close (85 severe, 90 tight) and 1 contrast failure. Fixed in one CSS/colour row: Tasks Edit/Delete, Species Hub task actions and task-block move buttons, Herd list filters/actions, Breeding Calendar day grid, plus the selected Herd `Doe` label contrast.

## PART 1 — FOR HUMANS

### What changed in this row

- **Selected Herd `Doe` label:** changed from `--workspace-terracotta` to `--workspace-ink` on selected rows. Chosen colour: `--workspace-ink` — `#EFECE4` in dark, `#241E18` in light. On the default dark selected card background `#25382a`, contrast is **10.60:1** (was `#C88265` at 4.09:1). Checked across the four theme presets in light and dark; the minimum is **10.60:1**, above the 4.5:1 floor. The previously failing light Harvest Ochre selected tint (old 4.21:1) is also fixed.
- **Tasks Edit and Delete:** action gap 2 px → 8 px; 10 buttons remain 44 × 44.
- **Species Hub task actions:** `Add … to system calendar`, `Copy app link …` and `Delete task …` gap 2 px → 8 px; the four task-block move buttons gap 0 px → 8 px; all remain 44 × 44.
- **Herd list filters and actions:** toolbar, filter bar and sort/view gaps 2–5 px → at least 8 px (including `Species:` to Search); every control remains at least 44 × 44.
- **Breeding Calendar day grid:** 0–1 px gaps → 8 px vertically and horizontally; day buttons remain 44 × 44; phone modal/panel padding adjusted so 7 columns fit at 390 wide with no horizontal scroll.
- **Animal profile:** the same Herd phone top offset raises `Species:` to `Back` from 5 px to 8 px; 4 findings → 3.
- **Scope:** CSS and colour only. No behaviour change, no new screen, `src/App.tsx` untouched.

### What counts in this walk

- **Too small:** width or height under 44 CSS px.
- **Too close:** clear gap under 8 px between distinct controls. **Severe** is under 4 px; **tight** is 4–7.9 px.
- **Fails contrast:** ordinary text under 4.5:1, large text under 3:1 (24 px or more, or 18.66 px or more bold), and icons or placeholders under 3:1. Colours are the computed sRGB colours placed over their ancestor backgrounds.
- Fixed bottom navigation tabs (78 × 55 px, flush) and the fixed header are excluded from spacing. Modal backgrounds and duplicate desktop/mobile controls are excluded. A control is counted once per screen state.

### Count by screen

| Screen or state | Too close | Severe (<4 px) | Tight (4–7.9 px) | Contrast failures | Under 44 × 44 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Home | 5 | 0 | 5 | 0 | 0 |
| Herd list | **0** | 0 | 0 | 0 | 0 |
| Species Hub (Dashboard) | **14** | 4 | 10 | 0 | 0 |
| Memo Pad | 25 | 2 | 23 | 0 | 0 |
| Import/Export | 4 | 2 | 2 | 0 | 0 |
| Settings (closed) | 0 | 0 | 0 | 0 | 0 |
| Settings (all six sections open) | 9 | 0 | 9 | 0 | 0 |
| Animal profile | **3** | 0 | 3 | 0 | 0 |
| Bench | 24 | 11 | 13 | 0 | 0 |
| E-Legs | 0 | 0 | 0 | 0 | 0 |
| Breeding Record | 3 | 0 | 3 | 0 | 0 |
| Pedigree | 8 | 6 | 2 | 0 | 0 |
| Tasks | **0** | 0 | 0 | 0 | 0 |
| Shows & Events | 4 | 0 | 4 | 0 | 0 |
| Add Rabbit dialog | 3 | 0 | 3 | 0 | 0 |
| Edit Animal dialog | 3 | 0 | 3 | 0 | 0 |
| Outcome modal | 0 | 0 | 0 | 0 | 0 |
| Certificate preview | 7 | 0 | 7 | 0 | 0 |
| Breeding Calendar | **0** | 0 | 0 | 0 | 0 |
| **Total (19 states)** | **112** | **25** | **87** | **0** | **0** |
| Herd — one Doe selected (contrast check) | not counted again | — | — | **0** | 0 |

The 14 states with no style change keep their first-walk counts under the same rules. The changed states (Herd, Species Hub, Tasks, Animal profile, Breeding Calendar) and the selected-Doe state were measured again on fresh main `294cea41c`.

### Contrast at the plain readable level

The one contrast failure from the first walk is fixed:

| Screen and state | Text / control | What it does | Size | Foreground on background | Ratio | Floor |
| --- | --- | --- | --- | --- | ---: | ---: |
| Herd — selected Doe row | `Doe` | Sex/role label on the selected Doe card (`Cinnamon Hollow Ember`, `NZR-104`) | 12 px, weight 500 | `#EFECE4` (`--workspace-ink`) on `#25382A` | **10.60:1** | 4.5:1 |

Chosen colour: `--workspace-ink`. All four theme presets in light and dark pass on the selected card; the lowest is 10.60:1 in dark default. All other visible text, placeholder text and SVG icons passed on the other 18 states and on the rest of the selected-Doe state. No contrast failure remains.

### Controls under 44 × 44

None. Every measured control on all 19 states and the selected-Doe state is at least 44 px wide and 44 px high. The Breeding Calendar day buttons are now 44 × 44 px and sit 8 px apart.

### Every control too close to its neighbour (remaining)

The five task titles used in the Tasks and Species Hub rows below are:

1. `Expected Kindling Check & Kit Count: Copper Creek Crimson Clover (× Copper Creek Firestorm)`
2. `Pre-Kindling Health & Bedding Check: Copper Creek Crimson Clover`
3. `Rebreed Readiness Check: Copper Creek Crimson Clover`
4. `Remove & Clean Nestbox: Copper Creek Crimson Clover (× Copper Creek Firestorm)`
5. `Wean Kits: Copper Creek Crimson Clover (× Copper Creek Firestorm)`

Width × height is in CSS pixels. Closest gap is the smallest clear gap to any other control.

| Screen | Control and what it does | Size (w × h px) | Closest gap (px) | Class |
| --- | --- | --- | ---: | --- |
| Home | `Do Tasks` — opens Tasks | 66.3 × 44 | 6 | Tight |
| Home | `Clear Alert` — clears the task alert | 77 × 44 | 6 | Tight |
| Home | `Ignore Permanently` — dismisses the task alert forever | 123.6 × 44 | 6 | Tight |
| Home | `Open Memo Pad` — opens the Memo Pad | 105.7 × 44 | 4 | Tight |
| Home | `Close Rabbit memo reminder` — closes the memo reminder | 44 × 44 | 4 | Tight |
| Species Hub | `List` — switches task block to list view | 52.7 × 44 | 0 | Severe |
| Species Hub | `Gantt` — switches task block to Gantt view | 64.4 × 44 | 0 | Severe |
| Species Hub | `Open (5)` — filters open tasks | 70.2 × 44 | 0 | Severe |
| Species Hub | `Done (2)` — filters done tasks | 68.1 × 44 | 0 | Severe |
| Species Hub | `Rabbit Herd 293 (11 active)` — stat tile, opens Herd | 174 × 45 | 4 | Tight |
| Species Hub | `Kindlings 2 active` — stat tile, opens kindlings | 174 × 45 | 4 | Tight |
| Species Hub | `Open Tasks 5` — stat tile, opens Tasks | 174 × 44 | 4 | Tight |
| Species Hub | `Shows 1` — stat tile, opens Shows | 174 × 44 | 4 | Tight |
| Species Hub | `Edit pairing Copper Creek Crimson Clover × Copper Creek Firestorm` — edits pairing | 73 × 44 | 6 | Tight |
| Species Hub | `Edit pairing Copper Creek Crimson Clover × Copper Creek Firestorm in the pairing logger` — opens pairing in pairing logger | 324 × 114 | 6 | Tight |
| Species Hub | `Edit pairing Copper Creek Rabbitry Ember Cross × Copper Creek Rabbitry Regent` — edits pairing | 73 × 44 | 6 | Tight |
| Species Hub | `Edit pairing Copper Creek Rabbitry Ember Cross × Copper Creek Rabbitry Regent in the pairing logger` — opens pairing in pairing logger | 324 × 114 | 6 | Tight |
| Species Hub | `Record Kindling` — records a kindling | 131.3 × 44 | 6 | Tight |
| Species Hub | `Mark expected kindling as missed or false` — marks expected kindling missed or false | 120.3 × 44 | 6 | Tight |
| Animal profile | `Back` — returns to the Herd list | 86 × 44 | 4 | Tight |
| Animal profile | `Move to Archived` — moves animal to Archived | 139.2 × 44 | 4 | Tight |
| Animal profile | `Move Species` — moves animal to another species | 120.4 × 44 | 4 | Tight |
| Bench | Queue animal `1 Cinnamon Hollow Ember (NZR-104)` — selects queue animal | 330 × 86.5 | 0 | Severe |
| Bench | Queue animal `2 Copper Creek Blaze (NZR-302)` — selects queue animal | 330 × 58 | 0 | Severe |
| Bench | Queue animal `3 Copper Creek Crimson Clover (NZR-202)` — selects queue animal | 330 × 82.5 | 0 | Severe |
| Bench | Queue animal `4 Copper Creek Firestorm (NZR-201)` — selects queue animal | 330 × 58 | 0 | Severe |
| Bench | Queue animal `5 Copper Creek Rabbitry Cinder Cross (NZR-406)` — selects queue animal | 330 × 116.5 | 0 | Severe |
| Bench | Queue animal `6 Copper Creek Rabbitry Ember Cross (NZR-405)` — selects queue animal | 330 × 116.5 | 0 | Severe |
| Bench | Queue animal `7 Copper Creek Rabbitry Ivy (NZR-407)` — selects queue animal | 330 × 82.5 | 0 | Severe |
| Bench | Queue animal `8 Copper Creek Rabbitry Onyx (NZR-408)` — selects queue animal | 330 × 82.5 | 0 | Severe |
| Bench | Queue animal `9 Copper Creek Rabbitry Regent (NZR-403)` — selects queue animal | 330 × 82.5 | 0 | Severe |
| Bench | Queue animal `10 Copper Creek Rabbitry Tansy (NZR-404)` — selects queue animal | 330 × 82.5 | 0 | Severe |
| Bench | Queue animal `11 Copper Creek Ruby Rose (NZR-301)` — selects queue animal | 330 × 57 | 0 | Severe |
| Bench | `All Fields` — shows all scoring fields | 74.7 × 44 | 6 | Tight |
| Bench | `Weights` — filters scoring fields to weights | 73.9 × 44 | 6 | Tight |
| Bench | `BCS` — filters scoring fields to body condition score | 51.4 × 44 | 6 | Tight |
| Bench | `Nail Trim` — filters scoring fields to nail trim | 73.7 × 44 | 6 | Tight |
| Bench | BCS number buttons `1`, `2`, `3`, `4`, `5`, `6`, `7`, `8`, `9` — 9 buttons, sets BCS score | each 54.4 × 44 | 6 | Tight |
| Memo Pad | `Write` — switches to write view | 75 × 44 | 0 | Severe |
| Memo Pad | `Formatted View` — switches to formatted view | 136.7 × 44 | 0 | Severe |
| Memo Pad | `Bold`, `Italic`, `Heading`, `Bullet List`, `Checklist Item`, `Insert Date` — 6 formatting/insert buttons | each 44 × 44 | 4 | Tight |
| Memo Pad | `Toggle emoji buttons` — shows/hides emoji row | 71.8 × 44 | 4 | Tight |
| Memo Pad | `Insert Attention emoji`, `Insert Care / Meds emoji`, `Insert Cattle emoji`, `Insert Done emoji`, `Insert Favorite emoji`, `Insert Feed / Hay emoji`, `Insert Goat emoji`, `Insert Health Check emoji`, `Insert Livestock emoji`, `Insert Notes emoji`, `Insert Pig emoji`, `Insert Rabbit emoji`, `Insert Sheep emoji`, `Insert Star emoji`, `Insert Weight emoji`, `Insert Workspace emoji` — 16 emoji buttons, inserts that emoji | each 44 × 44 | 4–5.7 | Tight |
| Breeding Record | `Sire (Buck)` — selects sire | 316 × 44 | 6 | Tight |
| Breeding Record | `Dam (Doe)` — selects dam | 316 × 44 | 6 | Tight |
| Breeding Record | `Or type a new name` — opens manual parent name entry | 127.7 × 44 | 6 | Tight |
| Pedigree | `3 Gen` — sets 3-generation view | 53.5 × 44 | 0 | Severe |
| Pedigree | `4 Gen` — sets 4-generation view | 53.9 × 44 | 0 | Severe |
| Pedigree | `5 Gen` — sets 5-generation view | 53.6 × 44 | 0 | Severe |
| Pedigree | `6 Gen` — sets 6-generation view | 53.4 × 44 | 0 | Severe |
| Pedigree | `7 Gen` — sets 7-generation view | 52.8 × 44 | 0 | Severe |
| Pedigree | `8 Gen` — sets 8-generation view | 53.8 × 44 | 0 | Severe |
| Pedigree | `Dim Unique` — dims duplicate ancestors | 87.4 × 44 | 6 | Tight |
| Pedigree | `ARBA Reg` — toggles ARBA registration marks | 79.6 × 44 | 6 | Tight |
| Shows & Events | `Entry Form` — opens entry form | 89.7 × 44 | 4 | Tight |
| Shows & Events | `Remark Cards` — opens remark cards | 108.1 × 44 | 4 | Tight |
| Shows & Events | `Results` — opens results | 69.6 × 44 | 4 | Tight |
| Shows & Events | `Remove Pacific Northwest ARBA All-Breed Show` — removes the show | 75.1 × 44 | 4 | Tight |
| Add Rabbit dialog | `Buck`, `Doe`, `Unknown` — 3 sex buttons, sets sex | each 100.7 × 44 | 6 | Tight |
| Edit Animal dialog | `Buck`, `Doe`, `Unknown` — 3 sex buttons, sets sex | each 100.7 × 44 | 6 | Tight |
| Certificate preview | `Zoom out preview` — zooms preview out | 44 × 44 | 4 | Tight |
| Certificate preview | `36%` — current zoom control | 44 × 44 | 4 | Tight |
| Certificate preview | `Zoom in preview` — zooms preview in | 44 × 44 | 4 | Tight |
| Certificate preview | `Share HTML File` — shares certificate HTML file | 137.2 × 44 | 6 | Tight |
| Certificate preview | `Save HTML File` — saves certificate HTML file | 132 × 44 | 6 | Tight |
| Certificate preview | `Save PDF` — saves certificate PDF | 101.7 × 44 | 6 | Tight |
| Certificate preview | `Print` — prints certificate | 76.9 × 44 | 6 | Tight |
| Import/Export | `Default Species (Pick from list or type custom)` — selects or types default species | 316 × 44 | 0 | Severe |
| Import/Export | `Open species list` — opens default species list | 44 × 44 | 0 | Severe |
| Import/Export | `Restore` — restores the indexed backup | 85.2 × 44 | 6 | Tight |
| Import/Export | `Delete IndexedDB rolling backup 2026-12-21T08:38:07.529Z` — deletes that rolling backup | 44 × 44 | 6 | Tight |
| Settings (all sections open) | `At scheduled task time`, `15 minutes before`, `30 minutes before`, `1 hour before`, `2 hours before`, `1 day before`, `2 days before` — 7 reminder time checkboxes | each 144 × 44 | 6 | Tight |
| Settings (all sections open) | `5 Gen` — sets default pedigree generations | 76.5 × 44 | 6 | Tight |
| Settings (all sections open) | `6 Gen` — sets default pedigree generations | 76.5 × 44 | 6 | Tight |

Herd list, Tasks, Breeding Calendar, E-Legs, Settings closed and the Outcome modal have no spacing, size or contrast findings.

### Worst remaining five

1. **Bench queue rows:** 11 animal queue buttons at 330 × 57–116.5 px with 0 px gaps. Every row touches the next.
2. **Species Hub task view tabs:** `List`, `Gantt`, `Open (5)` and `Done (2)` touch at 0 px.
3. **Memo Pad view tabs:** `Write` and `Formatted View` touch at 0 px; formatting and emoji buttons sit at 4 px.
4. **Pedigree generation buttons:** `3 Gen` through `8 Gen` touch at 0 px.
5. **Import/Export default species:** `Default Species (Pick from list or type custom)` and `Open species list` touch at 0 px.

The fixed four worst groups from the first walk (Tasks Edit/Delete, Species Hub task actions, Herd list filters/actions, Breeding Calendar day grid) are now at 8 px or more.

## PART 2 — FOR AI / DEVELOPERS

**Method:** headless Chromium on the dev server. Every call set CDP device metrics to 390 × 844, 2× DPR, mobile, and touch emulation (`pointer: coarse`, 5 touch points). Clicks were driven by exact visible text or `aria-label`; waits covered data loads. Controls were limited to visible rendered buttons, links, inputs, selects, checkboxes and comboboxes; modal checks were limited to `[role="dialog"][aria-modal="true"]`; fixed bottom nav/header and hidden or clipped duplicates were excluded. Rectangles came from `getBoundingClientRect()` at the 390 px width. Closest gap is the minimum clear distance to any other visible control; severe is gap below 4 px, tight is 4–7.9 px, and 8 px is the reporting cut-off. Contrast used computed sRGB foreground and background composited up the ancestor chain (including `oklch`/`oklab` values resolved to sRGB), with floors matching `scripts/verify-contrast.ts` (`TEXT_MIN` 4.5, `NON_TEXT_MIN` 3), checking visible text nodes, placeholders and SVG icons. Counts are unique affected controls per state; repetitions across states are not deduplicated except that the Tasks Add Task form is not counted twice. The selected-Doe state was measured for contrast and its bulk bar was not added to the spacing totals.

**States walked:** Home, Herd list, Species Hub (Dashboard), Memo Pad, Import/Export, Settings closed, Settings with all six sections open, Animal profile, Bench, E-Legs, Breeding Record, Pedigree, Tasks, Shows & Events, Add Rabbit dialog, Edit Animal dialog, Outcome modal, Certificate preview, Breeding Calendar, plus Herd with one Doe selected. Sample data: Rabbit workspace with 293 animals, 327 records, 1 species, 3 breedings, 7 tasks, 1 photo and 1 show. No data was saved; one checkbox was selected transiently and cleared.

**Relevant source named in the diff and checks:** `src/components/herd/HerdListCard.tsx`, `src/components/TasksScreen.tsx`, `src/components/speciesDashboard/TaskRowChrome.tsx`, `src/components/SpeciesHubBlocks.tsx`, `src/components/HerdScreen.tsx`, `src/components/calendar/MonthGrid.tsx`, `src/components/breeding/BreedingCalendarModal.tsx`, `src/components/BreedingCalendarPanel.tsx`. `src/App.tsx` was not touched. No behaviour, test, copy, gate, ceiling or prompt changed.

**Contrast check:** resolved theme tokens via `resolveThemeCssVariables` from `src/domain/themePalette.ts` for Original Woodland, Heritage Red, Harvest Meadow & Ochre and Homestead Espresso & Sage in light and dark, over the selected row tint; `--workspace-ink` is at least 10.60:1 and `--workspace-terracotta` failed at 4.09:1 dark default and 4.21:1 light Harvest Ochre.

**Checks at landing:** `npm run verify:gates`, `npm run lint`, `npm run verify:bundle-budget`, plus `npm run knowledge:write`, `npm run verify:knowledge-base`, `npm run audit:docs`, `npm run verify:agent-doc-links`, `npm run verify:live-docs`, `npm run verify:landing-tree`, `npm run check:doc-claims` and `git diff --check`. Bundle budgets passed for both directions: dev preview 134 entries / 4957 KiB precache and 1216 KiB boot, keeper 127 entries / 4604 KiB precache and 1212 KiB boot. The 390 wide measurement was repeated on fresh main `294cea41c`.

**Not checked:** a physical phone, screen reader, landscape phone orientation, hidden modules, other species or custom data, custom user themes beyond the four presets (token contrast was computed for the four presets in both modes), and physical printing. Full test suite was not run separately; `verify:gates` ran its gate set.

- 2026-12-21 — Rechecked by Buffy on fresh `origin/main` `8b1788ce5`: built app at 390 × 844, default dark theme; the selected Herd `Doe` label measures `#EFECE4` on `#25372A` = **10.73:1** (page states 10.60:1), and the old `#C88265` pair is 4.08:1 on the stated `#25382A` (page states 4.09:1, 4.21:1 on light Harvest Ochre matches). Every current pair passes its floor; no colour change was needed. Worst ratio measured: **10.73:1**.
