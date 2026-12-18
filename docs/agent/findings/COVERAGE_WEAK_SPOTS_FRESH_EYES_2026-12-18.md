SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Coverage weak spots state page fresh-eyes read — 2026-12-18

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

This is a read-only check of
[`docs/agent/state/coverage-weak-spots-2026-12-17.md`](../state/coverage-weak-spots-2026-12-17.md)
on fresh `origin/main` `028d87e66` (`028d87e664a5d3c94b23abef8ffc3cdb5ec5f119`), fetched on
2026-12-18. All 24 lines (19 non-blank, 2,720 bytes) were read in one pass; no part was skipped.
Every count, path, line reference, command, commit, verdict and quoted phrase was checked against
the current tree, git history and the wire record. The source page was not edited; docs only. No
code, copy, gate, script, test or workflow file changed.

**Result: 4 breaks.**

| # | Lines | What the page says | What is true now | Proof |
| --- | --- | --- | --- | --- |
| 1 | 21 | "**In flight:** landing rows 8-14 through the Merge Train (`npm run land`)." | Rows 8-14 have landed on `main`; no landing is in flight. | `git merge-base --is-ancestor 30f43a7bc origin/main` exits 0. `git show --stat 4ffb13d97` is the queue merge `Merge remote-tracking branch 'origin/queue-1797484465089-2e99864'` with parents `ce58a285e` and `2e9986401`; it carries the rows 8-14 tests and plan deletion from `30f43a7bc`. |
| 2 | 24 | "**Next exact step:** confirm `npm run verify:gates` and full `npm run verify:coverage` green, commit, then land; no open row remains in `workorder-coverage-weak-spots`." | The commit and landing already happened; there is no next step to confirm, commit or land. | Same ancestry and merge proof as row 1. `git show --format=fuller --no-patch 30f43a7bc` says "Work order complete and removed; coverage 94.16/83.71/91.99/95.54, 8,475 tests pass." `docs/plans/workorder-coverage-weak-spots.yaml` does not exist on main (see row 3). |
| 3 | 11, 18 | Line 11 names `docs/plans/workorder-coverage-weak-spots.yaml` as the plan the chat wrote and claimed; line 18 names plan `workorder-coverage-weak-spots`. Neither line says the plan file was removed. | The path does not exist on main. It was added in `75bc2086e` (39 lines, 14 rows) and deleted in `30f43a7bc` when the work order completed. | `ls docs/plans/workorder-coverage-weak-spots.yaml` -> "No such file or directory". `git log --all --oneline -- docs/plans/workorder-coverage-weak-spots.yaml` -> `30f43a7bc` and `75bc2086e`. `git show --name-status 30f43a7bc -- docs/plans/workorder-coverage-weak-spots.yaml` shows `D`. |
| 4 | 23 | The "**Files touched**" list names the rows 8-14 test files and generated files, plus "work order + claim + this page". | The chat also added or extended nine rows 1-7 test files in `75bc2086e` and changed `docs/README.md` and `docs/agent/team/wire/INDEX.md`; line 23 names none of them. | `git show --name-only 75bc2086e` lists `src/app/__tests__/animalCsvConfigArms.test.ts`, `pedigreeAppWiringRefusals.test.ts`, `pedigreePdfActions.test.ts`, `src/app/ports/__tests__/incomingFilePort.test.ts`, `src/utils/__tests__/lazyRoute.test.ts`, `lazyRouteBoundary.render.test.tsx`, `lazyRouteStaleShell.test.tsx`, `staleShell.test.ts`, `webFileActionsBranches.test.ts`, `docs/README.md` and `docs/agent/team/wire/INDEX.md`. `git show --name-only 30f43a7bc` also lists `docs/README.md` and `docs/agent/team/wire/INDEX.md`. |

### Fix status (2026-12-18)

All 4 breaks are fixed on the source page in this fix round. Line 21 now says rows 8-14 have
landed (`30f43a7bc` in merge `4ffb13d97`) and no landing is in flight. Line 24 now says the commit
and landing already happened and there is no next step to confirm, commit or land. Lines 11 and 18
now name `docs/plans/workorder-coverage-weak-spots.yaml` as added in `75bc2086e` and removed in
`30f43a7bc` when the work order completed. Line 23 now lists the nine rows 1-7 test files from
`75bc2086e`, `docs/README.md` and `docs/agent/team/wire/INDEX.md`. Nothing else on the source page
changed. Left open: none.

### What matched

- **Shape and history:** SPDX header, title, both PART headings, 24 lines (19 non-blank, 2,720
  bytes), blob `8c47f9091500ed2557f8ed91740df8788797723c`. The source page was created in
  `75bc2086e` (2026-12-17T04:23:29Z) and last changed in `30f43a7bc`
  (2026-12-17T05:07:09Z).
- **Base commits and parents:** `c280b0bcc` and `dffb6a12c` are commits. `75bc2086e` has parent
  `c280b0bcc`, so it measured fresh main as line 10 says. `30f43a7bc` has parent `dffb6a12c`, so
  rows 8-14 resumed from the stated main.
- **14 rows and names:** `git show 75bc2086e:docs/plans/workorder-coverage-weak-spots.yaml` has 14
  rows. Rows 1-7 are `[DONE]` and name `COVERAGE-WEAK-APP-1`..`APP-4` and `UTILS-1`..`UTILS-3`;
  rows 8-14 are `[TODO]` and name `COVERAGE-WEAK-COMPONENTS-1`..`COMPONENTS-5` and `HOOKS-1`..`HOOKS-2`.
  `30f43a7bc` deletes the plan and says the work order is complete.
- **Named files exist:** the seven rows 8-14 test files on line 23 and the extended
  `src/hooks/__tests__/speciesDataActionsResiduals.test.ts` exist. `src/app/adminPlanRunSummary.ts`,
  `KNOWLEDGE_BASE.md`, `docs/agent/state/REMAINING_WORK.md` and the wire entry exist.
- **Commands exist:** `package.json` defines `land`, `verify:gates` and `verify:coverage`.
- **No floor lowered and no production change:** `git diff c280b0bcc..origin/main -- vitest.config.ts`
  changes test partitioning and aliases only; the coverage thresholds are unchanged. Both
  `75bc2086e` and `30f43a7bc` change tests and docs only, no production source.
- **Overall readings:** `docs/agent/team/wire/chats.md` entries at 22:20 and 22:57 CST confirm the
  chat, claim and after numbers: 93.97/83.52/91.85/95.35 with 8,420 tests after rows 1-7, and
  94.16/83.71/91.99/95.54 with 8,475 tests after rows 8-14. The `30f43a7bc` commit message repeats
  the second set.
- **State page rows:** `docs/README.md:224` and `docs/agent/README.md:260` hold the existing rows
  for the source page.

### Notes (not counted as breaks)

- **Claim id is not a git hash:** `c613e74` is the claim label named on line 18; `git cat-file -t
  c613e74` fails. The 22:06 and 22:20 wire entries confirm it is the claim for
  `workorder-coverage-weak-spots`, released before rows 8-14. This is not a break.
- **Historical coverage readings:** the numbers on lines 19-20 are readings "after rows 1-7" and
  "after rows 8-14" at those commits. Current main has later work, so a new full coverage run is
  not expected to match them. The overall numbers match the wire entry and `30f43a7bc`; the
  per-file numbers on line 20 were not re-measured and no contradicting record was found.
- **Plan removal was intentional:** row 3 counts the dead path with no "removed" note, not the
  deletion itself. The commit body and plan history show the removal was deliberate completion.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Fresh `origin/main` `028d87e664a5d3c94b23abef8ffc3cdb5ec5f119` (`028d87e66`), fetched
2026-12-18. Source page 24 lines (19 non-blank, 2,720 bytes), blob
`8c47f9091500ed2557f8ed91740df8788797723c`; created `75bc2086e`, last changed `30f43a7bc`.
Read-only on the source page. Changed files for this job: this findings page and one row in each of
`docs/README.md` and `docs/agent/README.md`. No source page, code, copy, gate, script, test or
workflow changed.

**Evidence read.** `docs/agent/state/coverage-weak-spots-2026-12-17.md`; `docs/README.md`;
`docs/agent/README.md`; `docs/agent/team/wire/chats.md`; `docs/plans/workorder-coverage-weak-spots.yaml`
at `75bc2086e`; `src/app/adminPlanRunSummary.ts`; `vitest.config.ts`; commits `c280b0bcc`,
`dffb6a12c`, `75bc2086e`, `30f43a7bc`, `4ffb13d97`; `package.json`; the named test and generated
files. The staging evidence list at
`https://raw.githubusercontent.com/AskKim/staging/main/staging/coverage-weak-spots-read-2026-12-18/SOURCES.md`
was read after the checks, not trusted as proof.

**Commands and probes.**

| Check | Result |
| --- | --- |
| Fresh main and page shape | `git rev-parse origin/main` -> `028d87e664a5d3c94b23abef8ffc3cdb5ec5f119`; `wc -l -c` -> 24 lines, 2,720 bytes; non-blank count -> 19; `git hash-object` -> `8c47f9091500ed2557f8ed91740df8788797723c` |
| Page history | `git log --follow --format='%h %cI %s'` -> `30f43a7bc` and `75bc2086e` |
| Base commits and parents | `git cat-file -t c280b0bcc` and `dffb6a12c` -> commit; `75bc2086e` parent `c280b0bcc`; `30f43a7bc` parent `dffb6a12c` |
| Landing chain | `git merge-base --is-ancestor 30f43a7bc origin/main` exit 0; `4ffb13d97` parents `ce58a285e` and `2e9986401`, queue merge of rows 8-14 |
| Plan rows and history | 14 rows at `75bc2086e`; `git log --all -- docs/plans/workorder-coverage-weak-spots.yaml` -> `30f43a7bc`, `75bc2086e`; `git show --name-status` -> `D`; `ls` fails |
| Files touched | `git show --name-only 75bc2086e` -> 17 files, including nine rows 1-7 test files, `docs/README.md` and `docs/agent/team/wire/INDEX.md`; `30f43a7bc` -> 13 files plus plan deletion; all named line 23 files exist |
| Commands | `package.json` scripts `land`, `verify:gates`, `verify:coverage` exist |
| Coverage floor | `git diff c280b0bcc..origin/main -- vitest.config.ts` changes partitioning and aliases only; no threshold change |
| Wire record | `docs/agent/team/wire/chats.md:878-897` confirms chat `freebuff/613e74ac2db9de55a52f519f`, claim `c613e74`, and both after readings |
| README rows | `docs/README.md:224` and `docs/agent/README.md:260` exist before adding this findings page row |

**Fix status.** In the 2026-12-18 fix round the source page was edited to close all four breaks:
lines 21, 24, 11, 18 and 23 now say what is true now. No source-page break remains open.
