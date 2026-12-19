SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Tab close in the middle of a write — state — 2026-12-19

**Last-Edited Timestamp:** 2026-12-19
**Job:** idle-work job 30 from `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`, from Bea, 2026-12-19 03:34 CST. Shape 30: "Close the tab during a save, an import and a backup, then reopen. Done when each opens in either the old state or the new one, and the file says which."
**Chat / branch:** Freebuff chat, branch `freebuff/61d61a3395ed8dab67342250`.
**Base:** fresh `origin/main` at `2ef824cf382bee33bb23aad43ebac6096437876d` (`2ef824cf3`) when fetched. The docs commit was fast-forwarded onto `036b2eaf93fde415512c37bc90cdc4f79218bb70` (`036b2eaf9`) before writing; the commits between the two touched docs only. The build walked is `2ef824cf3`.
**Build walked:** `npm run build` on `2ef824cf3`, exit 0; keeper build (`dev: false`); `dist/build.json` = `entry assets/index-C-pFy9vD.js`, `appVersion 0.1.0-alpha.3`, `builtAt 2026-12-19T09:35:57.658Z`, `commit 2ef824cf`, `dev false`; `verify:chunks` PASS at 107 chunks / 628 static edges, precache 127 entries / 4589 KiB.

## PART 1 — FOR HUMANS

All clean early cuts reopened in the old state. All clean late cuts reopened in the new state. One forced renderer crash reopened in the old state. One real defect was found: an early tab close can move the workspace to an older copy than the state before that save, and lose a record saved a moment earlier. The defect is recorded below as `TAB-CLOSE-STALE-FALLBACK-1`, open, with its repro. No app code or test changed.

### Build and method

| Item | Value |
| --- | --- |
| Server | local Python SPA server on port 3023 serving the repo `dist/`; cloud preview host `https://pv-61d61a3395ed-agent37-dc2b25ae-b2e5-47d3-a5bc-4059a9e17298.freebuff.site/` |
| Browser | cloud preview browser (Playwright), Chrome/158 user agent (`Windows NT 10.0; Win64; x64`), viewport 390 × 844. Not a phone or installed PWA. |
| Storage lane seen | OPFS `db/pedigree_master.sqlite`; OPFS `/db` held only that file in the checks below |
| Sample workspace | Rabbit sample seed: workspace `My Workspace`, 293 animals (11 active, 282 archived), 1 species profile, 8 care logs, 3 breedings, 7 tasks, 1 photo, 13 cages, 2 shows, 1 settings row; OPFS DB 528,384 B |
| Small workspace | `Hollow Oak Rabbitry` (breeder `Hollis Oak`), built as a small backup JSON and restored with the real `Restore / Replace` route: 4 animals (Juniper `HOR-101` 4300 g, Bramble `HOR-102` 4500 g, Clover `HOR-201` 3250 g, Ash `HOR-202` 3180 g), 1 species profile, 2 care logs, 1 breeding, 1 task, 0 photos, 4 cages, 0 shows, 1 settings row; OPFS DB 315,392 B |
| Reset between pairs | Before each early/late pair, the workspace was restored from its baseline backup through `Restore / Replace`, then left 1.8 s. This made the IndexedDB fallback copy match the baseline before the pair. |
| Cut points | A small browser-side wrapper logged OPFS `createWritable`, `write` and `close` events. For **early** cuts the wrapper held 800 ms at the first `opfs-write:start` for `pedigree_master.sqlite` (or the backup export temp file), then the tab was closed. For **late** cuts the wrapper held 800 ms after `opfs-close:end` for the committed file, then the tab was closed. For the backup early cut the tab closed during the `export-*.json` temp-file stream; for the backup late cut the tab closed after the JSON blob and download click, after the settings write for `lastBackupMeta` committed. No app code was changed. |
| Reopen | A new page at `/herd/` or `/import-export/` after a 1.2 s pause. Each result below was read from the OPFS SQLite file with sql.js after reopen, and from visible buttons/text. |

Old state means the state before that action. New state means the state after that action. For a backup, the workspace records do not change; old state means no new backup record (`lastBackupMeta` null), new state means the backup record is present.

### Case results — demo/sample workspace

Counts before every sample case were: animals 293 (11 active, 282 archived), species 1, careLogs 8, breedings 3, tasks 7, photos 1, cages 13, shows 2, settings 1.

| Case and cut | Exact record being written | Counts and record after reopen | Reopen state |
| --- | --- | --- | --- |
| Animal edit — early | `seed-rabbit-sire` (`NZR-201`), Name `Copper Creek Firestorm` → `Copper Creek Firestorm TC-EDIT-EARLY` | Counts unchanged (animals 293, careLogs 8, breedings 3, tasks 7, photos 1, cages 13, shows 2); target `Copper Creek Firestorm`, `weight_grams` 4650, `updated_at` `2026-12-19T09:39:13.958Z`; Herd button `Open Copper Creek Firestorm`; no new name | **Old** (fallback recovery `initializeRecoverMissingSqlite` ran; fallback copy matched baseline) |
| Animal edit — late | Same animal, Name → `Copper Creek Firestorm TC-EDIT-LATE` | Counts unchanged; target `Copper Creek Firestorm TC-EDIT-LATE`, `weight_grams` 4649, `updated_at` `2026-12-19T09:57:56.266Z`; Herd button `Open Copper Creek Firestorm TC-EDIT-LATE` | **New** |
| Weigh-in — early | `seed-rabbit-sire` Weight Check `TabClose weigh-in EARLY`, Weight `11.02` lb, new care log would be added and animal weight raised | Counts unchanged (careLogs 8); target `Copper Creek Firestorm`, 4650 g; only existing Firestorm care log `seed-rabbit-care-8` (`Pre-Show Weight Check`, 4650 g); journal `Weights & Care Journal (1 entry)`; no new summary | **Old** (fallback recovery ran) |
| Weigh-in — late | Same animal Weight Check `TabClose weigh-in LATE` | careLogs 8 → 9; target weight 4650 → 5046 g, `updated_at` `2026-12-19T09:58:59.556Z`; new log id `ca331d30-7cde-4db9-b69b-aa8129987432`, animal `seed-rabbit-sire`, type `Weight Check`, title `TabClose weigh-in LATE`, `weight_grams` 5046, `date_iso` `2026-12-19`; journal `Weights & Care Journal (2 entries)`; other counts unchanged | **New** |
| CSV import — early | `fb30-temp/sample-import.csv`: 2 Rabbit rows, tattoos `TC-IMP-1` `TabClose Import One` (Doe) and `TC-IMP-2` `TabClose Import Two` (Buck) | Counts unchanged: animals 293 (11 active, 282 archived), careLogs 8, breedings 3, tasks 7, photos 1, cages 13, shows 2; no `TC-IMP%` animal rows | **Old** (fallback recovery ran) |
| CSV import — late | Same 2 rows; sample Rabbit records replaced | animals 293 → 2 (2 active, 0 archived), careLogs 8 → 0, breedings 3 → 0, tasks 7 → 0, photos 1 → 0, cages 13 → 0, shows 2 → 0, species 1, settings 1; new rows: `univ-rabbit-7hdsrp` `TabClose Import One` `TC-IMP-1` Female New Zealand Red, DOB `2026-06-01`, 1814 g, Active, `created_at` `2026-12-19T09:59:45.495Z`, `updated_at` `2026-12-19T09:40:00.000Z`; `univ-rabbit-6nezos` `TabClose Import Two` `TC-IMP-2` Male, same breed/variety/DOB/weight/status/timestamps | **New** |
| Backup — early | `Timestamped Full Backup (.JSON)` export temp file `export-mxu8xii8-6863a979.json`; first chunk 66,202 B | Counts unchanged; `lastBackupMeta` null; no blob or download click happened in the log; OPFS `/tmp` empty after reopen | **Old** (no new backup record) |
| Backup — late | Same backup action; blob and `pedigree-full-backup-2026-12-19-050028.json` download; settings write for `lastBackupMeta` | Counts unchanged; `lastBackupMeta` = `{exportedAtIso 2026-12-19T10:00:29.643Z, format json, fileName pedigree-full-backup-2026-12-19-050028.json, contentFingerprint 8380767ad33a1eae}` | **New** (backup record present) |
| Forced crash — renderer crash at first `opfs-write:start` | Same animal edit, Name → `Copper Creek Firestorm TC-CRASH`; `Page.crash` through CDP, no unload | Counts unchanged (animals 293, careLogs 8, breedings 3, tasks 7, photos 1, cages 13, shows 2); target `Copper Creek Firestorm`, 4650 g, original timestamp; Herd button old name; no `initializeRecoverMissingSqlite` commit (epoch reason stayed `replaceSnapshot`) | **Old** |

### Case results — small real-looking workspace

Baseline counts before every small case were: animals 4 (4 active, 0 archived), species 1, careLogs 2, breedings 1, tasks 1, photos 0, cages 4, shows 0, settings 1.

| Case and cut | Exact record being written | Counts and record after reopen | Reopen state |
| --- | --- | --- | --- |
| Animal edit — early | `hor-animal-juniper` (`HOR-101`), Name `Hollow Oak Juniper` → `Hollow Oak Juniper TC-EDIT-EARLY` | Counts unchanged (animals 4, careLogs 2, breedings 1, tasks 1, cages 4); target `Hollow Oak Juniper`, `weight_grams` 4300, `updated_at` `2026-12-18T15:00:00.000Z`; Herd button old name | **Old** (fallback recovery ran) |
| Animal edit — late | Same animal, Name → `Hollow Oak Juniper TC-EDIT-LATE` | Counts unchanged; target `Hollow Oak Juniper TC-EDIT-LATE`, `weight_grams` 4309, `updated_at` `2026-12-19T10:04:25.485Z`; Herd button `Open Hollow Oak Juniper TC-EDIT-LATE` | **New** |
| Weigh-in — early | `hor-animal-juniper` Weight Check `Small weigh-in EARLY`, Weight `10.04` lb | Counts unchanged (careLogs 2); target `Hollow Oak Juniper`, 4300 g; only existing Juniper care log `hor-care-1` (`December weigh-in`, 4300 g, `2026-12-10`); journal `Weights & Care Journal (1 entry)`; no new summary | **Old** (fallback recovery ran) |
| Weigh-in — late | Same animal Weight Check `Small weigh-in LATE` | careLogs 2 → 3; target weight 4300 → 4649 g, `updated_at` `2026-12-19T10:05:11.555Z`; new log id `b46f1dd2-e2e3-4bbf-a211-684043f7355b`, animal `hor-animal-juniper`, type `Weight Check`, title `Small weigh-in LATE`, `weight_grams` 4649, `date_iso` `2026-12-19`; journal `Weights & Care Journal (2 entries)`; other counts unchanged | **New** |
| CSV import — early | `fb30-temp/small-import.csv`: 2 Rabbit rows, tattoos `HOR-301` `Hollow Oak Fern` (Doe) and `HOR-302` `Hollow Oak Flint` (Buck) | Counts unchanged (animals 4, careLogs 2, breedings 1, tasks 1, cages 4); no `HOR-301` or `HOR-302` animal rows | **Old** (fallback recovery ran) |
| CSV import — late | Same 2 rows; merged into the 4-animal small herd | animals 4 → 6 (6 active, 0 archived), other counts unchanged (careLogs 2, breedings 1, tasks 1, photos 0, cages 4, shows 0, species 1, settings 1); new rows: `univ-rabbit-1axu0rl` `Hollow Oak Fern` `HOR-301` Female New Zealand Red, DOB `2026-09-01`, 1588 g, Active, `created_at` `2026-12-19T10:06:03.563Z`, `updated_at` `2026-12-18T15:00:00.000Z`; `univ-rabbit-1a3v7oo` `Hollow Oak Flint` `HOR-302` Male, same breed/variety/DOB/weight/status/timestamps | **New** |
| Backup — early | `Timestamped Full Backup (.JSON)` export temp file `export-mxu95m74-2b520aed.json`; first chunk 14,555 B | Counts unchanged (animals 4, careLogs 2, breedings 1, tasks 1, cages 4); `lastBackupMeta` null; OPFS `/tmp` empty after reopen | **Old** (no new backup record) |
| Backup — late | Same backup action; blob and `pedigree-full-backup-2026-12-19-050646.json`; settings write for `lastBackupMeta` | Counts unchanged; `lastBackupMeta` = `{exportedAtIso 2026-12-19T10:06:47.784Z, format json, fileName pedigree-full-backup-2026-12-19-050646.json, contentFingerprint df15e9d25d5a3c1e}` | **New** (backup record present) |
| Forced crash — renderer crash at first `opfs-write:start` | Same animal edit, Name → `Hollow Oak Juniper TC-CRASH`; `Page.crash` through CDP, no unload | Counts unchanged (animals 4, careLogs 2, breedings 1, tasks 1, cages 4); target `Hollow Oak Juniper`, 4300 g, original timestamp; Herd button old name; epoch reason stayed `replaceSnapshot` | **Old** |

### Defect row

| Id | Severity | Status | Failing check |
| --- | --- | --- | --- |
| `TAB-CLOSE-STALE-FALLBACK-1` | High | **Open** | After a tab closes early in a save, reopen must show the state before that save (the old state) or the state after it (the new state). This repro reopened in an older state than both and lost record A. |

**Repro (small workspace, clean start):**

1. Restore the small baseline (4 animals; `Hollow Oak Juniper` `HOR-101`, 4300 g, `updated_at` `2026-12-18T15:00:00.000Z`).
2. Open `/herd/`, open `Hollow Oak Juniper` → `Edit`, change Name to `Hollow Oak Juniper TC-D1`, press `Save Rabbit`, and close the tab late (after `opfs-close:end`). Reopen `/herd/`: state is **A** = `Hollow Oak Juniper TC-D1`, `HOR-101`, `weight_grams` 4309, `updated_at` `2026-12-19T10:17:53.461Z`; Herd button `Open Hollow Oak Juniper TC-D1`; counts 4 animals, 2 care logs, 1 breeding, 1 task, 4 cages.
3. Without restoring, open `/herd/`, open `Hollow Oak Juniper TC-D1` → `Edit`, change Name to `Hollow Oak Juniper TC-D2`, press `Save Rabbit`, and close the tab early (at the first `opfs-write:start` for `pedigree_master.sqlite`, before the first bytes are written).
4. Reopen `/herd/`: the app shows **`Hollow Oak Juniper`**, `HOR-101`, `weight_grams` 4300, `updated_at` `2026-12-18T15:00:00.000Z`, Herd button `Open Hollow Oak Juniper`. This is the baseline, not old state A and not new state B (`Hollow Oak Juniper TC-D2`). The edit saved in step 2 is lost. The write epoch reason is `initializeRecoverMissingSqlite`, and the boot log records a normal boot.

**What happens:** the early tab close runs page lifecycle cleanup while the OPFS writable stream is open. The writable stream closes before its first write. On the next boot the OPFS primary is missing or empty, so `WebSqliteAdapter` runs `initializeRecoverMissingSqlite` and restores the IndexedDB JSON fallback mirror (`pedigree_fallback_json`). That mirror was last refreshed at the small-baseline restore, not at save A, because the late close in step 2 ended the tab before the post-commit mirror code ran. The app therefore restores an older workspace and loses the committed record A.

**Why this was not fixed here:** the fix touches the database write owner and the freshness of the recovery mirror. It needs a storage design choice and red-first tests, not a small docs-job edit. No source or test file changed; the defect row stays open for a follow-up job that names the fix.

### What this environment could not do

- **Not a real phone app kill.** The cloud preview browser ran headless Chromium at 390 × 844 on a Linux host. It is not an installed PWA, iPhone, Android app, Windows shell or Tauri wrapper. Killing a real phone app or pulling phone power was not possible.
- **Forced crash used CDP `Page.crash`, not closing the shared browser context.** Closing the chat's shared cloud browser context would drop the preview session. `Page.crash` kills the page renderer without unload, which is the closest available forced crash; it does not test OS process kill or mobile OS tab suspension.
- **No real user tab close through the browser UI.** The tab was closed with Playwright `page.close({runBeforeUnload:false})` after the logged cut point. The harness held the write open 800 ms to make each cut point stable; real close timing varies.
- **No real OS Downloads folder check.** The backup blob was captured in the page to prove the backup export reached the download step. The browser download file on disk and the phone Files path were not opened.
- **Not tested:** Firefox, Safari, Windows desktop build, encrypted backups, `.ZIP` or `.SQLITE` restore, CSV import through an external platform importer, native OS file pickers, real photos, or a hard power cut.
- **No source or test check was needed** because only docs changed. The keeper build was built and served on `2ef824cf3`.

### Files changed

- Added `docs/agent/state/tab-close-mid-write-2026-12-19.md`.
- Added one row to `docs/README.md` and one row to `docs/agent/README.md`.
- Appended one wire entry to `docs/agent/team/wire/chats.md` and regenerated `docs/agent/team/wire/INDEX.md`.
- No file under `src/`, no test, gate, ceiling, budget, `release.yml`, live deploy, master prompt or `AskKim/Pedigree` was touched.

### Housekeeping

- Removed the temporary `fb30-temp/` folder with harness scripts, baseline backups, CSV inputs and trial result files; removed `/tmp/fb30-serve.py`, `/tmp/fb30-serve.log` and `/tmp/fb30-serve.pid`; stopped the local server PID on port 3023; deleted the ignored `dist/` build output; closed temporary preview pages.
- Kept the chat branch `freebuff/61d61a3395ed8dab67342250` with this docs commit. No local queue branch or worktree was created; the Merge Train queue branch is remote-only and is removed by the train after merge.
- Kept only the committed state page, the two README rows, the wire entry and its generated `INDEX.md`.

## PART 2 — FOR AI / DEVELOPERS

- **Build stamp:** `dist/build.json` = `{"entry":"assets/index-C-pFy9vD.js","appVersion":"0.1.0-alpha.3","builtAt":"2026-12-19T09:35:57.658Z","commit":"2ef824cf","dev":false}`. `npm run verify:chunks` on the built tree: PASS, 107 chunks / 628 static edges / 0 cycles, largest code chunk 371 KiB, precache 127 entries / 4589 KiB, boot 25 chunks / 1213 KiB.
- **Browser harness:** Playwright page from the cloud preview browser, viewport 390 × 844, `page.addInitScript` wrapped `FileSystemFileHandle.prototype.createWritable`, the returned writable stream's `write`/`close`/`abort`, `URL.createObjectURL`, `HTMLAnchorElement.prototype.click` and `IDBObjectStore.prototype.put`. It logged `opfs-createWritable:*`, `opfs-write:*`, `opfs-close:*`, `blob:create`, `anchor:click` and `idb-put` to `window.__fb30.log`. The 800 ms holds are test-harness timing, not app code.
- **OPFS and DB reads:** after each reopen a fresh page read OPFS `/db` through `navigator.storage.getDirectory()` and the SQLite bytes were queried with sql.js. Every clean early edit/weigh-in/import trial reopened with epoch reason `initializeRecoverMissingSqlite` and OPFS primary present again at the baseline state; clean late cuts reopened with `replaceSnapshot` in localStorage and the new rows in the primary; backup early/late had no database write at cut time (epoch reason stayed `replaceSnapshot`), and late backup's settings write committed `lastBackupMeta` in OPFS SQLite before the tab closed.
- **Sample baseline backup:** `/herd/` and `/import-export/` sample Rabbit seed (`My Workspace`); full JSON baseline was exported before the trials and restored through `Restore / Replace` for each pair. Baseline counts: `animals` 293, non-archived (UI Active) 11, archived 282, `species_profiles` 1, `care_logs` 8, `breedings` 3, `workspace_tasks` 7, `animal_photos` 1, `cages` 13, `shows` 2, `workspace_settings` 1. Early/late edit results both had `animals` 293; the sample baseline archive split was 11 active / 282 archived (SQL `archived = 0` gives 11, `archived = 1` gives 282; Active status rows are 7, Junior rows 4, Retired rows 282).
- **CSV import details:** both workspaces used the real `Import Herd (.CSV)` hidden file input and the review button `Merge 2 Animals Into This App`. Sample import replaced the sample Rabbit rows because sample purge removed 327 sample Rabbit records; late result was 2 imported animals and 0 care logs/breedings/tasks/photos/cages/shows. Small import merged 2 rows into the 4 owned animals (no sample rows to purge); late result was 6 animals with the 4 original ids still present. Import ids are generated `univ-rabbit-*`; exact ids and timestamps are in the table above.
- **Defect mechanism details:** `src/storage/databaseStore.ts` `writeDatabaseBytesNow` reads `previous` before `writeFileToOpfsDir(..., { keepPrevious: true })`, but `keepPrevious` only copies `${fileName}.previous` in the sync-handle fallback path (`src/engine/storage/opfsStream.ts` `writeFileToOpfsDir`, lines 643–656). On Chrome/OPFS `createWritable` path, no `.previous` exists. On pagehide, `releaseActiveOpfsHandles` closes the open writable before its first write; next boot sees an empty/missing primary, `readDatabaseBytes` returns that empty value, `WebSqliteAdapter.initialize` enters the `else` branch (`savedBytes` falsy/empty) and `initializeRecoverMissingSqlite` restores `findRecoveredBackupSnapshot()` (the IndexedDB JSON fallback mirror or rolling snapshot). The mirror is written only after commit in the rolling-mirror block of `persistToDiskLocked` and was stale after the late-close save A. The clean early trials passed only because the preceding `restoreBaseline` had refreshed the mirror to the same old state. Forced `Page.crash` does not run pagehide cleanup, so the primary stayed intact and no recovery commit appeared.
- **Checks and landing:** `npm run build` PASS on `2ef824cf3`; `npm run verify:chunks` PASS. Docs checks before landing: `npm run audit:docs -- --check`, `npm run verify:readmes`, `npm run verify:wire`, `npm run verify:wire-index`, `npm run verify:landing-tree`; results in the chat reply. Docs-only change; no unit test, tsc, gates or coverage rerun needed. Landed through the Merge Train from `freebuff/61d61a3395ed8dab67342250`; chat branch kept.
