SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Old and foreign backup files — walk and refusal fixes

Build walked after the fixes: production keeper build **3fe89714 / assets/index-DJqqGjYV.js**,
`builtAt` `2026-12-29T13:51:45.779Z`, `dev false` (`dist/build.json`, built from `origin/main`
tip `5bedb3fb5` plus this job's changes; the `commit` stamp is this job's pre-amend commit). The
first walk on the base commit before the fixes was build **46d1b399 / assets/index-D23V6F4a.js**,
`builtAt` `2026-12-29T13:05:40.862Z`, `dev false`.

Walk date: 2026-12-29. Shape 24. Fresh empty workspace, Rabbit only, farm `My Workspace`. One
animal was seeded first via 2B with `seed-herd.csv`: Herd `Active (1)`, `Seed Clover`; Settings
`Farm / Rabbitry Name` `My Workspace`, `Active Species` `Rabbit`. Every file was tried through
the visible hidden inputs of the production build: the **2A Restore / Replace (.JSON / .ZIP)**
input (`Restore backup file`) for backup cases, and the **2B Import from a file** input
(`accept=".csv,.tsv,.txt,.json,.zip"`, file type `Spreadsheet or backup file`) for import cases.
Nothing was merged or confirmed. After each file the Herd screen and Settings screen were read
again.

## PART 1 — FOR HUMANS

### Numbered findings

1. **`old-version-backup.json` — backup from an older version (2A Restore).** PASS after the
   walk; no fix needed.
   - **App said:** `"old-version-backup.json" was written by an older version of the app (schema
     v1), and this build cannot open it as a backup. If it holds an animal list or an ancestor
     list, Import from a file in 2B can read it. Nothing in your records was changed.`
   - **Herd and settings:** stayed `Active (1)` with `Seed Clover`; `My Workspace` and `Rabbit`.
     No preview stood and no confirm button appeared.
   - **One clear reason sentence:** yes. The first sentence names the file, the older schema
     version and that this build cannot open it as a backup; the next sentence gives the only
     other door. At 2B the same file previewed `1 animal · 1 active · 0 archived` with
     `Merge 1 Animal Into This App`, which matches the 2A sentence; it was not merged.

2. **`other-product-backup.json` — backup from another product with an unknown header and
   fields (2A Restore).** PASS after the walk; no fix needed.
   - **App said:** `"other-product-backup.json" is not a backup file from this app: its format
     tag is not one this app writes. Choose a .JSON, .ZIP or .SQLITE backup. Nothing in your
     records was changed.`
   - **Herd and settings:** stayed `Active (1)` with `Seed Clover`; `My Workspace` and `Rabbit`.
     No preview stood.
   - **One clear reason sentence:** yes. The first sentence names the file and the unknown
     format tag. The file had `format: "herdtrack-backup"`, `product: "HerdTrack Pro"` and
     unknown `herd` fields. At 2B it previewed `1 animal` from its `animals` row with
     `Merge 1 Animal Into This App`; it was not merged.

3. **Renamed files — `photo-renamed.json` (real PNG bytes named `.json`) and
   `notes-renamed.zip` (plain text named `.zip`).** FAIL before the fixes at both 2A and 2B;
   PASS after the fixes.
   - **2A before (old build):** both files showed `"photo-renamed.json" could not be read as a
     backup: no backup header or workspace records were found. Nothing in your records was
     changed. Try that file again, or pick another backup.` and the same sentence with
     `"notes-renamed.zip"`. This did not name the real reason and told the keeper to try the same
     renamed file again.
   - **2A after (new build):**
     - `photo-renamed.json`: `"photo-renamed.json" is not a backup: it holds PNG image. Pick a real
       backup. Nothing in your records was changed.`
     - `notes-renamed.zip`: `"notes-renamed.zip" is not a backup: it holds text. Pick a real
       backup. Nothing in your records was changed.`
   - **2B before (old build):** `photo-renamed.json` was not refused. It showed
     `Animals & Ancestors 0`, `Skipped unsupported file(s) (photo-renamed.json). Export other
     programs' pedigrees as CSV.` and an enabled `Merge 0 Animals Into This App` button.
     `notes-renamed.zip` showed `Could not read "notes-renamed.zip" as a spreadsheet: no readable
     table or JSON pedigree was found. Open it in a spreadsheet app to check it saves as CSV,
     then try again.` — it did not name a renamed ZIP file and sent the keeper to a spreadsheet
     app.
   - **2B after (new build):**
     - `photo-renamed.json`: `"photo-renamed.json" is not a JSON file: it is another type. Nothing
       changed. Pick CSV, JSON, ZIP.`
     - `notes-renamed.zip`: `"notes-renamed.zip" is not a ZIP file: it does not open as ZIP.
       Nothing changed. Pick CSV, JSON, ZIP.`
     Both showed the sentence in the 2B alert/file row, with no Merge button.
   - **Herd and settings:** stayed `Active (1)` with `Seed Clover`; `My Workspace` and `Rabbit`
     after every try before and after the fixes.
   - **One clear reason sentence:** no before (see words above); yes after. The wrong refusal
     named both files and the door: 2A named `photo-renamed.json` and `notes-renamed.zip`; 2B
     named both files too.

4. **`missing-backup-part.zip` — valid ZIP backup with no `pedigree-backup.json` or
   `photos/manifest.json` (2A Restore).** FAIL before the fix; PASS after the fix.
   - **2A before (old build):** `"missing-backup-part.zip" is not a backup file from this app.
     Choose a .JSON, .ZIP or .SQLITE backup. Nothing in your records was changed.` This called a
     ZIP from this app a backup from another product and did not name the missing part.
   - **2A after (new build):** `"missing-backup-part.zip" is missing parts: no
     pedigree-backup.json or photos/manifest.json. Pick a full backup. Nothing in your records was
     changed.` No preview stood.
   - **2B note:** the same ZIP was accepted by the 2B bundle reader from its
     `records/animals.csv` entry: preview `1 animal · 1 active · 0 archived`, button
     `Merge 1 Animal Into This App`. It was not merged; 2B acceptance was not changed. The wrong
     refusal named `missing-backup-part.zip` at 2A.
   - **Herd and settings:** stayed `Active (1)` with `Seed Clover`; `My Workspace` and `Rabbit`.
   - **One clear reason sentence:** no before; yes after. The fixed sentence names the missing
     file parts and the next step.

5. **`newer-version-backup.json` and `newer-version-backup.zip` — backup with schema v99, newer
   than this build (`v6`).** PASS after the walk; no fix needed.
   - **2A JSON:** `"newer-version-backup.json" was written by a newer version of the app (schema
     v99; this build reads up to v6). Update the app, then open the file again. Nothing in your
     records was changed.`
   - **2A ZIP:** `"newer-version-backup.zip" was written by a newer version of the app (schema
     v99; this build reads up to v6). Update the app, then open the file again. Nothing in your
     records was changed.`
   - **2B ZIP:** the same sentence with `"newer-version-backup.zip"`, shown in the 2B alert/file
     row; no Merge button.
   - **Herd and settings:** stayed `Active (1)` with `Seed Clover`; `My Workspace` and `Rabbit`.
   - **One clear reason sentence:** yes. It names the newer schema, the build ceiling, the update
     step and the promise that nothing changed.

6. **`single-rabbit.XML` — Evans/Everbreed-style single-rabbit XML named `.XML`, not a real
   export (2B Import).** PASS after the walk; no fix needed.
   - **App said:** `"single-rabbit.XML" is not a table, JSON pedigree or CSV, so Import from a
     file cannot import it. Nothing in your records were changed. Pick a CSV, TSV, JSON or ZIP
     file instead.` No Merge button appeared.
   - **Herd and settings:** stayed `Active (1)` with `Seed Clover`; `My Workspace` and `Rabbit`.
   - **One clear reason sentence:** yes, for this door: the first sentence names the file and says
     it is not a table, JSON pedigree or CSV, so Import from a file cannot import it. It does not
     use the words XML or Evans; the keeper still gets the reason and the supported file types.

### What changed in this job

- **Wrong refusals fixed:** `photo-renamed.json` and `notes-renamed.zip` at 2A and 2B
  (`backupSentences.ts`, `hubBackupImportActions.ts`, `hubBackupMessages.ts`,
  `csvPedigreeImporter.ts`, `externalImporterMessages.ts`), and `missing-backup-part.zip` at 2A
  (`backupSentences.ts`). Added code and messages were trimmed so the dev preview precache stays
  at `5022 KiB` of its `5022 KiB` ceiling; `npm run verify:bundle-budget` passes both directions.
- **Reason for the 2B change:** a binary file named `.csv`, `.tsv`, `.txt`, `.json` or `.zip`
  used to become an empty preview that could offer `Merge 0 Animals Into This App` (or a
  spreadsheet warning). It is now refused with the renamed-file sentence. No other file type
  was newly accepted or newly refused.
- **Checks that failed on old code and passed on new** (5 named checks in the two component test
  files):
  - `SHAPE-24-RENAMED-JSON-2A-UNNAMED-1` — `photo-renamed.json` at 2A
  - `SHAPE-24-RENAMED-ZIP-2A-UNNAMED-1` — `notes-renamed.zip` at 2A
  - `SHAPE-24-MISSING-PART-2A-UNCLEAR-1` — `missing-backup-part.zip` at 2A
  - `SHAPE-24-RENAMED-JSON-2B-UNREFUSED-1` — `photo-renamed.json` at 2B
  - `SHAPE-24-RENAMED-ZIP-2B-UNCLEAR-1` — `notes-renamed.zip` at 2B
- **Kept existing checks:** the earlier shape-24 PNG `.png` and newer-schema backup ZIP 2B
  checks still pass, along with the full related test files (`104 passed`).

### Limits

- The files were staged through the page's hidden file inputs; the OS picker dialog itself was
  not opened. No Merge or Restore confirm was pressed, so restore commit behavior was not part
  of this walk.
- The same files were also tried at both doors where the row says so; 2B previews for old,
  foreign and missing-part files were read but not merged.
- No screenshots are kept. The test files were temporary scratch files under `/tmp/shape24`
  and were not added to the repo.

## PART 2 — FOR AI / DEVELOPERS

- **Build:** `npm run build` from `5bedb3fb5` plus this job's source changes; `dist/build.json`
  entry `assets/index-DJqqGjYV.js`, `builtAt` `2026-12-29T13:51:45.779Z`, `commit` `3fe89714`,
  `dev false`.
- **Walk:** production static build served on `127.0.0.1:3022`; fresh Chromium profile; fresh
  empty Rabbit workspace seeded with `Name,Species\nSeed Clover,Rabbit\n`. 2A input index 2
  (`Restore backup file`); 2B input index 5 (`accept=".csv,.tsv,.txt,.json,.zip"`), with
  `Remove all files` between 2B cases. Herd and Settings were re-read after each case; every
  case kept `Active (1)` / `Seed Clover` / `My Workspace` / `Rabbit`.
- **Source changes:**
  - `src/components/hub/hubBackupMessages.ts`: `sniffNonBackupKind` names `PNG image`, `text` or
    `other data` from the uploaded bytes.
  - `src/components/hub/hubBackupImportActions.ts`: passes the sniffed content kind to
    `describeUnreadableBackup` when a 2A upload is neither JSON, ZIP nor SQLite.
  - `src/components/hub/backupSentences.ts`: inline branches for the `file bytes are` marker
    and the missing-part message; the missing-part branch runs before the generic wrong-file
    branch.
  - `src/domain/importers/csvPedigreeImporter.ts`: binary bytes under a supported text/archive
    extension throw `Unsupported binary file renamed .<ext>` instead of entering the preview.
  - `src/components/external-importer/externalImporterMessages.ts`: maps that marker and
    `Could not open ZIP archive` to the plain renamed-file sentences; backup filenames keep the
    damaged Backup Copy sentence.
- **Checks:** five named `SHAPE-24-*` checks in
  `src/components/__tests__/externalImporterPanel.render.test.tsx` and
  `src/components/__tests__/importExportHubBackupRestore.render.test.tsx` failed before the
  source changes and passed after; the two full test files plus
  `importRestorePlainSentences.test.tsx` and `externalImporterHookResiduals.test.tsx` gave
  `104 passed`. `npm run lint`, `npm run build`, `npm run verify:docs` and
  `npm run verify:bundle-budget` passed.
- **Not changed:** `AGENTS.md`, `src/App.tsx`, deploy scripts, workflows and the master prompt
  were not touched. No `verify:coverage` run.
