SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Tap targets and contrast at phone width — keeper build, 2026-12-15

**Last-Edited Timestamp:** 2026-12-15

## PART 1 — FOR HUMANS

**The short answer:** at 390 × 844 in the production keeper build, **246 distinct controls are under 44 px** on at least one side (269 occurrences across 22 screen states). The contrast pass found **17 contrast failures** (18 occurrences): 6 ordinary text items and 11 placeholder items below 4.5:1, and 0 icons below 3:1. No code changed during this reading; the follow-up button and placeholder fix is `9cec1c654` (2026-12-15), and the badge fix is `5a0fdb01d` (2026-12-15).

The earlier phone-width findings measured tap targets on the Pedigree screen only. This page covers the keeper build whole-app; Pedigree is included and each of its controls is listed once. Hidden modules that the keeper build omits (Shows, E-Legs, Reports, Economics, CRM, Feed, Judge, Genetics, Journal, Calendar, Admin and the rest) are not reachable in this build and are not measured. The audit build would be needed for those.

### How this was measured

- **Build:** the production keeper build from `npm run build` on `HEAD` `c58a74f3b` (base `/`, 128 precache entries), copied to a fresh folder and served on `http://127.0.0.1:3011`.
- **Browser:** real headless Chromium 159 through Playwright, window **390 × 844**, `hasTouch: true`, `isMobile: true`. The touch flag matters: it makes `(pointer: coarse)` true, so the app’s 44 px touch floor applies to buttons, links, tabs, options, menu items and summaries. Without touch, a 40 px button stays 40 px; on a phone it becomes 44 px. Inputs and selects are not covered by that floor and still measured short.
- **Workspace:** a fresh Rabbit workspace with the sample herd: 293 sample animals, 327 records, 11 active rabbits on the Herd list, 7 chores. The same workspace was used for every screen; no animal or record was edited.
- **Screens:** 22 screen states across 19 screens: Getting Started steps 1–3, Home, Dashboard, Herd, the animal record, the animal editor with More details open, the sample-before-add dialog, Bench, Breeding, the Log Kindling dialog, Growth & Survival Lab, Pedigree, the Blank Template dialog, Memo Pad, Tasks, the Tasks add form, Settings with all sections open, Import / Export Hub, Development, and the About dialog. One screenshot per state is in [`docs/agent/state/tap-and-contrast-2026-12-15/`](../state/tap-and-contrast-2026-12-15/).
- **Tap target:** every visible, enabled control matching `button, a[href], input (not hidden/file), select, textarea, summary, [role=button|link|tab|switch|checkbox|radio|menuitem|option], [contenteditable=true]` or a focusable custom control. A checkbox or radio is measured by its wrapping label when the label is the larger clickable box. A control fails when its rendered width **or** height is below 44 px. The visually hidden skip link (`1 × 44 px` until focused) is excluded because a thumb cannot tap it. Disabled controls are excluded from the count because they cannot be tapped (WCAG inactive-control exemption); the 8 disabled text items that would otherwise fail are named at the end.
- **Contrast:** each visible text node and each icon inside a control was measured from the rendered colours: computed foreground colour and the background colours of its ancestor chain, with alpha and opacity groups composited over white, then the WCAG relative-luminance ratio. Normal text floor 4.5:1; large text (24 px or more, or 18.66 px or more at weight 700+) floor 3:1; icons floor 3:1 (non-text graphics). No measured text sat on a gradient or image. Placeholder text is measured against the same 4.5:1 text floor. No axe or other accessibility library was used, and no dependency was added.
- **Not proved:** a real phone, a real thumb, a screen reader, colour-blind simulation, focus/hover/active colours, the hidden modules omitted from the keeper build, the photo viewer (the sample animal had no photo), the keyboard-shortcuts dialog (its header door is hidden at phone width), the delete-animal confirmation, and the Import / Export restore inspector and other hub dialogs.

### What to look at first

| Screen | Controls under 44 px |
| --- | ---: |
| Dashboard — Species Workspace Hub | 78 |
| Settings — all sections open | 35 |
| Memo Pad | 23 |
| Animal editor — all fields open | 19 |
| Tasks — add form open | 18 |
| Herd — list | 17 |
| Growth & Survival Lab | 14 |
| Tasks — list | 13 |
| Breeding — Log Kindling dialog | 11 |
| Breeding — pairings and records | 10 |
| Pedigree — Blank Template dialog | 8 |
| Bench — quick updates | 7 |
| Import / Export Hub | 7 |
| Pedigree — tree and controls | 5 |
| Animal record — Copper Creek Firestorm | 2 |
| Home — All Species | 1 |
| Settings — About dialog | 1 |

- **Dashboard** has the largest count: 78. The task rows carry 36 × 44 and 40 × 44 icon buttons, the hutch board carries 24 × 44, 26 × 44 and 32 × 44 icon buttons and 291 × 33 assign selects, and the species select is 271 × 38.
- **Settings** has 35: checkboxes 24–32 px high, seven reminder checkboxes 144 × 28.7, five colour swatches 36 × 36, six 38–40 px inputs and four 42 px selects.
- **Memo Pad** has 23: the formatting toolbar buttons are 36 × 44 and the rows are 40 × 44 or shorter.
- **Herd** has 17: the row checkboxes and Select All are 24 px high and the search, sort and breed selects are 34–42 px.
- **Animal editor** has 19: text, date, number and search inputs are 42 px high and the weight unit select is 42 px.
- **Growth & Survival Lab** has 14: seven chart point buttons are **3.2 × 3.2 px**, plus 24 px checkboxes and 42 px inputs.
- **Contrast misses:** the white text on the terracotta `Remove sample data — choose a species or all` and `Open Backup Hub` buttons is 3.12:1; the 10 px `+`, `1`, `Leg` and `Not recommended` badges are 4.47:1; all 11 placeholder texts are 4.48:1. The button and placeholder items were fixed on 2026-12-15 in `9cec1c654`, and the four badge items in `5a0fdb01d` (see *Fixed after this reading* below).

### What already passes

- The Getting Started wizard (steps 1–3), the sample-before-add dialog and Development have no enabled control under 44 px.
- Every enabled icon measured passes 3:1; 0 icon failures.
- All 22 screen states keep the page at 390 px wide with no sideways page scroll (`documentElement.scrollWidth` = 390 on every screen).
- The app’s 44 px touch floor does work for buttons, links, tabs, options, menu items and summaries when `(pointer: coarse)` is true. The misses left are mostly inputs/selects outside that floor, small icon-only buttons and checkboxes whose label box stops at 24–32 px.

## PART 2 — FOR AI / DEVELOPERS

### Measurement totals

- Visible enabled controls measured: **779**.
- Visible text nodes measured: **2303**; visible icons measured: **384**; visible placeholder inputs measured: **31**.
- Distinct controls under 44 px: **246**; occurrences: **269**.
- Distinct contrast failures: **17**; occurrences: **18** (6 text, 11 placeholder, 0 icon).
- Screenshots: **22** files under [`docs/agent/state/tap-and-contrast-2026-12-15/`](../state/tap-and-contrast-2026-12-15/).

### Tap targets under 44 px, by screen

Sizes are rendered CSS pixels at 390 × 844 with touch emulation. A control is listed once per screen; `×N` means the same label and size repeated N times on that screen. Labels are exact accessible/visible names.

#### Home — All Species — 1 controls under 44 px

Screenshot: [`01-home.png`](../state/tap-and-contrast-2026-12-15/01-home.png)

- **28 × 44 px** — button: `Close Rabbit memo reminder`

#### Dashboard — Species Workspace Hub — 78 controls under 44 px

Screenshot: [`02-dashboard.png`](../state/tap-and-contrast-2026-12-15/02-dashboard.png)

- **211 × 33 px** — select: `Filter by facility section`
- **291 × 33 px** — select: `Assign animal to Hutch R-06`; `Assign animal to Hutch R-07`; `Assign animal to Hutch R-11`; `Assign animal to Hutch R-12`; `Assign animal to Hutch R-01`; `Assign animal to Hutch R-02`; `Assign animal to Hutch R-04`; `Assign animal to Hutch R-05`; `Assign animal to Hutch R-08`; `Assign animal to Hutch R-13`; `Assign animal to Hutch R-14`; `Assign animal to Hutch R-09`; `Assign animal to Hutch R-10`
- **271 × 38 px** — select: `Species:`
- **24 × 44 px** — button: `Remove Copper Creek Crimson Clover from Hutch R-06`; `Remove Copper Creek Ruby Rose from Hutch R-07`; `Remove Copper Creek Rabbitry Ember Cross from Hutch R-11`; `Remove Copper Creek Rabbitry Cinder Cross from Hutch R-12`; `Remove Cinnamon Hollow Ember from Hutch R-04`; `Remove Copper Creek Firestorm from Hutch R-05`; `Remove Copper Creek Blaze from Hutch R-08`; `Remove Copper Creek Rabbitry Ivy from Hutch R-13`; `Remove Copper Creek Rabbitry Onyx from Hutch R-14`; `Remove Copper Creek Rabbitry Regent from Hutch R-09`; `Remove Copper Creek Rabbitry Tansy from Hutch R-10`
- **26 × 44 px** — button: `Move Rabbit Master Task List down`; `Move Upcoming Kindlings & Active Pairings up`; `Move Upcoming Kindlings & Active Pairings down`; `Move Rabbit Cages & Pens to top`; `Move Rabbit Cages & Pens up`
- **32 × 44 px** — button: `Edit Hutch R-06 pen details`; `Remove location Hutch R-06`; `Edit Hutch R-07 pen details`; `Remove location Hutch R-07`; `Edit Hutch R-11 pen details`; `Remove location Hutch R-11`; `Edit Hutch R-12 pen details`; `Remove location Hutch R-12`; `Edit Hutch R-01 pen details`; `Remove location Hutch R-01`; `Edit Hutch R-02 pen details`; `Remove location Hutch R-02`; `Edit Hutch R-04 pen details`; `Remove location Hutch R-04`; `Edit Hutch R-05 pen details`; `Remove location Hutch R-05`; `Edit Hutch R-08 pen details`; `Remove location Hutch R-08`; `Edit Hutch R-13 pen details`; `Remove location Hutch R-13`; `Edit Hutch R-14 pen details`; `Remove location Hutch R-14`; `Edit Hutch R-09 pen details`; `Remove location Hutch R-09`; `Edit Hutch R-10 pen details`; `Remove location Hutch R-10`
- **36 × 44 px** — button: `Add Pre-Kindling Health & Bedding Check: Copper Creek Crimson Clover to system calendar`; `Copy app link for Pre-Kindling Health & Bedding Check: Copper Creek Crimson Clover`; `Delete chore Pre-Kindling Health & Bedding Check: Copper Creek Crimson Clover`; `Add Expected Kindling Check & Kit Count: Copper Creek Crimson Clover (× Copper Creek Firestorm) to system calendar`; `Copy app link for Expected Kindling Check & Kit Count: Copper Creek Crimson Clover (× Copper Creek Firestorm)`; `Delete chore Expected Kindling Check & Kit Count: Copper Creek Crimson Clover (× Copper Creek Firestorm)`; `Add Remove & Clean Nestbox: Copper Creek Crimson Clover (× Copper Creek Firestorm) to system calendar`; `Copy app link for Remove & Clean Nestbox: Copper Creek Crimson Clover (× Copper Creek Firestorm)`; `Delete chore Remove & Clean Nestbox: Copper Creek Crimson Clover (× Copper Creek Firestorm)`; `Add Wean Kits: Copper Creek Crimson Clover (× Copper Creek Firestorm) to system calendar`; `Copy app link for Wean Kits: Copper Creek Crimson Clover (× Copper Creek Firestorm)`; `Delete chore Wean Kits: Copper Creek Crimson Clover (× Copper Creek Firestorm)`; `Add Rebreed Readiness Check: Copper Creek Crimson Clover to system calendar`; `Copy app link for Rebreed Readiness Check: Copper Creek Crimson Clover`; `Delete chore Rebreed Readiness Check: Copper Creek Crimson Clover`; `Expand full-screen Hutch-Row & Pasture Board`
- **40 × 44 px** — button: `Complete Pre-Kindling Health & Bedding Check: Copper Creek Crimson Clover`; `Complete Expected Kindling Check & Kit Count: Copper Creek Crimson Clover (× Copper Creek Firestorm)`; `Complete Remove & Clean Nestbox: Copper Creek Crimson Clover (× Copper Creek Firestorm)`; `Complete Wean Kits: Copper Creek Crimson Clover (× Copper Creek Firestorm)`; `Complete Rebreed Readiness Check: Copper Creek Crimson Clover`

#### Herd — list — 17 controls under 44 px

Screenshot: [`03-herd.png`](../state/tap-and-contrast-2026-12-15/03-herd.png)

- **40 × 24 px** — checkbox: `Select Cinnamon Hollow Ember`; `Select Copper Creek Blaze`; `Select Copper Creek Crimson Clover`; `Select Copper Creek Firestorm`; `Select Copper Creek Rabbitry Cinder Cross`; `Select Copper Creek Rabbitry Ember Cross`; `Select Copper Creek Rabbitry Ivy`; `Select Copper Creek Rabbitry Onyx`; `Select Copper Creek Rabbitry Regent`; `Select Copper Creek Rabbitry Tansy`; `Select Copper Creek Ruby Rose`
- **141 × 24 px** — checkbox: `Select All Shown (11)`
- **149 × 34 px** — select: `Herd status`
- **271 × 38 px** — select: `Species:`
- **257 × 42 px** — select: `Sort herd list`
- **284 × 42 px** — select: `Herd breed view`
- **366 × 42 px** — text input: `Search Rabbit by name, Ear Tattoo, breed, variety, or cage`

#### Animal record — Copper Creek Firestorm — 2 controls under 44 px

Screenshot: [`04-animal-record.png`](../state/tap-and-contrast-2026-12-15/04-animal-record.png)

- **271 × 38 px** — select: `Species:`
- **34 × 44 px** — button: `Delete Weight Check entry from Nov 26, 2026`

#### Animal editor — all fields open — 19 controls under 44 px

Screenshot: [`05-animal-editor.png`](../state/tap-and-contrast-2026-12-15/05-animal-editor.png)

- **145 × 24 px** — checkbox: `Include Archived (282)`
- **91 × 42 px** — select: `Weight unit`
- **227 × 42 px** — number input: `Weight (decimal lbs)`
- **290 × 42 px** — search box: `Search Sire (Buck)`; `Search Dam (Doe)`
- **290 × 42 px** — text input: `Registration #`; `Grand Champion #`; `Breeder`; `Owner`
- **324 × 42 px** — text input: `Animal Name *`; `Ear Tattoo / Tag ID`; `Variety / Color`; `Cage / Pen Location`
- **324 × 42 px** — text input: `Breed`
- **324 × 42 px** — date input: `Birth Date`
- **29 × 44 px** — button: `Clear` (×2)
- **32 × 44 px** — button: `Open Breed options`
- **40 × 44 px** — button: `Close modal`

#### Bench — quick updates — 7 controls under 44 px

Screenshot: [`08-bench.png`](../state/tap-and-contrast-2026-12-15/08-bench.png)

- **238 × 24 px** — checkbox: `Auto-advance to next unlogged cage`
- **112 × 36 px** — text input: `Custom (e.g. 1–9):`
- **168 × 38 px** — date input: `Chore Date`
- **271 × 38 px** — select: `Species:`
- **332 × 42 px** — search box: `Quick Jump / Filter`
- **332 × 42 px** — select: `Row / Section`; `Herd Group`

#### Breeding — pairings and records — 10 controls under 44 px

Screenshot: [`09-breeding.png`](../state/tap-and-contrast-2026-12-15/09-breeding.png)

- **145 × 24 px** — checkbox: `Include Archived (282)`
- **316 × 36.7 px** — checkbox: `Auto-cascade Master Task List choresTo preview the chores, pick a Buck and a Doe.`
- **133 × 38 px** — text input: `Filter breeding ledger`
- **175 × 38 px** — select: `Filter breeding status`
- **271 × 38 px** — select: `Species:`
- **316 × 42 px** — date input: `Breeding Date`
- **316 × 42 px** — text input: `Breeding notes`
- **316 × 42 px** — select: `Sire (Buck)`; `Dam (Doe)`; `Initial Status`

#### Breeding — Log Kindling dialog — 11 controls under 44 px

Screenshot: [`10-kindling-dialog.png`](../state/tap-and-contrast-2026-12-15/10-kindling-dialog.png)

- **324 × 24 px** — checkbox: `Add these kits to the herd as animals`
- **157 × 38 px** — select: `Stud / Service Fee`
- **75 × 40 px** — number input: `Live Born (kits)`; `Stillborn (kits)`; `Fostered (kits, +in/−out)`; `Weaned (kits)`
- **156 × 40 px** — date input: `Actual Kindling Date`
- **156 × 40 px** — select: `Status`
- **324 × 40 px** — text input: `Litter outcome notes`
- **40 × 44 px** — button: `Close Update Litter Outcome dialog`
- **43 × 44 px** — button: `+21d`

#### Growth & Survival Lab — 14 controls under 44 px

Screenshot: [`11-growth.png`](../state/tap-and-contrast-2026-12-15/11-growth.png)

- **3.2 × 3.2 px** — chart point (role=button): `Copper Creek Ruby Rose at 42 days: 4 lb 1 oz`; `Copper Creek Ruby Rose at 70 days: 5 lb 7 oz`; `Copper Creek Ruby Rose at 92 days: 6 lb 8 oz`; `Copper Creek Blaze at 35 days: 3 lb 12 oz`; `Copper Creek Blaze at 87 days: 6 lb 6 oz`; `Copper Creek Rabbitry Onyx at 80 days: 6 lb 4 oz`; `Copper Creek Rabbitry Cinder Cross at 88 days: 6 lb 10 oz`
- **205 × 24 px** — checkbox: `Include Archived / Sold / Past Stock`
- **286 × 24 px** — checkbox: `Cohort Benchmark (7-day mean) (8 pts)`
- **105 × 36 px** — select: `Filter comparison candidates by sex`
- **203 × 36 px** — search box: `Search Rabbits for growth chart`
- **219 × 38 px** — select: `Sort animals`
- **271 × 38 px** — select: `Species:`
- **316 × 38 px** — search box: `Filter animals by name, tattoo or breed`

#### Pedigree — tree and controls — 5 controls under 44 px

Screenshot: [`12-pedigree.png`](../state/tap-and-contrast-2026-12-15/12-pedigree.png)

- **271 × 38 px** — select: `Species:`
- **332 × 42 px** — select: `Select Rabbit Subject`
- **34 × 44 px** — button: `Zoom out pedigree`; `Zoom in pedigree`
- **37 × 44 px** — button: `Fit`

#### Pedigree — Blank Template dialog — 8 controls under 44 px

Screenshot: [`13-blank-template.png`](../state/tap-and-contrast-2026-12-15/13-blank-template.png)

- **186 × 24 px** — checkbox: `Include farm / breeder header`
- **33 × 44 px** — button: `3G`; `5G`; `6G`
- **34 × 44 px** — button: `4G`
- **38 × 44 px** — button: `Close preview`; `Zoom out preview`; `Zoom in preview`

#### Memo Pad — 23 controls under 44 px

Screenshot: [`14-memo.png`](../state/tap-and-contrast-2026-12-15/14-memo.png)

- **271 × 38 px** — select: `Species:`
- **32 × 44 px** — button: `Insert Rabbit emoji`; `Insert Goat emoji`; `Insert Sheep emoji`; `Insert Pig emoji`; `Insert Cattle emoji`; `Insert Livestock emoji`; `Insert Feed / Hay emoji`; `Insert Workspace emoji`; `Insert Health Check emoji`; `Insert Care / Meds emoji`; `Insert Weight emoji`; `Insert Notes emoji`; `Insert Done emoji`; `Insert Attention emoji`; `Insert Favorite emoji`; `Insert Star emoji`
- **36 × 44 px** — button: `Bold`; `Italic`; `Heading`; `Bullet List`; `Checklist Item`; `Insert Date`

#### Tasks — list — 13 controls under 44 px

Screenshot: [`15-tasks.png`](../state/tap-and-contrast-2026-12-15/15-tasks.png)

- **81 × 30 px** — select: `Last35 days60 days`
- **271 × 38 px** — select: `Species:`
- **32 × 44 px** — button: `Complete Pre-Kindling Health & Bedding Check: Copper Creek Crimson Clover (Overdue)`; `Delete Pre-Kindling Health & Bedding Check: Copper Creek Crimson Clover`; `Complete Expected Kindling Check & Kit Count: Copper Creek Crimson Clover (× Copper Creek Firestorm)`; `Delete Expected Kindling Check & Kit Count: Copper Creek Crimson Clover (× Copper Creek Firestorm)`; `Complete Remove & Clean Nestbox: Copper Creek Crimson Clover (× Copper Creek Firestorm)`; `Delete Remove & Clean Nestbox: Copper Creek Crimson Clover (× Copper Creek Firestorm)`; `Complete Rebreed Readiness Check: Copper Creek Crimson Clover`; `Delete Rebreed Readiness Check: Copper Creek Crimson Clover`; `Complete Wean Kits: Copper Creek Crimson Clover (× Copper Creek Firestorm)`; `Delete Wean Kits: Copper Creek Crimson Clover (× Copper Creek Firestorm)`
- **40 × 44 px** — button: `All`

#### Tasks — add form open — 18 controls under 44 px

Screenshot: [`16-tasks-add-form.png`](../state/tap-and-contrast-2026-12-15/16-tasks-add-form.png)

- **81 × 30 px** — select: `Last35 days60 days`
- **271 × 38 px** — select: `Species:`
- **366 × 40 px** — text input: `Chore title`
- **366 × 40 px** — date input: `Chore due date`
- **366 × 40 px** — select: `Chore category`; `Chore priority`; `Linked animal`
- **32 × 44 px** — button: `Complete Pre-Kindling Health & Bedding Check: Copper Creek Crimson Clover (Overdue)`; `Delete Pre-Kindling Health & Bedding Check: Copper Creek Crimson Clover`; `Complete Expected Kindling Check & Kit Count: Copper Creek Crimson Clover (× Copper Creek Firestorm)`; `Delete Expected Kindling Check & Kit Count: Copper Creek Crimson Clover (× Copper Creek Firestorm)`; `Complete Remove & Clean Nestbox: Copper Creek Crimson Clover (× Copper Creek Firestorm)`; `Delete Remove & Clean Nestbox: Copper Creek Crimson Clover (× Copper Creek Firestorm)`; `Complete Rebreed Readiness Check: Copper Creek Crimson Clover`; `Delete Rebreed Readiness Check: Copper Creek Crimson Clover`; `Complete Wean Kits: Copper Creek Crimson Clover (× Copper Creek Firestorm)`; `Delete Wean Kits: Copper Creek Crimson Clover (× Copper Creek Firestorm)`
- **40 × 44 px** — button: `All`

#### Settings — all sections open — 35 controls under 44 px

Screenshot: [`17-settings.png`](../state/tap-and-contrast-2026-12-15/17-settings.png)

- **268 × 24 px** — checkbox: `Include manually created chores`; `Include configured species / herd prefix`
- **294 × 24 px** — checkbox: `Calendar event with an alarm`
- **324 × 24 px** — checkbox: `Show show-breeder terms (ARBA)`
- **144 × 28.7 px** — checkbox: `At scheduled task time`; `15 minutes before`; `30 minutes before`; `1 hour before`; `2 hours before`; `1 day before`; `2 days before`
- **268 × 32 px** — checkbox: `Include chores auto-generated from new breeding events`
- **294 × 32 px** — checkbox: `Include animal name in titles (uncheck to show ID only)`
- **324 × 32 px** — checkbox: `Show condensed 4-square summary strip on Home and Species pages`
- **36 × 36 px** — colour input: `Primary Action Fill`; `Warm Copper / Dam Chip`; `Sire / Male Accent`; `Page Background`; `Card & Panel Surface`
- **294 × 36 px** — select: `Entries name animals byAnimal nameNumber / tattooFull name and number`; `Pairing orderEither — read the sexesSire firstDam first`
- **141 × 38 px** — text input: `ZIP / Postal Code`; `Country`
- **290 × 38 px** — text input: `Street Address`; `City / State / Region`; `Website / Public Link`
- **290 × 38 px** — phone input: `Phone Number`
- **290 × 38 px** — email input: `Inquiry Email`
- **294 × 40 px** — time input: `Scheduled local time on due date`
- **324 × 42 px** — text input: `Workspace / Farm / Rabbitry Name`; `Breeder Name (for Pedigrees)`
- **324 × 42 px** — select: `Default Primary Species`; `Pinned Startup Landing Page`; `Report Currency`; `Image Optimization Profile`

#### Import / Export Hub — 7 controls under 44 px

Screenshot: [`18-import-export.png`](../state/tap-and-contrast-2026-12-15/18-import-export.png)

- **290 × 38 px** — select: `Subject Animal`
- **294 × 40 px** — select: `Export Species Scope`; `Pedigree Depth`
- **316 × 40 px** — text input: `Default Species (Pick from list or type custom)`
- **316 × 41 px** — select: `Source Platform`
- **324 × 42 px** — text input: `Optional backup snapshot note`
- **28 × 44 px** — button: `Open species list`

#### Settings — About dialog — 1 controls under 44 px

Screenshot: [`20-about.png`](../state/tap-and-contrast-2026-12-15/20-about.png)

- **36 × 44 px** — button: `Close About dialog`

Screens with no enabled control under 44 px: Getting Started steps 1–3, the sample-before-add dialog and Development. Home has one (`Close Rabbit memo reminder`, 28 × 44); the animal record has two plus the skip link; the About dialog has one (`Close About dialog`, 36 × 44).

### Contrast failures

Ratios are computed from the rendered colours. Floor is 4.5:1 for normal text (and placeholder text) and 3:1 for large text or icons. Colours are the final composited sRGB values.

### Fixed after this reading — 2026-12-15 (`9cec1c654`)

Commit `9cec1c654` fixes the button and placeholder misses below. Before and after were measured with the same method as this reading — keeper build, headless Chromium, a fresh Rabbit workspace with the sample herd, at **390 × 844** and **1280 × 900**, reading the rendered foreground and ancestor background colours and computing the WCAG relative-luminance ratio. Both widths gave the same numbers.

| Fixed item | Before | After | Colour change and state |
| --- | ---: | ---: | --- |
| White labels on `Remove sample data — choose a species or all` and `Open Backup Hub` | `#ffffff` on `#c68163` **3.12:1** | `#ffffff` on `#aa6548` **4.50:1** | Terracotta button surface one shade deeper, same hue; fixed `9cec1c654` (2026-12-15) |
| The two icons inside those buttons | `#ffffff` on `#c68163` **3.12:1** | `#ffffff` on `#aa6548` **4.50:1** | Same surface; fixed `9cec1c654` (2026-12-15) |
| The 11 default placeholders (7 Settings address/contact fields plus the other default-input placeholders below) | `#83877f` on `#172219` **4.48:1** | `#84887f` on `#172219` **4.54:1** | Placeholder token one small step lighter on the dark field (darkening lowers the ratio there); fixed `9cec1c654` (2026-12-15) |

The button surface moves from `#c68163` to `#aa6548` and the placeholder from `#83877f` to `#84887f`. The four `4.47:1` badge items were fixed separately in `5a0fdb01d` (2026-12-15), below. The pinned values are checked by `npm run verify:contrast` and `src/domain/__tests__/themeContrastPins.test.ts`.

#### Badge fix — 2026-12-15 (`5a0fdb01d`)

Commit `5a0fdb01d` fixes the four 10 px terracotta badges left open above. Before and after were measured with the same method — keeper build, headless Chromium, a fresh Rabbit workspace with the sample herd, at **390 × 844** and **1280 × 900**, reading the rendered foreground and ancestor background colours and computing the WCAG relative-luminance ratio. Both widths gave the same numbers, in the default dark theme.

The rule applied is the **4.5:1 normal-text floor** (WCAG 1.4.3 AA): the badges are 10 px, and large text needs 24 px, or 18.66 px at weight 700 or more, so 3:1 does not apply. The smallest change was one step in the dark-theme accent-text mix (`mixHexColor(accentFill, '#FFB899', 0.58)` to `0.59` in `src/engine/primitives/themeColor.ts`), which moves the text from `#c68163` to `#c88265` in the same terracotta hue; the tint background stays `#392919`. The meaning does not change: `+`, `1` and `Leg` are counts, `Not recommended` is a word.

| Badge | Screen | Size / weight | Before | After | Fixed |
| --- | --- | --- | ---: | ---: | --- |
| `+` | Animal record — Copper Creek Firestorm | 10 px / 600 | `#c68163` on `#392919` **4.47:1** | `#c88265` on `#392919` **4.54:1** | `5a0fdb01d` (2026-12-15) |
| `1` | Animal record — Copper Creek Firestorm | 10 px / 600 | `#c68163` on `#392919` **4.47:1** | `#c88265` on `#392919` **4.54:1** | `5a0fdb01d` (2026-12-15) |
| `Leg` | Animal record — Copper Creek Firestorm | 10 px / 600 | `#c68163` on `#392919` **4.47:1** | `#c88265` on `#392919` **4.54:1** | `5a0fdb01d` (2026-12-15) |
| `Not recommended` | Import / Export Hub | 10 px / 700 | `#c68163` on `#392919` **4.47:1** | `#c88265` on `#392919` **4.54:1** | `5a0fdb01d` (2026-12-15) |

The four pairs are pinned in `src/domain/__tests__/themeContrastPins.test.ts` through the runtime resolver `resolveThemeCssVariables` (light and dark), and `scripts/verify-contrast.ts` names the badge pair in its `terracotta` on `terracotta-tint` rule; `npm run verify:contrast` PASS (66 pair measurements).

#### Text below 4.5:1

| Screen | Text | Foreground | Background | Ratio | Floor | Size / weight |
| --- | --- | --- | --- | ---: | ---: | --- |
| Home — All Species / Settings — all sections open | `Remove sample data — choose a species or all` | #ffffff | #c68163 → #aa6548 | **3.12:1 → 4.50:1** — fixed `9cec1c654` (2026-12-15) | 4.5:1 | 11 px / 600 |
| Animal record — Copper Creek Firestorm | `+` | #c68163 → #c88265 | #392919 | **4.47:1 → 4.54:1** — fixed `5a0fdb01d` (2026-12-15) | 4.5:1 | 10 px / 600 |
| Animal record — Copper Creek Firestorm | `1` | #c68163 → #c88265 | #392919 | **4.47:1 → 4.54:1** — fixed `5a0fdb01d` (2026-12-15) | 4.5:1 | 10 px / 600 |
| Animal record — Copper Creek Firestorm | `Leg` | #c68163 → #c88265 | #392919 | **4.47:1 → 4.54:1** — fixed `5a0fdb01d` (2026-12-15) | 4.5:1 | 10 px / 600 |
| Settings — all sections open | `Open Backup Hub` | #ffffff | #c68163 → #aa6548 | **3.12:1 → 4.50:1** — fixed `9cec1c654` (2026-12-15) | 4.5:1 | 12 px / 600 |
| Import / Export Hub | `Not recommended` | #c68163 → #c88265 | #392919 | **4.47:1 → 4.54:1** — fixed `5a0fdb01d` (2026-12-15) | 4.5:1 | 10 px / 700 |

#### Placeholder text below 4.5:1

| Screen | Placeholder | Foreground | Background | Ratio | Floor |
| --- | --- | --- | --- | ---: | ---: |
| Herd — list | `Name, ID, breed…` | #83877f → #84887f | #172219 | **4.48:1 → 4.54:1** — fixed `9cec1c654` (2026-12-15) | 4.5:1 |
| Bench — quick updates | `e.g. 10.25` | #83877f → #84887f | #172219 | **4.48:1 → 4.54:1** — fixed `9cec1c654` (2026-12-15) | 4.5:1 |
| Bench — quick updates | `Optional` | #83877f → #84887f | #172219 | **4.48:1 → 4.54:1** — fixed `9cec1c654` (2026-12-15) | 4.5:1 |
| Growth & Survival Lab | `Filter by name, tattoo or breed` | #83877f → #84887f | #172219 | **4.48:1 → 4.54:1** — fixed `9cec1c654` (2026-12-15) | 4.5:1 |
| Settings — all sections open | `e.g. 1420 Meadow Lane` | #83877f → #84887f | #172219 | **4.48:1 → 4.54:1** — fixed `9cec1c654` (2026-12-15) | 4.5:1 |
| Settings — all sections open | `e.g. Willamette Valley, OR` | #83877f → #84887f | #172219 | **4.48:1 → 4.54:1** — fixed `9cec1c654` (2026-12-15) | 4.5:1 |
| Settings — all sections open | `e.g. 97301` | #83877f → #84887f | #172219 | **4.48:1 → 4.54:1** — fixed `9cec1c654` (2026-12-15) | 4.5:1 |
| Settings — all sections open | `e.g. USA / UK` | #83877f → #84887f | #172219 | **4.48:1 → 4.54:1** — fixed `9cec1c654` (2026-12-15) | 4.5:1 |
| Settings — all sections open | `(555) 123-4567` | #83877f → #84887f | #172219 | **4.48:1 → 4.54:1** — fixed `9cec1c654` (2026-12-15) | 4.5:1 |
| Settings — all sections open | `breeder@example.com` | #83877f → #84887f | #172219 | **4.48:1 → 4.54:1** — fixed `9cec1c654` (2026-12-15) | 4.5:1 |
| Settings — all sections open | `https://myrabbitry.github.io` | #83877f → #84887f | #172219 | **4.48:1 → 4.54:1** — fixed `9cec1c654` (2026-12-15) | 4.5:1 |

#### Icons below 3:1

None. Every enabled icon measured passed 3:1.

Before the 2026-12-15 fix, two enabled icons sat between 3:1 and 4.5:1: the icon inside `Remove sample data — choose a species or all` (Home and Settings) and the icon inside `Open Backup Hub` (Settings), both `#ffffff` on `#c68163` at **3.12:1**. They passed the 3:1 non-text icon floor but not the 4.5:1 normal-text floor, like the labels on the same fills. With the fixed surface (`#aa6548`) both icons now measure **4.50:1**; fixed `9cec1c654` (2026-12-15).

#### Disabled controls, not counted

These are exempt as inactive controls (WCAG 1.4.3); they are listed so the number is not hidden. Their text is rendered by `opacity` and disabled styling.

| Screen | Text or control | Foreground | Background | Ratio |
| --- | --- | --- | --- | ---: |
| Getting Started — step 1 (welcome) | `Back` | #6d736a | #172219 | 3.37:1 |
| Home — All Species | `Move Rabbit up` | #3f443e | #0f1611 | 1.84:1 |
| Home — All Species | `Move Rabbit down` | #3f443e | #0f1611 | 1.84:1 |
| Dashboard — Species Workspace Hub | `Move Rabbit Master Task List up` | #3f443e | #0f1611 | 1.84:1 |
| Dashboard — Species Workspace Hub | `Move Rabbit Cages & Pens down` | #3f443e | #0f1611 | 1.84:1 |
| Bench — quick updates | `Save & Stay` | #6d736a | #172219 | 3.37:1 |
| Bench — quick updates | `Save & Next Cage` | #132418 | #4c7357 | 3.01:1 |
| Breeding — pairings and records | `Log Rabbit Breeding` | #132418 | #4c7357 | 3.01:1 |

### Source anchors

- The 44 px touch floor is `src/index.css` in `@media (hover: none)`: `button[class], [role='button'][class], [role='tab'][class], [role='option'][class], [role='menuitem'][class], summary[class], a[href][class] { min-height: 44px; }`. Inputs, selects and textareas are not in that selector, which is why 38–42 px fields still measure short.
- The checkbox label floor is `label:has(> input[type='checkbox']) { min-height: 24px; }` in `src/index.css`, which is why checkbox rows measure 24 px high.
- The 3.2 × 3.2 px Growth chart points are SVG `<circle>` elements with `tabindex="0"`, `role="button"` and an `aria-label` naming the animal, age and weight in `Growth & Survival Lab`.

### Files

- This findings page: `docs/agent/findings/TAP_TARGETS_AND_CONTRAST_2026-12-15.md`.
- Screenshots: `docs/agent/state/tap-and-contrast-2026-12-15/` (22 PNGs, 390 × 844).
- No source, test, gate, budget, ceiling or count file changed in this reading. Follow-up fix: `9cec1c654` (2026-12-15), with `src/domain/__tests__/themeContrastPins.test.ts` adding the pinned contrast test. Badge fix: `5a0fdb01d` (2026-12-15), extending the same test and `scripts/verify-contrast.ts`.
