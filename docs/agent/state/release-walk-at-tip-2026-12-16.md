SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — release walk at current tip, 2026-12-16

**Last-Edited Timestamp:** 2026-12-16
**Branch:** `docs/release-walk-at-tip-2026-12-16`
**Base:** fresh `origin/main` at `ddfc3b6f7c71b2a563ad3b22d7336cd4a3d15865`, fetched 2026-12-16
**Page updated:** [`../TAG_READINESS_2026-12-14.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/state/TAG_READINESS_2026-12-14.md)
**Screenshots:** [`../../screenshots/release-walk-at-tip-2026-12-16/`](../../screenshots/release-walk-at-tip-2026-12-16/)

## PART 1 — FOR HUMANS

This is the full seven-path release walk on fresh `origin/main` `ddfc3b6f7`, in a real browser at
390 × 844 and 1280 × 900 on the built app served locally (`vite preview`, not the dev server). All
seven paths **PASS** at both widths with **0 console or page errors**. One path differs from the
older walks in its visible wording and result: delete/restore now says `Cedar moved to Archived…`
and brings Cedar back Active with its cleared weight gone (`Unweighed`), not the older `Cedar is
gone for good…` / `Restored 1 animal back to Active herd.` wording. That difference is recorded
plainly below and in TAG_READINESS row 6. No app code, test, ceiling, budget, gate or deploy file
was changed.

### The build walked

- **Commit built:** `ddfc3b6f7c71b2a563ad3b22d7336cd4a3d15865` (`origin/main`; branch
  `docs/release-walk-at-tip-2026-12-16`; clean tree).
- **Command:** `npm run build` in keeper direction (base `/`, `DEV_PAGES_REPO` unset).
- **`dist/build.json`:** `{"entry":"assets/index-BUTE0TMs.js","appVersion":"0.1.0-alpha.3","builtAt":"2026-12-16T15:48:58.473Z","commit":"ddfc3b6f","dev":false}`.
- **Entry file and bytes:** `assets/index-BUTE0TMs.js`, **378,366 B** (369.50 KiB). 372 KiB is
  380,928 B, so **2,562 B** remain under the entry ceiling. `verify:chunks` PASS: 108 chunks, 630
  static edges, largest code chunk 370 KiB (`index-BUTE0TMs.js`), precache 128 entries / 4,395 KiB,
  boot 25 chunks / 1,212 KiB; warning names 28 hidden modules. Ceilings unchanged: 112 chunks /
  641 edges / 132 entries / 4,488 KiB / 29 boot chunks / 1,213 KiB; entry ceiling 372 KiB
  (380,928 B).
- **Served:** `npx vite preview --port 3025 --host 127.0.0.1 --strictPort --bypass-lock` at
  `http://127.0.0.1:3025/` serving the `dist/` above. The served index referenced
  `assets/index-BUTE0TMs.js`.
- **Browser:** headless Chromium 159 on Linux through Playwright, 390 × 844 and 1280 × 900, device
  scale factor 1. Console and page errors were captured on every run; none were seen (0 errors on
  every script below).

### Seven keeper paths at both widths

| # | Path | 390×844 | 1280×900 | What was seen |
| --- | --- | --- | --- | --- |
| 1 | CSV import lands animals, parents, weights and pens | PASS | PASS | Preview `Staged Files (1):`, `Animals & Ancestors` 5 / `6 parent links`, `Weights & Care Logs` 5, `Isolated Species Detected: Rabbit`, `All 11 columns are mapped.`, `5 rows · 11 columns: 11 mapped`, `Merge 5 Animals Into This App`; toast `Import worked: 5 animals and 5 weights added from Spreadsheet & JSON Pedigree Importer.`; receipt `5 new animals (6 parent links), 5 weights saved on the animals, 0 breedings, 0 care journal entries.`; Herd `Active (5)`, `Archived (0)`, `Bucks (2)`, `Does (3)`, `Viewing 1–5 of 5`; Clover profile `CLO-3 · Rabbit · Active`, Weight `5 lb 2 oz`, Sire `Juniper (JUN-2)`, Dam `Maple (MAP-1)`; pens proved in the path 2 exported CSV `Cage_Location` values `Hutch B2`, `Hutch B1`, `Hutch B3`, `Hutch A2`, `Hutch A1`. |
| 2 | CSV export writes a real file and re-imports | PASS | PASS | Downloaded `walk-herd-export-2026-12-16.csv`, **1,408 B**, **41 columns**, **5 data rows**; file existed and opened with Python's `csv.reader`; toast `Saved walk-herd-export-2026-12-16.csv to your browser's Downloads folder — 5 animal row(s) as a spreadsheet. A CSV opens in any spreadsheet app but cannot restore the workspace; keep a .JSON or .ZIP backup for that.`; re-imported into clean workspace `Re-import Walk`: review `Staged Files (1):`, `Animals & Ancestors` 5 / `6 parent links`, `Weights & Care Logs` 5, `All 41 columns are accounted for: 38 mapped, 3 rebuilt by the app.`, `View 41 columns`, `Merge 5 Animals Into This App`; receipt `Came in: 5 animal rows from a 5-row file.` / `Already in your herd: 0 matched existing animals.` / `New animals added: 5.` / `Left out: 0 rows — every row had an animal name or ear tag.`; Herd `Active (5)`, `Archived (0)`, `Bucks (2)`, `Does (3)`, `Viewing 1–5 of 5`. |
| 3 | Breeding logs and reads back from the month grid | PASS | PASS | `Logged Juniper × Maple and cascaded 6 chores.`; ledger `Maple × Juniper · Bred · COI 0.00%`, `Bred Dec 14, 2026 · Due Jan 14, 2027`; December 2026 `Month Events: 2`, `Due: 0`, `Bred: 1`; selected day 14 aside `Dec 14, 2026`, `Waxing Crescent`, `26% lit · Day 5.1`, `FARM SCHEDULE (1)`, `Bred: Maple × Juniper`, `Status: Bred`; January 2027 `Month Events: 2`, `Due: 1`, `Bred: 0`; selected day 14 aside `Jan 14, 2027`, `First Quarter`, `41% lit · Day 6.5`, `FARM SCHEDULE (1)`, `Due (Kindling): Maple × Juniper`, `Gestation 31d · Kindling check and kit count`. |
| 4 | Delete and restore | PASS | PASS | Delete toast `Cedar moved to Archived. Restore to Active Herd brings it back without its cleared details. Cleared with it: 1 weight. Linked to it: none. Kits keep a marker. Backups: Hub → System Backup.`; modal notice `Cedar moved to Archived. Cleared with it: 1 weight. Still linked to its marker: none. Restore to Active Herd brings the row back, but cleared details stay cleared. Backups: Hub → System Backup.`; counts `Active (4)`, `Archived (1)`, `Bucks (1)`, `Does (3)`; Archived list `Cedar` / `CED-4` / `· Archived`, `Buck · New Zealand Red · Archived`, `Viewing 1–1 of 1`; `Restore to Active Herd` toast `Moved 1 animal back to Active herd. Details cleared by a delete stay cleared.`; profile `CED-4 · Rabbit · Active`, Weight `Unweighed`, `Weights & Care Journal (0 entries)`; back in Herd with Active selected: `Active (5)`, `Archived (0)`, `Bucks (2)`, `Does (3)`, `Viewing 1–5 of 5`. **Differs from older walks** (see below). |
| 5 | Backup ZIP out and back into an empty workspace | PASS | PASS | Export 390 `pedigree-archive-2026-12-16-160030.zip`, 4,807 B; 1280 `pedigree-archive-2026-12-16-160309.zip`, 4,795 B; toast `Saved pedigree-archive-2026-12-16-160030.zip to your browser's Downloads folder (5 animals · 0 photo files · 4.7 KB).` (1280 repeats with its filename); second empty workspace `Second Walk` landed on `/import-export/`; inspector `Pre-Restore Inspector: release-archive-390.zip`, `Animals` `5 (5 active / 0 arch)`, `Breedings / Chores` `1 / 6`, `Shows` `No shows`, `Integrity Checks` `0 dup · 0 sex · 0 health`, `Species Breakdown in Archive` `Rabbit: 5 animals, 0 photos (0 B)`, `Replace Impact Summary` `Current workspace (0 animals: 0 active, 0 archived) → Incoming (5 animals: 5 active, 0 archived, net +5).`; clicked `Confirm & Replace App Data`; screen showed `Restored archive "release-archive-390.zip".` (1280 `release-archive-1280.zip`) and `Restored 5 animals (5 active, 0 archived) & 0 photos from ZIP backup.`; hub `All Records` `5 animals · 1 breeding`, `1 species · 6 chores`; Herd `Active (5)`, `Archived (0)`, `Bucks (2)`, `Does (3)`, `Viewing 1–5 of 5`. |
| 6 | Storage-cleared restore card | PASS | PASS | Fresh workspace `Walk Herd` imported 5 animals; `Save Snapshot Now` toast `Saved backup snapshot (5 animals, 0 photos · 2.2 KB).`; cleared IndexedDB via CDP and removed OPFS `/db` while keeping marker and `/backups`; reloaded `/` and card read `Browser Storage Cleared — Restore Your Herd?`, body `The primary local database appears empty, but evidence of prior use was detected for Walk Herd (5 prior records). Sample herds were paused so nothing is overwritten.`, box `Latest Local Backup Available` / `Manual Backup · 12/16/2026, 4:04:04 PM · 5 animals · 0 photos · 2.2 KB` (1280 `4:04:55 PM`), button `Restore Latest Local Backup (5 animals)`; clicked it: toast `Restored from a local snapshot` and `Restored 5 animals (5 active, 0 archived) & 0 photos from local backup.`, Herd `Active (5)`, `Archived (0)`, `Bucks (2)`, `Does (3)`, `Viewing 1–5 of 5`. |
| 7 | Two tabs do not silently overwrite | PASS | PASS | Fresh workspace `Two Tab Walk`, added `Shared Doe` / `TT-1`; opened the same animal in two tabs of one browser context; Tab A saved weight `5.25` (`5 lb 4 oz`); Tab B showed `Another tab changed the data.`; Tab B saved weight `6.50` and got `This animal changed in another tab.` / `Reload to see the newer version, then make your change again. Your typed entries are kept.` / `Changed here too: Weight.` with buttons `Reload This Animal` and `Overwrite With My Edits`; Tab B kept typed `6.50`; Tab A stayed `5 lb 4 oz`; `Reload This Animal` set Tab B input to `5.25` and profile to `5 lb 4 oz`; both tabs ended `5 lb 4 oz`. |

### What was clicked and seen, path by path

1. **CSV import.** Fresh workspace `Walk Herd` (empty mode) → Import / Export Hub → uploaded
   `docs/fixtures/import-samples/willow-lane-rabbits.csv` through the external importer input.
   Preview showed `Staged Files (1):`, `Animals & Ancestors` 5 / `6 parent links`, `Weights & Care
   Logs` 5, `Isolated Species Detected: Rabbit`, `All 11 columns are mapped.`, `5 rows · 11 columns:
   11 mapped`, `Merge 5 Animals Into This App`. Clicked Merge: toast `Import worked: 5 animals and 5
   weights added from Spreadsheet & JSON Pedigree Importer.`; status `Spreadsheet & JSON Pedigree
   Importer import complete: 5 new animals (6 parent links), 5 weights saved on the animals, 0
   breedings, 0 care journal entries.`; receipt `Came in: 5 animal rows from a 5-row file.` /
   `Already in your herd: 0 matched existing animals.` / `New animals added: 5.` / `Left out: 0 rows
   — every row had an animal name or ear tag.` Herd showed `Active (5)`, `Archived (0)`, `Bucks
   (2)`, `Does (3)`, `Viewing 1–5 of 5` with Cedar, Clover, Hazel, Juniper and Maple. Clover profile
   showed `CLO-3 · Rabbit · Active`, Weight `5 lb 2 oz`, Sire (Buck) `Juniper (JUN-2)`, Dam (Doe)
   `Maple (MAP-1)`. The profile does not show pens because the cages module is hidden; the path 2
   exported CSV carries the pens in `Cage_Location`: Cedar `Hutch B2`, Clover `Hutch B1`, Hazel
   `Hutch B3`, Juniper `Hutch A2`, Maple `Hutch A1`. Screenshots: `p1-import-preview-{width}.png`,
   `p1-import-merged-{width}.png`, `p1-herd-after-import-{width}.png`,
   `p1-clover-profile-{width}.png`. Errors: none.
2. **CSV export and re-import.** Import / Export Hub → `Herd Records Spreadsheet (.CSV)`. Browser
   download `walk-herd-export-2026-12-16.csv`, 1,408 B, 41 columns, 5 data rows; opened with
   Python's `csv.reader`; `Cage_Location` values `Hutch B2`, `Hutch B1`, `Hutch B3`, `Hutch A2`,
   `Hutch A1`; weights `5 lb 6 oz`, `5 lb 2 oz`, `4 lb 15 oz`, `9 lb 1 oz`, `8 lb 4 oz`. Toast
   `Saved walk-herd-export-2026-12-16.csv to your browser's Downloads folder — 5 animal row(s) as a
   spreadsheet. A CSV opens in any spreadsheet app but cannot restore the workspace; keep a .JSON
   or .ZIP backup for that.` A clean workspace `Re-import Walk` uploaded the exported file through
   `Import Herd Roster (.CSV)`: review `Staged Files (1):`, `Animals & Ancestors` 5 / `6 parent
   links`, `Weights & Care Logs` 5, `All 41 columns are accounted for: 38 mapped, 3 rebuilt by the
   app.`, `View 41 columns`, `Merge 5 Animals Into This App`; receipt `Came in: 5 animal rows from a
   5-row file.` / `Already in your herd: 0 matched existing animals.` / `New animals added: 5.` /
   `Left out: 0 rows — every row had an animal name or ear tag.`; Herd `Active (5)`, `Archived
   (0)`, `Bucks (2)`, `Does (3)`, `Viewing 1–5 of 5`. Screenshots: `p2-export-{width}.png`,
   `p2-reimport-preview-{width}.png`, `p2-reimport-merged-{width}.png`,
   `p2-reimport-herd-{width}.png`. Errors: none.
3. **Breeding and month grid.** Opened Breeding; selected `Juniper` in the sire select and `Maple`
   in the dam select; set the breeding date to `2026-12-14`; clicked `Log Rabbit Breeding`. Toast
   `Logged Juniper × Maple and cascaded 6 chores.`; ledger `Maple × Juniper · Bred · COI 0.00%`,
   `Bred Dec 14, 2026 · Due Jan 14, 2027`. Opened `Breeding Calendar`. December 2026 showed `Month
   Events: 2`, `Due: 0`, `Bred: 1`; clicking day 14 showed selected-day aside `Dec 14, 2026`,
   `Waxing Crescent`, `26% lit · Day 5.1`, `FARM SCHEDULE (1)`, `Bred: Maple × Juniper`, `Status:
   Bred`. Clicked `Next month` to January 2027: `Month Events: 2`, `Due: 1`, `Bred: 0`; clicking
   day 14 showed `Jan 14, 2027`, `First Quarter`, `41% lit · Day 6.5`, `FARM SCHEDULE (1)`, `Due
   (Kindling): Maple × Juniper`, `Gestation 31d · Kindling check and kit count`. Screenshots:
   `p3-breeding-logged-{width}.png`, `p3-calendar-dec-{width}.png`,
   `p3-calendar-jan-{width}.png`. Errors: none.
4. **Delete and restore.** Opened Herd → Cedar → Edit → `Delete Animal` → `Delete anyway` (opens
   warning) → `Delete anyway` (deletes). Toast `Cedar moved to Archived. Restore to Active Herd
   brings it back without its cleared details. Cleared with it: 1 weight. Linked to it: none. Kits
   keep a marker. Backups: Hub → System Backup.`; modal notice `Cedar moved to Archived. Cleared
   with it: 1 weight. Still linked to its marker: none. Restore to Active Herd brings the row back,
   but cleared details stay cleared. Backups: Hub → System Backup.` Counts after delete: `Active
   (4)`, `Archived (1)`, `Bucks (1)`, `Does (3)`. Archived list showed Cedar / `CED-4` / `·
   Archived`, `Buck · New Zealand Red · Archived`, `Viewing 1–1 of 1`. Opened Cedar and clicked
   `Restore to Active Herd`: toast `Moved 1 animal back to Active herd. Details cleared by a delete
   stay cleared.`; profile `CED-4 · Rabbit · Active`, Weight `Unweighed`, `Weights & Care Journal
   (0 entries)`. Back in Herd with Active selected: `Active (5)`, `Archived (0)`, `Bucks (2)`,
   `Does (3)`, `Viewing 1–5 of 5`. Screenshots: `p4-deleted-{width}.png`,
   `p4-archived-{width}.png`, `p4-restored-{width}.png`, `p4-herd-back-{width}.png`. Errors: none.
5. **Backup ZIP out and back.** Import / Export Hub → `Complete Archive (.ZIP)`. At 390 downloaded
   `pedigree-archive-2026-12-16-160030.zip` (4,807 B); at 1280
   `pedigree-archive-2026-12-16-160309.zip` (4,795 B). Toast (390): `Saved
   pedigree-archive-2026-12-16-160030.zip to your browser's Downloads folder (5 animals · 0 photo
   files · 4.7 KB).` (1280 repeats with its filename). A second browser context onboarded an empty
   workspace `Second Walk` in import mode; it landed on `/import-export/`. Uploaded the saved ZIP
   copy (`release-archive-390.zip` / `release-archive-1280.zip`) through the second file input
   accepting `.json,.zip`. Inspector read `Pre-Restore Inspector: release-archive-390.zip` (1280:
   `release-archive-1280.zip`), `Animals` `5 (5 active / 0 arch)`, `Breedings / Chores` `1 / 6`,
   `Shows` `No shows`, `Integrity Checks` `0 dup · 0 sex · 0 health`, `Species Breakdown in
   Archive` `Rabbit: 5 animals, 0 photos (0 B)`, `Replace Impact Summary` `Current workspace (0
   animals: 0 active, 0 archived) → Incoming (5 animals: 5 active, 0 archived, net +5).` Clicked
   `Confirm & Replace App Data`; screen showed `Restored archive "release-archive-390.zip".` (1280:
   ...`1280.zip`) and `Restored 5 animals (5 active, 0 archived) & 0 photos from ZIP backup.` Hub
   showed `All Records` `5 animals · 1 breeding`, `1 species · 6 chores`; Herd showed `Active (5)`,
   `Archived (0)`, `Bucks (2)`, `Does (3)`, `Viewing 1–5 of 5`. Screenshots:
   `p5-export-{width}.png`, `p5-second-workspace-{width}.png`, `p5-inspector-{width}.png`,
   `p5-restored-{width}.png`, `p5-herd-{width}.png`. Errors: none in either context.
6. **Storage-cleared restore card.** Fresh context, empty workspace `Walk Herd`; imported
   `willow-lane-rabbits.csv` (5 animals); opened Import / Export Hub and clicked `Save Snapshot
   Now`; toast `Saved backup snapshot (5 animals, 0 photos · 2.2 KB).` OPFS before clear showed
   `/db/pedigree_master.sqlite`, `/backups/vault-index.json`, a monthly vault file and a manual
   vault file; marker localStorage `pedigree.priorUseSentinel.v1` read
   `{"workspaceName":"Walk Herd","animalCount":5,"nonTestingCount":5,...}`. Cleared IndexedDB
   through CDP `Storage.clearDataForOrigin` (`storageTypes: 'indexeddb'`) and removed OPFS `/db`;
   marker and `/backups` were kept. Reloaded `/`: card heading `Browser Storage Cleared — Restore
   Your Herd?`; body `The primary local database appears empty, but evidence of prior use was
   detected for Walk Herd (5 prior records). Sample herds were paused so nothing is overwritten.`;
   box `Latest Local Backup Available` / `Manual Backup · 12/16/2026, 4:04:04 PM · 5 animals · 0
   photos · 2.2 KB` (1280 `4:04:55 PM`); button `Restore Latest Local Backup (5 animals)`; also
   `Upload Backup File (.JSON / .ZIP / .SQLITE)`, `Start Over with an Empty App`, `Reload Sample
   Data`. Clicked restore: toast `Restored from a local snapshot` and `Restored 5 animals (5 active,
   0 archived) & 0 photos from local backup.` Herd showed `Active (5)`, `Archived (0)`, `Bucks
   (2)`, `Does (3)`, `Viewing 1–5 of 5`. Screenshots: `p6-vault-saved-{width}.png`,
   `p6-cleared-card-{width}.png`, `p6-restored-{width}.png`, `p6-herd-{width}.png`. Errors: none.
7. **Two tabs.** Fresh context, empty workspace `Two Tab Walk`; added `Shared Doe` / `TT-1` through
   `Register First Rabbit` → `Save Rabbit`; toast `Shared Doe (TT-1) saved.` Opened the same animal
   in two tabs of one browser context and clicked `Edit` in both. Tab A typed weight `5.25` and
   saved: toast `Shared Doe (TT-1) saved.`; profile `5 lb 4 oz`. Tab B showed `Another tab changed
   the data.` while still holding typed `6.50`. Tab B clicked `Save Rabbit`: got `This animal
   changed in another tab.` / `Reload to see the newer version, then make your change again. Your
   typed entries are kept.` / `Changed here too: Weight.` with `Reload This Animal` and `Overwrite
   With My Edits`; Tab B input still read `6.50`; Tab A stayed `5 lb 4 oz`. Tab B clicked `Reload
   This Animal`: input became `5.25`, profile `5 lb 4 oz`, conflict notice gone. Closed both
   editors; both tabs showed `5 lb 4 oz`. Screenshots: `p7-animal-saved-{width}.png`,
   `p7-before-conflict-{width}.png`, `p7-weight-conflict-{width}.png`,
   `p7-weight-reloaded-{width}.png`, `p7-both-tabs-{width}.png`, `p7-b-final-{width}.png`. Errors:
   none in either tab.

### Differences from the older walks, plainly

- **Delete/restore wording and result changed.** The older walks on `4601742cf` and `e09c6fa82`
  quoted `Cedar is gone for good. With it: none. Kits keep a marker. Backups: Hub → System Backup.`
  and `Restored 1 animal back to Active herd.` On this tip the delete toast and modal say `Cedar
  moved to Archived…`, and restore says `Moved 1 animal back to Active herd. Details cleared by a
  delete stay cleared.` Cedar returns to Active, but its weight is cleared: profile shows Weight
  `Unweighed` and `Weights & Care Journal (0 entries)`. The path still passes delete → Archived →
  restore → Active, but the claim "A deleted animal comes back whole" should be read as the animal
  record coming back Active; the cleared weight does not come back. This is recorded in
  TAG_READINESS row 6.
- **CSV export is 5 rows, not 6.** Older release walks added one animal first and imported 5, so
  the export had 6 rows. This walk followed the seven listed paths directly: import 5 into an empty
  workspace, export 5 rows (`walk-herd-export-2026-12-16.csv`, 1,408 B, 41 columns, 5 data rows),
  then re-import into a clean workspace (5 read / 0 matched / 5 new / 0 skipped). The older
  4-row/1,127 B export on `12be65e18` was a different 4-animal fixture; the 41-column format is
  unchanged.
- **Pens are not on the profile in the keeper build.** The cages module is hidden, so the Clover
  profile does not show a pen. Pens were verified in the exported CSV `Cage_Location` column
  (`Hutch B2`, `Hutch B1`, `Hutch B3`, `Hutch A2`, `Hutch A1`), which is the same data path the
  older walks used for pens.
- **No other path failed or differed.** CSV import, CSV export/re-import, breeding month-grid
  read-back, ZIP backup out/back, storage-cleared restore card and two-tab conflict all matched the
  expected behavior and wording at both widths.

### What remains unproven

- **No device or phone claim.** This is desktop Chromium 159 on Linux at 390 × 844 and 1280 × 900.
  Nothing here proves the Galaxy A16, the iPhone 15, or a real Chrome Android **Clear site data**
  action; the row 8 wipe was simulated by clearing IndexedDB and OPFS `/db` while keeping the
  marker and `/backups`.
- **Local production build only.** The walk served the freshly built `dist/` with `vite preview`;
  no deploy, live Pages site, service-worker update path, or phone browser was exercised. No deploy
  file, ceiling, budget or gate was changed.
- **Other browsers** (Firefox, Safari, real mobile browsers) were not walked.
- **Rows not walked this pass:** row 2 (messy-spreadsheet edge cases), row 3 (import receipt
  wording), row 9 (two-tab real windows beyond the weight conflict walked here), and row 11 (size
  reading; the build size is recorded above but row 11 is left for the size-reading branch). Old
  proofs for those rows remain as written.
- **Old TAG proofs kept where this walk did not repeat them:** Evans/Everbreed importers,
  historical walks on `e09c6fa82`, `84e9bb3a6`, `3ec5f52e9`, and the test-only proofs remain as
  written.

## PART 2 — FOR AI / DEVELOPERS

**Build and serving.** `npm run build` on `ddfc3b6f7` (keeper direction, base `/`) produced
`dist/build.json` with `entry: assets/index-BUTE0TMs.js`, `commit: ddfc3b6f`, `builtAt:
2026-12-16T15:48:58.473Z`, `dev: false`, size 378,366 B. `npm run verify:chunks` PASS printed 108
chunks, 630 static edges, largest code chunk 370 KiB (`index-BUTE0TMs.js`), precache 128 entries /
4,395 KiB, boot 25 chunks / 1,212 KiB, and a warning naming 28 hidden modules. Served with `npx
vite preview --port 3025 --host 127.0.0.1 --strictPort --bypass-lock`; the served HTML referenced
`assets/index-BUTE0TMs.js`, not a Vite dev client. Browser scripts ran through Playwright Chromium
159 with `FONTCONFIG_FILE=$HOME/.config/fontconfig/fonts.conf
LD_LIBRARY_PATH=$HOME/.local/pw-libs/usr/lib/x86_64-linux-gnu node /tmp/<script>.mjs`; every script
attached `pageerror` and console `error` listeners and printed empty error arrays at the end.

**Selectors and clicks used by the walk.**

- Navigation: at 390 `nav[aria-label="Mobile Bottom Navigation"] button` filtered by exact label; at
  1280 `nav[aria-label="Primary Navigation"] a` filtered by exact label. Settings is the top button
  `getByRole('button', {name:/^Settings$/}).first()`. UI navigation was used between paths instead
  of hard `page.goto` after opening a profile, because a hard reload after opening a profile
  triggered the app's cached-offline-bundle recovery screen.
- Onboarding: `input[autocomplete="organization"]`, `Continue` ×2,
  `input[name="getting-started-mode"][value="empty"]`, button matching `/Finish setup|Finish and
  open Import/i` (import mode label is `Finish and open Import`). Empty mode button is `Finish
  setup`; import mode lands on `/import-export/`.
- Path 1 import input: `input[type=file][accept*=".tsv"]`; fixture
  `docs/fixtures/import-samples/willow-lane-rabbits.csv`; merge button regex
  `/Merge .*Animals/i`.
- Path 2 export: button `/Herd Records Spreadsheet \(\.CSV\)/i`; download captured with
  `page.on('download')`; re-import input `input[type=file][accept*=".csv,text/csv"]`; merge button
  `/Merge 5 Animals/i`.
- Path 3: `select[id$="-sire"]`, `select[id$="-dam"]`, `input[id$="-bred-date"]`, button
  `Log Rabbit Breeding`, `Breeding Calendar`, cell `[role="dialog"]
  [aria-label*="14 December 2026"]` (January: `14 January 2027`), `aside[aria-label="Selected day
  details"]`, `Next month`, `Close breeding calendar`.
- Path 4: open `Cedar` in Herd, `Edit`, `Delete Animal`, two `Delete anyway` clicks, `Close`, select
  `#herd-status-select` option `Archived`, open `Cedar`, `Restore to Active Herd`, `Back`, then
  select `#herd-status-select` option `Active` to read `Bucks (2)` / `Does (3)` / `Viewing 1–5 of
  5`. The profile kept the previously selected animal after `navTo('Herd')`; clicking `Back` before
  path 4 returned to the list.
- Path 5: `Complete Archive (.ZIP)` download; second context `Finish and open Import`; upload
  through the second `input[type=file][accept*=".json,.zip"]`; button `Confirm & Replace App Data`;
  saved archive copies were named `release-archive-390.zip` / `release-archive-1280.zip` in the
  harness.
- Path 6: OPFS tree was read with `navigator.storage.getDirectory()` recursive `entries()`. Real
  database lane is OPFS `/db/pedigree_master.sqlite`; backup vault is `/backups`; marker is
  localStorage `pedigree.priorUseSentinel.v1` (unprefixed at base `/`). Simulated delete: CDP
  `Storage.clearDataForOrigin` with `storageTypes: 'indexeddb'` plus OPFS
  `root.removeEntry('db', {recursive: true})`; marker and `/backups` untouched. Button
  `Restore Latest Local Backup (5 animals)`.
- Path 7: `Register First Rabbit` on the empty Herd, `input[id$="-name"]`, `input[id$="-tattoo"]`,
  button accessible name `/Save this rabbit/i` (the button's `aria-label` is `Save this rabbit`),
  `Edit`, `input[id$="-weight"]`, `Reload This Animal`, `Close modal`, `Discard changes`. The
  conflict alert is at the bottom of the dialog scroll body; `scrollIntoViewIfNeeded()` was used
  before the conflict screenshot.

**Docs-only change set.** Only `docs/agent/TAG_READINESS_2026-12-14.md`, this page,
`docs/README.md`, `docs/agent/README.md`, and 60 PNGs under
`docs/screenshots/release-walk-at-tip-2026-12-16/`. No source, test, budget, ceiling, gate or
deploy file changed; no code fix was needed. `TAG_READINESS` rows updated: 1, 4, 5, 6, 7, 8 and 10,
plus one ancestry row (`ddfc3b6f7`); rows 2, 3, 9 and 11 were left untouched.

### Screenshot files

All under `docs/screenshots/release-walk-at-tip-2026-12-16/`, viewport captures (not full page):
path 1 `p1-import-preview`, `p1-import-merged`, `p1-herd-after-import`, `p1-clover-profile`;
path 2 `p2-export`, `p2-reimport-preview`, `p2-reimport-merged`, `p2-reimport-herd`; path 3
`p3-breeding-logged`, `p3-calendar-dec`, `p3-calendar-jan`; path 4 `p4-deleted`, `p4-archived`,
`p4-restored`, `p4-herd-back`; path 5 `p5-export`, `p5-second-workspace`, `p5-inspector`,
`p5-restored`, `p5-herd`; path 6 `p6-vault-saved`, `p6-cleared-card`, `p6-restored`, `p6-herd`;
path 7 `p7-animal-saved`, `p7-before-conflict`, `p7-weight-conflict`, `p7-weight-reloaded`,
`p7-both-tabs`, `p7-b-final`. Each name has both `-390.png` and `-1280.png` (60 files).

### Docs gates and landing

- Docs only; no source or test changed. Gates run on the branch: `npm run verify:gates`,
  `npm run audit:docs -- --check`, `npm run verify:agent-doc-links`, `npm run check:doc-claims`,
  and `git diff --check`. All exited 0 (results recorded in the job reply).
- Branch `docs/release-walk-at-tip-2026-12-16`, committed and pushed as a `queue-*` branch through
  the connected GitHub push route so the Merge Train lands it; the commit and landed merge are
  recorded in the job reply.
