<!-- SPDX-FileCopyrightText: 2024-2026 AskKim -->
<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->
# Regression Audit | 2026-12-01T22:41:06Z | Buffy (Codebuff) | run 1 | freebuff/e8e58a2e634a279a291d831a @ a0f1db83 + merged 6ea531a3
SCORE: 90
ISSUES: 4 (crit=0 high=0 med=1 low=3)
BEHAVIOUR: families=6 verified=6 derived=0 fixtures=10
UPGRADE: schema 6 -> 6 (sqlite 10) | UNVERIFIED (no previous released build in this working copy; rehearsal handed to backup-check)
Run 1 executed at `a0f1db83`, then merged with main (`6ea531a3`); neither side touched a test, fixture or snapshot
(prompts, a prose summary and these reports only), so Track A has nothing in scope.
## Findings — wording this run could not execute
- [MED] Track C (§6 facts, `UPGRADE:` row) — the row asked for `schema <before> -> <after>` while the tree ships two
  numberings: backup v6 (`public/version.json:3`, `src/domain/models.ts:3302`) and SQLite v10
  (`src/storage/__tests__/schemaMigrations.test.ts:147`), so a bare number was unrecordable. Fixed this run: the row
  names the backup schema and prints the SQLite number beside it. Explain it like I'm 5: the form asked "which version?"
  and two answers were both right.
- [LOW] Track B (fixture hash) — "the fixture's byte size and hash" named neither the algorithm nor which file is the
  fixture: `git hash-object` and `sha256sum` disagree on one file, and hashing the module under test would make the row
  depend on the code it audits. Fixed: sha256, first 16 hex, of the test file that pins the family. Explain it like I'm 5:
  "write down the fingerprint" did not say which finger.
- [LOW] Track A (diff base) — "the diff" named no base and `git diff origin/main...HEAD` fails here with
  `fatal: Needed a single revision` (only `FETCH_HEAD` exists), so an empty diff could pass for the wrong reason. Fixed:
  base is `origin/main...HEAD`, falling back to `FETCH_HEAD...HEAD`. Explain it like I'm 5: it said "compare the
  pictures" without saying to which picture.
- [LOW] §7 exit contract (triage line) — `REGRESSION: FLAG (<count> HIGH)` has no slot for MED or LOW, so 0 HIGH with
  1 MED prints `FLAG (0 HIGH)`, which reads like a pass. Fixed: the line carries crit and high counts like the other
  triage lines. Explain it like I'm 5: the exit sign only had room for the loudest alarm.
## Track A — Expectation Integrity
- PASS: no changed, deleted or renamed test, `testFixtures.ts` or `*.snap`, no changed `toEqual(` /
  `toMatchInlineSnapshot(` hunk, no new `.skip`/`.todo`, no loosened assertion and no new `as any` / `@ts-ignore` in
  the run's own changes.
## Track B — Golden Values (pinned fixture, independent of the module under test)
- PASS: Inheritance/genetics — `geneticsEngine.test.ts` `sha256:039a9d85e8301d60` 25,040 B; AA × Aa pins 25/50/25
  and En × en 50/50, both hand-written constants, phenotype total pinned at 100.
- PASS: Lineage/pedigree — `pedigreeCalculator.test.ts` `sha256:87e76e3943ca8aa5` 15,790 B; outcross COI 0, full-sib
  25, half-sib 12.5 with risk `LINEBRED`, constants rather than values read back from the module.
- PASS: Dates/schedules — `scheduler.test.ts` `sha256:41f47db743c25405` 6,007 B and `modelsDateParsing.test.ts`
  `sha256:1273594b61c0dbac` 2,955 B; overdue `daysUntilDue` −2 keeps priority `High`, `'2026-02-03'` parses to
  `Date.UTC(2026, 1, 3)`.
- PASS: Schema version and refusal — `upgradeGate.test.ts` `sha256:76c0fdb491f1d468` 6,342 B and
  `schemaMigrations.test.ts` `sha256:30bfafa4a01a0fdc` 9,849 B; `SQLITE_SCHEMA_VERSION` 10, a replayed migration
  returns `false`, a v6 manifest without `appVersion` parses to `null`, local schema 4 against floor 6 pins
  `requires_safe_harbor_reset`.
- PASS: Archived-row mapping — `syncAndExports.test.ts` `sha256:5ad6687a06eec0e2` 35,123 B; `animalsAdded` 1 and
  `mergedById.get('a1')` = `'Remote Winner'`.
- PASS: Seeded sample data — `sampleData.test.ts` `sha256:044cfe0dd537b439` 5,964 B and `testFixtures.ts`
  `sha256:32e4254cf286b948` 2,533 B; purging Rabbit testing data leaves 0 records and 6 active animals.
- No previous `regression-audit.md` exists, so no family can be reported disappeared or moved; `derived=0` because every
  expected value above is a literal in its fixture.
## Track C — Upgrade From The Last Shipped Version
- PASS: schema facts agree — `schemaVersion` 6 = `CURRENT_BACKUP_SCHEMA_VERSION` 6, `appVersion` `0.1.0-alpha.3` =
  `CURRENT_APP_VERSION`, `minDirectUpgradeSchema` 4 is a floor, and no bump in this run owes a migration plus its test.
- PASS: refusal still refuses both ways — a newer backup is refused instead of half-imported
  (`syncAndExports.test.ts:51`), a newer schema is refused by the gate instead of silently rewritten.
- UNVERIFIED: rehearsal — no previous released build exists in this working copy (no tags; the live build is another
  repository's `release` branch), so loading a realistic store, upgrading and re-checking counts stays with `backup-check`.
SCOPE: full tree at `a0f1db83` merged with `6ea531a3` | `public/version.json`, `src/domain/models.ts:3302`,
`src/domain/upgradeGate.ts`, `src/storage/__tests__/schemaMigrations.test.ts:147` | 10 pinned test files hashed above |
only gap: the previous build Track C would rehearse against.
