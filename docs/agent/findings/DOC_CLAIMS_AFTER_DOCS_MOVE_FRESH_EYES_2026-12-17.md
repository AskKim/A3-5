SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Doc-claims state page fresh-eyes read — 2026-12-17

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

This is a read-only check of
[`docs/agent/state/doc-claims-after-docs-move-2026-12-17.md`](../state/doc-claims-after-docs-move-2026-12-17.md)
on fresh `origin/main` `189d251e2` (`189d251e2d0f2edbed1d5ae21ea56157739493fb`), fetched on
2026-12-17. All 65 lines (44 non-blank; 6,902 bytes) were read in one pass; no part was skipped.
Every path, file name, count, command, gate, quoted word, state and pointer was checked against the
current tree, the base and fix commits, the four target pages, the README and wire rows, and the
`AskKim/buffy` tree and moved-path map. The page has no reference to the bridge repository (neither
the old `AskKim/Misc` name nor the current `AskKim/staging` name), so the rename changes nothing
here. The source page was not edited; docs only. No code, copy, gate, script, test or workflow file
changed.

**Result: 4 breaks.**

| Lines | What the page says | What the tree shows | Fix in one sentence | Fix status |
| --- | --- | --- | --- | --- |
| 21, 49 | `docs/agent/team/LANDED.md` — 1 finding "(line 242)"; the table repeats "242 `docs/agent/team/CROSS_TALK_FINDINGS.md`". | The `ee585ee2b` landing line is now **line 257** of `docs/agent/team/LANDED.md`; `rg -n "ee585ee2b" docs/agent/team/LANDED.md` returns only line 257. It was line 242 at base `26aca8f00` and at fix commit `65ad22596`; later landing lines moved it down. | Change the line pointer at 21 and 49 from 242 to 257 (or call it "line 242 at the fix commit; line 257 now"). Fixed in `60a7543bf`. |
| 32, 56, 60 | "`npm run check:doc-claims` now passes on this tree." Done says "PASS (1,404 sources)"; Checks says "PASS (1,405 sources)". | On fresh `origin/main` `189d251e2`, `npm run check:doc-claims` exits 1 with **2 findings in 1,487 sources**: `docs/agent/rules/COVERAGE.md:1089` and `:1145` name the moved `docs/agent/COVERAGE_DARK_LINES.md`. At fix commit `65ad22596`, the check exits 0 and prints "PASS — 1405 source(s)"; at base `26aca8f00`, it exits 1 with 42 findings in 1,404 sources. Line 56's 1,404 does not match the fix-commit output or line 60's 1,405. | Mark the PASS as "at fix commit `65ad22596`, 1,405 sources", correct the Done count to 1,405, and record the current failure (2 findings, 1,487 sources) or remove "now passes on this tree". Fixed in `60a7543bf`. |
| 36, 61 | "The final check run, README rows, wire entry and landing are recorded in Part 2." / "Next exact step — Push the branch through the Merge Train and report the landed main tip." | The branch landed: `65ad22596` (fix commit) is merged through branch merge `75245e8cd` into queue merge `948116b8c` (2026-12-17T14:04:50Z) on main, and `65ad22596` is an ancestor of `189d251e2`. Part 2 has no landed tip or merge commit, and line 61 still describes a push that is already done. | Record "Landed in `948116b8c` (2026-12-17T14:04:50Z)" in Part 2 and set "Next exact step" to none. Fixed in `60a7543bf`. |
| 60 | Checks gives `audit:docs` as "4,659 files, 70 READMEs, 0 findings" and `verify:agent-doc-links` as "3,301 links, 517 files, 140 fragments". | On fresh `origin/main` `189d251e2` before this findings page, `npm run audit:docs -- --check` exits 0 with **4,776 files scanned, 71 README(s), 0 finding(s)**, and `npm run verify:agent-doc-links` exits 0 with **3,764 link(s) across 592 file(s) and 142 fragments**. Both commands still pass, and `npm run verify:gates` still prints PASS. | Label these counts as the fix-commit measurement or refresh them to the current tree; keep the PASS status. Fixed in `60a7543bf`. |

### What matched

- Page shape and base: 65 lines, 44 non-blank, 6,902 bytes; `**Last-Edited Timestamp:** 2026-12-17`;
  commit `65ad22596` is 2026-12-17T13:56:56Z, its parent is `26aca8f00`, and `git log --follow`
  shows one commit for the page. The commit changes 9 files (7 modified, the state page added, and
  no deletes or moves), all under `docs/`; no rule, prompt, scorecard, deploy file, budget, ceiling,
  script or `AskKim/Pedigree` file changed. No `AskKim/Misc` or `AskKim/staging` mention appears.
- Base findings: at `26aca8f00`, `npm run check:doc-claims` exits 1 with 42 findings in 1,404
  sources. The four pages and line pointers at 18-21 match the base: inventory lines 67-81 (15),
  recap lines 78 and 99 (2), batch 3 lines 19-41 and 66-67 (24; line 20 is not a finding), and
  LANDED line 242 (1, now shifted — break 1).
- Moved files: the `AskKim/buffy` tree (GitHub API `main`, tree `5a9a80c941ced8a649b82089d7d20389e5fc4bc4`)
  has the files at the new paths, and `agent/MOVED_FROM_A3_5.md` has a row for each moved path. The
  old paths are absent from A3-5; the old names that remain in the target pages are marked as moved
  history or test strings. Current `check:doc-claims` reports no findings in the four target pages.
- Target fixes: inventory rows 67-81 name `AskKim/buffy` `audits/` paths (line 81:
  `audits/legacy/code-spaghetti-audit.md`) and say MOVED; recap lines 78 and 99 name
  `AskKim/buffy` `agent/RECAP_TEMPLATE.md` and keep the 89-line former A3-5 reading at line 78;
  batch 3 lists the 24 archive files at `AskKim/buffy` `archive/` with the two test-string notes at
  lines 66-67 (the old paths appear only as strings in `skipTable.test.ts` and
  `coldStoreGlossary.test.ts`); LANDED line 257 names `AskKim/buffy` `agent/CROSS_TALK_FINDINGS.md`
  and says it moved in docs batch 1.
- Chat, wire and rows: chat id `freebuff/5dd8d3c83eb4cd0e6a3c7e33`, branch
  `docs/doc-claims-after-docs-move` and no plan file match [wire/chats.md:276-281](../team/wire/chats.md)
  and the commit; both README rows exist at `docs/README.md:114` and `docs/agent/README.md:71`.
  The Files touched list at line 59 matches the 9 files in `65ad22596`.
- Stay on dev: `docs/agent/findings/DOCS_MOVE_INVENTORY_2026-12-17.md:162` leaves
  `docs/agent/team/LANDED.md` UNCLEAR, matching line 65; the other stated scope limits match the
  fix commit. `npm run verify:gates` passes on fresh main.

### Notes

- The fix commit `65ad22596` was made after base `26aca8f00`; at `65ad22596` the check printed
  `PASS — 1405 source(s) read...`. Commit `857a2c448` (2026-12-17 16:34:49 UTC, "docs(agent): fix
  COVERAGE fresh-eyes breaks") later added the two `docs/agent/COVERAGE_DARK_LINES.md` mentions at
  `docs/agent/rules/COVERAGE.md:1089,1145`. Thus line 32 was true at the fix, but it is false on the
  current tree; this is not a mistake in the original fix.
- The audit and link counts on line 60 were measured on fresh `origin/main` `189d251e2` before this
  findings page and its README rows were added. They are still above the page's figures because more
  pages and links landed after `65ad22596`; both checks still pass.
- The `ee585ee2b` pointer at line 242 was correct at base and at `65ad22596`; it is now 257 because
  later landings added lines above it in `LANDED.md`.
- `docs/agent/team/wire/chats.md:279` says "Ref: Land docs/doc-claims-after-docs-move through the
  Merge Train"; the landing merge is `948116b8c` (parents `e9174bfec` and `75245e8cd`), and
  `75245e8cd` merged `65ad22596` with main `143c6d31b`.
- `AskKim/staging` is the current bridge repo name. The source page names only `AskKim/buffy` (the
  docs repo) and `AskKim/Pedigree`, so no bridge reference is stale.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Fresh `origin/main` `189d251e2d0f2edbed1d5ae21ea56157739493fb` (`189d251e2`), fetched
2026-12-17 on branch `work-doc-claims-read`. The source page is 65 lines (44 non-blank), 6,902
bytes, last committed in `65ad22596b65078fc9e66c6194bb096a1a0f7ab0` (2026-12-17T13:56:56Z) on
`docs/doc-claims-after-docs-move` from base `26aca8f00`; its parent is `26aca8f00`. Read-only on
the source page; docs only.

**Evidence read.**
- `docs/agent/state/doc-claims-after-docs-move-2026-12-17.md` (65 lines),
  `docs/agent/findings/DOCS_MOVE_INVENTORY_2026-12-17.md`,
  `docs/agent/findings/RECAP_TEMPLATE_FRESH_EYES_2026-12-17.md`,
  `docs/agent/state/docs-move-batch-3-2026-12-17.md`, `docs/agent/team/LANDED.md`,
  `docs/agent/team/wire/chats.md`, `docs/README.md`, `docs/agent/README.md`.
- `scripts/check-doc-claims.ts`, `src/domain/__tests__/skipTable.test.ts`,
  `src/domain/__tests__/coldStoreGlossary.test.ts`, `docs/agent/rules/COVERAGE.md`.
- External: `AskKim/buffy` GitHub tree for `main` (tree `5a9a80c941ced8a649b82089d7d20389e5fc4bc4`,
  not truncated) and raw `agent/MOVED_FROM_A3_5.md`.

**Probes run.**

| Check | Result |
| --- | --- |
| `git rev-parse HEAD`, source page `wc -l -c`, non-blank count | `189d251e2d0f2edbed1d5ae21ea56157739493fb`; 65 lines, 6,902 bytes, 44 non-blank |
| `git show --name-status --oneline 65ad22596` | 9 files: 7 `M`, 1 `A` (state page), 0 deletes or renames; all under `docs/`; parent `26aca8f00` |
| Base worktree at `26aca8f00`: `npx tsx scripts/check-doc-claims.ts` | exit 1 — `FAIL — 42 claim(s) in 1404 source(s)`; LANDED finding at line 242 |
| Fix worktree at `65ad22596`: `npx tsx scripts/check-doc-claims.ts` | exit 0 — `PASS — 1405 source(s) read...` |
| Current tree: `npm run check:doc-claims` | exit 1 — `FAIL — 2 claim(s) in 1487 source(s)`; `docs/agent/rules/COVERAGE.md:1089` and `:1145` name `docs/agent/COVERAGE_DARK_LINES.md` |
| Current tree: `npm run audit:docs -- --check` | exit 0 — 4,776 files scanned, 71 README(s), 0 finding(s) (before this findings page and its README rows) |
| Current tree: `npm run verify:agent-doc-links` | exit 0 — 3,764 links across 592 file(s), 142 fragments (before this findings page and its README rows) |
| Current tree: `npm run verify:gates` | exit 0 — PASS |
| `rg -n "ee585ee2b" docs/agent/team/LANDED.md` | line 257; line 242 is a different landing |
| `git show -s --format='%h %P %cI %s' 948116b8c 75245e8cd` | `948116b8c` (2026-12-17T14:04:50Z) merges queue branch; `75245e8cd` merges `65ad22596` with main `143c6d31b`; `65ad22596` is ancestor of `189d251e2` |
| `git log -5 --oneline -- docs/agent/rules/COVERAGE.md` and `git blame` at 1089/1145 | `857a2c448` (2026-12-17 16:34:49 +0000) added both `docs/agent/COVERAGE_DARK_LINES.md` claims |
| Buffy tree API and raw `agent/MOVED_FROM_A3_5.md` | all moved files present at new paths; rows exist for the moved paths; old A3-5 paths absent |
| Old A3-5 path existence (`docs/agent/...`, `docs/archive/...`, `docs/code-spaghetti-audit.md`) | all checked old moved paths are absent; four staying files remain under `docs/archive/` |
| Bridge-name scan of source page | no `AskKim/Misc` and no `AskKim/staging` mention |
| Standing checks after edits | `npm run audit:docs -- --check`, `npm run verify:agent-doc-links`, `git diff --check`; results in the landing report |

**Coverage.**

| Lines | Checked | Result |
| --- | --- | --- |
| 1-5 | SPDX header, title, Last-Edited date | match; date matches the 2026-12-17 fix commit |
| 7-10 | Job, branch/base, docs-only scope and untouched files | match; branch is from `26aca8f00`; 9 docs files changed, no moves/deletes; no bridge name |
| 12-16 | Part 1 heading and base check 42 findings / 1,404 sources | match; worktree confirms 42/1,404 at `26aca8f00` |
| 18-21 | Four target pages and finding counts/line pointers | 18-20 match; 21 breaks: LANDED line 242 is now 257 |
| 23 | Buffy has every named file and map rows; old A3-5 files moved to buffy | match; buffy tree and map verified; old paths absent |
| 25-30 | Five fix bullets and moved paths | all content matches target pages; line pointer at 30 is covered by break at 21/49 |
| 32 | "`npm run check:doc-claims` now passes on this tree." | break: current tree exits 1 with 2 findings in 1,487 sources; fix commit was PASS 1,405 |
| 34-36 | Waits on whom and Part 2 record | landing is not recorded in Part 2; break at 36 (with 61) |
| 38-42 | Part 2 heading, 42 moved path claims and wording | match; current check has no findings in the four pages |
| 44-49 | Findings table rows and decisions | 44-48 match; 49 repeats the stale LANDED line 242 pointer (break) |
| 51-59 | Fields: Chat/plan, Done, In flight, Waits, Files touched | 55, 57-59 match; 56 breaks on PASS 1,404 vs fix output 1,405 and current failure |
| 60 | Checks row | break: check pass claim stale; audit 4,659/70 vs current 4,776/71; links 3,301/517/140 vs current 3,764/592/142; `verify:gates` PASS matches |
| 61 | Next exact step push through Merge Train and report tip | break: branch already landed at `948116b8c`; no next step remains |
| 63-65 | Not done: no moves/deletes, scope untouched, LANDED stays on dev | match; inventory line 162 marks LANDED UNCLEAR; no rule/prompt/budget/etc. changed |

**Checks for this findings page.** `npm run audit:docs -- --check`,
`npm run verify:agent-doc-links` and `git diff --check` run on this branch before landing; results
are in the landing report. This read changed no source page, code, copy, gate, script, test or
workflow. The next job it reveals is the fix round for these four source-page breaks.
