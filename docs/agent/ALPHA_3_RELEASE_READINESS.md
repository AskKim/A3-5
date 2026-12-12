SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Alpha 3 release readiness

## PART 1 — FOR HUMANS

The code is green. Nothing in the app stops a release now. What stops it is your four decisions, three
refactors nobody has started, and an old sweep.

## PART 2 — FOR AI / DEVELOPERS

Measured on `main` at `f90aff6c`, 2026-12-12.

### Passes today

- `npm run verify` **exit 0**: `verify:gates` PASS, **603 of 603 test files**, coverage floor green.
- `npm run build` exit 0; `verify:chunks` PASS, every bundle budget held. Ceiling **4488** in
  `scripts/chunk-budget.json`, not moved.
- `verify:versions` PASS (9 checks, `0.1.0-alpha.3`, schema 6, versionCode 2).
- `preflight:lint` OK; `audit:docs` 0 findings.
- Preflight CI and Repo Guardrails passed on `f90aff6c`. CI #2594 was still queued when this was read.

### The wart gate still stands

```
WART_TOTAL crit=0 high=12 med=28 low=20 info=38   WARTS_NOT_RUN=0
WART_GATE: FAIL — critical or high findings are open.
```

12 rows, **9 distinct findings**: 4 yours, 3 unowned refactors, 1 stale sweep, 1 CI row awaiting a
run's step list (`CI #2592` did pass on `1ed4120`). Two rows are one step repeating another step's row.

### Closed this session

| Finding | How it closed | Evidence |
| --- | --- | --- |
| Exporters tab opened with every exporter module off | Fixed: `kindling-records-csv` mapped to `csv-exporter`, plus a guard test | 18 tests pass |
| Two breeding tests asserted the old `Junior` newborn | Fixed to the model: `Kit`, and tattoo `D1-K2` | 43 tests pass |
| Nine tests asserted doors the hidden-module cut removed | Fixed to `MODULE_STATUS` and the Kits chip | 90 tests pass |
| `agent-optimization-audit` ledger row read high=1 | False: its own report says high=0 since run 12 | row corrected, dated note |

**Data-loss fault, its own row.** `SpeciesProfile.juniorAgeMonths` was never stored, so a restore reset a
custom junior age (a cavy at 5 months) to the 6-month rabbit default, and the restore check failed.
Fixed in four named places: the column in `species_profiles` (`src/storage/sqliteSchema.ts`), the
forward-only `ALTER TABLE species_profiles ADD COLUMN junior_age_months` (`src/storage/webSqliteSchema.ts`),
the write in `upsertSpeciesRow` (`src/storage/sqliteRowWriters.ts`), the read in `mapSpeciesProfileRow`
(`src/storage/sqliteRowMappers.ts`). Proven by `snapshotRestoreRoundTrip`, which failed before and passes now.

### Red, and yours

1. **Tag and release** — the tag `v0.1.0-alpha.3` and the dispatch are yours (`release-dispatch`,
   `release-final-go-no-go`).
2. **Search Console plus sitemap** — verify the property and submit the sitemap (`account-search-console`,
   `account-bing`).
3. **`lightningcss` licence** — 12 MPL-2.0 build-time packages: accept on the record or replace it.
4. **Installed-client upgrade** — needs a tagged build or a device holding the last build
   (`device-apk-upgrade`).

Also still open, and still yours: the two OAuth device proofs (`account-oauth-two-device-proofs`) — a real
account pushing a delta from one device and reading it on another — and the AI Studio key rotation
(`settings-rotate-leaked-key`).

Not yours, not started: 13 files over 2,000 lines, 90 functions over 250 lines, the 1,375-line
`useWorkspaceStore` body. The sweep stays stale (17 steps, a day); stamping it without running it would
be a lie.

### The deploy

**Green.** Pages run **49034192224** on **`952ddae17`** completed success, and the site answers 200 with
the fresh bundle `assets/index-BXI_gtXb.js` where the failed run served `index-BKSDFeJS.js`. It was the
first green deploy after the ten reds.

### The three refactor highs, judged

None of them can break the release if left alone: she ships a data registry, and a long store body is
ugly, not lethal. Details and the measured plan are in
[`REFACTOR_PLAN_WORKSPACE_STORE.md`](REFACTOR_PLAN_WORKSPACE_STORE.md). Two corrections come from that
plan: the store body is 1,436 lines (not 1,375) and **no block in it is over 80 lines**, because
`storeSliceBoundary` pins that; and the "13 files over 2,000 lines" list is stale — every named file is
now 24–897 lines, leaving two files over the line.

### Her order

1. Accept or reject `lightningcss`, then run the release dispatch on `main` — that unblocks the site, the
   APK and the installed-upgrade proof in one move.
2. Verify Search Console and submit the sitemap, and do the two OAuth device proofs on the same devices.
   Without these the release ships, but the crawl evidence and the sync proof stay missing.
