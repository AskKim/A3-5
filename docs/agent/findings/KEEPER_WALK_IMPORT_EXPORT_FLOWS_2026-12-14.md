SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Keeper walk, 2026-12-14: the Import / Export hub flows

**Last-Edited Timestamp:** 2026-12-14

## PART 1 — FOR HUMANS

I walked the Import / Export hub flows as a keeper on a phone-sized screen (390 × 844) in the cloud
browser against the live preview `https://askkim.github.io/A3-5/`. This is a report only: no app
code changed.

**The earlier walk first.** I read
[`KEEPER_WALK_CALENDAR_AND_IMPORT_2026-12-14.md`](./KEEPER_WALK_CALENDAR_AND_IMPORT_2026-12-14.md)
first. It already covers the hub's tabs, the focus losses, the calendar choices and the `.ics`
review dialog. This page does not re-report those; it walks what the backup, restore, merge,
SQLite, exporter and photo flows **do** for a keeper.

**Which build I walked.** The Settings version line read:

> `v0.1.0-alpha.3 · build Cw3XSa5M · e7e5f709 · built 2026-12-14 19:44 · up to date`

The preview was up to date. The walk began on a fresh workspace (Getting Started, empty start) and
had a real herd before any flow ran: **Clover** (`C-101`, Buck, New Zealand) with one photo
(`clover.jpg`, auto-optimised to a 1024 × 1024 WebP, 121.0 KB), **Hazel** (`H-202`, Doe) and
**Juniper** (`J-303`, Doe). A fourth rabbit, **Willow** (`W-404`, Doe), was added later to give
Replace and Merge something to differ over. The engine line read
`Local SQLite (WASM + IndexedDB)`.

**What passed:**

- Both full backups came out: the `.JSON` was self-contained with the photo embedded, and the
  `.ZIP` carried the database JSON, the CSV, the organised photo file, a manifest and a README.
- Restore / Replace warned before it wrote: it named the local animal that was not in the backup,
  promised a safety copy first, replaced the workspace, made a safety snapshot in the vault, and
  left the restored animal and photo intact.
- Merge added a new animal from one backup, kept local copies when the file was older, left the
  existing photo alone, and did not lose the animal that was only in the local workspace.
- A file that is not a backup was refused the same way at both doors, with the workspace
  untouched. That includes the app's own Handover Pack `.ZIP`.
- Choose `.SQLITE` opened the same Pre-Restore Inspector and said Replace before writing.
- A `.ZIP` backup with a photo restored the photo after the workspace had been put in a
  0-photo state: the photo came back and displayed on Clover's profile.

**What failed or needs wording work, worst first:**

1. **Backup Status is wiped by a restore.** After a fresh export showed `Protected & Current` and
   `Last: Dec 14, 2026, 7:57 PM (.JSON)`, replacing with an older own backup changed it to
   `Backup Recommended` / `Last: Never exported`, and Section 01 said
   `No external backup exported yet`. A keeper who just restored from a backup is told they never
   exported one.
   **Updated 2026-12-15:** fixed in `64237bed2` — see
   [the state page](../state/fix-kindling-empty-and-backup-restored-status.md). Status now reports
   the restore and never claims an external backup when only a local snapshot was restored.
2. **`Load .SQLITE File` hides what it is.** The door says `Load`, but choosing a file always goes
   to `Mode: Replace Current Workspace` with no Merge option. Nothing beside the button says it
   replaces the whole workspace.
3. **Exporters in 03 can send a keeper to the wrong file.** The Handover Pack is a `.ZIP` in a
   section that says `photos, archived records and tasks travel only in the ZIP or SQLite backup`,
   and it is not restorable. The Kindling export reports success on a herd with 0 litters; the
   file is only a header. The Formal Pedigree label reads `(.HTM / PDF) (.HTM)`.
   **Updated 2026-12-15:** the Kindling export part is fixed in `64237bed2` — see
   [the state page](../state/fix-kindling-empty-and-backup-restored-status.md). Empty herds get
   a plain refusal and no file; the other exporters are unchanged.
4. **Restore warning labels are partly technical.** The core warning is plain, but `0 arch`,
   `0 dup · 0 sex · 0 health`, `net -1` and "Integrity Checks" are not explained, and "A safety
   backup ... is saved first" does not say where that copy can be found or restored.
5. **Merge's plain result card is technical.** It says `Skipped 3 duplicate ids` and does not name
   the matched photo. The toast says `UUID/Timestamp sync complete`.
6. **Backup out does not say where the file goes or how to keep it safe.** The screen says
   `Downloaded ...` or `Saved ...` with the file name and counts, but not that a phone puts it in
   Downloads, nor that it should be copied off the device. The heading
   `Downloadable System Archives (Off-Device Storage)` is the only hint.
7. **Photo wording is thin on screen.** The tile says `Preserved in .ZIP & full .JSON` and the
   statuses name photo counts, but the `photos/` layout and manifest are only inside the ZIP
   README and a hover-only `title` tooltip.

## PART 2 — FOR AI / DEVELOPERS

**Method.** Playwright in the cloud browser on the live Pages preview, `390 × 844`, Chromium 158.
A fresh workspace was seeded through Getting Started → empty, then three rabbits were added (one
with `docs/agent/memory-map/photo.jpg`) and a fourth later. Exports were triggered through the
real buttons, download names read from the browser's download event, and the files copied out and
read (`json` module, `zipfile`). Restore and merge used the real hidden file inputs and the real
Pre-Restore Inspector buttons. No app code changed. No keyboard-focus finding is re-reported.

| # | Result | Flow | Short reading |
| --- | --- | --- | --- |
| 1 | Pass, wording gap | Full backup out (`.JSON`, `.ZIP`) | Files and names right; no destination or keep-safe words |
| 2 | Fail (backup status) — updated 2026-12-15, fixed in `64237bed2` | Restore / Replace with the app's own backup | Data and warning pass; status resets to `Never exported`; some labels technical |
| 3 | Pass, wording gap | Merge with the same backup | Adds new, keeps local copies, skips duplicates; result wording technical and omits photo |
| 4 | Pass | Non-backup file at Merge and Restore | Same plain refusal, workspace untouched; `Try that file again` is weak next-step copy |
| 5 | Fail (label) | `Load .SQLITE File` | Door says `Load`; inspector says `Replace Current Workspace`; no Merge path |
| 6 | Mixed — Kindling part updated 2026-12-15, fixed in `64237bed2` | Exporters in 03 | Six formats exist; Handover Pack `.ZIP` and Kindling success copy can mislead; label duplication |
| 7 | Pass, wording note | Photos in export and ZIP restore | ZIP restores the photo; export names counts but details are hidden |

### 1. Full backup out — the `.JSON` and the `.ZIP`: PASS on output, gap in the words

**What I did.** In `01 · System Backup` I pressed `Timestamped Full Backup (.JSON)` and then
`Complete Archive (.ZIP)` on the 3-animal, 1-photo herd. I saved both downloaded files and read
them. I also ran the records-only JSON, photos-only ZIP and SQLite exports for findings 5 and 7.

**What happened.**

- The JSON download was `pedigree-full-backup-2026-12-14-195032.json` (192,581 bytes), named from
  the local date and time. The status banner read exactly:
  `Downloaded pedigree-full-backup-2026-12-14-195032.json (3 animals, 1 embedded photos).`
  The file held all 3 animals and 1 `animalPhotos` entry with a WebP `dataUrl` (1024 × 1024,
  121.0 KB); it is a complete backup on its own.
- The ZIP download was `pedigree-archive-2026-12-14-195050.zip` (141,917 bytes). The status banner
  read exactly:
  `Saved pedigree-archive-2026-12-14-195050.zip (3 animals · 1 photo files · 138.6 KB).`
  Entries: `pedigree-backup.json`, `records/animals.csv`,
  `photos/Rabbit/C-101_Clover/01-cover-clover.webp`, `photos/manifest.json`, `README.txt`. The
  README names the contents and the restore door:
  `Open Settings -> Backup, Sync, Install & Shortcuts -> Open Backup & Export Hub -> Restore / Replace (.JSON / .ZIP).`
- The export area is headed `Downloadable System Archives (Off-Device Storage)`. A fresh export
  also changed the header to `Backup Status / Protected & Current / Last: Dec 14, 2026, 7:57 PM (.JSON)`
  and Section 01 to `Workspace data backed up externally`.
- **Where the file goes, and keeping it safe.** The screen never says where the file goes. In this
  browser the file lands in the browser's downloads; the app says nothing about a phone's
  Downloads folder, notification, or Files app, and nothing about copying the file to another
  device or cloud drive. The only "keep it" hint on screen is the heading's `(Off-Device Storage)`.
  The ZIP README tells how to restore, not how to keep the file safe. The app also uses two verbs
  for the same act: `Downloaded` for JSON and `Saved` for ZIP.

**What should happen.** Keep the files, the names and the counts. Change the status line to say
where the file goes on this platform (for example "Saved to your Downloads folder") and add one
short keep-safe line ("Copy it to another device or drive; a backup on this phone alone is not
off-device"). Use one verb for an export. If the README is the place for restore steps, keep it,
but a phone keeper only sees the screen after pressing export.

### 2. Restore / Replace with the app's own backup — PASS on data, FAIL on backup status

**What I did.** I added Willow (4 animals) and chose the app's own 3-animal
`pedigree-full-backup-2026-12-14-195032.json` at `Restore / Replace (.JSON / .ZIP)`. I read the
Pre-Restore Inspector before confirming, confirmed, and checked the workspace, photo and vault. I
then exported fresh to get `Protected & Current`, and repeated the replace with the same older
backup to see what the header says afterwards.

**What the Pre-Restore Inspector showed before it replaced.** Exact text:

> `Pre-Restore Inspector: pedigree-full-backup-2026-12-14-195032.json` — `JSON`
>
> `My Workspace · Mode: Replace Current Workspace`
>
> `Animals` **3 (3 active / 0 arch)** · `Photos` **1 · 121.0 KB** ·
> `Breedings / Chores` **0 / 0** · `Integrity Checks` **0 dup · 0 sex · 0 health**
>
> `Species Breakdown in Archive` — `Rabbit: 3 animals, 1 photos (121.0 KB)`
>
> `Replace Impact Summary`
> `Current workspace (4 animals) → Incoming (3 animals, net -1). 1 existing local animal(s) are not in this backup. A safety backup of your current workspace is saved first.`
>
> Buttons: `Confirm & Replace Workspace Data` (warning colour) and `Cancel`

**Is the warning understandable to a non-technical keeper?** The core is: `Mode: Replace Current
Workspace`, the sentence naming `1 existing local animal(s) are not in this backup`, the promise
that `A safety backup of your current workspace is saved first`, and a red warning-coloured
confirm button. That is understandable. The supporting labels are not all keeper words: `arch` is
not spelled out, `dup` and `sex` under `Integrity Checks` are cryptic (a keeper reads "sex" as
something about the animals, not parent-sex mismatch), `net -1` needs arithmetic, and the safety
backup promise does not say where the safety copy lives or how to get it back.

**What happened to the data after I confirmed.** The summary read exactly:

- Toast/result card: `Restored 3 animals & 1 photo from JSON backup.`
- Section line: `Restored JSON backup "pedigree-full-backup-2026-12-14-195032.json".`

The workspace went from 4 animals to 3 — Willow was gone, Clover, Hazel and Juniper were back —
and the photo stayed at 1 photo · 121.0 KB. The Local Backup Vault count rose by one on every
replace (for example 7 → 8), so the promised safety copy was written. The inspector closed.

**What failed afterwards.** After a fresh export the header read
`Backup Status / Protected & Current / Last: Dec 14, 2026, 7:57 PM (.JSON)`. After replacing with
that older backup it read `Backup Status / Backup Recommended / Last: Never exported`, and
Section 01 said `No external backup exported yet`. The restored snapshot brought older settings
with no current export record, so the app forgot the export the keeper just restored from.

**What should happen.** Keep the plain warning sentence and the warning colour. Replace `arch`,
`dup`, `sex` and `net -1` with keeper words (archived, duplicate tattoos, parent sex mismatch,
1 fewer animal), and say where the safety copy is ("saved in your Backup Vault; restore it from
Section 01"). Do not wipe the current backup history on a restore: either keep the last export
stamp or say "Restored from backup just now" rather than `Last: Never exported`.

**Updated 2026-12-15.** The backup-status part is fixed in `64237bed2`. A restore now records
what was restored: `Restored from <file name>`, `Restored <date> (.FORMAT)`, or for a local snapshot
`Restored from local snapshot <date>` with `Restored from a local snapshot` / `No external backup has
been exported yet`. With no export and no restore it still says `Never exported`. The warning label
wording remains open. Details: [state page](../state/fix-kindling-empty-and-backup-restored-status.md).

### 3. Merge with the same backup — PASS on mechanics, wording gap in what the keeper is told

**What I did.** First I merged the same 3-animal, 1-photo JSON backup into the 4-animal workspace
(with Willow). Later I merged a 4-animal records-only JSON (with Willow, 0 photos) into a
3-animal workspace to see a real addition.

**What happened with the same backup.**

- Inspector: `Mode: Merge Into Current Workspace`, then:
  `Will add 0 new animal(s) & 0 new photo(s), while matching 3 existing animal(s) and 1 photo(s). A matched record is replaced only when the file copy is newer; otherwise the copy already here stays.`
  Button: `Confirm & Merge Into Workspace`.
- After confirming, the toast read exactly:
  `UUID/Timestamp sync complete: +0 added, 0 updated, 3 kept the copy already here, 0 photos merged.`
  and the plain result card read exactly:
  `No new records — these were already here.`
  `Skipped 3 duplicate ids.`
- Nothing new merged: the 3 matching animals kept the local copies, the photo matched and stayed,
  Willow was untouched, and the workspace stayed at 4 animals and 1 photo. The vault count did not
  change.

**What happened with a backup that had something new.**

- Inspector: `Will add 1 new animal(s) & 0 new photo(s), while matching 3 existing animal(s) and 0 photo(s). ...`
- Toast: `UUID/Timestamp sync complete: +1 added, 0 updated, 3 kept the copy already here, 0 photos merged.`
- Plain result card: `Imported 1 record: 1 animal.` / `They are saved in My Workspace on this device — open Herd to see them.` / `Skipped 3 duplicate ids.`
- Workspace became 4 animals (Willow added), the existing photo stayed at 1, and the vault count
  did not change.

**What should happen.** Merge mechanics are right: new records are added, matching records keep
the local copy when the file is not newer, duplicates are skipped, and data only on the phone is
not lost. The plain result card should use keeper words, not `duplicate ids` or `UUID/Timestamp
sync`, and should name the photo: for example "Nothing new was added. 3 animals matched the ones
already here and your copies stayed. 1 photo matched." When a new animal is added, say its name.

### 4. A merge and a restore with a file that is not a backup — PASS

**What I did.** I made `not-a-backup.json` (a plain shopping list) and chose it at both
`Merge (.JSON / .ZIP)` and `Restore / Replace (.JSON / .ZIP)`. I also tried the app's own
`my-workspace-rabbit-handover-2026-12-15.zip` from `03 · Exporters` at both doors.

**What happened.** Both doors gave the same alert, with no Pre-Restore Inspector opened:

- `not-a-backup.json`:
  `"not-a-backup.json" could not be read as a backup. Nothing in your workspace was changed. Try that file again, or pick another backup.`
- Handover Pack ZIP:
  `"my-workspace-rabbit-handover-2026-12-15.zip" could not be read as a backup. Nothing in your workspace was changed. Try that file again, or pick another backup.`

After each refusal the workspace stayed `4 animals · 0 breedings`, `1 photo · 121.0 KB`, and the
vault count did not change. The refusal is clear and the workspace stays untouched. One wording
nit: `Try that file again` is odd for a shopping list or a spreadsheet pack, because the same
file will fail again; `pick another backup` is the useful half.

**What should happen.** Keep the sentence and the guarantee. For a file that is not backup-shaped,
say what to pick instead ("choose a backup made in Section 01, or a Handover Pack is not a
backup") rather than inviting the same file again. This does not change the open gap on
`RESTORE_ONTO_A_WORKSPACE.md` — retired 2026-12-18; see docs/agent/state/fix-backup-directions-2026-12-14.md that a refused backup names no
reason.

### 5. `Load .SQLITE File` — FAIL: the door does not tell the keeper what they are choosing

**What I did.** I exported the raw SQLite database from Section 01 (status:
`Downloaded raw SQLite database (pedigree-2026-12-14-195423.sqlite).`), then chose that file at
`Load .SQLITE File` in `02 · Imports`, read the Pre-Restore Inspector and pressed `Cancel`.

**What it says on screen.** The button says only `Load .SQLITE File`. The nearest words are the
section line `Inspect and restore native .JSON, .ZIP (Complete or Photos-Only), or raw .SQLITE backups before modifying local storage.`
There is no helper line beside the button saying that a raw `.SQLITE` file is a full database
copy, that choosing one replaces the whole workspace, or that there is no Merge option.

After choosing the file, the inspector did say:

> `Pre-Restore Inspector: pedigree-2026-12-14-195423.sqlite` — `SQLITE`
> `My Workspace · Mode: Replace Current Workspace`
> `Current workspace (4 animals) → Incoming (4 animals, net +0). A safety backup of your current workspace is saved first.`
> `Confirm & Replace Workspace Data`

**Why it fails.** The confirm step is honest, but the door label `Load` sounds like opening or
adding data, not replacing everything. A keeper cannot tell from the button or its section that
this is a Replace-only path and that Merge is impossible. The words `.SQLITE` and `raw` are also
not explained for a non-technical keeper.

**What should happen.** Rename the door so it matches what it does — for example
`Restore / Replace (.SQLITE)` — and add one line under the buttons: "Replaces the whole workspace;
a raw database copy cannot be merged. A safety backup is saved first." Keep the inspector and its
Cancel.

### 6. The exporters in 03 — MIXED: six formats exist, but some words can choose the wrong file

**What I did.** I read `03 · Exporters` on this build and ran every card on the 4-animal Rabbit
herd. The screen reports `6 active · All built-in schemas ready`. The shared scope was
`Export Species Scope: Rabbit (4 animals)`, and `Pedigree Depth` was `5 Generations (Compact)`.

**What exists, what it is for, and what happened.**

| Card | Badge | Words on screen for what it is for | My export result |
| --- | --- | --- | --- |
| `Herd Roster Spreadsheet` | `.CSV` | `Excel / Google Sheets / LibreOffice`; `RFC-4180 UTF-8 BOM spreadsheet with human-readable sire/dam names, tattoos, weights, COI, genotypes, and carrier disclosures.` | `pedigree-rabbit-export-2026-12-15.csv`; `Exported 4 Rabbit animal record(s) to pedigree-rabbit-export-2026-12-15.csv with resolved parent names & tattoos.` |
| `Kindling & Litter Records Spreadsheet` | `.CSV` | `One row per pairing: dam, sire, dates, kit counts, status and notes.` | `my-workspace-kindling-2026-12-15.csv`; `Exported the kindling history to my-workspace-kindling-2026-12-15.csv.` — herd had 0 breedings, file was only headers |
| `Handover Pack` | `.ZIP` | `One download a breeder can keep or send: the herd spreadsheet, the kindling spreadsheet and a README naming each one.` | `my-workspace-rabbit-handover-2026-12-15.zip`; `Handover pack (...): 4 animals, 0 litters and a README.`; contains `herd.csv`, `kindling.csv`, `README.txt` |
| `Formal Pedigree (.HTM / PDF)` | `.HTM` | `Browser / Print PDF`; `Standalone multi-generation .HTM pedigree certificate formatted for external sharing, registry submission, and archival printing.` | `pedigree-c-101-5gen-2026-12-14.htm`; `Exported 5-generation formal .HTM pedigree for Clover (C-101).` |
| `Chores & Breeding Calendar` | `.ICS` | `Apple Calendar / Outlook / Thunderbird / Google Import`; open dated chores, palpations, kindling due dates, weaning reminders | Alert: `No open tasks with valid due dates found for Rabbit.` (plain; no file) |
| `Breed Registry & Show Worksheets` | `.CSV` | `ARBA / ADGA / Custom Registry Forms`; registration applications, show entry secretaries, 3-generation ancestor transfers | `my-workspace-rabbit-registry-worksheet-2026-12-15.csv`; `Exported 4 Rabbit registration/show worksheet row(s) to my-workspace-rabbit-registry-worksheet-2026-12-15.csv.` |

**What failed or can mislead a keeper.**

- **Handover Pack `.ZIP` vs the backup `.ZIP`.** The section intro says: `A spreadsheet is not a
  backup: photos, archived records and tasks travel only in the ZIP or SQLite backup.` The only
  `.ZIP` in this section is the Handover Pack, and its card says a breeder `can keep or send` it.
  Its README repeats `the ZIP or SQLite backup from the Backup section`. A keeper can read "the
  ZIP" as the file that card exports. When I chose the Handover Pack at Merge and Restore, both
  refused it with `could not be read as a backup`. The card should say plainly: "Spreadsheets
  only — not a backup; cannot be restored", and the section intro should say "the Complete
  Archive (.ZIP) in Section 01".
- **Kindling reports success on nothing.** With 0 pairings the card is enabled, writes a
  header-only CSV, and says `Exported the kindling history to ...` with no warning.   Herd Roster
  and the other sheets warn when their scope is empty; this one does not. It should say there are
  no pairings yet and that the file is a header row only.
  **Updated 2026-12-15.** Fixed in `64237bed2`: pressing the Kindling export on a herd with 0
  litters now shows `Nothing to export: no litters for Rabbit yet.` (or `Nothing to export: this
  herd has no litters yet.` for all species) and produces no file. A herd with at least one litter
  exports the same CSV with the same success message. Details:
  [state page](../state/fix-kindling-empty-and-backup-restored-status.md).
- **Formal Pedigree button repeats the format and suggests a PDF.** The card heading is
  `Formal Pedigree (.HTM / PDF)`, the badge is `.HTM`, and the button is
  `Export Formal Pedigree (.HTM / PDF) (.HTM)`. The export writes `.htm`; PDF comes from the
  browser's print dialog. Better: `Formal Pedigree (.HTM — print to PDF)` with one suffix.
  **Updated 2026-12-15.** Fixed in `1b8780287`: the heading is `Formal Pedigree`, the badge
  is `.HTM`, and the button is `Export Formal Pedigree (.HTM)`. The exporter writes `.htm` on the
  sample herd (`pedigree-nzr-101-5gen-2026-12-15.htm`), and the card no longer names PDF. A
  "print to PDF" hint is not on the card: that is wording, and it is Kim's call.
  `src/domain/__tests__/exporterLabelsMatchFiles.test.ts` now runs every exporter and fails a heading
  that names a format, a badge that disagrees with the file, or a button with two extensions. The
  other five cards were checked the same way and were already true.
- **Dates in exporter filenames are UTC while backup names are local.** At 7:54 PM CST on
  Dec 14 the exporter files were named `2026-12-15`; the backup files were named
  `2026-12-14-195032`. A keeper filing both by date sees two different days. Use the local date in
  keeper-facing filenames.
  **Updated 2026-12-15.** Fixed in `623d25c66`: every exporter file name now uses the
  keeper's local calendar day (`todayDateIso()`), the same day backups use. At 20:00 Central on
  Dec 14 the Herd Roster file is `copper-creek-rabbit-export-2026-12-14.csv`, not `...-2026-12-15.csv`.
  Details: [state page](../state/exporter-filename-local-date.md).
- **Developer copy on a keeper screen.** At the bottom of Section 03:
  `Extensible External Schema Registry — Pure TypeScript descriptors in src/domain/exporters/registry.ts allow future external platform templates to drop in with zero UI rewrites.`
  That is for builders, not a keeper choosing an export. Move it to the developer console or docs.

**What passed.** The six cards each name the file type and the audience; Herd Roster, Breed
Registry, Calendar and (with the handover caveat) Handover Pack say enough to choose between them.
The calendar's empty refusal is plain, and the shared scope prints the animal count.

### 7. Photos — PASS on ZIP restore, thin words on export

**What I did.** I read every export status and the exported files, then proved the restore path:
exported `Database Only (.JSON, Skip Photos)` (4 animals, 0 photos), replaced the workspace with
it, checked that photos fell to 0, then restored the original complete
`pedigree-archive-2026-12-14-195050.zip` through Restore / Replace and checked the result and
Clover's profile.

**What the exports say about photos.**

- Section 01 tile: `Stored Photos` / `1 photo · 121.0 KB` / `Preserved in .ZIP & full .JSON`.
- Full JSON: `Downloaded pedigree-full-backup-2026-12-14-195032.json (3 animals, 1 embedded photos).`
  The file holds the WebP as an embedded `dataUrl` (165,243 characters) plus its thumbnail.
- Complete Archive ZIP: `Saved pedigree-archive-2026-12-14-195050.zip (3 animals · 1 photo files · 138.6 KB).`
  Its README says `photos/: Standard viewable image files organized by species and animal.` and
  `photos/manifest.json: Index linking every image file to its animal UUID, tattoo, cover flag, and caption.`
  The button's `title` says it includes organized animal photos, but a phone has no hover.
- Database Only JSON: `Downloaded lightweight records-only JSON (4 animals; full-res photos skipped to preserve tab memory).`
  `Photos 0 · 0 B` in its inspector.
- Photos Folder Archive: `Saved pedigree-photos-2026-12-14-195600.zip (1 organized image files across 1 animals · 135.4 KB).`
  The section also says `Photos-Only (.ZIP) archives hydrate cleanly onto matching animals in Merge mode without overwriting existing herd records.`

So the screen does name photos in every export and says the full JSON and ZIP keep them. The
photo-file layout and manifest are only inside the ZIP README and the hidden `title` tooltip.

**What happened on restore.**

- Replace with records-only JSON: `Restored 4 animals & 0 photos from JSON backup.` / `Restored JSON backup "pedigree-records-only-2026-12-14-195608.json".`
  The header showed `Stored Photos / 0 photos · 0 B`.
- Replace with the complete ZIP: the inspector showed `Photos 1 · 121.0 KB` and
  `Rabbit: 3 animals, 1 photos (121.0 KB)`. After confirming:
  `Restored 3 animals & 1 photo from ZIP backup.` and
  `Restored archive "pedigree-archive-2026-12-14-195050.zip".`
  The header showed `Stored Photos / 1 photo · 121.0 KB`.
  Clover's profile showed `Animal Photos (1)` and `Stored footprint: 121.0 KB · Saved 93% (from 1.69 MB)`,
  and a visible image `alt="Clover photo"` with a `data:image/webp` source at 1024 × 1024.

**What should happen.** ZIP-with-photos restore passes. For export wording, put one short visible
line beside the backup buttons: "Full `.JSON` embeds photos; the complete `.ZIP` keeps them as
separate photo files; Database Only leaves photos out." That replaces the hover-only `title` and
does not make a phone keeper open the ZIP README to learn what they have.

### What this walk does not prove

- A real Android or iPhone: where its browser or the installed app actually puts a downloaded
  file, whether the notification or Files app makes it findable, and the phone's on-screen
  keyboard or screen reader. The cloud browser's download event and its files were read, not a
  phone's Downloads folder.
- The encrypted backup prompt with a real passphrase, the Photos-Only `.ZIP` merge (only its
  export message and the section's promise were read), and the browser's print-to-PDF dialog for
  the Formal Pedigree `.HTM`.
- A restore that fails partway through the write. That path is covered by
  `DURABILITY_KILL_POINTS.md` — retired 2026-12-18; see docs/agent/state/findings-retirement-landed-2026-12-18.md.

### Walk artifact

Reloading the preview URL three times inside 60 seconds opened the `Crash-Loop Protection
Activated` card. `Reload Clean App` recovered the workspace with the 4 animals and 1 photo
intact. It is the startup guard doing its job, not an Import / Export defect; recorded so a later
reader does not count it.
