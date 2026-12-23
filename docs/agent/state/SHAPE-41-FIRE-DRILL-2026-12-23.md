SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Shape 41 — The fire drill: back up, wipe, restore, compare counts — 2026-12-23

**Last-Edited Timestamp:** 2026-12-23
**Job:** Shape 41 fire drill look job from `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`: "The fire drill: back up, wipe, restore, compare counts. Done when the counts and the device are named." Look job, no work order, no claim, one row per chat; no app code, test, gate, cap, ceiling, copy, `AGENTS.md`, `AskKim/Pedigree` or `docs/agent/known-red-tests.json` change; docs only.
**Base:** fresh `AskKim/A3-5` `origin/main` `2f691052cb0ac7f374ab1e7018fda47019f0b4c0` (`2f691052c`, `Merge remote-tracking branch 'origin/queue-1798033247625-0feba9845'`), branch `freebuff/shape-41-fire-drill-2`.
**Build stamp (walk):** local keeper build on `2f691052c` (`npm run build`, base `/`): entry `assets/index-1DAY5yxe.js`, `appVersion` `0.1.0-alpha.4`, `builtAt` `2026-12-23T13:42:14.474Z`, `commit` `2f691052`, `dev` `false`; PWA precache 126 entries / 4,652.56 KiB. Served from `/tmp/serve41` on loopback. Walk ran before any landing merge.
**Date of every reading below:** 2026-12-23.
**Device (named plainly):** Playwright 1.65.2, headless Chrome for Testing **159.0.8154.6** (Chromium build 1255), loopback `http://127.0.0.1:3011/`; Android 14 Pixel 8 mobile/touch profile **390 × 844, DPR 2**, user agent `Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Mobile Safari/537.36`, persistent profile `/tmp/s41-profile`. Not a real phone and not an installed PWA. App console errors and page errors: **0** in every walk script (seed, baseline, wipe, fresh open, restore attempts, post-restore screens).

## PART 1 — FOR HUMANS

### Result in one line

**Every record table, every record and every field came back identical: 4 animals, 4 photos, 3 tasks, 1 species profile and 1 workspace settings row, with 0 differences across 49/49 animal fields on Fire Drill Atlas and Fire Drill Clover. The fire drill itself is not keeper-clean: after the app wipe, `Restore / Replace (.JSON / .ZIP)` refuses the downloaded Backup Copy file and Local Backups has no way to add a downloaded Backup Copy back. I completed the comparison only by putting the exact downloaded bytes into the clean profile's OPFS `/backups` and letting the Local Backups index self-heal; a keeper cannot do that from the screens.**

### The herd seeded (all through visible controls, empty Rabbit start)

Workspace `Shape 41 Fire Drill Farm`, Rabbit only. Seed script used Herd `Add Rabbit` fields Name, Ear Number, sex button, Breed, Variety, Birth month/day/year, Weight (lb + oz), Sire and Dam selects, and the photo file input; tasks through Tasks `Add Task` / `Save Task` and the tick-off button.

| Animal | Ear | Sex / status | Birth date | Weight shown / stored | Parents | Photo (original → stored) | Herd card COI |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Fire Drill Atlas | FD-101 | Buck / Active | 2024-03-10 | 9 lb 5 oz / 4,224 g | none | `atlas.png` 17,023 B → 7,680 B WebP 640×480 | 0.0% · 0/14 |
| Fire Drill Briar | FD-102 | Doe / Active | 2024-04-12 | 8 lb 5 oz / 3,770 g | none | `briar.png` 13,659 B → 6,720 B WebP 640×480 | 0.0% · 0/14 |
| Fire Drill Clover | FD-103 | Doe / Active | 2026-09-15 | 4 lb 2 oz / 1,871 g | Sire Fire Drill Atlas (FD-101), Dam Fire Drill Briar (FD-102) | `clover.png` 14,788 B → 6,204 B WebP 640×480 | 0.0% · 2/14 |
| Fire Drill Dune | FD-104 | Buck / Active | 2026-09-15 | 4 lb 5 oz / 1,956 g | Sire Fire Drill Atlas (FD-101), Dam Fire Drill Briar (FD-102) | `dune.png` 8,217 B → 5,148 B WebP 640×480 | 0.0% · 2/14 |

All four are New Zealand — Red, owner `Shape 41 Fire Drill Farm`. Two generations: Atlas and Briar are the parents; Clover and Dune are the offspring with both parent links and 2/14 ancestors on the Herd card.

| Task | Due | Category / priority | Linked animal | State |
| --- | --- | --- | --- | --- |
| Weigh Fire Drill Clover | 2026-12-30 | Health / High | Fire Drill Clover (id `6589ce96-18df-4d34-b624-bc173d718358`) | open |
| Trim Fire Drill Atlas nails | 2026-12-24 | Care / Normal | Fire Drill Atlas (id `159e64a0-f828-4fe5-bccb-8e461e9748be`) | completed (`completed=1`) |
| Tidy app data | 2027-04-23 | Care / Normal | none | open; created by the app's Tidy block when Import / Export first opened, and kept in the baseline backup |

### The Backup Copy taken

- Herd banner `Save a backup` produced `Saved Backup Copy (4 animals, 4 photos · 30.3 KB).` (first manual file `manual-vault-202612231348120-c7d2b5.vault.zip`, 31,001 B). Opening Import / Export then created the `Tidy app data` task, so a second save in Import / Export `Save Local Backup Now` produced **`Saved Backup Copy (4 animals, 4 photos · 30.5 KB).`** and `manual-vault-202612231348460-f95095.vault.zip` **31,192 B**. That second Backup Copy is the baseline: it includes the Tidy task, 4 animals, 4 photos and 3 tasks.
- Downloaded with the Local Backups row `Download manual-vault-202612231348460-f95095.vault.zip` to scratch `/tmp/s41/backup-before.vault.zip` (31,192 B; SHA-256 `4b4957522bc5b0cc9c360209d6242a54584bc2ada10217f52def435ae9edc509`). `unzip -t`: `testing: vault-backup.json OK`, no errors; `zipfile.testzip()` None; one entry `vault-backup.json`. Envelope: `format pedigree-vault-backup`, `package Pedigree`, `version 5`, `_schemaVersion 6`, `vaultKind manual`, `createdAtIso 2026-12-23T13:48:46.067Z`, `createdByAppVersion pedigree-v6`, `checksumSha256 f44e99c53846eb11120aaeef565bdf653cda7eb74fac1c0f03503021ef1a1c9c`, `note Manual Backup Copy saved`. Snapshot counts: animals 4, animalPhotos 4, tasks 3, speciesProfiles 1, all other collections 0.

### The wipe, in the app's own words and what it cleared

Settings `/settings/` → `Start over: erase everything in this browser` → `Erase everything in this browser` → alertdialog `Erase every trace of this app in this browser?` → typed `erase everything` → `Erase everything, permanently`. The app showed `The app is reset. This browser now holds no data from this app. It is opening the first-run screen.` and reloaded to `/` on `GETTING STARTED · STEP 1 OF 3`.

The button calls `wipeEverythingInThisBrowser()` (`src/app/ports/factoryWipe.ts:31`) → `wipeAppOriginStorage()` (`src/storage/factoryWipe.ts`): releases open IndexedDB connections, broadcast channels and OPFS handles; deletes every IndexedDB database on the origin (listed names plus `pedigree_local_db`, `pedigree_diagnostics_v1`, `pedigree_ideas_v1`, `pedigree_sync_v1`, `pedigree_rolling_backups`); unregisters every service worker; deletes every Cache Storage entry; empties localStorage and sessionStorage key by key then `clear()`; removes every entry in the OPFS root (`/db`, `/backups`, `/cold`, `/tmp`).

What was cleared before the wipe: OPFS `/db/pedigree_master.sqlite` **360,448 B** with 4 animals, 4 photos, 3 tasks, 1 species profile and 1 workspace settings row; `/backups` with `vault-index.json` and three ZIP files (monthly empty, two manual) and the downloaded copy kept outside the browser; app screens with 4 animals / 3 tasks / 4 photos / Local Backups 6 Backup Copies. After the wipe and fresh app boot, OPFS held only a new empty `/db/pedigree_master.sqlite` **323,584 B** (0 animals, 0 photos, 0 tasks, 11 default species profiles, 1 workspace settings row); `/backups`, `/cold` and `/tmp` were gone. The fresh boot re-created new empty IndexedDB databases, caches `pedigree-manual-offline` and `workbox-precache-v2-http://127.0.0.1:3011/`, one service worker, 7 fresh localStorage boot keys (`pedigree_crash_ring_v1`, `pedigree.bootLog.v1`, `pedigree_session_heartbeat_v1`, `pedigree_last_known_good_ms_v1`, `pedigree.opfsCanaryLastRunMs.v1`, `pedigree_device_id_v1`, `pedigree.dbWriteEpoch.v1`) and 0 sessionStorage keys; none held a record or backup from before the wipe.

### Fresh open after the wipe — empty

Closed the browser context, reopened the same persistent profile and loaded `/`: `GETTING STARTED · STEP 1 OF 3`, farm name blank, 0 records. Body text contained no `Fire Drill` or `FD-10[1-4]`; OPFS contained only the fresh empty SQLite database (0 animals, 0 photos, 0 tasks); `/backups` did not exist. **The app brought nothing back. No defect here.**

### Counts before and after, table by table

From the storage database (`OPFS /db/pedigree_master.sqlite`, read as bytes from the page, queried with Python `sqlite3`) and from the app screens:

| Count / table | Before wipe (backup truth) | Fresh after wipe | After restore |
| --- | ---: | ---: | ---: |
| `animals` | 4 | 0 | 4 |
| `animal_photos` | 4 | 0 | 4 |
| `workspace_tasks` | 3 | 0 | 3 |
| `species_profiles` | 1 | 11 (defaults) | 1 |
| `workspace_settings` | 1 | 1 | 1 |
| `animal_reservations`, `breedings`, `cages`, `care_logs`, `client_contacts`, `feed_allocations`, `feed_batches`, `journal_entries`, `judge_assignments`, `judge_clubs`, `judge_expenses`, `ledger_entries`, `mileage_logs`, `processing_logs`, `shows`, `waitlist_entries`, `wool_harvests`, `youth_project_books` (18 tables) | 0 each | 0 each | 0 each |
| SQLite file size | 360,448 B | 323,584 B | 360,448 B |
| Herd Active / Archived | 4 / 0 | Getting Started | 4 / 0 |
| Herd Bucks / Does | 2 / 2 | Getting Started | 2 / 2 |
| Herd Adults / Juniors / Kits | 4 / 0 / 0 | Getting Started | 4 / 0 / 0 |
| Herd list count | 4 animals | Getting Started | 4 animals |
| Species | 1 (Rabbit) | 11 defaults | 1 (Rabbit) |
| Tasks heading | 2 open · 1 done (3 total) | 0 open · 0 done | 2 open · 1 done (3 total) |
| Import / Export summary | `4 animals · 0 breedings`; `1 species · 3 tasks`; `4 photos · 25.1 KB` | `0 animals · 0 breedings`; `1 species · 0 tasks`; `0 photos · 0 B` | `4 animals · 0 breedings`; `1 species · 3 tasks`; `4 photos · 25.1 KB` |
| Import / Export species line | `Rabbit (4 animals)` | `Rabbit (0 animals)` | `Rabbit (4 animals)` |
| Offloaded animals | `Offloaded animals (0)` | `0` | `Offloaded animals (0)` |
| Local Backups / Backup Copies | `6 Backup Copies` at wipe (3 local ZIPs + 3 rolling fallback) | 0 backups in OPFS; after onboarding a fresh monthly 0-animal copy | `5 Backup Copies` (3 local ZIPs + 2 rolling fallback; includes the empty pre-reset copy and monthly shown below) |
| OPFS `/backups` files | `vault-index.json` + monthly + 2 manual ZIPs | none | `vault-index.json` + empty pre-reset ZIP 1,810 B + monthly empty ZIP 1,814 B + manual ZIP 31,192 B |

`species_profiles` went 1 → 11 → 1 because the wiped fresh app boots with the app's 11 default species; restore replaced them with the backup's 1 Rabbit profile. Every record table came back to its exact baseline count.

### Restore — the refusal, and what had to be done to finish the drill

Onboarding after the wipe: Getting Started step 1 farm name `Shape 41 Restore Walk` → Continue → step 2 Rabbit kept → Continue → step 3 radio `Import my records` → `Finish and open Import` → `/import-export/`.

Pressing `Restore / Replace (.JSON / .ZIP)` and choosing the downloaded Backup Copy file produced no Backup check and changed nothing. The app's error was:

> `"backup-before.vault.zip" is a local backup. Restore it from Local Backups in Import/Export, not from this file picker. Nothing in your records was changed.`

That is the only restore door for a `.vault.zip`, and after a wipe Local Backups is empty; the Local Backups panel has only Download / Restore / Delete on entries already indexed in OPFS, with no file input or "Add Backup Copy" control. That dead end is the defect named below.

To complete the count comparison I wrote the exact downloaded bytes (same 31,192 B, same SHA-256) into the clean profile's OPFS `/backups/manual-vault-202612231348460-f95095.vault.zip`, removed the fresh `vault-index.json` so `readVaultIndex` self-healed from the folder, reloaded `/import-export/`, and used the app's Local Backups UI: `Local Backups (2)` listed `Manual Backup Copy · Local backup · v6 · 4 animals · 4 photos · 30.5 KB · Manual Backup Copy saved`; pressed its `Restore` → `Confirm Restore`. The app reported `Restored from local Backup Copy Dec 23, 2026, 1:54 PM` and restored the 4 animals / 4 photos / 3 tasks / 1 species profile. This OPFS placement is not a keeper path and nothing in the app was changed.

### What came back different

**Record counts and records:** nothing. All 23 database tables have the same counts before and after (5 non-zero tables listed above, 18 zero tables). Every record has the same id and every field has the same value:

- `animals`: 4 rows, missing 0, extra 0, **0 field differences** across all 49 columns of all 4 animals.
- `animal_photos`: 4 rows, missing 0, extra 0, **0 field differences** across all columns, including `stored_bytes`, `width`, `height`, `mime_type`, `original_file_name`, `is_primary`, `created_at` and the full `data_url` / `thumbnail_data_url` payload strings.
- `workspace_tasks`: 3 rows, missing 0, extra 0, **0 field differences**; each task kept its `linked_animal_id`, `linked_animal_name`, `due_date_iso`, `completed` and `updated_at`. Weigh Clover stayed open and linked to Clover; Trim Atlas nails stayed completed and linked to Atlas; Tidy app data stayed open with no animal.
- `species_profiles`: 1 row, **0 field differences**.
- `workspace_settings`: 1 row; only metadata differed: `lastBackupMeta` before present → absent after (replaced by `lastRestoreMeta` with `restoredAtIso 2026-12-23T13:54:58.828Z`), `backupReminderSnoozedUntilMs` key 0 → omitted, and `updated_at` `2026-12-23T13:48:46.106Z` → `2026-12-23T13:48:12.071Z`. Workspace name `Shape 41 Fire Drill Farm`, species, units, theme and all other settings were identical.

**Two animals field by field in full (all 49 columns each, 0 differences):**

| Field group | Fire Drill Atlas (FD-101) | Fire Drill Clover (FD-103) |
| --- | --- | --- |
| Identity | id `159e64a0-f828-4fe5-bccb-8e461e9748be`, tattoo `FD-101`, name `Fire Drill Atlas`, species `Rabbit` | id `6589ce96-18df-4d34-b624-bc173d718358`, tattoo `FD-103`, name `Fire Drill Clover`, species `Rabbit` |
| Breed / variety / sex / status | New Zealand / Red / Male / Active, archived 0, needs_attention 0, needs_fix_later 0 | New Zealand / Red / Female / Active, archived 0, needs_attention 0, needs_fix_later 0 |
| Dates / weight / owner | birth `2024-03-10`, weaned/cull/sold/deceased empty, weight_grams `4224`, owner `Shape 41 Fire Drill Farm`, ownership `Owned` | birth `2026-09-15`, weaned/cull/sold/deceased empty, weight_grams `1871`, owner `Shape 41 Fire Drill Farm`, ownership `Owned` |
| Parent links | sire_id empty, dam_id empty | sire_id `159e64a0-f828-4fe5-bccb-8e461e9748be` (Atlas), dam_id `15dd333e-5007-4d2b-8ee3-57880b77794f` (Briar) |
| Registration / show / sale / notes | all empty or 0, genotype `[]` | all empty or 0, genotype `[]` |
| Timestamps | created_at = updated_at `2026-12-23T13:46:36.820Z` | created_at = updated_at `2026-12-23T13:46:43.767Z` |
| Photo | `eb132092-5172-4b8e-b14c-ff268a7b918e`, `atlas.png`, WebP 640×480, 7,680 B stored, primary | `bbeb296a-00f1-4e0a-955c-dd8ab0c22208`, `clover.png`, WebP 640×480, 6,204 B stored, primary |
| Task link | Trim Fire Drill Atlas nails (completed) still points to Atlas id and name | Weigh Fire Drill Clover (open) still points to Clover id and name |

Photos did not go missing; parent links were not lost; dates, weights, statuses, names, ids, timestamps, task links and completed flags did not change.

### Defects and differences

1. **DEFECT — a downloaded Backup Copy cannot be restored after a wipe through the app's screens.** After the app's own factory wipe, `Restore / Replace (.JSON / .ZIP)` refuses the `.vault.zip` with `"<file>" is a local backup. Restore it from Local Backups in Import/Export, not from this file picker. Nothing in your records was changed.` Local Backups is empty after the wipe and has no control to load a downloaded `.vault.zip` back into `/backups`; it only lists/downloads/restores/deletes entries already in the OPFS vault index. A keeper who follows `Save a backup` → download → wipe (or browser data clear) → restore is stuck unless they hand-place the file in browser OPFS. The comparison above required that workaround.
   - Refusal thrown: `src/domain/workspaceBackupParsing.ts:173-177` (`'This file is a vault backup envelope. Restore it through the backup vault so its SHA-256 checksum is verified.'` at line 176); given wording at `src/components/hub/backupSentences.ts:128-132` (line 131).
   - 2A restore file input only: `src/components/hub/HubImportsPanel.tsx:398-417` (`Restore / Replace (.JSON / .ZIP)` at line 415).
   - Local Backups panel has no file input/import, only run-known OPFS entries: `src/components/UnifiedBackupVaultPanel.tsx:58, 120, 157-161, 372-460`; restore handler loads by OPFS key through `src/hooks/workspaceStore/useOpfsVaultActions.ts:170-223`; list reads `readVaultIndex` at `src/storage/opfsStorage.ts:251-258`; index self-heals from files only when `vault-index.json` is absent or unreadable at `src/storage/opfsNamespaceAndCanary.ts:253-340` (the workaround used).
2. **Backup Copies count is not a record table; observed difference only:** 6 Backup Copies at wipe → 0 after wipe → 5 after restore. The restore saved an empty `pre-reset-202612231354588-db3b93.vault.zip` (1,810 B, 0 animals) even though the workspace was empty, and the rolling fallback count was 2 instead of 3. The Local Backups notice says a Backup Copy is saved first "when there are records to save" (`src/components/UnifiedBackupVaultPanel.tsx:40-42`), while the save guard `src/hooks/workspaceStore/restoreOrchestrator.ts:124-127` calls `hasWorkspaceDataToProtect` (`src/domain/backupStatus.ts:240-241`), which counts the 11 default species profiles as workspace data. The same notice mismatch is recorded in `docs/agent/state/IMPORT-HUB-LOOK-2026-12-23.md`. No animal, photo, task or parent record was affected.

### Verdict on the done-when

**MET for the look job:** the counts and the device are named, the fresh-open-after-wipe check was empty, and every record table, record and field matched after restore. **The fire drill is not keeper-clean** because of defect 1: a keeper cannot restore a downloaded Backup Copy after a wipe through the app's screens, and the comparison needed an OPFS placement workaround. App code was not changed.

### Checks on the final branch tip

| Check | Exit | Result |
| --- | --- | --- |
| `npm run rules:load` | 0 | PASS |
| Browser walk | 0 | PASS: seed 4 animals / 4 photos / 2 tasks (+ Tidy task), Backup Copy 31,192 B, wipe, fresh open empty, restore workaround, every table and 49/49 fields on two animals compared, 0 app console or page errors |
| `npm run verify:gates` | 0 | PASS |
| `npm run verify:landing-tree` | 0 | PASS |
| `npm run verify:wire` | 0 | PASS |
| `git diff --check` | 0 | PASS |

## PART 2 — FOR AI / DEVELOPERS

- **Walk harness (scratch, not committed):** Playwright persistent Chromium profiles, `/tmp/s41-profile`; static Python server on `127.0.0.1:3011` serving `/tmp/serve41` copied from `dist/` built on `2f691052c`. Every record was created through visible controls: Herd `/herd/` `Add Rabbit` (Name, Ear Number, sex button, Breed, Variety, Birth month/day/year, Weight in lb+oz, Sire/Dam selects, photo file input); Tasks `/tasks/` `Add Task` (title, due date, category, priority, linked animal) → `Save Task`, then `Complete Trim Fire Drill Atlas nails`. No app state was injected for seeding. Tidy task came from the app when `/import-export/` first opened.
- **Backup baseline:** `Save a backup` on Herd then `Save Local Backup Now` in Import/Export; downloaded from Local Backups `Download manual-vault-202612231348460-f95095.vault.zip`; 31,192 B, SHA-256 `4b4957522bc5b0cc9c360209d6242a54584bc2ada10217f52def435ae9edc509`; one entry `vault-backup.json`; envelope schema 6, `vaultKind manual`, checksum `f44e99c53846eb11120aaeef565bdf653cda7eb74fac1c0f03503021ef1a1c9c`. Snapshot arrays: animals 4, animalPhotos 4, tasks 3, speciesProfiles 1; all other collections 0.
- **IDs:** animals: Atlas `159e64a0-f828-4fe5-bccb-8e461e9748be`, Briar `15dd333e-5007-4d2b-8ee3-57880b77794f`, Clover `6589ce96-18df-4d34-b624-bc173d718358`, Dune `13bc9cbf-3e77-48d2-bf24-73d7adab402a`. Photos: atlas `eb132092-5172-4b8e-b14c-ff268a7b918e` (stored 7,680 B), briar `96423bed-eec8-45d1-a64c-d70c2437e155` (6,720 B), clover `bbeb296a-00f1-4e0a-955c-dd8ab0c22208` (6,204 B), dune `933b81fd-edc1-49a8-997b-f63df95d93ba` (5,148 B). Tasks: Weigh Clover `e106bb03-dd53-4886-855a-e716873fd30d`, Tidy `34687e78-c075-43f1-930b-4e4c432d1eb0`, Trim Atlas nails `dbc9b55f-9e4d-4daf-b7a8-aea96ab02975`.
- **Wipe evidence:** Settings `/settings/` factory reset; status text seen `The app is reset.` and reload to `GETTING STARTED · STEP 1 OF 3`. OPFS after fresh reopen: only `db/pedigree_master.sqlite` 323,584 B; DB counts: all record tables 0, `species_profiles` 11, `workspace_settings` 1. Fresh boot re-created IDB names (`pedigree_diagnostics_v1`, `pedigree_local_db`, `pedigree_rolling_backups`, `pedigree_sync_v1`), caches, service worker and 7 localStorage boot keys; no pre-wipe record or backup file survived. No `/backups`, `/cold` or `/tmp` directory.
- **Restore attempts:** (1) getting-started import path → `/import-export/` → 2A `Restore / Replace (.JSON / .ZIP)` file chooser with `/tmp/s41/backup-before.vault.zip` → refusal sentence (vault envelope, thrown at `src/domain/workspaceBackupParsing.ts:176`, worded at `src/components/hub/backupSentences.ts:131`) and no database change (0 animals, 0 photos, 0 tasks). (2) workaround: wrote identical bytes to OPFS `/backups/manual-vault-202612231348460-f95095.vault.zip`, removed `vault-index.json` so `readVaultIndex` rebuilt from folder (`src/storage/opfsNamespaceAndCanary.ts:253-340`), reloaded `/import-export/`, `Local Backups (2)` listed the manual copy (4 animals, 4 photos, 30.5 KB), clicked row `Restore` → `Confirm Restore`; notice `Restored from local Backup Copy Dec 23, 2026, 1:54 PM`; pre-reset backup `pre-reset-202612231354588-db3b93.vault.zip` 1,810 B 0 animals created; OPFS DB 360,448 B after restore.
- **Comparison method:** baseline SQLite extracted from OPFS before wipe to `/tmp/s41/db-before.sqlite` and compared by table count and by row id, every column, against `/tmp/s41/db-after.sqlite` extracted after restore. All 23 tables equal count; animals 4/4 with 0 field diffs (49 columns), animal_photos 4/4 with 0 field diffs including full `data_url`/`thumbnail_data_url`, workspace_tasks 3/3 with 0 field diffs, species_profiles 1/1 with 0 field diffs; workspace_settings 1/1 with only `lastBackupMeta` removed/`lastRestoreMeta` added (`restoredAtIso 2026-12-23T13:54:58.828Z`), `backupReminderSnoozedUntilMs` 0 → absent and `updated_at` changed. Two animals Atlas (FD-101) and Clover (FD-103) compared across all 49 columns each: 0 differences. Post-restore screens: Herd `Active (4)`, `Archived (0)`, `Bucks (2)`, `Does (2)`, `Adults (4)`, 4 animals, Clover/Dune COI `2/14`; Tasks `2 open · 1 done`; Import/Export `4 animals · 0 breedings`, `1 species · 3 tasks`, `4 photos · 25.1 KB`, `Rabbit (4 animals)`.
- **Not touched:** no app source, test, gate, cap, ceiling, copy, `AGENTS.md`, `AskKim/Pedigree`, `docs/agent/known-red-tests.json` or deploy file. Scratch scripts, downloaded backup and DB copies lived under `/tmp/s41`, `/tmp/serve41` and `/tmp/s41-profile`; removed before commit.
