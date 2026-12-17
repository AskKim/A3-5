SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Docs move batch 3 state page fresh-eyes read — 2026-12-17

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

This is a read-only check of
[`docs/agent/state/docs-move-batch-3-2026-12-17.md`](../state/docs-move-batch-3-2026-12-17.md)
on fresh `origin/main` `b90cdf69c`, read at 2026-12-17 23:03 UTC. All 94 lines (69 non-blank,
5,148 bytes) were read before judging. The moved list, branch and parent, buffy commit, archive
files, four stayed pages and their reasons, pointer files, README diffs, wire entry, test notes,
checks and not-done claims were checked against the tree, git history and the GitHub API. The source
page was not edited; no code or copy changed. The source names no Markdown links; its only
`AskKim/Misc` mention is the dated historical note at line 94.

**Result: 1 break.**

**Fix status (2026-12-17, commit `9b93cc187`).** The one break is fixed in
[`docs/agent/state/docs-move-batch-3-2026-12-17.md`](../state/docs-move-batch-3-2026-12-17.md)
in `9b93cc187` after re-checking it on fresh `origin/main` `5a4738731`; it was not moot, and the
source page is the only file changed by the fix. The read below is kept as written.

| Break | Status | What changed in the source page |
| --- | --- | --- |
| 1 — omitted rewired findings page (52-62, 78) | Fixed in `9b93cc187` | Adds `docs/agent/findings/FRIEND_READY_FLOOR_FRESH_EYES_2026-12-17.md` to Pointers rewired, so the Files changed summary "updated the pointer files listed in Part 1" now covers it. |

| Lines | What the page says | What the tree shows | Fix in one sentence |
| --- | --- | --- | --- |
| 52-62, 78 | The Pointers rewired list names 19 files: both READMEs, eight rules pages, `WALK_FINDINGS.md`, five state pages, `scripts/README.md`, and the two wire files. Files changed in A3-5 says "updated the pointer files listed in Part 1." | Commit `a2fe26cb8` modifies **20** existing files, not 19. The extra file is `docs/agent/findings/FRIEND_READY_FLOOR_FRESH_EYES_2026-12-17.md`: its line 24 changed the archive link text from `../../archive/...` to `AskKim/buffy` `archive/agent/KEEPER_WALK_2026-12-13.md` and `archive/agent/WALK_FIRST_TIME_KEEPER.md`. It is missing from both the Pointers rewired list and the Files changed summary. | Add `docs/agent/findings/FRIEND_READY_FLOOR_FRESH_EYES_2026-12-17.md` to Pointers rewired, or say in Files changed that this findings page was also rewired. |

### What matched

- **Shape, base and index:** title, `Last-Edited Timestamp: 2026-12-17`, both PART headings, 94 lines
  (69 non-blank, 5,148 bytes), blob `f92fe73ae8e1d03476e5f73c9d1deeca8016009d`. Last content
  commit `65ad22596` (2026-12-17 13:56:56Z, docs only) is on `origin/main`; the feature commit
  `a2fe26cb8` (10:15:02Z) has parent `237be19fb`, matching the stated base. The page is indexed at
  `docs/README.md:125` and `docs/agent/README.md:74`.
- **Moved files:** the 24 list entries match the 24 deleted `docs/archive/` paths in `a2fe26cb8`
  exactly by path and name. Current `docs/archive/` holds only the four files said to stay.
- **Buffy commit and map:** GitHub API shows `d88d2cd3831ec74ffb53e368d81bb27cdea37d2d` authored by
  `Bo (Buffy B)` <AskKim@users.noreply.github.com>, 26 files: 24 added under `archive/`,
  `README.md` +1 line and `agent/MOVED_FROM_A3_5.md` +25/-0 lines (24 Batch 3 rows, zero
  deletions, so batch 2 rows were not edited). Compare `d88d2cd...main` reports ahead 20, behind 0
  (the commit is an ancestor of buffy `main`). Buffy `archive/README.md` keeps its 25-row map and
  adds the four-page stay note at lines 7-10.
- **Four files that stay:** all four exist in `docs/archive/`, and each stated reason holds:
  `LESSONS_BUFFY_B_2026-12-13.md` is named by `docs/agent/MEMORY_JOGGER.md:40` and rule pointers
  (`START_FAST.md:79`, `START_AS_A_NEW_ASSISTANT.md:131`, `WORKING_TOGETHER.md:83`);
  `PR_REVIEW_27_AND_31.md` supplies the two anchors at `src/domain/humanAttentionRegister.ts:355-356`
  read by `verify:human-register`; and both Run A pages are named in the protected prompt
  `prompts/preflight/uni/run/agent-optimization-audit.md:94` and
  `docs/agent/rules/PLATFORM_RULES_FINDINGS.md:58-59`. `WORKING_TOGETHER.md` rule 8 is at lines
  39-43 and matches the quoted rule.
- **Pointers and READMEs:** all 19 listed pointer files are in the commit and carry the new buffy
  references. `docs/README.md` adds the state row, removes the two moved-file rows
  (`NIGHT_RUN_2026-12-13.md`, `TEAMMATE_DAY_REPORT.md`) and rewrites Archive at lines 854-861 to
  name the buffy map. `docs/agent/README.md` adds only the state row. `docs/agent/team/wire/bo.md`
  gets one new 04:05 CST entry and `INDEX.md` is updated; `verify:wire` (7 authors, 423 entries)
  and `verify:wire-index` pass.
- **Tests checked, left unchanged:** `skipTable.test.ts` uses `docs/agent/MERGE_INTEGRITY.md` only
  as a string in its fixture page and in-memory sizes, with no file read. `coldStoreGlossary.test.ts:70`
  passes `docs/archive/sweep-ledger-2026-12-04.md` to `isColdStoreScanned`, which only applies
  `startsWith` prefix checks (`src/domain/coldStoreGlossary.ts:89-93`) and reads no file. The two
  focused files passed 18/18 tests and `docs/archive/` still exists.
- **Scope, checks and not done:** `a2fe26cb8` is 24 deletions + 20 modifications + 1 added state
  page, all docs or `scripts/README.md`; no code, test, gate, prompt, deploy, budget, ceiling,
  keep-off or `AskKim/Pedigree` file changed. `verify:gates` passes. Batch 2 files and map rows are
  untouched, the four stayed files remain and the `UNCLEAR` items and staging folders were not moved.
- **Historical bridge name (not counted):** line 94 names `AskKim/Misc`. The feature commit was
  10:15 UTC and the source was last edited at 13:56 UTC, both before the 14:42 UTC rename commit
  `e112d5751`; `docs/agent/state/staging-repo-rename-2026-12-17.md` leaves dated state pages as
  historical records. The current name is `AskKim/staging`.
- **Unrelated current failure (not counted):** on this base, `npm run check:doc-claims` fails 2 path
  claims at `docs/agent/rules/COVERAGE.md:1089,1145` naming `docs/agent/COVERAGE_DARK_LINES.md`.
  They are not batch 3 moved paths and are not in the source's check list.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Fresh `origin/main` `b90cdf69c921400b507ecb8e7e2e8745332b50af` (`b90cdf69c`), fetched
2026-12-17 23:03 UTC. Source page 94 lines, 69 non-blank, 5,148 bytes, blob
`f92fe73ae8e1d03476e5f73c9d1deeca8016009d`; last content commit `65ad22596` (2026-12-17
13:56:56Z). Read-only on the source page. Changed files for this job: this findings page and one
row in each of `docs/README.md` and `docs/agent/README.md`.

**Evidence read.** `docs/agent/state/docs-move-batch-3-2026-12-17.md`; `docs/agent/state/staging-repo-rename-2026-12-17.md`;
`docs/agent/findings/DOCS_MOVE_INVENTORY_2026-12-17.md`; `docs/archive/` tree; pointer files and
README diffs; `src/domain/__tests__/skipTable.test.ts`; `src/domain/__tests__/coldStoreGlossary.test.ts`;
`src/domain/coldStoreGlossary.ts`; `src/domain/humanAttentionRegister.ts`;
`scripts/verify-human-register.ts`; `docs/agent/MEMORY_JOGGER.md`; rule files; the prompt file;
commits `a2fe26cb8`, `65ad22596`, `e112d5751`; buffy commit API and raw `archive/README.md`.

**Commands and probes.**

| Check | Result |
| --- | --- |
| `git fetch` + `git merge --ff-only origin/main` | base `b90cdf69c921400b507ecb8e7e2e8745332b50af`; working tree clean before edits |
| `wc -l`, `grep -c .`, `wc -c`, `git hash-object` on source page | 94 lines, 69 non-blank, 5,148 bytes, blob `f92fe73ae8e1d03476e5f73c9d1deeca8016009d` |
| `git log -- docs/agent/state/docs-move-batch-3-2026-12-17.md` | `65ad22596` (13:56:56Z) after `a2fe26cb8` (10:15:02Z); `a2fe26cb8` parent `237be19fb` |
| `git show --name-status a2fe26cb8` | 24 D under `docs/archive/`, 20 M, 1 A state page; extra M is `docs/agent/findings/FRIEND_READY_FLOOR_FRESH_EYES_2026-12-17.md` |
| `git show a2fe26cb8 -- <findings page>` | line 24 archive link changed to `AskKim/buffy` `archive/agent/...` |
| `git show a2fe26cb8 -- docs/README.md docs/agent/README.md` | +state row at both; two moved rows removed; Archive section rewritten |
| GitHub API commit `d88d2cd...` and compare with `main` | author/email/date match; 26 files (24 archive added, README +1, map +25/-0); ahead 20, behind 0 |
| Buffy raw `archive/README.md`; map row counts | 25-row map kept; four-page note at 7-10; 24 Batch 3 rows; zero map deletions |
| Greps for four stayed pages and rule 8; prompt/register refs | refs at `MEMORY_JOGGER.md:40`, rule files, `humanAttentionRegister.ts:355-356`, prompt line 94; rule 8 at 39-43 |
| Focused tests; `verify:wire`; `verify:wire-index`; `verify:gates` | 18/18 tests passed; wire PASS (7 files, 423 entries); wire-index PASS; gates PASS |
| `npm run check:doc-claims` | FAIL 2 unrelated path claims at `COVERAGE.md:1089,1145`; not a batch 3 path |
| Standing checks on this findings branch | `npm run audit:docs -- --check`, `npm run verify:agent-doc-links`, `git diff --check`; results in the landing report |

**Line-by-line coverage.**

| Lines | Checked | Result |
| --- | --- | --- |
| 1-11 | SPDX, title, timestamp, Job, Branch/base, Scope | shape, base parent, docs-only scope and branch history match |
| 12-45 | What moved, 24 paths, map rows, buffy archive README note | 24 paths and deletions exact; buffy commit/map/README note match |
| 46-51 | Four stayed archive files and reasons | all four exist; poll/rule, register anchors and prompt pointer reasons hold |
| 52-62 | Pointers rewired list | break: `FRIEND_READY_FLOOR_FRESH_EYES_2026-12-17.md` is modified by the commit but omitted |
| 64-67 | Tests checked, left unchanged | fixture string and path-prefix checks read no file; both focused files pass 18/18 |
| 69-79 | PART 2 Buffy commit, files changed | buffy commit details match; break repeats at line 78 because Part 1 omits one modified pointer file |
| 81-90 | Checks list | commands exist and wire/wire-index/gates/focused tests pass; historical pre-landing run not replayable |
| 92-94 | Not done: batch 2, four stayed, UNCLEAR, staging folders | batch 2 rows untouched (map 0 deletions); stayed/UNCLEAR/staging not moved; old bridge name is historical |

**Checks for this findings page.** `npm run audit:docs -- --check`,
`npm run verify:agent-doc-links` and `git diff --check` run on this branch before landing; results
are in the landing report. Only this findings page and the two README rows were added; the source
state page, code, copy, gates, scripts and workflows were not edited.
