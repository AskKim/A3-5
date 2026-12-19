SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# RED_MAIN_RULE_DUPLICATION_PARITY state page fresh-eyes read — 2026-12-19

**Last-Edited Timestamp:** 2026-12-19

## PART 1 — FOR HUMANS

This is a read-only fresh-eyes check of
[`docs/agent/state/red-main-rule-duplication-sweep-parity.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/state/red-main-rule-duplication-sweep-parity.md)
on fresh `origin/main` `cb8253e9b` (`cb8253e9b7ac0842b1e5852baf204c19c41503f3`), fetched on
2026-12-19. All 81 lines (58 non-blank, 4,277 bytes, blob
`07ae2f5655e3cc8f4dceb5c1f1d19eb03078ecbe`) were read. The page was added in `ca36d0ef7`, changed
by the merge `d52c8218a` (both 2026-12-14) and is unchanged since. The target page, code, tests,
plans and old wire entries were not edited; only this findings page, one row in each README
(`docs/README.md`, `docs/agent/README.md`) and one `chats` wire entry are added. Both state rows
already exist (`docs/README.md:453`, `docs/agent/README.md:276`), so no state row was added.

**Fix status (2026-12-19, fix round on fresh `origin/main` `052781baf`, commit `952df93bc`).** All 7 breaks are fixed in [`docs/agent/state/red-main-rule-duplication-sweep-parity.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/state/red-main-rule-duplication-sweep-parity.md): Break 1 corrects the opening and the title: the two rule files were red on `main` from `ad82a13d3` (16:24:35 UTC) until `d9b3fd983` landed in `10ef1185f` (22:19:11 UTC), and run `49410923902` on `main` at `ce6dfd4f` failed at `Run domain unit tests` on `agentWirePlainTextProof.test.ts:76` (a `chats` wire heading), fixed by `682fc2292` and merged in `1762f1b55`; Break 2 dates the replay to `49d19c81b`, the branch base nine first-parent steps before `ce6dfd4f`, and states that both files pass 22/22 at `ce6dfd4f`; Break 3 orders the timeline: `d9b3fd983` landed at 22:19:11 UTC, before `656fba085` was committed at 23:07:32 UTC, and records the branch merges `d52c8218a` and `0e65b621d`; Break 4 records the landing merge `86c04cec3` (23:21:09 UTC) from queue `queue-1797290445157-0e65b62`, the follow-up merges `1762f1b55` and `4a9d52b06`, and the deploy results; Break 5 changes 37 to 35 moved rule pages (37 in the folder at `49d19c81b` after `53e9b2193` and `9c19cb57f`); Break 6 labels the checks table as the `656fba085` reading and adds the fresh tip `052781baf` reading (54 rule sources, 1,376 blocks; 60 chain gates, 68 CI commands; 22 passed); Break 7 notes the `LANDED.md` bullet now lives in `AskKim/buffy` `agent/team/LANDED.md` after `a1dc8c987`. Both state README rows (`docs/README.md`, `docs/agent/README.md`) now match the fixed facts, and the `docs/README.md` row label now names the `state/` path. Old wire entries are left as written history; a new `chats` wire entry records the fix. The read below is kept as written and the break count stays 7.

**Result: 7 breaks.**

| # | Target line(s) | What the page says | What is true at the tip | Proof |
| ---: | --- | --- | --- | --- |
| 1 | 10–12 | The "Deploy to GitHub Pages" run on `main` at `ce6dfd4f` failed at the unit-test step because two test files were red: `ruleDuplication.test.ts` and `sweepParity.test.ts`. | Run `49410923902` did run on `main` at `ce6dfd4f` (`Deploy to GitHub Pages`, `workflow_dispatch`, 2026-12-14 22:39:05–22:42:33 UTC, conclusion `failure`) and its `build` job failed at step 5 `Run domain unit tests`, but the check-run annotation names `src/domain/__tests__/agentWirePlainTextProof.test.ts:76`: newest wire entry `"2026-12-14 16:29 CST — chats (chat: freebuff-stock-sheet)"` did not match the person-name pattern. At `ce6dfd4f` both named files pass, 22 passed (9 + 13), because `d9b3fd983` is already an ancestor of `ce6dfd4f` (via merge `10ef1185f`, 22:19:11 UTC). The wire-proof failure was fixed in `682fc2292` (23:22:04 UTC), merged in `1762f1b55` (23:22:57 UTC); deploy run `49419035013` on `1762f1b55` succeeded at 23:24:43 UTC. | GitHub API `/repos/AskKim/A3-5/actions/runs/49410923902` (`head_sha` `ce6dfd4f...`, `conclusion` `failure`), its jobs (guard success, build failure at `Run domain unit tests`, deploy skipped) and check-run `152085811258` annotations; worktree replay at `ce6dfd4f`: `Test Files 2 passed (2)`, `Tests 22 passed (22)`; `git merge-base --is-ancestor d9b3fd983 ce6dfd4f` exit 0; `git show -s --format='%h %ci %s' 10ef1185f 682fc2292 1762f1b55`; API run `49419035013` success. |
| 2 | 26–27 | "Ran on a clean worktree of `origin/main` (`49d19c81b`, the tip after `ce6dfd4f` was fetched; the two failing files were identical in the failure to the `ce6dfd4f` run)". | `49d19c81b` is 2026-12-14 22:04:37 UTC, nine first-parent steps before `ce6dfd4f` (22:37:34 UTC), and the parent of `656fba085` (the branch base). It is not a tip after `ce6dfd4f`. Both failures do reproduce at `49d19c81b`: `ruleDuplication` 1 failed / 8 passed and `sweepParity` 13 failed / 0 passed (ENOENT at `sweepParity.test.ts:172`). At `ce6dfd4f` the same two files pass 22/22, so the failures are not identical to that run. | `git log --first-parent --format='%h %ci %s' 49d19c81b..ce6dfd4f` lists nine commits (`a2ecd61a2`, `10ef1185f`, `076e52262`, `aee256f02`, `227f9a380`, `b797a17ca`, `ae455c3b2`, `3b32ff047`, `ce6dfd4f`); `git show -s --format='%P' 656fba085` -> `49d19c81b...`; worktree replay at `49d19c81b` (`14 failed / 8 passed` over both files; `ruleDuplication` assertion `expected [ 'AGENTS.md', …(20) ] to include 'docs/agent/rules/WORK_ORDER_PROTOCOL.md'`; `sweepParity` ENOENT at line 172) and at `ce6dfd4f` (`22 passed`). |
| 3 | 20 | "While that branch waited in the Merge Train, another landing put the same two edits on `main` as `d9b3fd983`"; the branch adds only the state page, its index rows, the `LANDED.md` bullet and the wire entry. | `d9b3fd983` was committed 22:13:46 UTC and landed on `main` in `10ef1185f` at 22:19:11 UTC. `656fba085` was committed 23:07:32 UTC on parent `49d19c81b`; `ca36d0ef7` followed at 23:13:01 UTC; the branch merged `origin/main` in `d52c8218a` (23:17:49 UTC) and `0e65b621d` (23:20:39 UTC). `d9b3fd983` was on `main` about 48 minutes before the branch commit existed, so the branch was not waiting in the Merge Train then. The two files' content in `d9b3fd983` and `656fba085` is identical. `ca36d0ef7` changed `docs/README.md`, `docs/agent/README.md`, the state page, `docs/agent/team/LANDED.md`, `wire/INDEX.md` and `wire/bo.md`; the branch later merged `main` twice, and its wire entry was re-appended in `e2b0550d4` (landed in `4a9d52b06`, 23:30:55 UTC). | `git show -s --format='%h %ai %ci %s' d9b3fd983 10ef1185f 656fba085 ca36d0ef7 d52c8218a 0e65b621d`; `git diff --stat d9b3fd983 656fba085 -- scripts/verify-rule-duplication.ts src/domain/__tests__/sweepParity.test.ts` empty; `git show --name-status --format='' ca36d0ef7 0e65b621d`; `git log --first-parent --format='%h %ci %s' --since='2026-12-14 22:00' --until='2026-12-14 22:25' origin/main` shows `10ef1185f` at 22:19:11. |
| 4 | 71–76 | **Landing:** "Queued with `npm run land` from branch `fix/red-tests` on `AskKim/A3-5`. After it lands, check whether a new \"Deploy to GitHub Pages\" run starts for `main`; the deploy is not triggered by hand." | The branch landed in merge `86c04cec3` (2026-12-14 23:21:09 UTC), merging queue branch `queue-1797290445157-0e65b62` (second parent `0e65b621d`); the state page is an ancestor of `origin/main`. Follow-up merges `1762f1b55` (23:22:57 UTC, queue `queue-1797290536353-682fc22`, wire-proof fix `682fc2292`) and `4a9d52b06` (23:30:55 UTC, queue `queue-1797291028961-e2b0550`, re-appended wire entry `e2b0550d4`) followed. Deploy run `49417080011` on `84e9bb3a6` succeeded at 23:13:29 UTC, and `49419035013` on `1762f1b55` succeeded at 23:24:43 UTC. The page names no landing merge and keeps an "After it lands" step. | `git show -s --format='%h %P %ci %s' 86c04cec3 4a9d52b06 1762f1b55 e2b0550d4`; `git merge-base --is-ancestor ca36d0ef7 origin/main` exit 0; GitHub API deploy-pages runs `49417080011` (`success`, `84e9bb3a6`), `49419035013` (`success`, `1762f1b55`). |
| 5 | 43 | "so the 37 moved rule pages were silently outside the gate". | `ad82a13d3` moved 35 rule pages into `docs/agent/rules/` (60 top-level `docs/agent/*.md` before, 1 after; 35 files under `docs/agent/rules/` at that commit). The folder held 37 at `49d19c81b` because `OFF_HOURS.md` was added in `53e9b2193` (16:47:09 UTC) and `WHAT_AN_ASSISTANT_CAN_DO.md` in `9c19cb57f` (20:50:53 UTC). | `git ls-tree --name-only ad82a13d3 docs/agent/rules/ \| wc -l` -> 35; `git diff-tree -r --no-commit-id --name-status ad82a13d3 \| grep 'docs/agent/rules/' \| wc -l` -> 35; `git log --diff-filter=A --format='%h %ci %s' --name-only ad82a13d3..49d19c81b -- docs/agent/rules` lists `OFF_HOURS.md` (`53e9b2193`) and `WHAT_AN_ASSISTANT_CAN_DO.md` (`9c19cb57f`). |
| 6 | 60–66 | **Checks on branch `fix/red-tests` (tip `656fba085`):** `verify:rule-duplication` PASS — 58 rule sources, 1379 blocks, no repeats; `verify:sweep-parity` PASS — 56 chain gates, 64 CI commands. | Both counts match `656fba085` on replay. At current `origin/main` `cb8253e9b`, `verify:rule-duplication` prints `PASS — 54 rule source(s), 1376 block(s) (78 in the pinned carriers), no block repeated across files` and `verify:sweep-parity` prints `PASS — 60 chain gate(s) all run in CI and reachable from the full-sweep table, 68 CI command(s) accounted for, 20 named in the sweep, 8 build-only`. Both test files still pass 22 (9 + 13) at the tip. The state page records no tip reading. | Worktree replay at `656fba085`: `verify-rule-duplication` 58/1379 PASS, `verify-sweep-parity` 56/64 PASS; at tip: `npm run verify:rule-duplication`, `npm run verify:sweep-parity`, `npx vitest run src/domain/__tests__/ruleDuplication.test.ts src/domain/__tests__/sweepParity.test.ts` -> 22 passed. |
| 7 | 20 | The branch adds "the `LANDED.md` bullet". | `docs/agent/team/LANDED.md` was deleted in `a1dc8c987` (`docs(agent): move fourteen Buffy team pages to buffy (Batch 4)`, 2026-12-19 02:03:04 UTC) and now lives at `AskKim/buffy` `agent/team/LANDED.md`; the red-main bullet is at line 193 there. The A3-5 path is absent at the tip. | `git show --name-status --format='' a1dc8c987 -- docs/agent/team/LANDED.md` -> `D`; `ls docs/agent/team/LANDED.md` -> `No such file or directory`; `docs/agent/state/buffy-team-pages-move-batch-4-2026-12-18.md:26` names the move; raw `AskKim/buffy` `agent/team/LANDED.md:193`. |

Smallest fixes:

1. Correct the opening: the two named files were red on `main` from `ad82a13d3` (16:24:35 UTC)
   until `d9b3fd983` landed in `10ef1185f` (22:19:11 UTC). Run `49410923902` on `ce6dfd4f` failed at
   `Run domain unit tests` on `agentWirePlainTextProof.test.ts:76` (a `chats` wire heading), fixed by
   `682fc2292` and merged in `1762f1b55`.
2. Say the failure was reproduced at `49d19c81b`, the branch base (22:04:37 UTC), nine first-parent
   steps before `ce6dfd4f`; the quoted failures belong to `49d19c81b`, not to the `ce6dfd4f` run.
3. Say `d9b3fd983` landed on `main` at 22:19:11 UTC (`10ef1185f`), before `656fba085` was committed
   at 23:07:32 UTC; the branch merged `main` in `d52c8218a` and `0e65b621d`.
4. In **Landing**, name the landing merge `86c04cec3` (23:21:09 UTC, queue
   `queue-1797290445157-0e65b62`) and its follow-up merges `1762f1b55` and `4a9d52b06`; replace the
   "After it lands" step with that result.
5. Change "37 moved rule pages" to "35 moved rule pages (37 in the folder at `49d19c81b`)".
6. Label the checks table as the `656fba085` reading and add the current tip counts: 54 rule sources,
   1376 blocks; 60 chain gates, 68 CI commands; both test files 22 passed.
7. Note that `docs/agent/team/LANDED.md` moved to `AskKim/buffy` `agent/team/LANDED.md` in
   `a1dc8c987` (Batch 4).

### Claims checked

| # | Page line(s) | Claim checked | Result at tip |
| ---: | --- | --- | --- |
| 1 | 1–6, 81 | Header, title date 2026-12-14, Last-Edited Timestamp 2026-12-14, page size. | Match: 81 lines, 58 non-blank, 4,277 bytes, blob `07ae2f5655e3cc8f4dceb5c1f1d19eb03078ecbe`; added `ca36d0ef7`, changed `d52c8218a`; unchanged since. |
| 2 | 14–15 | The cause was the docs landing `ad82a13d3` at 16:24 UTC that moved rule pages into `docs/agent/rules/`. | Match: `ad82a13d3` is 2026-12-14 16:24:35 UTC, subject `docs: sort docs/agent/ into state, rules, findings and reports`; it moved 35 pages into `docs/agent/rules/`. |
| 3 | 15–18 | The pages the tests name are present; the code and test setup were stale, not the expectations. | Match: `docs/agent/rules/WORK_ORDER_PROTOCOL.md`, `ENGINE_DIGEST.md` and `FULL_SWEEP_RUNBOOK.md` exist at the tip and at `49d19c81b`; `ad82a13d3` rewired their paths in the tests (`ruleDuplication.test.ts`, `sweepParity.test.ts`) and `PINNED_CARRIERS` in `verify-rule-duplication.ts` plus the runbook path in `verify-sweep-parity.ts`, but not `discoverSources` or the fixture `mkdir`. |
| 4 | 20 | Commit `656fba085` on branch `fix/red-tests`. | Match: `656fba085` exists with subject `fix(gates): scan docs/agent/rules in rule-duplication and create it in the sweep fixture`, parent `49d19c81b`; wire entry `bo.md:1379` and merge messages call the branch `fix/red-tests`. |
| 5 | 20 | `d9b3fd983` has the subject `fix(import): name the file just added in a parse failure, and green main's red tests`. | Match: `git show -s --format='%s' d9b3fd983` is exactly that line; `d9b3fd983` and `656fba085` have identical contents for the two fixed files. |
| 6 | 29–31 | `ruleDuplication.test.ts` — 1 failed, 8 passed; `AssertionError: expected [ 'AGENTS.md', …(20) ] to include 'docs/agent/rules/WORK_ORDER_PROTOCOL.md'`; `collectBlocks` returned 21 sources: `AGENTS.md`, `docs/agent/*.md`, `docs/agent/platforms/*.md`. | Match at `49d19c81b` on replay: `1 failed / 8 passed (9)`, same assertion; sources 1 `AGENTS.md` + 12 `docs/agent/*.md` + 8 `docs/agent/platforms/*.md` = 21, no `docs/agent/rules/*.md`. |
| 7 | 32–34 | `sweepParity.test.ts` — 13 failed, 0 passed; ENOENT on `docs/agent/rules/FULL_SWEEP_RUNBOOK.md` at `fixture` (`sweepParity.test.ts:172`). | Match at `49d19c81b` on replay: `13 failed / 0 passed (13)`, `fixture src/domain/__tests__/sweepParity.test.ts:172:3` `writeFileSync(`, line 173 joins `docs/agent/rules/FULL_SWEEP_RUNBOOK.md`; line 163 creates `docs/agent`. |
| 8 | 42–44 | `discoverSources` scanned only `docs/agent/*.md` and `docs/agent/platforms/*.md`; `sources` never held `docs/agent/rules/WORK_ORDER_PROTOCOL.md`; the page exists in the tree. | Match at `49d19c81b`: the script read `DOCS_DIR` and `PLATFORM_DIR` only (no `RULES_DIR`); `verify:rule-duplication` printed `PASS — 21 rule source(s), 457 block(s)`; the rule page exists. The count "37 moved" is Break 5. |
| 9 | 45–46 | `fixture()` created `docs/agent` but wrote `docs/agent/rules/FULL_SWEEP_RUNBOOK.md`; every case died with ENOENT before asserting. | Match at `49d19c81b`: line 163 `mkdirSync(join(dir, 'docs/agent'), ...)`, line 173 writes `docs/agent/rules/FULL_SWEEP_RUNBOOK.md`; all 13 cases fail at that line. |
| 10 | 48 | No rule page and no chain gate was missing; no app change was needed. | Match: both rule pages exist; `verify:sweep-parity` is PASS with 56 chain gates and 64 CI commands at `ad82a13d3` and `49d19c81b`; the fix touches only the script and the test. |
| 11 | 50–55 | Fix `656fba085`: added `RULES_DIR = 'docs/agent/rules'` and scanned it in `discoverSources`; `fixture()` now runs `mkdirSync(join(dir, 'docs/agent/rules'), { recursive: true })`. | Match: `git show 656fba085` shows exactly those additions and no expectation change. |
| 12 | 57–58 | No expectation was deleted or loosened; test assertions are unchanged. | Match: the `656fba085` diff changes only the two additions; the test edits in `ad82a13d3` were the path rewires that stayed. |
| 13 | 60–69 | Checks table on branch tip `656fba085`; both test files 22 passed (9 + 13); tsc clean; `verify:gates` PASS after `rules:load`; `audit:docs -- --check` 0 findings. | Gate counts and the 22-test split match `656fba085` (see Break 6 for the tip counts). `npx tsc --noEmit`, `verify:gates` and `audit:docs -- --check` on the old branch were not replayed. |
| 14 | 71–76 | Landing run named in the report was `49410923902` on `main` at `ce6dfd4f`; start commit of the job `49d19c81b`; deploy not triggered by hand. | Match for the run and the branch base: GitHub API run `49410923902` has `head_sha` `ce6dfd4f...`, `head_branch` `main`, `event` `workflow_dispatch`, actor `askkim-merge-train[bot]`, conclusion `failure`; `49d19c81b` is the parent of `656fba085`. The landing status is stale: Break 4. |
| 15 | 78–81 | Not touched: `prompts/master_system_prompt.md`, the scorecard, deploy files and workflows, any budget file, the keep-off list, `AskKim/Pedigree` / `release`. | Match for the commit footprint: `656fba085` changes only `scripts/verify-rule-duplication.ts` and `src/domain/__tests__/sweepParity.test.ts`; `ca36d0ef7` only docs and wire/INDEX; `d52c8218a` only `docs/README.md`, `docs/agent/README.md`, the state page, `docs/agent/team/LANDED.md` and `wire/INDEX.md`; `0e65b621d` only `wire/INDEX.md` and `wire/bo.md`. No workflow, deploy, budget, prompt or release file is in the branch. The scorecard and keep-off list are policy marks, not checkable files here. |

### Notes (not counted as breaks)

- `docs/README.md:453` labels the state row `agent/red-main-rule-duplication-sweep-parity.md` while
  the link points to `./agent/state/red-main-rule-duplication-sweep-parity.md`;
  `docs/agent/README.md:276` labels its row correctly. This is in the README, not the target page;
  the README is not edited here except for the new findings row.
- GitHub job logs could not be downloaded (`403 Must have admin rights to Repository`); the failing
  test name and message come from the public check-run annotation for job `152085811258`.
- The old `npx tsc --noEmit`, `npm run verify:gates` and `npm run audit:docs -- --check` runs on
  branch `fix/red-tests` were not replayed. Only the cheap checks were replayed: both focused test
  files at `49d19c81b`, `ce6dfd4f` and the tip, and `verify:rule-duplication` and
  `verify:sweep-parity` at `656fba085` and the tip.
- The `AskKim/buffy` copy of `LANDED.md` still carries the original "two red test files that stopped
  the Pages deploy" wording (line 193); it is outside A3-5 and is not edited here.
- Local facts (a clean worktree, no scratch file, the scorecard or keep-off list) cannot be checked
  from git.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Fresh `origin/main` `cb8253e9b7ac0842b1e5852baf204c19c41503f3` (`cb8253e9b`), fetched
2026-12-19. Target page 81 lines (58 non-blank, 4,277 bytes), blob
`07ae2f5655e3cc8f4dceb5c1f1d19eb03078ecbe`; added `ca36d0ef7`, changed `d52c8218a`; unchanged since.
Read-only on the target page. Changed files for this job: this findings page, one row in each of
`docs/README.md` and `docs/agent/README.md`, and one `chats` wire entry in
`docs/agent/team/wire/chats.md` with the regenerated `docs/agent/team/wire/INDEX.md`. No code,
state page, plan, gate, script, test or workflow changed.

**Counts.** 7 breaks.

**Break 1 — the ce6dfd4f deploy failure is pinned on the wrong two files (page lines 10–12).**
GitHub API run `49410923902` is `Deploy to GitHub Pages` on `main` at `ce6dfd4f...`, created
2026-12-14T22:39:05Z, completed `failure` at 22:42:33Z, dispatched by `askkim-merge-train[bot]`.
Its `build` job `152085811258` failed at step 5 `Run domain unit tests`; the check-run annotation
names `src/domain/__tests__/agentWirePlainTextProof.test.ts:76` with received heading
`"2026-12-14 16:29 CST — chats (chat: freebuff-stock-sheet)"`. At `ce6dfd4f`, `ruleDuplication.test.ts`
passes 9/9 and `sweepParity.test.ts` passes 13/13 (replayed at a detached worktree: `Test Files 2
passed (2)`, `Tests 22 passed (22)`). `git merge-base --is-ancestor d9b3fd983 ce6dfd4f` exits 0:
`d9b3fd983` landed in `10ef1185f` (22:19:11 UTC) before `ce6dfd4f` (22:37:34 UTC). The wire-proof
failure was fixed by `682fc2292` (`fix(test): accept a chats heading in the wire plain-text proof`,
23:22:04 UTC), merged by `1762f1b55` (23:22:57 UTC); deploy run `49419035013` on `1762f1b55`
succeeded at 23:24:43 UTC. The deploy run on `49d19c81b` at 22:06:06 UTC (`49404652561`) failed in
the window when the two files were red; the page's cited run `49410923902` is at `ce6dfd4f`, after
the fix.

**Break 2 — `49d19c81b` is not a tip after `ce6dfd4f` (page lines 26–27).** `49d19c81b` is
2026-12-14 22:04:37 UTC, nine first-parent steps before `ce6dfd4f` (22:37:34 UTC) in the main line
(`a2ecd61a2`, `10ef1185f`, `076e52262`, `ae455c3b2`, `b797a17ca`, `3b32ff047`, `ce6dfd4f`), and the
parent of `656fba085`, so it is the `fix/red-tests` base. Replayed there: `ruleDuplication.test.ts`
1 failed / 8 passed with `AssertionError: expected [ 'AGENTS.md', …(20) ] to include
'docs/agent/rules/WORK_ORDER_PROTOCOL.md'`, and `sweepParity.test.ts` 13 failed / 0 passed with
ENOENT at `fixture` line 172:3 (`writeFileSync`, line 173 joins
`docs/agent/rules/FULL_SWEEP_RUNBOOK.md`). At `ce6dfd4f` both pass 22/22, so the failure is not
identical to the `ce6dfd4f` run.

**Break 3 — the duplicate-fix timeline is reversed (page line 20).** `d9b3fd983` author 22:11:46 UTC,
committer 22:13:46 UTC, landed on `main` in merge `10ef1185f` at 22:19:11 UTC. `656fba085` committer
23:07:32 UTC, parent `49d19c81b`; `ca36d0ef7` at 23:13:01 UTC; branch merges `d52c8218a` 23:17:49 UTC
(second parent `40eb62d3`) and `0e65b621d` 23:20:39 UTC (second parent `84e9bb3a6`); landing
`86c04cec3` 23:21:09 UTC. `d9b3fd983` and `656fba085` have identical files
(`git diff --stat d9b3fd983 656fba085 -- scripts/verify-rule-duplication.ts
src/domain/__tests__/sweepParity.test.ts` empty). `ca36d0ef7` changed `docs/README.md`,
`docs/agent/README.md`, `docs/agent/state/red-main-rule-duplication-sweep-parity.md`,
`docs/agent/team/LANDED.md`, `docs/agent/team/wire/INDEX.md`, `docs/agent/team/wire/bo.md`;
`0e65b621d` changed only `wire/INDEX.md` and `wire/bo.md`. The branch's wire entry was later
re-appended in merge `e2b0550d4` (23:27:49 UTC), landed in `4a9d52b06` (23:30:55 UTC).

**Break 4 — landing status is still queued (page lines 71–76).** The branch landed as `86c04cec3`
(2026-12-14 23:21:09 UTC, `Merge remote-tracking branch
'origin/queue-1797290445157-0e65b62'`, parents `84e9bb3a6` and `0e65b621d`); `ca36d0ef7` and
`d52c8218a` are ancestors of `origin/main`. Follow-up queue merges: `1762f1b55` (23:22:57 UTC,
`queue-1797290536353-682fc22`, bringing `682fc2292`) and `4a9d52b06` (23:30:55 UTC,
`queue-1797291028961-e2b0550`, bringing `e2b0550d4`). Deploy runs: `49417080011` on `84e9bb3a6`
succeeded 23:13:29 UTC; `49419035013` on `1762f1b55` succeeded 23:24:43 UTC. The **Landing** section
names no landing merge and keeps the next step.

**Break 5 — moved rule page count is 35, not 37 (page line 43).** `ad82a13d3` has 35 entries under
`docs/agent/rules/` (`git ls-tree --name-only ad82a13d3 docs/agent/rules/` -> 35; top-level
`docs/agent/*.md` 60 before, 1 after). At `49d19c81b` the folder has 37 files: `OFF_HOURS.md` was
added by `53e9b2193` (16:47:09 UTC) and `WHAT_AN_ASSISTANT_CAN_DO.md` by `9c19cb57f` (20:50:53 UTC).

**Break 6 — gate counts are the 656fba085 reading only (page lines 60–66).** At `656fba085` the
replayed outputs are `[verify:rule-duplication] PASS — 58 rule source(s), 1379 block(s) (76 in the
pinned carriers)` and `[verify:sweep-parity] PASS — 56 chain gate(s) ... 64 CI command(s) ... 20
named in the sweep, 8 build-only`, matching the table. At `cb8253e9b` the outputs are `54 rule
source(s), 1376 block(s) (78 in the pinned carriers)` and `60 chain gate(s) ... 68 CI command(s) ...
20 named in the sweep, 8 build-only`; both pass; both focused test files pass 22 (9 + 13).

**Break 7 — `LANDED.md` path is gone from A3-5 (page line 20).** `docs/agent/team/LANDED.md` was
deleted in `a1dc8c987` (Batch 4, 2026-12-19 02:03:04 UTC) and moved to `AskKim/buffy`
`agent/team/LANDED.md`, where the red-main bullet is line 193. The A3-5 path does not exist at the
tip.

**What matched.** `ad82a13d3` at 16:24:35 UTC moved 35 pages into `docs/agent/rules/`, rewired the
three test paths (`WORK_ORDER_PROTOCOL.md`, `ENGINE_DIGEST.md` pinned carrier,
`FULL_SWEEP_RUNBOOK.md`) and the scripts' `PINNED_CARRIERS`/runbook path, but not
`discoverSources` or the fixture `mkdir` (code at `49d19c81b` reads `DOCS_DIR` and `PLATFORM_DIR`
only; fixture line 163 creates `docs/agent`, line 173 writes `docs/agent/rules/...`). At `49d19c81b`
the replay matches the quoted failures and `collectBlocks` 21 sources; `verify:rule-duplication`
there prints `PASS — 21 rule source(s), 457 block(s)`. `656fba085` is the exact two-line fix plus
`mkdirSync(join(dir, 'docs/agent/rules'), { recursive: true })`; its diff with `d9b3fd983` on those
two files is empty. Run `49410923902` is on `main` at `ce6dfd4f`; `49d19c81b` is the parent of
`656fba085`. README state rows are at `docs/README.md:453` and `docs/agent/README.md:276` (the
`docs/README.md` label omits `state/`; noted above). Branch commits touch no workflow, deploy,
budget, prompt or release file. Not replayed: old `tsc`, `verify:gates`, `audit:docs` on the branch;
GitHub job logs (403); local housekeeping.
