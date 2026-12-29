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
   cautious about — is my data at risk?" Answered: **no** (no sentence on this screen says
   what the caution is about).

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
   the label itself does not spell out `7#6`).

6. **[2f5465cc / index-CSmPYBH_.js] Herd — herd list, after saving `First Doe` and `First Buck`.**
   Exact words on each row: `3G: 0/14`, `Unweighed`, `COI 0.0% · 0/14`; and `Tap any animal
   row to open its full page`. Question: "What are 3G and COI, and are zeros good?"
   Answered: **no** (the Herd list does not explain them; opening an animal shows `0/14
   3-gen ancestors named (0%) · incomplete pedigree` and `Inbreeding: 0% only means no
   shared ancestor was found in the generations this herd records. Parents are missing, so
   this is not proof they are unrelated.` on the animal's own page, not here).

7. **[2f5465cc / index-CSmPYBH_.js] Herd — herd list, keyboard.**
   Exact words: `Tap any animal row to open its full page`. Question: "How do I open an
   animal with the keyboard?" Answered: **no** (the rows are buttons named `Open First
   Doe` / `Open First Buck`, and Tab then Enter opens the record; no words on this screen
   say so).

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
   Answered: **no** (the banner shows two timestamps and no sentence saying whether the
   latest records are in the backup).

10. **[2f5465cc / index-CSmPYBH_.js] Breeding Record — pairing logger, Rest window.**
    Exact words: `Rest window:` with buttons `14d`, `21d`, `30d` (`21d` selected), and
    `No prior recorded litter date.` Question: "What is the rest window, and which one
    should I pick?" Answered: **no** (the screen says earlier texts apply only with a
    prior litter date, but never says what the rest window is the wait for or how to
    choose 14, 21 or 30 days). **This is the one row that one sentence on screen can fix:
    add a sentence beside `Rest window:` that says it is the wait after a litter before
    the doe is bred again, and pick the days your breed needs.** I stopped there and did
    not change it.

11. **[2f5465cc / index-CSmPYBH_.js] Breeding Record — ledger row after logging.**
    Exact words: `Logged First Doe × First Buck and scheduled 6 tasks.`, ledger row
    `First Doe × First Buck · Bred · Inbreeding (COI) 0.00%`, `Bred Dec 29, 2026 · Due
    Jan 29, 2027`, `Record births / counts`, `Breeding Certificate`. Question: "What does
    Inbreeding (COI) 0.00% mean, and is that good?" Answered: **no** (the ledger shows the
    number with no explanation; the animal page explains COI, not this screen).

12. **[2f5465cc / index-CSmPYBH_.js] Import/Export — System Backup, local backup list.**
    Exact words: `All Records 2 animals · 1 breeding`, `Local Backups 5 Backup Copies`,
    `Manual Backup Copy · 12/29/2026, 5:46:21 AM`, `Local backup · v6 · 2 animals · 0
    photos · 2.6 KB · Banner 1-click save`, and `Backup Copy (Fallback) · IndexedDB
    Fallback · 2 animals · 0 photos · 1 species · 4.0 KB` with `Compare` and `Restore`.
    Question: "What is an IndexedDB Fallback Backup Copy, and is it a real backup I can
    restore?" Answered: **no** (the page never explains `Fallback` or `IndexedDB`; it does
    say `Backup Copies are real backups.` and `Backup files in .JSON, .ZIP, or raw .SQLITE
    can be restored.`).

13. **[2f5465cc / index-CSmPYBH_.js] Import/Export — Backup Status, after Complete Backup (.ZIP).**
    Exact words: `Backup Status`, `New changes since your last backup`, `just now`, and
    `Your latest workspace edits are covered by your backup from Dec 29, 2026, 5:46 AM.`
    Question: "Do I have changes that are not in the backup, or are my latest edits
    covered?" Answered: **no** (the heading says new changes since the backup while the
    sentence under it says the latest edits are covered; the screen does not resolve the
    two).

### Count

- Numbered rows: **13**.
- Rows the app does not answer: **8** (rows 2, 6, 7, 9, 10, 11, 12, 13).
- Rows the app answers on that screen: **5** (rows 1, 3, 4, 5, 8).
- Row named for a one-sentence fix, not changed here: **row 10** (Breeding Record, Rest
  window).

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
