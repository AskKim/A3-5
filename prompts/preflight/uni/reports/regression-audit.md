<!-- SPDX-FileCopyrightText: 2024-2026 AskKim -->
<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->
# Regression Audit | 2026-12-25T08:49:00Z | Buffy (Freebuff) | run 8 | scorecard-job4-sweep-2026-12-25 @ 8565af041 == origin/main
SCORE: 100
ISSUES: 0 (crit=0 high=0 med=0 low=0)
BEHAVIOUR: families=6 verified=6 derived=0 fixtures=9
UPGRADE: schema 6 -> 6 (sqlite 19) | UNVERIFIED (no previous released build in this checkout, and npm install/browser are barred in this read-only step; rehearsal handed to backup-check)

## Verdict

`SCORE: 100` — PASS (flagged=0 unresolved=0). The focused 9-file §3 suite passes 111/111 on this tip `8565af041`; the prior Clear All HIGH stayed fixed in that suite history and is not reopened here. No open regression issue. Between `10e732051` and `8565af041` 46 Phase-A scope files changed (including settings, speciesEditor, storage and domain files); none of the 9 pinned fixture or test files changed.

## Inventory

**Track A — expectation integrity.** The branch diff `origin/main...HEAD` is empty (`8565af041 == origin/main`), so no test, fixture or snapshot is in this diff. Checked against the previous report's baseline: all 9 pinned fixture files of the 6 families are unchanged (`git diff 10e732051..8565af041` on them is empty; same sha256 and size). The previous scan found no `.skip`, `.todo`, `xit` or new `as any`/`@ts-ignore`/`@ts-expect-error` in the §3 test tree, and those pinned files did not change. All §3 modules exist; `src/domain/models.ts` is still a re-export barrel and `CURRENT_BACKUP_SCHEMA_VERSION` is at `src/domain/models/helpers.ts:1276`. No HIGH/MED/LOW issue remains.

**Track B — golden values.** 6 families, 9 pinned files, all expected values are hand-written constants, none regenerated. Focused run on this tip `8565af041` (2026-12-25): `npx vitest run` on the 9 files, 9 test files / 111 tests passed, exit 0.

| Family | Pinned by | sha256[16] / bytes | Pinned pair |
| --- | --- | --- | --- |
| Inheritance / genetics | `geneticsEngine.test.ts`, `pedigreeAnalysis.test.ts` | 4751430e9553ce46/26687, 334fd90909d08c9e/14533 | `inferHiddenAlleles` on rewSire+agoutiDam+redKit → `conflicts` length 0, locus A `{A,A}` (geneticsEngine.test.ts:162-168) |
| Lineage / pedigree | `pedigreeCalculator.test.ts` | 87e76e3943ca8aa5/15790 | unrelated sire/dam → `coiPercent: 0`, `risk.code: 'OUTCROSS'` (pedigreeCalculator.test.ts:25-27) |
| Dates / schedules | `scheduler.test.ts`, `modelsDateParsing.test.ts` | 41f47db743c25405/6007, 746142c7c6b8a5d2/2881 | nestbox tomorrow → `isEscalated: true`, `effectivePriority: 'High'` (scheduler.test.ts:65-66) |
| Schema version / refusal | `upgradeGate.test.ts`, `schemaMigrations.test.ts` | ddc9b727c2eb1b57/7869, 6aa8a01a42aaaa4f/12343 | paused gate (`allowUpdates: false`) → `status: 'blocked_paused'` (upgradeGate.test.ts:56) |
| Archived-row mapping | `syncAndExports.test.ts` | fe986d99b6038389/38057 | 1 new + 1 changed animal → `animalsAdded: 1`, `animalsUpdated: 1` (syncAndExports.test.ts:108-109) |
| Seeded sample data | `sampleData.test.ts` | 1e61649dd5d30101/20587 | Quail sample → `fullCount: 9`, `active.length: 12` (sampleData.test.ts:182-183); Rabbit seeded conflicts `[]` (line 127) |

**Track C — upgrade facts, verbatim.** backup schema `schemaVersion: 6` (`public/version.json:3`), `minDirectUpgradeSchema: 4` (`public/version.json:4`), `CURRENT_BACKUP_SCHEMA_VERSION = 6` (`src/domain/models/helpers.ts:1276`; `src/domain/models.ts` is a re-export barrel), `CURRENT_APP_VERSION = '0.1.0-alpha.4'` (`src/domain/upgradeGate.ts:21`), SQLite schema `SQLITE_SCHEMA_VERSION = 19` (`src/storage/webSqliteSchema.ts:17`).
No backup-schema bump since the previous report (6 -> 6), so no migration pairing is owed. SQLite moved 10 -> 19 in history, carried by `applySchemaMigrations` (`src/storage/webSqliteSchema.ts`) and pinned by `schemaMigrations.test.ts` (hash unchanged).
Both refusal directions stay pinned: newer backup refused at `src/domain/__tests__/syncAndExports.test.ts:43` (`parseWorkspaceBackupJson`), newer database refused at `src/domain/__tests__/upgradeGate.test.ts:135` (`blocked_newer_database`); neither was turned into a silent rewrite.

## Unresolved

- **Upgrade rehearsal (§6).** No previous released build is present and this step forbids `npm install` and a browser; the four post-upgrade counts are unmeasured. Handed to `backup-check`. No open regression issue.

## Files Changed

- `prompts/preflight/uni/reports/regression-audit.md` (this report)

SEVERITY: crit=0 high=0 med=0 low=0 info=0
