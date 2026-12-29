SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Error and refusal messages on the production keeper build (browser walk)

Build walked: production keeper build **bd151a65 / index-B6Bc9c9V.js**, `builtAt`
`2026-12-29T10:23:02.072Z` (`dist/build.json`, `dev false`). The stamp sits beside every row and
applies to the words measured in that row.

## PART 1 — FOR HUMANS

I walked the keeper build in the Cloud browser at 1280 × 800 on a seeded sample Rabbit workspace
(11 active sample animals, 3 breedings, 5 tasks; later 17+ own records added through the screens)
and tried each way a keeper can reach an error or refusal I could find in ten minutes: bad import
files, wrong file types, an older-version backup, a newer-version backup, corrupted backups, a
search with no result, a save with storage forced full, a network cut mid-save, a duplicate tattoo,
missing required fields, a future date, and an animal with no name.

Columns: **Why plain?** = the message says in plain words what went wrong (yes/no). **Next?** = it
says what to do next (yes/no). **Way out** = what the message itself offers: a button, a link, or
nothing (the keeper edits the field, clears the parent, or picks another file). A row is a gap when
it is not a plain sentence with a way out: **why = no**, or **next = no and way out = nothing**.

1. **[bd151a65 / index-B6Bc9c9V.js] Herd — Add Rabbit, sample-data prompt.**
   Action: press `Add Rabbit` while 327 sample records exist. Exact words: `Sample rabbit data is
   still here` / `This species holds 327 sample records. Remove them before you add your own rabbit,
   or keep both? Only records that came with the sample herd are removed — your own are never
   touched.` Buttons: `Remove 327 sample records, then add`, `Keep both`. Why plain: **yes**.
   Next: **yes** (both choices are stated). Way out: **button** (`Remove 327 sample records, then
   add` / `Keep both`). Gap? No.

2. **[bd151a65 / index-B6Bc9c9V.js] Herd — Add Rabbit, missing name.**
   Action: press `Save Rabbit` with both name and ear number blank. Exact words: `Enter a name for
   this animal before saving. An ear tattoo is optional and can be added later.` Why plain: **yes**.
   Next: **yes** (`Enter a name`). Way out: **nothing** (type in the name field; the `Save Rabbit`
   button stays). Gap? No.

3. **[bd151a65 / index-B6Bc9c9V.js] Herd — Add Rabbit, duplicate ear number.**
   Action: enter name `Test Doe`, ear `NZR-201` (used by a sample rabbit), press `Save Rabbit`.
   Exact words: `Note: NZR-201 also appears on 1 other rabbit record(s): Copper Creek Firestorm
   (Buck).` / `Tattoo NZR-201 is already used by Copper Creek Firestorm. Save anyway?` Button:
   `Save anyway`. Why plain: **yes**. Next: **yes** (`Save anyway?`). Way out: **button** (`Save
   anyway`). Gap? No.

4. **[bd151a65 / index-B6Bc9c9V.js] Herd — Add Rabbit, future birth date.**
   Action: enter name, ear `TST-1`, birth date `12/31/2027`, press `Save Rabbit`. Exact words:
   `Birth date cannot be in the future.` Why plain: **yes**. Next: **no**; nothing says to pick
   today or an earlier date. Way out: **nothing** (the dialog stays open on the birth date field).
   Gap? **Yes** — missing next step. **Fixed 2026-12-29:** new words `Birth date cannot be in the
   future. Pick today or an earlier date.`

5. **[bd151a65 / index-B6Bc9c9V.js] Herd — Add Rabbit, child born before its sire.**
   Action: pick sample sire `Copper Creek Firestorm` and birth date `01/01/2020`, press `Save
   Rabbit`. Exact words: `Birth date 2020-01-01 is before its Sire Copper Creek Firestorm (born
   2025-08-06). Fix the birth date or choose another parent.` Why plain: **yes**. Next: **yes**
   (`Fix the birth date or choose another parent`). Way out: **nothing** (edit the date or press
   Clear on the parent). Gap? No.

6. **[bd151a65 / index-B6Bc9c9V.js] Herd — Add Rabbit and Breeding — litter outcome, sample
   parent.**
   Action: pick a sample animal as sire or dam in Add Rabbit; also seen in `Update Kindling` with a
   sample parent. Exact words: `Sample parent selected — this animal will be sample data too` /
   `Remove the sample parent to save it as your own.` Litter variant: `Sample parent selected —
   these kits will be sample data too` / `Remove the sample parent to save them as your own.` Why
   plain: **yes**. Next: **yes** (`Remove the sample parent...`). Way out: **nothing** (press
   `Clear` on the parent field). Gap? No.

7. **[bd151a65 / index-B6Bc9c9V.js] Herd — Add Rabbit, wrong photo type.**
   Action: choose `bad-photo.txt` in `+ Choose photos`. Exact words: `Could not prepare
   "bad-photo.txt" as a photo. Choose a JPG or PNG image.` Why plain: **yes**. Next: **yes**
   (`Choose a JPG or PNG image`). Way out: **nothing** (file picker). Gap? No.

8. **[bd151a65 / index-B6Bc9c9V.js] Herd — Add Rabbit, close with unsaved edits.**
   Action: edit `Sample Parent Test`, then press `Cancel`. Exact words: `Close without saving? The
   changes to "Sample Parent Test" will be lost.` Buttons: `Discard changes`, `Keep editing`. Why
   plain: **yes**. Next: **yes** (both choices are buttons). Way out: **button** (`Discard changes`
   / `Keep editing`). Gap? No.

9. **[bd151a65 / index-B6Bc9c9V.js] Animal profile — weights and care journal, future date.**
   Action: `Log weight or care`, entry date `2027-01-01`, press `Save Entry`. Exact words: `That
   date is after today. Pick today or earlier.` Why plain: **yes**. Next: **yes**. Way out:
   **nothing** (change the date field). Gap? No.

10. **[bd151a65 / index-B6Bc9c9V.js] Animal profile — weights and care journal, date before birth.**
    Action: entry date `2024-01-01` for `Future Test` (born 2025-01-01), press `Save Entry`. Exact
    words: `That date is before this animal's birth date of 2025-01-01. Pick a later date.` Why
    plain: **yes**. Next: **yes**. Way out: **nothing** (change the date field). Gap? No.

11. **[bd151a65 / index-B6Bc9c9V.js] Animal profile — weights and care journal, unreadable weight.**
    Action: type `abc` in Weight, press `Save Entry`. Exact words: `Type a weight in pounds and
    ounces (for example 10#5 or 10.5 lb). Nothing saved.` Why plain: **yes**. Next: **yes** (format
    example). Way out: **nothing** (change the weight field). Gap? No.

12. **[bd151a65 / index-B6Bc9c9V.js] Animal profile — weights and care journal, 16 ounces.**
    Action: type `8 lb 16 oz` in Weight, press `Save Entry`. Exact words: `Ounces must be 15 or
    less. Use 9 lb 0 oz.` Why plain: **yes**. Next: **yes**. Way out: **nothing** (change the weight
    field). Gap? No.

13. **[bd151a65 / index-B6Bc9c9V.js] Tasks — Add Task, missing title.**
    Action: press `Save Task` with an empty title. Exact words: `Task title is required.` Why
    plain: **yes**. Next: **no**; nothing says to type a title (the field label is `Task title`).
    Way out: **nothing**. Gap? **Yes** — missing next step. **Fixed 2026-12-29:** new words `Task
    title is required. Type a title in the Task title box, then press Save Task.`

14. **[bd151a65 / index-B6Bc9c9V.js] Tasks — Clear outdated and overdue tasks.**
    Action: press `Clear outdated and overdue tasks` with one overdue task present. Exact words:
    `Clear 1 overdue (outdated) task? It will be deleted.` / `Pre-Kindling Health & Bedding Check:
    Copper Creek Crimson Clover — Dec 27, 2026` / `Only open tasks due before today are deleted.
    Completed tasks, tasks due today or later, tasks with no due date, and animals are not touched.`
    Buttons: `Clear 1 task`, `Cancel`. Why plain: **yes**. Next: **yes** (both choices). Way out:
    **button**. Gap? No.

15. **[bd151a65 / index-B6Bc9c9V.js] Breeding — Update Kindling, missing kindling date.**
    Action: set Born (kits) to 4, leave Kindling date empty, press `Save kindling outcome`. Exact
    words: `Pick the actual kindling date before saving.` Why plain: **yes** (the actual kindling
    date is missing). Next: **yes** (`Pick the actual kindling date`). Way out: **nothing** (fill
    the date field). Gap? No.

16. **[bd151a65 / index-B6Bc9c9V.js] Breeding — Update Kindling, future kindling date.**
    Action: kindling date `2027-01-05`, press `Save kindling outcome`. Exact words: `Kindling
    cannot come after today. Pick today or earlier.` Why plain: **yes**. Next: **yes**. Way out:
    **nothing** (change the date field). Gap? No.

17. **[bd151a65 / index-B6Bc9c9V.js] Breeding — Update Kindling, kindling before breeding date.**
    Action: kindling date `2026-11-01` for a breeding dated Nov 30, 2026, press `Save kindling
    outcome`. Exact words: `Kindling cannot come before the breeding date. Pick a later date.` Why
    plain: **yes**. Next: **yes**. Way out: **nothing** (change the date field). Gap? No.

18. **[bd151a65 / index-B6Bc9c9V.js] Breeding — Update Kindling, date far from due date.**
    Action: kindling date `2026-12-01` against a Dec 31, 2026 due date. Exact words: `Dec 1, 2026 is
    30 days before the due date (Dec 31, 2026). Check both dates.` Why plain: **yes**. Next:
    **yes** (`Check both dates`). Way out: **nothing** (the keeper checks or changes the date; save
    is not blocked). Gap? No.

19. **[bd151a65 / index-B6Bc9c9V.js] Breeding — Update Kindling, more weaned or died than born
    alive.**
    Action: Born (kits) 4, Weaned (kits) 5, press `Save kindling outcome`. Exact words: `More kit
    are weaned or died than were born alive. Lower Weaned or Died to fit Born alive.` Why plain:
    **yes** (meaning is clear; grammar is wrong: `More kit are`). Next: **yes**.     Way out: **nothing** (change the count fields). Gap? No; one-sentence wording fix. **Fixed
    2026-12-29:** typo corrected to `More kits are weaned or died than were born alive. Lower
    Weaned or Died to fit Born alive.`

20. **[bd151a65 / index-B6Bc9c9V.js] Breeding — Update Kindling, weaning before kindling.**
    Action: Weaning Date `2026-11-20` with kindling date `2026-12-01`, press `Save kindling
    outcome`. Exact words: `Weaning cannot come before the kindling date. Pick a later date.` Why
    plain: **yes**. Next: **yes**. Way out: **nothing** (change the date field). Gap? No.

21. **[bd151a65 / index-B6Bc9c9V.js] Breeding — Update Kindling, unaccounted kits.**
    Action: Born (kits) 4, Weaned (kits) 2, save the outcome. Exact words: `2 kits are not accounted
    for. What happened to the missing kits? Record the death, record the foster-out, or set Weaned
    to 0 if still nursing.` Why plain: **yes**. Next: **yes**. Way out: **nothing** (record death
    or foster-out, or set Weaned to 0; warning only). Gap? No.

22. **[bd151a65 / index-B6Bc9c9V.js] Import/Export — Import from a file (2B), Evans .XPEDX file.**
    Action: choose `EvansChart.XPEDX`. Exact words: `Skipped "EvansChart.XPEDX": Evans .XPEDX
    pedigree file; pick a CSV or JSON file instead.` Why plain: **yes**. Next: **yes**. Way out:
    **nothing** (pick another file; `Remove all files` clears the tray). Gap? No.

23. **[bd151a65 / index-B6Bc9c9V.js] Import/Export — Import from a file (2B), .HTM pedigree chart.**
    Action: choose `pedigree-chart.htm`. Exact words: `Skipped "pedigree-chart.htm": this importer
    reads spreadsheets and JSON, not .HTM/.HTML pedigree charts. Pick a CSV file.` Why plain:
    **yes**. Next: **yes**. Way out: **nothing** (pick another file). Gap? No.

24. **[bd151a65 / index-B6Bc9c9V.js] Import/Export — Import from a file (2B), PDF file.**
    Action: choose `notes.pdf`. Exact words: `Skipped "notes.pdf": PDF file; copy or export the
    pedigree rows as CSV, then import that CSV here.` Why plain: **yes**. Next: **yes**. Way out:
    **nothing** (pick another file). Gap? No.

25. **[bd151a65 / index-B6Bc9c9V.js] Import/Export — Import from a file (2B), empty CSV.**
    Action: choose `empty.csv` (0 bytes). Exact words: `The file you picked ("empty.csv") is empty,
    so pick a file with data instead.` Why plain: **yes**. Next: **yes**. Way out: **nothing** (pick
    another file). Gap? No.

26. **[bd151a65 / index-B6Bc9c9V.js] Import/Export — Import from a file (2B), CSV with no name
    column.**
    Action: choose `no-name-column.csv` with columns `Color,Sex`. Exact words: `No Name or ID column
    in no-name-column.csv. Add one, or skip the file.` Why plain: **yes**. Next: **yes**. Way out:
    **nothing** (fix the file or skip it; mapping controls are below). Gap? No.

27. **[bd151a65 / index-B6Bc9c9V.js] Import/Export — Restore backup file, truncated JSON.**
    Action: choose `broken-backup.json` containing `{not valid json`. Exact words: `"broken-backup.json"
    is only half a backup: it starts like one and stops partway. Nothing in your records was
    changed. Try that file again, or pick another backup.` Why plain: **yes**. Next: **yes**. Way
    out: **nothing** (pick that file or another one again). Gap? No.

28. **[bd151a65 / index-B6Bc9c9V.js] Import/Export — Restore backup file, JSON that is not a
    backup.**
    Action: choose `wrong-shape.json` containing `{"foo":"bar"}`. Exact words: `"wrong-shape.json" is
    not a backup file from this app. Choose a .JSON, .ZIP or .SQLITE backup. Nothing in your records
    was changed.` Why plain: **yes**. Next: **yes**. Way out: **nothing** (pick another file). Gap?
    No.

29. **[bd151a65 / index-B6Bc9c9V.js] Import/Export — Restore backup file, empty .json.**
    Action: choose `empty.json` (0 bytes). Exact words: `"empty.json" could not be read as a backup:
    no backup header or workspace records were found. Nothing in your records was changed. Try that
    file again, or pick another backup.` Why plain: **yes**. Next: **yes**. Way out: **nothing**
    (pick that file or another one again). Gap? No.

30. **[bd151a65 / index-B6Bc9c9V.js] Import/Export — Restore backup file, damaged ZIP.**
    Action: choose `corrupt.zip` with a cut-short `PK` header. Exact words: `"corrupt.zip" could not
    be opened as a backup archive. Check that it is a complete .ZIP backup, or pick another backup.
    Nothing in your records was changed.` Why plain: **yes**. Next: **yes**. Way out: **nothing**
    (pick another file). Gap? No.

31. **[bd151a65 / index-B6Bc9c9V.js] Import/Export — Replace from SQLite file, tiny file.**
    Action: choose `tiny.sqlite` (3 bytes). Exact words: `"tiny.sqlite" is only 3 bytes, too small
    to be a complete SQLite backup. Pick the complete backup file. Nothing in your records was
    changed.` Why plain: **yes**. Next: **yes**. Way out: **nothing** (pick another file). Gap? No.

32. **[bd151a65 / index-B6Bc9c9V.js] Import/Export — Replace from SQLite file, cut-short SQLite
    header.**
    Action: choose `foreign.sqlite` with a SQLite header and 216 short bytes. Exact words:
    `"foreign.sqlite" is cut short: its header names 62332607707200 bytes and the file holds 216.
    Pick the complete backup file. Nothing in your records was changed.` Why plain: **yes**. Next:
    **yes**. Way out: **nothing** (pick another file). Gap? No.

33. **[bd151a65 / index-B6Bc9c9V.js] Import/Export — Restore backup file, older-version backup.**
    Action: choose `old-version-backup.json` (`format: "pedigree-backup"`, `_schemaVersion: 2`).
    Exact words: `"old-version-backup.json" was written by an older version of the app (schema v2),
    and this build cannot open it as a backup. If it holds an animal list or an ancestor list,
    Import from a file in 2B can read it. Nothing in your records was changed.` Why plain: **yes**.
    Next: **yes**. Way out: **nothing** (try 2B or pick another file). Gap? No.

34. **[bd151a65 / index-B6Bc9c9V.js] Import/Export — Restore backup file, newer-version backup.**
    Action: choose `newer-version-backup.json` (`format: "pedigree-backup"`, `_schemaVersion: 99`).
    Exact words: `"newer-version-backup.json" was written by a newer version of the app (schema v99;
    this build reads up to v6). Update the app, then open the file again. Nothing in your records was
    changed.` Why plain: **yes**. Next: **yes** (`Update the app, then open the file again`). Way
    out: **nothing** (update then reopen; no update button in the message). Gap? No.

35. **[bd151a65 / index-B6Bc9c9V.js] Import/Export — Restore backup file, a spreadsheet.**
    Action: choose `herd-export.csv`. Exact words: `"herd-export.csv" is a spreadsheet, not an app
    backup. The app's 41-column Herd export goes in Import Herd (.CSV) in 2A. The 15-column starter
    template and other programs' spreadsheets belong in section 2B below. Or pick the app's own
    JSON/ZIP/SQLITE backup. Nothing in your records was changed.` Why plain: **yes**. Next: **yes**.
    Way out: **nothing** (pick another file; the sections are named). Gap? No.

36. **[bd151a65 / index-B6Bc9c9V.js] Import/Export — Restore backup file, .HTM pedigree chart.**
    Action: choose `pedigree.htm`. Exact words: `"pedigree.htm" is an Evans .HTM pedigree chart, not
    an app backup. The .HTM reader is not built yet. Nothing in your records was changed.` Why
    plain: **yes**. Next: **no**; nothing says to use 2B or pick another file. Way out: **nothing**.
    Gap? **Yes** — missing next step. **Fixed 2026-12-29:** new words `"pedigree.htm" is an Evans
    .HTM pedigree chart, not an app backup. The .HTM reader is not built yet. Pick a .JSON, .ZIP or
    .SQLITE backup instead. Nothing in your records was changed.`

37. **[bd151a65 / index-B6Bc9c9V.js] Import/Export — Restore backup file, Evans .XPEDX file.**
    Action: choose `chart.xpedx`. Exact words: `"chart.xpedx" is an Evans .XPEDX pedigree file, not
    an app backup. Pick an app backup instead; nothing was changed.` Why plain: **yes**. Next:
    **yes**. Way out: **nothing** (pick another file). Gap? No.

38. **[bd151a65 / index-B6Bc9c9V.js] Herd — search with no result.**
    Action: type `zzzz-no-result` in the herd search. Exact words: `No rabbit animals match this
    filter. Change the search, or clear it to see all your rabbits.` Button: `Clear Search
    “zzzz-no-result”`. Why plain: **yes**. Next: **yes**. Way out: **button** (`Clear Search`). Gap?
    No.

39. **[bd151a65 / index-B6Bc9c9V.js] Quick jump search — no result.**
    Action: open Quick jump search, type `zzzz-no-result`. Exact words: `No matches for
    'zzzz-no-result'. Try an ear #, name, or screen.` Why plain: **yes**. Next: **yes** (`Try an ear
    #, name, or screen`). Way out: **nothing** (type another search; `Close` only closes the
    dialog). Gap? No.

40. **[bd151a65 / index-B6Bc9c9V.js] Any screen — save with storage full (top banner).**
    Action: set browser storage quota below current usage, open Add Rabbit, save `Full Storage Two`.
    Exact words: `This app's storage in this browser is full. Free some space, or export a backup
    first.` Buttons: `Open Recovery & Backups`, `Dismiss`. Why plain: **yes**. Next: **yes**
    (`Free some space, or export a backup first`). Way out: **button** (`Open Recovery & Backups`).
    Gap? No.

41. **[bd151a65 / index-B6Bc9c9V.js] Herd — Add Rabbit, save with storage full (editor alert).**
    Action: same save as row 40, inside the Add Rabbit dialog. Exact words: `Could not save record
    to browser storage — your typed entries have been kept intact. Open Recovery & Backups to
    export or free space, then try again.` Button: `Open Recovery & Backups`. Why plain: **yes**.
    Next: **yes**. Way out: **button** (`Open Recovery & Backups`). Gap? No.

42. **[bd151a65 / index-B6Bc9c9V.js] Import/Export — Import Herd (.CSV) in 2A, another program's
    CSV.**
    Action: choose `other-program.csv` with columns `foo,bar` in `Import Herd (.CSV)`. Exact words:
    `"other-program.csv" belongs in section 2B below if it is the 15-column starter template or
    another program's spreadsheet. Import Herd (.CSV) in 2A takes only the 41-column Herd export
    this app writes in 01 · System Backup. Nothing in your records was changed.` Why plain:
    **yes**. Next: **yes**. Way out: **nothing** (pick another file; 2B is named). Gap? No.

43. **[bd151a65 / index-B6Bc9c9V.js] Import/Export — Open Backup Copy from Device, damaged ZIP.**
    Action: choose `corrupt-copy.zip` in `Downloaded Backup Copy file`. Exact words: `File
    "corrupt-copy.zip" is not a valid Backup Copy .ZIP file. Nothing in your records were changed.`
    Why plain: **yes**. Next: **no**; nothing says to pick another copy or try again. Way out:
    **nothing**. Gap? **Yes** — missing next step. **Fixed 2026-12-29:** new words `File
    "corrupt-copy.zip" is not a valid Backup Copy .ZIP file. Pick another Backup Copy .ZIP file with
    Open Backup Copy from Device. Nothing in your records were changed.`

44. **[bd151a65 / index-B6Bc9c9V.js] Import/Export — Single-Animal Transfer Packet, wrong JSON.**
    Action: choose `bad-transfer.json` containing `{"foo":1}`. Exact words: `This file is not a Free
    Pedigree transfer packet.` Why plain: **yes**. Next: **no**; nothing says to pick a transfer
    packet or clear the file. Way out: **nothing** (the `Clear` button removes it). Gap? **Yes** —
    missing next step. **Fixed 2026-12-29:** new words `This file is not a Free Pedigree transfer
    packet. Press Clear, then choose a .pedigree-transfer.json file.`

45. **[bd151a65 / index-B6Bc9c9V.js] Import/Export — Calendar file import, not a calendar export.**
    Action: choose `bad-calendar.ics` containing plain text in `Review a Calendar (.ICS) File`.
    Exact words: `“bad-calendar.ics” is not a calendar export, so pick a .ics calendar file from your
    calendar app.` Why plain: **yes**. Next: **yes**. Way out: **nothing** (file picker). Gap? No.

### Count

- Numbered rows: **45**.
- Rows not a plain sentence with a way out (gaps): **5** — row 4 (future birth date), row 13 (task
  title required), row 36 (restore picker .HTM chart), row 43 (damaged Backup Copy .ZIP), row 44
  (wrong transfer packet). **All five fixed 2026-12-29**; see the Fixed note in each row.
- One-sentence wording fix named, not a gap: row 19 (`More kit are weaned or died...` should be
  `More kits are weaned or died...`, one word). **Fixed 2026-12-29.**
- The original walk changed no app code. The 2026-12-29 message-only fix changed only those six
  message strings and their matching test expectations.

## PART 2 — FOR AI / DEVELOPERS

### Walk method

- Production keeper build from `npm run build` on local main `bd151a65e`; `dist/build.json` records
  entry `assets/index-B6Bc9c9V.js`, commit `bd151a65`, `builtAt` `2026-12-29T10:23:02.072Z`,
  `dev false`. Served from `/tmp/serve` on the chat preview host
  `pv-7555da1293c3-agent37-0447fa88-8bb6-498d-b76e-99e764c5af0f.freebuff.site`; the page's entry
  script matched `index-B6Bc9c9V.js`.
- Browser: the chat's Cloud browser tab, 1280 × 800, service worker registered. Workspace was
  started through Getting Started → `Finish with sample herd` (293 sample animals, 327 sample
  records, 1 species, 1 photo), then own records were added through the UI for the walks
  (`Future Test`, `No Breed Test`, `Quota Test`, `Full Storage Test`, etc., a future-dated breeding,
  two tasks).
- Storage-full walk: used Chrome DevTools Protocol `Storage.overrideQuotaForOrigin` on the preview
  origin with `quotaSize: 1000000` (below current ~11.9 MB usage), then saved an Add Rabbit form.
  Both the global banner and the editor alert in rows 40–41 appeared. Quota was restored to
  10 GB afterwards; no workspace data was cleared.
- Network cut mid-action: `context.setOffline(true)` then Add Task saved `Offline Save Test` with
  no error message (`Task Offline Save Test saved. Next due 2026-12-29.`), confirming the
  offline-first save path. `Connect Google Calendar` with the network cut showed no message, and
  the calendar section collapsed; no client ID is configured in this build.
- No screenshots taken. No app code, tests, config, launch files, boot locks or protected files
  changed.

### Source anchors

- Animal editor guards and messages: `src/domain/models/animalEditorGuards.ts`;
  `src/components/AnimalEditorModal.tsx`; sample-parent note:
  `src/components/herd/AnimalEditorSections.tsx`.
- Care/weight journal validation: `src/domain/models/helpers.ts`;
  `src/domain/models/weightInput.ts`; `src/components/herd/HerdCareJournal.tsx`.
- Breeding date/count rules: `src/domain/models/breedingDateRules.ts`;
  `src/domain/litterKitCount.ts`; `src/components/breeding/LitterOutcomeModal.tsx`.
- Backup sentences: `src/components/hub/backupSentences.ts`;
  `src/domain/workspaceBackupHeader.ts`;
  `src/domain/models/helpers/schemaAndSnapshots.ts` (`CURRENT_BACKUP_SCHEMA_VERSION = 6`,
  oldest readable schema v3).
- Import review warnings: `src/domain/importers/csvPedigreeImporter.ts`;
  `src/domain/importers/pedigreeImportEngine.ts`;
  `src/components/external-importer/` and `src/domain/workspaceBackupParsing.ts`.
- Transfer packet refusal and calendar import copy: `src/components/` external importer messages;
  `src/components/calendar-import/` (as reached in the Import/Export 2B/2C sections).
- Storage-full banner and editor alert: `src/hooks/useWorkspaceStore.ts` and
  `src/components/animalEditor/AnimalEditorSaveFeedback.tsx`.

### Limits and observations not counted as rows

- Google Calendar connect actions were not walked because this build has no OAuth client ID
  (`This copy needs your Google client ID before Google sign-in will work.`), and clicking Connect
  with no network produced no error message.
- A future-dated Rabbit breeding (bred date `2027-12-29`) saved with no refusal or warning in the
  Breeding pairing logger; not an error row.
- Clearing the breed field on Add Rabbit saved with no `No breed or variety` prompt in this build;
  no error row.
- A birth date of `1900-01-01` saved without the species maximum-age warning in this build; no
  error row.
- The Add Task form accepted an empty due date and saved the task as `No due date`; the
  add-selected-tasks-to-calendar path is not present in this keeper build (no task selection
  controls), so the old `Selected task(s) have no due date to add to calendar.` message was not
  reached.
- Task selection bulk controls, medication withdrawal confirmations, sex-change conflict,
  upload-size caps, ZIP import with missing photos, and hidden-module screens were not walked.
- A forced IndexedDB `put` quota failure in the editor also produced a `Partly saved: the main
  record for save ... is saved here, but a finishing step failed. Check the record before trying
  again so nothing is entered twice.` banner with `Open Recovery & Backups` and `Dismiss`; it was
  reached through an injected prototype failure, not the quota override, and is listed here
  rather than counted as a row.
