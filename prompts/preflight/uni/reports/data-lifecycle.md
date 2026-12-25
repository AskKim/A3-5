<!-- SPDX-FileCopyrightText: 2024-2026 AskKim -->
<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->
# Data Lifecycle | 2026-12-25T08:49:00Z | freebuff | scorecard-job4-sweep-2026-12-25@8565af041
SCORE: 100 (machine and retention checks re-run; browser rows carried)
WIPE: rows=8 removed=7 left=0 (1 UNVERIFIED: native backup vault, HUM-3) — browser wipe carried from 2026-12-24T20:31Z, 6344e6f86; not re-driven at 8565af041
QUOTA: recoverable (carried 2026-12-24T20:31Z, 6344e6f86; not re-driven at 8565af041) | retry=ok | export=ok
PARITY: fields=6 mismatches=0 (carried 2026-12-24T20:31Z, 6344e6f86; not re-driven at 8565af041)
RETENTION: ok | crash-logs=7 days / 500 entries | ideas-cap=500
SCOPE: 8 surfaces inspected, 1 owner row (HUM-3) UNVERIFIED

## Verdict

`SCORE: 100` — PASS (flagged=0 unresolved=0). The three opens were driven in fresh headless Chromium profiles on the keeper build at `6344e6f86` (entry `assets/index-gEZ8u-9-.js`, built 2026-12-24T19:49Z; engine 0.1.0-alpha.4). The Settings erase really removes every tested browser store; the two storage lanes give the same answers; retention caps hold. The 04:03Z HIGH is fixed: after a quota refusal and a single `Save Rabbit` press once space is free, the animal is saved once, not twice. The only open row is the owner device check (native backup vault, `HUM-3`), marked `UNVERIFIED`.

## Inventory

**This run at `8565af041` (2026-12-25):** 46 Phase-A scope files changed since `10e732051`, including `src/storage/crashLogger.ts` (negative-gap guard) and `src/storage/webImageOptimizer.ts`; focused storage suites re-run: `quotaRecoveryAndIdbAdapters`, `schemaMigrations`, `webSqliteAdapterCollections`, `sqliteSnapshotReaders`, `factoryWipe`, `crashLoggerRetention`, `crashLoggerWritePruning`, `capturedIdeasStore` — 8 files, 95 tests, exit 0. Retention constants re-read: `CRASH_LOG_DEFAULT_CONFIG.retentionDays = 7`, `MAX_IDB_ENTRIES = 500`, `MAX_CAPTURED_IDEAS_COUNT = 500`. Browser wipe/quota/parity rows below were driven on the previous 6344e6f86 build and are carried, not re-driven in this agent.

**Wipe route.** Settings → `Start over: erase everything in this browser` → `Erase everything in this browser` → typed `erase everything` → `Erase everything, permanently`. The app showed `The app is reset. This browser now holds no data from this app. It is opening the first-run screen.` and reopened to Getting Started. No developer-console step was needed.
**Before:** 1 animal (`Erase Probe`); IDB `pedigree_diagnostics_v1` 6 logs, `pedigree_local_db.sqlite_files` 3, `pedigree_rolling_backups.snapshots` 1, `pedigree_sync_v1` outbox 1; OPFS `/db/pedigree_master.sqlite` + `/db/lane-epoch.json`, `/backups/vault-index.json` + one monthly `.vault.zip`; 10 localStorage keys; 0 sessionStorage keys; 2 caches; 1 service worker; 0 `blob:` images.
**After a fresh reopen:** Getting Started shown, no `Erase Probe` on screen or in the backup; SQLite animals 0; `/backups` gone; the old localStorage keys gone (7 fresh keys remain); `pedigree_local_db.sqlite_files` back to 2 baseline files; rolling snapshots 0; sync outbox 0; 0 `blob:` images. The fresh first-run boot re-created only empty baseline files: `/db/pedigree_master.sqlite` + `/db/lane-epoch.json`, 4 empty IDB databases (6 new boot logs), 7 fresh localStorage keys, 2 fresh caches, 1 fresh service worker, 0 sessionStorage keys.
**Rows:** workspace store (OPFS `/db` + IDB `sqlite_files`) removed; OPFS vault directory and archives removed; photo blobs removed (0 before/after); crash logger removed and restarted fresh; captured ideas removed (Admin Suggestions is not in the keeper build; `pedigree_ideas_v1` is in `FACTORY_WIPE_DATABASE_NAMES`); localStorage/sessionStorage removed; service-worker caches/precache removed; native backup vault UNVERIFIED (HUM-3).
**Quota.** With CDP `Storage.overrideQuotaForOrigin` set to usage + 1,000 B (627,511 + 1,000 = 628,511), `Add Rabbit` for `Quota Dune` failed with the storage-full banner (`This app's storage in this browser is full. Free some space, or export a backup first.`) and the dialog kept the typed name. While full, `Timestamped Full Backup (.JSON)` still downloaded a 5,205-byte backup (export works as the way out). After lifting the cap, one `Save Rabbit` press showed the saved message and wrote exactly one `Quota Dune` row: the backup JSON held 1 matching animal, Herd showed `Active (1)`, no `Conflicts` line and one `Quota Dune` row. Machine half: `quotaRecoveryAndIdbAdapters.test.ts` 14 tests, exit 0.
**Parity.** One 3-rabbit fixture (`Parity Buck` male `PB-1`, `Parity Doe` female `PD-1`, `Parity Kit` female with sire Buck and dam Doe) was created in the OPFS lane and its 8,818-byte JSON backup restored into the IndexedDB lane (`navigator.storage.getDirectory` removed; DB in `pedigree_local_db.sqlite_files`). Compared 6 fields, 0 mismatches: per-species count Rabbit 3 = 3; 3 ids equal and in the same order; Herd list order Buck, Doe, Kit equal; COI aggregate lines equal (`0.0% · 0/14`, `0.0% · 0/14`, `0.0% · 2/14`); CSV header 41 columns in the same order; JSON backup shape equal (32 top keys, 43 animal keys, 3 animals, same parent ids). Storage suites: `quotaRecoveryAndIdbAdapters`, `schemaMigrations`, `webSqliteAdapterCollections`, `sqliteSnapshotReaders` — 4 files, 66 tests, exit 0.
**Retention.** `crashLogStore.ts:112` default 7 days, `MAX_IDB_ENTRIES = 500` (`:76`); `MAX_CAPTURED_IDEAS_COUNT = 500`. Suites `crashLoggerRetention`, `crashLoggerWritePruning`, `factoryWipe`, `capturedIdeasStore`: 4 files, 26 tests, exit 0. App words: Getting Started still says `Everything stays on this device. Nothing is uploaded, and no account is needed.` (`src/components/GettingStartedScreen.tsx:370`), matching what was proved (records in local browser storage, erase clears this browser origin, exports download locally).

## Unresolved

- **UNVERIFIED (device, `HUM-3`):** the native backup vault's encryption at rest and restore round trip.

## Files Changed

- `prompts/preflight/uni/reports/data-lifecycle.md` (this report)

SEVERITY: crit=0 high=0 med=0 low=0 info=0
