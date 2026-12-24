<!-- SPDX-FileCopyrightText: 2024-2026 AskKim -->
<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->
# Data Lifecycle | 2026-12-24T04:03:26Z | Buffy (Freebuff) | ar-data-lifecycle@7fd1cb1a5
SCORE: 84
WIPE: rows=8 removed=7 left=0 (1 UNVERIFIED: native backup vault, HUM-3)
QUOTA: recoverable | retry=fail | export=ok
PARITY: fields=6 mismatches=0
RETENTION: ok | crash-logs=7 days / 500 entries | ideas-cap=500
SCOPE: 8 surfaces inspected, 1 owner row (HUM-3) UNVERIFIED

## Verdict

`SCORE: 84` — FLAG (flagged=1 unresolved=1). All three open questions were driven in a fresh headless Chromium 159 profile on the keeper build (`7fd1cb1a5`, entry `assets/index-g5SNjSTF.js` built 2026-12-24T03:43:20.931Z). The Settings erase really removes every tested browser store; the two storage lanes give the same answers; retention caps hold. One defect remains: after storage is freed, one retry press saves the animal twice.

## Inventory

**Wipe route.** Settings → `Start over: erase everything in this browser` → `Erase everything in this browser` → typed `erase everything` → `Erase everything, permanently`. The app showed `The app is reset. This browser now holds no data from this app. It is opening the first-run screen.` and reloaded to `GETTING STARTED · STEP 1 OF 3`. No developer-console step was needed.
**Before:** 1 animal (`Erase Probe` EP-1); IDB `pedigree_diagnostics_v1` 12 logs, `pedigree_local_db.sqlite_files` 2, `pedigree_rolling_backups.snapshots` 1, `pedigree_sync_v1` outbox 1; OPFS `/db/pedigree_master.sqlite` 323,584 B, `/backups` one monthly ZIP 2,040 B + `vault-index.json` 600 B; 10 localStorage keys; 0 sessionStorage keys; 3 caches; 1 service worker; 0 `blob:` images.
**After a fresh reopen:** SQLite animals 0, photos 0, tasks 0, breedings 0, 11 default species, 1 settings; `/backups` gone; all 10 old localStorage keys gone; no `Erase Probe` or `EP-1` on screen or in the database. The fresh first-run boot re-created only empty baseline files: `/db/pedigree_master.sqlite` 323,584 B, 4 empty IDB databases (diagnostics 7 new boot logs), 7 fresh localStorage keys, 2 fresh caches, 1 fresh service worker, 0 sessionStorage keys, 0 `blob:` images.
**Rows:** workspace store (OPFS `/db` + IDB `sqlite_files`) removed; OPFS vault directory and archives removed; photo blobs removed (0 before/after); crash logger removed; captured ideas removed (empty before and after; the Admin Suggestions screen is not in the keeper build, and `pedigree_ideas_v1` is in `FACTORY_WIPE_DATABASE_NAMES`); localStorage/sessionStorage removed; service-worker caches/precache removed; native backup vault UNVERIFIED (HUM-3).
**Quota.** With CDP `Storage.overrideQuotaForOrigin` set to usage + 1,000 B (8,144,667 B), `Add Rabbit` for `Quota Dune` QD-1 failed. The dialog kept the typed name and showed `Could not save record to browser storage — your typed entries have been kept intact. Open Recovery & Backups to export or free space, then try again.`; the top banner showed `This app's storage in this browser is full. Free some space, or export a backup first.` SQLite stayed at 2 animals (0 rows dropped). After lifting the cap, one `Save Rabbit` press showed `Quota Dune (QD-1) saved.` and wrote two `Quota Dune` QD-1 rows (see Unresolved). While full, `Save a backup` showed the full-storage banner and no success; `Timestamped Full Backup (.JSON)` downloaded 7,655 B with 2 animals (export ok); `Complete Backup (.ZIP)` showed `Could not build the complete archive (.ZIP), so use Timestamped Full Backup (.JSON) instead.` Machine half: `quotaRecoveryAndIdbAdapters.test.ts` 14 tests, exit 0.
**Parity.** One 4-rabbit fixture (`Parity Buck` PB-1, `Parity Doe` PD-1, `Parity Kit` PK-1, `Parity Inbred` PI-1 with sire Buck and dam Kit; Herd card `COI 25.0% · 4/14`) was imported as the same JSON backup into the OPFS lane and the IndexedDB lane (OPFS disabled; DB in `pedigree_local_db.sqlite_files`). Compared 6 fields, 0 mismatches: per-species count Rabbit 4 = 4; 4 ids equal; Herd list order Buck, Doe, Inbred, Kit equal; COI aggregate equal (`25.0% · 4/14` on Inbred); CSV header 41 columns in the same order; JSON backup shape equal (32 top keys, 43 animal keys, 4 animals, 1 species, 0 photos/tasks/breedings). All 23 SQLite tables matched count and rows; only per-import timestamps differ (`lastRestoreMeta.restoredAtIso`, export time/checksum), which are metadata by design. Engine suites: 52 tests, exit 0.
**Retention.** `crashLogStore.ts:112` default 7 days, `MAX_IDB_ENTRIES = 500` (`:76`, pruned at `:912,961`); `MAX_CAPTURED_IDEAS_COUNT = 500`. Suites crashLoggerRetention, crashLoggerWritePruning, factoryWipe, capturedIdeasStore: 26 tests, exit 0. App words: Getting Started says `Everything stays on this device. Nothing is uploaded, and no account is needed.` — this matches what was proved (records in local browser storage, erase clears this browser origin, exports download locally).

## Unresolved

- **[HIGH] A retry after freeing space saves the animal twice** — one `Save Rabbit` press after lifting the quota wrote two animal rows (`Quota Dune`, ear `QD-1`, two ids, created 3.6–3.8 s apart) and Herd showed `Active (4)`, `Conflicts (2)` and two `Quota Dune QD-1 Conflict Alert` cards. Reproduced in three fresh profiles after a quota-refused save; a single DOM click also did it. Nothing says it saved twice. `Explain it like I'm 5:` the save press works after space is freed, but it puts the same animal in the herd two times. Owner action: make the retry save once, then re-run the quota retry.
- **UNVERIFIED (device, `HUM-3`):** the native backup vault's encryption at rest and restore round trip.

## Files Changed

- `prompts/preflight/uni/reports/data-lifecycle.md` (this report)
- `prompts/preflight/uni/reports/_triage.md` (one DATA line appended)

SEVERITY: crit=0 high=1 med=0 low=0 info=0
