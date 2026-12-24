<!-- SPDX-FileCopyrightText: 2024-2026 AskKim -->
<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->
# Regression Audit | 2026-12-24T07:25:49Z | Buffy (Codebuff, Freebuff) | run 4 | freebuff/91263f0aa3b962e2f8bfd190 @ dbbf42859 == origin/main
SCORE: 88
ISSUES: 1 (crit=0 high=1 med=0 low=0)
BEHAVIOUR: families=6 verified=6 derived=0 fixtures=9
UPGRADE: schema 6 -> 6 (sqlite 19) | UNVERIFIED (no previous released build in this checkout, and npm install/browser are barred in this read-only step; rehearsal handed to backup-check)

## Verdict

`SCORE: 88` — FLAG (flagged=1 unresolved=1).

## Inventory

**Track A — expectation integrity.** The branch diff `origin/main...HEAD` is empty (`dbbf42859 == origin/main`), so no test, fixture or snapshot is in this diff. Checked against the previous report's baseline `114da462`: 7 of 9 pinned fixture hashes moved, and each moved with matching production changes in its own module in `114da462..HEAD` (geneticsEngine 4/3, pedigreeCalculator 3/2, scheduler+models 6+/1, upgradeGate 7/4, webSqliteSchema 16/11, syncAndExports 37/17, sampleData 19/7); `pedigreeCalculator.test.ts` and `scheduler.test.ts` are unchanged. No `.skip`, `.todo`, `xit` or new `as any`/`@ts-ignore`/`@ts-expect-error` is in the §3 test tree.
[HIGH] Track A — main is red from two stale Clear All tests left behind by commit `1e21c0f3c`: `src/components/SuggestionsBacklogScreen.tsx:752` now opens an inline confirm group on Clear All, while `src/components/__tests__/componentsScreenResiduals.test.tsx:886` and `src/components/__tests__/suggestionsIdeasPort.render.test.tsx:112` click Clear All and then wait for `clear` without pressing `Confirm Clear All`.
Explain it like I'm 5: the screen now asks "are you sure?" but the two tests still think one tap clears everything, so those tests fail.
PASS: all other §3 modules exist; `src/domain/models.ts` is now a re-export barrel and `CURRENT_BACKUP_SCHEMA_VERSION` moved to `src/domain/models/helpers.ts:1233` (recorded below, not chased).

**Track B — golden values.** 6 families, 9 pinned files, all expected values are hand-written constants, none regenerated.

| Family | Pinned by | sha256[16] / bytes | Pinned pair |
| --- | --- | --- | --- |
| Inheritance / genetics | `geneticsEngine.test.ts`, `pedigreeAnalysis.test.ts` | 4751430e9553ce46/26687, 334fd90909d08c9e/14533 | `inferHiddenAlleles` on rewSire+agoutiDam+redKit → `conflicts` length 0, locus A `{A,A}` (geneticsEngine.test.ts:162-168) |
| Lineage / pedigree | `pedigreeCalculator.test.ts` | 87e76e3943ca8aa5/15790 | unrelated sire/dam → `coiPercent: 0`, `risk.code: 'OUTCROSS'` (pedigreeCalculator.test.ts:25-27) |
| Dates / schedules | `scheduler.test.ts`, `modelsDateParsing.test.ts` | 41f47db743c25405/6007, 746142c7c6b8a5d2/2881 | nestbox tomorrow → `isEscalated: true`, `effectivePriority: 'High'` (scheduler.test.ts:65-66) |
| Schema version / refusal | `upgradeGate.test.ts`, `schemaMigrations.test.ts` | ddc9b727c2eb1b57/7869, 6aa8a01a42aaaa4f/12343 | paused gate (`allowUpdates: false`) → `status: 'blocked_paused'` (upgradeGate.test.ts:56) |
| Archived-row mapping | `syncAndExports.test.ts` | fe986d99b6038389/38057 | 1 new + 1 changed animal → `animalsAdded: 1`, `animalsUpdated: 1` (syncAndExports.test.ts:108-109) |
| Seeded sample data | `sampleData.test.ts` | 1e61649dd5d30101/20587 | Quail sample → `fullCount: 9`, `active.length: 12` (sampleData.test.ts:182-183); Rabbit seeded conflicts `[]` (line 127) |

**Track C — upgrade facts, verbatim.** backup schema `schemaVersion: 6` (`public/version.json:3`), `minDirectUpgradeSchema: 4` (`public/version.json:4`), `CURRENT_BACKUP_SCHEMA_VERSION = 6` (`src/domain/models/helpers.ts:1233`; `src/domain/models.ts` is now a re-export barrel), `CURRENT_APP_VERSION = '0.1.0-alpha.4'` (`src/domain/upgradeGate.ts:21`), SQLite schema `SQLITE_SCHEMA_VERSION = 19` (`src/storage/webSqliteSchema.ts:17`).
No backup-schema bump since the previous report (6 -> 6), so no migration pairing is owed. SQLite moved 10 -> 19 in history, carried by `applySchemaMigrations` (`src/storage/webSqliteSchema.ts`) and pinned by `schemaMigrations.test.ts` (hash moved with 16 schema edits).
Both refusal directions stay pinned: newer backup refused at `src/domain/__tests__/syncAndExports.test.ts:43` (`parseWorkspaceBackupJson`), newer database refused at `src/domain/__tests__/upgradeGate.test.ts:135` (`blocked_newer_database`); neither was turned into a silent rewrite.

## Unresolved

- **HIGH red-main tests.** At the audited tip `dbbf42859` the two Clear All tests fail after `SuggestionsBacklogScreen.tsx:752`; this report fixes nothing. After the snapshot, main landed CI-FIX-7 (`56932e5aa`, `9f29ac471`) which adds the Confirm Clear All click in both files, so the finding is expected to be cleared on the tip this report lands on. Files: `src/components/__tests__/componentsScreenResiduals.test.tsx:886`, `src/components/__tests__/suggestionsIdeasPort.render.test.tsx:112`.
- **Upgrade rehearsal (§6).** No previous released build is present and this step forbids `npm install` and a browser; the four post-upgrade counts are unmeasured. Handed to `backup-check`.

## Files Changed

- `prompts/preflight/uni/reports/regression-audit.md` (this report)
- `prompts/preflight/uni/reports/_triage.md` (one appended line)

SEVERITY: crit=0 high=1 med=0 low=0 info=0
