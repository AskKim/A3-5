<!-- SPDX-FileCopyrightText: 2024-2026 AskKim -->
<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->
# Regression Audit | 2026-12-03T13:02:28Z | Buffy (Codebuff, Freebuff) | run 3 | freebuff/c6d4b256055330dd8245c665 @ 114da462 == FETCH_HEAD (origin/main)
SCORE: 92
ISSUES: 1 (crit=0 high=0 med=0 low=1)
BEHAVIOUR: families=6 verified=6 derived=0 fixtures=9
UPGRADE: schema 6 -> 6 (sqlite 10) | UNVERIFIED (no released tag or previous build in this working copy; rehearsal handed to backup-check)

## Verdict

`SCORE: 92` — PASS (flagged=0 unresolved=1).

## Inventory

**Track A — expectation integrity.** The diff base is `FETCH_HEAD...HEAD`, both `114da462`, 0 commits:
this branch is at the remote tip. The local `origin/main` ref is stale (`e7ce586d`, 1,680 files of
drift) and was deliberately not used. No test, fixture or snapshot is in scope, so no expectation
moved, no assertion was loosened and no `.skip`/`.todo` exists in `src/`.

**Track B — golden values.** Six families, 9 pinned files, 88 tests, all green on this tree:

| Family | Pinned by | sha256[16] | bytes | Pinned pair |
| --- | --- | --- | --- | --- |
| Inheritance / genetics | `geneticsEngine.test.ts` (+`pedigreeAnalysis`) | 039a9d85e8301d60 / cae3c916fecf088a | 25040 / 10983 | genotype `Aat Bb Cchd D_ ee Ww Enen` round-trips unchanged; unrelated parents → `conflicts: []` |
| Lineage / pedigree | `pedigreeCalculator.test.ts` | 87e76e3943ca8aa5 | 15790 | unrelated sire/dam → `coiPercent: 0`, `risk.code: 'OUTCROSS'` |
| Dates / schedules | `scheduler.test.ts` (+`modelsDateParsing`) | 41f47db743c25405 / 1273594b61c0dbac | 6007 / 2955 | overdue high task → `isEscalated: true`, `effectivePriority: 'High'` |
| Schema version / refusal | `upgradeGate.test.ts` (+`schemaMigrations`) | 76c0fdb491f1d468 / 30bfafa4a01a0fdc | 6342 / 9849 | paused gate → `status: 'blocked_paused'` |
| Archived-row mapping | `syncAndExports.test.ts` | 5ad6687a06eec0e2 | 35123 | 1 new + 1 changed animal → `animalsAdded: 1`, `animalsUpdated: 1` |
| Seeded sample data | `sampleData.test.ts` | 044cfe0dd537b439 | 5964 | sample herd → `fullCount: 3`, ids flagged `isSampleTestingId` |

Every hash the previous report recorded is unchanged; `pedigreeAnalysis.test.ts` and
`modelsDateParsing.test.ts` are added as explicit rows (7 → 9 fixtures) because they were only named in
parentheses before, which is more evidence, not moved behaviour. All expected values are hand-written
constants in the fixtures, never regenerated from the build under audit.

**Track C — upgrade facts, verbatim.** backup schema `schemaVersion: 6` (`public/version.json:3`),
`minDirectUpgradeSchema: 4` (`public/version.json:4`), `CURRENT_BACKUP_SCHEMA_VERSION = 6`
(`src/domain/models.ts:3083`), `CURRENT_APP_VERSION = '0.1.0-alpha.3'` (`src/domain/upgradeGate.ts:17`),
SQLite schema `SQLITE_SCHEMA_VERSION = 10` (`src/storage/webSqliteSchema.ts:17`). No bump since the last
report, so no migration pairing is owed. Both refusal directions stay pinned by `upgradeGate.test.ts`
and `syncAndExports.test.ts`, both green.

## Unresolved

- **Upgrade rehearsal (§6, shell half).** `git tag` returns 0 tags in this working copy, so there is no
  previous released build to install, upgrade and inspect; the four post-upgrade counts are unmeasured.
  Owner action: run it in `backup-check` on a device holding the last build, or fetch a tagged release
  into the worktree and re-run this step.

## Files Changed

- `prompts/preflight/uni/reports/regression-audit.md` (this report)
- `prompts/preflight/uni/reports/_triage.md` (one appended line, by the launcher)

SEVERITY: crit=0 high=0 med=0 low=1 info=0
