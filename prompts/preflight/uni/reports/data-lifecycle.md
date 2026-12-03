<!-- SPDX-FileCopyrightText: 2024-2026 AskKim -->
<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->
# Data Lifecycle | 2026-12-03T13:01:54Z | Buffy (Codebuff, Freebuff) | freebuff/c6d4b256055330dd8245c665@114da462
SCORE: 76
WIPE: rows=7 removed=UNVERIFIED left=UNVERIFIED (route located, not driven)
QUOTA: UNVERIFIED | retry=UNVERIFIED | export=UNVERIFIED (machine half green: 51 tests)
PARITY: fields=0 mismatches=0 (engine suites green; value-level comparison not performed)
RETENTION: ok | crash-logs=7 days / 500 entries | ideas-cap=500

## Verdict

`SCORE: 76` — FLAG (flagged=3 unresolved=3). The machine half is green on this tip and the erase route is now named in code, but no browser exists in this runner, so the wipe itself, a filled disk and the two-engine value comparison stay unmeasured rather than being reported as passes.

## Inventory

**Erase completeness.** Seven storage surfaces were re-read in code: the workspace store (`pedigree_local_db` and its object stores), the OPFS vault directory, the rolling-backup store (`pedigree_rolling_backups`), the diagnostics store (`pedigree_diagnostics_v1`), the sync store (`pedigree_sync_v1`), the app-owned `localStorage`/`sessionStorage` keys and the service-worker precache. The erase route does exist, but only in the developer console: `DevelopmentScreen.tsx:641` `WIPE RECORDS` (`onClearAllRecords`, clears animal/breeding/cage/task/care-log/show records and leaves settings), `:662` `FACTORY RESET` (`onRestoreFactoryDefaults`, which also reloads the sample herds, so it is reset rather than erase), and `WipedStorageRecoveryModal.tsx:397` "Start Over with an Empty Workspace", which is reachable only after storage has already been wiped. Both console actions sit behind `destructiveArmed` plus an exact typed phrase. No settings-level delete-everything action exists under any name searched. None of the routes was executed, so no surface is claimed `removed` or `left`.

**Quota.** The machine half passes: `quotaRecoveryAndIdbAdapters`, `schemaMigrations`, `webSqliteAdapterCollections` and `sqliteSnapshotReaders` are 51/51 green on this tip. Filling a scratch origin until a write is refused, reading the message the app shows, retrying after freeing space and exporting while full were not performed; those fields stay `UNVERIFIED`.

**Engine parity.** The four storage suites pass, which proves each engine keeps its own contracts. The §4 comparison — one fixture into IndexedDB and into sql.js, then per-species counts, ids, list order, one genetics aggregate, CSV column order and backup shape — was not run, so `PARITY` records zero fields compared and claims no mismatch. Zero compared is not zero mismatched.

**Retention.** Caps are unchanged and still enforced: `crashLogger` keeps a 7-day window (`src/storage/crashLogger.ts:113`) with `MAX_IDB_ENTRIES = 500` (`:77`, pruned at `:864`), and captured ideas are sliced to `MAX_CAPTURED_IDEAS_COUNT = 500` (`src/storage/capturedIdeasStore.ts:99`, constant in `src/domain/suggestionsBacklog.ts:20`). No cap grew.

## Unresolved

- **[MED] The only erase route is the developer console** — a breeder's "delete everything" is reachable only through `WIPE RECORDS` / `FACTORY RESET` behind the arming switch and a typed phrase, or the recovery modal that appears after storage is already gone; settings offers nothing. `Explain it like I'm 5:` the app can delete the records, but the button lives in a console a normal user is not shown. Owner action: say whether a settings-level erase is intended; if yes, wire it to `onClearAllRecords` and re-run §2 against it.
- **[MED] Quota exhaustion unverified** — the recovery code and its 14 tests pass, but no scratch origin was filled until the browser refused a write, so the user-visible message, the retry and the export-while-full route are unknown. `Explain it like I'm 5:` we know the code handles a full disk, we did not watch a full disk happen. Owner action: run §3 on a profile with a small quota override, or accept the machine half and record the gap.
- **[MED] Engine parity at value level unverified** — two engines, four green suites, no same-fixture comparison. `Explain it like I'm 5:` both storage engines pass their own tests, but nobody has checked they give the same answers for the same animals. Owner action: run §4 with one exported fixture through both engines and record `fields`/`mismatches`.
- **UNVERIFIED (browser, this runner):** the wipe, quota and parity rows above — needs a Chromium binary (`npx playwright install chromium`, ~150 MB) or the cloud browser.
- **UNVERIFIED (device, `HUM-3`):** the native backup vault's encryption at rest and its restore round trip.

## Files Changed

- `prompts/preflight/uni/reports/data-lifecycle.md` (this report)

SEVERITY: crit=0 high=0 med=3 low=0 info=0
