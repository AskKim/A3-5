SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Merge train timing state page fresh-eyes read — 2026-12-18

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

This is a read-only check of
[`docs/agent/state/merge-train-timing-2026-12-18.md`](../state/merge-train-timing-2026-12-18.md)
on fresh `origin/main` `961d00f22` (`961d00f22d76d495c91a8a5aa4547afa1d685244`), fetched on
2026-12-18. All 96 lines (82 non-blank, 6,212 bytes) were read word for word; no part was skipped.
Every commit, parent, merge subject, raw timestamp, duration, arithmetic total, step number, path
and count was checked against the tree, git history and the repo's own scripts and tests. Every
run id, outcome, job, step timing and commit status is a GitHub Actions reading, not tree or git
data; each was checked against the public GitHub REST API on 2026-12-18. The source page was not
edited; docs only. No code, workflow or plan changed.

**Fresh re-check on `origin/main` `5c3731238` (2026-12-18).** The page was re-read on a later
fresh `origin/main` (`5c373123821f62861177d626fc9b16508a1fc355`). Its blob is still
`8d76fab59997c59f6c20a34f9ba5edea24825426`, the 96 lines are unchanged, and every claim was checked
again against the tree, git history and the public GitHub Actions API. The focused test was rerun:
1 file, 5 tests passed. Result stays **0 breaks**.

**Result: 0 breaks.** No claim in the page is contradicted by the tree, git history or the GitHub
Actions data.

| # | Line | What it says | What is true | Proof |
| --- | --- | --- | --- | --- |
| — | — | No break. | Every checkable claim matches. | See "What matched" and PART 2. |

**What matched:** all 96 lines; the test commit `a34155594` (one added assertion in
`src/utils/__tests__/perfTiming.test.ts` plus `KNOWLEDGE_BASE.md`, focused run 1 file / 5 tests);
the queue branch, enqueue epoch conversion and merge commit `42e1bde2c` (parents `1733de031` and
`a34155594`, subject and committer time 18:03:23Z); push tip `c2e6d2dc3` (auto-claim commit on
seven queue merges); next drain branch and tip `05f329df7`; every duration and total (8m18s / 498s,
4m46s, 8m27s, all table windows and job totals); every run id, outcome, job and step timing and
the `merge-train` status; the first-attempt quarantine branch and the 114-over-112 keeper chunk
budget; the workflow job names, step numbers and paths; and the docs landing commit and merge.

### Notes (not counted as breaks)

- **"fresh `origin/main`" base wording (lines 17, 62, 86).** Each named base is the commit's parent:
  `a34155594` has parent `0026f03c0`, and `04d778e6a` has parent `23006a8f5`. Main moved while the
  work was in progress (`e9802fd35` at 17:58:04Z, 18s before `a34155594`'s committer time 17:58:22Z;
  `36d610969` at 18:19:35Z, before `04d778e6a`'s committer time 18:22:03Z), so "fresh" is loose, but
  the named commit is the actual base. A wording note, not a contradiction.
- **Line 28-29 "the train spent the time before the push in its drain checks and build".** The
  page's own table (line 38) and the run jobs show 3m48s (17:58:50–18:02:38) was the queued job
  wait; the drain step ran 18:03:01–18:03:28 before the push tip `c2e6d2dc3`. The table already
  states the wait; the sentence is loose, not false.
- **Line 73 "schema-guard 18s".** The workflow job id is `schema-guard` (a reusable workflow); the
  displayed job name is `schema-guard / check-migration` and it ran 18s. Duration and job match.
- **Line 80 "JavaScript/TypeScript 7m09s".** The displayed CodeQL job name is
  `Analyze javascript-typescript`; it ran 7m09s. Name is descriptive, duration matches.
- **First attempt (lines 60-62).** The queue branch push produced Merge Train run `50344011279`,
  which is `cancelled` with no jobs listed (16:58:28–17:11:17Z). The remote branch
  `failed-1797613086919-1930d62` does exist at `1930d629b`, and the 114-over-112 keeper chunk
  budget failure is recorded in
  [`keeper-chunk-budget-reuse-2026-12-18.md`](../state/keeper-chunk-budget-reuse-2026-12-18.md)
  and `scripts/chunk-budget.json` (keeper `chunkCount` 112). The page's account is consistent with
  that state page; the exact run log line was not re-read.

### Not re-checked

- GitHub Actions step logs and annotations themselves (for example, the exact quarantine message
  printed for the first attempt); only the API run, job and step records were read.
- Commit-hook mechanics behind "the commit hook also staged the regenerated `KNOWLEDGE_BASE.md`".
- Local housekeeping (deleted local queue branches, removed `/tmp` timing logs).
- The page's gate line ("Checked on this docs commit") was not replayed at `04d778e6a`; the same
  four checks were run on this findings commit.

## PART 2 — FOR AI / DEVELOPERS

**Fresh re-check.** `origin/main` at re-check: `5c373123821f62861177d626fc9b16508a1fc355`
(2026-12-18T23:16:52Z). The target page blob is unchanged; the original read below stays valid.

**Basis.** `origin/main` at first read: `961d00f22d76d495c91a8a5aa4547afa1d685244`. Target page blob
`8d76fab59997c59f6c20a34f9ba5edea24825426`, unchanged since `04d778e6a`
(`docs(state): record merge train timing 2026-12-18`, committer 2026-12-18T18:22:03Z, parent
`23006a8f5`), which changed 5 files: the state page, both READMEs, and the wire entry
(`chats.md` + `INDEX.md`). Landed by merge `b1c17aa1c` (18:23:06Z) of
`queue-1797618133516-04d778e6`; no source, workflow, gate, budget or threshold changed.

**Test edit (lines 13-15, 17-18, 57-59).** `git show --stat a34155594`: only
`src/utils/__tests__/perfTiming.test.ts` (+1 line) and `KNOWLEDGE_BASE.md` (2 +-). Added line is
exactly `expect(recorder.samples()[0].atIso).toMatch(/^\d{4}-\d{2}-\d{2}T/);`; parent
`0026f03c0`; author and committer time 17:58:22Z. Focused run on this read:
`npx vitest run src/utils/__tests__/perfTiming.test.ts` — 1 file passed, 5 tests passed.

**First attempt (lines 60-62).** Epoch `1797613086919` = 2026-12-18T16:58:06.919Z;
`1930d629b` committer 16:58:02Z, parent `f250d58f8`, same test + `KNOWLEDGE_BASE.md` diff;
`origin/failed-1797613086919-1930d62` points at `1930d629b`. Keeper budget in
`scripts/chunk-budget.json` is `chunkCount: 112`; the preview build that polluted the keeper dist
was 114 chunks (see the keeper state page). The push run for `1930d629b`, `50344011279`, is
`cancelled` (16:58:28–17:11:17Z, `total_count: 0` jobs) — noted above, not a contradiction.

**Queue branch, merge and push (lines 19-25, 64-71).** Epoch `1797616716853` =
2026-12-18T17:58:36.853Z. `42e1bde2c` parents `1733de031` + `a34155594`, committer 18:03:23Z,
subject `Merge remote-tracking branch 'origin/queue-1797616716853-a3415559'`. First-parent chain
above prior main tip `e9802fd35` (17:58:04Z): seven queue merges (`5e3ff6424`, `5ae69fd5d`,
`8831a8844`, `fd7d87855`, `5d5dee0f2`, `1733de031`, `42e1bde2c`) and auto-claim `c2e6d2dc3`
(18:03:28Z). Next drain merge `ddb269c7e` (queue-1797616980821-185f7091a) + auto-claim `05f329df7`
(18:07:13Z); `42e1bde2c` is an ancestor of `05f329df7`. At `c2e6d2dc3`,
`.github/workflows/land-queue.yml` job `drain-queue` has step 7 `Install dependencies` and step 9
`Drain queue-* branches onto main`.

**Timing arithmetic (lines 27-34, 36-53).** From 17:58:36.853Z: 18:03:23Z = 4m46.147s; CI run
creation 18:06:55Z = 8m18.147s (498s); `merge-train` status 18:07:04Z = 8m27.147s. Every window in
the table subtracts exactly to the stated seconds (3m48s, 5s, 7m32s, 7s, 5m36s, 44s, 7s, 2s, 29s,
14s, 3m50s, 11s), and run/job totals check: Merge Train job 18:02:38–18:10:36Z = 7m58s; CI
18:06:55–18:15:59Z = 9m04s, Test job 18:07:31–18:15:59Z = 8m28s; Deploy
18:10:32–18:15:15Z = 4m43s, build 18:11:03–18:14:53Z = 3m50s.

**GitHub Actions readings (public REST API, read 2026-12-18).** All matched:

- `50355305404` Merge Train (queue-* -> main), push, head branch
  `queue-1797616716853-a3415559`, head sha `a34155594`, created 17:58:50Z, completed 18:10:36Z,
  conclusion `failure`; job `drain-queue` started 18:02:38Z, completed 18:10:36Z. Steps:
  checkout 12s (step 4), install 5s (step 7, 18:02:56–18:03:01Z), drain 7m32s (step 9,
  18:03:01–18:10:33Z, `failure`).
- `merge-train` commit status on `a34155594`: `success`, `Landed on main as c2e6d2d`,
  18:07:04Z. No workflow run has head sha `42e1bde2c` (API `total_count: 0`); `c2e6d2dc3` has 4
  runs (Preflight, Guardrails, CI, CodeQL).
- `50356807353` CI, push, head sha `c2e6d2dc3`, created 18:06:55Z, completed 18:15:59Z, `success`.
  Jobs: `Test, Typecheck & Build` (18:07:31–18:15:59Z, 8m28s), `Build & Size Checks`
  (18:07:29–18:07:58Z, 29s), `schema-guard / check-migration` (18:07:31–18:07:49Z, 18s). Test job
  steps: checkout 12s, install 7s (step 5), unit suite 5m36s (step 6, 18:07:58–18:13:34Z), gates
  44s (steps 7–49, 18:13:34–18:14:18Z; step 49 layer boundaries/engine typecheck 16s), typecheck
  7s (step 50), oxlint 2s (step 51), build 2s (step 52), crawl 1s (step 53), browser install 24s
  (step 54), reflow 59s (step 55), Pages subpath build 2s (step 56). Build & Size Checks: install
  4s, keeper bundle 3s, circular-chunk 1s, two hidden-module checks 0s, all-modules build 4s, both
  bundle ceilings 4s. At `c2e6d2dc3`, `ci.yml` jobs are `verify` (name `Test, Typecheck & Build`),
  `build-size` (name `Build & Size Checks`) and `schema-guard`; the step numbers match the API.
- `50356806961` Preflight CI, `success`, job `preflight` 18:07:01–18:07:14Z (13s).
  `50356806780` Repo Guardrails & Workflow Validation, `success`, jobs `lint-workflows` 21s and
  `Validate Workflows, Protected Folders & Architecture` 30s. `50356806832` CodeQL, `success`,
  18:06:55–18:15:06Z (8m11s), job `Analyze javascript-typescript` 18:07:56–18:15:05Z (7m09s).
  `50357476300` CI on `05f329df7`, `cancelled` (18:10:32–18:15:04Z).
- `50357477144` Deploy to GitHub Pages, `workflow_dispatch`, head sha `05f329df7`, created
  18:10:32Z, completed 18:15:15Z, `success`. Jobs: `guard` 18:10:41–18:10:55Z (14s), `build`
  18:11:03–18:14:53Z (3m50s), `deploy` 18:15:03–18:15:14Z (11s). Build steps: install 1s, domain
  unit tests 3m13s, version alignment 0s, Decision Ledger 0s, layer boundaries/engine typecheck
  11s, TypeScript typecheck 5s, Bun subpath production build 4s, Pages artifact upload 1s; deploy
  step 18:15:05–18:15:12Z (7s). At `05f329df7`, `deploy-pages.yml` has jobs `guard`, `build`,
  `deploy` and those steps, with no "Require CI to pass" step.
- Docs landing: `04d778e6a` parent `23006a8f5`, committer 18:22:03Z, 5 docs files; merge
  `b1c17aa1c` (18:23:06Z) from `queue-1797618133516-04d778e6`.
