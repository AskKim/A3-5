SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Knowledge base refresh state page fresh-eyes read — 2026-12-17

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

This is a read-only check of
[`docs/agent/state/kb-refresh-2026-12-16.md`](../state/kb-refresh-2026-12-16.md) on fresh
`origin/main` `b90cdf69c` (`b90cdf69c921400b507ecb8e7e2e8745332b50af`), fetched on 2026-12-17.
All 97 lines (87 non-blank; 7,092 bytes) were read in one pass; no part was skipped. Every path,
name, count, command, gate, commit, state claim and scope limit was checked against the current
tree, git history, landing merge `f354143f1`, the generated knowledge base, source files, rule
pages and README rows. The source page is a dated state page; its old `AskKim/Misc` bridge name
(lines 15 and 76) is left as a historical record per
`docs/agent/state/staging-repo-rename-2026-12-17.md`, and the existing row at `docs/README.md:177`
already uses `AskKim/staging`. The source page was not edited; docs only. No code, copy, gate,
script, test or workflow file changed.

**Result: 9 breaks.**

**Fix status (recorded 2026-12-17):** all 9 breaks are fixed docs-only on the source page in commit
`e1628e770`; each row below records its fix status and commit.

| Lines | What the page says | What the tree shows | Fix in one sentence | Fix status |
| --- | --- | --- | --- | --- |
| 18-26, 35, 41-44 | The branch "is queued through the Merge Train", "What waits on whom: the Merge Train landing", "Next exact step: confirm the branch is an ancestor of `origin/main` and report the landed tip", and Part 2 repeats "the branch is queued through the Merge Train". | The branch landed: tip `1ed8428c6` merged through queue `queue-1797444425615-1ed8428` into `f354143f1` (2026-12-16T18:08:02Z; parents `92bd74f37` and `1ed8428c6`), and `1ed8428c6` is an ancestor of current main `b90cdf69c`. `8adb18b61` is also an ancestor, and the remote branch ref still exists at `1ed8428c6`. Part 2 records no landed merge, and line 35 describes a step that is already done. | Record "Landed in `f354143f1` (2026-12-16T18:08:02Z)" in Part 2, change the in-flight and waits fields to landed with nothing waiting, and set "Next exact step" to none. | Fixed, docs only — `e1628e770`. |
| 23-26, 90-91 | The daily-limit findings page "exists only on the unlanded branch `docs/daily-model-limit-2026-12-16` (`8940c4225`)", "no quarantine findings page exists yet on `main` or on any remote branch", and both "were left alone rather than copied or invented". | `docs/agent/findings/DAILY_MODEL_LIMIT_2026-12-16.md` exists on main, added in `e5c89457c` (2026-12-16T15:08:46Z), with rows at `docs/README.md:104` and `docs/agent/README.md:520`; `8940c4225` is also an ancestor of current main and the remote branch still points at it. `docs/agent/findings/QUARANTINE_BRANCH_PILE_2026-12-16.md` exists on main, added in `299fd49db` (2026-12-16T15:20:56Z), and was already an ancestor of `8adb18b61`. | Replace both claims with the current facts: both findings pages exist on `main`, naming the files and commits, and note that this job did not copy them. | Fixed, docs only — `e1628e770`. |
| 48-53 | "the `ROUTES` map and `ROUTE_VIEWS` ... each hold 25 entries" with a 25-name list, "the generated route table has 25 rows", and "chapter 02 says 25 route views". | `ROUTES` and `ROUTE_VIEWS` each hold 27 entries: the 25 listed plus `'e-legs'` and `'hider-helper'`. The generated table still has 25 rows only because `scripts/knowledge-base.ts:227` matches `^\s{2}(\w+):` and skips quoted keys. `docs/knowledge/02-frontend.md:128` still says "25 route views"; chapters 01 and 02 now say "twenty-five routes". | Say both maps hold 27 entries including `e-legs` and `hider-helper`, explain the 25-row generated table by the generator's unquoted-key match, and note chapter 02 still says 25 route views. | Fixed, docs only — `e1628e770`. |
| 56-58 | "`src/domain/deepLinkRoutes.ts` lists 14 names" with a 14-name list, and "chapter 06 now names all 14". | `DEEP_LINKABLE_ROUTE_NAMES` has 15 names; it includes `'e-legs'` between `shows` and `pedigree`. `docs/knowledge/06-platform-build-release.md:128` still says **14 deep-linkable names** and omits `e-legs`. | Say the allowlist has 15 names, adding `e-legs`, and note chapter 06 still says 14. | Fixed, docs only — `e1628e770`. |
| 59-63 | The lessons log "has ten lesson sections numbered 1–9 and 11; lesson 10 and Bea's half ... are still absent. The page now says ten lessons". | The log (129 lines, Last-Edited 2026-12-17) has eleven sections numbered 1–11; `### 10.` is at line 106, and `772f177f9` (2026-12-17T11:00:25Z, `docs(lessons): restore lesson 10 between lessons 9 and 11`) restored lesson 10. Line 14 says "Eleven lessons (numbered 1–11)". Bea's half is still absent, and the dated lesson-11 update at `lessons-enforced-2026-12-16.md:12` is present. | Change the log to eleven lessons numbered 1–11, with lesson 10 present and the page saying eleven; keep Bea's half absent and the lesson-11 update. | Fixed, docs only — `e1628e770`. |
| 64 | "`scripts/gates.json` holds 56 entries. `verify:gates` runs them and passes." | `scripts/gates.json` has 57 entries on current main; it had 56 at landing merge `f354143f1`. The extra entry is `verify:hands-off`. `npm run verify:gates` still exits 0 with PASS. | Say 56 gates at the branch and landing time and 57 now, or refresh the count to 57; keep PASS. | Fixed, docs only — `e1628e770`. |
| 79-80, 84 | "`npm run knowledge:write` wrote 1791 lines, 10 chapters and 105 decisions", and `verify:knowledge-base` PASS "(10 chapters, 27 dependencies, 25 routes and 105 decisions rendered and synced)". | On current main `KNOWLEDGE_BASE.md` is 1,800 lines (150,246 bytes) and `docs/decisions/decisions.json` has 109 entries; `npm run verify:knowledge-base` exits 0 with "10 chapters, 27 dependencies, 25 routes and 109 decisions". Even at landing merge `f354143f1` the KB was 1,790 lines and 108 decisions (103 at `8bf238d9e`), so 1,791/105 matches neither the landed nor the current tree. | Label the 1,791-line/105-decision figures as a branch measurement or refresh them to 1,800 lines and 109 decisions; keep PASS. | Fixed, docs only — `e1628e770`. |
| 32, 68-69 | The Files touched list includes `docs/archive/README.md`, and "the old `docs/agent/...` paths in `docs/archive/README.md` were changed to their current folders (`reports/`, `rules/`, and `state/` where unchanged)". | `docs/archive/README.md` is absent from the current tree: docs-move batch 3 moved it to `AskKim/buffy` `archive/README.md` in A3-5 commit `a2fe26cb8` (2026-12-17T10:15:02Z; buffy commit `d88d2cd38`). `docs/README.md` §Archive says the archive map moved to `AskKim/buffy` on 2026-12-17. The 2026-12-16 job did change `docs/archive/README.md` before the move. | Point the archive map at `AskKim/buffy` `archive/README.md` for current readers, and label `docs/archive/README.md` as the path changed by the 2026-12-16 job before the 2026-12-17 move. | Fixed, docs only — `e1628e770`. |
| 34, 96-97 | Files touched includes `docs/agent/team/wire/INDEX.md`, and "One `bo` wire entry and one rebuilt wire index are included." | Landing merge `f354143f1` changes `docs/agent/team/wire/bo.md` (6 added lines) but not `docs/agent/team/wire/INDEX.md`; the merge result's index equals the first parent `92bd74f37` (newest bo entry 2026-12-16 11:36 CST), not the branch tip's index (11:09 CST). The branch's rebuilt index was superseded by main's newer index at the merge. | Remove `docs/agent/team/wire/INDEX.md` from Files touched and say the branch's rebuilt index was replaced by main's newer index at the merge; only the `bo` entry landed. | Fixed, docs only — `e1628e770`. |

### What matched

- Page shape and history: 97 lines, 87 non-blank, 7,092 bytes, blob
  `55fd5b2927580187c407cac14ef62da8419e9f41`; `**Last-Edited Timestamp:** 2026-12-16`, created in
  `8bf238d9e` (2026-12-16T15:39:20Z) and last changed in `1ed8428c6` (2026-12-16T18:03:07Z). The
  first queue attempt `queue-1797438636762-bfe9dd1` has no remaining remote ref; that is expected
  cleanup history, not a break.
- Landing scope: `f354143f1` changes 24 files under `docs/`, `KNOWLEDGE_BASE.md` and
  `scripts/knowledge-base.ts` (the six knowledge chapters are 01, 02, 06, 07, 08 and 09). The Files
  touched list matches those 24 once `docs/archive/README.md` (moved later) and
  `docs/agent/team/wire/INDEX.md` (did not land) are accounted for. No app code, test, prompt,
  scorecard, deploy file, budget, ceiling, keep-off file, `AskKim/Pedigree` path or
  `export/`, `import/`, `upload/`, `old/` file changed.
- Store, schema and generator: `src/hooks/__tests__/storeContract.keys.json` holds 207 keys, and
  chapters 02, 07 and 08 carry the 207-key count. `public/version.json` says `schemaVersion: 6` and
  `src/domain/models/helpers.ts:968` sets `CURRENT_BACKUP_SCHEMA_VERSION = 6`; chapter 03 line 49
  says the current schema version is 6. The `scripts/knowledge-base.ts` change is only the
  `vitest` purpose line, replacing "336 suites" with "the suite under `src/**/__tests__`".
- Archive paths at the 2026-12-16 landing: at `f354143f1`, `docs/archive/README.md` did point at
  `docs/agent/reports/`, `docs/agent/rules/` and unchanged `docs/agent/state/` pages; the break is
  that the file has since moved to `AskKim/buffy`.
- Hygiene and pointers: `docs/README.md` has one live `OFF_HOURS.md` (now `AskKim/buffy` `agent/TOKEN_FREE_WORK.md`) row (line 627) and the KB
  state-page row at line 177; `docs/agent/README.md` has the state-page row at line 269. The
  touched team and rule pages describe `AskKim/buffy`, `AskKim/staging` `todo/` and `logs/`,
  the two free-time pages, the `rules:load` fallback and rules 9–10. `STATE_OF_PLAY.md:32` links
  `docs/plans/workorder-mvp-transfer-importers-and-photos.yaml`, which exists.
- Checks on current main: `npm run verify:knowledge-base` PASS (10 chapters, 27 dependencies,
  25 routes, 109 decisions); `npm run verify:agent-config` PASS; `npm run verify:agent-doc-links`
  PASS (3,803 links across 607 files, 142 fragments); `npm run audit:docs -- --check` PASS
  (4,794 files, 71 READMEs, 0 findings); `npm run verify:gates` PASS; `npm run verify:wire-index`
  PASS (7 author files, 423 entries). `npm run check:doc-claims` was not required by this brief
  and was not run.
- Historical bridge name: the source page is a dated state page, so its two `AskKim/Misc` mentions
  at lines 15 and 76 stay under the staging-rename rule. Current live pages use `AskKim/staging`,
  and the existing `docs/README.md:177` row already uses it.

### Notes

- Counts in this page were measured on fresh `origin/main` `b90cdf69c` before this findings page
  and its two README rows were added.
- The existing source-page README rows at `docs/README.md:177` and `docs/agent/README.md:269`
  repeat several stale figures (25 routes, 14 deep-link names, ten lessons); the historical wire
  entry `docs/agent/team/wire/bo.md:203-204` and `docs/agent/team/LANDED.md:63` repeat some of
  them too. They were left unchanged in this read-only job; the next fix round can update the
  source page and its live row.
- `docs/archive/README.md` existed and was changed by `8bf238d9e`; it moved to `AskKim/buffy`
  `archive/README.md` in docs-move batch 3 on 2026-12-17. The move does not change the history of
  the 2026-12-16 job.
- The wire-index merge result kept main's newer `bo` entry timestamp (11:36 CST) instead of the
  branch's (11:09 CST); `bo.md` itself has both entries after the merge and the commit's branch
  entry is present.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Fresh `origin/main` `b90cdf69c921400b507ecb8e7e2e8745332b50af` (`b90cdf69c`), fetched
2026-12-17. Source page blob `55fd5b2927580187c407cac14ef62da8419e9f41`, 97 lines (87 non-blank),
7,092 bytes, last changed in `1ed8428c644246197d42a2a1e52bd52a58b0ecd4` (2026-12-16T18:03:07Z),
created in `8bf238d9e6d94ff3a53c0086921c774f32ba46f8` (2026-12-16T15:39:20Z). The source page was
not edited; only this findings page and its two README rows were added. No code, copy, gate,
script, test or workflow changed.

**Evidence read.** `docs/agent/state/kb-refresh-2026-12-16.md`;
`docs/agent/state/staging-repo-rename-2026-12-17.md`; `docs/agent/state/docs-move-batch-3-2026-12-17.md`;
`docs/agent/state/lesson-10-restored-2026-12-17.md`; `docs/agent/state/lessons-enforced-2026-12-16.md`;
`docs/agent/findings/DAILY_MODEL_LIMIT_2026-12-16.md`;
`docs/agent/findings/QUARANTINE_BRANCH_PILE_2026-12-16.md`; `src/components/routes/index.tsx`;
`src/domain/deepLinkRoutes.ts`; `src/domain/models/helpers.ts`; `public/version.json`;
`src/hooks/__tests__/storeContract.keys.json`; `scripts/knowledge-base.ts`; `scripts/gates.json`;
`KNOWLEDGE_BASE.md`; `docs/decisions/decisions.json`; `docs/knowledge/*.md`;
`docs/archive/agent/LESSONS_BUFFY_B_2026-12-13.md`; `docs/agent/team/LANDED.md`;
`docs/agent/team/STATE_OF_PLAY.md`; `docs/agent/team/MISC_BRIDGE.md`;
`docs/agent/team/wire/bo.md`; `docs/agent/team/wire/INDEX.md`; `docs/README.md`;
`docs/agent/README.md`; git history and the landing merge `f354143f1`.

**Commands and probes.**

| Check | Result |
| --- | --- |
| `git rev-parse HEAD`, `wc -l -c`, non-blank count, blob id | `b90cdf69c921400b507ecb8e7e2e8745332b50af`; 97 lines, 87 non-blank, 7,092 bytes; blob `55fd5b2927580187c407cac14ef62da8419e9f41` |
| `git log --follow --format='%H %cI %s'` on source page | created `8bf238d9e` (2026-12-16T15:39:20Z); last change `1ed8428c6` (2026-12-16T18:03:07Z) |
| `git show -s --format='%H %P %cI %s' f354143f1` | merge of `92bd74f37` and `1ed8428c6`, 2026-12-16T18:08:02Z, `Merge remote-tracking branch 'origin/queue-1797444425615-1ed8428'` |
| `git merge-base --is-ancestor` for `1ed8428c6`, `8adb18b61`, `e5c89457c`, `299fd49db`, `8940c4225` | `1ed8428c6`, `8adb18b61`, `e5c89457c`, `299fd49db` and `8940c4225` are all ancestors of current HEAD; `e5c89457c` and `8940c4225` are not ancestors of `8adb18b61`; `299fd49db` is an ancestor of `8adb18b61`; branch ref `freebuff/4effa6a4f8f0f4203f608929` is at `1ed8428c6` |
| `git diff --name-only f354143f1^1 f354143f1` | 24 files; includes `wire/bo.md`; excludes `wire/INDEX.md`; compared with `f354143f1^1`, `wire/INDEX.md` is unchanged and equals first-parent content |
| `git show f354143f1:KNOWLEDGE_BASE.md \| wc -l`; decisions snapshot | 1,790 lines and 108 decisions at `f354143f1`; 1,800 lines and 109 decisions at HEAD; 1,790 lines and 103 decisions at `8bf238d9e` |
| Route and deep-link probes | `ROUTES` 27 entries, `ROUTE_VIEWS` 27 entries; `DEEP_LINKABLE_ROUTE_NAMES` 15 names including `e-legs`; `scripts/knowledge-base.ts:227` matches `^\s{2}(\w+):`; generated table has 25 rows |
| `rg -n "207"` chapters 02/07/08; `schemaVersion` probes | 207 keys present; `public/version.json` schemaVersion 6 and `CURRENT_BACKUP_SCHEMA_VERSION = 6` at `helpers.ts:968`; chapter 03 line 49 says schema version 6 |
| Lessons probe | log has 129 lines, Last-Edited 2026-12-17, eleven `### N.` sections 1–11, `### 10.` at line 106; `772f177f9` restored lesson 10 on 2026-12-17T11:00:25Z; Bea's file absent |
| Gates probe | `scripts/gates.json` 56 entries at `f354143f1`; 57 at HEAD; diff adds `verify:hands-off`; `npm run verify:gates` exits 0 |
| Daily/quarantine probes | daily page added `e5c89457c` (2026-12-16T15:08:46Z), rows at `docs/README.md:104` and `docs/agent/README.md:520`; quarantine page added `299fd49db` (2026-12-16T15:20:56Z) |
| Archive move probes | `docs/archive/README.md` absent from HEAD; A3-5 delete commit `a2fe26cb8` (2026-12-17T10:15:02Z), buffy commit `d88d2cd38`; `docs/README.md` Archive section names the buffy map |
| Current checks | `verify:knowledge-base` PASS (10 chapters, 27 dependencies, 25 routes, 109 decisions); `verify:agent-config` PASS; `verify:agent-doc-links` PASS (3,803 links/607 files/142 fragments); `audit:docs -- --check` PASS (4,794 files/71 READMEs/0 findings); `verify:gates` PASS; `verify:wire-index` PASS (7 author files/423 entries) |
| Bridge-name probe | `AskKim/Misc` at source lines 15 and 76; staging-rename state page keeps dated state pages as historical records; existing `docs/README.md:177` uses `AskKim/staging` |
| Standing checks after edits | `npm run audit:docs -- --check`, `npm run verify:agent-doc-links`, `git diff --check`; results in the landing report |

**Line-by-line coverage.**

| Lines | Checked | Result |
| --- | --- | --- |
| 1-8 | SPDX, title, Last-Edited, PART 1 | match; 97 lines, 87 non-blank; 2026-12-16 date matches history |
| 10-17 | Chat/plan, done summary, morning facts, wire entry, state page | match historically; old `AskKim/Misc` is an allowed historical mention; archive index path breaks at 32/68-69 |
| 18-35 | In-flight field, waits-on-whom, files touched, next exact step | breaks 1 (18-26, 35), 2 (23-26), 8 (32), 9 (34); branch landed at `f354143f1` |
| 39-44 | Branch/base, merged main, rename commit, first queue conflict, queued state | base and rename match; break 1 at 41-44 (queued wording) |
| 46-67 | Measured facts: routes, store contract, deep links, lessons, gates, schema | breaks 3 (48-53), 4 (56-58), 5 (59-63), 6 (64); 207 keys and schema 6 match |
| 68-81 | Archive paths, rename, docs hygiene, generator counts | break 8 at 68-69; break 7 at 79-80; rename/hygiene match; old bridge name allowed |
| 83-88 | Checks on branch tree | PASS statuses match current commands; break 7 at 84 for decision count; `verify:wire-index` matches |
| 90-97 | Left alone: daily/quarantine, dated chapter evidence, plan link, scope, wire index | breaks 2 (90-91) and 9 (96-97); chapter-09 evidence and plan link match; scope exclusions match; wire entry present |

**Checks for this findings page.** `npm run audit:docs -- --check`,
`npm run verify:agent-doc-links` and `git diff --check` run on this branch before landing; results
are in the landing report. This read changed no source page, code, copy, gate, script, test or
workflow. The next job it reveals is the fix round for these nine source-page breaks.
