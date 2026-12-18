SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Legacy v4 backup fixture state page fresh-eyes read — 2026-12-17

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

This is a read-only check of
[`docs/agent/state/legacy-v4-backup-fixture-2026-12-15.md`](../state/legacy-v4-backup-fixture-2026-12-15.md)
on fresh `origin/main` `f22e12bf4` (`f22e12bf438d681df442778b64a3ee64d1d8f8fc`), fetched on
2026-12-17. All 97 lines (83 non-blank; 6,808 bytes) were read in one pass; no part was skipped.
Every path, name, count, commit, fixture field, test assertion, README row, wire entry, landing
merge and scope claim was checked against the current tree, git history, landing merge `9a05a7dbd`,
the fixture, the test, the focused suites and live remote refs. The reusable fresh-eyes shape in
`AskKim/buffy` `agent/IDLE_WORK_SHAPES.md` was read (123 lines, 13,510 bytes). The source page was
not edited; docs only. No code, copy, gate, script, test or workflow file changed.

**Result: 5 breaks.**

**Fix status (2026-12-17):** all 5 breaks are fixed in
[`docs/agent/state/legacy-v4-backup-fixture-2026-12-15.md`](../state/legacy-v4-backup-fixture-2026-12-15.md)
in `d2a4691f9`; none is left open. The read below is kept as written.

| # | Lines | What the page says | What the tree shows | Fix in one sentence | Fix status |
| --- | --- | --- | --- | --- | --- |
| 1 | 15-16, 45-46 | The finding is "item 6, last item (\"Old-format backup fixture\")" in `KEEPER_WALK_BACKUP_RESTORE_COLD_STORE_2026-12-15.md`; Part 2 says "finding 6, last item \"Old-format backup fixture\"". | In the finding page, section 6 is `### 6. Promises the app does not keep, most important first` (line 281) with numbered items 1-9; item 6 is "The Replace warning counts the local animals it will drop but does not name them." (line 336). `### Old-format backup fixture` is a separate section after that list (line 357), not item 6 or the last numbered item. | Point to the `Old-format backup fixture` section after finding 6, not "item 6, last item". | Fixed, docs only — d2a4691f9. |
| 2 | 51-53 | The docstring at `1345ef9c2` "names current v5 and legacy Kotlin demo v3/v4 JSON backups with `earTag` → `tattoo`, epoch millis → ISO dates, `Buck`/`Doe`, and `profile`/`speciesConfigs` support." | The `parseBarnBackupJson` docstring at `1345ef9c2:src/domain/syncAndExports.ts:716-720` names current `v5`, legacy Kotlin demo `v3`/`v4`, `earTag` -> `tattoo`, epoch millis -> ISO dates, and `Buck`/`Doe` -> canonical sex + strict `species` scoping. It does not name `profile` or `speciesConfigs`; those are handled in the parser code (`raw.profile` at line 773, `raw.speciesConfigs` at lines 741 and 912). | Say the docstring names v5/v3/v4, `earTag` -> `tattoo`, epoch millis -> ISO dates and `Buck`/`Doe` with strict species scoping; `profile`/`speciesConfigs` support is in the parser code. | Fixed, docs only — d2a4691f9. |
| 3 | 85-87 | Focused suites (`legacyV4FixtureRestore`, `importMessyFiles`, `backupVault`, `reportsPhase1`, `backupArchive`, `backupArchiveBranches`, `backupArchiveGuards`, `archiveInspector`, `schemaStampGuard`): 9 files / 92 tests passed. | The same nine files on current `origin/main` pass 9 files / 94 tests. Three later commits changed those test files: `93e65e2e6`, `68b4e1574` and `0ac2e03e4`. | Update the count to 94 or qualify it as the 2026-12-15 fixed-tree run. | Fixed, docs only — d2a4691f9. |
| 4 | 90-93 | "`1ce5e6098` holds this state page, the docs index row and the wire entry" and lists `1feea833a`, `1ce5e6098` and `23dd3a401`. | The current state page was last changed in `d0ac9a277` (2026-12-15T10:13:20Z, "docs(state): record legacy v4 fixture landing on main"), which replaced the in-flight lines with the landing merge `9a05a7dbd` and queue branch. `d0ac9a277` is an ancestor of current main and is not named on the page. | Add `d0ac9a277` as the commit that records the landing on this state page. | Fixed, docs only — d2a4691f9. |
| 5 | 92 | "`23dd3a401` merges `origin/main` `733f288cc` (all nine checks green on that tip)". | `733f288cc` has 12 check runs, all `success` (schema-guard, Build & Size Checks, Test, Typecheck & Build, deploy, build, guard, three CodeQL analyses, preflight, lint-workflows and Validate Workflows). | Say all checks green on that tip, or give the count as 12 check runs. | Fixed, docs only — d2a4691f9. |

### What matched

- **Shape and history:** SPDX header, title, `Last-Edited Timestamp: 2026-12-15`, both PART
  headings, 97 lines (83 non-blank, 6,808 bytes), blob
  `bf59b391a12cc800027fbcb828487bf396e784e0`. The source page was created in `1ce5e6098`
  (2026-12-15T10:06:00Z) and last changed in `d0ac9a277` (2026-12-15T10:13:20Z). No plan file names
  the job.
- **Finding source:** `docs/agent/findings/KEEPER_WALK_BACKUP_RESTORE_COLD_STORE_2026-12-15.md`
  exists and its `Old-format backup fixture` section (line 357) says there was no old-format backup
  fixture in the repository. The state page's pointer to it is break 1.
- **Fixture:** `docs/fixtures/edge-cases/22-legacy-v4-herd.json` exists with `version: 4`,
  `exportedAtIsoUtc`, `profile.warrenName`, `speciesConfigs`, and no `format`/`package`/
  `_schemaVersion`. It holds three animals (`legacy-buck`, `legacy-doe`, `legacy-kit`) with `earTag`,
  `Buck`/`Doe`, `birthDateMillis`, ARBA-24-0111/0112/0120 and sire/dam links; one 1×1 PNG data-URL
  photo; one breeding with `bredDateMillis`, `expectedDueDateMillis` and `Confirmed Pregnant`; one
  task with `dueDateMillis`, `linkedAnimalId` and `linkedBreedingId`. No email address, key or real
  keeper data. The filename avoids `backup`/`archive`, so `verify-landing-tree` accepts it.
- **Test:** `src/domain/__tests__/legacyV4FixtureRestore.test.ts` reads the fixture from disk,
  calls `parseBackupArchiveInput(...)`, `inspectParsedArchiveBeforeRestorePure(...)` and
  `installImportedSnapshot(...)` in replace mode, and asserts declared/inspection schema `4`, empty
  `readWarnings`, workspace name `Edge Legacy Rabbitry`, 3 animals, 1 breeding, 1 task, 1 photo,
  settings, Rabbit species profile, each animal's fields, the photo fields, the breeding's inferred
  names/dates/`Palpated Positive` status and the task fields. The single test passes 1 test on
  current main.
- **README:** `docs/fixtures/edge-cases/README.md` has the new row for `22-legacy-v4-herd.json`, the
  intro names it as the legacy exception, and the Part 2 shape note records the v4 shape, commit
  `1345ef9c2` and the test path.
- **Source history:** `git tag -l` is empty; no state page under `docs/agent/state/` documents an
  older export; `AskKim/registration-samples` returns 404 (private); `1345ef9c2` is an ancestor of
  main with message `chore: standardize project rules and configuration`; its
  `src/domain/syncAndExports.ts` has the legacy v3/v4 reader; current
  `src/domain/workspaceBackupParsing.ts` has the legacy handling (docstring lines 5-13, `earTag` at
  line 530, legacy breeding status at line 681).
- **Base fixtures:** at parent `dff4a943a`, every backup JSON fixture under `scripts/fixtures/` and
  `docs/fixtures/edge-cases/` has `format: pedigree-backup`, `version: 5`, `_schemaVersion: 6`; no
  JSON has `earTag` or `version: 4`. The two `scripts/fixtures/hidden-boot-eager/*.json` files are
  boot maps, not backups.
- **Commits and landing:** `1feea833a` (parent `dff4a943a`) changes the fixture, test, README and
  `KNOWLEDGE_BASE.md`; `1ce5e6098` (parent `1feea833a`) changes the state page, `docs/README.md`,
  `docs/agent/team/wire/bo.md` and `INDEX.md`; `23dd3a401` merges `733f288cc` into `1ce5e6098` with
  the `docs/README.md` row conflict resolved keeping both rows; `9a05a7dbd` (parents `733f288cc` +
  `23dd3a401`, 2026-12-15T10:10:07Z) lands queue branch `queue-1797329382207-23dd3a4`; the
  `merge-train` status on `23dd3a401` is `success — Landed on main as 9a05a7d`; all job commits are
  ancestors of current main.
- **Scope:** the job commits touch no restore/import code, prompts, scorecard, deploy files,
  `release`, budget or keep-off list; `KNOWLEDGE_BASE.md` changed in `1feea833a`.
- **Checks:** `npx tsc --noEmit` exit 0; `npm run build` exit 0; `npm run verify:chunks` PASS (108
  chunks, 630 static edges, 0 cycles, largest code chunk 371 KiB); `npm run audit:docs -- --check`
  0 findings; the nine focused suites pass 9 files / 94 tests (break 3); the single test passes 1
  test.
- **README rows:** `docs/README.md:347` and `docs/agent/README.md:283` hold the state page rows; the
  `docs/agent/README.md` row was added later in `9edfad5b7` (2026-12-17), so the page's `1ce5e6098`
  "docs index row" is right for `docs/README.md`.
- **Wire:** `docs/agent/team/wire/bo.md:803` has the legacy v4 fixture entry; `INDEX.md` lists bo's
  04:02 CST entry.

### Notes (not counted as breaks)

- **Historical runs not replayed:** the red-first `ENOENT` failure (1 failed), the green 1-test pass,
  `npm run verify:gates` PASS and the 2026-12-15 build/chunk/audit runs are recorded readings. The
  current single test, `npx tsc --noEmit`, `npm run build`, `npm run verify:chunks` and
  `npm run audit:docs -- --check` were re-run and pass; the focused suite count changed (break 3).
- **Remote branch:** `freebuff/8ba98f9bc7f28e7f75061f15` still exists on origin at `d0ac9a277`; the
  queue branch is gone. The page does not claim the branch was deleted.
- **Later README row:** the `docs/agent/README.md` row for the state page was added in `9edfad5b7`;
  the page's `1ce5e6098` "docs index row" is the `docs/README.md` row.
- **Finding page count:** the finding page's "24 files checked" is outside the source page; at
  parent `dff4a943a` there are 25 JSON files under those two folders, 23 backup fixtures plus two
  `hidden-boot-eager` boot maps. The state page's "Every checked-in fixture on main was current
  `exportWorkspaceBackupJson()` shape" holds for the backup fixtures.
- **Other state page mention:** `docs/agent/state/backup-cold-store-export-2026-12-15.md:137` names
  the legacy v4 fixture in a test list; it does not document an older export, so the "no old-shape
  state page" claim holds.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Fresh `origin/main` `f22e12bf438d681df442778b64a3ee64d1d8f8fc` (`f22e12bf4`), fetched
2026-12-17. Source page 97 lines (83 non-blank, 6,808 bytes), blob
`bf59b391a12cc800027fbcb828487bf396e784e0`; last change `d0ac9a277` (2026-12-15T10:13:20Z).
Read-only on the source page. Changed files for this job: this findings page and one row in each of
`docs/README.md` and `docs/agent/README.md`. No source page, code, copy, gate, script, test or
workflow changed.

**Evidence read.** `docs/agent/state/legacy-v4-backup-fixture-2026-12-15.md`;
`docs/agent/findings/KEEPER_WALK_BACKUP_RESTORE_COLD_STORE_2026-12-15.md`;
`docs/fixtures/edge-cases/22-legacy-v4-herd.json`; `docs/fixtures/edge-cases/README.md`;
`src/domain/__tests__/legacyV4FixtureRestore.test.ts`; `src/domain/workspaceBackupParsing.ts`;
`src/domain/syncAndExports.ts` at `1345ef9c2`; `docs/README.md`; `docs/agent/README.md`;
`docs/agent/team/wire/bo.md`; `docs/agent/team/wire/INDEX.md`;
`docs/agent/state/backup-cold-store-export-2026-12-15.md`; commits `1345ef9c2`, `dff4a943a`,
`1feea833a`, `1ce5e6098`, `23dd3a401`, `733f288cc`, `9a05a7dbd`, `d0ac9a277`, `9edfad5b7`,
`93e65e2e6`, `68b4e1574`, `0ac2e03e4`; the reusable shape at
`https://raw.githubusercontent.com/AskKim/buffy/main/agent/IDLE_WORK_SHAPES.md`.

**Commands and probes.**

| Check | Result |
| --- | --- |
| Work shape fetch | `https://raw.githubusercontent.com/AskKim/buffy/main/agent/IDLE_WORK_SHAPES.md` HTTP 200, 13,510 bytes (123 lines) |
| `wc -l -c`, non-blank count, `git hash-object` on source page | 97 lines, 83 non-blank, 6,808 bytes, blob `bf59b391a12cc800027fbcb828487bf396e784e0` |
| `git log --follow --format='%h %cI %s'` on source page | `1ce5e6098` (2026-12-15T10:06:00Z), `d0ac9a277` (2026-12-15T10:13:20Z) |
| Finding page headings | section 6 at line 281, item 6 at line 336, `Old-format backup fixture` at line 357 |
| Docstring probe | `git show 1345ef9c2:src/domain/syncAndExports.ts` lines 716-720 name v5/v3/v4, `earTag` -> `tattoo`, epoch millis -> ISO dates, `Buck`/`Doe` + strict `species` scoping; `raw.profile` at line 773, `raw.speciesConfigs` at lines 741 and 912 |
| Fixture probe | `version: 4`, `exportedAtIsoUtc`, `profile.warrenName`, `speciesConfigs`, no `format`/`package`/`_schemaVersion`; 3 animals, 1 photo (1×1 PNG), 1 breeding, 1 task; ARBA-24-0111/0112/0120; no email/key |
| Base fixture probe | `dff4a943a`: 25 JSON files under `scripts/fixtures/` and `docs/fixtures/edge-cases/`; 23 backup fixtures all `format: pedigree-backup`, `version: 5`, `_schemaVersion: 6`; 2 `hidden-boot-eager` boot maps; no JSON has `earTag` or `version: 4` |
| Commit chain | `1feea833a` parent `dff4a943a`; `1ce5e6098` parent `1feea833a`; `23dd3a401` parents `1ce5e6098` + `733f288cc`; `9a05a7dbd` parents `733f288cc` + `23dd3a401` (2026-12-15T10:10:07Z); all are ancestors of current main |
| Merge-train status | `23dd3a401` status `success — Landed on main as 9a05a7d` |
| `733f288cc` check runs | 12 check runs, all `success` |
| Remote refs | `queue-1797329382207-23dd3a4` absent; `freebuff/8ba98f9bc7f28e7f75061f15` present at `d0ac9a277` |
| Tags and samples | `git tag -l` empty; `https://api.github.com/repos/AskKim/registration-samples` HTTP 404 |
| Focused suites | `npx vitest run` on the nine named files: 9 files, 94 tests passed |
| Single test | `npx vitest run src/domain/__tests__/legacyV4FixtureRestore.test.ts`: 1 file, 1 test passed |
| `npx tsc --noEmit` | exit 0 |
| `npm run build` | exit 0 |
| `npm run verify:chunks` | PASS — 108 chunks, 630 static edges, 0 cycles, largest code chunk 371 KiB |
| `npm run audit:docs -- --check` | 0 findings (4,823 files, 72 READMEs) |
| Standing checks on this findings branch | `npm run audit:docs -- --check`, `npm run verify:agent-doc-links`, `git diff --check`; results in the landing report |

**Line-by-line coverage.**

| Lines | Checked | Result |
| --- | --- | --- |
| 1-11 | SPDX, title, Last-Edited Timestamp, PART heading, page purpose | Header and date match; no break |
| 13-17 | Chat/branch, no plan file, finding pointer | Branch exists; no plan file; break 1 on the finding pointer |
| 18-19 | Every checked-in fixture was current shape | Base `dff4a943a` backup fixtures all current shape; no break |
| 20-25 | Fixture, test and README changes | Fixture fields, test calls/assertions and README row/shape note match; no break |
| 26-30 | Tags, old-shape state page, samples repo, commit `1345ef9c2`, parser move | Tags empty; no old-shape state page; samples repo 404; commit and parser move match; no break |
| 31-32 | Keeper gets a failing test; no behaviour change | Test exists and passes; no app code changed; no break |
| 33-35 | In flight nothing; queue branch and landing merge | `queue-1797329382207-23dd3a4` landed as `9a05a7dbd`; status matches; no break |
| 36-37 | Waits on whom nothing | Code, fixture, test, docs and wire entry are on main; no break |
| 38-39 | Next exact step and re-check command | Command passes 1 test; no break |
| 43-46 | Branch, no plan, finding source | Branch exists; no plan; break 1 on the finding pointer |
| 48-53 | Fixture shape source and docstring | Tags, state pages, samples repo, commit and parser move match; break 2 on the docstring claim |
| 55-78 | Done list: fixture, test, README, KNOWLEDGE_BASE | Fixture, test assertions, README and `KNOWLEDGE_BASE.md` change match; no break |
| 80-81 | Deliberately not changed | Job commits touch no restore/import code, prompts, scorecard, deploy, release, budget or keep-off list; no break |
| 83-88 | Proof: red/green, focused suites, tsc, build, chunks, gates, audit | Red/green and gates historical; tsc, build, chunks and audit pass now; break 3 on 92 vs 94 tests |
| 90-95 | Branch and landing state, commits, merge, checks, queue, status | Commits, merge, queue and status match; break 4 on missing `d0ac9a277`; break 5 on nine vs 12 check runs |
| 97 | Waits on whom nothing | Landed on main as `9a05a7dbd`; no break |

### Housekeeping

- **Removed:** scratch log `/tmp/lv4-build.log` and `/tmp/idle-shapes.md`; `dist` build output; no
  source page edit; no code, copy, gate, script, test or workflow change.
- **Kept:** the new findings page and its two README rows. The source page, fixture, test and
  screenshots are unchanged.
- **Why:** this is a read-only fresh-eyes read; only the findings record and its index rows stay
  tracked.

**Checks for this findings page.** `npm run audit:docs -- --check`,
`npm run verify:agent-doc-links` and `git diff --check` run on this branch before landing; results
are in the landing report. This read changed no source page, code, copy, gate, script, test or
workflow. The next job it reveals is the fix round for these five source-page breaks.
