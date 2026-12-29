# Regression Audit — 2026-12-29 — freebuff — main @ 234b35186

## Verdict

PASS. Golden-value and schema/upgrade facts hold on current main.

## Inventory

| Area | Result |
| --- | --- |
| Golden-value tests | `npx vitest run` on 7 focused files (geneticsEngine, pedigreeAnalysis, pedigreeCalculator, scheduler, modelsDateParsing, upgradeGate, schemaMigrations, syncAndExports, sampleData) — 7 files / 79 tests passed, exit 0 |
| Backup schema | `public/version.json` `schemaVersion: 6`, `minDirectUpgradeSchema: 4`; `CURRENT_BACKUP_SCHEMA_VERSION = 6`; no schema bump |
| App / SQLite schema | `CURRENT_APP_VERSION = 0.1.0-alpha.4`; `SQLITE_SCHEMA_VERSION = 19`; migrations pinned by `schemaMigrations.test.ts` |
| Refusal directions | Newer backup and newer database refusal tests pass in focused run |

## Unresolved

Upgrade rehearsal against a previously released build is not possible here (no prior build and no browser); handed to release verification. Not a regression finding.

## Files Changed

`prompts/preflight/uni/reports/regression-audit.md`, `prompts/preflight/uni/reports/_triage.md`

SEVERITY: crit=0 high=0 med=0 low=0 info=0
