SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Buffy team pages move Batch 4 state page fresh-eyes read — 2026-12-18

**Last-Edited Timestamp:** 2026-12-19

## PART 1 — FOR HUMANS

This is a read-only check of
[`docs/agent/state/buffy-team-pages-move-batch-4-2026-12-18.md`](../state/buffy-team-pages-move-batch-4-2026-12-18.md)
on fresh `origin/main`. The read started at `8896a585f`
(`8896a585f012375ed7aaf83661df1e9cad885158`); the tip moved during the read to `8a644844e`
(`8a644844e16762a46c99fb068b48ee1e9f700345`), which is the tip used for the line refs below. All 42
lines (32 non-blank, 4,327 bytes) were read. The 14 moved paths, the buffy commit and its paths, the
A3-5 deletions, README rows, decisions rows, scripts, the wire entry and the count of 14 pages were
checked against the A3-5 tree and git history and against a read-only clone of `AskKim/buffy` at its
`main` `99d55b66f`. The source page was not edited; no code, workflow, README row of the source page
or copy changed.

**Result: 3 breaks.**

**Fix status (2026-12-19, fix round on fresh `origin/main` `bc3c4c787`, commit `3620a9d5d`).** All 3 breaks are fixed in [`docs/agent/state/buffy-team-pages-move-batch-4-2026-12-18.md`](../state/buffy-team-pages-move-batch-4-2026-12-18.md): the scope now says docs plus `scripts/verify-decisions.ts` and one decision-check test case; the moved-pages paragraph now says relative links were adjusted but names the live buffy pages that still point to A3-5 paths for moved pages; and the pointer paragraphs now say `AGENTS.md` was only partly rewired, with line 181 still linking the deleted `docs/agent/rules/HOUSEKEEPING.md`. Both state README rows now state that exception instead of "every live pointer in A3-5 rewired". Old wire entries are left as written history and a new `chats` wire entry records the fix. The old `failed-1797653515658-9c6251b` branch was deleted after its commit was confirmed on `main`. The read below is kept as written and the break count stays 3.

| # | Lines | What the page says | What is true at tip | Proof |
| --- | --- | --- | --- | --- |
| 1 | 9 | "**Scope:** docs only. No app code, test source (other than a decision-check test case), prompt, deploy file, budget, ceiling or `AskKim/Pedigree` file changed." | "docs only" is not exact: landing commit `a1dc8c987` also changes `scripts/verify-decisions.ts` (+4/-1) and the decision-check test source `src/domain/__tests__/verifyDecisions.test.ts` (+10). The page itself names the test case and the script later (lines 32 and 40). The rest holds: no app code, prompt, deploy file, budget, ceiling or `AskKim/Pedigree` file changed. | `git show --name-status a1dc8c987` lists `M scripts/verify-decisions.ts` and `M src/domain/__tests__/verifyDecisions.test.ts` among 40 files (`+135 -1,637`); `git show a1dc8c987 -- scripts/verify-decisions.ts src/domain/__tests__/verifyDecisions.test.ts` shows the 5-line script edit and the 10-line test case. |
| 2 | 30 | "The moved pages keep their content; relative links and repo-path mentions were adjusted for buffy." | Not all live repo-path mentions were adjusted. In `AskKim/buffy` `main` `99d55b66f`, `agent/START_FAST.md:73-74` still sends the reader to `AskKim/A3-5` `docs/agent/team/OWNERSHIP.md`, `STATE_OF_PLAY.md`, and `RULINGS_*.md`, and `agent/START_AS_A_NEW_ASSISTANT.md:107,120` still names the newest `AskKim/A3-5` `docs/agent/team/RULINGS_*.md` (line 120 then names `AskKim/buffy` `agent/team/RULINGS_2026-12-13.md` as newest). Those pages moved to buffy; A3-5 `docs/agent/team/` has no `OWNERSHIP.md`, `STATE_OF_PLAY.md` or `RULINGS_*.md` at the tip. The relative Markdown links in the 14 buffy pages all resolve, and the content edits are path and link adjustments only. | `git ls-tree -r --name-only 99d55b66f` and `git show 99d55b66f:agent/START_FAST.md` (lines 73-74), `git show 99d55b66f:agent/START_AS_A_NEW_ASSISTANT.md` (lines 107, 120); `ls docs/agent/team/` shows only `ASK.md`, `DECISIONS.md`, `HANDS_OFF.md`, `README.md`, `WIRE.md`, `ask/`, `wake/`, `wire/`. `AskKim/buffy` `agent/MOVED_FROM_A3_5.md:74` also says every A3-5 pointer names the buffy path, which is false for break 3 below. |
| 3 | 32, 39 | Pointers in A3-5 were rewired in `AGENTS.md`; PART 2 lists `AGENTS.md` under "Pointers rewired". Both state README rows say "every live pointer in A3-5 rewired", and the wire entry says "rewired live pointers". | `AGENTS.md:181` still has the Markdown link `[`HOUSEKEEPING.md`](docs/agent/rules/HOUSEKEEPING.md)`. `docs/agent/rules/HOUSEKEEPING.md` was deleted by `a1dc8c987` and now lives at `AskKim/buffy` `agent/HOUSEKEEPING.md`. `a1dc8c987` changed only `AGENTS.md:36` (the `WIRE_HOWTO.md` link to `AskKim/buffy`). | `git show a1dc8c987 -- AGENTS.md` shows one changed line, line 36; `test ! -e docs/agent/rules/HOUSEKEEPING.md` passes; `git grep -n 'docs/agent/rules/HOUSEKEEPING.md' HEAD` finds `AGENTS.md:181` (and no other live page outside history); README rows at `docs/README.md:29` and `docs/agent/README.md:35`; wire entry at `docs/agent/team/wire/bo.md:23`. |

### What matched

- **Fourteen pages and paths:** all 14 old A3-5 paths are gone at tip, and all 14 new paths exist
  in `AskKim/buffy` `main` `99d55b66f`. The count is 14, not 13 or 15.
- **Buffy commit and batch listing:** `4aa2e493fab7ade300e71eecd13104f47aeacc6b` exists on buffy
  `main`, is an ancestor of `99d55b66f`, and adds the 14 pages plus the Batch 4 rows to
  `agent/MOVED_FROM_A3_5.md` (rows 59-72, each marked `Batch 4, 2026-12-18`). `agent/TIMINGS.md`
  is still present at buffy tip.
- **Rule 8:** buffy `agent/WORKING_TOGETHER.md:39-43` holds the rule 8 "A file stays on dev only if
  the app's build, a check, or a poll needs it there" that the job line names.
- **Deleted copies and scope:** `a1dc8c987` deletes the 14 A3-5 copies and changes 40 files
  (`+135 -1,637`). Apart from the script and test in break 1, the changed files are docs, `AGENTS.md`,
  `ROADMAP.md`, generated renders (`KNOWLEDGE_BASE.md`, `docs/agent/rules/PLATFORM_RULES_FINDINGS.md`),
  decisions, wire index/entry and those two decision-check files. No app code, prompt, deploy file,
  budget, ceiling or `AskKim/Pedigree` file changed. A follow-up commit `e21c6e021` on main fixed
  `docs/agent/rules/RULE_DETAILS.md:68` to point at buffy `agent/HOUSEKEEPING.md`.
- **README rows and pointers:** both READMEs removed rows for moved pages and left one-line pointers
  in their place (`docs/README.md:469` table row and `:652` bullet; `docs/agent/README.md:460` table
  row). The new state-page rows exist at `docs/README.md:29` and `docs/agent/README.md:35`; their
  summaries match the page except for the repeated "every live pointer in A3-5 rewired" phrase in
  break 3.
- **Decisions ledger and tooling:** exactly two `docs/decisions/decisions.json` rows name the moved
  pages, and both now use `AskKim/buffy` in `where`:
  `2026-12-14-v3-gate-csv-in-and-out-imports-after-v3` says
  `AskKim/buffy agent/team/STATE_OF_PLAY.md`, and
  `2026-12-16-dev-repo-keeps-only-what-the-build-check-or-poll-reads` says
  `AskKim/buffy agent/WORKING_TOGETHER.md` (its `decision` text also names the buffy path). The
  focused test case exists at `src/domain/__tests__/verifyDecisions.test.ts:92-101`, and
  `scripts/verify-decisions.ts:134-137` accepts `/^AskKim\/[A-Za-z0-9._-]+\s+\S/`. The focused
  `verifyDecisions` test passed.
- **Gate and script scan:** no script, workflow or `package.json` entry names the moved rule pages
  or matches their old paths. `scripts/check-doc-index.ts:240-286` checks explicit `docs/...md`
  paths and relative links in `docs/agent/rules/*.md`; the remaining rule pages at tip have no old
  moved path (only `AGENTS.md:181` is stale).
- **Wire entry and index:** `docs/agent/team/wire/bo.md:20-26` is the new bo entry with the 14
  page names, buffy commit `4aa2e49`, and the wire/ask/wake/`MEMORY_JOGGER.md` stay note; it repeats
  "rewired live pointers" in break 3. `docs/agent/team/wire/INDEX.md:19` has the matching generated
  bo row. Older wire entries were left as history.
- **Pointers named as rewired:** all the other files in the lines 32 and 39 lists were changed in
  `a1dc8c987` and now name buffy paths: the README indexes, `docs/agent/MEMORY_JOGGER.md`,
  `docs/agent/rules/AGENT_READING_MAP.md`, `docs/agent/rules/START_HERE.md`,
  `docs/agent/rules/MEASURING.md`, `docs/agent/team/README.md`,
  `docs/agent/team/DECISIONS.md`, `AskKim/buffy` `agent/team/WIRE.md`,
  `docs/agent/team/wake/README.md`, `ROADMAP.md`, `AskKim/buffy` `V3_SHIPPABLE_SURFACE.md`,
  `AskKim/buffy` `specs/ALPHA_TO_BETA_SPEC.md`, `docs/fixtures/import-samples/README.md`,
  `docs/agent/state/FRIEND_READY_FLOOR.md`, `docs/agent/state/misc-bridge-2026-12-16.md` and
  `docs/agent/state/misc-bridge-doc-2026-12-15.md`. Only `AGENTS.md` is partial (break 3).
- **Not moved:** `docs/agent/team/wire/`, `docs/agent/team/ask/`, `docs/agent/team/wake/`,
  `docs/agent/MEMORY_JOGGER.md` and `prompts/master_system_prompt.md` stay in A3-5.
- **Relative links and content:** a scan of the 14 buffy pages found 0 broken relative Markdown
  links, and a line diff against the old A3-5 copies shows only path/link adjustments. The stale
  repo-path mentions in break 2 are the remaining defect.

### Notes and what was not verified

- `AskKim/buffy` was read with a temporary read-only clone at `/tmp/buffy-check` (removed after the
  read) at `main` `99d55b66f164a574b62ef965617ecee5049cbaf4`; later buffy commit `99d55b6` changed
  `agent/TIMINGS.md` and not the 14 Batch 4 pages.
- The buffy `LANDED.md` history lines and old ask answers such as
  `docs/agent/team/ask/bea.md:45` still name old A3-5 paths as written history; they are not live
  pointers and are not counted. `docs/agent/archive` history mentions are also left as history.
- This read did not edit the target state page, workflows, code, the decisions ledger or any
  existing README content; it added only this findings page, its two README rows and one wire entry.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Fresh `origin/main` fetched at the start: `8896a585f012375ed7aaf83661df1e9cad885158`
(`8896a585f`); tip after the fetch during the read: `8a644844e16762a46c99fb068b48ee1e9f700345`
(`8a644844e`). Target page is 42 lines, 32 non-blank, 4,327 bytes, blob
`c17a030c39b247b73b82a5f41c7e67c495a27f0d`; added in `a1dc8c987`
(2026-12-19T02:03:04Z), unchanged between `8896a585f` and `8a644844e` (`git diff` empty). The buffy
repo read is `AskKim/buffy` `main` `99d55b66f164a574b62ef965617ecee5049cbaf4`. Read-only; docs only
for this findings page, its README rows and the wire entry.

**Commands and probes.**

| Check | Result |
| --- | --- |
| `git fetch origin +refs/heads/main:refs/remotes/origin/main`; `git rev-parse HEAD origin/main`; `git log -- <target>` | start `8896a585f`; tip moved to `8a644844e`; target 42 lines / 32 non-blank / 4,327 bytes / blob `c17a030c39b...`; only `a1dc8c987` changed it |
| `test -e` for the 14 old A3-5 paths; buffy `git ls-tree` at `99d55b66f`; `git merge-base --is-ancestor 4aa2e493fab7... 99d55b66f`; buffy `MOVED_FROM_A3_5.md` rows 59-72; buffy `TIMINGS.md` | all 14 old paths gone; all 14 new paths present; buffy commit is ancestor of `99d55b66f`; 14 Batch 4 rows dated 2026-12-18; `TIMINGS.md` present |
| Buffy diff of old A3-5 copies vs `99d55b66f`; relative-link scan; stale path scan | changed lines are path/link edits only; 0 broken relative links; stale live paths at `agent/START_FAST.md:73-74`, `agent/START_AS_A_NEW_ASSISTANT.md:107,120` |
| `git show --name-status a1dc8c987`; `git show a1dc8c987 -- AGENTS.md scripts/verify-decisions.ts src/domain/__tests__/verifyDecisions.test.ts docs/decisions/decisions.json` | 40 files `+135 -1,637`; 14 deletions; `AGENTS.md` changed only line 36 (not line 181); `scripts/verify-decisions.ts` +4/-1; `verifyDecisions.test.ts` +10; 2 decision rows renamed to `AskKim/buffy` |
| `git grep -n` old paths across tracked live files; `git grep` in `scripts/`, `.github/workflows/`, `package.json`; read `scripts/check-doc-index.ts:240-286`; `git show e21c6e021` | only live stale hit `AGENTS.md:181`; 0 script/workflow/package path matches; `check-doc-index` checks `docs/agent/rules/*.md`; `e21c6e021` fixed `RULE_DETAILS.md:68` on main |
| `git show a1dc8c987 -- docs/README.md docs/agent/README.md docs/agent/team/wire/bo.md`; `git grep -n` pointer rows; `docs/agent/team/wire/INDEX.md:19` | README rows removed and pointers at `docs/README.md:469,652` and `docs/agent/README.md:460`; state rows at `docs/README.md:29` and `docs/agent/README.md:35`; wire entry `bo.md:20-26` and index row match except break 3 phrase |
| `npx vitest run src/domain/__tests__/verifyDecisions.test.ts`; source read `scripts/verify-decisions.ts:131-138` | PASS; repo-qualified `where` accepts `AskKim/<repo> <path>`; test case at `verifyDecisions.test.ts:92-101` |
| `npm run audit:docs -- --check`; `npm run verify:agent-doc-links` (before edits) | OK — 4,923 files, 72 READMEs, 0 findings; PASS — 3,129 links across 591 files and 140 fragments |

**Line-by-line coverage.**

| Lines | Checked | Result |
| --- | --- | --- |
| 1-9 | title, date, Job, Scope | line 9 break 1 ("docs only" vs script and test); rule 8 wording matches buffy `WORKING_TOGETHER.md:39-43`; date/job match |
| 11-30 | 14 moved paths, count, buffy commit, deletions, content/path note, Batch 4 listing, timings | 14 paths and count match; old copies gone; buffy commit/batch/timings match; line 30 break 2 for stale live repo-path mentions in buffy pages |
| 32 | pointer rewiring sentence, decisions rows, verify script | line 32 break 3 for `AGENTS.md`; decisions rows and repo-qualified path acceptance match |
| 34-42 | PART 2 bullets: buffy commit, deletions, README rows/pointers, decision ledger, gate scan, not moved | commit/deletions/README pointers/decisions/gate scan/not-moved match; line 39 break 3 for `AGENTS.md` |

**Break summary for fix round.** Three wrong claims in the source page: line 9 says "docs only"
though `a1dc8c987` also changes `scripts/verify-decisions.ts` and the decision-check test case; line
30 says repo-path mentions were adjusted for buffy though live buffy pages still name A3-5 paths for
moved pages; lines 32 and 39 list `AGENTS.md` as rewired though `AGENTS.md:181` still links the
deleted `docs/agent/rules/HOUSEKEEPING.md` (the same "every live pointer rewired" claim is repeated
in both state README rows at `docs/README.md:29` and `docs/agent/README.md:35`, and in the bo wire
entry at `docs/agent/team/wire/bo.md:23`). The target page, workflows and code were not edited here.
