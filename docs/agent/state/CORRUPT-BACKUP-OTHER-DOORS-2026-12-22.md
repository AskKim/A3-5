SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — damaged backups through the other doors (CORRUPT-BACKUP-OTHER-DOORS-1) (2026-12-22)

**Last-Edited Timestamp:** 2026-12-22
**Job:** `CORRUPT-BACKUP-OTHER-DOORS-1` (work order saved by Nora in `AskKim/staging` `plans/workorder-corrupt-backup-other-doors.yaml`). Look-and-measure only: no app code, no test, gate, cap, ceiling, chunk budget, boot lock or deploy change.
**Base:** fresh `AskKim/A3-5` `origin/main` `779f6718e` at the start (detached, clean) for the walk and the keeper build below; rebased for landing on `origin/main` `3d3d916fe` after main moved during the job (other chats landed commits on top of `779f6718e`, including app commits after the measured build). Branch `freebuff/bc46d79ffddda1f9a9b81b5b`. State page and docs index rows only.
**Build:** keeper build `npm run build`; `dist/build.json` → `commit: 779f6718`, `entry: assets/index-C9g8QJ2Z.js`, `builtAt: 2026-12-22T18:06:00.742Z`, `dev: false`, app version `0.1.0-alpha.4`. Served at `http://127.0.0.1:4173`. The walk ran on commit `779f6718` before merge `f781753c5`.
**Browser:** Playwright Chromium 159.0.8154.6 (headless), viewport 390 × 844 and 1280 × 900. Every run used a new browser context and finished onboarding with the Rabbit sample herd before the door was used.

## PART 1 — FOR HUMANS

### Fixtures

Valid sources, exported from a fresh Rabbit sample-herd workspace (293 animals, 1 photo, 3 breedings, 8 tasks):

| Valid file | Size | sha256 (first 16) |
| --- | ---: | --- |
| `Timestamped Full Backup (.JSON)` → `valid.json` (contains `format: pedigree-backup`, `_schemaVersion: 6`) | 595168 B | `a5cc61739059…` |
| `Complete Backup (.ZIP)` → `valid.zip` (5 entries: photo, `pedigree-backup.json`, `records/animals.csv`, `photos/manifest.json`, `README.txt`) | 30147 B | `53c0ea31ed6f…` |

Damaged copies (byte-level edits, nothing else changed):

| File | Size | Damage | Parses? | sha256 (first 12) |
| --- | ---: | --- | --- | --- |
| `corrupt-onebyte.json` | 595167 B | one byte cut from the middle: the comma at char 297607 removed | no — `Expecting ',' delimiter: line 11549 column 7` | `0436689b97f5` |
| `corrupt-tail.json` | 595068 B | last 100 bytes removed | no — `Unterminated string starting at: line 22935 column 3` | `6cfa169a8632` |
| `corrupt-onebyte.zip` | 30146 B | one byte cut from the middle: byte at offset 15073 of 30147 (inside the compressed `pedigree-backup.json` entry, value `0x7D` `}`) removed | no (fflate `invalid zip data`) | `7214a568ab6a` |
| `corrupt-tail.zip` | 30047 B | last 100 bytes removed | no | `7f678229db62` |
| `corrupt-string.json` | 595167 B | **one byte cut inside a JSON string value**: the `e` removed from `"name": "Copper Creek Ruby Rose"` → `"name": "Copper Creek Ruby Ros"`; every other byte identical | **yes** — 293 animals, one name changed | `a1a3d12fbc94` |

### What each door did

**Merge door** (`Import/Export` → `Merge (.JSON / .ZIP)`), into a workspace with the sample rows removed (`0 animals · 0 breedings`) so an accepted file has a visible effect:

- `corrupt-onebyte.json`, `corrupt-tail.json`: refused before any preview. One alert in the import section, exact words below. After: `0 animals`, Herd CSV hash unchanged (`3c44f6845180c2aa…`, 473 B), `5 Backup Copies` unchanged.
- `corrupt-onebyte.zip`, `corrupt-tail.zip`: refused before any preview, same place, one alert. After: same record and hashes as before.
- `corrupt-string.json`: **accepted**. The `Backup check: corrupt-string.json` preview opened with no warning (`Animals 293 (11 active / 282 archived)`, `What adding will change: Will add 293 new animals & 1 new photo, while matching 0 existing animals and 0 photos.`). After `Confirm & Merge Into App Data`: `UUID/Timestamp sync complete: +293 added, 0 updated, 1 photos merged.` and `Imported 327 records: 293 animals, 3 breedings, 8 tasks, 23 other records. They are saved in My Workspace on this device — open Herd to see them.` The herd then held `Copper Creek Ruby Ros NZR-301 Sample Doe · New Zealand — Red · Junior 6 lb 8 oz COI 12.5% · 14/14`. Herd CSV after: `afbb323c21727064…`, 106473 B (one byte shorter than the good 106474 B export).
- Extra run: `corrupt-string.json` merged into the untouched sample workspace (293 animals already there, same or newer stamps). The preview opened, the merge ran, and the message was `UUID/Timestamp sync complete: +0 added, 0 updated, 293 kept the copy already here, 0 photos merged.` plus `Imported 1 record: 1 task. … Skipped 293 duplicate ids.` The herd kept `Copper Creek Ruby Rose`; Herd CSV hash stayed `82f4c163e3dc59b5…` (106474 B). Here the local copy won on timestamp, so the altered word was not written; the door still accepted the file without a warning.

**Recovery door after storage is wiped** (`Could Not Find Your Herd` modal on startup; setup: onboard → `Add Rabbit` → `Remove 327 sample records, then add` → save `Keeper Test Doe` / `KPR-1` so the prior-use sentinel reads `{"workspaceName":"My Workspace","animalCount":1,"nonTestingCount":1,…}` → delete all IndexedDB databases and OPFS entries, keep localStorage → reload):

- `corrupt-onebyte.json`, `corrupt-tail.json`: refused. The dialog stays `Could Not Find Your Herd` and shows one alert (exact words below). Beside the dialog the page also raises `Could not import JSON backup. Nothing was saved; try again.` (`Open Recovery & Backups`) and `Not saved. Open the warning`. No stored SQLite master file existed before or after, and the prior-use sentinel was byte-identical before and after (same `lastSeenIso`). No records were written.
- `corrupt-onebyte.zip`, `corrupt-tail.zip`: refused. The dialog stays `Could Not Find Your Herd` with the archive sentence. One alert. No stored SQLite master file before or after; sentinel byte-identical. No records were written.
- `corrupt-string.json`: **accepted with no message**. The dialog closed and the toast read `Restored 293 animals (11 active, 282 archived) & 1 photo from JSON backup.` The herd showed `11 animals` and the row `Copper Creek Ruby Ros NZR-301 Sample Doe · New Zealand — Red · Junior 6 lb 8 oz COI 12.5% · 14/14`. Opening NZR-301 showed the page heading `Copper Creek Ruby Ros` with kicker `NZR-301 · Rabbit · Junior` and the line `Doe · New Zealand — Red · Birth Date Sep 18, 2026`. The sentinel then read `{"workspaceName":"My Workspace","animalCount":293,"nonTestingCount":0,…}`. Herd CSV after: `afbb323c21727064…`, 106473 B — the same altered-record hash as the merge door wrote from the same file.

### Defects

- **`CORRUPT-STRING-ACCEPTED-1` (medium-high): a JSON backup with one byte cut inside a string value is accepted with no warning on both doors, and writes the altered words.** A keeper who restores or merges such a file gets "Restored 293 animals…" and a rabbit named `Copper Creek Ruby Ros` where every other screen, printout and CSV before the restore said `Copper Creek Ruby Rose`. The file is valid JSON and carries no checksum or integrity value, so the reader cannot tell a cut from an edit. Merge door: `src/components/hub/useHubBackupActions.ts:533` (`handleBackupArchiveUpload` inspects via `inspectBackupArchiveOffThread` at `:594`/`:621` and opens the preview with no warning) → `:706` (`handleConfirmPendingRestore`) → `:721` (`onImportJson`) → `src/hooks/workspaceStore/collectionBackupImportActions.ts:76` (`importJsonBackup`) → `src/hooks/workspaceStore/backupImportController.ts` (`installImportedSnapshot`). Recovery door: `src/components/WipedStorageRecoveryModal.tsx:194` (`handleFileUpload`) → `:211` (`onImportJsonReplace`) → the same `importJsonBackup` at `collectionBackupImportActions.ts:76`. Nothing is written before the decision; the write is the import itself.
- **No door wrote anything before refusing.** On the merge door the record, the Herd CSV hash (`3c44f6845180c2aa…`), the animal/breeding counts and `5 Backup Copies` were identical before and after each of the four refusals. On the recovery door no SQLite master file was stored before or after a refusal and the prior-use sentinel (including `lastSeenIso`) did not change. So no write-before-refuse defect is named.
- **Beam's known defect (`ZIP-INTEGRITY-1`: a .ZIP with one byte cut in the middle restored as if good) was not reproduced on these doors with this archive.** Our mid-file one-byte cut (`corrupt-onebyte.zip`, byte 15073 removed inside the compressed `pedigree-backup.json` entry) was refused by both doors with `"corrupt-onebyte.zip" could not be opened as a backup archive. Check that it is a complete .ZIP backup, or pick another backup. Nothing in your records was changed.` The two doors call the same archive reader (`src/domain/backupArchive.ts:1061` → `safeUnzipArchive`, `packages/engine/src/engine/primitives/sanitization.ts:186`, over fflate's `unzipSync`), through `parseBackupArchiveOffThread` (`src/storage/offThreadWorkerClient.ts:414`) on merge commit and `inspectBackupArchiveOffThread` (`:476`) on merge preview and recovery. The hole is therefore not door-specific: a byte cut that fflate tolerates would pass on the merge and recovery doors exactly as Beam saw it pass on the restore door; a cut that breaks the compressed stream is refused by all of them. This job did not find a tolerated cut in this archive (every one-byte removal tried in the ZIP failed fflate's unzip).

### Refusal sentences seen (exact)

- Merge and recovery, `corrupt-onebyte.json`: `"corrupt-onebyte.json" is only half a backup: it starts like one and stops partway. Nothing in your records was changed. Try that file again, or pick another backup.`
- Merge and recovery, `corrupt-tail.json`: `"corrupt-tail.json" is only half a backup: it starts like one and stops partway. Nothing in your records was changed. Try that file again, or pick another backup.`
- Merge and recovery, `corrupt-onebyte.zip`: `"corrupt-onebyte.zip" could not be opened as a backup archive. Check that it is a complete .ZIP backup, or pick another backup. Nothing in your records was changed.`
- Merge and recovery, `corrupt-tail.zip`: `"corrupt-tail.zip" could not be opened as a backup archive. Check that it is a complete .ZIP backup, or pick another backup. Nothing in your records was changed.`
- Recovery, JSON refusals also raise outside the dialog: `Could not import JSON backup. Nothing was saved; try again.` and `Not saved. Open the warning`.

`corrupt-string.json` produced no refusal sentence on either door.

## PART 2 — FOR AI / DEVELOPERS

### Merge door (`Import/Export` → hidden input by `Merge (.JSON / .ZIP)`; workspace: sample rows removed first with `Remove sample data`, 0 animals)

| Width | File | Shown | Written | Counts / hash kept? | Screenshot |
| --- | --- | --- | --- | --- | --- |
| 1280 | `corrupt-onebyte.json` | alert `"corrupt-onebyte.json" is only half a backup…` (no preview) | nothing | 0 animals → 0; `5 Backup Copies` → `5`; CSV `3c44f684…` → same | `merge-empty-1280-corrupt-onebyte.json-refusal.webp` |
| 390 | `corrupt-onebyte.json` | same sentence | nothing | same | `merge-empty-390-corrupt-onebyte.json-refusal.webp` |
| 1280 | `corrupt-tail.json` | alert `"corrupt-tail.json" is only half a backup…` | nothing | same | `merge-empty-1280-corrupt-tail.json-refusal.webp` |
| 390 | `corrupt-tail.json` | same sentence | nothing | same | `merge-empty-390-corrupt-tail.json-refusal.webp` |
| 1280 | `corrupt-onebyte.zip` | alert `"corrupt-onebyte.zip" could not be opened as a backup archive…` | nothing | same | `merge-empty-1280-corrupt-onebyte.zip-refusal.webp` |
| 390 | `corrupt-onebyte.zip` | same sentence | nothing | same | `merge-empty-390-corrupt-onebyte.zip-refusal.webp` |
| 1280 | `corrupt-tail.zip` | alert `"corrupt-tail.zip" could not be opened as a backup archive…` | nothing | same | `merge-empty-1280-corrupt-tail.zip-refusal.webp` |
| 390 | `corrupt-tail.zip` | same sentence | nothing | same | `merge-empty-390-corrupt-tail.zip-refusal.webp` |
| 1280 | `corrupt-string.json` | preview `Backup check: corrupt-string.json` (293 animals, no warning), then `Confirm & Merge Into App Data` → `UUID/Timestamp sync complete: +293 added, 0 updated, 1 photos merged.` | 293 animals + 1 photo added; herd row `Copper Creek Ruby Ros NZR-301 …` | 0 → 293 animals; CSV `3c44f684…` (473 B) → `afbb323c…` (106473 B) | `merge-empty-1280-corrupt-string-preview.webp`, `merge-empty-1280-corrupt-string-after.webp` |
| 390 | `corrupt-string.json` | same as 1280 | same | same | `merge-empty-390-corrupt-string-preview.webp`, `merge-empty-390-corrupt-string-after.webp` |
| 1280 | `corrupt-string.json` (sample workspace, 293 animals present) | preview shown; `UUID/Timestamp sync complete: +0 added, 0 updated, 293 kept the copy already here, 0 photos merged.` | no animal change; row stays `Copper Creek Ruby Rose` | 293 → 293; CSV `82f4c163…` (106474 B) → same | `merge-sample-1280-corrupt-string-preview.webp`, `merge-sample-1280-corrupt-string-after.webp` |
| 390 | same | same | same | same | `merge-sample-390-corrupt-string-preview.webp`, `merge-sample-390-corrupt-string-after.webp` |

No console error and no page error was recorded on any merge run.

### Recovery door after storage is wiped (`Could Not Find Your Herd` modal → `Restore from backup file (.JSON, .ZIP or .SQLITE)`)

Setup per run: onboard → `Add Rabbit` → `Remove 327 sample records, then add` → save `Keeper Test Doe` (`KPR-1`) → 1 non-sample animal, sentinel `{"workspaceName":"My Workspace","animalCount":1,"nonTestingCount":1,"lastSeenIso":"…"}` → delete IndexedDB databases (`pedigree_diagnostics_v1`, `pedigree_local_db`, `pedigree_rolling_backups`, `pedigree_sync_v1`) and remove all OPFS entries, keep localStorage → reload. Before upload: no `pedigree_master.sqlite` stored (`sqliteSig` → `{type: 'undefined', len: 0}`), no records reachable, modal `Could Not Find Your Herd`.

| Width | File | Shown | Written | Counts / hash kept? | Screenshot |
| --- | --- | --- | --- | --- | --- |
| 1280 | `corrupt-onebyte.json` | dialog stays; alert `"corrupt-onebyte.json" is only half a backup…`; page also raises `Could not import JSON backup. Nothing was saved; try again.` / `Not saved. Open the warning` | nothing | no stored SQLite before/after; sentinel identical (same `lastSeenIso`); 0 records | `recovery-1280-corrupt-onebyte.json-refusal.webp` |
| 390 | `corrupt-onebyte.json` | same | nothing | same | `recovery-390-corrupt-onebyte.json-refusal.webp` |
| 1280 | `corrupt-tail.json` | dialog stays; alert `"corrupt-tail.json" is only half a backup…` (+ same two page alerts) | nothing | same | `recovery-1280-corrupt-tail.json-refusal.webp` |
| 390 | `corrupt-tail.json` | same | nothing | same | `recovery-390-corrupt-tail.json-refusal.webp` |
| 1280 | `corrupt-onebyte.zip` | dialog stays; alert `"corrupt-onebyte.zip" could not be opened as a backup archive…` | nothing | same | `recovery-1280-corrupt-onebyte.zip-refusal.webp` |
| 390 | `corrupt-onebyte.zip` | same | nothing | same | `recovery-390-corrupt-onebyte.zip-refusal.webp` |
| 1280 | `corrupt-tail.zip` | dialog stays; alert `"corrupt-tail.zip" could not be opened as a backup archive…` | nothing | same | `recovery-1280-corrupt-tail.zip-refusal.webp` |
| 390 | `corrupt-tail.zip` | same | nothing | same | `recovery-390-corrupt-tail.zip-refusal.webp` |
| 1280 | `corrupt-string.json` | dialog closes; status `Restored 293 animals (11 active, 282 archived) & 1 photo from JSON backup.`; herd row `Copper Creek Ruby Ros NZR-301 …`; profile heading `Copper Creek Ruby Ros` | 293 animals + 1 photo restored; sentinel → `animalCount: 293, nonTestingCount: 0`; CSV `afbb323c…` (106473 B) | 0 → 293 animals; same altered hash as merge door | `recovery-1280-corrupt-string-after.webp`, `recovery-1280-corrupt-string-profile.webp` |
| 390 | `corrupt-string.json` | same | same | same | `recovery-390-corrupt-string-after.webp`, `recovery-390-corrupt-string-profile.webp` |

Base modal screenshots: `recovery-1280-base-modal.webp`, `recovery-390-base-modal.webp`. No console error and no page error was recorded on any recovery run.

### Screenshot files

All 30 PNG files are in `docs/agent/state/corrupt-backup-other-doors-2026-12-22/` beside this page. Examples:

![Merge refusal, corrupt-onebyte.json, 1280](./corrupt-backup-other-doors-2026-12-22/merge-empty-1280-corrupt-onebyte.json-refusal.webp)
![Merge preview, corrupt-string.json, 1280](./corrupt-backup-other-doors-2026-12-22/merge-empty-1280-corrupt-string-preview.webp)
![Recovery refusal, corrupt-onebyte.json, 390](./corrupt-backup-other-doors-2026-12-22/recovery-390-corrupt-onebyte.json-refusal.webp)
![Recovery accepted, corrupt-string.json, profile showing the altered name, 1280](./corrupt-backup-other-doors-2026-12-22/recovery-1280-corrupt-string-profile.webp)

### Checks (work order done_when)

- `npm run verify:gates` — PASS on the rebased landing commit: `[verify:gates] PASS — every gate in this half is green.` (53 gates, 0 failed; coverage floor not run by this command). On the first try the branch was cut from `779f6718e` before main moved; the Merge Train quarantined it because the checkout kept the old `packages/engine` submodule (`99f8df2`, package name `@askkim/pedigree-engine`) while `origin/main` had moved the submodule pointer to `d211728` (`@askkim/offline-pwa-engine`), so `verify:framework-manifest` failed in the train. Rebased onto `3d3d916fe` with the submodule at `d211728` and the gate passes. Earlier, the three docs index gates (`audit:docs`, `verify:live-docs`, `verify:agent-index`) were red until the rows in `docs/README.md`, `docs/agent/README.md` and `docs/agent/LIVE_DOCS.txt` were added.
- `npm run build` — PASS on the rebased landing commit: `vite build` exit 0.
- `npm run verify:landing-tree` — PASS on the rebased landing commit: `[verify:landing-tree] PASS — no test-made file in the tree or in this branch's commits`.

### Landing

This page, its 30 screenshots in `docs/agent/state/corrupt-backup-other-doors-2026-12-22/`, and its index rows in `docs/README.md`, `docs/agent/README.md` and `docs/agent/LIVE_DOCS.txt` are the whole commit on branch `freebuff/bc46d79ffddda1f9a9b81b5b` (rebased on `origin/main` `3d3d916fe`), landed on `AskKim/A3-5` `main` through the Merge Train as a `queue-*` branch. No app source, test, gate, cap, ceiling, chunk budget, boot lock or deploy file changed.
