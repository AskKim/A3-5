SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — Tap targets and contrast at phone width (2026-12-21)

**Last-Edited Timestamp:** 2026-12-21
**Job:** idle shape 21 from `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`: tap targets and contrast at phone width. Done when every control a thumb would miss is named with its size.
**Base:** fresh `AskKim/A3-5` `origin/main` `dffa93d12` (newest `main` at measurement).
**Running app:** dev build on the Rabbit sample workspace, 390 × 844 with touch emulation, default active theme `Dark · Woodland`; page stamp repo `dffa93d12` / page `445d72bd`.
**Outcome:** 176 findings: 175 controls sit closer than 8 px to a neighbour (85 severe under 4 px, 90 tight at 4–7.9 px) and 1 text contrast failure. 0 controls under 44 × 44. No code or public copy changed.

## PART 1 — FOR HUMANS

### What counts in this walk

- **Too small:** width or height under 44 CSS px.
- **Too close:** clear gap under 8 px between distinct controls. **Severe** is under 4 px; **tight** is 4–7.9 px.
- **Fails contrast:** ordinary text under 4.5:1, large text under 3:1 (24 px or more, or 18.66 px or more bold), and icons or placeholders under 3:1. Colours are the computed sRGB colours placed over their ancestor backgrounds.
- Fixed bottom navigation tabs (78 × 55 px, flush) and the fixed header are excluded from spacing. Modal backgrounds and duplicate desktop/mobile controls are excluded. A control is counted once per screen state.

### Count by screen

| Screen or state | Too close | Severe (<4 px) | Tight (4–7.9 px) | Contrast failures | Under 44 × 44 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Home | 5 | 0 | 5 | 0 | 0 |
| Herd list | 12 | 10 | 2 | 0 | 0 |
| Species Hub (Dashboard) | 33 | 23 | 10 | 0 | 0 |
| Memo Pad | 25 | 2 | 23 | 0 | 0 |
| Import/Export | 4 | 2 | 2 | 0 | 0 |
| Settings (closed) | 0 | 0 | 0 | 0 | 0 |
| Settings (all six sections open) | 9 | 0 | 9 | 0 | 0 |
| Animal profile | 4 | 0 | 4 | 0 | 0 |
| Bench | 24 | 11 | 13 | 0 | 0 |
| E-Legs | 0 | 0 | 0 | 0 | 0 |
| Breeding Record | 3 | 0 | 3 | 0 | 0 |
| Pedigree | 8 | 6 | 2 | 0 | 0 |
| Tasks | 10 | 10 | 0 | 0 | 0 |
| Shows & Events | 4 | 0 | 4 | 0 | 0 |
| Add Rabbit dialog | 3 | 0 | 3 | 0 | 0 |
| Edit Animal dialog | 3 | 0 | 3 | 0 | 0 |
| Outcome modal | 0 | 0 | 0 | 0 | 0 |
| Certificate preview | 7 | 0 | 7 | 0 | 0 |
| Breeding Calendar | 21 | 21 | 0 | 0 | 0 |
| **Total (19 states)** | **175** | **85** | **90** | **0** | **0** |
| Herd — one Doe selected (contrast check) | not counted again | — | — | **1** | 0 |

### Contrast at the plain readable level

One contrast failure was seen, in the Herd selected-row state:

| Screen and state | Text / control | What it does | Size | Foreground on background | Ratio | Floor |
| --- | --- | --- | --- | --- | ---: | ---: |
| Herd — selected Doe row | `Doe` | Sex/role label on the selected Doe card (`Cinnamon Hollow Ember`, `NZR-104`) | 12 px, weight 500 | `#c88265` on `#25382a` | **4.09:1** | 4.5:1 |

All other visible text, placeholder text and SVG icons passed on the 18 other states and on the rest of the selected-Doe state. The selected-Doe card is the only contrast failure found on the measured theme.

### Controls under 44 × 44

None. Every measured control on all 19 states and the selected-Doe state is at least 44 px wide and 44 px high. The smallest controls are 44 × 44 px. The Breeding Calendar day buttons are 44.6 × 44 px, so they pass size but still sit 0–1 px from their neighbours.

### Every control too close to its neighbour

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
| Herd list | `Herd status` — filters Active, Archived or All | 146 × 44 | 2 | Severe |
| Herd list | `Sex` — filters All, Bucks or Does | 109 × 44 | 2 | Severe |
| Herd list | `Age` — filters All ages, Adults, Juniors or Kits | 115 × 44 | 2 | Severe |
| Herd list | `Sample only (11)` — shows sample animals only | 102.4 × 44 | 2 | Severe |
| Herd list | `Search Rabbit by name, ID, registration, GC number, breed, variety` — searches the herd list | 366 × 44 | 3 | Severe |
| Herd list | `Sort herd list` — changes herd sort order | 257 × 44 | 3 | Severe |
| Herd list | `Add Rabbit` — opens Add Rabbit | 118.9 × 44 | 2 | Severe |
| Herd list | `Bench` — opens Bench | 89 × 44 | 2 | Severe |
| Herd list | `E-Legs` — opens E-Legs | 93.5 × 44 | 2 | Severe |
| Herd list | `Select All Shown (11)` — selects all visible rows for bulk action | 139.6 × 44 | 3 | Severe |
| Herd list | `Herd breed view` — changes breed grouping/view | 280 × 44 | 4 | Tight |
| Herd list | `Species:` — switches species | 270 × 44 | 5 | Tight |
| Species Hub | `List` — switches task block to list view | 52.7 × 44 | 0 | Severe |
| Species Hub | `Gantt` — switches task block to Gantt view | 64.4 × 44 | 0 | Severe |
| Species Hub | `Open (5)` — filters open tasks | 70.2 × 44 | 0 | Severe |
| Species Hub | `Done (2)` — filters done tasks | 68.1 × 44 | 0 | Severe |
| Species Hub | `Move Rabbit Master Task List down` — moves task block down | 44 × 44 | 0 | Severe |
| Species Hub | `Move Rabbit Master Task List up` — moves task block up | 44 × 44 | 0 | Severe |
| Species Hub | `Move Shows & Events up` — moves Shows block up | 44 × 44 | 0 | Severe |
| Species Hub | `Move Shows & Events to top` — moves Shows block to top | 44 × 44 | 0 | Severe |
| Species Hub | `Add <task 1–5> to system calendar` — 5 buttons, one per task title above, adds task to system calendar | 44 × 44 | 2 | Severe |
| Species Hub | `Copy app link for <task 1–5>` — 5 buttons, one per task title above, copies task app link | 44 × 44 | 2 | Severe |
| Species Hub | `Delete task <task 1–5>` — 5 buttons, one per task title above, deletes task | 44 × 44 | 2 | Severe |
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
| Animal profile | `Species:` — changes species | 270 × 44 | 5 | Tight |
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
| Breeding Calendar | Day buttons for `Sun, 29 November 2026` through `Sat, 19 December 2026` (21 visible days: 29–30 Nov; 1–19 Dec 2026), each labelled with date and `no events` or `1 event` — selects that day | each 44.6 × 44 | 0–1 | Severe |
| Pedigree | `3 Gen` — sets 3-generation view | 53.5 × 44 | 0 | Severe |
| Pedigree | `4 Gen` — sets 4-generation view | 53.9 × 44 | 0 | Severe |
| Pedigree | `5 Gen` — sets 5-generation view | 53.6 × 44 | 0 | Severe |
| Pedigree | `6 Gen` — sets 6-generation view | 53.4 × 44 | 0 | Severe |
| Pedigree | `7 Gen` — sets 7-generation view | 52.8 × 44 | 0 | Severe |
| Pedigree | `8 Gen` — sets 8-generation view | 53.8 × 44 | 0 | Severe |
| Pedigree | `Dim Unique` — dims duplicate ancestors | 87.4 × 44 | 6 | Tight |
| Pedigree | `ARBA Reg` — toggles ARBA registration marks | 79.6 × 44 | 6 | Tight |
| Tasks | `Edit <task 1–5>` — 5 buttons, one per task title above, opens task edit | each 44 × 44 | 2 | Severe |
| Tasks | `Delete <task 1–5>` — 5 buttons, one per task title above, deletes task | each 44 × 44 | 2 | Severe |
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
| Import/Export | `Delete IndexedDB rolling backup 2026-12-21T07:42:10.552Z` — deletes that rolling backup | 44 × 44 | 6 | Tight |
| Settings (all sections open) | `At scheduled task time`, `15 minutes before`, `30 minutes before`, `1 hour before`, `2 hours before`, `1 day before`, `2 days before` — 7 reminder time checkboxes | each 144 × 44 | 6 | Tight |
| Settings (all sections open) | `5 Gen` — sets default pedigree generations | 76.5 × 44 | 6 | Tight |
| Settings (all sections open) | `6 Gen` — sets default pedigree generations | 76.5 × 44 | 6 | Tight |

E-Legs (591 controls), Settings closed (22 controls) and the Outcome modal (12 controls) had no spacing, size or contrast findings.

### Worst five

1. **Tasks row actions:** `Edit …` and `Delete …` for all five tasks, 10 buttons at 44 × 44 px with 2 px gaps. A thumb can hit Delete when aiming for Edit.
2. **Species Hub task actions:** `Add … to system calendar`, `Copy app link …` and `Delete task …` for all five tasks, 15 buttons at 44 × 44 px with 2 px gaps. The four task-block move buttons also touch at 0 px.
3. **Herd list filters and actions:** 10 controls at 44 px high with 2–3 px gaps, including `Herd status`, `Sex`, `Age`, `Sample only (11)`, `Search`, `Sort herd list`, `Add Rabbit`, `Bench`, `E-Legs` and `Select All Shown (11)`; two more controls sit at 4–5 px.
4. **Breeding Calendar day grid:** 21 visible day buttons at 44.6 × 44 px, touching vertically at 0 px and horizontally at 1 px. Every day a keeper might tap is flush with its neighbour.
5. **Bench queue rows:** 11 animal queue buttons at 330 × 57–116.5 px with 0 px gaps. Every row touches the next.

## PART 2 — FOR AI / DEVELOPERS

**Method:** headless Chromium on the dev server. Every call set CDP device metrics to 390 × 844, 2× DPR, mobile, and touch emulation (`pointer: coarse`, 5 touch points). Clicks were driven by exact visible text or `aria-label`; waits covered data loads. Controls were limited to visible rendered buttons, links, inputs, selects, checkboxes and comboboxes; modal checks were limited to `[role="dialog"][aria-modal="true"]`; fixed bottom nav/header and hidden or clipped duplicates were excluded. Rectangles came from `getBoundingClientRect()` at the 390 px width. Closest gap is the minimum clear distance to any other visible control; severe is gap below 4 px, tight is 4–7.9 px, and 8 px is the reporting cut-off. Contrast used computed sRGB foreground and background composited up the ancestor chain, with floors matching `scripts/verify-contrast.ts` (`TEXT_MIN` 4.5, `NON_TEXT_MIN` 3), checking visible text nodes, placeholders and SVG icons. Counts are unique affected controls per state; repetitions across states are not deduplicated except that the Tasks Add Task form is not counted twice. The selected-Doe state was measured for contrast and its bulk bar was not added to the spacing totals.

**States walked:** Home, Herd list, Species Hub (Dashboard), Memo Pad, Import/Export, Settings closed, Settings with all six sections open, Animal profile, Bench, E-Legs, Breeding Record, Pedigree, Tasks, Shows & Events, Add Rabbit dialog, Edit Animal dialog, Outcome modal, Certificate preview, Breeding Calendar, plus Herd with one Doe selected. Sample data: Rabbit workspace with 293 animals, 327 records, 1 species, 3 breedings, 7 tasks, 1 photo and 1 show. No data was saved; one checkbox was selected transiently and cleared.

**Relevant source named in the diff and checks:** `src/components/HerdScreen.tsx`, `src/components/AnimalEditorModal.tsx`, `src/components/breeding/BreedingLedgerSection.tsx`, `src/components/speciesDashboard/SpeciesPulseStrip.tsx`, `src/components/print-preview/PreviewToolbar.tsx`, `src/index.css`, `scripts/verify-contrast.ts`. This is a docs-only state page; no app source, test, copy, gate, ceiling or prompt changed.

**Not checked:** a physical phone, screen reader, landscape phone orientation, other themes (light, Sepia or high-contrast), hidden modules, other species or custom data, calendar days below the first 390 × 844 view, and physical printing. Contrast findings apply to the default active `Dark · Woodland` theme.

**Checks at landing:** `npm run knowledge:write`, `npm run verify:knowledge-base`, `npm run audit:docs`, `npm run verify:agent-doc-links`, `npm run verify:live-docs`, `npm run verify:landing-tree`, `npm run check:doc-claims` and `git diff --check`.
