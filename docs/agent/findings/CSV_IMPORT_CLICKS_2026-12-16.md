SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Herd CSV import: the press count and the conflicting words (2026-12-16)

**Last-Edited Timestamp:** 2026-12-16

## PART 1 — FOR HUMANS

**Short answer:** the herd CSV import takes **4 presses and 0 typed fields** to put the imported
animals on the Herd screen (3 presses on the app plus 1 file-picker selection), on an empty workspace
and on an existing herd with no value conflicts. If the file changes a value already in the herd,
the keeper needs **one more press** (`Use All Incoming`) to make that change land, because the
preview keeps the current value by default. The screen says **two** different one-press stories at
once — `Import 4 Animals From This Export` and `Merge 4 Animals Into This App` — while another line
says `Nothing new will be added`, and the hub calls the app's own file an `External Platform
Importer` for `Other platforms`. No app code, wording or test changed in this walk.

### How this was measured

- **Build:** the production keeper build from `npm run build` on fresh `origin/main`
  **`8cf7ec86f`**, served with `vite preview` (not the dev server), at 390 × 844 and 1280 × 900.
  After the walk, `main` moved to `1248f8cb7`; its CSV-path change handles empty picked files
  (`IMP-622` picker fix), not the non-empty walk file below.
- **Browser:** real headless Chromium 159 through Playwright on `http://127.0.0.1:3022`. The
  viewport is 390 × 844 and 1280 × 900; no touch emulation. Both widths showed the same sentences
  and counts.
- **Files:** one invented 41-column Herd Records Spreadsheet (the app's own roster export shape),
  `silverbrook-herd.csv` (3 rabbits: Silverbrook Juniper, SB-101; Silverbrook Clover, SB-102;
  Silverbrook Rowan, SB-103), and `silverbrook-herd-update.csv` (the same 3 plus Silverbrook
  Willow, SB-104, with `Cage_Location` `Barn A` where the first file was blank). A conflict file
  changed Juniper's weight `8 lb 4 oz` → `8 lb 10 oz` and the cage `Barn A` → `Barn B`. A sample
  workspace held the app's 293 sample rabbits and 327 sample records.
- **Press definition:** one click/tap on a control, including one selection in the system file
  picker. Typed fields: keys typed into text inputs. Scrolling and reading are not presses. A
  desktop file picker that needs a separate **Open** click adds one OS press and does not change
  the app-press count. `npx`/keyboard shortcuts were not used; the real visible controls were
  pressed.

### The counts

| Workspace | In-app presses | File-picker selections | Total to the Herd list | Typed fields | What lands |
| --- | ---: | ---: | ---: | ---: | --- |
| Empty workspace — first import | 3 | 1 | **4** | **0** | 3 new animals, 3 weights; Herd shows Active (3) |
| Existing herd — update, no conflicts (3 matched + 1 new, blank field filled) | 3 | 1 | **4** | **0** | 1 new animal, 1 weight, 3 matched; Herd shows Active (4) |
| Existing herd — update with changed weight/cage | 4 | 1 | **5** | **0** | 0 new animals, 1 weight saved, 4 matched; the extra press is `Use All Incoming` |
| Existing herd — all rows already match | 3 | 1 | **4** | **0** | 0 new animals; Herd unchanged |
| Sample-herd workspace — first import | 3 | 1 | **4** | **0** | 3 new animals, 1 weight; 327 sample Rabbit records removed |

The exact press sequences (all at both widths):

1. **Empty workspace (4 total):** `Import Herd Roster (.CSV)` on the hub → choose
   `silverbrook-herd.csv` in the file picker → `Merge 3 Animals Into This App` → `Herd` in the
   navigation to see Silverbrook Clover, Silverbrook Juniper and Silverbrook Rowan. Stop at the
   receipt on the hub: 3 total (2 app presses + the picker).
2. **Existing herd, update (4 total):** `Import Herd Roster (.CSV)` → choose
   `silverbrook-herd-update.csv` → `Merge 4 Animals Into This App` → `Herd`. The Herd list gains
   Silverbrook Willow and shows Active (4). Stop at the receipt: 3 total.
3. **Existing herd, changed weight/cage (5 total):** `Import Herd Roster (.CSV)` → choose the
   conflict file → `Use All Incoming` → `Merge 4 Animals (4 Conflict Choices Applied) Into This
   App` → `Herd`. Pressing the Merge button without `Use All Incoming` is enabled and takes 4
   total presses, but the preset choices are **current value**, so the changed weight and cage do
   not land. `Keep All Current` or one `Incoming Import` choice per field replaces `Use All
   Incoming`; one changed weight alone is 1 extra press, more fields are more presses unless the
   bulk `Use All Incoming` is used.
4. **Existing herd, all rows match (4 total):** same buttons as the update path through
   `Merge 4 Animals Into This App` → `Herd`. The herd still has the same 4 animals.
5. **Sample-herd workspace (4 total):** same buttons as the empty path through
   `Merge 3 Animals Into This App` → `Herd`. The three file rabbits replace the 293 sample
   animals and 34 other sample records.

There are **no typed fields** anywhere: the species, source platform and column mapping all open
with defaults; the file picker is the only input.

### What a keeper must do, and the press that could go

- **To add a first herd:** press the CSV door, pick the file, press the one commit button, press
  Herd. The review is a real safety stop: the hub promises `It opens in the review panel below
  before anything is written.`, so the commit press is not a spare press.
- **To update an existing herd:** the same four presses, **except** when a field differs. Then the
  keeper must also press `Use All Incoming` (or one incoming value per field); without it the
  button is enabled but the preset is `Current in App`, so the expected update silently does not
  land.
- **The press that could go without changing data:** the **`Import N Animals From This Export`**
  button in the self-export card. It and the bottom `Merge N Animals Into This App` button call the
  same commit handler (`ImportMappingSection.tsx:183-200` and `ImportCommitSection.tsx:126-151`).
  A keeper presses only one, so this does not cut a required press; it removes a second competing
  commit button and the `one press` claim that sits beside the review's own two buttons. If the
  owner wants fewer *required* presses, the only candidate is the conflict choice above; removing
  that means changing the default from current to incoming (a data rule, not layout) and is left
  for the owner.

### The sentences the keeper reads, in order

Every sentence below is quoted from the rendered screen at both widths, in reading order. The
invented names, counts and file sizes are from the walk files. Boilerplate field labels and
navigation labels are named only where they carry an outcome claim. Sections 01, 03 and the 2C
calendar card are outside the CSV path and not listed.

#### Import hub — before pressing `Import Herd Roster (.CSV)`

> Restore or merge native Pedigree backup files first, or import records from the external
> platforms below.

> Inspect and restore native .JSON, .ZIP (Complete or Photos-Only), or raw .SQLITE backups. Import
> the app’s own Herd Records Spreadsheet (.CSV) here; other programs’ spreadsheets go in 2B below.

> Import Herd Roster (.CSV) reads the Herd Records Spreadsheet this app writes in 01 · System
> Backup. It opens in the review panel below before anything is written. Kintracs, ZooEasy, Hutch,
> Everbreed, CattleMax and other programs’ spreadsheets stay in 2B below.

> Photos-Only (.ZIP) archives hydrate cleanly onto matching animals in Merge mode without
> overwriting existing herd records. Full Replaces automatically create a local safety backup
> first.

Visible buttons in 2A: `Merge (.JSON / .ZIP)`, `Restore / Replace (.JSON / .ZIP)`,
`Load .SQLITE File`, `Import Herd Roster (.CSV)`.

> Other programs’ spreadsheets and JSON pedigrees. The app’s own Herd Records Spreadsheet (.CSV)
> is imported in 2A above.

Panel heading: `External Platform Importer`, `Other platforms · CSV · JSON`. Fields: `Source
Platform`, `Spreadsheet & JSON Pedigree Importer`, `Default Species (Pick from list or type
custom)`.

> Imports other programs’ spreadsheets — Kintracs / ZooEasy / Hutch / Everbreed / CattleMax
> multi-generation CSV/TSV/pipe files (UTF-8, UTF-16, or Windows-1252) — and generic JSON pedigrees.
> For the app’s own Herd Records Spreadsheet (.CSV), use Import Herd Roster (.CSV) in 2A above.

> Drop another program’s CSV/TSV spreadsheets (even wide sheets with Sire/Dam/Grandparents
> columns), `.JSON` files, or `.ZIP` bundles. Binary `.PDF` or `.XLSX` files will display safe
> export instructions instead of crashing.

> Smart Merge & Image Compression: New custom species get a dedicated schedule, preexisting
> workspace animals let you resolve any contradicting fields side-by-side, and incoming photos are
> automatically WebP-optimized.

Buttons: `Select CSV / JSON / .ZIP File(s)`, `Download Starter CSV Template`.

#### Review — after the file is picked, before the commit press

The hub's 2B heading, `External Platform Importer`, `Other platforms · CSV · JSON`, the two
other-programs paragraphs and the `Smart Merge & Image Compression:` sentence above stay at the
top of the review screen. Then, in order:

- Labels: `Add Another File (#2)`, `Download Starter CSV Template`, `Clear Staged Files`,
  `Staged Files (1):`, `File #1:`; file `silverbrook-herd.csv` `(961 B)` or
  `silverbrook-herd-update.csv` `(1.1 KB)`.
- Summary cards: `Animals & Ancestors` / `3` or `4` / `0 parent links` (or `0 parent links · 3
  matched existing animals` / `0 parent links · 4 matched existing animals`); `Breedings /
  Litters` / `0` / `0 groups/locations`; `Weights & Care Logs` / `3` or `4` / `0 care logs · 0
  scheduled chores`; `Matched Photos` / `0` / `None in ZIP`; `Isolated Species Detected: Rabbit`.

**Sample-herd workspace only** (same position, before the column sentence):

> Sample data will be replaced: importing Rabbit will replace 327 sample Rabbit records (293 sample
> animals plus 34 other sample records) with the 3 Rabbit animals from this file.

**Every review, in order:**

> All 41 columns are accounted for: 38 mapped, 3 rebuilt by the app.

> You can change any column mapping before merging. Sample cell values are shown for each header.

> Rebuilt by the app: Lineage_Potential_Carriers, Photo_Count, Primary_Photo_File.

> This file is the app's own herd roster export. You can import it in one press; the column list
> is still here if you want to check it.

Button: `View 41 columns`; button: `Import 3 Animals From This Export` (or `Import 4 Animals From
This Export`).

> Herd Lifecycle Classification: 3 animals · 3 active · 0 archived

> Deceased, sold, retired, or ancestor-only animals are tagged Archived (kept for pedigrees, left
> out of active workspace tasks).

Button: `Review Active / Archived (3 animals)` (or `(4 animals)`).

**Existing herd, update — 3 matched and 1 new, no contradictions:**

> Matched 3 existing animals already in this workspace with zero data contradictions — importing
> will add 1 new animal and fill any blank fields, pedigree links, logs, and photos on the matched
> animals.

**Existing herd — all 4 animals already matched:**

> Nothing new will be added: all 4 animals in this file are already in this workspace.

**Existing herd — 4 animals, 5 contradicting fields:**

> Preexisting Animal Contradictions Detected (4 animals · 5 fields)

> These animals already exist in this app with different values. Click the value you want to keep
> for each contradicting field below (or apply a bulk rule).

Bulk buttons: `Keep All Current`, `Use All Incoming`. Each animal row shows its name, `Matched by
ID`, its conflict count, `All Current`, `All Incoming`, and the `CURRENT IN APP` / `INCOMING
IMPORT` values (e.g. Weight `8 lb 4 oz` / `8 lb 10 oz`; Cage / Group Location `Barn A` / `Barn B`),
followed by the same `Nothing new will be added: all 4 animals in this file are already in this
workspace.` warning.

**Every review — bottom controls:**

Button: `Inspect CSV file & detected columns (1 table)`.

Commit button: `Merge 3 Animals Into This App` (empty workspace), `Merge 4 Animals Into This App`
(update or all-matched), or `Merge 4 Animals (4 Conflict Choices Applied) Into This App`
(conflict preview).

#### Receipt — after the commit press

**Empty workspace — first import:**

Toast:

> Spreadsheet & JSON Pedigree Importer import complete: 3 new animals (0 parent links), 3 weights
> saved on the animals, 0 breedings, 0 care journal entries.

Hub line in the Imports section:

> Import worked: 3 animals and 3 weights added from Spreadsheet & JSON Pedigree Importer.

Receipt card:

> Import receipt — Spreadsheet & JSON Pedigree Importer

> Came in: 3 animal rows from a 3-row file.

> Already in your herd: 0 matched existing animals.

> New animals added: 3.

> Left out: 0 rows — every row had an animal name or ear tag.

Button: `Close Receipt`. The Herd screen then shows `Active (3)` and the three names.

**Existing herd — update (3 matched + 1 new):**

Toast:

> Spreadsheet & JSON Pedigree Importer import complete: 1 new animal (0 parent links), 1 weight
> saved on the animals, 0 breedings, 0 care journal entries.

Hub line:

> Import worked: 1 animal and 1 weight added from Spreadsheet & JSON Pedigree Importer.

Receipt: `Import receipt — Spreadsheet & JSON Pedigree Importer`; `Came in: 4 animal rows from a
4-row file.`; `Already in your herd: 3 matched existing animals.`; `New animal added: 1.`; `Left
out: 0 rows — every row had an animal name or ear tag.` The Herd screen shows `Active (4)`.

**Existing herd — updated weight/cage after `Use All Incoming`:**

Toast:

> Spreadsheet & JSON Pedigree Importer import complete: 4 rows matched to animals already in your
> herd; no new animals added; 1 weight saved on the animals. Nothing new will be added: all 4
> animals in this file are already in this workspace.

Hub line:

> Import worked: 1 weight added from Spreadsheet & JSON Pedigree Importer.

Receipt: `Import receipt — Spreadsheet & JSON Pedigree Importer`; `Came in: 4 animal rows from a
4-row file.`; `Already in your herd: 4 matched existing animals.`; `New animals added: 0.`; `Left
out: 0 rows — every row had an animal name or ear tag.`

**Existing herd — all rows matched:**

Toast:

> Spreadsheet & JSON Pedigree Importer import complete: 4 rows matched to animals already in your
> herd; no new animals added. Nothing new will be added: all 4 animals in this file are already
> in this workspace.

Hub line:

> Import worked. Every row in this file already exists in your herd.

Receipt: `Import receipt — Spreadsheet & JSON Pedigree Importer`; `Came in: 4 animal rows from a
4-row file.`; `Already in your herd: 4 matched existing animals.`; `New animals added: 0.`; `Left
out: 0 rows — every row had an animal name or ear tag.`

**Sample-herd workspace:**

Toast:

> Spreadsheet & JSON Pedigree Importer import complete: 3 new animals (0 parent links), 3 weights
> saved on the animals, 0 breedings, 0 care journal entries. Removed 327 of the app's own starter
> Rabbit records (sample data the app added, not your records).

Hub line:

> Import worked: 3 animals and 3 weights added from Spreadsheet & JSON Pedigree Importer.

Receipt: the same receipt as the empty workspace plus `Removed 327 of the app's own starter
Rabbit records (sample data the app added, not your records).`

### Where the sentences contradict each other, line by line

| # | Line A (screen) | Line B (same or next screen) | Conflict |
| ---: | --- | --- | --- |
| 1 | Hub 2A: `Restore / Replace (.JSON / .ZIP)` and `Full Replaces automatically create a local safety backup first.` | Hub 2A, same card: `Import Herd Roster (.CSV)` and `It opens in the review panel below before anything is written.` | **Replace** belongs to the backup archive button, not the CSV button, but it sits in the same card; a keeper reads the CSV door as replacing rabbits. |
| 2 | Hub 2A: `other programs’ spreadsheets go in 2B below`, and `other programs’ spreadsheets stay in 2B below.` | Review header: `External Platform Importer` / `Other platforms · CSV · JSON`, then `This file is the app's own herd roster export.` | The app's own file is reviewed under the **other platforms** heading, while that heading says other programs go elsewhere. |
| 3 | Sample-herd review: `Smart Merge & Image Compression: … preexisting workspace animals let you resolve any contradicting fields side-by-side …` | Same screen: `Sample data will be replaced: importing Rabbit will replace 327 sample Rabbit records … with the 3 Rabbit animals from this file.` | One line says existing animals are kept and contradictions resolved; the other says the existing Rabbit records are replaced. |
| 4 | Review, sample and own export: `This file is the app's own herd roster export. You can import it in one press; …` | Same screen: `Import 3 Animals From This Export` **and** `Merge 3 Animals Into This App` | "One press" appears above **two** commit buttons; a keeper cannot tell which press the sentence means. |
| 5 | Review, existing update: `Import 4 Animals From This Export` and `Merge 4 Animals Into This App` | Same screen: `Matched 3 existing animals already in this workspace … importing will add 1 new animal …`; receipt later: `New animal added: 1.` | The buttons say 4 animals are imported/merged; the sentence and receipt say only 1 new animal lands and 3 already exist. |
| 6 | Review, all matched: `You can import it in one press`, `Import 4 Animals From This Export`, `Merge 4 Animals Into This App` | Same screen: `Nothing new will be added: all 4 animals in this file are already in this workspace.` | Three add/import/merge promises beside one nothing-new warning; the buttons are enabled while the warning says the press adds nothing. |
| 7 | Conflict review: `Preexisting Animal Contradictions Detected (4 animals · 5 fields)` + `Click the value you want to keep for each contradicting field below (or apply a bulk rule).` | Same screen: `Merge 4 Animals (4 Conflict Choices Applied) Into This App` (enabled before any choice), and `Nothing new will be added: all 4 animals …` | The screen asks the keeper to choose, then says 4 choices are already applied; its own code presets every field to `existing` (`conflictResolver.ts:267-398`). The warning says nothing new will be added, yet this path saves a weight and a cage. |
| 8 | Conflict receipt toast: `… no new animals added; 1 weight saved on the animals. Nothing new will be added: all 4 animals in this file are already in this workspace.` | Same toast/hub line: `Import worked: 1 weight added from Spreadsheet & JSON Pedigree Importer.` | `Nothing new will be added` is printed in the same sentence as `1 weight saved` and beside `1 weight added`. |
| 9 | All-matched hub line: `Import worked. Every row in this file already exists in your herd.` | All-matched toast/receipt: `… no new animals added. Nothing new will be added…` / `New animals added: 0.` | "Import worked" and "nothing new" say opposite outcomes for the same press. |
| 10 | All-matched review: `Smart Merge & Image Compression: … preexisting workspace animals let you resolve any contradicting fields side-by-side …` | Same screen: `Nothing new will be added: all 4 animals … already in this workspace.` | The standing 2B line promises contradiction work on existing animals even when the review says the file changes nothing. |

### Proposed minimum-change fix (for the owner to order; not applied)

The smallest fix that removes the contradictions without changing what a merge writes or dropping
the review stop:

1. **Leave one commit button.** Remove the `Import N Animals From This Export` shortcut in
   `ImportMappingSection.tsx` (lines 183-200) and change the self-export sentence to
   `This file is the app's own herd roster export. Check the columns, then use the button below.`
   The bottom `Merge … Into This App` button stays as the one commit control. This removes the
   competing press and the false `one press` claim; required presses stay 4 (3 app + picker).
2. **Say "no new animals", never "nothing new".** In `pedigreeImportEngine.ts:931`, change
   `Nothing new will be added: all N animal(s) … already in this workspace.` to
   `No new animals will be added: all N animal(s) in this file already match animals in this
   workspace.` This stays true when a weight or cage is saved. In `HubImportsPanel.tsx:98`, change
   `Import worked. Every row in this file already exists in your herd.` to
   `Nothing imported. Every row in this file already exists in your herd.`
3. **Scope "Replace" and "Other platforms" to the right doors.** In `HubImportsPanel.tsx:425-427`,
   change `Full Replaces automatically create a local safety backup first.` to `Full backup
   restores automatically create a local safety backup first.` and add after the 2A herd-roster
   paragraph: `Import Herd Roster (.CSV) matches animals already in your herd and adds new animals;
   it does not replace the workspace.` During an own-roster review, suppress the 2B
   `External Platform Importer` / `Other platforms · CSV · JSON` subtitle and the two
   other-programs paragraphs and the `Smart Merge & Image Compression:` sentence; show `Herd Roster
   CSV Review` instead. This also removes the standing "resolve contradicting fields" line from
   the sample-replacement and all-matched screens.
4. **Name the conflict default.** In `ImportCommitSection.tsx:144-150`, change
   `(N Conflict Choices Applied)` to `(N conflicts — current values kept unless changed)` so the
   button does not claim choices the keeper has not made. Keep the current-value default; it is
   the safe default and is already covered by `conflictResolver` tests.

**Red-first tests the fix needs** (write these first; each must fail on `8cf7ec86f`, then pass):

- `src/components/__tests__/externalImporterPanel.deep.render.test.tsx`:
  - `shows one commit action for the app's own herd roster export` — own export review has
    `Merge … Into This App` and no `Import … From This Export` button and no `one press` sentence
    (currently fails: two commit buttons).
  - `uses "No new animals" and not "Nothing new" when every row matches` — all-matched warning,
    toast and receipt carry the new words and no `Nothing new` (currently fails on the old
    string; update the existing expectations at lines ~868-895).
  - `keeps "No new animals" when a conflicting weight is saved` — conflict review shows the new
    warning, not `Nothing new`, and the receipt still says `1 weight saved` (currently fails).
  - `labels the own-roster review as a herd roster CSV review, not another platform` — no
    `Other platforms · CSV · JSON`, no `Imports other programs’ spreadsheets`, no `resolve any
    contradicting fields side-by-side` on the own-file review (currently fails).
  - `does not claim conflict choices are applied before the keeper chooses` — button says
    `4 conflicts — current values kept unless changed` (currently fails on `(4 Conflict Choices
    Applied)`).
- `src/components/__tests__/importOutcomeMessages.test.tsx`: `all-matched hub line says nothing
  was imported` expects `Nothing imported. Every row in this file already exists in your herd.`
  (currently fails on `Import worked.`).
- `src/domain/__tests__/csvSelfExportRoundTrip.test.ts`: update and pin
  `No new animals will be added: all 2 animals in this file already match animals in this
  workspace.` and keep the sample-replacement case from showing it (currently fails on the old
  wording at lines ~202-230).
- `src/components/__tests__/importCommitSectionCounts.test.tsx`: `names the conflict default in the
  commit button` (currently fails).
- `src/components/__tests__/importExportHubModes.render.test.tsx` (or
  `backupExportSurfaces.render.test.tsx`): `says the herd roster CSV matches and adds, and backup
  restores are the only replace path` (currently fails).
- `src/domain/__tests__/platformImportGained.test.ts`: `all-matched toast names zero new animals
  without claiming nothing changed` if the toast prefix is adjusted with the warning.

Focused red run before the fix (all must fail):
`npx vitest run src/components/__tests__/externalImporterPanel.deep.render.test.tsx
src/domain/__tests__/csvSelfExportRoundTrip.test.ts
src/components/__tests__/importOutcomeMessages.test.tsx
src/components/__tests__/importCommitSectionCounts.test.tsx
src/components/__tests__/importExportHubModes.render.test.tsx`.

**What this proposal does not change:** the merge rules, the current-value conflict default, the
review-before-write stop, the receipt counts, the two CSV doors or any title-shape rule. The
conflict-choice press stays unless the owner separately orders a default change.

### Screenshots

All 26 PNGs are in [`docs/screenshots/csv-import-clicks-2026-12-16/`](../../screenshots/csv-import-clicks-2026-12-16/),
taken at the stated viewport in the keeper preview.

| Screen state | 390 × 844 | 1280 × 900 |
| --- | --- | --- |
| Import hub before the press | [`390-empty-hub.png`](../../screenshots/csv-import-clicks-2026-12-16/390-empty-hub.png) | [`1280-empty-hub.png`](../../screenshots/csv-import-clicks-2026-12-16/1280-empty-hub.png) |
| Empty workspace review | [`390-empty-review.png`](../../screenshots/csv-import-clicks-2026-12-16/390-empty-review.png) | [`1280-empty-review.png`](../../screenshots/csv-import-clicks-2026-12-16/1280-empty-review.png) |
| Empty workspace receipt | [`390-empty-receipt.png`](../../screenshots/csv-import-clicks-2026-12-16/390-empty-receipt.png) | [`1280-empty-receipt.png`](../../screenshots/csv-import-clicks-2026-12-16/1280-empty-receipt.png) |
| Herd after empty import | [`390-empty-herd.png`](../../screenshots/csv-import-clicks-2026-12-16/390-empty-herd.png) | [`1280-empty-herd.png`](../../screenshots/csv-import-clicks-2026-12-16/1280-empty-herd.png) |
| Existing herd update review | [`390-existing-review.png`](../../screenshots/csv-import-clicks-2026-12-16/390-existing-review.png) | [`1280-existing-review.png`](../../screenshots/csv-import-clicks-2026-12-16/1280-existing-review.png) |
| Existing herd update receipt | [`390-existing-receipt.png`](../../screenshots/csv-import-clicks-2026-12-16/390-existing-receipt.png) | [`1280-existing-receipt.png`](../../screenshots/csv-import-clicks-2026-12-16/1280-existing-receipt.png) |
| Herd after update | [`390-existing-herd.png`](../../screenshots/csv-import-clicks-2026-12-16/390-existing-herd.png) | [`1280-existing-herd.png`](../../screenshots/csv-import-clicks-2026-12-16/1280-existing-herd.png) |
| All-matched review with `Nothing new` | [`390-existing-allmatched-review.png`](../../screenshots/csv-import-clicks-2026-12-16/390-existing-allmatched-review.png) | [`1280-existing-allmatched-review.png`](../../screenshots/csv-import-clicks-2026-12-16/1280-existing-allmatched-review.png) |
| All-matched receipt | [`390-existing-allmatched-receipt.png`](../../screenshots/csv-import-clicks-2026-12-16/390-existing-allmatched-receipt.png) | [`1280-existing-allmatched-receipt.png`](../../screenshots/csv-import-clicks-2026-12-16/1280-existing-allmatched-receipt.png) |
| Conflict review with default choices | [`390-existing-conflict-review.png`](../../screenshots/csv-import-clicks-2026-12-16/390-existing-conflict-review.png) | [`1280-existing-conflict-review.png`](../../screenshots/csv-import-clicks-2026-12-16/1280-existing-conflict-review.png) |
| Conflict receipt after `Use All Incoming` | [`390-existing-conflict-receipt.png`](../../screenshots/csv-import-clicks-2026-12-16/390-existing-conflict-receipt.png) | [`1280-existing-conflict-receipt.png`](../../screenshots/csv-import-clicks-2026-12-16/1280-existing-conflict-receipt.png) |
| Sample-herd replacement review | [`390-sample-review.png`](../../screenshots/csv-import-clicks-2026-12-16/390-sample-review.png) | [`1280-sample-review.png`](../../screenshots/csv-import-clicks-2026-12-16/1280-sample-review.png) |
| Sample-herd replacement receipt | [`390-sample-receipt.png`](../../screenshots/csv-import-clicks-2026-12-16/390-sample-receipt.png) | [`1280-sample-receipt.png`](../../screenshots/csv-import-clicks-2026-12-16/1280-sample-receipt.png) |

## PART 2 — FOR AI / DEVELOPERS

### Method and exact path

- Built with `npm run build` on `origin/main` `8cf7ec86f`; production chunks:
  `dist/assets/index-BV5AyUXb.js` (379,555 B) and `dist/assets/ImportExportHubScreen-CVCHmg2U.js`
  (199,225 B); served by `vite preview --host 0.0.0.0 --port 3022` (not the dev server).
- Fresh browser context per viewport; onboarding completed through Getting Started: `Use My
  Workspace` → `Use Rabbit` → `Import my records` → `Finish and open Import` → dismiss the
  ready toast. Empty workspace showed `All Records 0 animals · 0 breedings`.
- The CSV files are 41-column `HERD_ROSTER_CSV_HEADERS` exports with invented names/tags
  (`Silverbrook Juniper` SB-101, `Silverbrook Clover` SB-102, `Silverbrook Rowan` SB-103, plus
  `Silverbrook Willow` SB-104 in the update). No sample or real keeper data was changed.
- File input was opened with the real `Import Herd Roster (.CSV)` button and Playwright
  `filechooser.setFiles`; the commit button was pressed by its visible name; the Herd screen was
  reached with the visible Herd navigation control. Every state was checked at both widths; the
  `innerText` of the import panel and receipt, and the full `body` text, were recorded per step.
- A conflict run selected `Use All Incoming`, pressed `Merge 4 Animals (4 Conflict Choices
  Applied) Into This App`, and confirmed the receipt toast `1 weight saved on the animals`
  alongside `New animals added: 0.` and the old `Nothing new will be added` sentence.
- A sample-herd run used a fresh context with `Use sample herd` on Getting Started step 3
  (293 demo animals, 327 demo records), then the same 3-row file.
- **Not proved:** a real phone/touch, iOS/Android native file pickers, keyboard-only operation,
  other platforms' CSV shapes (starter template / Kintracs / Everbreed), a 0-row or invalid file,
  post-import reload, or the live Pages site. No code, copy, test, gate, budget, ceiling, decision
  row or wire entry changed in this job.

### Exact source anchors

| Claim | Source |
| --- | --- |
| 2A hub heading, description, restore buttons, replace sentence, CSV door and its paragraph | `src/components/hub/HubImportsPanel.tsx:241-427` |
| 2B hub heading/description and external panel gate | `src/components/hub/HubImportsPanel.tsx:706-745` |
| `External Platform Importer` / `Other platforms · CSV · JSON` header | `src/components/external-importer/ExternalImporterHeader.tsx:20-32` |
| `Smart Merge & Image Compression:` sentence | `src/components/external-importer/PlatformSpeciesSelector.tsx:292-300` |
| Own-export sentence, `View 41 columns` and `Import N Animals From This Export` button | `src/components/external-importer/ImportMappingSection.tsx:160-200` |
| Sample-data replacement sentence | `src/components/external-importer/ImportPreviewSection.tsx:157-178` |
| Matched-existing sentence and conflict heading/instructions | `src/components/external-importer/ImportReviewSection.tsx:335-353`, `:365-382` |
| `Nothing new will be added` warning source | `src/domain/importers/pedigreeImportEngine.ts:923-938` |
| Warning filter during sample replacement | `src/components/external-importer/ImportReviewSection.tsx:728-738` |
| Commit button label and `(N Conflict Choices Applied)` | `src/components/external-importer/ImportCommitSection.tsx:122-151` |
| Current-value default for contradictions | `src/domain/importers/conflictResolver.ts:267-416` |
| Receipt card strings | `src/components/ExternalImporterPanel.tsx:43-81` |
| All-matched hub line `Import worked. Every row…` | `src/components/hub/HubImportsPanel.tsx:85-103` |
| All-matched toast and conflict toast composition | `src/domain/syncAndExports.ts:439+`; `src/hooks/workspaceStore/useBackupFileTransfers.ts:336-345` |
| Red-first test homes | `src/components/__tests__/externalImporterPanel.deep.render.test.tsx`, `src/domain/__tests__/csvSelfExportRoundTrip.test.ts`, `src/components/__tests__/importOutcomeMessages.test.tsx`, `src/components/__tests__/importCommitSectionCounts.test.tsx`, `src/components/__tests__/importExportHubModes.render.test.tsx`, `src/domain/__tests__/platformImportGained.test.ts` |

### Branch and limits

`findings/csv-import-clicks-2026-12-16`, cut from fresh `origin/main` `8cf7ec86f`. Changed only
`docs/agent/findings/CSV_IMPORT_CLICKS_2026-12-16.md`, the two docs index rows and the 26 PNGs
under `docs/screenshots/csv-import-clicks-2026-12-16/`. No `src/`, test, gate, budget, ceiling,
decision, prompt, deploy, workflow or keeper-data file changed; no wire entry was written or
signed.
