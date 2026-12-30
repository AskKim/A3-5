# Regression Audit | 2026-12-30T02:13:07Z | Buffy (Freebuff) | run 2026-12-30-1 | main @ be91a4c9d == origin/main

SCORE: 100
ISSUES: 0 (crit=0 high=0 med=0 low=0)
BEHAVIOUR: families=6 verified=6 derived=0 fixtures=10
UPGRADE: schema 6 -> 6 (sqlite 21) | UNVERIFIED (no previous released build or browser)

## Verdict

PASS. Diff against `origin/main` is empty; no test expectation changed, golden-value suites pass, and schema/refusal facts hold on current main.

## Inventory

Track A: `git fetch origin main && git diff origin/main...HEAD` is empty; no changed/deleted/renamed test, fixture or snapshot files, no assertion loosening or skipped test.

Focused tests: `npx vitest run` on 10 pinned files — 10 files / 135 tests passed, exit 0.

Golden pairs and fixture hashes (sha256 first 16, bytes):
- Genetics: `parseGenotypeString('Aat Bb Cchd D_ ee Ww Enen','Rabbit')` → locus A `A/at`; `geneticsEngine.test.ts` `a4ef91e0acf50cca` 26,765 B.
- Lineage: unrelated sire+dam+kit → `calculateAnimalCoi` `coiPercent=0`, risk `OUTCROSS`; `pedigreeCalculator.test.ts` `87e76e3943ca8aa5` 15,790 B; `pedigreeAnalysis.test.ts` `334fd90909d08c9e` 14,533 B.
- Dates: nestbox task due tomorrow → `isEscalated=true`, `effectivePriority='High'`; `scheduler.test.ts` `41f47db743c25405` 6,007 B; `dateAndAgeHelpers.test.ts` `ea3894b8c0c00493` 9,185 B.
- Schema/refusal: `allowUpdates: false` → `status='blocked_paused'`, `canProceedWithDirectSwSwap=false`; `upgradeGate.test.ts` `ddc9b727c2eb1b57` 7,869 B; `src/storage/__tests__/schemaMigrations.test.ts` `b7522cbb1dd05927` 12,360 B; `speciesMigration.test.ts` `f7c699b16b8e4a01` 10,965 B.
- Archived-row mapping: merge local/incoming → `animalsAdded=1`, `animalsUpdated=1`; `syncAndExports.test.ts` `5a13a4f726d3e4e6` 38,124 B.
- Seeded sample: cross female breed → `New Zealand × Californian`; `sampleData.test.ts` `3f1f2c8c25291074` 21,009 B.

Track C facts: `public/version.json` `schemaVersion: 6`, `minDirectUpgradeSchema: 4`; `CURRENT_BACKUP_SCHEMA_VERSION = 6` (`src/domain/models/helpers/schemaAndSnapshots.ts:18`); `CURRENT_APP_VERSION = '0.1.0-alpha.4'` (`src/domain/upgradeGate.ts:21`); `SQLITE_SCHEMA_VERSION = 21` (`src/storage/webSqliteSchema.ts:17`). No schema bump in diff; refusal tests pass in the focused run.

## Unresolved

Upgrade rehearsal against a previously released build is UNVERIFIED (no prior build and no browser); deferred to `backup-check` / release verification. Not a regression finding.

## Files Changed

`prompts/preflight/uni/reports/regression-audit.md`, `prompts/preflight/uni/reports/_triage.md`

SEVERITY: crit=0 high=0 med=0 low=0 info=0
