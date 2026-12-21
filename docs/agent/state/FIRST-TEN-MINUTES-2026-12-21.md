SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — A new keeper's first ten minutes, core loop (idle shape 7), 2026-12-21

**Last-Edited Timestamp:** 2026-12-21
**Job:** idle work shape 7 from `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`: *A new keeper's first ten minutes: the core loop end to end. Done when the file lists every point where a keeper would stop and ask a question.*
**Loop walked:** bring your herd in, use the app for a day, then get your data out and back in whole.
**Base:** fresh `AskKim/A3-5` `origin/main` `dffa93d129a0b1fbf9fb26badadbfb6b075b8fab`.
**Build stamp:** dev preview base `/A3-5/`, entry `assets/index-Dmu4SGBA.js`; Chromium Playwright at 390 × 844; fresh browser context with empty storage.
**Chat / branch:** Freebuff chat `freebuff/e94068b7902311c0b27aa7cc`.
**Scope:** read-only walk. No app code, copy, test, gate, ceiling, prompt or release file changed.

## PART 1 — FOR HUMANS

I started with an empty app as a keeper named `Willow Creek Rabbitry` who keeps only rabbits and has their own spreadsheet. I went through the whole loop: I brought in four rabbits from a CSV I filled from the app's starter template, used the app for a day (logged a new weight and made a task), exported my data as a herd CSV and a complete ZIP backup, restored the ZIP into a fresh clean workspace, and imported the exported CSV back into another fresh workspace.

**How far I got:** the full loop ran end to end. The ZIP backup restored the four animals, the task, the weight log entry and the animal note whole (`Restored 4 animals (4 active, 0 archived) & 0 photos from ZIP backup.`). The CSV round-trip was not whole: the exported CSV brought back four animals, four parent links and four weights, but `0 tasks` and `0 care journal entries`.

What worked cleanly: the four-row CSV imported after I moved from 2A to 2B; all 15 columns mapped on the first pass; the four rabbits showed in Herd with their weights and links; editing by weight log updated `8 lb 4 oz` to `8 lb 6 oz`; the task showed on Home, Dashboard and Tasks; the complete ZIP backup downloaded; restore showed a plain check before replacing; the restored workspace showed the task, care log and note again.

I did not walk breeding pairing/kindling, photos, print or PDF, birth certificate, Bench saving, or deleting records. Those are not in this ten-minute pass.

### The three worst stops

1. **`Import Herd (.CSV)` rejects the starter CSV template downloaded on the same screen.** After I downloaded `Download Starter CSV Template`, filled its three example rows with my four rabbits, and pressed `Import Herd (.CSV)` in 2A, the screen said: `"keeper-herd.csv" is not the app's own Herd Records Spreadsheet; other programs' spreadsheets go in section 2B below. Nothing in your records were changed.` I did exactly what the page told me to do, and the button beside it refused the file.
2. **The backup status contradicts itself.** Home and Herd said `No backup file saved yet`; Import/Export said `Backup Status / Backup Recommended / Last: Never backed up`; at the same time Import/Export said `Local Backups 2 snapshots / 1 saved locally · 1 rolling`, and later `Local Backups (4)` with a `Monthly Auto` local backup and three `Rolling IndexedDB Snapshot (Fallback)` entries. A new keeper cannot tell whether their data is safe.
3. **The app's own CSV out and back in is not whole.** I exported `Herd (.CSV)` and imported it back into a fresh workspace. The review said `Animals & Ancestors 4 / 4 parent links` and `Weights and care 4 / 0 care logs · 0 scheduled tasks`; the receipt said `4 new animals (4 parent links), 4 weights saved on the animals, 0 breedings, 0 care journal entries.` The task and weight log I made during the day did not come back. The app calls the CSV the same records in a spreadsheet, so a new keeper asks where their day went.

### Every stop, in walk order

#### Bring your herd in

1. **Getting Started — Step 1 (Farm).** The screen shows `Desktop or laptop · plenty of room for large herds` with a `Details` button, `Been here before?`, `Keep My Workspace`, and `Name` with `Leave this blank to keep My Workspace.`  
   Question: *What is the device notice asking me to do? Is `Keep My Workspace` a button I must press, or does leaving the name blank do it?*
2. **Getting Started — Step 2 (Species).** The screen says `Pick every species you keep. Only the species you choose stay in this app, and each row shows the sample herd you can load next.` It shows `Keep Rabbit` as a button beside the species list, `Sample herd: 293 animals · 327 records`, and `1 of 11 selected. At least one species is required.`  
   Question: *Is `Keep Rabbit` the confirm button, or does it keep only Rabbit? Why do I see sample herd numbers before I choose how to start?*
3. **Getting Started — Step 3 (Start).** The default choice is `Explore with a sample herd`, marked `RECOMMENDED`, with the button `Finish with sample herd`. The option I wanted says `Import my records` / `Finish setup and open Import / Export to bring in a backup, a spreadsheet or another file.` After I chose it, the button became `Finish and open Import`.  
   Question: *If I want my own herd, why is the sample herd recommended? Which button is safe to press so I do not load 327 demo records?*
4. **Import/Export — top of the page.** The first line is `Offline-First Local Ownership · Engine: Local SQLite (WASM + IndexedDB)`, followed by `Collaborate across multiple devices with zero-cloud sync, safeguard your records with redundant system backups, restore or import pedigree files, and export open formats.`  
   Question: *What are SQLite, WASM, IndexedDB and zero-cloud sync? Where do I start if I just have a spreadsheet?*
5. **Import/Export — 2A and 2B.** The page says `2A · Native Restore, Merge & Herd CSV`, with `Import Herd (.CSV)` and `Download Starter CSV Template`, and says `Import Herd (.CSV) reads the Herd (.CSV) this app writes in 01 · System Backup. It opens in the review panel below before anything is written. Kintracs, ZooEasy, Hutch, Everbreed, CattleMax and other programs' spreadsheets stay in 2B below.` Below it is `2B · OTHER PLATFORM SPREADSHEETS & JSON`, `Import from a file`, `CSV, JSON or ZIP`, another `Download Starter CSV Template`, and `Choose files to import`.  
   Question: *Which one do I use for my own spreadsheet? Both sections take a CSV, and both have an identical `Download Starter CSV Template` button.*
6. **Import/Export — 2A after choosing my filled starter file (worst stop 1).** The red alert says `"keeper-herd.csv" is not the app's own Herd Records Spreadsheet; other programs' spreadsheets go in section 2B below. Nothing in your records were changed.`  
   Question: *I downloaded the starter template from this page. Why is it not the app's own Herd Records Spreadsheet? What is the difference between the starter template and `Herd (.CSV)`?*
7. **Import/Export — starter download notice.** The notice says `Downloaded free-pedigree-starter-template.csv with all 15 columns and 3 example animals. Your browser saved it in your Downloads folder. The example animals are real records; delete them before you import. Fill it out in Excel or Google Sheets, then upload it from this screen.`  
   Question: *How do I delete the example animals before import? Which upload button is "this screen" if the top one rejects the file?*
8. **Import/Export — 2B review panel.** It shows `File type / Spreadsheet or backup file`, `Default Species (Pick from list or type custom)`, `All 15 columns are mapped.`, `Add Another File (#2)`, and `Weights and care / 4 / 0 care logs · 0 scheduled tasks`.  
   Question: *Why does it say `Add Another File (#2)` when I have one file? Is `Default Species` required? Does `0 care logs` mean my imported weights are missing?*

#### Use the app for a day

9. **Import/Export — right after the import, and System Backup (worst stop 2).** The hub says `Local Backups 2 snapshots / 1 saved locally · 1 rolling` beside `Backup Status / Backup Recommended / Last: Never backed up`. In 01 · System Backup it says `No backup file saved yet` and `Last backup: Never backed up`, while `Local Backups (4)` lists a `Monthly Auto · 12/21/2026, 3:17:51 AM / Local backup · v6 · 4 animals · 0 photos · 2.2 KB · Scheduled 30-day automatic backup` and three `Rolling IndexedDB Snapshot (Fallback)` entries. After I downloaded `Complete Backup (.ZIP)`, `Backup Status` changed to `Protected & Current / Last: Dec 21, 2026, 3:20 AM (.ZIP)`.  
   Question: *Do I have backups or not? It says `Never backed up` and `No backup file saved yet` in one place and lists four snapshots in another.*
10. **Home.** The banner above the workspace says `No backup file saved yet` with buttons `Save a backup`, `Open Backups`, `Remind me in 24 hours`.  
    Question: *Did my import save a backup or not? Which button actually saves one, and where does `Open Backups` go?* The banner also repeats `Desktop or laptop · plenty of room for large herds` with `Details`.
11. **Herd.** The banner repeats `No backup file saved yet` and adds `Download a complete .ZIP backup (Import/Export → Complete Backup (.ZIP)) to safeguard your records, database, and images.` The four rabbit rows show `COI 0.0% · 2/14` and `COI 0.0% · 0/14`.  
    Question: *Where is Import/Export from here? What is COI, and what does `2/14` mean on a rabbit row?*
12. **Animal record — Maple Hill Juniper (MH-101).** It shows `Breeder: Not recorded · Owner: Not recorded`, `Wright COI`, `0.00% (Outcross)`, `0/14 3-gen ancestors named (0%) · incomplete pedigree`, `Show Legs / GC / 2 legs / 2 legs to GC`, and `Weights & Care Journal (0 entries) / No care or weight entries yet. Use Log weight or care above to add the first entry.` while the top of the page shows `Weight / 8 lb 4 oz`.  
    Question: *Why are Breeder and Owner blank on my own imported rabbits? What are Wright COI, Outcross and 2 legs to GC? I imported a weight, so why is the care journal empty?*
13. **Animal record — Log weight or care.** The form shows `Care or weight log entry type` (default `Weight Check`), `Weight` with placeholder `e.g. 10.5 or 10#5 (10 lb 5 oz)`, unit `lb + oz (10.5)`, and `Short note (optional)` with placeholder `Short note (e.g. 12-week weight check)`. When I typed `8.6` and saved, the weight became `8 lb 6 oz`.  
    Question: *Do I type `8.6`, `8 lb 6 oz`, or `8#6`? The placeholder mixes `10.5` and `10#5 (10 lb 5 oz)` in one example.*
14. **Tasks.** The empty state says `No tasks here — add one above and it joins the hub board.` The toolbar still shows `Breeding Tick Sheet`, `Print task list`, and `Clear outdated and overdue tasks`.  
    Question: *What is a `Breeding Tick Sheet`? Why can I clear outdated and overdue tasks when I have none?*
15. **Dashboard — Rabbit Hub.** The strip says `Rabbit Herd / 4 (4 active)`, while the settings block says `Delete All Rabbit Records (6)`, `Clear Non-Testing Data (4 rabbits, 1 task, 1 care log)`, `Backup Rabbit (.ZIP)`, and `Delete Sample Data (unavailable: no sample records) / Add sample data`. A note says `Only empty species can be fully removed. Delete or migrate all 6 Rabbit records first if you want to remove this species.`  
    Question: *Why does `Delete All Rabbit Records (6)` say six when I have four rabbits? What is `Non-Testing Data`? Is `Backup Rabbit (.ZIP)` different from `Complete Backup (.ZIP)`?*
16. **Breeding Record.** The intro says `Pick a Buck and a Doe, or type a new name, to log the pairing and schedule tasks.` Both Sire and Dam show a button named `Or type a new name` beside the select. The form also says `Schedule tasks` / `To preview the tasks, pick a Buck and a Doe.` and `Initial Status` lists `Bred today / mating confirmed`, `Planned pairing`, `Pregnancy check / confirmed pregnant`.  
    Question: *It says type a new name, but I only see a button named `Or type a new name`; where do I type? Do I need to log a breeding to record the parents I already imported?*
17. **Pedigree.** The page says `Inbreeding (COI): 0.00% (Outcross) · Known 3-Gen: 2/14 (14%)`, `Not eligible for ARBA show registration yet — 2/14 Gen 1–3 ancestors named`, `Type Sire (Buck), Dam (Doe) and their parents back 3 generations. It blocks nothing else: herd records, weights, breedings and backups still work.`, `13 things to fix in the 3-gen tree`, `Target 4-Gen (showing 3-Gen)`, and a long direction beginning `Set an animal's own parents in Herd → the animal → Edit → Parents → Sire (Buck) / Dam (Doe) → Save Rabbit (above "More details (optional) — genetics, registry numbers and notes")`. The toolbar also has `Edit Subject Fields`, `Dim Unique`, `Fit`, `100%`.  
    Question: *What is ARBA show registration, and why is my four-rabbit herd "not eligible" on my first day? What are `Target 4-Gen` and `Dim Unique`? Where is `Parents` in Edit?*
18. **Memo.** The page says `Permanent local scratch pad for rabbit notes, feed ratios, show reminders, and quick checklists. Saved automatically on this device.`, shows a `Saved` badge, `Formatted View`, and `0 / 50,000 chars · Plain text only (scripts disabled)`.  
    Question: *Does `Saved` mean it saved a file I can find, or only in this browser? Do I need to press a save button?*
19. **Bench.** The page says `QUICK UPDATES`, `Log weights, body condition scores, and nail trims for each animal with auto-advance.`, `Quick Add Animal`, `Task Date`, `Herd Group / All Active Stock (fed and cared for)`, `Quick Jump / Filter`, `Bench Queue: 4 animals`, `Same Wt`, `Save & Stay`, and `Save & Next Animal`. It shows `Working on Maple Hill Clover · #1 of 4` and `Current: 5 lb 0 oz`.  
    Question: *Do I type a new weight or press `Same Wt`? What is `Body Condition Score (BCS)`? What does `Herd Group` change?*

#### Get your data out and back in whole

20. **Import/Export — 03 · Exporters.** The intro says `A spreadsheet is not a backup: photos and archived records travel only in the ZIP or SQLite backup. For a full copy with photos, use Complete Archive (.ZIP) in Backup.` In 01 · System Backup, the button is named `Complete Backup (.ZIP)`; there is no `Complete Archive (.ZIP)` button.  
    Question: *Where is `Complete Archive (.ZIP)`? I only see `Complete Backup (.ZIP)`, `Timestamped Full Backup (.JSON)`, `Database Only (.JSON, Skip Photos)`, `Herd (.CSV)`, `Photos Folder Backup (0) (.ZIP)`, and `Download Raw .SQLITE DB`. Which one is the full copy with photos?*
21. **Import/Export — two different CSVs.** 01 · System Backup has a button `Herd (.CSV)`; 03 · Exporters has `Export Rabbit Herd (.CSV)` with `Excel / Google Sheets / LibreOffice`, `.CSV`, `RFC-4180 UTF-8 BOM herd roster with sire/dam names, weights, COI and carriers.`, `Schema: Species · ID`. The starter template I downloaded had 15 columns; the `Herd (.CSV)` export I downloaded (`willow-creek-rabbitry-export-2026-12-21.csv`) had 41 columns.  
    Question: *Which CSV is my herd export? Why does the input template have 15 columns and the output file have 41? What do `RFC-4180` and `Schema: Species · ID` mean?*
22. **Import/Export — 01 · System Backup, extra controls.** It shows `Offloaded animals (0)`, `Sync folder for extra backups`, and `Connect Backup Folder`.  
    Question: *What are offloaded animals? Do I need a sync folder or cloud folder to keep my data safe?*
23. **Import/Export — putting the backup back.** The page offers `Merge (.JSON / .ZIP)` and `Restore / Replace (.JSON / .ZIP)`. After choosing Restore with my ZIP, the check card says `Willow Creek Rabbitry · Replace all data in this app`, `What replacing will change / Current workspace (0 animals: 0 active, 0 archived) → Incoming (4 animals: 4 active, 0 archived, 4 more animals).`, with buttons `Confirm & Replace App Data` and `Cancel`.  
    Question: *Does `Confirm & Replace App Data` wipe this device? Which choice puts my backup back without duplicating my four rabbits?* The page explains Merge and Restore in plain sentences above the buttons; I still paused at the red replace wording.
24. **Import/Export — CSV out and back in (worst stop 3).** After exporting `Herd (.CSV)` and importing it back into a fresh workspace, the review showed `Herd Review`, `This app's own CSV`, `Animals & Ancestors / 4 / 4 parent links`, `Weights and care / 4 / 0 care logs · 0 scheduled tasks`, and `All 41 columns are accounted for: 38 mapped, 3 rebuilt by the app.` The Merge receipt said `Spreadsheet or backup file import complete: 4 new animals (4 parent links), 4 weights saved on the animals, 0 breedings, 0 care journal entries.` The hub then showed `1 species · 0 tasks`.  
    Question: *Where did my task and weight log go? I thought getting my data out and back in whole would include them. What do I need to open to get everything back?* The ZIP restore did bring the task, the weight log and the note back.

### What the loop produced

| Step | What I did | What the app showed |
| --- | --- | --- |
| Bring herd in | Filled the 15-column starter template with 4 rabbits and imported through 2B | `4 new animals (4 parent links), 4 weights saved on the animals, 0 breedings, 0 care journal entries.` Herd: `Active (4)`; all weights and 4 parent links present |
| Use for a day | Logged `8.6` as a Weight Check on Maple Hill Juniper with `Morning weight check`; added task `Weigh Juniper` due Dec 21, 2026 linked to Juniper | Record `8 lb 6 oz`, `Weights & Care Journal (1 entry)`; Tasks `1 open · 0 done`; Dashboard `Open Tasks / 1` |
| Get data out | Downloaded `Complete Backup (.ZIP)` and `Herd (.CSV)` | `pedigree-archive-2026-12-21-032008.zip` (4,452 B); `willow-creek-rabbitry-export-2026-12-21.csv` (1,316 B); status `Protected & Current` |
| Backup back in | Restored the ZIP into a fresh empty workspace | `Restored 4 animals (4 active, 0 archived) & 0 photos from ZIP backup.`; task, care log and `Memo Pad: Foundation doe` present |
| CSV back in | Imported the exported CSV into a second fresh workspace | `4 new animals (4 parent links), 4 weights saved on the animals`; `1 species · 0 tasks`; `0 care journal entries` |

## PART 2 — FOR AI / DEVELOPERS

- **Build and method:** fresh `origin/main` `dffa93d129a0b1fbf9fb26badadbfb6b075b8fab`, dev preview build with `GITHUB_REPOSITORY=AskKim/A3-5 DEV_PAGES_REPO=AskKim/A3-5 npx vite build --base /A3-5/` (entry `assets/index-Dmu4SGBA.js`), served on port 3000 from the chat preview host. Chromium Playwright at 390 × 844; empty storage in a fresh browser context with the preview auth cookie; no sample data loaded. No source or copy changed.
- **Temporary walk files (not committed):** `starter-template.csv` downloaded from 2A; `keeper-herd.csv` filled from the template (4 rows, 15 columns); `first-ten-backup.zip` from `Complete Backup (.ZIP)`; `first-ten-herd.csv` from `Herd (.CSV)`. All removed before the commit.
- **Exact loop identity:** workspace `Willow Creek Rabbitry`, species Rabbit only; CSV animals `Maple Hill Juniper` (`MH-101`, Doe), `Maple Hill Rowan` (`MH-102`, Buck), `Maple Hill Pip` (`MH-201`, Doe), `Maple Hill Clover` (`MH-202`, Buck); weight entry `8.6` on Juniper became `8 lb 6 oz`; task `Weigh Juniper`, due `2026-12-21`, category `Care`, linked `Maple Hill Juniper`.
- **ORIGIN of the import split:** 2A `Import Herd (.CSV)` rejected the filled starter template with `"keeper-herd.csv" is not the app's own Herd Records Spreadsheet; other programs' spreadsheets go in section 2B below. Nothing in your records were changed.` The same file imported cleanly through 2B `Choose files to import` (`All 15 columns are mapped.`). `Herd (.CSV)` exported 41 columns; re-importing it through 2A showed `This file is the app's own herd roster export.` with `38 mapped, 3 rebuilt by the app` (`Lineage_Potential_Carriers, Photo_Count, Primary_Photo_File`) and returned `0 tasks` / `0 care journal entries`.
- **Backup wording evidence:** before the explicit download, hub: `Local Backups 2 snapshots / 1 saved locally · 1 rolling`, `Backup Status / Backup Recommended / Last: Never backed up`; 01: `No backup file saved yet`, `Last backup: Never backed up`, `Local Backups (4)` with one `Monthly Auto` local backup and three `Rolling IndexedDB Snapshot (Fallback)` entries. After `Complete Backup (.ZIP)`: `Backup Status / Protected & Current / Last: Dec 21, 2026, 3:20 AM (.ZIP)`. After restore: `Backup Status / Protected & Current / Last: Restored from pedigree-archive-2026-12-21-032008.zip` and `Local Backups / 2 snapshots / 1 saved locally · 1 rolling`.
- **Dead name in Exporter copy:** 03 intro says `use Complete Archive (.ZIP) in Backup`; 01 buttons are `Complete Backup (.ZIP)`, `Timestamped Full Backup (.JSON)`, `Database Only (.JSON, Skip Photos)`, `Herd (.CSV)`, `Photos Folder Backup (0) (.ZIP)`, `Download Raw .SQLITE DB`.
- **Not walked:** breeding pairing/kindling, photos, print/PDF, birth certificate, Bench saving, delete/restore, real phone/Safari/Firefox. This was one Chromium 390 × 844 walk on the dev preview build.
- **Checks:** docs-only change; `npm run knowledge:write`, `npm run verify:gates`, `npm run verify:landing-tree`, `git diff --check`, `node prompts/preflight/uni/scripts/gen-preflight.mjs` and `npm run preflight:lint` — PASS. No coverage run, no bundle-budget rerun (no source or build change) and no live deploy.
- **Next job revealed:** fix the starter CSV template rejection in 2A/2B and the backup status contradiction before the V3 gate; after that, make the "full copy with photos" name in 03 match the actual `Complete Backup (.ZIP)` button and decide whether CSV export should carry the day's task and weight-log rows or say plainly that only a ZIP/JSON backup brings them back.
