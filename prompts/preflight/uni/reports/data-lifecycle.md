# Data Lifecycle | 2026-12-02T16:40:00Z | freebuff | freebuff/c6d4b256055330dd8245c665@b935c9c0
SCORE: 62
WIPE: rows=9 removed=UNVERIFIED left=UNVERIFIED
QUOTA: UNVERIFIED | retry=UNVERIFIED | export=UNVERIFIED
PARITY: fields=6 mismatches=UNVERIFIED
RETENTION: ok | crash-logs=7-day default (3/7/14 allowed) ideas-cap=500

## Verdict

FLAG (flagged=3 unresolved=3) over SCORE 62 — the storage-layer halves are proven by the suites
below, but the three live measurements (wipe, quota exhaustion, engine parity on one fixture) could
not run here: this runner has no Chromium binary (`~/.cache/ms-playwright` absent), so there is no
scratch profile to wipe, fill or compare. They are named, not simulated.

## Inventory

- `WIPE` — 9 surfaces enumerated from the code and the app's own reset route: workspace record store
  (IndexedDB / sql.js in OPFS), OPFS vault directory and archives, photo blobs and live `blob:` URLs,
  `crashLogger` sessions, `capturedIdeasStore` rows, owned `localStorage`/`sessionStorage` keys
  (including the cross-tab lock marker), service-worker caches, precached-asset manifest, and the
  native backup vault (`HUM-3`, owner row). **Not exercised**: no browser session this run.
- `QUOTA` — the machine half ran and passed:
  `npx vitest run src/storage/__tests__/quotaRecovery.test.ts src/storage/__tests__/quotaRecoveryAndIdbAdapters.test.ts src/storage/__tests__/schemaMigrations.test.ts src/storage/__tests__/webSqliteAdapterCollections.test.ts src/storage/__tests__/sqliteSnapshotReaders.test.ts`
  → exit 0, **5 files / 68 tests passed** in 2.81 s. Those tests cover the recoverable-state surfacing
  and the retry-after-freeing-space path in `src/storage/`. The live "fill the origin until a write
  fails and read the message the app shows" step is unmeasured.
- `PARITY` — the six comparison fields are record count per species, record ids, list ordering, one
  genetics aggregate, CSV export column order, JSON backup shape. `schemaMigrations` and
  `sqliteSnapshotReaders` passing shows both engines read the same schema version, but no fixture
  was loaded into both engines this run, so **mismatches are unmeasured** rather than zero.
- `RETENTION` — `crashLogger` retention is capped at 3/7/14 days with 7 as the default and anything
  else reset to 7 (`crashLogger.ts:353,373-374`); pruning runs at lines 578/664/828/900;
  `MAX_CAPTURED_IDEAS_COUNT = 500` (`src/domain/suggestionsBacklog.ts:20`). No cap silently grew.
- Labels: the app's "on your device / local / offline" wording still matches what the suites prove
  about storage location; the deletion claim itself is the unmeasured half above.

## Unresolved

| # | Severity | Finding | Owner action that closes it |
| --- | --- | --- | --- |
| D-1 | MED | Erase completeness unmeasured: the 9-surface wipe has not been exercised on a live build, so "delete everything removes everything" is unproven for this revision. | Run this step on a runner with Chromium (`npx playwright install chromium`), wipe a scratch profile, and record `WIPE: rows=9 removed=9 left=0`. |
| D-2 | MED | Quota exhaustion unmeasured on a live origin; only the recovery unit path is proven. | Fill the scratch origin with generated fixtures until the write fails, record the user-facing message and the successful retry. |
| D-3 | MED | Engine parity unmeasured: both engines share a schema (tests pass) but no single fixture was compared across them. | Load one fixture into each engine and record `PARITY: fields=6 mismatches=<n>`, naming any mismatch. |

## Files Changed

`prompts/preflight/uni/reports/data-lifecycle.md`, plus one appended line in
`prompts/preflight/uni/reports/_triage.md`. Nothing under `src/`, `public/`, the wrapper or config.

SEVERITY: crit=0 high=0 med=3 low=0 info=0
