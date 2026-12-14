SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# The first ten minutes with a herd to bring in — a stranger's walk, 2026-12-14

**Last-Edited Timestamp:** 2026-12-14

## PART 1 — FOR HUMANS

One stranger walked the built app with their own herd: a spreadsheet, an Evans chart and an Everbreed
export, then one animal added by hand, one breeding, one litter, one weight, a pedigree document, a
certificate, and a full backup taken out and put back into a second empty workspace. The phone-sized
screen was 390 × 844. Nothing was fixed in this pass.

**One dead end, four confusing messages, seven rough edges.** The dead end is step 1: **a keeper with
an Evans chart cannot bring it in at all.** The import page tells them to use the Evans importer, and
this build does not contain one; the file picker will not even show an `.HTM` file.

| Of the six steps | Could a stranger finish it? |
| --- | --- |
| 1. Import a CSV, an Evans file and an Everbreed file | **No** — the CSV and the Everbreed file both went in, the Evans file is a dead end |
| 2. Add one animal by hand | Yes |
| 3. One breeding, then a litter with born and alive counts | Yes, after one refusal |
| 4. Record one weight | Yes, after one refusal |
| 5. Pedigree document and a certificate | Yes, both exported |
| 6. Full backup out, and back into a second fresh workspace | Yes, nothing was lost |

### The dead end

**D1 · Import / Export, section `2B · External Format Importers` · 390 px · a keeper with an Evans
`.HTM` pedigree chart.**

The section says, in its own words: `Evans .HTM pedigree charts belong in the Evans importer.` There
is no Evans importer. `Source Platform` offers one choice only, `Spreadsheet & JSON Pedigree Importer`.
Dropping the chart on the only file button answers:

> `Skipped "evans-copper-cp-1.htm": this importer reads spreadsheets and JSON, not Evans .HTM pedigrees.`

and the merge button stays at `Merge 0 Animals & 0 Records Into Workspace`. The file button's own
filter is `.csv,.tsv,.txt,.json,.zip`, so on a phone the chart cannot be picked in the file browser at
all. This build hides the Evans module by a switch (`'evans-importer': 'hidden'` in
`src/app/moduleHiderIds.ts`); the walk did not touch the switch, and the page should not point at a
format the build does not have.

### The confusing messages

**C1 · Import / Export, section `2B` · after every successful import.** Nothing says the import
worked. The staged-file tray empties and the counter at the top changes from `5 animals` to `9
animals`; that is the only evidence. Worse, the one red message on the section is left over from an
earlier wrong drop and never clears through both imports:

> `"willow-lane-rabbits.csv" could not be read as a backup. Nothing in your workspace was changed. Try that file again, or pick another backup.`

A keeper who dropped their spreadsheet on `Merge (.JSON / .ZIP)` — the two pickers look the same —
reads that sentence while their herd is in fact imported.

**C2 · Animal page, `Log Weight / Care` · field labelled `Weight (lbs)`.** Typing a weight the way the
app prints it, `7 lb 4 oz`, gives:

> `Type pounds (0.42) or ounces (7 oz). Nothing saved.`

The herd list and the certificate both show `5 lb 6 oz`, so the app shows a keeper one shape and
refuses it. The message itself is clear; the label above the box is what misleads.

**C3 · Breeding, `Log Kindling / Counts` · a kindling date before the logged breeding date.** The
breeding is logged with today's date, then the keeper records the litter that already happened. The
dialog answers:

> `Kindling cannot come before the breeding date.`
> `Dec 12, 2026 is 33 days before the due date (Jan 14, 2027).`

Nothing says which of the two dates to change, and a keeper entering history in a hurry has to work
that out. Moving the kindling date to the breeding date let the save through.

**C4 · Breeding, `Log Kindling / Counts` · the kit checkbox and what the save reports.** The box reads
`Add these kits to the herd as animals`; one tap on its label turned the line under it to:

> `No animal records will be added. The counts are kept on the litter.`

The save then said only `Litter outcome saved (shifted 3 post-birth chores to 2026-12-14).` and the
herd still read `Active (10) · Kits (0)`. Opening the same dialog again showed the box ticked with `3
kit records will be added to your herd.`; saving once more gave `Litter updated & 3 kit records
created.` and the herd read `Active (13) · Kits (3)`. So the same box showed a ticked state beside a
sentence that said nothing would be added, and no message anywhere says whether kit records were made.

### The rough edges

**R1 · Import / Export, `2B` · the Everbreed file.** The preview says `We matched 9 of 11 columns — map
the remaining 2`, and shows `Rabbit ID` and `Date Acquired` as `Unmapped` with a forty-item dropdown
each. Nothing says the two columns' values will be dropped, though the project's own import spec says
unmapped columns are kept.

**R2 · Setup, step 1 · 390 px.** The `Device Setup Check` card opens expanded and fills the screen
with `Tier 5 · Desktop / Laptop · ~16 GB browser RAM · 10 CPU threads · 4192 MB JS heap limit` and a
browser line, above the box for the workspace name. A keeper's first read is hardware they did not ask
about, on a phone, about a desktop.

**R3 · Import / Export, `2B` · the column step.** Eleven headers get eleven dropdowns of about forty
fields each (`-- Ignore / do not import --`, `Animal Name`, `Ear ID / Tattoo / Tag`, …), even though
the page has just said `We matched all 11 spreadsheet columns`. The work is offered whether or not it
is needed.

**R4 · Breeding · the pairing form.** Under the status picker: `Turn on the Economics module to record
a stud / service fee.` The only module switches live in the Admin screen, which this build does not
ship, so the sentence names an action a keeper cannot take.

*Fixed after this walk:* the sentence is gone. Economics is hidden in this build, so no copy names its
switch any more; the fee controls stay behind the hidden module.

**R5 · Import / Export, `Restore / Replace` · the inspector.** The panel shows the archive's own name,
`Pine Row Rabbitry`, and the impact `Current workspace (0 animals) → Incoming (13 animals, net +13).
A safety backup of your current workspace is saved first.` It never says the workspace's name will
change. After `Confirm & Replace Workspace Data`, the workspace called "Second Barn" was called "Pine
Row Rabbitry".

**R6 · Pedigree · opening `/pedigree/` directly.** The subject is the first animal in the list
(`Alder`), not the animal the keeper last looked at. The export dialog then draws the chart at `34%`
at phone width (`97%` at desktop width), so the five-generation tree is unreadable until it is zoomed.

**R7 · Pedigree and certificate exports.** `Download .HTM` and `Download .PDF` hand a file to the
browser and say nothing in the app. Only the full backup reports itself: `Downloaded
pedigree-full-backup-2026-12-14-012804.json (13 animals, 0 embedded photos).`

**R8 · Import / Export, `2B` · a row with one more cell than the header.** The first Everbreed sample
I staged had one extra comma in its two parentless rows. The import put the extra cell where the colour
belongs and shifted every later value one place, with no warning: colour was empty and `Notes` held
`2023-07-01` (the "Date Acquired" value) while `Bought at the spring show` was gone. A spreadsheet
whose row is one cell long is a normal spreadsheet mistake. The kept fixture is corrected.

### What worked

- **CSV in** — `Animals & Ancestors 5`, `6 parent links`, `Isolated Species Detected: Rabbit`, `We
  matched all 11 spreadsheet columns`; the herd then held 5 animals.
- **Everbreed file in** — 4 animals, and its named sire and dam were linked to the animals already in
  the herd, not copied.
- **One animal by hand** — `Pine Row Thistle (THI-6) saved.`, `Active (10) · Does (6)`.
- **A breeding** — `Logged Juniper × Pine Row Thistle and cascaded 6 chores.`, ledger `Bred Dec 14,
  2026 · Due Jan 14, 2027`.
- **A litter** — `Litter updated & 3 kit records created.`, ledger `3 live / 1 stillborn / 0 weaned`.
- **A weight** — `Weight Check logged.`, journal `7 lb 4 oz · Dec 14, 2026`, page header `Weight 7 lb
  4 oz`.
- **A pedigree document** — `Pedigree - Clover (CLO-3)`, 14,839 bytes as `.HTM`, 13,481 bytes as a
  one-page `.PDF`, with both parents named on it.
- **A certificate** — `Pet Birth Certificate — Clover`, `Birth Certificate - Clover`, 5,222 bytes as
  `.HTM`, 4,068 bytes as a one-page `.PDF`.
- **A backup there and back** — `pedigree-full-backup-2026-12-14-012804.json`, 26,157 bytes; restored
  into a second, freshly made workspace with `Restored JSON backup "…"`. The counts before and after
  are in PART 2 and they match.

## PART 2 — FOR AI / DEVELOPERS

### Build and method

- **Build:** `npm run build` on `main` at `3b050cf83`, base `/`, entry chunk
  `assets/index-CTUCdv1h.js` (sha256 prefix `882ceece2ff6`), 129 precached entries at 4,323 KiB.
  Served as a static copy of `dist/` on port 3021; the app was opened through the chat's cloud browser
  at 390 × 844 (touch), no service-worker reload, one browser tab.
- **Width:** `page.setViewportSize({ width: 390, height: 844 })` had to be re-applied after every
  navigation, because the harness resets the viewport on `goto`. Setup, the import hub, the herd, the
  weight form, the kindling dialog and the pedigree screen were read at 390, and none of them scrolled
  sideways (`scrollWidth` 380–390 against `innerWidth` 390). The litter dialog's first save and the two
  certificate exports were driven at the harness default of 1024 before that reset was noticed; their
  quoted words are layout-independent, and the certificate is measured by its bytes, not its look.
- **Fresh start:** all four IndexedDB databases, two caches, four OPFS entries and 11 `localStorage`
  keys were deleted before setup, so the workspace started empty. Setup: name `Pine Row Rabbitry`,
  species `Rabbit`, `Import my records`, `Finish and open Import`.
- **Second workspace:** the same wipe was repeated before the restore, then setup again with the name
  `Second Barn` and `Add your first animal`.
- **Downloads:** `URL.createObjectURL` was wrapped on the page and the app's own `Blob` was read, so
  every size and page count below is the exact file the app handed the browser.
- **Round-trip comparison:** the exported JSON was written to disk through the browser's own download
  (`out/walk-pine-row-full-backup.json`, 26,157 bytes), restored, exported again
  (`out/walk-second-backup.json`, 26,129 bytes) and compared array by array on `id` plus every field.
  Neither file is committed; both can be regenerated from the fixtures.

### Fixtures (kept)

`docs/fixtures/import-samples/` — three small files, all written here by hand for this walk, none of
them exported by Evans Software or Everbreed, and none in a format the app does not read. Each one is
labelled in [`README.md`](../../fixtures/import-samples/README.md).

| File | Shape | What the app makes of it |
| --- | --- | --- |
| `willow-lane-rabbits.csv` | 5 rabbits, 11 columns in the app's own header words (`Name,Tattoo,Sex,Breed,DOB,Sire,Dam,Weight,Weight Unit,Pen,Notes`), three of them with both parents named | 5 animals, 6 parent links, 11/11 columns matched, 0 warnings |
| `everbreed-rabbits.csv` | The headers Everbreed's pages describe, copied by us into a file we wrote (`Rabbit ID,Name,Ear #,Sex,Breed,Date of Birth,Sire,Dam,Color,Date Acquired,Notes`), 4 invented rabbits, sire and dam by name | 4 animals; 9/11 columns matched; `Rabbit ID` and `Date Acquired` unmapped; sire and dam linked to the existing animals |
| `evans-copper-cp-1.htm` | An Evans/ARBA style chart page we wrote, 7 invented animals, rowspan/colspan table, the same shape the Evans reader's own tests use | Nothing in this build: the Evans module is hidden, so the page answers `Skipped "evans-copper-cp-1.htm": this importer reads spreadsheets and JSON, not Evans .HTM pedigrees.` |

### What each import asked for

- **CSV:** nothing but the confirmation that species `Rabbit` was inferred; it then offered a
  per-column dropdown for all 11 headers (R3) and the `Merge 5 Animals & 0 Records Into Workspace`
  button. It reported `Animals & Ancestors 5`, `6 parent links`, `Isolated Species Detected: Rabbit`,
  `We matched all 11 spreadsheet columns`.
- **Everbreed:** the same column step, with two dropdowns left at `Unmapped` (R1). It reported `4`
  animals, `4 parent links`, `We matched 9 of 11 columns — map the remaining 2`.
- **Evans:** nothing. No platform to select, no file to pick, `Merge 0 Animals…` disabled (D1).

### The round trip, record by record

| Array | Before | After | Result |
| --- | --- | --- | --- |
| `animals` | 13 | 13 | identical, every field |
| `breedings` | 1 | 1 | identical (`liveCount` 3, `stillbornCount` 1, `status` Born) |
| `tasks` | 6 | 6 | identical |
| `careLogs` | 1 | 1 | identical (`Weight Check`, 3289 g, THI-6, 2026-12-14) |
| `animalPhotos`, `cages`, `shows`, and every other record array | 0 | 0 | identical |
| `speciesProfiles` | 1 | 1 | **one field differs: `juniorAgeMonths`** |
| `settings` | — | — | identical |
| `workspaceSummary.workspaceName` | `Pine Row Rabbitry` | `Pine Row Rabbitry` | kept over the second workspace's `Second Barn` (R5) |

Herd after the restore: `Active (13) · Bucks (5) · Does (8) · Kits (3)`, `Clover CLO-3 … 5 lb 2 oz`,
`Pine Row Thistle … 7 lb 4 oz`, the three kit rows `THI-6-K1..K3`; the ledger reads the same
`3 live / 1 stillborn / 0 weaned`. Nothing a keeper typed was lost or duplicated.

### Named defects, not fixed here

Each of these wants its own chat and its own fix; this page only records them.

1. **The Evans pointer with no Evans importer (D1).** The build hides `evans-importer`, and section
   `2B` still says `Evans .HTM pedigree charts belong in the Evans importer`, while the only file
   button rejects `.htm`. Either the sentence goes, or the format ships.
2. **No success sentence after an external import, and a stale error that outlives it (C1).** The
   import feedback lives in `HubImportsPanel`'s `importFeedback`, and the section shows the
   restore-side `importError` next to it; a successful platform import writes neither.
3. **The kit checkbox state and its caption can disagree (C4).**
   `src/components/breeding/LitterOutcomeModal.tsx` lines ~715–730 render the caption from
   `outAddKitsToHerd` alone; the observed pair was a ticked box with the "no animal records" sentence,
   and a save that created nothing while the report said `Litter outcome saved`.
4. **The weight box asks for `Weight (lbs)` and refuses `7 lb 4 oz` (C2).** The herd row and the
   certificate print `5 lb 6 oz`; the parser behind
   `Type pounds (0.42) or ounces (7 oz). Nothing saved.` is right, the label is wrong.
5. **A short row shifts its later columns with no warning (R8).** Worth a fixture in the domain
   importer's own test set before it is changed.

### What this walk did not check

- **Printing on paper.** `Print / Save PDF` was not pressed; the `.HTM` and `.PDF` files were exported
  and their bytes read.
- **The `.ZIP` backup.** `Complete Archive (.ZIP)` was not exported; the `.JSON` full backup was.
- **A second device.** The second workspace was the same browser with its storage wiped, not another
  phone or computer.
- **The Evans path with the module switched on.** The switch was not touched, so nothing here says the
  Evans reader itself is broken — only that this build cannot reach it.
- **Other species, photos, and more than one litter.** One rabbit species, no photos, one breeding.
- **Offline.** The app was served from a local copy with the network up.
