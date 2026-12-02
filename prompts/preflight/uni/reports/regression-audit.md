<!-- SPDX-FileCopyrightText: 2024-2026 AskKim -->
<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->
# Regression Audit | 2026-12-02T17:04:15Z | freebuff (sweep) | run 2 | freebuff/c6d4b256055330dd8245c665 @ b935c9c0 == FETCH_HEAD

## Verdict

SCORE: 92
PASS (flagged=1 unresolved=1)

## Inventory

ISSUES: 1 (crit=0 high=0 med=0 low=1)
BEHAVIOUR: families=6 verified=6 derived=0 fixtures=9
UPGRADE: schema 6 -> 6 (sqlite 10) | UNVERIFIED (no previous released build in this working copy; rehearsal stays with `backup-check`)
DIFF: `FETCH_HEAD...HEAD` is empty — `b935c9c0` is both HEAD and the fetched main tip, and the working tree's uncommitted changes are `.github/workflows/release.yml` plus `prompts/preflight/uni/reports/*`, with no test, fixture or snapshot among them. `git diff origin/main...HEAD` still fails with `fatal: Needed a single revision` (only `FETCH_HEAD` exists), so the fallback base named in §2 is what ran.

### Track A — Expectation Integrity
- PASS: no changed, deleted or renamed file under `__tests__/`, no changed `testFixtures.ts`, no `*.snap`, no changed `toEqual(` / `toMatchInlineSnapshot(` hunk, no new `.skip`/`.todo`/`xit`, no assertion loosened to `toBeTruthy`/`toBeDefined`, and no new `as any` / `@ts-ignore` / `@ts-expect-error` in a test file. The diff is empty, so the run has nothing in scope rather than a clean claim over an unread diff.

### Track B — Golden Values (pinned fixture hashes, re-measured this run)
- PASS: Inheritance/genetics — `geneticsEngine.test.ts` `sha256:039a9d85e8301d60` 25,040 B, unchanged since run 1; AA × Aa pins 25/50/25 and En × en 50/50, phenotype total 100.
- PASS: Lineage/pedigree — `pedigreeCalculator.test.ts` `sha256:87e76e3943ca8aa5` 15,790 B; outcross COI 0, full-sib 25, half-sib 12.5 with risk `LINEBRED`.
- PASS: Dates/schedules — `scheduler.test.ts` `sha256:41f47db743c25405` 6,007 B and `modelsDateParsing.test.ts` `sha256:1273594b61c0dbac` 2,955 B; overdue `daysUntilDue` −2 keeps priority `High`, `'2026-02-03'` parses to `Date.UTC(2026, 1, 3)`.
- PASS: Schema version and refusal — `upgradeGate.test.ts` `sha256:76c0fdb491f1d468` 6,342 B and `schemaMigrations.test.ts` `sha256:30bfafa4a01a0fdc` 9,849 B; `SQLITE_SCHEMA_VERSION` 10, a replayed migration returns `false`, local schema 4 against floor 6 pins `requires_safe_harbor_reset`.
- PASS: Archived-row mapping — `syncAndExports.test.ts` `sha256:5ad6687a06eec0e2` 35,123 B; `animalsAdded` 1, `mergedById.get('a1')` = `'Remote Winner'`.
- PASS: Seeded sample data — `sampleData.test.ts` `sha256:044cfe0dd537b439` 5,964 B and `testFixtures.ts` `sha256:32e4254cf286b948` 2,533 B; purging Rabbit testing data leaves 0 records and 6 active animals.
- All nine fixture files hash and size identical to run 1, with no source change in the diff — the expected values did not move, so neither did the behaviour they pin. Every expected value above is a literal in its fixture, hence `derived=0`.

### Track C — Upgrade From The Last Shipped Version
- PASS: schema facts agree — `package.json` `0.1.0-alpha.3` = `public/version.json` `appVersion` = `CURRENT_APP_VERSION` (`src/domain/upgradeGate.ts:17`); `schemaVersion` 6 = `CURRENT_BACKUP_SCHEMA_VERSION` (`src/domain/models.ts:3070`) 6; `minDirectUpgradeSchema` 4 is a floor; SQLite schema 10. No bump in this run owes a migration plus its test.
- PASS: refusal still refuses both ways — a newer backup is refused instead of half-imported (`syncAndExports.test.ts:51`), and a newer schema is refused by the gate instead of silently rewritten.
- [LOW] Rehearsal — no previous released build exists in this working copy (no tags; the live build is another repository's `release` branch), so loading a realistically shaped store, upgrading it and re-checking animal count, photos, breeding records, calendar tasks and a backup round trip is `UPGRADE: UNVERIFIED`, handed to `backup-check`. Owner action: run the upgrade once against the last shipped bundle before the tag. Explain it like I'm 5: we checked the new app reads its own data, but nobody has yet opened a save file made by the old app.

## Unresolved

| # | Finding | Owner action that closes it |
| --- | --- | --- |
| 1 | Upgrade rehearsal not run (no previous build here) | `backup-check` / a device run against the last shipped bundle |

## Files Changed

None — report-only sweep (this report only).

SCOPE: full tree at `b935c9c0` (== `FETCH_HEAD`, 0 commits ahead) | `package.json`, `public/version.json`, `src/domain/models.ts:3070`, `src/domain/upgradeGate.ts:17`, `src/storage/__tests__/schemaMigrations.test.ts` | 9 pinned test files hashed above | only gap: the previous build Track C would rehearse against.

SEVERITY: crit=0 high=0 med=0 low=1 info=0
