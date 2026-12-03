<!-- SPDX-FileCopyrightText: 2024-2026 AskKim -->
<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->
# Data Lifecycle | 2026-12-03T02:52:00Z | Buffy (Codebuff, Freebuff) | freebuff/02e04065791bceafa64f341c@bae76063
SCORE: 74
WIPE: rows=7 removed=UNVERIFIED left=UNVERIFIED
QUOTA: UNVERIFIED | retry=UNVERIFIED | export=UNVERIFIED
PARITY: fields=0 mismatches=0 (engine suites green; value-level comparison not performed)
RETENTION: ok | crash-logs=7 days / 500 entries | ideas-cap=500

## Verdict

`SCORE: 74` — FLAG (flagged=3 unresolved=3). The machine half of quota and both engines' suites are green; the user-facing erase route and the value-level engine comparison could not be driven from this VM.

## Inventory

**Erase completeness.** Seven storage surfaces were inspected in code: the workspace store (`pedigree_local_db` and its object stores, observed created in the browser run), the OPFS vault directory (one entry observed), the rolling-backup store (`pedigree_rolling_backups`), the diagnostics store (`pedigree_diagnostics_v1`), the sync store (`pedigree_sync_v1`), `localStorage`/`sessionStorage` keys and the service-worker precache (151 entries in the built shell). No settings-level "delete everything" action was found by name: the only start-over control in the tree is `WipedStorageRecoveryModal`'s "Start Over with an Empty Workspace" (recovery path, `src/components/WipedStorageRecoveryModal.tsx:397`). The wipe was therefore not executed and no row is claimed removed or left.

**Quota.** The machine half passes: `src/storage/__tests__/quotaRecoveryAndIdbAdapters.test.ts` green inside a 51-test, 4-file run. Filling a scratch origin until the browser refuses a write, and watching the recovery message and the export-while-full route, was not performed; those three fields are UNVERIFIED rather than green.

**Engine parity.** `schemaMigrations`, `webSqliteAdapterCollections`, `sqliteSnapshotReaders` and `quotaRecoveryAndIdbAdapters` all pass (51 tests), which proves both engines keep their own contracts. The §4 comparison — one fixture loaded into both engines, then counts, ids, list order, one genetics aggregate, CSV column order and backup shape compared field by field — was not run, so `PARITY` records zero fields compared and claims no mismatch. It is not a pass.

**Retention.** Caps are present and unchanged: `crashLogger` defaults to a 7-day window with `MAX_IDB_ENTRIES = 500` (`src/storage/crashLogger.ts:77,113`), `MAX_CAPTURED_IDEAS_COUNT = 500` (`src/domain/suggestionsBacklog.ts:20`) is enforced by slicing (`capturedIdeasStore.ts:99`). No cap grew.

## Unresolved

- **[MED] Erase route cannot be proven from the tree as read** — the privacy promise ("on your device") is only as good as a wipe the user can reach; the only start-over affordance found is the wiped-storage recovery modal. `Explain it like I'm 5:` we could not find the button that deletes everything, so we cannot say the data really goes away. Owner action: name the intended erase route (settings action or documented procedure); if it exists under another label, point at it and this row re-runs against it.
- **[MED] Quota exhaustion unverified** — the recovery code and its tests pass, but no scratch origin was filled until the browser refused a write. Owner action: run §3 on a browser profile with a small quota override, or accept the machine half as evidence and record the gap.
- **[MED] Engine parity at value level unverified** — two suites pass; the same-fixture comparison did not run. Owner action: run §4 with one exported fixture through both engines and record `fields`/`mismatches`.

## Files Changed

- `prompts/preflight/uni/reports/data-lifecycle.md` (this report)
- `prompts/preflight/uni/reports/_triage.md` (one appended line, by the launcher)

SEVERITY: crit=0 high=0 med=3 low=0 info=0
