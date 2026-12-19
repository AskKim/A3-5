SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — release walk at current tip, 2026-12-16

**Last-Edited Timestamp:** 2026-12-16
**Branch:** `docs/release-walk-at-tip-2026-12-15`
**Base:** fresh `origin/main` at `4601742cf3654d652a678ce1710f2750a725509f`, fetched 2026-12-16
**Page updated:** [`../TAG_READINESS_2026-12-14.md`](../TAG_READINESS_2026-12-14.md)
**Screenshots:** [`../../screenshots/release-walk-at-tip-2026-12-15/`](../../screenshots/release-walk-at-tip-2026-12-15/)

## PART 1 — FOR HUMANS

This is the full seven-step release walk on fresh `origin/main` `4601742cf`, in a real browser at
390 × 844 and 1280 × 900 on the built app served locally (`vite preview`, not the dev server). All
seven steps **PASS** at both widths. The two previously unrerun rows (row 6 delete/restore and row 8
OPFS restore plus the cleared-card look) were rerun at both widths and passed. C11 was remeasured at
both widths; the old phone coordinates no longer describe the current layout. No app code, test,
ceiling, budget, gate or deploy file was changed.

### The build walked

- **Commit built:** `4601742cf3654d652a678ce1710f2750a725509f` (`origin/main`; branch
  `docs/release-walk-at-tip-2026-12-15`; clean tree).
- **Command:** `npm run build` in keeper direction (base `/`, `DEV_PAGES_REPO` unset).
- **`dist/build.json`:** `{"entry":"assets/index-CbfIbzpW.js","appVersion":"0.1.0-alpha.3","builtAt":"2026-12-16T01:23:42.565Z","commit":"4601742c","dev":false}`.
- **Entry file and bytes:** `assets/index-CbfIbzpW.js`, **379,522 B** (370.63 KiB). `verify:chunks`
  PASS: 107 chunks, 629 static edges, largest code chunk 371 KiB, precache 128 entries / 4,381 KiB,
  boot 25 chunks / 1,212 KiB; warning names 28 hidden modules. Ceilings unchanged: 112 chunks /
  641 edges / 132 entries / 4,488 KiB / 29 boot chunks / 1,213 KiB; entry ceiling 372 KiB
  (380,928 B), so 1,406 B left.
- **Served:** `npx vite preview --port 3025 --host 127.0.0.1 --strictPort --bypass-lock` at
  `http://127.0.0.1:3025/` serving the `dist/` above. The served index referenced
  `assets/index-CbfIbzpW.js`.
- **Browser:** headless Chromium 159 on Linux through Playwright, 390 × 844 and 1280 × 900, device
  scale factor 1. Console and page errors were captured on every run; none were seen (0 errors on
  every script below).

### Seven release steps at both widths

| # | Step | 390×844 | 1280×900 | What was seen |
| --- | --- | --- | --- | --- |
| 1 | Fresh workspace, one animal through Add Animal | PASS | PASS | `Walk Doe One (No ID) saved.`; `Active (1)`, `Does (1)`. |
| 2 | CSV import of `willow-lane-rabbits.csv` | PASS | PASS | `Staged Files (1):`; `Merge 5 Animals Into This App`; receipt `5 new animals (6 parent links), 5 weights saved on the animals, 0 breedings, 0 care journal entries.`; herd `Active (6)`, `Bucks (2)`, `Does (4)`, `Viewing 1–6 of 6`. |
| 3 | Breeding logged, then read back from the month grid | PASS | PASS | `Logged Juniper × Maple and cascaded 6 chores.`; December `Bred: 1`, `Due: 0`; January 2027 `Due: 1`, `Bred: 0`; selected 14 December aside `Bred: Maple × Juniper`; selected 14 January aside `Due (Kindling): Maple × Juniper`. |
| 4 | Delete an animal, herd counts, Archived list, Restore to Active | PASS | PASS | `Cedar is gone for good. With it: none. Kits keep a marker. Backups: Hub → System Backup.`; `Active (5)`, `Archived (1)`; Archived `Cedar / CED-4 / · Archived`; `Restore to Active Herd` → `Restored 1 animal back to Active herd.`; back `Active (6)`, `Archived (0)`, `Bucks (2)`, `Does (4)`, `Viewing 1–6 of 6`. |
| 5 | Backup export, then import into a second empty workspace | PASS | PASS | Export 390 `pedigree-archive-2026-12-16-013510.zip`, 4,911 B; 1280 `pedigree-archive-2026-12-16-013543.zip`, 4,897 B; toast `Saved ... to your browser's Downloads folder (6 animals · 0 photo files · 4.8 KB).`; inspector `Animals 6 (6 active / 0 arch)`, `Breedings / Chores 1 / 6`, `Current workspace (0 animals) → Incoming (6 animals, net +6)`; restore toast `Restored archive "release-archive-<width>.zip".` and `Restored 6 animals & 0 photos from ZIP backup.`; herd `Active (6)`. |
| 6 | Sample card: load Rabbit, add Goat species and load Goat, remove Goat sample | PASS | PASS | Rabbit `Sample data: 327 records across 1 species` / `293 sample animals.`; after Goat `Sample data: 653 records across 2 species` / `586 sample animals.`, menu `Remove Goat sample data326`; confirm `Remove 326 sample records in Goat? ...`; removal toast `Deleted Goat testing data (293 sample animals, 326 total testing records).`; back to `327 records across 1 species` / `293 sample animals.`. |
| 7 | Manual App Offline Mode on, three ordinary screens | PASS | PASS | Toggle `aria-pressed=true`, label `Disable Manual Offline Mode`, `Status: Manual App Offline Mode`, `Manual App Offline Mode active — network actions held locally.`; 390 banner `Manual Offline — network held, work saved here.`; 1280 pill `Manual Offline — work saved here`; Home, Herd and Breeding drew; 0 requests to another host. |

### What was clicked and seen, step by step

1. **Fresh workspace.** `/` → `input[autocomplete="organization"]` filled `Walk Herd` → `Continue`
   → `Continue` → checked `input[name="getting-started-mode"][value="empty"]` → `Finish setup`.
   Home offered `Register your first animal`; clicked it and it opened `/herd/` with the Add form.
   Filled `Animal Name *` = `Walk Doe One`; clicked `Save Rabbit`. Toast: `Walk Doe One (No ID)
   saved.`; counts `Active (1)`, `Does (1)`. Screenshots:
   `step1-add-saved-390.png`, `step1-add-saved-1280.png`. Console/page errors: none.
2. **CSV import.** Clicked `All Species` navigation, then `Settings`, then `Import / Export & Backup`
   (hub `/import-export/`). Uploaded `docs/fixtures/import-samples/willow-lane-rabbits.csv` through
   the input with `accept*=".tsv"`. Preview showed `Staged Files (1):` and the button `Merge 5
   Animals Into This App`. Clicked it; toasts read `Import worked: 5 animals and 5 weights added from
   Spreadsheet & JSON Pedigree Importer.` and `Spreadsheet & JSON Pedigree Importer import complete:
   5 new animals (6 parent links), 5 weights saved on the animals, 0 breedings, 0 care journal
   entries.` Herd showed `Active (6)`, `Bucks (2)`, `Does (4)`, `Viewing 1–6 of 6`. Screenshots:
   `step2-import-toast-390.png`, `step2-import-toast-1280.png`,
   `step2-herd-after-import-390.png`, `step2-herd-after-import-1280.png`. Errors: none.
3. **Breeding and calendar read-back.** Opened `Breeding`; selected `Juniper` in the sire select
   (`select[id$="-sire"]`), `Maple` in the dam select (`select[id$="-dam"]`), set the breeding date
   (`input[id$="-bred-date"]`) to `2026-12-14`; clicked `Log Rabbit Breeding`. Toast: `Logged Juniper
   × Maple and cascaded 6 chores.` Ledger showed `Maple × Juniper` and `Due Jan 14, 2027`. Opened
   `Breeding Calendar`. December 2026: `Month Events: 2`, `Due: 0`, `Bred: 1`; day 14 cell aria-label
   `Mon, 14 December 2026, 1 event`; at 390 cell text was `14 / 🌒 / Bred`, at 1280 it was `14 / 🌒
   / Bred: Maple × Juniper`. Clicked day 14; the selected-day aside showed `SELECTED DATE`, `Dec 14,
   2026`, `Waxing Crescent`, `26% lit · Day 5.1`, `FARM SCHEDULE (1)`, `Bred: Maple × Juniper`,
   `Status: Bred`. Clicked `Next month` to January 2027: `Due: 1`, `Bred: 0`; day 14 aria-label
   `Thu, 14 January 2027, 1 event`; at 390 cell text `14 / 🌓 / Due`, at 1280 `14 / 🌓 / Due
   (Kindling): Maple × Juniper`. Clicked day 14; aside showed `Jan 14, 2027`, `First Quarter`,
   `41% lit · Day 6.5`, `FARM SCHEDULE (1)`, `Due (Kindling): Maple × Juniper`, `Gestation 31d ·
   Kindling check and kit count`. Screenshots: `step3-breeding-logged-390.png`,
   `step3-breeding-logged-1280.png`, `step3-calendar-dec-390.png`, `step3-calendar-dec-1280.png`,
   `step3-calendar-jan-390.png`, `step3-calendar-jan-1280.png`. Errors: none.
4. **Delete and restore.** Opened `Herd` → `Cedar` → profile `Edit` → `Delete Animal` → `Delete
   anyway` (opens warning) → `Delete anyway` (deletes). Toast: `Cedar is gone for good. With it:
   none. Kits keep a marker. Backups: Hub → System Backup.`; counts `Active (5)`, `Archived (1)`.
   Closed the deleted notice, chose `#herd-status-select` = `Archived`; list showed `Cedar`,
   `CED-4`, `· Archived`, `Archived (1)`, `Viewing 1–1 of 1`. Opened `Cedar`, clicked `Restore to
   Active Herd`; toast `Restored 1 animal back to Active herd.` Clicked `Back`; header showed
   `Active (6)`, `Archived (0)` while the filter was still `Archived`; selected `Active` and saw
   `Active (6)`, `Archived (0)`, `Bucks (2)`, `Does (4)`, `Viewing 1–6 of 6`. Screenshots:
   `step4-deleted-390.png`, `step4-deleted-1280.png`, `step4-archived-390.png`,
   `step4-archived-1280.png`, `step4-restored-390.png`, `step4-restored-1280.png`,
   `step4-herd-back-390.png`, `step4-herd-back-1280.png`. Errors: none.
5. **Backup export and second-workspace import.** Settings → `Import / Export & Backup` → clicked
   `Complete Archive (.ZIP)`. At 390 downloaded `pedigree-archive-2026-12-16-013510.zip` (4,911 B);
   at 1280 `pedigree-archive-2026-12-16-013543.zip` (4,897 B). Toast (390): `Saved
   pedigree-archive-2026-12-16-013510.zip to your browser's Downloads folder (6 animals · 0 photo
   files · 4.8 KB).` (1280 repeats with its filename). A second browser context onboarded an empty
   workspace `Second Walk`; its third step button read `Finish and open Import`, and it landed on
   `/import-export/` with `Workspace ready. Choose a file or platform to import your records.`
   Uploaded the saved ZIP copy (`release-archive-390.zip` / `release-archive-1280.zip`) through
   the second file input accepting `.json,.zip`. The inspector read `Pre-Restore Inspector:
   release-archive-390.zip` (1280: `release-archive-1280.zip`), `Animals 6 (6 active / 0 arch)`,
   `Breedings / Chores 1 / 6`, `Shows: No shows`, `Integrity Checks: 0 dup · 0 sex · 0 health`,
   `Species Breakdown: Rabbit: 6 animals, 0 photos (0 B)`, `Replace Impact Summary: Current
   workspace (0 animals) → Incoming (6 animals, net +6)`. Clicked `Confirm & Replace App Data`;
   screen showed `Restored archive "release-archive-390.zip".` (1280: ...`1280.zip`) and `Restored 6
   animals & 0 photos from ZIP backup.` Hub showed `All Records 6 animals · 1 breeding`, `1 species ·
   6 chores`; `Herd` showed `Active (6)`, `Viewing 1–6 of 6`. Screenshots:
   `step5-export-390.png`, `step5-export-1280.png`, `step5-inspector-390.png`,
   `step5-inspector-1280.png`, `step5-restored-390.png`, `step5-restored-1280.png`,
   `step5-herd-390.png`, `step5-herd-1280.png`. Errors: none in either context.
6. **Sample-data card.** Fresh context, empty workspace `Sample Walk`. Home → `Load a sample herd` →
   chooser group `Choose a species to load sample data` → `Rabbit`; toast `Loaded sample data for
   Rabbit (293 sample animals).`; strip `Sample data: 327 records across 1 species` / `293 sample
   animals. These are demo records, not your own — remove them whenever you like.` Settings →
   `Species & Pedigree Standards` → `Add Livestock` → dialog `Add Livestock Species` → preset
   `Goat (150d)` → dialog `Add Livestock`; clicked `Save App Preferences`; page showed `Workspace
   preferences saved locally.`, `Preferences saved successfully.`, `Changes to identity, species
   preferences, and units are saved to your local database.` All Species → `Explore more` → chooser
   `Goat`; toast `Loaded sample data for Goat (293 sample animals).`; strip `Sample data: 653
   records across 2 species` / `586 sample animals.` Opened `Remove sample data — choose a species
   or all`; menu read `Remove Rabbit sample data327`, `Remove Goat sample data326`, `Remove all
   sample data653`. Clicked `Remove Goat sample data326`; confirmation read `Remove 326 sample
   records in Goat? Only sample data is removed — your own and imported records are not touched. You
   can load the sample herd again later if you want it back.` with `Remove Goat sample data` and
   `Cancel`. Clicked `Remove Goat sample data`; toast `Deleted Goat testing data (293 sample
   animals, 326 total testing records).`; strip returned to `Sample data: 327 records across 1
   species` / `293 sample animals.` and `Explore more` returned. Screenshots:
   `step6-rabbit-390.png`, `step6-rabbit-1280.png`, `step6-two-species-390.png`,
   `step6-two-species-1280.png`, `step6-remove-confirm-390.png`, `step6-remove-confirm-1280.png`,
   `step6-removed-390.png`, `step6-removed-1280.png`. Errors: none.
7. **Manual App Offline Mode.** Settings → `Developer` → `Open All Sections` → `Enable Manual
   Offline Mode`. The toggle became `Disable Manual Offline Mode` with `aria-pressed="true"`; page
   read `Status: Manual App Offline Mode`, `Idle`, `Manual App Offline Mode active — network actions
   held locally.` (old proof quoted `Manual App Offline Mode — network actions held locally.`).
   Visited `All Species`, `Herd`, and `Breeding`. At 390 the banner read `Manual Offline — network
   held, work saved here.`; at 1280 the header pill read `Manual Offline — work saved here`. On
   `Herd`, because Rabbit and Goat species were both configured after step 6, the app first opened
   `Select Livestock Herd` (`Rabbit` / `Goat`); chose `Rabbit`. Herd showed `Active (11)`, `Archived
   (282)`, `Viewing 1–7 of 7`; Breeding showed `Rabbit Pairing & Breeding Notes`. No request to a
   host other than `127.0.0.1:3025` was recorded on the three screens (0 other-host requests in the
   run). Screenshots: `step7-settings-390.png`, `step7-settings-1280.png`,
   `step7-all-species-390.png`, `step7-all-species-1280.png`, `step7-herd-390.png`,
   `step7-herd-1280.png`, `step7-breeding-390.png`, `step7-breeding-1280.png`. Errors: none.

### Rerun — row 6 delete and restore

Walked fresh at both widths on the built tip (same run as step 4 above), **PASS**:

- Deleted: toast `Cedar is gone for good. With it: none. Kits keep a marker. Backups: Hub → System
  Backup.`; counts `Active (5)`, `Archived (1)`.
- Archived list: Cedar / `CED-4` / `· Archived`, `Archived (1)`, `Viewing 1–1 of 1`.
- Restored: `Restore to Active Herd`; toast `Restored 1 animal back to Active herd.`
- Back in Herd with `Active` selected: `Active (6)`, `Archived (0)`, `Bucks (2)`, `Does (4)`,
  `Viewing 1–6 of 6`.
- Old proof kept beside this: release walk step 4 on `e09c6fa82` (same pass at both widths, older
  toast ended `Backups: Hub → Backups.`). After restore, the Herd status filter stayed
  `Archived` until `Active` was selected; that is a visible state, not a break.

### Rerun — row 8 OPFS restore and cleared-card look

Fresh context, empty workspace `Walk Herd`; imported `willow-lane-rabbits.csv` (5 animals); the
prior-use marker was written as `{"workspaceName":"Walk Herd","animalCount":5,"nonTestingCount":5,...}`.
Opened Import / Export Hub and clicked `Save Snapshot Now`; toast `Saved backup snapshot (5 animals,
0 photos · 2.2 KB).` OPFS showed `/db/pedigree_master.sqlite` and `/backups` with the monthly vault
file, `vault-index.json`, and `manual-vault-*.vault.zip`. Then the primary database was deleted
simulated by clearing IndexedDB through CDP and removing OPFS `/db`; the marker, OPFS `/backups`,
and OPFS `/cold` were kept. Reloaded `/` in a fresh page. Both widths, **PASS**:

- **Card with real vault backup:** heading `Browser Storage Cleared — Restore Your Herd?`; body
  `The primary local database appears empty, but evidence of prior use was detected for Walk Herd
  (5 prior records). Sample herds were paused so nothing is overwritten.`; box `Latest Local Backup
  Available` / `Manual Backup · 12/16/2026, 1:42:03 AM · 5 animals · 0 photos · 2.2 KB` (1280 timestamp
  `1:42:25 AM`); button `Restore Latest Local Backup (5 animals)`. Clicked it: dialog closed; toast
  `Restored from a local snapshot` and `Restored 5 animals & 0 photos from local backup.` Herd showed
  `Active (5)`, `Archived (0)`, `Bucks (2)`, `Does (3)`, `Viewing 1–5 of 5`; names Juniper, Maple,
  Cedar and Hazel were visible. Screenshots: `row8-vault-before-{width}.png`,
  `row8-cleared-card-{width}.png`, `row8-restored-{width}.png`,
  `row8-herd-after-restore-{width}.png`.
- **Post-count-fix look with stale marker:** forced the marker's `animalCount` to `20000` while
  keeping workspace name `Walk Herd` and the real 5-animal vault; deleted `/db` and IndexedDB again.
  The card again read `Browser Storage Cleared — Restore Your Herd?` and `Walk Herd (5 prior
  records)` — it read 5 from the real backup, never `20000`. Screenshot:
  `row8-stale-marker-real-vault-card-{width}.png`.
- **Marker-only stale-count look:** removed OPFS `/backups` and `/cold`, cleared IndexedDB, and kept
  only the marker with `animalCount: 20000`. Reloaded: heading `Could Not Find Your Herd`; body `No
  herd records or backup were found in this browser. Upload an exported backup file, or choose how
  to start below.`; box `No local backup or rolling snapshot was found in this browser. Upload an
  exported .JSON, .ZIP, or .SQLITE backup file below, or explicitly choose Start Fresh.`; buttons
  `Upload Backup File (.JSON / .ZIP / .SQLITE)`, `Start Over with an Empty App`, `Reload Sample
  Data`. Confirmed the card contained no `Browser Storage Cleared`, no `prior use`, no `20000`, no
  `Walk Herd`, and no `prior records`. Screenshot: `row8-marker-only-card-{width}.png`. (Marker-only
  fix `693e09841` was already on main; this walk freshly proves its current look.)
- **Old proof kept beside this:** the earlier run from base `7e8735e6a` used button `Restore Latest
  OPFS Backup (5 animals)` and toast `Restored 5 animals & 0 photos from OPFS Vault.`
  (`STORAGE_CLEARED_DIALOG.md` — retired 2026-12-18; carried by owner register row device-real-device-smoke). The count fix
  `1be8715ff` landed `a9380b8df` ([`./fix-restore-prompt-stale-count.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/state/fix-restore-prompt-stale-count.md));
  that page called the post-fix card look unverified, and this walk verifies it. Console/page
  errors: none.

### C11 — pedigree pixel coordinates at tip, old reading beside

Measured on the same built tip `4601742cf`, fresh workspace, Rabbit sample loaded, `Pedigree`
opened, subject `Cinnamon Hollow Ember (NZR-104) — Doe`, zoom label `100%`, scroll 0, the
`Loaded sample data for Rabbit` toast dismissed, viewport 390 × 844 and 1280 × 900. Screenshots:
`c11-pedigree-390.png`, `c11-pedigree-1280.png`.

| Measure (px from top) | Old reading on `40cda0e88` / `f425e7e26` (quoted in the C11 state page and TAG_READINESS) | Current tip `4601742cf` |
| --- | --- | --- |
| 390 — header | 0–56 | 0–56 |
| 390 — Species bar | 76–164 | 76–116 |
| 390 — controls card | 912–1219 | **136–492** |
| 390 — chart card | 184–896 | **508–1361** |
| 390 — chart toolbar | 185–376 | 509–700 |
| 390 — zoom hint | 376–422 | 746–809 |
| 390 — tree viewport | 422–895 | **887–1360** |
| 390 — offspring strip | 1235–1295 | **not rendered** for this subject |
| 1280 — controls card | 156–304 | **156–348** |
| 1280 — chart card | 320–997 | **364–1097** |
| 1280 — chart toolbar | not recorded | 365–416 |
| 1280 — zoom hint | not recorded | 445–475 |
| 1280 — tree viewport | 401–995 | **502–1096** |
| Opening zoom, both widths | 100% | 100% |

**Why the old phone reading is stale:** `29fc6d91c fix(pedigree): controls before chart on phone and
offer 3-8 generations` (on main before this tip) put the controls before the chart at 390 and added
the 3–8 generation depth chips. At 390 the chart now starts at 508 px and the tree viewport at
887 px, so the tree is below the first 844 px screen; the old C11 closure on TAG_READINESS quoted
chart 184–896 / viewport 422–895 / controls 912–1219 and is corrected there with both readings. At
1280 the controls card is 44 px taller (192 vs 148) and chart/viewport moved down 44 px; order is
still controls before chart. No code was changed for C11; this is a measurement of the current
layout.

### What remains unproven

- **No device or phone claim.** This is desktop Chromium 159 on Linux at 390 × 844 and 1280 × 900.
  Nothing here proves the Galaxy A16, the iPhone 15, or a real Chrome Android **Clear site data**
  action; those remain Kim's and Bea's to report. The row 8 wipe was simulated by clearing
  IndexedDB and OPFS `/db` while keeping the marker and `/backups`.
- **Local production build only.** The walk served the freshly built `dist/` with `vite preview`;
  no deploy, live Pages site, service-worker update path, or phone browser was exercised. No deploy
  file, ceiling, budget or gate was changed.
- **Other browsers** (Firefox, Safari, real mobile browsers) were not walked.
- **Rows not walked this pass:** row 2 (messy-spreadsheet edge cases), row 4 (CSV out; no CSV export
  pressed here), row 9 (two-tab real windows) were left exactly as they were in TAG_READINESS.
- **Old TAG proofs kept where this walk did not repeat them:** Evans/Everbreed importers,
  historical walks on `e09c6fa82`, `84e9bb3a6`, `3ec5f52e9`, and the test-only proofs remain as
  written.
- **Sample removal toast** was seen this walk (old release walk captured none); no failure was
  seen in the flow.

## PART 2 — FOR AI / DEVELOPERS

**Build and serving.** `npm run build` on `4601742cf` (keeper direction, base `/`) produced
`dist/build.json` with `entry: assets/index-CbfIbzpW.js`, `commit: 4601742c`, `builtAt:
2026-12-16T01:23:42.565Z`, `dev: false`, size 379,522 B. `npm run verify:chunks` PASS printed 107
chunks, 629 static edges, largest code chunk 371 KiB, precache 128 entries / 4,381 KiB, boot 25
chunks / 1,212 KiB, and a warning naming 28 hidden modules. Served with `npx vite preview --port
3025 --host 127.0.0.1 --strictPort --bypass-lock` (`--bypass-lock` was needed because another preview
lock existed on port 3016); the served HTML referenced `assets/index-CbfIbzpW.js`, not a Vite dev
client. Browser scripts ran through Playwright Chromium 159 with
`LD_LIBRARY_PATH=$HOME/.local/pw-libs/usr/lib/x86_64-linux-gnu node /tmp/<script>.mjs`; every script
attached `pageerror` and console `error` listeners and printed `ERRORS []` at the end.

**Selectors and clicks used by the walk.**

- Navigation: at 390 `nav[aria-label="Mobile Bottom Navigation"] button` filtered by exact label; at
  1280 `nav[aria-label="Primary Navigation"] a` filtered by exact label. Settings is the top button
  `getByRole('button', {name:/^Settings$/}).first()`.
- Onboarding: `input[autocomplete="organization"]`, `Continue` ×2,
  `input[name="getting-started-mode"][value="empty"]`, button matching `/Finish setup|Finish and
  open Import/i` (import mode label is `Finish and open Import`). Empty mode button is
  `Finish setup`; import mode lands on `/import-export/`.
- Step 2 import input: `input[type=file][accept*=".tsv"]`; fixture
  `docs/fixtures/import-samples/willow-lane-rabbits.csv`; merge button regex
  `/Merge .*Animals/i`.
- Step 3: `select[id$="-sire"]`, `select[id$="-dam"]`, `input[id$="-bred-date"]`, button
  `Log Rabbit Breeding`, `Breeding Calendar`, cell `[role="dialog"]
  [aria-label*="14 December 2026"]` (January: `14 January 2027`), `aside[aria-label="Selected day
  details"]`, `Next month`, `Close breeding calendar`. At 390 the month cells show only `Bred` /
  `Due`; the event name is in the selected-day aside. At 1280 the cells show the full
  `Bred: Maple × Juniper` / `Due (Kindling): Maple × Juniper`.
- Step 4: open `Cedar` in Herd, `Edit`, `Delete Animal`, two `Delete anyway` clicks, `Close`, select
  `#herd-status-select` option `Archived`, open `Cedar`, `Restore to Active Herd`, `Back`, then
  select `#herd-status-select` option `Active` to read `Bucks (2)` / `Does (4)` / `Viewing 1–6 of
  6`.
- Step 5: `Complete Archive (.ZIP)` download; second context `Finish and open Import`; upload through
  the second `input[type=file][accept*=".json,.zip"]`; button `Confirm & Replace App Data`; saved
  archive copies were named `release-archive-390.zip` / `release-archive-1280.zip` in the harness.
- Step 6: `Load a sample herd` → `getByRole('group',{name:/Choose a species to load sample data/i})
  .getByRole('button',{name:/^Rabbit$/})`; Settings → `Species & Pedigree Standards` → `Add
  Livestock` → dialog `Add Livestock Species` → button `/^Goat \(/` → dialog `Add Livestock` →
  `Save App Preferences`; Home → `Explore more` → chooser `Goat`; remove menu button
  `Remove sample data — choose a species or all`, item `Remove Goat sample data326`, confirm button
  `Remove Goat sample data`.
- Step 7: Settings → `Developer` → `Open All Sections` → `Enable Manual Offline Mode`; after the
  toggle, button `Disable Manual Offline Mode` had `aria-pressed="true"`. Because both Rabbit and
  Goat species were configured from step 6, clicking Herd opened dialog `Select Livestock Herd`;
  clicked its `Rabbit` button. Requests were watched with `page.on('request')`; no host other than
  `127.0.0.1:3025` appeared on Home/Herd/Breeding.
- Row 8: OPFS tree was read with `navigator.storage.getDirectory()` recursive `entries()`. Real
  database lane is OPFS `/db/pedigree_master.sqlite`; backup vault is `/backups`; marker is
  localStorage `pedigree.priorUseSentinel.v1` (unprefixed at base `/`). Simulated delete: CDP
  `Storage.clearDataForOrigin` with `storageTypes: 'indexeddb'` plus OPFS
  `root.removeEntry('db', {recursive: true})`; marker and `/backups` untouched. Marker-only case
  also removed OPFS `/backups` and `/cold`. Card logic in
  `src/components/WipedStorageRecoveryModal.tsx`: heading at lines 260-261 (`Could Not Find Your
  Herd` vs `Browser Storage Cleared — Restore Your Herd?`), body at 280, OPFS restore button at
  line 352 currently labelled ``Restore Latest Local Backup (${latest.animalCount} animals)``. The
  count fix `1be8715ff` landed `a9380b8df`; marker-only fix `693e09841` is already an ancestor of
  `4601742cf`.
- C11: script measured DOM rectangles at scroll 0 with the sample Rabbit loaded and the
  `Loaded sample data for Rabbit (293 sample animals).` toast dismissed; subject
  `Cinnamon Hollow Ember (NZR-104) — Doe`, `#pedigree-subject-select` selected option, zoom label
  `100%`. At 390 the DOM order is controls `.rounded-2xl` (136–492) then chart card (508–1361);
  chart card contains toolbar (509–700), hint (746–809), chart viewport (887–1360). `29fc6d91c`
  (`src/components/PedigreeScreen.tsx` and `PedigreeControlsPanel.tsx`) changed the phone order and
  added 3–8 generation chips; at 1280 controls 156–348, chart 364–1097, viewport 502–1096.

**Docs-only change set.** Only `docs/agent/TAG_READINESS_2026-12-14.md`, this page,
`docs/README.md`, `docs/agent/README.md`, and 58 PNGs under
`docs/screenshots/release-walk-at-tip-2026-12-15/`. No source, test, budget, ceiling, gate or deploy
file changed; no code fix was needed (all seven steps passed; C11 was a layout measurement, not a
blocked step). `TAG_READINESS` rows updated: 1, 3, 5, 6, 7, 8, 10, 11, the C11 closure, the
"post-fix cleared-site card look" sentence, and three ancestry rows (`4601742cf`, `693e09841`,
`29fc6d91c`); rows 2, 4 and 9 were left untouched.

### Screenshot files

All under `docs/screenshots/release-walk-at-tip-2026-12-15/`, viewport captures (not full page):
step 1 `step1-add-saved-{390,1280}.png`; step 2 `step2-import-toast`, `step2-herd-after-import`;
step 3 `step3-breeding-logged`, `step3-calendar-dec`, `step3-calendar-jan`; step 4 `step4-deleted`,
`step4-archived`, `step4-restored`, `step4-herd-back`; step 5 `step5-export`, `step5-inspector`,
`step5-restored`, `step5-herd`; step 6 `step6-rabbit`, `step6-two-species`, `step6-remove-confirm`,
`step6-removed`; step 7 `step7-settings`, `step7-all-species`, `step7-herd`, `step7-breeding`; row 8
`row8-vault-before`, `row8-cleared-card`, `row8-restored`, `row8-herd-after-restore`,
`row8-stale-marker-real-vault-card`, `row8-marker-only-card`; C11 `c11-pedigree-390.png`,
`c11-pedigree-1280.png`. Each step/row name has both `-390.png` and `-1280.png` except the two C11
files.

### Docs gates and landing

- Docs only; no source or test changed. Gates run on the branch: `npm run verify:gates`,
  `npm run audit:docs -- --check`, `npm run verify:agent-doc-links`, `npm run check:doc-claims`.
  All exited 0 (results recorded in the job reply).
- Branch `docs/release-walk-at-tip-2026-12-15`, committed and landed through the Merge Train; the
  commit and landed merge are recorded in the job reply.
