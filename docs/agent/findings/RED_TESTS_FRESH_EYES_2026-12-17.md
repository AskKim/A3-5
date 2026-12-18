SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Red tests state page fresh-eyes read — 2026-12-17

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

This is a read-only check of [`docs/agent/state/RED_TESTS.md`](../state/RED_TESTS.md) on fresh
`origin/main` `9ff1a30bf8b6808dfa06734bc91f740189117479` (`9ff1a30bf`), fetched on 2026-12-17. The
page stayed unchanged on the later `origin/main` tips `a083eb408` and `613d8a11d`; its blob stayed
`21e1c980563a636d45a6e5f121f4645f2004f427`. All 80 lines (59 non-blank, 6,304 B) were read word for
word; no part was skipped. Every path, file name, test name, count, command, gate, state, quoted
word and pointer was checked against the tree and available history. The reusable fresh-eyes read
shape in `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md` was read (HTTP 200, 11,422 B). The page has no
Markdown links and names no bridge repository; only its SPDX line says AskKim. The source page was
not edited; docs only. No code or copy changed.

**Result: 6 breaks, all fixed in `27abe7e2a`.**

| Lines | What the page says | What the tree shows | Fix in one sentence |
| --- | --- | --- | --- |
| 6 | `**Last-Edited Timestamp:** 2026-12-13` | The content commit `a8af37a17` is authored 2026-12-14 07:51:35 UTC and committed 2026-12-14 08:06:55 UTC; `docs/agent/team/wire/bo.md:1356` records the entry at `2026-12-14 02:06 CST`. The move `ad82a13d3` later made no content edit. | Set `Last-Edited Timestamp` to `2026-12-14`. |
| 18 | "`e9b7a0dd8`, later the same evening" | `e9b7a0dd8` is committed 2026-12-14 06:46:19 UTC, 12 h 32 m after `40bbe0915` at 2026-12-13 18:14:07 UTC. In CST those are 00:46 on Dec 14 and 12:14 on Dec 13 — the next day, not the same evening. | Name `2026-12-14 06:46 UTC` as the next day's snapshot. |
| 35-46, 54 | Test files are written as `components/__tests__/...`, `domain/__tests__/...`, `hooks/__tests__/...` | Those directories do not exist at the repo root. All ten named files exist under `src/` (`src/components/__tests__/...`, `src/domain/__tests__/...`, `src/hooks/__tests__/...`), and other docs use the `src/` prefix; this page is the only current doc with the unprefixed form. | Prefix each test path with `src/`. |
| 45 | Row 11's cause is "`c5e607e50 ...` and `be32e2690`." | `c5e607e50` adds `src/components/hub/backupSentences.ts` and changes `useHubBackupActions.ts` to give the plain `"backup.json" could not be restored.` sentence. `be32e2690` is its child commit and changes only CSV import code, CI, and tests (`csvPedigreeImporter.ts`, `importerTypes.ts`, `pedigreeImportEngine.ts`), not the hub restore path. | Drop `be32e2690` from row 11's cause and keep `c5e607e50`. |
| 46 | Row 12's cause is "The rewrite in `428375c1b refactor(backup): one species-scoped snapshot builder…` no longer trusts a `text/plain` manifest row…" | `428375c1b` only extracts `scopeSnapshotToSpecies` in `src/domain/backupArchive.ts` and files an owner row; its diff has no `text/plain` or cold-unpacker change. The actual behavior change is `2162d57a8 fix(backup): read a photo's own bytes instead of trusting the manifest` (2026-12-13 12:47:26 UTC, ancestor of `40bbe0915` and on main), which changed `src/domain/backupVaultMerge.ts` and added `backupVaultManifestTrust.test.ts`. The test-fix commit `a02f3a3db` also names "a cold unpacker that reads photo bytes instead of trusting the manifest row". | Cite `2162d57a8` as row 12's cause. |
| 72-73 | "What does not exist is a wait: `scripts/land.ts` and `scripts/merge-train.ts` never read a check status, so a red required check blocks nothing and the queue kept landing on a red `main`." | `scripts/land.ts:11-20,29,39-40,215-325` does poll the `merge-train` commit status and wait for landing or quarantine (`POLL_INTERVAL_MS = 15_000`, default timeout 20 min). `scripts/merge-train.ts:435-475,891-895` runs `verify:gates`, `preflight:lint`, `gen-preflight` and `verify:bundle-budget` on the merged tree and quarantines a red gate; it writes `merge-train` statuses at `:539-558`. Neither reads the CI `Test, Typecheck & Build` check run, so a red unit-test required check still blocks nothing. | Say `land.ts` polls only the `merge-train` status, while the Merge Train runs its own gates and bundle check but does not read the CI required check, so a red unit-test check still blocks nothing. |

### Fix status (2026-12-17)

All six breaks were re-checked against fresh `origin/main` `2223375b0` immediately before the edit; none was moot or already fixed. They were fixed in `docs/agent/state/RED_TESTS.md` in commit `27abe7e2a` (`docs(red-tests): apply fresh-eyes fixes to the state page`).

| Lines | Fix status |
| --- | --- |
| 6 | Fixed in `27abe7e2a`: Last-Edited Timestamp set to `2026-12-14`. |
| 18 | Fixed in `27abe7e2a`: snapshot named `next day, 2026-12-14 06:46 UTC`. |
| 35-46, 54 | Fixed in `27abe7e2a`: all ten test paths prefixed with `src/`. |
| 45 | Fixed in `27abe7e2a`: dropped `be32e2690` from row 11 and kept `c5e607e50`. |
| 46 | Fixed in `27abe7e2a`: row 12 now cites `2162d57a8` instead of `428375c1b`. |
| 72-73 | Fixed in `27abe7e2a`: lines now say `land.ts` polls only the `merge-train` status, while the Merge Train's own gates and bundle check do not read the CI required check. |

### What matched

- **Shape and history.** SPDX lines 1-2, title line 4, Last-Edited line 6, and both PART 1 and PART 2
  headings are present. The page is 80 lines (59 non-blank, 6,304 B), blob
  `21e1c980563a636d45a6e5f121f4645f2004f427`. It was created in `a8af37a17` on 2026-12-14 (author
  07:51 UTC, commit 08:06 UTC) and moved to `docs/agent/state/` in `ad82a13d3`; the content after
  the move is unchanged. Existing index rows at `docs/README.md:386,546` and
  `docs/agent/README.md:146` describe the same page.
- **Snapshot commits and counts.** `40bbe0915` is 2026-12-13 18:14:07 UTC; `e9b7a0dd8` is
  2026-12-14 06:46:19 UTC. At `e9b7a0dd8`, `newerSchemaNotice.test.ts` has 7 tests and
  `newerSchemaNoticeStore.test.ts` has 2 tests (9 total, the same total as now); the page's 4 + 1
  failures and "Tests 9 passed" in the real tree fit those totals. The snapshot counts and the
  worktree-artifact explanation match the author's wire entry (`docs/agent/team/wire/bo.md:1356`).
- **Test files and names.** All eight test files in the 12-row table exist under `src/` (apart from
  the missing `src/` prefix noted above), and the failing test names match the files at
  `40bbe0915`, including the combined `cold unpacker — the archive it cannot read` describe plus
  `keeps only the photos it can actually rebuild` test. The table has 12 rows: 6 tied to
  `05e4a3b15` (Shows hidden), 4 to `cc1c9ad12` (Tasks page and E-Legs off), 1 to `c5e607e50`, and 1
  to `2162d57a8`.
- **Other causes.** `05e4a3b15` is 2026-12-13 16:15:53 UTC and hides Shows with its hub card;
  `cc1c9ad12` adds `tasks` to `DEEP_LINKABLE_ROUTE_NAMES` and switches E-Legs off; `c5e607e50`
  introduces the shared restore sentence; `428375c1b` and `be32e2690` exist and are ancestors of
  `40bbe0915`, but are not the causes of rows 12 and 11 respectively. The test-fix commit
  `a02f3a3db` ("test: catch the suites the Shows and E-Legs switches left behind") updates all eight
test files behind the table and confirms the two behavior changes.
- **CI and known-red list.** `.github/workflows/ci.yml:37-73` names the job
  `Test, Typecheck & Build`, runs `npm run verify:coverage` with `continue-on-error: true`, then
  runs `npm run verify:test-baseline -- --results coverage/vitest-report.json`. `package.json`
  defines both scripts; `scripts/verify-test-baseline.ts:72` uses
  `docs/agent/known-red-tests.json`, which exists with `"tests": []`. The GitHub check-runs API for
  `40bbe0915` shows `Test, Typecheck & Build` conclusion `failure`; `e9b7a0dd8` shows it `success`.
  The current `docs/agent/rules/LANDING.md:92-108` describes the `merge-train` status poll and the
  gate quarantine behavior.
- **Worktree warning.** `src/storage/webSqliteAdapter.ts:651` prints the `WASM SQLite fallback`
  warning. The exact `Denied ID` fragment is runtime test output and is not a literal in the tree.

### Notes (not counted as breaks)

- The historical claims that all 12 failed alone and in the full suite, that none were
  order-dependent, that none were environment failures, and that the 5 at `e9b7a0dd8` were a
  worktree artifact were not reproduced. They match the author's wire entry at
  `docs/agent/team/wire/bo.md:1356`; only the link/commit evidence was checked.
- The current unit-test suite was not run for this docs read; no source code or test changed.
- The page's "Test Files 2 passed", "Tests 9 passed" count matches the current two files (7 + 2 = 9
  tests), and the table says the 12 were fixed on the later tip; no current-red claim is made by the
  page.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Read on branch `queue-1797539792448-red-tests-fresh-eyes` from fresh `origin/main`
`9ff1a30bf8b6808dfa06734bc91f740189117479`, fetched on 2026-12-17. While reading, `origin/main`
advanced through `a083eb408` to `613d8a11d`; `git diff 9ff1a30bf..origin/main -- docs/agent/state/RED_TESTS.md` was
empty and the target blob stayed `21e1c980563a636d45a6e5f121f4645f2004f427`. The source page was not
edited. Only this findings page and one new row in each README changed; no code, copy, gate, script
or test changed.

**Commands and probes.**

| Check | Result |
| --- | --- |
| `npm run rules:load` | PASS; binding rule files loaded and receipt refreshed |
| `npm run plans:sync` | PASS at read; 1 live claim, 1 stale (`workorder-android-sign-in-return`) |
| `git fetch origin main` | read base `9ff1a30bf8b6808dfa06734bc91f740189117479`; later main tips `a083eb408`, `613d8a11d`; target unchanged |
| Work shape fetch | `https://raw.githubusercontent.com/AskKim/buffy/main/agent/IDLE_WORK_SHAPES.md` HTTP 200, 11,422 B |
| Target read | 80 lines / 59 non-blank / 6,304 B; blob `21e1c980563a636d45a6e5f121f4645f2004f427`; no Markdown links; no bridge-repo name |
| Source history | created `a8af37a17` 2026-12-14 07:51:35 author / 08:06:55 commit UTC; moved `ad82a13d3` 2026-12-14 16:24 UTC |
| Commit probes | `40bbe0915` 2026-12-13 18:14:07 UTC; `e9b7a0dd8` 2026-12-14 06:46:19 UTC; `05e4a3b15` 16:15:53 UTC; `cc1c9ad12`; `c5e607e50`; `be32e2690`; `428375c1b`; `2162d57a8` 2026-12-13 12:47:26 UTC; `a02f3a3db` test fix |
| Test-file probes | all 8 table files under `src/`; `newerSchemaNotice.test.ts` 7 tests, `newerSchemaNoticeStore.test.ts` 2 tests at `e9b7a0dd8` and now; test names at `40bbe0915` match rows |
| Cause probes | `git show --stat` on `05e4a3b15`, `cc1c9ad12`, `c5e607e50`, `be32e2690`, `428375c1b`, `2162d57a8`, `a02f3a3db`; `git show` diffs for `useHubBackupActions.ts`, `backupArchive.ts`, `backupVaultMerge.ts` |
| CI/gate probes | `.github/workflows/ci.yml:37-73`; `package.json` `verify:coverage` and `verify:test-baseline`; `scripts/verify-test-baseline.ts:6-37,72`; `docs/agent/known-red-tests.json` (`tests: []`); check-runs API for `40bbe0915` and `e9b7a0dd8` |
| Landing probes | `scripts/land.ts:11-20,29,39-40,215-325`; `scripts/merge-train.ts:435-475,539-558,891-895`; `docs/agent/rules/LANDING.md:92-108` |
| Warning prose | `src/storage/webSqliteAdapter.ts:651` has `WASM SQLite fallback`; `Denied ID` is not a source literal |
| Existing index rows | `docs/README.md:386,546`; `docs/agent/README.md:146`; new findings page plus one row in each README |
| Standing checks | `npm run audit:docs -- --check` PASS; `npm run verify:agent-doc-links` PASS; `git diff --check` clean; results in the landing report |

**Line-by-line coverage.**

| Lines | Checked | Result |
| --- | --- | --- |
| 1-2 | SPDX header | match |
| 4-6 | Title and Last-Edited timestamp | title matches; Last-Edited date break 1 |
| 10-15 | Purpose; two snapshots, clean worktree framing | matches page/history; historical runs not reproduced; bridge name absent |
| 16-17 | `40bbe0915`, 18:14 UTC, 7,361 / 7,346 / 12 red, fixed at tip | commit time and wire counts match; screenshot/test-count claim historical |
| 18-21 | `e9b7a0dd8` "later the same evening"; 7,527 / 7,519 / 5 red; worktree-only; 9 of 9 in real tree | counts/totals and file counts match; timing break 2; historical environment claim not reproduced |
| 23-25 | No red in real checkout at `e9b7a0dd8`; 12 were real changes | historical summary matches wire and fixed tests |
| 29-31 | 12 rows, each reproduced alone | row count and test names match at `40bbe0915`; reproduction not rerun |
| 33-46 | Test table and causes | paths need `src/` prefix (break 3); row 11 extra `be32e2690` (break 4); row 12 wrong `428375c1b` cause (break 5); other rows match |
| 48-50 | Order-dependent none; environment none | historical claims, not reproduced; wire corroborates |
| 52-63 | 5 worktree reds in two newer-schema files; warning quote; 9 of 9 in real tree | test counts 7 + 2 = 9 at `e9b7a0dd8` and now; warning prefix exists; exact `Denied ID` not literal |
| 65-74 | CI runs whole suite, baseline gate, empty list; failure on `40bbe0915`; landing wait/check claim | CI, scripts, empty list and failure check match; landing wording stale/inaccurate (break 6) |
| 76-80 | Read-row rule and keep machine list empty | matches current `known-red-tests.json` and baseline script |

**Checks for this findings page.** `npm run audit:docs -- --check`,
`npm run verify:agent-doc-links` and `git diff --check` run on this branch before landing; results
are in the landing report. No source-page edit, code or copy change.
