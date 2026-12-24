SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Shape 43 — Offline mode on, a keeper's day walked (2026-12-23)

**Last-Edited Timestamp:** 2026-12-23

**Job:** idle shape 43 from `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`: *Offline mode on, a keeper's day walked. Done when every stall and every message is written.* Look job; no work order claimed; no plan file. No app code, copy, test, gate, cap, ceiling, sample data, boot lock, `AGENTS.md`, deploy file, `prompts/` or `AskKim/Pedigree` change.

**Build walked:** `AskKim/A3-5` `main` tip `a2a9a63d8` (fetched at walk start; the working branch was fast-forwarded to it). Keeper build from `npm run build` on that tree, base `/`. `dist/build.json`: entry **`assets/index-CdfSfZG4.js`, 378,687 B (369.81 KiB)**, sha256 `ad431c9de398eb33ab952b717192bf773d50efc9354140cf57b67bde30c1e9d9`, `appVersion` `0.1.0-alpha.4`, `builtAt` `2026-12-24T00:04:19.932Z`, `commit` `a2a9a63d`, `dev` false. `dist/sw.js` 39,838 B, sha256 `cd4dbc85…`; PWA precache 124 entries / 4,642.92 KiB. The walk ran on this build before the docs-only landing merge.

**Browser and server:** Playwright 1.65.2 headless Chrome for Testing 159.0.8154.6 (Chromium build 1255); Python `http.server` on `127.0.0.1:3011` serving `dist/`; fresh browser context per width; **390 × 844** DPR 2, mobile/touch, Android 14 Pixel 8 UA; **1280 × 900** DPR 1, desktop; service workers active; **0 console errors, 0 page errors, 0 failed requests at both widths**.

**Screenshots:** `docs/agent/state/shape-43-offline-day-2026-12-23/` — 75 PNG files (37 steps at each width, plus `390-01b-named.png`).

**Verdict: MET** — with Manual Offline Mode on, one full keeper day ran end to end at both widths: open the app, add an animal, edit it, log a care entry, add a breeding, add a task, take a Backup Copy, export JSON and CSV, open the Pedigree screen, and open, print and save a Breeding Certificate as PDF. **No stall over 3 seconds** was seen on any step. **One defect with two wrong-message cases** (`SHAPE43-OFFLINE-SUFFIX-1`) and **one wrong backup-status claim** (`SHAPE43-BACKUP-OFFDEVICE-CLAIM-1`) were recorded below; neither was fixed. Every message the keeper saw is listed in the message table.

## PART 1 — FOR HUMANS

### Short answer

I set the app's own offline switch on first, then walked one keeper day at phone width (390 × 844) and again at desktop width (1280 × 900). Both widths did and said the same things.

- **The switch:** Settings → Developer → Runtime & Sync → Connectivity Governor & Clock Causality → `Enable Manual Offline Mode`. After one tap: `Status: Manual App Offline Mode`, `Manual App Offline Mode active.`, button `Disable Manual Offline Mode`; `localStorage pedigree_manual_offline_v1 = "true"`, `navigator.onLine = true`. The app showed **`Manual Offline — network held, work saved here.`** as a banner with a `Try again` button at 390, and **`Manual Offline — work saved here`** as a header pill at 1280.
- **Every step finished:** no step stalled, no spinner stayed, no step needed a second press or a reload.
- **Nothing was lost and every file arrived:** the breeding toast is confusing (rank 1), the backup status said `Protected & Current` after only a local Backup Copy (rank 2), and the certificate filename puts sire before dam while its title puts dam before sire (rank 3).
- **Local-only saves said so:** add, edit and care-log toasts end `saved on this device only. Not sent.` The breeding and task toasts also carry that wording, in the wrong place (defect `SHAPE43-OFFLINE-SUFFIX-1`).

### What the day did

| Step | What I did | Time 390 / 1280 (ms) | What the app showed or produced | Worked? |
| --- | --- | --- | --- | --- |
| 1. Open the app | Loaded `/`, typed `Offline Day Farm`, kept Rabbit only, chose `Add your first animal`, pressed `Finish setup` | 1,215 / 938 (first load) | Getting Started `Step 1 of 3. 0 done.` → `Step 2 of 3. 1 done.` → `Step 3 of 3. 2 done.` → Home `Workspace ready. Register your first animal when you are.` | Yes |
| 2. Set offline on | Settings → Developer → Runtime & Sync → Connectivity Governor & Clock Causality → `Enable Manual Offline Mode` | 1,043 / 1,041 | `Status: Manual App Offline Mode`; `Manual App Offline Mode active.`; banner at 390, pill at 1280; offline note shown | Yes |
| 3. Open the app (Home) | Pressed `All Species` | 856 / 861 | `Offline Day Farm — All Species`; banner/pill on; `Register your first animal` ready | Yes |
| 4. Add an animal | `Register your first animal` → Add Rabbit; Animal Name `Day Doe`, Ear Number `OD-101`, `Save Rabbit` | 865 / 865 open; 170 / 234 save | Toast `Day Doe (OD-101) saved on this device only. Not sent.`; Herd `Active (1)`, row `Day Doe` / `OD-101` / `Doe · Active` / `Unweighed` / `COI 0.0% · 0/14`, `1 animal` | Yes |
| 5. Edit the animal | Opened `Day Doe`; `Edit`; changed name to `Day Doe Edited`; `Save Rabbit` | 748 / 764 open; 696 / 660 edit; 522 / 659 save | Toast `Day Doe Edited (OD-101) saved on this device only. Not sent.`; her record heading `OD-101 · Rabbit · Active` / `Day Doe Edited` | Yes |
| 6. Add a care log entry | Animal record → `Log weight or care`; Weight `4#8`, Short note `Morning check`; `Save Entry` | 557 / 564 open; 1,247 / 1,251 save | Toast `Weight Check saved on this device only. Not sent.`; Weight `4 lb 8 oz`; `Weights & Care Journal (1 entry)`, entry `Morning check`, `4 lb 8 oz`, `Dec 24, 2026 · Weight Check` | Yes |
| 7. Add a breeding | `Breeding Record` from the bottom bar; typed Sire `Day Buck`; chose Dam `Day Doe Edited (OD-101)`; left `Bred` and `Schedule tasks` on; `Log Rabbit Breeding` | 849 / 828 open; 1,841 / 1,837 log | Toast (wrong wording, rank 1) `Saved Day Doe Edited × Day Buck and scheduled 6 tasks. Added Day Buck to the Herd. Check its details on this device only. Not sent.`; ledger `Day Doe Edited × Day Buck · Bred · Inbreeding (COI) 0.00%`, `Bred Dec 24, 2026 · Due Jan 24, 2027`, `Showing 1–1 of 1 breeding records`; Herd `Active (2)`, `Needs Attention (1)`, `Day Buck · Needs Attention · Buck · Active` | Yes |
| 8. Add a task | Opened `/tasks/` directly (the phone bottom bar has no Tasks button); 6 tasks were already there from the breeding; `Add Task`, title `Offline grain run`, `Save Task` | 1,438 / 1,358 open; 454 / 435 form; 1,264 / 1,239 save | Heading `Tasks — Rabbit`; `6 open · 0 done. Overdue tasks first; tick one off or link it to an animal.` → `7 open · 0 done. …`; toast `Task Offline grain run saved. Next due 2026-12-24 on this device only. Not sent.`; row `Offline grain run` / `Today: Dec 24, 2026` / `Care` | Yes |
| 9. Take a Backup Copy | `Herd` → `Save a backup` in the top banner | 836 / 898 open; 681 / 642 save | Toast `Saved Backup Copy (2 animals, 0 photos · 2.9 KB).`; the `No copy saved off this device yet` banner disappeared; Herd `Active (2)` | Yes (status claim wrong, rank 2) |
| 10. Export | Opened Import/Export hub (`/import-export/`); pressed `Timestamped Full Backup (.JSON)`; then `Export Rabbit Herd (.CSV)` | 1,310 / 1,314 open; 1,311 / 1,283 JSON; 1,254 / 1,267 CSV | JSON download `pedigree-full-backup-2026-12-24-000950.json` **13,309 B**; message `Saved pedigree-full-backup-2026-12-24-000950.json to your browser's Downloads folder (2 animals, 0 embedded photos).` CSV download `offline-day-farm-rabbit-export-2026-12-24.csv` **803 B**; message `Exported 2 Rabbit animal record(s) to offline-day-farm-rabbit-export-2026-12-24.csv with resolved parent names & tattoos.` (1280 JSON name `…001240.json`, same sizes) | Yes |
| 11. Open a Pedigree | Pressed `Pedigree` in the bottom bar (top nav at 1280) | 985 / 974 | `Pedigree` screen; subject `Day Buck` (the first herd animal, not `Day Doe Edited`); `Not eligible for ARBA show registration yet — 0/14 Gen 1–3 ancestors named`; `15 things to fix in the 3-gen tree`; `(15/31 cards rendered)` | Yes |
| 12. Print a Breeding Certificate | `Breeding Record` → `Breeding Certificate`; pressed `Print`; then `Save PDF` | 971 / 970 open; 1,075 / 1,121 certificate; 1,067 / 1,045 print; 1,296 / 1,282 PDF | Dialog `Breeding Certificate — Day Doe Edited × Day Buck` (zoom `36%` at 390, `100%` at 1280); preview document `Breeding Certificate` / `Offline Day Farm · Rabbit Service Record`; `Print` called `window.print()` once, no message; `Save PDF` downloaded `breeding-certificate-day-buck-x-day-doe-edited-2026-12-24.pdf` **6,284 B**; no message after the download | Yes |

Timing note: the milliseconds are the script's measured wall time from action to the next stable screen, and each includes the script's own fixed pause before the snapshot (for example 1,800 ms after `Log Rabbit Breeding`), so each is an upper bound, not a pure response time. **No value reached 3,000 ms; the largest is 1,841 ms.**

### Every message the keeper saw (exact words)

| Screen / trigger | Exact words seen | Widths |
| --- | --- | --- |
| Getting Started steps 1, 2, 3 | `Step 1 of 3. 0 done.` / `Step 2 of 3. 1 done.` / `Step 3 of 3. 2 done.` | both |
| Home after `Finish setup` | `Workspace ready. Register your first animal when you are.` + `Dismiss` | both |
| Settings → Developer → Runtime & Sync → Connectivity Governor (switch on) | `Host Telemetry Summary` `Tier 4 · 0.1% quota · 1 records · Manual Offline`; `Connectivity Governor & Clock Causality`; `Manual Offline · 1 minute ahead`; `Status: Manual App Offline Mode`; `Idle`; `Manual App Offline Mode active.`; button `Disable Manual Offline Mode`; `Manual Offline Mode holds the app's own checks. These can still use the network while it is on:`; `With a newer build, the browser still downloads the new offline helper.`; `The app shows a notice after that download.`; `Use airplane mode when nothing may leave the phone.`; `Detected Skew vs Server` `1 minute ahead`; `Test Live Reachability & Time` | both |
| Every screen while offline (top of page) | 390 banner `Manual Offline — network held, work saved here.` + button `Try again`; 1280 header pill `Manual Offline — work saved here` | 390 / 1280 |
| Install strip (still shown while offline) | 390 `Menu → Install app`; 1280 `Open the browser menu and choose Install app (or Add to Home screen → Install). Installing helps Chrome keep your herd and works offline. The browser can still clear its storage, so keep an exported backup.` + `Dismiss` | 390 / 1280 |
| Home before any backup | `Pre-alpha: Use at your own risk — always back up your data before upgrading or deleting records.` | both |
| Settings / Herd / Breeding / Tasks / Pedigree before any backup | `No copy saved off this device yet` / `Local Backup Copies stay in this browser. Download a complete .ZIP backup (Import/Export → Complete Backup (.ZIP)) to keep a copy off this device.` / buttons `Save a backup`, `Open Backups`, `Remind me in 24 hours`; on Import/Export also `Backup Status` / `Off-device backup recommended` / `No copy saved off this device yet` / `Local Backups 0 Backup Copies` / `0 saved locally · 0 rolling` | both |
| Herd after `Save Rabbit` | `Day Doe (OD-101) saved on this device only. Not sent.` + `Dismiss`; filters `Active (1)`, `Archived (0)`, `Bucks (0)`, `Does (1)`, `Adults (1)`, `Juniors (0)`, `Kits (0)`; `Tap a row to open`; `1 animal` | both |
| Animal record after `Edit` → `Save Rabbit` | `Day Doe Edited (OD-101) saved on this device only. Not sent.` + `Dismiss`; `Weight` / `Unweighed`; `Wright COI` / `0.00% (Outcross)` / `0/14 3-gen ancestors named (0%) · incomplete pedigree`; `Registration / GC` / `Unregistered`; `Show Legs / GC` / `0 legs` | both |
| Animal record after `Save Entry` | `Weight Check saved on this device only. Not sent.` + `Dismiss`; `Weight` / `4 lb 8 oz`; `Weights & Care Journal (1 entry)`; `Morning check`, `4 lb 8 oz`, `Dec 24, 2026 · Weight Check` | both |
| Breeding Record, empty form | `Pick a Buck and a Doe, or type a new name, to log the pairing and schedule tasks.`; `Sire (Buck)` / `Auto-adds to Rabbit Herd as Buck (Needs Attention)`; `Dam (Doe)`; `Initial Status` `Bred` / `Planned pairing` / `Pregnancy check / confirmed pregnant`; `Schedule tasks` / `To preview the tasks, pick a Buck and a Doe.`; button `Log Rabbit Breeding` | both |
| Breeding Record after `Log Rabbit Breeding` | **`Saved Day Doe Edited × Day Buck and scheduled 6 tasks. Added Day Buck to the Herd. Check its details on this device only. Not sent.`** + `Dismiss` (the earlier `Weight Check saved on this device only. Not sent.` toast was still on screen above it); ledger `Day Doe Edited × Day Buck · Bred · Inbreeding (COI) 0.00%`, `Bred Dec 24, 2026 · Due Jan 24, 2027`, buttons `Record births / counts`, `Breeding Certificate`; `Showing 1–1 of 1 breeding records` | both |
| Tasks — Rabbit before `Add Task` | `Tasks — Rabbit`; `6 open · 0 done. Overdue tasks first; tick one off or link it to an animal.`; `Palpation Check: Day Doe Edited (× Day Buck)` / `Due Jan 7, 2027` / `Palpation` / `High` / `Day Doe Edited`; `Place Nestbox: Day Doe Edited (× Day Buck)` / `Due Jan 21, 2027`; `Expected Kindling Check & Kit Count: Day Doe Edited (× Day Buck)` / `Due Jan 24, 2027` | both |
| Tasks — Rabbit after `Save Task` | `Task Offline grain run saved. Next due 2026-12-24 on this device only. Not sent.` + `Dismiss`; `7 open · 0 done. Overdue tasks first; tick one off or link it to an animal.`; row `Offline grain run`, `Today: Dec 24, 2026`, `Care`; `Remove & Clean Nestbox: Day Doe Edited (× Day Buck)` / `Due Feb 14, 2027`; `Rebreed Readiness Check: Day Doe Edited` / `Due Feb 21, 2027`; `Wean Kits: Day Doe Edited (× Day Buck)` / `Due Mar 7, 2027` | both |
| Herd after `Save a backup` | `Saved Backup Copy (2 animals, 0 photos · 2.9 KB).` + `Dismiss`; banner gone; `Needs Attention (1)`; `Day Buck` / `· Needs Attention` / `Buck · Active` / `Unweighed` / `COI 0.0% · 0/14`; `Day Doe Edited` / `OD-101` / `Doe · Active` / `4 lb 8 oz`; `2 animals` | both |
| Import/Export hub after the Backup Copy and before any export | `Local Backups` `5 Backup Copies` / `2 saved locally · 3 rolling`; **`Backup Status` / `Protected & Current` / `Last: Dec 24, 2026, 12:09 AM (.JSON)`** (1280: `12:12 AM`); `All Records` `2 animals · 1 breeding` / `1 species · 7 tasks` | both |
| Import/Export after JSON export | `Saved pedigree-full-backup-2026-12-24-000950.json to your browser's Downloads folder (2 animals, 0 embedded photos).` | both |
| Import/Export after CSV export | `Exported 2 Rabbit animal record(s) to offline-day-farm-rabbit-export-2026-12-24.csv with resolved parent names & tattoos.` | both |
| Pedigree screen | `Choose a rabbit`; `Day Buck` / `Needs Attention`; `Inbreeding (COI): 0.00% (Outcross) · Known 3-Gen: 0/14 (0%)`; `Incomplete pedigree (0/14 3-gen ancestors recorded) — 0.00% reflects missing ancestry.`; `Not eligible for ARBA show registration yet — 0/14 Gen 1–3 ancestors named`; `Type Sire (Buck), Dam (Doe) and their parents back 3 generations. It blocks nothing else: herd records, weights, breedings and backups still work.`; `Subject (Day Buck): Missing ear tattoo · Missing breed · Missing variety / color · Missing weight · Missing date of birth · Incomplete 3-gen lineage (0/14 ancestors)`; `15 still needed: 1 recorded animal missing ARBA fields · 14 empty Gen 1–3 ancestor slots in the tree`; `Edit Subject Fields`; `Day Buck · Target 4-Gen (showing 3-Gen)`; `(15/31 cards rendered)`; `Expand All Gen 4+`; `Dim Unique`; `15 things to fix in the 3-gen tree`; `More generations load on demand — 16 cards are folded away in 8 branches. Tap a + button to load them.`; `One generation per row, top to bottom. Each ancestor card is marked Sire or Dam. Tap a + button to load more generations.` | both |
| Breeding Certificate dialog | `Breeding Certificate — Day Doe Edited × Day Buck`; zoom `36%` (390) / `100%` (1280); `Share HTML File`; `Native file sharing is unavailable in this browser — Share HTML File saves the file instead.`; `Save HTML File`; `Save PDF`; `Print`; `Certificate Note:`; placeholder `Optional stud service / pedigree note for recipient...` | 390 / 1280 |
| Breeding Certificate preview document | `Breeding Certificate`; `Offline Day Farm · Rabbit Service Record`; `Record ID: 611f4121f-8fbd-4f40-bea3-240da6202e8e` (390 run; a different id at 1280); `SIRE (BUCK)` / `Day Buck` / `ID: Unmarked` / `Breed & Variety: —` / `Reg # / GC #: Unregistered` / `Breeder: not set` / `Owner: Offline Day Farm`; `DAM (DOE)` / `Day Doe Edited` / `ID: OD-101` / `Breed & Variety: —` / `Reg # / GC #: Unregistered` / `Breeder: not set` / `Owner: Offline Day Farm`; `SERVICE / BRED DATE` / `Dec 24, 2026`; `EXPECTED KINDLING` / `Jan 24, 2027`; `ACTUAL KINDLING DATE` / `Pending / Not Recorded`; `BREEDING STATUS` / `Bred`; `PROJECTED INBREEDING (COI)` / `0.00%`; `STUD / SERVICE FEE` / `None / On-Site Pairing`; `KINDLING OUTCOME` / `Awaiting Kindling`; `GESTATION WINDOW` / `31 days`; `WEAN TARGET` / `42 days post-kindling`; note `Breeder name is not set. Add it in Settings → Farm & Breeder Identity → Breeder Name so it prints on this certificate.`; `I hereby certify that the doe identified above was bred to the buck listed above on Dec 24, 2026, and that the registration, tattoo, and parentage details recorded on this certificate are accurate to the best of my knowledge.`; `Issued Dec 24, 2026` | both |
| After `Print` / `Save PDF` | No message appeared; `window.print()` ran once per press; `Save PDF` downloaded `breeding-certificate-day-buck-x-day-doe-edited-2026-12-24.pdf` 6,284 B with no on-screen confirmation | both |

### Ranked list — stalls and wrong messages

| # | Kind | Screen | Exact words / result | Why it is wrong | Defect id / screenshot |
| --- | --- | --- | --- | --- | --- |
| 1 | **Wrong message** | Breeding Record, save toast | `Saved Day Doe Edited × Day Buck and scheduled 6 tasks. Added Day Buck to the Herd. Check its details on this device only. Not sent.` | The device-only sentence attaches to `Check its details`, not to the save. A keeper reads "Check its details on this device only. Not sent." The same pattern makes the task toast read `Task Offline grain run saved. Next due 2026-12-24 on this device only. Not sent.` — as if the due date were device-only. Expected: the local-only sentence sits after the whole notice, for example `…Check its details. Saved on this device only. Not sent.` | **`SHAPE43-OFFLINE-SUFFIX-1`** (both widths); `390-22-breeding-logged.png`, `1280-22-breeding-logged.png`, `390-25-task-saved.png`, `1280-25-task-saved.png` |
| 2 | **Wrong message** | Herd banner + Import/Export hub after `Save a backup` | Before: `No copy saved off this device yet` / `Local Backup Copies stay in this browser. Download a complete .ZIP backup (Import/Export → Complete Backup (.ZIP)) to keep a copy off this device.` and hub `Backup Status` / `Off-device backup recommended` / `No copy saved off this device yet`. After: toast `Saved Backup Copy (2 animals, 0 photos · 2.9 KB).`, banner gone, hub `Backup Status` / `Protected & Current` / `Last: Dec 24, 2026, 12:09 AM (.JSON)`, `Local Backups 5 Backup Copies / 2 saved locally · 3 rolling`. | No copy left the browser or the phone. The Backup Copy is stored in this browser's own storage on the same device; the hub calls it a `.JSON` export and says `Protected & Current`, and the off-device warning is cleared. A keeper may believe the herd is safe off this phone when it is not. This was seen before any `.JSON` export was made. | **`SHAPE43-BACKUP-OFFDEVICE-CLAIM-1`** (both widths); `390-27-backup-saved.png`, `1280-27-backup-saved.png`, `390-28-import-export.png`, `1280-28-import-export.png` |
| 3 | Wrong name order | Breeding Certificate title vs downloaded file | Title and ledger: `Breeding Certificate — Day Doe Edited × Day Buck` (dam × sire). Downloaded file: `breeding-certificate-day-buck-x-day-doe-edited-2026-12-24.pdf` (sire × dam). | The keeper who just printed `Day Doe Edited × Day Buck` finds the file under `day-buck-x-day-doe-edited`. Same pair, opposite order. | Naming observation, not filed as a defect; `390-33-certificate-preview.png`, `390-35-certificate-after-pdf.png` |
| 4 | Observation | Pedigree screen default subject | Opened `Pedigree` from the bottom bar; screen showed `Subject (Day Buck)` and `Missing ear tattoo · Missing breed …`, not `Day Doe Edited` (the animal that was just edited). | Nothing is wrong in a word, but the keeper has to pick `Day Doe Edited` from `Choose a rabbit` each time; the default is the first herd animal, here the quick-added buck. | Observation; `390-31-pedigree.png`, `1280-31-pedigree.png` |
| 5 | Observation | Connectivity Governor offline note | `Manual Offline Mode holds the app's own checks. These can still use the network while it is on:` then two bullets `With a newer build, the browser still downloads the new offline helper.` and `The app shows a notice after that download.` then `Use airplane mode when nothing may leave the phone.` | Not wrong in this walk: no newer build was fetched, so neither the helper download nor the notice was tested here. Recorded because it is a message every keeper sees when turning the switch on. | Observation; `390-08-offline-on.png`, `1280-08-offline-on.png` |
| — | **Stalls** | All 12 steps | None. The largest measured step was `Log Rabbit Breeding` at 1,841 ms (390) / 1,837 ms (1280), and that includes the script's own fixed 1,800 ms pause. No step reached 3,000 ms; no spinner stayed; no reload was needed. | — | — |

### Defect rows (recorded, not fixed)

| ID | Defect | Exact words seen | Source and proof | Status |
| --- | --- | --- | --- | --- |
| `SHAPE43-OFFLINE-SUFFIX-1` | In Manual Offline Mode, the device-only save sentence is appended after the last sentence of the whole notice, so it lands inside the new quick-parent sentence (breeding) and after the due date (task). | `Saved Day Doe Edited × Day Buck and scheduled 6 tasks. Added Day Buck to the Herd. Check its details on this device only. Not sent.` and `Task Offline grain run saved. Next due 2026-12-24 on this device only. Not sent.` | `src/components/breeding/PairingLoggerSection.tsx:178-185` builds `Logged … Added … Check its details.` and passes the whole string to `localSaveNotice`; `src/app/localSaveNotice.ts:33-36` strips the trailing period and appends ` on this device only. Not sent.`; `src/hooks/workspaceStore/useBreedingAndTasks.ts:96-99` builds `Task … saved. Next due …` and passes it through the same helper. Walked at 390 and 1280, same words. | Fixed in commit `aca7105cd` (row R1 of `SHAPE43-OFFLINE-FIXES-1`) |
| `SHAPE43-BACKUP-OFFDEVICE-CLAIM-1` | Pressing `Save a backup` (a local Backup Copy in this browser) records a `.JSON` export: it clears the `No copy saved off this device yet` banner and turns the Import/Export hub to `Protected & Current`, `Last: … (.JSON)`, though no file left the browser or device. | `Saved Backup Copy (2 animals, 0 photos · 2.9 KB).` → hub `Backup Status` / `Protected & Current` / `Last: Dec 24, 2026, 12:09 AM (.JSON)` | `src/hooks/workspaceStore/useOpfsVaultActions.ts:147` calls `recordBackupExport('json', meta ? meta.fileName : 'rolling-local-snapshot')` inside `saveManualOpfsVaultBackupAction`; `src/domain/backupStatus.ts:459-460` makes `lastExportLabel` end `(.JSON)` from that format; `src/domain/backupStatus.ts:504,481-482` gives the off-device headline and detail; `src/components/hub/HubHeader.tsx:196-209` maps `up_to_date` to `Protected & Current` and prints `Last: …`. Walked at 390 and 1280, same words. | Fixed in commit `048218f6d` (row R2 of `SHAPE43-OFFLINE-FIXES-1`) |

### Fixes landed (`SHAPE43-OFFLINE-FIXES-1`)

| Defect | Row | Fix commit | Fix | Proof after the fix |
| --- | --- | --- | --- | --- |
| `SHAPE43-OFFLINE-SUFFIX-1` | R1 | `aca7105cd` | `localSaveNotice` keeps the inline `… saved on this device only. Not sent.` for a one-sentence notice and adds ` Saved on this device only. Not sent.` as its own sentence when the notice has more than one sentence. | Keeper build `assets/index-CXUrnmPK.js` (378,690 B) walked with Manual Offline Mode on at 390 × 844 and 1280 × 900, 0 console errors. Breeding toast exact words: `Saved Day Doe × Day Buck and scheduled 6 tasks. Added Day Buck to the Herd. Check its details. Saved on this device only. Not sent.` Task toast exact words: `Task Offline grain run saved. Next due 2026-12-24. Saved on this device only. Not sent.` Animal save exact words: `Day Doe (OD-101) saved on this device only. Not sent.` Screenshots: `r1-390-breeding-toast.png`, `r1-1280-breeding-toast.png`, `r1-390-task-toast.png`, `r1-1280-task-toast.png`, `r1-390-animal-save.png`, `r1-1280-animal-save.png`. |
| `SHAPE43-BACKUP-OFFDEVICE-CLAIM-1` | R2 | `048218f6d` | `saveManualOpfsVaultBackupAction` no longer calls `recordBackupExport`, so a local Backup Copy is not recorded as a JSON export; no new keeper-facing sentence was written. | Keeper build `assets/index-DVCxVlgl.js` (378,617 B) walked with Manual Offline Mode on at 390 × 844 and 1280 × 900, 0 console errors. After the banner `Save a backup`: toast `Saved Backup Copy (1 animal, 0 photos · 2.0 KB).`; banner keeps `No copy saved off this device yet` (with `Save a backup`, `Open Backups`, `Remind me in 24 hours`); hub `Backup Status` / `Off-device backup recommended` / `No copy saved off this device yet`; `Local Backups` `4 Backup Copies` `2 saved locally · 2 rolling` (was `2 Backup Copies` `1 saved locally · 1 rolling`). After hub `Save Local Backup Now`: count `6 Backup Copies` `3 saved locally · 3 rolling`, status still `Off-device backup recommended`. After the real `Timestamped Full Backup (.JSON)` export (`pedigree-full-backup-2026-12-24-010122.json`, 6,423 B): hub `Backup Status` / `Protected & Current` / `Last: Dec 24, 2026, 1:01 AM (.JSON)`. Screenshots: `r2-390-banner-before-save.png`, `r2-390-banner-after-save.png`, `r2-390-hub-before-save.png`, `r2-390-hub-after-save.png`, `r2-390-hub-after-local-save.png`, `r2-390-hub-after-json.png`, and the six `r2-1280-*.png` matches. |

### What worked cleanly

- The offline switch held for the whole day. The banner (390) / pill (1280) stayed on every screen, `pedigree_manual_offline_v1` stayed `"true"`, and no screen offered an online-only action that failed.
- Every save showed a local-only sentence: `Day Doe (OD-101) saved on this device only. Not sent.`, `Day Doe Edited (OD-101) saved on this device only. Not sent.`, `Weight Check saved on this device only. Not sent.`
- The breeding form accepted a typed new sire (`Day Buck`) next to a picked dam (`Day Doe Edited (OD-101)`), scheduled 6 tasks, and showed the new buck in Herd as `Needs Attention`; the Herd row's weight updated to `4 lb 8 oz` from the care entry.
- The task screen already held the 6 breeding tasks; adding `Offline grain run` made `7 open · 0 done`.
- Both exports downloaded real files in offline mode with clear receipt sentences: JSON 13,309 B, CSV 803 B.
- The Breeding Certificate opened, printed (`window.print()` once) and saved a 6,284 B PDF in offline mode with no error message.
- Zero console errors, zero page errors and zero failed requests at both widths.

### Limits

- One headless browser (Chromium 1255) at two widths; no real phone, installed PWA, Firefox, Safari or Android WebView.
- Offline was the app's own **Manual Offline Mode** switch, not airplane mode: the test server was reachable the whole time. No request log was kept, so this page does not claim zero network requests; it walks the keeper day with the switch on.
- The system print dialog is not visible in headless Chromium. `Print` was checked by counting `window.print()` calls (1 per press); `Save PDF` downloaded the PDF file.
- `Tasks` was opened at `/tasks/` because the phone bottom bar has no Tasks button; no other route to Tasks was tried.
- No newer build was published during the walk, so the offline helper download and its notice were not exercised.
- One species (Rabbit), two animals, one breeding, one care entry, one manual task, no photos.
- PNG screenshots are viewport shots; the 390 shots are DPR 2 (780 × 1688 px), the 1280 shots 1280 × 900 px.

## PART 2 — FOR AI / DEVELOPERS

### Method

1. `git fetch origin main`; branch fast-forwarded to `a2a9a63d8`; `npm run build` (base `/`); `stat` and `sha256sum` of `dist/assets/index-CdfSfZG4.js`; `dist/build.json` copied as shown in the build line. Engine submodule `d2117287456cad7a8ace2ee4f03f9729ed36d325`.
2. Served `dist/` with `python3 -m http.server 3011 --bind 127.0.0.1 --directory dist`.
3. Playwright script with a fresh context per width: 390 × 844 (DPR 2, `isMobile`, `hasTouch`, Pixel 8 UA) and 1280 × 900 (DPR 1). Service workers were left on. `window.print` was wrapped to count calls; `acceptDownloads: true`; every download saved and measured.
4. Walk order: Getting Started → Home → Settings → Developer → Runtime & Sync → Connectivity Governor & Clock Causality → `Enable Manual Offline Mode` → Home → add animal → open animal → Edit → care log → Breeding → `/tasks/` → Herd `Save a backup` → `/import-export/` JSON + CSV → `Pedigree` → `Breeding Record` → `Breeding Certificate` → `Print` → `Save PDF`.
5. Logs (scratch, not committed): `/tmp/s43/walk390.json`, `/tmp/s43/walk1280.json`; downloads in `/tmp/s43/dl/`.

### Switch state evidence

- Before the switch, the Connectivity Governor showed the `Enable Manual Offline Mode` button. After the tap: `Status: Manual App Offline Mode`, detail `Manual App Offline Mode active.`, button changed to `Disable Manual Offline Mode`; `localStorage.getItem('pedigree_manual_offline_v1') === 'true'`; `navigator.onLine === true`; `Host Telemetry Summary` line `Tier 4 · 0.1% quota · 1 records · Manual Offline`.
- Indicator after the switch, on every screen: 390 banner `Manual Offline — network held, work saved here.` with `Try again` (accessible name `Check the connection again`); 1280 header pill `Manual Offline — work saved here`.
- `localSaveNotice` ran on every store save notice, which is why the words are `Saved … on this device only. Not sent.` while the switch is on.

### Timing table (script wall time, ms; each includes the script's fixed pause)

| Event | 390 | 1280 |
| --- | --- | --- |
| first load (`goto` networkidle) | 1,215 | 938 |
| finish setup | 846 | 840 |
| open Settings | 554 | 553 |
| open Developer | 589 | 541 |
| open Runtime & Sync | 533 | 540 |
| open Connectivity Governor | 553 | 550 |
| enable offline | 1,043 | 1,041 |
| go Home | 856 | 861 |
| open Add Rabbit | 865 | 865 |
| save rabbit (toast wait) | 170 | 234 |
| open animal | 748 | 764 |
| open Edit | 696 | 660 |
| save edit (toast wait) | 522 | 659 |
| open care form | 557 | 564 |
| save care (with 1,200 ms pause) | 1,247 | 1,251 |
| open Breeding | 849 | 828 |
| log breeding (with 1,800 ms pause) | 1,841 | 1,837 |
| open `/tasks/` | 1,438 | 1,358 |
| open Add Task form | 454 | 435 |
| save task (with 1,200 ms pause) | 1,264 | 1,239 |
| open Herd | 836 | 898 |
| save backup | 681 | 642 |
| open `/import-export/` | 1,310 | 1,314 |
| export JSON (with 1,200 ms pause) | 1,311 | 1,283 |
| export CSV (with 1,200 ms pause) | 1,254 | 1,267 |
| open Pedigree | 985 | 974 |
| return to Breeding | 971 | 970 |
| open Breeding Certificate | 1,075 | 1,121 |
| press Print (with 1,000 ms pause) | 1,067 | 1,045 |
| Save PDF (with 1,200 ms pause) | 1,296 | 1,282 |

### Downloads

| File | Bytes | Widths |
| --- | --- | --- |
| `pedigree-full-backup-2026-12-24-000950.json` (390) / `…-001240.json` (1280) | 13,309 | both |
| `offline-day-farm-rabbit-export-2026-12-24.csv` | 803 | both |
| `breeding-certificate-day-buck-x-day-doe-edited-2026-12-24.pdf` | 6,284 | both |

### Source anchors (main `a2a9a63d8`)

- Offline switch and note: `src/components/development/RuntimeSyncWorkspace.tsx:91-189` (`Enable Manual Offline Mode` / `Disable Manual Offline Mode`, status, note).
- Offline flag and effective status: `src/storage/storageProtection.ts` (`pedigree_manual_offline_v1`), `src/app/localSaveNotice.ts:33-36,44-47`.
- Breeding toast: `src/components/breeding/PairingLoggerSection.tsx:164-185`.
- Task toast: `src/hooks/workspaceStore/useBreedingAndTasks.ts:96-99`.
- Backup Copy records a `json` export: `src/hooks/workspaceStore/useOpfsVaultActions.ts:147,150-152`.
- Backup status words: `src/domain/backupStatus.ts:459-460,481-482,504`; `src/components/hub/HubHeader.tsx:196-209`.
- Certificate filename: `src/domain/alternativeCertificates.ts:259-267` (`${sireName}-x-${damName}-${bredDateIso}`); dialog title `src/components/BreedingScreen.tsx:416-419`.
- Offline banner/pill: `src/App.tsx` offline notice (banner at 390, pill at 1280); the exact words are in the message table above.

### Checks

All run on the final tree (`a2a9a63d8` plus this docs-only change):

- `npm run rules:load` — PASS.
- `npm run build` — PASS (keeper build used for the walk, entry and sha256 above).
- `npm run verify:gates` — PASS.
- `npm run audit:docs -- --check` — PASS.
- `npm run verify:agent-index` — PASS, after the index rows were added.
- `npm run verify:wire` and `npm run verify:wire-index` — PASS, after the wire entry and index rebuild.
- `npm run verify:landing-tree` — PASS.
- `node prompts/preflight/uni/scripts/gen-preflight.mjs --check` — PASS.
- `git diff --check` — PASS.
- No app code, copy, test, gate, cap, ceiling, sample data, boot lock or deploy file changed. No new test or check added.

### Wire

Claim: `docs/agent/team/wire/chats.md`, chat `freebuff/4edddb07aeeae51af6b9f1af`, appended with `npm run wire:append`; `INDEX.md` rebuilt with `npm run wire:index`. No `AskKim/staging` plan file holds this row. No `INDEX-2026-12-23.md` exists; this page is registered by rows in `docs/README.md`, `docs/agent/README.md` and `docs/agent/LIVE_DOCS.txt`.

### Screenshots

All in `docs/agent/state/shape-43-offline-day-2026-12-23/`. Each number has a `390-` and a `1280-` file.

| Shot | What it shows |
| --- | --- |
| 01 | Getting Started step 1 (`390-01b`: with `Offline Day Farm` typed) |
| 02 | Step 2 species |
| 03 / 03b | Step 3 with `Add your first animal` chosen |
| 04 | Home after `Finish setup` |
| 05 | Settings with the backup banner |
| 06 | Developer console |
| 07 / 07b | Runtime & Sync; Connectivity Governor opened |
| 08 | Offline switch on: banner (390) / pill (1280), status and note |
| 09 | Home offline |
| 10 / 11 | Add Rabbit empty / filled |
| 12 | Herd after `Save Rabbit` with the local-only toast |
| 13 | Animal record |
| 14 / 15 | Edit dialog / filled |
| 16 | Animal after edit |
| 17 / 18 | Care form empty / filled |
| 19 | Care entry saved |
| 20 / 21 | Breeding form empty / filled |
| 22 | Breeding logged with the wrong toast wording |
| 23 / 24 | Tasks before / task form filled |
| 25 | Task saved |
| 26 / 27 | Herd before / after `Save a backup` |
| 28 / 29 / 30 | Import/Export hub; after JSON export; after CSV export |
| 31 | Pedigree screen |
| 32 | Breeding Record with the ledger row |
| 33 | Breeding Certificate preview |
| 34 | After `Print` |
| 35 | After `Save PDF` |

Example images:

![390 × 844: offline switch on with banner, status and note](./shape-43-offline-day-2026-12-23/390-08-offline-on.png)

![1280 × 900: offline pill on Home](./shape-43-offline-day-2026-12-23/1280-09-home-offline.png)

![390 × 844: breeding toast with the device-only sentence in the wrong place](./shape-43-offline-day-2026-12-23/390-22-breeding-logged.png)

![390 × 844: Breeding Certificate preview](./shape-43-offline-day-2026-12-23/390-33-certificate-preview.png)
