SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# A new keeper's first ten minutes on the production keeper build

Build walked: production keeper build **2f5465cc / index-CSmPYBH_.js**, `builtAt`
`2026-12-29T10:42:11.325Z` (`dist/build.json`, `dev false`). The stamp applies to every
exact word quoted below.

## PART 1 — FOR HUMANS

I acted as a keeper with an empty herd and no history who has never seen the app. I started
at the first open, used the mouse and the keyboard (Tab, Enter, typing, Escape) at 390 × 844,
and walked the core loop to the end: Getting Started → Home → Herd → add a Doe and a Buck →
Breeding Record → log a breeding → take a backup (a local Backup Copy, then a Complete
Backup (.ZIP)). No app code changed.

One numbered row for each point where a keeper would stop and ask a question. "Answered?"
says whether the app answers that question anywhere on that screen.

1. **[2f5465cc / index-CSmPYBH_.js] Getting Started, step 2 of 3 — Species.**
   Exact words: `Choose your species`, `Pick every species you keep. Only the species you
   choose stay in this app, and each row shows the sample herd you can load next.`, and
   under each species `Sample herd: 293 animals · 327 records` (Rabbit, selected) through
   `Sample herd: 324 animals · 359 records` (Cat); `1 of 11 selected. At least one species
   is required.` Question: "What is a sample herd, and does choosing Rabbit load 293 animals
   into my herd now?" Answered: **yes** (the intro says the rows show a sample herd you can
   load next; step 3 offers `Add your first animal ... Nothing is preloaded.`).

2. **[2f5465cc / index-CSmPYBH_.js] Home — All Species, first screen after setup.**
   Exact words: `Ten Minute Farm — All Species`, `Workspace ready. Register your first
   animal when you are.`, `Species 1`, `Gestations 0`, `Open Tasks 0`, and
   `Early testing version — use with extreme caution.` Question: "What do I need to be
   cautious about — is my data at risk?" Answered: was **no** (no sentence on this screen
   said what the caution was about). **Fixed 2026-12-29 on 19e3ef9b / index-CI2k23CW.js:**
   the note keeps every old word and adds `Testing changes can still change or lose
   records, so download a Complete Backup (.ZIP) of anything you cannot lose.` Now
   Answered: **yes**.

3. **[2f5465cc / index-CSmPYBH_.js] Home — footer, no backup yet.**
   Exact words: `No backup yet`, and in the footer paragraph `Your records stay on this
   device; export anytime from Import / Export.` and `Shortcuts: H Home · D Dashboard ·
   R Herd · K Bench · B Breeding · P Pedigree · I Import/Export · S Settings`. Question:
   "Is my work safe, and how do I make a backup?" Answered: **yes** (the footer names
   Import / Export and shortcut `I`; the `Menu` button opens `Import / Export`).

4. **[2f5465cc / index-CSmPYBH_.js] Herd — Add Rabbit form, Ear Number.**
   Exact words: `Ear Number` next to the button `Set ID pattern`. Question: "What does
   Set ID pattern do, and is it required?" Answered: **yes** (opening it shows `Rabbit ID
   pattern`, `Prefix (optional, up to 10 chars)`, `Include 2-digit year`, `Digits 2 (01)`
   / `3 (001)`, `Separator Dash (-)` / `None`, `Example: 26-01 · Fills first unused number
   (skips active, archived, and sample tags).`, `Save pattern`, `Cancel`).

5. **[2f5465cc / index-CSmPYBH_.js] Herd — Add Rabbit form, Weight.**
   Exact words: `Weight`, the unit menu `lb + oz`, `lb + oz (7#6)`, `lb`, `kg`, `g`, and
   the placeholder `e.g. 10#5 or 10.5 lb`. Question: "What does `lb + oz (7#6)` mean?"
   Answered: **yes** (the weight field example `e.g. 10#5 or 10.5 lb` shows the `#` format;
   the label itself does not spell out `7#6`). **Helper added 2026-12-29 on 19e3ef9b /
   index-CI2k23CW.js:** when the `lb + oz (7#6)` unit is chosen, one line under it reads
   `In the 7#6 format, the number before # is pounds and the number after # is ounces.`

6. **[2f5465cc / index-CSmPYBH_.js] Herd — herd list, after saving `First Doe` and `First Buck`.**
   Exact words on each row: `3G: 0/14`, `Unweighed`, `COI 0.0% · 0/14`; and `Tap any animal
   row to open its full page`.    Question: "What are 3G and COI, and are zeros good?"
   Answered: was **no** (the Herd list did not explain them; opening an animal shows `0/14
   3-gen ancestors named (0%) · incomplete pedigree` and `Inbreeding: 0% only means no
   shared ancestor was found in the generations this herd records. Parents are missing, so
   this is not proof they are unrelated.` on the animal's own page, not here). **Fixed
   2026-12-29 on 19e3ef9b / index-CI2k23CW.js:** a line under the herd list reads `3G
   counts the ancestors known in 3 generations out of 14, and COI is the inbreeding
   percent, where a low number such as 0.0% means no shared ancestor was found in the
   recorded pedigree.` Now Answered: **yes**.

7. **[2f5465cc / index-CSmPYBH_.js] Herd — herd list, keyboard.**
   Exact words: `Tap any animal row to open its full page`. Question: "How do I open an
   animal with the keyboard?" Answered: was **no** (the rows are buttons named `Open First
   Doe` / `Open First Buck`, and Tab then Enter opens the record; no words on this screen
   said so). **Fixed 2026-12-29 on 19e3ef9b / index-CI2k23CW.js:** the phone hint now reads
   `Tap a row to open, or press Tab to move and Enter to open.` and the wider hint reads
   `Tap any animal row to open its full page, or press Tab to move to a row and press Enter
   to open it.` No key binding changed. Now Answered: **yes**.

8. **[2f5465cc / index-CSmPYBH_.js] Herd — after pressing `Save a backup` in the banner.**
   Exact words: toast `Saved Backup Copy (2 animals, 0 photos · 2.6 KB).`; the banner still
   reads `No copy saved off this device yet` and `Local Backup Copies stay in this browser.
   Download a complete .ZIP backup (Import/Export → Complete Backup (.ZIP)) to keep a copy
   off this device.` with `Save a backup`, `Open Backups`, `Remind me in 24 hours`.
   Question: "Did my backup save, and did a file download?" Answered: **yes** (the toast
   says the Backup Copy saved; the banner says it stays in this browser and names Complete
   Backup (.ZIP) for an off-device file).

9. **[2f5465cc / index-CSmPYBH_.js] Herd — after downloading Complete Backup (.ZIP).**
   Exact words: banner heading `New changes since your last backup`, then `Your last backup
   was saved Dec 29, 2026, 5:46 AM. Records were updated Dec 29, 2026, 5:46 AM.` Question:
   "I just saved a backup. Why does it say new changes, and do I need to save again?"
   Answered: was **no** (the banner showed two timestamps and no sentence saying whether the
   latest records were in the backup). **Fixed 2026-12-29 on ee5f3914 / index-CCdm5Nv7.js:** the sentence now reads `Your last
   backup was saved Dec 29, 2026, 5:46 AM. Records were updated Dec 29, 2026, 5:46 AM, so
   your latest edits are not in that backup yet.` and the heading stays `New changes since
   your last backup`. Now Answered: **yes**.

10. **[2f5465cc / index-CSmPYBH_.js] Breeding Record — pairing logger, Rest window.**
    Exact words: `Rest window:` with buttons `14d`, `21d`, `30d` (`21d` selected), and
    `No prior recorded litter date.` Question: "What is the rest window, and which one
    should I pick?" Answered: **no** (the screen says earlier texts apply only with a
    prior litter date, but never says what the rest window is the wait for or how to
    choose 14, 21 or 30 days). **Fixed 2026-12-29 on ee5f3914 / index-CCdm5Nv7.js:** one sentence now sits under the
    `14d` / `21d` / `30d` buttons: `Rest window is the wait after a litter before the doe
    is bred again.` The field and its value are unchanged. Now Answered: **yes**.

11. **[2f5465cc / index-CSmPYBH_.js] Breeding Record — ledger row after logging.**
    Exact words: `Logged First Doe × First Buck and scheduled 6 tasks.`, ledger row
    `First Doe × First Buck · Bred · Inbreeding (COI) 0.00%`, `Bred Dec 29, 2026 · Due
    Jan 29, 2027`, `Record births / counts`, `Breeding Certificate`. Question: "What does
    Inbreeding (COI) 0.00% mean, and is that good?" Answered: was **no** (the ledger showed
    the number with no explanation; the animal page explains COI, not this screen). **Fixed
    2026-12-29 on 19e3ef9b / index-CI2k23CW.js:** the ledger now says `Inbreeding (COI)
    shows how closely related the parents are, and a low number such as 0.00% means no
    shared ancestor was found in the recorded pedigree.` The same sentence sits under
    `Projected COI` in the Add / Edit animal form (the keeper build's form COI figure).
    The breeding pairing form's `Projected Offspring Inbreeding Coefficient` sentence was
    also added in `GeneticsBreakdownSection.tsx`; that genetics panel is hidden in the
    keeper build. Now Answered: **yes**.

12. **[2f5465cc / index-CSmPYBH_.js] Import/Export — System Backup, local backup list.**
    Exact words: `All Records 2 animals · 1 breeding`, `Local Backups 5 Backup Copies`,
    `Manual Backup Copy · 12/29/2026, 5:46:21 AM`, `Local backup · v6 · 2 animals · 0
    photos · 2.6 KB · Banner 1-click save`, and `Backup Copy (Fallback) · IndexedDB
    Fallback · 2 animals · 0 photos · 1 species · 4.0 KB` with `Compare` and `Restore`.
    Question: "What is an IndexedDB Fallback Backup Copy, and is it a real backup I can
    restore?" Answered: was **no** (the page did not explain `Fallback` or `IndexedDB`; it
    only said `Backup Copies are real backups.` and `Backup files in .JSON, .ZIP, or raw
    .SQLITE can be restored.`). **Fixed 2026-12-29 on ee5f3914 / index-CCdm5Nv7.js:** the row keeps `Backup Copy
    (Fallback)`, drops `IndexedDB Fallback · ` from the keeper's line (it now starts
    `2 animals · 0 photos · 1 species · 4.0 KB`), and adds the line `A Backup Copy the app
    keeps in this browser. You can restore it.` The delete button's accessible name is now
    `Delete Backup Copy <date>`. Now Answered: **yes**.

13. **[2f5465cc / index-CSmPYBH_.js] Import/Export — Backup Status, after Complete Backup (.ZIP).**
    Exact words: `Backup Status`, `New changes since your last backup`, `just now`, and
    `Your latest workspace edits are covered by your backup from Dec 29, 2026, 5:46 AM.`
    Question: "Do I have changes that are not in the backup, or are my latest edits
    covered?" Answered: was **no** (the heading said new changes since the backup while
    the sentence under it said the latest edits were covered). **Fixed 2026-12-29 on ee5f3914 / index-CCdm5Nv7.js:** the
    hub now shows the same sentence as row 9 under `New changes since your last backup`:
    `Your last backup was saved Dec 29, 2026, 5:46 AM. Records were updated Dec 29, 2026,
    5:46 AM, so your latest edits are not in that backup yet.` Now Answered: **yes**.

### Count

- Numbered rows: **13**.
- Rows the app does not answer: **0** (was 4 after the first 2026-12-29 wording fix, 8 at
  the first walk).
- Rows the app answers on that screen: **13**.
- Rows fixed 2026-12-29: **8** (rows 2, 6, 7, 9, 10, 11, 12, 13), plus a `7#6` helper on
  row 5.

## PART 2 — FOR AI / DEVELOPERS

### Walk method

- Production keeper build: `npm run build` on local HEAD `2f5465ccb` (the workspace branch
  already contained `origin/main`; `git merge --ff-only origin/main` said up to date).
  `dist/build.json` records entry `assets/index-CSmPYBH_.js`, commit `2f5465cc`, `builtAt`
  `2026-12-29T10:42:11.325Z`, `dev false`.
- Served with `npx vite preview --host 0.0.0.0 --port 3006 --strictPort` and the chat preview
  hostname. Browser viewport 390 × 844 CSS px; mouse clicks and keyboard input (Tab, Enter,
  typing, Escape) through the chat browser.
- Fresh workspace: Getting Started step 1 farm name `Ten Minute Farm` → Continue; step 2
  Rabbit only (`1 of 11 selected`) → Continue; step 3 `Add your first animal` → `Finish
  setup` → Home `/`. Then Home `Register your first animal` → Herd `/herd/` → `Add Rabbit`:
  `First Doe`, ear `TM-01`, default Doe / Active → `Save Rabbit`. Then `Add Rabbit`: `First
  Buck`, ear `TM-02`, clicked `Buck` → `Save Rabbit`. Then `Breeding Record` → `/breeding/`:
  picked `First Buck (TM-02)` and `First Doe (TM-01)`, default date 2026-12-29, default
  `Bred`, default 21d rest window, `Schedule tasks` checked → `Log Rabbit Breeding`. Then
  banner `Save a backup` (toast `Saved Backup Copy (2 animals, 0 photos · 2.6 KB).`), then
  `Open Backups` → `/import-export/` → `Complete Backup (.ZIP)` downloaded
  `pedigree-archive-2026-12-29-054641-qplh.zip`.
- Keyboard checks: Getting Started step 1 Tab order is Keep default → Name → Continue →
  Details → Close device capability notice, then header links; Herd `Add Rabbit` opened with
  Enter moves focus to the name input in the `Add Rabbit` dialog; Herd row focused and Enter
  opens the animal record panel. Earlier turns in the same walk also opened the `Menu` button
  (Settings, Developer, Import / Export, Memo Pad, Refresh app, Search (coming soon),
  Documentation (coming soon)), the `More` button (Bench, Memo Pad), `Set ID pattern`, `Save
  View` (`View name`, `Save`, `Cancel`, `Include search text`), and `Been here before?`
  (`Welcome back`, four choices, `I'm new — set me up`).
- Browser state only was changed (one workspace and its downloaded backup file); no app
  code, tests, config, launch files or budget files were changed.

### Wording fix check (2026-12-29)

- Production keeper build `npm run build` on `ee5f39145`; `dist/build.json` records entry
  `assets/index-CCdm5Nv7.js`, commit `ee5f3914`, `builtAt` `2026-12-29T10:57:39.683Z`, `dev
  false`. Served on port 3006 at 390 × 844.
- Row 10 on `/breeding/`: `Rest window:` `14d` `21d` `30d` then `Rest window is the wait
  after a litter before the doe is bred again.` Field and selected value unchanged.
- Row 12 on `/import-export/`: `Backup Copy (Fallback) · 12/29/2026, 6:01:23 AM`, `2
  animals · 0 photos · 1 species · 4.0 KB`, `A Backup Copy the app keeps in this browser.
  You can restore it.` `Compare` and `Restore` unchanged; no horizontal overflow.
- Rows 9 and 13: `New changes since your last backup`, `just now` on `/import-export/`
  and `Your last backup was saved Dec 29, 2026, 6:01 AM. Records were updated Dec 29,
  2026, 6:01 AM, so your latest edits are not in that backup yet.` on both `/import-export/`
  and `/herd/`. Buttons unchanged (`Save a backup`, `Open Backups`, `Remind me in 24
  hours`).
- Focused checks: `npx tsc --noEmit` PASS; `npx vitest run` on `backupStatus.test.ts`,
  `UnifiedBackupVaultPanel.paths.test.tsx` and `tierARecoveryAndEditor.render.test.tsx`
  65/65 pass (two existing delete-button name queries updated from `Delete IndexedDB
  Backup Copy` to `Delete Backup Copy`; no new test).

### Wording fix check 2 (2026-12-29)

- Production keeper build `npm run build` on `19e3ef9bc`; `dist/build.json` records entry
  `assets/index-CI2k23CW.js`, commit `19e3ef9b`, `builtAt` `2026-12-29T11:18:28.003Z`, `dev
  false`. Served on port 3006; every read below was at `innerWidth` 390 and no page had
  horizontal overflow.
- Home: `Early testing version — use with extreme caution. Testing changes can still
  change or lose records, so download a Complete Backup (.ZIP) of anything you cannot
  lose.`
- Herd list, phone hint: `Tap a row to open, or press Tab to move and Enter to open.`
  (wider hint: `Tap any animal row to open its full page, or press Tab to move to a row and
  press Enter to open it.`); legend: `3G counts the ancestors known in 3 generations out
  of 14, and COI is the inbreeding percent, where a low number such as 0.0% means no
  shared ancestor was found in the recorded pedigree.`
- Add Rabbit form with `lb + oz (7#6)` chosen: `In the 7#6 format, the number before # is
  pounds and the number after # is ounces.` With First Buck as Sire and First Doe as Dam:
  `Projected COI: 0.00% (Outcross) · 2/14 3-gen (incomplete pedigree)` and `COI shows how
  closely related the parents are, and a low number such as 0.00% means no shared ancestor
  was found in the recorded pedigree.`
- Breeding Record ledger: `Inbreeding (COI) shows how closely related the parents are, and
  a low number such as 0.00% means no shared ancestor was found in the recorded pedigree.`
  The pairing form's `Projected Offspring Inbreeding Coefficient` panel is gated by the
  `genetics` module and is not shown in the keeper build; the same sentence was added there
  and covered by the focused test file below.
- Focused checks: `npx tsc --noEmit` PASS; `npx vitest run` on
  `herdScreenBulkAndFilters.render.test.tsx`, `GeneticsBreakdownSection.paths.test.tsx`,
  `animalEditorModal.render.test.tsx` and `homeSpeciesScreenFlows.render.test.tsx` 141/141
  pass (two existing Herd hint queries updated to the new words; no new test).

### Source anchors

- Getting Started and Home empty state: `src/components/GettingStartedScreen.tsx`,
  `src/components/HomeSpeciesScreen.tsx` (`Start your herd`, `Register your first animal`);
  banners `src/components/HomeSpeciesScreen.tsx` / `src/components/BackupStatusBanner.tsx`.
- Herd form, list and animal page: `src/components/HerdScreen.tsx`,
  `src/components/herd/HerdListCard.tsx`, `src/components/AnimalEditorModal.tsx`, and the
  animal profile panel that shows `Inbreeding: 0% only means...`.
- Breeding pairing logger and ledger: `src/components/BreedingScreen.tsx`,
  `src/components/breeding/` (Rest window control and ledger row copy).
- Backup status and local backup list: `src/components/ImportExportHubScreen.tsx`,
  `src/components/UnifiedBackupVaultPanel.tsx`, `src/components/importExport/`.
- Rule for the page's index row: `docs/README.md`; live-docs line: `docs/agent/LIVE_DOCS.txt`.

### Limits

- One viewport (390 × 844) and one workspace state were walked. Desktop width and other
  species were not walked in this job.
- The walk covered the core loop only; Pedigree, Dashboard, Tasks, Bench, Memo Pad,
  Settings, Developer and the exported `.ZIP` contents were not walked.
- No screenshots were taken, per the job.
