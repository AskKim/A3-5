SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Screen reader flow — Dashboard to one new rabbit saved (idle job 20)

**Last-Edited Timestamp:** 2026-12-16

**Build walked:** live preview `https://askkim.github.io/A3-5/` at 390 × 844, build stamp
`e60b7ec8` (`assets/index-Ds7I8yup.js`, built `2026-12-16T10:41:54.836Z`, `dev: false`).
**Branch base:** fresh `origin/main` `d4e760e19` on `walk/screen-reader-flow-2026-12-16`.
**Screenshots:** [`docs/agent/state/screen-reader-flow-2026-12-16/`](../state/screen-reader-flow-2026-12-16/).

## PART 1 — FOR HUMANS

**The short answer.** I walked one complete new-keeper flow at 390 × 844: first-run setup
with the Rabbit sample herd, then **Species Hub (Dashboard) → Herd → Add Rabbit → Keep both →
Add Rabbit Record → Save Rabbit**. The form saved `Screen Reader Walk`, the Herd list showed
`Active (12)` and the toast `Screen Reader Walk (No ID) saved.`.

I checked **310 control occurrences** in the Chromium accessibility tree across the five
captured states (74 Dashboard, 56 Herd list before save, 2 sample-before-add dialog, 117 Add
Rabbit form with both optional panels and the Breed list open, 61 Herd after save). Repeated
options and repeated row actions are included; landmarks and containers are not.

- **Number only:** 0 controls.
- **Nothing (empty accessible name):** 0 controls. The only empty name in the tree is the
  `main` landmark, which is not a control; the skip link points to it.
- **A letter or short letters only:** 2 controls in the `Weight unit` select: option **`g`**
  and option **`kg`**. They read as the letters, not as "grams" or "kilograms".
- **A full name that starts with a single letter:** every Herd animal row button starts with
  its avatar initial, for example `C Cinnamon Hollow Ember…` and `S Screen Reader Walk…`.
- **Other vague or duplicated names:** 5 control families — the Birth Date subcontrols, the
  Add dialog's name, the Breed field split into two controls, the toast's `Dismiss` button,
  and `Missed / False` (SR-2 to SR-7).

### Fixed names — old name to new name (owner decisions, 2026-12-16)

The walk capture below is the before record. AR re-scoped SR-4 from the Breed split to the
weight field, and this fix pass changed these accessible names:

| Defect | Old accessible name | New accessible name |
| --- | --- | --- |
| SR-1 Weight unit options | `lbs / oz`, `lb#oz`, `lbs`, `kg`, `g` | `Pounds & Oz`, `Pounds # Oz (7#6)`, `Decimal Pounds`, `Kilograms (Metric)`, `Grams (Metric)` (visible labels stay short, including `g` and `kg`) |
| SR-2 Birth Date | `Date "Birth Date"`; spinbuttons `Month Month`, `Day Day`, `Year Year`; button `Show date picker Show date picker` | group `Birth Date`; fields `Birth month`, `Birth day`, `Birth year`; button `Choose a birth date` |
| SR-3 Add dialog | dialog `Register Rabbit`; submit button `Save Rabbit` | dialog `Add Rabbit Record`; submit button `Save this rabbit` (visible `Save Rabbit`) |
| SR-4 Weight field (`lb#oz` / `lbs / oz`) | `Weight (lb#oz or decimal lbs)` / `Weight (decimal lbs)` | `Weight in pounds and ounces` |
| SR-5 Herd row button | `C Cinnamon Hollow Ember NZR-104 …` | `Open Cinnamon Hollow Ember` (avatar initial hidden from the tree) |
| SR-6 Toast dismiss | `Dismiss` | `Dismiss save notice` (visible `Dismiss`) |
| SR-7 Expected Kindling Check missed | `Missed / False` | `Mark expected kindling as missed or false` (visible `Missed / False`) |

Red-first render tests were added for each of the seven names, failed before the source
changes, and pass after them.

### Worst cases first, in plain words

1. **SR-1 — The weight unit list reads as letters and symbols.** Screen: Add Rabbit Record
   form, `Weight unit` select. A screen reader says `lbs / oz`, `lb#oz`, `lbs`, `kg`, `g`.
   The single-letter `g` is gram, the letters `kg` are kilogram, and `lb#oz` reads the hash
   symbol. A keeper hears letters, not units. Clear names already exist in
   `WEIGHT_UNIT_OPTIONS`: `Pounds & Oz`, `Pounds # Oz (7#6)`, `Decimal Pounds`,
   `Kilograms (Metric)`, `Grams (Metric)`.

2. **SR-2 — Birth Date reads as four controls with every word twice.** Screen: Add Rabbit
   Record form, Birth Date. The tree says `Date "Birth Date"` with
   `spinbutton "Month Month"`, `spinbutton "Day Day"`, `spinbutton "Year Year"` and
   `button "Show date picker Show date picker"`. A keeper hears "Month Month, Day Day, Year
   Year" before reaching the date picker. Clear names: one `Birth Date` control, or
   `Month`, `Day`, `Year` and `Show date picker` once each.

3. **SR-3 — The Add dialog is called Register Rabbit, but the heading says Add Rabbit
   Record.** Screen: Add Rabbit Record dialog. The Herd door says `Add Rabbit`, the visible
   heading says `Add Rabbit Record`, and the dialog name is `Register Rabbit`. A keeper hears
   two different names for the same form. Clear name: `Add Rabbit Record`.

4. **SR-4 — Weight field names read as symbols (owner ruling; Breed split is separate).**
   Screen: Add Rabbit Record form, Weight. The field reads `Weight (lb#oz or decimal lbs)` or
   `Weight (decimal lbs)`, and `lb#oz` reads as pound-hash-ounce. AR's 2026-12-16 ruling sets
   SR-4 to the weight field: old `Weight (lb#oz or decimal lbs)` / `Weight (decimal lbs)` ->
   new `Weight in pounds and ounces` for `lb#oz` and `lbs / oz`. The walk also recorded the
   Breed field split into `combobox "Breed"` plus `button "Open Breed options"`; that split
   is outside SR-4 after the ruling and stays open.

5. **SR-5 — Every Herd row button starts with a letter from the avatar.** Screen: Herd list
   rows and Herd after save. A screen reader says
   `C Cinnamon Hollow Ember NZR-104 Sample Doe · New Zealand Red · Active 10 lb 9 oz COI 0.0% · 14/14`
   and `S Screen Reader Walk Doe · · Active Unweighed COI 0.0% · 0/14`. The first word is the
   decorative initial, not the animal name. Clear change: hide the avatar initial from the
   accessibility tree, or start the name with `Open record for …`.

6. **SR-6 — The saved notice's dismiss button says only Dismiss.** Screen: Herd after save,
   toast. A screen reader says `Dismiss` (button). The install notice above says
   `Dismiss install offer`. Clear name: `Dismiss save notice`.

7. **SR-7 — Missed / False does not say what it does.** Screen: Species Hub (Dashboard),
   Expected Kindling Check row. A screen reader says `Missed / False` (button). Clear name:
   `Mark expected kindling as missed or false`.

### Every control on the way

Exact accessible names from CDP `Accessibility.getFullAXTree`. A name is **clear** when the
role and name tell a keeper what the control is; **vague** means the name exists but is
unclear, duplicated or mismatched; **nothing** means an empty name.

#### Shared chrome at 390 × 844 (9 controls on each screen)

| Control | Screen | What a screen reader says | Verdict |
| --- | --- | --- | --- |
| Skip link | Shared chrome | link `Skip to main content` | Clear |
| Brand link | Shared chrome | link `The Free Pedigree Project` | Clear |
| Admin icon | Shared chrome | button `Admin` (description `Admin — modules`) | Clear |
| Settings icon | Shared chrome | button `Settings` (description `Settings (Shortcut: S)`) | Clear |
| All Species tab | Bottom nav | button `All Species` | Clear |
| Dashboard tab | Bottom nav | button `Dashboard` | Clear |
| Herd tab | Bottom nav | button `Herd` | Clear |
| Breeding tab | Bottom nav | button `Breeding` | Clear |
| Pedigree tab | Bottom nav | button `Pedigree` | Clear |

#### Species Hub (Dashboard) — 74 control occurrences at capture

| Control | Screen | What a screen reader says | Verdict |
| --- | --- | --- | --- |
| Install app | Dashboard | button `Install app` (description `Installing the app adds it to your Home screen…`) | Clear |
| Dismiss install offer | Dashboard | button `Dismiss install offer` | Clear |
| Species picker (combobox + 2 options) | Dashboard | combobox `Species:`; options `Rabbit`, `All Species — choose another…` | Clear |
| Hide strip | Dashboard | button `Hide strip` | Clear |
| Bench Mode | Dashboard | button `Bench Mode Fast row weights, BCS & trims` | Clear |
| Rabbit Memo Pad | Dashboard | button `Rabbit Memo Pad Open the permanent Memo Pad` | Clear |
| Summary cards (3) | Dashboard | buttons `Rabbit Herd 293 (11 active)`, `Kindlings 2 active`, `Open Chores 5` | Clear |
| Breeding card and sort handles (9) | Dashboard | buttons `Open Breeding Lab`; `Edit pairing Copper Creek Crimson Clover × Copper Creek Firestorm in the pairing logger`; `Edit pairing Copper Creek Crimson Clover × Copper Creek Firestorm`; `Edit pairing Copper Creek Rabbitry Ember Cross × Copper Creek Rabbitry Regent in the pairing logger`; `Edit pairing Copper Creek Rabbitry Ember Cross × Copper Creek Rabbitry Regent`; `Move Upcoming Kindlings & Active Pairings up` (disabled, focusable false); `Move Upcoming Kindlings & Active Pairings down`; `Move Rabbit Master Task List up`; `Move Rabbit Master Task List down` | Clear |
| Task list header (7) | Dashboard | buttons `List`, `Gantt`, `Print list`, `Clear outdated tasks`, `Open (5)`, `Done (2)`, `Add Chore` | Clear |
| Task row actions (28) | Dashboard | buttons `Complete Pre-Kindling Health & Bedding Check: Copper Creek Crimson Clover`; `Copper Creek Crimson Clover` (5 times); `Add Pre-Kindling Health & Bedding Check: Copper Creek Crimson Clover to system calendar`; `Copy app link for Pre-Kindling Health & Bedding Check: Copper Creek Crimson Clover`; `Delete chore Pre-Kindling Health & Bedding Check: Copper Creek Crimson Clover`; `Complete Expected Kindling Check & Kit Count: Copper Creek Crimson Clover (× Copper Creek Firestorm)`; `Record Kindling`; `Missed / False`; `Add Expected Kindling Check & Kit Count: Copper Creek Crimson Clover (× Copper Creek Firestorm) to system calendar`; `Copy app link for Expected Kindling Check & Kit Count: Copper Creek Crimson Clover (× Copper Creek Firestorm)`; `Delete chore Expected Kindling Check & Kit Count: Copper Creek Crimson Clover (× Copper Creek Firestorm)`; `Complete Remove & Clean Nestbox: Copper Creek Crimson Clover (× Copper Creek Firestorm)`; `Add Remove & Clean Nestbox: Copper Creek Crimson Clover (× Copper Creek Firestorm) to system calendar`; `Copy app link for Remove & Clean Nestbox: Copper Creek Crimson Clover (× Copper Creek Firestorm)`; `Delete chore Remove & Clean Nestbox: Copper Creek Crimson Clover (× Copper Creek Firestorm)`; `Complete Wean Kits: Copper Creek Crimson Clover (× Copper Creek Firestorm)`; `Record Weaning`; `Add Wean Kits: Copper Creek Crimson Clover (× Copper Creek Firestorm) to system calendar`; `Copy app link for Wean Kits: Copper Creek Crimson Clover (× Copper Creek Firestorm)`; `Delete chore Wean Kits: Copper Creek Crimson Clover (× Copper Creek Firestorm)`; `Complete Rebreed Readiness Check: Copper Creek Crimson Clover`; `Add Rebreed Readiness Check: Copper Creek Crimson Clover to system calendar`; `Copy app link for Rebreed Readiness Check: Copper Creek Crimson Clover`; `Delete chore Rebreed Readiness Check: Copper Creek Crimson Clover` | Clear, except `Missed / False` **vague** (SR-7) |
| Rabbit Hub Settings (9) | Dashboard | buttons `App Settings`, `Import / Export Hub`, `Pin Rabbit as Startup Page`, `Edit Rabbit Schedule, Weight Unit & Milestones`, `Delete Sample Data (293 rabbits, 3 breedings, 7 chores, 1 photo, 13 cages, 8 care logs, 2 shows)`, `Backup Rabbit (.ZIP)`, `Migrate All Rabbit Stock`, `Clear Non-Testing Data (unavailable: no records of your own)` (focusable false), `Delete All Rabbit Records (327)` | Clear |

#### Herd list before Add Rabbit — 56 control occurrences

| Control | Screen | What a screen reader says | Verdict |
| --- | --- | --- | --- |
| Install app / dismiss | Herd | button `Install app` (description full install sentence); button `Dismiss install offer` | Clear |
| Species picker (combobox + 2 options) | Herd | combobox `Species:`; options `Rabbit`, `All Species — choose another…` | Clear |
| Herd status (combobox + 2 options) | Herd | combobox `Herd status`; options `Active (11)`, `Archived (282)` | Clear |
| Sex (combobox + 3 options) | Herd | combobox `Sex`; options `All`, `Bucks (5)`, `Does (6)` | Clear |
| Age (combobox + 3 options) | Herd | combobox `Age`; options `Adults (7)`, `Juniors (4)`, `Kits (0)` | Clear |
| Sample rabbits toggle | Herd | button `Sample rabbits` (pressed false) | Clear |
| Sort herd list (combobox + 7 options) | Herd | combobox `Sort herd list`; options `Sort: Default Order`, `Sort: Conflicts First`, `Sort: Withdrawal Clear Date`, `Sort: Name (A–Z)`, `Sort: Ear Tattoo / ID`, `Sort: Newest DOB`, `Sort: Breed (A–Z)` | Clear |
| Herd breed view (combobox + 2 options) | Herd | combobox `Herd breed view` (description `Saved for Rabbit: another species keeps its own choice`); options `Herd view: All breeds together`, `Herd view: One breed at a time` | Clear |
| Bench | Herd | button `Bench` (description `Open fast sequential Bench entry mode (Shortcut: K)`) | Clear |
| Add Rabbit | Herd | button `Add Rabbit` | Clear |
| Search box | Herd | textbox `Search Rabbit by name, Ear Tattoo, breed, variety` | Clear |
| Herd list region | Herd | region `Rabbit herd list` | Clear |
| Select all shown | Herd | checkbox `Select All Shown (7)` | Clear |
| Seven animal rows (7 buttons) | Herd | `C Cinnamon Hollow Ember NZR-104 Sample Doe · New Zealand Red · Active 10 lb 9 oz COI 0.0% · 14/14`; `C Copper Creek Crimson Clover NZR-202 Sample Doe · New Zealand Red · Active 10 lb 12 oz COI 0.0% · 14/14`; `C Copper Creek Firestorm NZR-201 Sample Buck · New Zealand Red · Active 10 lb 4 oz COI 0.0% · 14/14`; `C Copper Creek Rabbitry Ember Cross NZR-405 Sample Doe · New Zealand × Californian Red · Active 10 lb 1 oz COI 0.0% · 14/14`; `C Copper Creek Rabbitry Ivy NZR-407 Sample Doe · Californian Red · Active 10 lb 2 oz COI 25.0% · 14/14`; `C Copper Creek Rabbitry Regent NZR-403 Sample Buck · Californian Red · Active 10 lb 4 oz COI 0.0% · 14/14`; `C Copper Creek Rabbitry Tansy NZR-404 Sample Doe · Californian Red · Active 10 lb 9 oz COI 0.0% · 14/14` | Clear content, but each starts with avatar letter `C` (SR-5) |
| Seven row checkboxes | Herd | `Select Cinnamon Hollow Ember`, `Select Copper Creek Crimson Clover`, `Select Copper Creek Firestorm`, `Select Copper Creek Rabbitry Ember Cross`, `Select Copper Creek Rabbitry Ivy`, `Select Copper Creek Rabbitry Regent`, `Select Copper Creek Rabbitry Tansy` | Clear |

#### Sample-before-add dialog — 2 controls

| Control | Screen | What a screen reader says | Verdict |
| --- | --- | --- | --- |
| Dialog | Sample dialog | dialog `Sample rabbit data is still here` | Clear |
| Remove sample records | Sample dialog | button `Remove 327 sample records, then add` | Clear |
| Keep both | Sample dialog | button `Keep both` | Clear |

#### Add Rabbit Record dialog — 117 control occurrences with both panels and Breed list open

| Control | Screen | What a screen reader says | Verdict |
| --- | --- | --- | --- |
| Dialog | Add Rabbit form | dialog `Register Rabbit` (visible heading `Add Rabbit Record`) | Vague (SR-3) |
| Header and footer buttons (3) | Add Rabbit form | buttons `Close modal`, `Cancel`, `Save Rabbit` | Clear |
| Name and ID (2) | Add Rabbit form | textboxes `Animal Name *`, `Ear Tattoo / Tag ID` | Clear |
| Herd Status select (1 + 7 options) | Add Rabbit form | combobox `Herd Status`; options `Kit`, `Active`, `Junior`, `Retired`, `Archived`, `Sold`, `Deceased` | Clear |
| Sex toggles (3) | Add Rabbit form | buttons `Buck` (pressed false), `Doe` (pressed true), `Unknown` | Clear |
| Optional panels (2) | Add Rabbit form | `More details (optional) — ownership, cost, sale and cull`; `More details (optional) — genetics, registry numbers and notes` | Clear |
| Ownership buttons (3) | Add Rabbit form | buttons `Owned` (pressed true), `Reference`, `Outside` | Clear |
| Optional checkboxes (3) | Add Rabbit form | checkboxes `Archived / Non-Active (Retain for Pedigrees Only) Moves this animal out of the active herd and active chores while keeping its lineage available when linking pedigrees.`; `Needs Attention (Review / Complete Record) Shows a reminder on Home & Species Hub until details (ear tattoo / id, pedigree, breed) are finished. Uncheck once resolved.`; `Cull — remove from breeding The animal leaves the working herd and the breeding pickers. Choose soft (sell) or hard (terminal), with an optional date and reason.` | Clear |
| Breed field (combobox + toggle + listbox + 57 options) | Add Rabbit form | combobox `Breed`; button `Open Breed options` (then `Close Breed options`); listbox `Breed options`; 57 option buttons named `American` through `Mutt - Wool Type` (all listed below) | Vague split (SR-4); option names clear |
| Variety / Color | Add Rabbit form | combobox `Variety / Color` | Clear |
| Birth Date (Date + 4 subcontrols) | Add Rabbit form | `Date "Birth Date"`; spinbuttons `Month Month`, `Day Day`, `Year Year`; button `Show date picker Show date picker` | Vague (SR-2) |
| Weight (2 controls) | Add Rabbit form | spinbutton `Weight (decimal lbs)`; combobox `Weight unit` | Clear names |
| Weight unit options (5) | Add Rabbit form | options `lbs / oz`, `lb#oz`, `lbs`, `kg`, `g` | Vague (SR-1): `g` and `kg` read as letters; `lb#oz` reads a symbol |
| Parents (3 controls + 13 options) | Add Rabbit form | checkbox `Include Archived (282)`; combobox `Sire (Buck)` with `Unknown / Foundation Buck`, `Copper Creek Blaze (NZR-302)`, `Copper Creek Firestorm (NZR-201)`, `Copper Creek Rabbitry Cinder Cross (NZR-406)`, `Copper Creek Rabbitry Onyx (NZR-408)`, `Copper Creek Rabbitry Regent (NZR-403)`; combobox `Dam (Doe)` with `Unknown / Foundation Doe`, `Cinnamon Hollow Ember (NZR-104)`, `Copper Creek Crimson Clover (NZR-202)`, `Copper Creek Rabbitry Ember Cross (NZR-405)`, `Copper Creek Rabbitry Ivy (NZR-407)`, `Copper Creek Rabbitry Tansy (NZR-404)`, `Copper Creek Ruby Rose (NZR-301)` | Clear |
| Genetics and notes (4) | Add Rabbit form | textboxes `Registration #`, `Breeder`, `Owner`, `Animal Notes` | Clear |
| Photo button | Add Rabbit form | button `+ Select Photo(s)` | Clear |

The 57 breed option names, in order: `American`, `American Fuzzy Lop`, `American Sable`,
`English Angora`, `French Angora`, `Satin Angora`, `Giant Angora`, `Argente Brun`,
`Belgian Hare`, `Beveren`, `Blanc de Hotot`, `Blue Holicer`, `Britannia Petite`, `Californian`,
`Champagne d'Argent`, `Checkered Giant`, `American Chinchilla`, `Giant Chinchilla`,
`Standard Chinchilla`, `Cinnamon`, `Creme d'Argent`, `Czech Frosty`, `Dutch`, `Dwarf Hotot`,
`Dwarf Papillon`, `English Spot`, `Flemish Giant`, `Florida White`, `Harlequin`, `Havana`,
`Himalayan`, `Holland Lop`, `Jersey Wooly`, `Lilac`, `Lionhead`, `English Lop`, `French Lop`,
`Mini Lop`, `Mini Californian`, `Mini Rex`, `Mini Satin`, `Netherland Dwarf`, `New Zealand`,
`Palomino`, `Polish`, `Rex`, `Rhinelander`, `Satin`, `Silver`, `Silver Fox`, `Silver Marten`,
`Tan`, `Thrianta`, `Mutt - Meat Type`, `Mutt - Pet Type`, `Mutt - Giant Type`,
`Mutt - Wool Type`.

#### Herd after save — 61 control occurrences (changes and new controls)

| Control | Screen | What a screen reader says | Verdict |
| --- | --- | --- | --- |
| Backup notice buttons (3) | Herd after save | buttons `Save to Vault`, `Open Backups`, `Snooze 24h` | Clear |
| Saved-notice dismiss | Herd after save toast | button `Dismiss` | Vague (SR-6) |
| New animal row | Herd after save | button `S Screen Reader Walk Doe · · Active Unweighed COI 0.0% · 0/14` | Clear content, starts with avatar letter `S` (SR-5) |
| New row checkbox | Herd after save | checkbox `Select Screen Reader Walk` | Clear |
| All other Herd controls | Herd after save | Same names as the Herd table above, with counters updated (`Active (12)`, `Select All Shown (8)`) | Clear |

### Screenshots

All 10 captures are 390 × 844 from the live preview build `e60b7ec8`:

- [Species Hub / Dashboard](../state/screen-reader-flow-2026-12-16/08-dashboard-home.png)
- [Herd list top](../state/screen-reader-flow-2026-12-16/04-herd-list-top.png)
- [Herd list bottom](../state/screen-reader-flow-2026-12-16/05-herd-list-bottom.png)
- [Sample rabbit data is still here dialog](../state/screen-reader-flow-2026-12-16/09-sample-before-add-dialog.png)
- [Add Rabbit Record top](../state/screen-reader-flow-2026-12-16/10-add-rabbit-form-top.png)
- [Add Rabbit Record optional details open](../state/screen-reader-flow-2026-12-16/11-add-rabbit-form-details.png)
- [Add Rabbit Record Breed list open](../state/screen-reader-flow-2026-12-16/12-add-rabbit-breed-list.png)
- [Add Rabbit Record with name entered](../state/screen-reader-flow-2026-12-16/13-add-rabbit-filled-top.png)
- [Add Rabbit Record bottom and Save Rabbit](../state/screen-reader-flow-2026-12-16/14-add-rabbit-bottom.png)
- [Herd after save: toast, Active (12) and new row](../state/screen-reader-flow-2026-12-16/15-herd-after-save.png)

### How this was checked and what was not proved

- **Method:** Playwright in the preview browser at viewport 390 × 844 (the viewport was set in
  each script because it resets between calls), Chromium 158, live preview
  `https://askkim.github.io/A3-5/`. Accessible names came from CDP
  `Accessibility.getFullAXTree` for every visible, non-inert node with an interactive role,
  including options and disclosure triangles; names were filtered for empty, number-only,
  single-letter and punctuation-only values. Screenshots were taken with `page.screenshot` at
  390 × 844.
- **Not a real screen reader:** no VoiceOver, TalkBack, NVDA or JAWS run was made. The
  Chromium accessibility tree is what the browser exposes, not a full spoken utterance or
  touch-exploration session.
- **Scope:** one Rabbit flow only. First-run setup was completed before the captured flow to
  load the sample herd (293 animals, 327 records); the setup screens are not counted in the
  310 controls. The live preview build is `e60b7ec8`; fresh `origin/main` at walk time was
  `d4e760e19`, so no local build of the fresh tip was walked.
- **No code or copy was changed.** Defects SR-1 to SR-7 are records only.

## PART 2 — FOR AI / DEVELOPERS

- **Live build stamp:** fetched in the browser from `./build.json`:
  `{"entry":"assets/index-Ds7I8yup.js","appVersion":"0.1.0-alpha.3","builtAt":"2026-12-16T10:41:54.836Z","commit":"e60b7ec8","dev":false}`.
- **Prefixes and counts:** each screen capture was filtered to nodes with role in
  `button, link, textbox, combobox, checkbox, radio, menuitem, tab, option, switch, slider,
  spinbutton, listbox, searchbox, dialog, alertdialog, row, gridcell, columnheader, treeitem,
  menuitemcheckbox, menuitemradio, DisclosureTriangle, Date, DateTime`, or a focusable node;
  `RootWebArea`, `main`, `region`, `dialog` and `listbox` containers were excluded from the
  control counts. The counts include repeated option nodes and repeated row buttons. The Add
  Rabbit form with both optional panels open had 60 controls; opening the Breed list added 57
  breed option buttons and swapped `Open Breed options` for `Close Breed options`, giving 117.
  The Herd after-save state was captured while the toast was still visible.
- **Source inspection (read-only, code search only):** the weight unit short labels and
  full labels sit in `src/domain/models/primitives.ts:140-146`; the Breed toggle names sit in
  `src/components/BreedPicker.tsx:318`; the `Missed / False` button sits in
  `src/components/speciesDashboard/TaskCheckoffTray.tsx:166`. No source or copy was changed
  in this walk.
- **Defect ids:** `SR-1` weight unit abbreviations, `SR-2` duplicated Birth Date names,
  `SR-3` dialog name mismatch, `SR-4` Breed split into two controls, `SR-5` Herd row avatar
  initial, `SR-6` toast `Dismiss`, `SR-7` `Missed / False`. No decision, budget, ceiling,
  gate, prompt, scorecard, deploy or keep-off file was changed.
