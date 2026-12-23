SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Interrupted migration — idle shape 38 walk (2026-12-23)

**Job:** look job, `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md` shape 38: "Kill the app during a database migration, then reopen. Done when it either finishes or falls back, and a keeper can tell which." No work order opened; no plan claimed.
**Base:** fresh `AskKim/A3-5` `origin/main` `f755ec88c` (branch `freebuff/34633767ad918e1ce28feee4`). Docs only: no app source, test, gate, ceiling, prompt, `AGENTS.md` or `AskKim/Pedigree` change. No fix built.
**Build stamp:** fresh `origin/main` `f755ec88c`, base `/`, keeper build; `npm run build` gave `dist/build.json` `entry: assets/index-BVmT01g3.js`, `appVersion: 0.1.0-alpha.4`, `builtAt: 2026-12-23T08:38:18.300Z`, `commit: f755ec88`, `dev: false`; PWA precache 126 entries / 4652.95 KiB.
**Browser and server:** headless Chromium (Playwright build 1255), persistent browser profile per run, viewport 1280 × 900; loopback static server on `127.0.0.1:3018` serving `dist` and a blank same-origin `/__blank` page for reading OPFS before app boot; service workers blocked. "Kill" means SIGKILL of every Chromium process whose command line names that profile's `--user-data-dir`, then relaunch the same profile.
**Workspace:** `Migration Walk Farm`, 3 animals and 3 photos: Amber, Bramble and Cedar, each added through `Add Rabbit` with one optimized photo. The current app wrote the v19 database (335,872 B, sha256 `c1d4e7d2…`, 3 animals, 3 photos, 0 care logs, 1 species). For these runs the database file was down-stamped to v18 by dropping `animals.deleted_at_iso` and setting `PRAGMA user_version = 18` in Node `sql.js`: 335,872 B, sha256 `72ad22cd282b9c1f320757cde28fb02330102b8fd209ae4f80134cabd241aad6`, `userVersion: 18`, `hasDeletedAtIso: false`, 3 animals, 3 photos, 0 care logs, 1 species. Baseline OPFS had `/backups/vault-index.json` (595 B) and one monthly backup (6,122 B). Each run started from a fresh copy of that profile.

## PART 1 — FOR HUMANS

**Done-when verdict (shape 38): NOT MET.** The migration either finishes or falls back, and no record or photo was lost in any run. The keeper can tell a **fallback** because Run C showed the banner `The main database could not be read, so the app used a saved copy. Review edits and download a backup.` with `Open Recovery & Backups`. The keeper **cannot tell that an interrupted migration finished**: Run A and Run B both reopened quietly with no banner, toast, dialog or upgrade message. The only visible trace was a `Pre-Upgrade Backup Copy` entry in Import/Export → Local Backups, and repeated full page loads before the first save added another one each time. That silent finish is the finding.

### Which migration, and the exact step that writes the image and flips the version

The app has two different migrations. They are easy to confuse because `src/storage/databaseStore.ts` has a migration around line 195, but it does not touch the schema version.

1. **SQLite schema migration (walked here).** `SQLITE_SCHEMA_VERSION` is `19` (`src/storage/webSqliteSchema.ts:17`). The current version is read by `readSqliteUserVersion` (`webSqliteSchema.ts:246`), called in `WebSqliteAdapter.initializeLocked` at `src/storage/webSqliteAdapter.ts:566`. When `prevSchemaVer < 19` it first saves a pre-upgrade OPFS backup (`webSqliteAdapter.ts:577-585`), then calls `applySchemaMigrations(this.db)` at `webSqliteAdapter.ts:592`. That function starts a transaction (`webSqliteSchema.ts:174`), runs the table DDL and `ALTER TABLE … ADD COLUMN` ladder, and **flips the version inside the WASM SQLite database** at `webSqliteSchema.ts:230` (`PRAGMA user_version = 19;`) followed by `COMMIT` at `:231`. **No on-disk image is written at that point.** The migrated database stays in memory; the new image is written only on the next save: `persistToDiskLocked` (`webSqliteAdapter.ts:782`) calls `this.db.export()` at `:824` and `writeDatabaseBytes(bytes, …)` at `:828`; `writeDatabaseBytes` calls `writeFileToOpfsDir(dir, 'pedigree_master.sqlite', bytes, { keepPrevious: true })` at `src/storage/databaseStore.ts:369`. On Chromium, `createWritable` writes the new bytes to `/db/pedigree_master.sqlite.crswap` and only swaps it over the old file at `close()` (`writeFileToOpfsDir` is `packages/engine/src/engine/storage/opfsStream.ts:674`).
2. **IndexedDB → OPFS `/db` copy (read from code, not walked).** `migrateOnceNow` (`src/storage/databaseStore.ts:203`) copies the old IndexedDB image into OPFS: it writes `/db/pedigree_master.sqlite` at `databaseStore.ts:215`, reads it back and compares byte-for-byte at `:216`, then writes the marker `migration.json` at `:221-225`. It does **not** read or change SQLite `user_version`. Its kill behavior from code: killed before the copy is committed → no primary file and no marker, so the next open retries from the old IndexedDB copy, which is kept; killed after the complete primary exists but before the marker → line `:209` sees the primary file and returns `already-migrated`, leaves the marker unwritten, and opens the copied database. No keeper message is shown for its outcome: `webSqliteAdapter.ts:537` awaits `openDatabaseStore().catch(() => null)` and ignores the `migration` field. This path runs only for a device moving from the old IndexedDB lane; it was not walked here.

### Run A — kill before the version flips

| Step | What happened | What the keeper sees |
| --- | --- | --- |
| Start | Fresh profile copy with v18 database (335,872 B, sha `72ad22cd…`, 3 animals, 3 photos; 0 care logs; 1 species). Booted `/` with a CDP breakpoint before `PRAGMA user_version = 19;` in `assets/storage-sqlite-COyzyOfs.js` (line 650, 0-based 649 / column 25099). | Normal boot. |
| Paused mid-transaction | At the pause, the in-memory database had `userVersion: 18`, `animals.deleted_at_iso` already added, 3 animals and 3 photos. The pre-upgrade backup had already been written: `/backups/pre-upgrade-202612230843398-062310.vault.zip` (4,528 B, 3 animals, 3 photos, note `Automatic pre-upgrade snapshot (SQLite schema v18 → v19)`); `vault-index.json` was 1,209 B. The database file on disk was still **v18, 335,872 B, byte-identical sha `72ad22cd…`**; no `.crswap`. | Data still on screen before kill. |
| Kill | SIGKILLed the browser process (pid 9127) while paused, before the version statement ran. | App stops. |
| Reopen before app boot | Same profile, blank page: database still **v18, sha `72ad22cd…`, 3 animals, 3 photos**; the pre-upgrade backup and monthly backup were still there; no banner or dialog. | Nothing yet. |
| Reopen app | `/` loaded Home normally: no recovery banner, no dialog, no migration message. Herd showed `Active (3)`: Amber, Bramble, Cedar. | Home and Herd look like a normal open. |
| Repeated load | The migration ran again in memory; the on-disk database still stayed **v18, sha `72ad22cd…`** after boot. Full page loads before any save each wrote another pre-upgrade backup: three `pre-upgrade-*` files appeared after boot, Hub and the final save (4,528 / 4,525 / 4,525 B), all 3 animals and 3 photos, all with the v18 → v19 note. Import/Export → Local Backups showed `Pre-Upgrade Backup Copy` entries; Home and Herd showed no message. | Only a keeper who opens Local Backups sees the pre-upgrade copies; no message says the migration was interrupted or finished. |
| First save | Pressed `Remind me in 24 hours`. The database then wrote **v19**, 335,872 B, sha `fc79c7b94d34c4524fff2d59ba52fb0be891fc0b422f947d0a53efdf18647fe8`, `userVersion: 19`, `hasDeletedAtIso: true`, 3 animals, 3 photos, 0 care logs, 1 species. A reload showed `Active (3)` with no banner and no new pre-upgrade copy. | Finish is quiet; only the earlier Hub entries remain. |

**Counts:** before 3 animals / 3 photos / 0 care logs / 1 species; after reopen and after save 3 / 3 / 0 / 1. Nothing lost.

### Run B — kill after the new image is written, before the old image is gone

| Step | What happened | What the keeper sees |
| --- | --- | --- |
| Start | Fresh v18 profile copy (same 335,872 B, sha `72ad22cd…`, 3 animals, 3 photos). Booted `/`; migration ran in memory; Herd showed `Active (3)`. The database file on disk was still v18; one pre-upgrade backup `pre-upgrade-202612230844440-18ea70.vault.zip` existed. | Normal open. |
| Save held at close | Set a test OPFS hook to hold `close()` on `/db/pedigree_master.sqlite`, then pressed `Remind me in 24 hours`. The save had exported the migrated database and written it to `/db/pedigree_master.sqlite.crswap`: **new image 335,872 B, sha `0967c6ac…`, v19, `hasDeletedAtIso: true`, 3 animals, 3 photos**. The old `/db/pedigree_master.sqlite` was still the **v18 image, sha `72ad22cd…`, 3 animals, 3 photos**; there was no `.previous`. | Save in progress before close. |
| Kill | SIGKILLed the browser process (pid 9414) while the new v19 image was in `.crswap` and the old v18 image was still the primary file. | App stops. |
| Reopen before boot | Both files were still present: primary `/db/pedigree_master.sqlite` **v18, sha `72ad22cd…`**; `/db/pedigree_master.sqlite.crswap` **v19, sha `0967c6ac…`**; no banner or dialog. | Nothing yet. |
| Reopen app | Home loaded normally; no banner, no dialog, no migration message. Herd showed `Active (3)`: Amber, Bramble, Cedar. The app read the old v18 primary, ran the migration again in memory, and left the disk primary at **v18, sha `72ad22cd…`** after boot. Another pre-upgrade backup was added on boot, and another on the full page load to Import/Export (three `pre-upgrade-*` copies by the next save). The stale v19 `.crswap` stayed in `/db`. | Home/Herd look normal; no message. |
| First save after reopen | Pressed `Remind me in 24 hours` with no hold. The primary became **v19, 335,872 B, sha `cfb17ce4842ad393c4127b2840c6ed0594b79ca544ba4778b34d7e9af2ae4f1e`**, `userVersion: 19`, `hasDeletedAtIso: true`, 3 animals, 3 photos, 0 care logs, 1 species. The stale `.crswap` (335,872 B) was still present; after reload Herd showed `Active (3)` and no banner. | Quiet finish; stale swap file remains in browser storage. |

**Counts:** before 3 animals / 3 photos / 0 care logs / 1 species; after reopen and after save 3 / 3 / 0 / 1. The killed save did not commit; no record or photo was lost.

### Run C — blocked migration (fallback contrast)

To see what a real fallback looks like, a fresh profile started from a v18 database with the index `idx_animal_photos_animal_id` replaced by a table of the same name, so `CREATE INDEX IF NOT EXISTS` throws during `applySchemaMigrations`. This run was not a kill; the migration itself failed.

- Home and Herd showed the banner `The main database could not be read, so the app used a saved copy. Review edits and download a backup.` with `Open Recovery & Backups` and `Dismiss`; no dialog.
- Herd showed `Active (3)`: Amber, Bramble, Cedar.
- The database was rebuilt as **v19, 327,680 B, sha `ea6e871bda5f0bf2171341613de017d6e4725c3b517d7f67d993d35a6e42ce9a`**, `hasDeletedAtIso: true`, 3 animals, 3 photos, 0 care logs, 1 species.
- `/backups` held `recovery-pre-reset-202612230846128-014019.vault.zip` (4,549 B; note `Auto-dumped before reset (pedigree_local_db): there is already a table named idx_animal_photos_animal_id`) and `pre-upgrade-202612230846127-8a0da6.vault.zip` (4,525 B). Import/Export → Local Backups showed `Recovery Backup Copy` and `Pre-Upgrade Backup Copy`.

**Keeper can tell this case:** yes, the banner names the saved-copy fallback and the button opens Recovery & Backups.

### What the keeper sees

| Run | Outcome | Visible message on reopen | Keeper can tell which? |
| --- | --- | --- | --- |
| A — kill before version flip | Migration finishes in memory; disk stays v18 until the first save | None; only `Pre-Upgrade Backup Copy` entries in Hub → Local Backups | **No** — a quiet finish looks like a normal open |
| B — kill after new image written, before old gone | Migration finishes in memory from the old v18 primary; stale v19 `.crswap` left behind | None; only repeated `Pre-Upgrade Backup Copy` entries in Hub → Local Backups | **No** — a quiet finish looks like a normal open; stale swap is invisible |
| C — migration failure | Falls back to a saved copy and rebuilds v19 | `The main database could not be read, so the app used a saved copy. Review edits and download a backup.` + `Open Recovery & Backups` | **Yes** |

**The finding:** an interrupted schema migration finishes silently. There is no keeper-facing sentence that an upgrade was interrupted, resumed or completed; the only evidence is backup entries in Hub → Local Backups, and those multiply on each hard load until the first save writes the new schema. The fallback path is clearly announced.

### Limits

- Headless Chromium at 1280 × 900 on loopback; not a phone, installed PWA, Firefox, Safari or WebView. Not a real power cut; the process was SIGKILLed.
- The v18 workspace was a real current-build workspace down-stamped in `sql.js` (dropped `animals.deleted_at_iso`, set `user_version = 18`), not a file written by an old build. It had 3 animals, 3 photos, 0 care logs and 1 species.
- The schema migration was walked; the separate IndexedDB → OPFS `/db` copy in `databaseStore.ts` was read from code only and its kill outcome is stated from code, not executed.
- The only save used after reopen was `Remind me in 24 hours`; a normal animal edit or Add Rabbit save was not walked. Service workers were blocked. No real deploy; no app file changed.

## PART 2 — FOR AI / DEVELOPERS

### Shape and verdict

- Shape 38 (`AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`): "Kill the app during a database migration, then reopen. Done when it either finishes or falls back, and a keeper can tell which."
- Verdict: **NOT MET**. The data outcome is safe in all three runs (3 animals / 3 photos / 0 care logs / 1 species before and after; disk primary stayed byte-identical v18 after each kill; first save persisted v19 with all rows). Fallback is visible (Run C banner). An interrupted migration that finishes has **no keeper-facing signal**: Run A and Run B reopened quietly with no banner, toast, dialog or upgrade notice; only Hub → Local Backups showed repeated `Pre-Upgrade Backup Copy` entries. The silent finish is the finding; no defect ID opened and no source change.

### Migration code map

- **Schema version:** `SQLITE_SCHEMA_VERSION = 19` (`src/storage/webSqliteSchema.ts:17`).
- **Read version:** `readSqliteUserVersion` (`webSqliteSchema.ts:246`); call at `initializeLocked` (`src/storage/webSqliteAdapter.ts:566`). It reports the observed version through `reportObservedDatabaseUserVersion` (`:567`).
- **Pre-upgrade backup before migration:** `webSqliteAdapter.ts:577-585` calls `saveOpfsVaultBackup(preSnap, { kind: 'pre_upgrade', note: 'Automatic pre-upgrade snapshot (SQLite schema v${prevSchemaVer} → v${SQLITE_SCHEMA_VERSION})' })` when `prevSchemaVer < 19` and animals > 0.
- **Exact version flip:** `applySchemaMigrations` (`webSqliteSchema.ts:142`) opens `BEGIN TRANSACTION` at `:174`, runs DDL/ALTERs, flips **in-memory** at `webSqliteSchema.ts:230` (`PRAGMA user_version = ${SQLITE_SCHEMA_VERSION};`), and commits at `:231`. There is no disk write in this call.
- **Migration call on open:** `applySchemaMigrations(this.db)` at `webSqliteAdapter.ts:592`. On failure, the catch (`:591-606`) dumps a recovery backup and rethrows; the outer catch sets `primarySqliteCorruptedError` and `corruptionRecoveryNotice` (`:698-701`), then `findRecoveredBackupSnapshot()` + `tryRestoreIntoFreshSqliteDbLocked()` rebuild from a saved copy.
- **Exact new-image write on disk:** only on the next save, `persistToDiskLocked` (`webSqliteAdapter.ts:782`) → `this.db.export()` at `:824` → `writeDatabaseBytes(bytes, reason)` at `:828` → `writeFileToOpfsDir(dir, DATABASE_FILE_NAME, bytes, { keepPrevious: true })` at `src/storage/databaseStore.ts:369`. The writer is `writeFileToOpfsDir` (`packages/engine/src/engine/storage/opfsStream.ts:674`); on Chromium it writes to `/db/pedigree_master.sqlite.crswap` and swaps at `close()`.
- **Separate IndexedDB → OPFS `/db` copy:** `migrateOnceNow` (`src/storage/databaseStore.ts:203`): marker check `:206`; primary-file check `:209`; writes `/db/pedigree_master.sqlite` at `:215`; verifies byte-for-byte at `:216`; writes `migration.json` marker at `:221-225`; `openDatabaseStore` at `:245`. It never reads or flips `user_version`. Its outcome is returned in `DatabaseOpenResult.migration` but `webSqliteAdapter.ts:537` calls `openDatabaseStore().catch(() => null)` and does not surface it. Kill outcomes from code: before primary commit → next open retries from the kept IndexedDB copy; after primary exists before marker → `:209` returns `already-migrated`, marker stays absent and the copied image opens. Not walked in this page.

### Method

1. Reset to fresh `origin/main` `f755ec88c`; `npm run build` gave build stamp above.
2. Built a seed persistent profile with the current app: `Migration Walk Farm`, 3 rabbits (`Amber`, `Bramble`, `Cedar`) each with one photo; read `/db/pedigree_master.sqlite` from OPFS; down-stamped it to v18 with Node `sql.js` (`ALTER TABLE animals DROP COLUMN deleted_at_iso; PRAGMA user_version = 18;`); wrote it back to `/db/pedigree_master.sqlite` via a blank same-origin page; copied the closed profile per run.
3. `/tmp/im-server.mjs` served `dist` and `/__blank` on `127.0.0.1:3018`; each run used `chromium.launchPersistentContext(profile, { headless: true, serviceWorkers: 'block' })` at 1280 × 900. OPFS bytes were read from `/__blank` and inspected with Node `sql.js` (header, `PRAGMA user_version`, `PRAGMA table_info`, row counts, SHA-256).
4. Run A: attached CDP `Debugger.enable` and `Debugger.setBreakpointByUrl` on `storage-sqlite-.*\\.js`, line 649 / column 25099 (0-based; line 650 of `dist/assets/storage-sqlite-COyzyOfs.js`, before `e.run(\`PRAGMA user_version = 19;\`)`), navigated to `/`, waited for `Debugger.paused`, evaluated the SQLite object on the top call frame (`e.exec(...)`), read OPFS from a second blank page, then SIGKILLed the browser. Reopened the same profile on `/__blank`, inspected disk, then booted `/`, checked Home/Herd, opened Import/Export, clicked `Remind me in 24 hours` on Herd, read disk, reloaded.
5. Run B: injected a test init script wrapping `FileSystemFileHandle.createWritable` and its `close()`; held `close()` for `/db/pedigree_master.sqlite`, clicked `Remind me in 24 hours`, read OPFS from a second blank page while held, SIGKILLed the browser, reopened, inspected disk/boot, clicked `Remind me in 24 hours` again with no hold, read disk and reloaded.
6. Run C: from a fresh v18 copy, dropped index `idx_animal_photos_animal_id` and created a table with that name; booted `/`; captured Home/Herd banners, disk and Hub lines. No app code was changed; the OPFS hook and `sql.js` edits are scratch instrumentation only.

### Measurements

- **Seed:** v19 335,872 B, sha256 `c1d4e7d236e9b95a037aedcb4677cf81d889c30b150d1e7a38ac1ea4a5438be4`, userVersion 19; down-stamped v18 335,872 B, sha256 `72ad22cd282b9c1f320757cde28fb02330102b8fd209ae4f80134cabd241aad6`, userVersion 18, `hasDeletedAtIso: false`, animals 3, photos 3, care logs 0, species 1, workspace `Migration Walk Farm`; baseline backups: monthly 6,122 B + vault-index 595 B.
- **Run A — kill before version flip:** paused before `PRAGMA user_version = 19;`; in-memory `userVersion: 18`, `hasDeletedAtIso: 1`, animals 3, photos 3; disk at pause 335,872 B, sha `72ad22cd…`, v18, `hasDeletedAtIso: false`, animals 3, photos 3; pre-upgrade backup 4,528 B (3 animals, 3 photos, note v18 → v19), vault-index 1,209 B; killed pid 9127. Reopen disk: v18 335,872 B sha `72ad22cd…`, same pre-upgrade backup. Home: no banner/dialog; Herd `Active (3)` Amber/Bramble/Cedar; after boot disk still v18 sha `72ad22cd…`. Three full loads before first save produced three pre-upgrade backups (4,528 / 4,525 / 4,525 B). After `Remind me in 24 hours`: v19, 335,872 B, sha `fc79c7b94d34c4524fff2d59ba52fb0be891fc0b422f947d0a53efdf18647fe8`, `hasDeletedAtIso: true`, animals 3, photos 3, care logs 0, species 1; reload Herd `Active (3)`, no banner; no new pre-upgrade backup after reload.
- **Run B — kill after new image written before old gone:** booted app left primary v18 sha `72ad22cd…`; pre-upgrade backup `pre-upgrade-202612230844440-18ea70.vault.zip`; held close on `/db/pedigree_master.sqlite` during `Remind me in 24 hours`. At hold: `/db/pedigree_master.sqlite` 335,872 B, sha `72ad22cd…`, v18, `hasDeletedAtIso: false`, 3 animals, 3 photos; `/db/pedigree_master.sqlite.crswap` 335,872 B, sha `0967c6ac75cd2fc29852a0eb3e475479b9d47e8b7dde004e721f37e401d4f917`, v19, `hasDeletedAtIso: true`, 3 animals, 3 photos; no `.previous`; killed pid 9414. Reopen before boot: both files still present, primary v18 sha `72ad22cd…`, swap v19 sha `0967c6ac…`. Home: no banner/dialog; Herd `Active (3)` Amber/Bramble/Cedar; after boot disk still v18 sha `72ad22cd…`; two pre-upgrade backups after boot, three after the Import/Export full load (plus monthly). Second save: primary v19, 335,872 B, sha `cfb17ce4842ad393c4127b2840c6ed0594b79ca544ba4778b34d7e9af2ae4f1e`, `hasDeletedAtIso: true`, 3 animals, 3 photos, care logs 0, species 1; stale `.crswap` 335,872 B still present; reload Herd `Active (3)`, no banner.
- **Run C — blocked migration:** conflict table `idx_animal_photos_animal_id`; Home/Herd banner `The main database could not be read, so the app used a saved copy. Review edits and download a backup.` + `Open Recovery & Backups` + `Dismiss`; dialogs 0; Herd `Active (3)` Amber/Bramble/Cedar; rebuilt database 327,680 B, sha `ea6e871bda5f0bf2171341613de017d6e4725c3b517d7f67d993d35a6e42ce9a`, v19, `hasDeletedAtIso: true`, 3 animals, 3 photos, care logs 0, species 1; backups: recovery dump 4,549 B (`recovery-pre-reset-202612230846128-014019.vault.zip`), pre-upgrade 4,525 B (`pre-upgrade-202612230846127-8a0da6.vault.zip`), monthly 6,122 B; Hub showed `Recovery Backup Copy` and `Pre-Upgrade Backup Copy`.
- **Build:** `assets/index-BVmT01g3.js`, appVersion `0.1.0-alpha.4`, builtAt `2026-12-23T08:38:18.300Z`, commit `f755ec88`, dev false, precache 126 / 4652.95 KiB.

### Findings

1. **Interrupted migration finish is silent.** Run A and Run B reopened to a normal Home and Herd with no banner, toast, dialog or upgrade sentence. A keeper can see a `Pre-Upgrade Backup Copy` in Hub → Local Backups, but no line says the migration was interrupted, resumed or finished.
2. **The schema flip is not persisted on open.** `applySchemaMigrations` flips `PRAGMA user_version` only in WASM memory; `initializeLocked` does not call `persistToDiskLocked`. Every full load while the disk still holds v18 runs the migration again and writes another pre-upgrade backup (three copies in Run A and Run B before the first save). First save writes v19.
3. **A kill during the post-migration save leaves the old v18 primary and a stale v19 `.crswap`.** Run B kept the v18 primary (`72ad22cd…`) and the new v19 `.crswap` (`0967c6ac…`) across the kill; reopen used the old primary, re-ran the migration in memory, and the `.crswap` stayed after a later successful save. No message names the leftover file.
4. **Fallback is visible.** Run C shows a clear banner, a recovery button, a recovery dump in `/backups`, and a rebuilt v19 database; a keeper can tell that case.
5. **Smallest way to close the gap (not built):** show a keeper notice on boot when `applySchemaMigrations` actually ran (`copied`/upgraded) and say whether an earlier open was interrupted or a saved copy was used; and remove stale `/db/*.crswap` on boot. No source change is made here.

### Checks and landing

Docs-only change: this page, its rows in `docs/README.md`, `docs/agent/README.md`, `docs/agent/LIVE_DOCS.txt`, and one `chats` wire entry; no plan opened, so nothing for the staging assistant to close. `npm run verify:gates`, `npm run verify:landing-tree`, `npm run verify:wire`, `npm run verify:wire-index`, and `node prompts/preflight/uni/scripts/gen-preflight.mjs --check` passed on the landing tree. Landed through the Merge Train on fresh base `f755ec88c` (docs-only; app source unchanged). Scratch files `/tmp/im*` and the local server were stopped after the walk.
