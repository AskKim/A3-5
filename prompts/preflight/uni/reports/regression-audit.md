<!-- SPDX-FileCopyrightText: 2024-2026 AskKim -->
<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->
# Regression Audit | 2026-12-03T02:47:00Z | Buffy (Codebuff, Freebuff) | run 2 | freebuff/02e04065791bceafa64f341c @ bae76063 == origin/main
SCORE: 92
ISSUES: 1 (crit=0 high=0 med=0 low=1)
BEHAVIOUR: families=6 verified=6 derived=0 fixtures=7
UPGRADE: schema 6 -> 6 (sqlite 10) | UNVERIFIED (no released tag or previous build in this working copy; rehearsal handed to backup-check)

## Verdict

`SCORE: 92` — PASS (flagged=0 unresolved=1).

## Inventory

**Track A — expectation integrity.** `git fetch origin main` then `git diff origin/main...HEAD` is empty: this branch is at `origin/main` (`bae76063`, 0 commits ahead), so no test, fixture or snapshot is in scope and no expectation moved. Nothing to flag.

**Track B — golden values.** Six families, each pinned by an executed suite (9 files, 88 tests, all green):

| Family | Pinned by | sha256[16] | bytes |
| --- | --- | --- | --- |
| Inheritance / genetics | `src/domain/__tests__/geneticsEngine.test.ts` (+`pedigreeAnalysis`) | 039a9d85e8301d60 | 25040 |
| Lineage / pedigree | `src/domain/__tests__/pedigreeCalculator.test.ts` | 87e76e3943ca8aa5 | 15790 |
| Dates / schedules | `src/domain/__tests__/scheduler.test.ts` (+`modelsDateParsing`) | 41f47db743c25405 | 6007 |
| Schema version / refusal | `src/domain/__tests__/upgradeGate.test.ts` (+`schemaMigrations`) | 76c0fdb491f1d468 / 30bfafa4a01a0fdc | 6342 / 9849 |
| Archived-row mapping | `src/domain/__tests__/syncAndExports.test.ts` | 5ad6687a06eec0e2 | 35123 |
| Seeded sample data | `src/domain/__tests__/sampleData.test.ts` | 044cfe0dd537b439 | 5964 |

All six hashes match the previous report's family set, and every expected value comes from the fixtures' own hand-written constants, not from the build under audit; nothing moved with no diff.

**Track C — upgrade facts, verbatim.** backup schema `schemaVersion: 6` (`public/version.json`), `CURRENT_BACKUP_SCHEMA_VERSION = 6` (`src/domain/models.ts:3078`), `CURRENT_APP_VERSION = '0.1.0-alpha.3'` (`src/domain/upgradeGate.ts:17`), `minDirectUpgradeSchema: 4` (`public/version.json`), SQLite schema `10` (`src/domain/improvements/entries/imp-205.ts` pins it). No bump since the last report, so no migration pairing is owed. Both refusal directions are pinned by `upgradeGate.test.ts` and `parseWorkspaceBackupJson`'s version band in `syncAndExports.test.ts`, both green.

## Unresolved

- **Upgrade rehearsal (§6, shell half).** `git tag` is empty in this working copy: there is no previous released build to install, upgrade and inspect, so the four post-upgrade counts are unmeasured. Owner action: keep this row deferred to `backup-check` on a device with the last build, or fetch a tagged release into the worktree and re-run.

## Files Changed

- `prompts/preflight/uni/reports/regression-audit.md` (this report)
- `prompts/preflight/uni/reports/_triage.md` (one appended line, by the launcher)

SEVERITY: crit=0 high=0 med=0 low=1 info=0
