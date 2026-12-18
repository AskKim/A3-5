SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# CI and Deploy dedup state page fresh-eyes read — 2026-12-18

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

This is a read-only check of
[`docs/agent/state/ci-deploy-dedup-2026-12-18.md`](../state/ci-deploy-dedup-2026-12-18.md)
on fresh `origin/main` `ec14bb317` (`ec14bb31723a56a717f171f70fad67892da9feee`), fetched on
2026-12-18. All 114 lines (96 non-blank, 7,996 bytes) were read word for word; no part was skipped.
The page blob is `1fffb5c99032ec34452a657b2729d5585bb33163`, last changed in `62ee5dda1`
(2026-12-18T19:44:27Z) and unchanged since. Every workflow job, step name and command, the kept
and removed checks, the gate logic, the counts, paths and commits were checked against the tree and
git history. GitHub Actions readings are not repo facts; each was cross-checked against the public
GitHub REST API on 2026-12-18 and the results are listed below. The source page, the rule page,
code, workflows and plans were not edited; docs only.

**Result: 2 breaks.**

**Fix status (2026-12-18, fix round on fresh `origin/main` `e70b70263`).** Both breaks are fixed in the source-page edit of this round. Lines 21-22 and 80-81 now say Deploy removed 5 steps running 7 commands, with no `tsc` step and `bun run lint` is `tsc --noEmit`. Lines 68-70 now say Deploy still runs `bun run build --base=...` and `bun run verify:chunks`. No other claim, verdict or count changed; break count stays 2 and no break is open.

| # | Lines | What it says | What is true | Proof |
| --- | --- | --- | --- | --- |
| 1 | 21-22, 80-81 | The Deploy build removed `bun run test`, `verify:versions`, `verify:decisions`, `verify:layers`, `verify:engine`, `verify:extraction`, `lint` and `tsc` steps; PART 2 says it "removed the seven duplicate checks and `tsc`". | The old Deploy build had 5 removed steps running 7 commands: `bun run test`, `bun run verify:versions`, `bun run verify:decisions`, `bun run verify:layers`, `bun run verify:engine`, `bun run verify:extraction`, and `bun run lint`. There was no `tsc` step and no `tsc` script; `lint` is `tsc --noEmit`, so `lint` and `tsc` are the same check. Seven commands, not eight. | `git show e25bb38e7^:.github/workflows/deploy-pages.yml` lines 154-170; `git show e25bb38e7 -- .github/workflows/deploy-pages.yml` (5 steps removed); `package.json:19` (`"lint": "tsc --noEmit"`; no `tsc` script). |
| 2 | 68-69 | "After, CI is the only place the unit suite, versions, decisions, layers/engine/extraction, lint, typecheck and builds run". | CI is the only place those checks run, but Deploy still runs its own Bun subpath production build and chunk check: `bun run build --base="$BASE_PATH"` and `bun run verify:chunks`. The page's own lines 24-26, 81 and 84-85 say Deploy keeps the Bun subpath production build. | `.github/workflows/deploy-pages.yml:240-241` (same at `3e094d451` and current main); `git show 3e094d451:.github/workflows/deploy-pages.yml` lines 214-252; `git diff 93a687a73 3e094d451 -- .github/workflows/deploy-pages.yml` keeps the build step. |

**What matched:** the two workflow commits `e25bb38e7` (subject, only `deploy-pages.yml`, merge
`d2c05e4fd`) and `fcf3e2c4f` (subject, only `deploy-pages.yml`, merge `3e094d451`); the kept steps
and commands (Bun setup, conditional `bun install --frozen-lockfile`, `bun run build --base=...`,
`bun run verify:chunks`, artifact checks, `bun scripts/verify-site-identity.ts`, Pages artifact
upload, `actions/deploy-pages@v4`); the new `Require CI to pass for this commit before deploying`
step name, order (before Bun setup/install) and polling logic (`head_sha` + `event=push`, newest by
`created_at`, `completed` + `success` within 1680 s); `actions: read`; `concurrency: pages`
`cancel-in-progress: false`; the `10aac766c` (`0cbbf3d40`) docs-only skip in `ci.yml` and
`scripts/merge-train.ts`; the 62ee5dda1 change to `LIVE_HOSTING_AND_TOPOLOGY.md` (new lines 76-80);
and the Actions readings (run ids, outcomes, step names and windows, tip at 19:41 UTC, no Deploy
run on `3e094d451`).

### Notes (not counted as breaks)

- **Line 19 landing time.** `3e094d451`'s author and committer time is 19:26:42Z; 19:29:57Z is the
  push/landing time (CI `50371929555`, Preflight, Guardrails and CodeQL runs on `3e094d451` were
  created 19:29:57Z; the `merge-train` status on `fcf3e2c4f` says `Landed on main as 3e094d4` at
  19:29:56Z). Read as landing time, the line is true; it is not the merge commit's timestamp.
- **Line 37 "guard succeeded, build/deploy skipped".** The `deploy` job and the build job's later
  steps were skipped, but the `build` job itself is `failure` because the gate step failed. PART 2
  lines 91-92 and the table state this correctly.
- **Line 42 "(19:41 UTC)".** At 19:41Z `3e094d451` was still the `origin/main` tip: it was pushed
  at 19:29:57Z and the next push (`9db0138a1`) started CI at 19:42:00Z. The page commit `62ee5dda1`
  was made at 19:44:27Z, after main had moved; the snapshot taken at 19:41 UTC is correct.
- **Actions-only job windows.** Some table and detail guard windows differ from the API job's
  `started_at`/`completed_at`: `50360387350` guard job was created 18:26:16Z, started 18:26:23Z and
  completed 18:26:37Z (the page's 18:26:16-18:26:37 is created-to-completed, 21 s; the job ran 14 s);
  `50368691690` guard job ran 19:12:09-19:12:23Z (page says 19:12:09-19:12:20, the last step's end);
  `50366936461` guard job completed 19:03:12Z (page ends at 19:03:09, the last step's end). These
  are GitHub Actions readings, not tree or git facts, so they are not counted as breaks.
- **Line 30 cancellation time.** Run `50366156683` has `updated_at` 19:02:35Z; the build job was
  cancelled at 19:02:34Z, which PART 2 line 92-93 states.

### Not re-checked

- GitHub Actions run records, statuses and timings are not stored in the repo; the cross-check
  above used the public GitHub REST API on 2026-12-18, not git or the tree.
- The local gate checks listed at lines 101-104 were not replayed on a `3e094d451` worktree; the
  named scripts exist in `package.json`.
- Local housekeeping (branch deletion, no worktrees or scratch files) and "Kim's structural job"
  ownership cannot be checked from the repo.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** `origin/main` at read: `ec14bb31723a56a717f171f70f67892da9feee` (`ec14bb317`). Target
page blob `1fffb5c99032ec34452a657b2729d5585bb33163`, 114 lines, unchanged since `62ee5dda1`
(`docs(agent): record CI and Deploy dedup before and after`, committer 2026-12-18T19:44:27Z, parent
`fcf3e2c4f`), which changed 6 files: the state page, both READMEs, the rule page, and the wire entry
(`chats.md` + `INDEX.md`). `62ee5dda1` is an ancestor of `origin/main` (merged by `9987f3a43`).
No source, workflow, gate, budget or threshold was changed by the docs commit.

**Workflow commits (lines 15-19).**

- `e25bb38e7` (`ci(pages): reuse CI result and drop duplicate deploy checks`, 18:42:37Z, parent
  `19f35511c`): only `.github/workflows/deploy-pages.yml` (58 insertions, 21 deletions); merged as
  `d2c05e4fd` (parents `19f35511c`, `e25bb38e7`, 18:43:23Z).
- `fcf3e2c4f` (`ci(pages): queue deploys so a CI-backed deploy is not cancelled`, 19:13:27Z, parent
  `a65e86f77`): only `.github/workflows/deploy-pages.yml` (3 insertions, 1 deletion); merged as
  `3e094d451` (parents `93a687a73`, `fcf3e2c4f`, 19:26:42Z; `merge-train` status `Landed on main as
  3e094d4` at 19:29:56Z; CI runs created 19:29:57Z).
- Diff `b1c17aa1c..3e094d451` for `deploy-pages.yml` is 61 insertions / 22 deletions, exactly the
  two commits' sum; `b1c17aa1c` and `e25bb38e7^` have the same Deploy file.

**Removed steps (break 1, lines 21-22, 80-81).** At `e25bb38e7^`, `deploy-pages.yml` build job
lines 154-170 had five steps, removed in one hunk:
`Run domain unit tests` (`bun run test`), `Verify version alignment` (`bun run verify:versions`),
`Verify Decision Ledger` (`bun run verify:decisions`),
`Verify layer boundaries and engine typecheck` (`bun run verify:layers`, `bun run verify:engine`,
`bun run verify:extraction`), and `Run TypeScript typecheck (lint)` (`bun run lint`).
`package.json:19` maps `lint` to `tsc --noEmit`; there is no `tsc` script or `tsc` step in the old
file. That is 5 steps / 7 commands, and `lint` is the tsc check, so the page's extra "`tsc`" and
"seven duplicate checks and `tsc`" overcount by one.

**Kept and added workflow pieces (lines 22-27, 77-86).** At `3e094d451` (unchanged on current
main): `permissions` adds `actions: read` (line 54); `concurrency: pages` has
`cancel-in-progress: false` (lines 61-62); build job has the gate step
`Require CI to pass for this commit before deploying` at lines 151-193 before `Set up Bun`
(198-199) and `Install dependencies` (201-208, conditional `bun install --frozen-lockfile`);
build step lines 214-252 keeps `bun run build --base="$BASE_PATH"`, `bun run verify:chunks`, the
`robots.txt` / `sitemap.xml` / `404.html` / manifest `./` / base-path checks, and
`bun scripts/verify-site-identity.ts --base="$BASE_PATH"`; `Upload Pages artifact` uses
`actions/upload-pages-artifact@v3`; deploy job uses `actions/deploy-pages@v4`. The gate polls
`/repos/${REPO}/actions/workflows/ci.yml/runs?head_sha=${SHA}&event=push&per_page=20`, sorts by
`created_at` descending, passes on `status=completed` + `conclusion=success`, fails immediately on
a completed non-success run, and fails at `deadline = now + 1680` when no run appears or the newest
run is not completed. The header comments (lines 33-39) now name the CI-covered checks and the
Deploy-only Bun build, `verify:chunks`, artifact checks and site-identity check.

**After-builds claim (break 2, lines 68-69).** `deploy-pages.yml:240-241` (current main and
`3e094d451`) still runs `bun run build --base="$BASE_PATH"` and `bun run verify:chunks`; the step
is named `Build subpath-safe production bundle (Bun CLI --base)` and the page itself lists it as
kept (lines 24-26, 81, 84-85). So `CI` is not the only place a build runs; only the unit suite,
versions, decisions, layers/engine/extraction, lint and typecheck are CI-only.

**Other agent's overlap (lines 48-50, 87-88).** `10aac766c` (`ci: skip heavy CI jobs and deploy on
docs-only pushes`, 18:57:30Z, parent `594dd2114`, merged `0cbbf3d40` at 18:58:34Z)
changed only `.github/workflows/ci.yml` and `scripts/merge-train.ts`. In `ci.yml`, the `changes`
job outputs `docs_only` and `verify`/`build-size` get `needs: changes` and
`if: needs.changes.outputs.docs_only != 'true'`; `schema-guard` stays. In `merge-train.ts`,
`drainNeedsPublish` keeps the per-drain Pages dispatch only when a landed branch is not docs-only.
`e25bb38e7` and `fcf3e2c4f` are the only workflow commits from this job; `ci.yml` is not touched by
either, and `verify:coverage`, gates 7-49, `npm run lint`, `npm run lint:code`, the root build,
reflow and Pages subpath build are present in `ci.yml` at `3e094d451`.

**Rule page (lines 89-90).** In `62ee5dda1`, `docs/agent/rules/LIVE_HOSTING_AND_TOPOLOGY.md` lines
76-80 now read: "deliberately **Bun-only** — `oven-sh/setup-bun@v2`, `bun install`, `bun run build`,
`bun run verify:chunks`, `bun scripts/verify-site-identity.ts` — ... The dev copy reuses CI's
exact-commit result for the tests, gate scripts, lint and typecheck, and fails closed when that CI
run is not green; the live copy keeps its own older Bun checks." Old lines 76-78 had listed
`bun run test` / `verify:*` / `lint` / `build` and no reuse sentence. This matches the workflow.

**GitHub Actions readings (public REST API, read 2026-12-18).**

- `50360387350` Deploy, workflow_dispatch, head `b1c17aa1c`, created 18:26:14Z, success, updated
  18:30:33Z. Jobs: `guard` (created 18:26:16Z, started 18:26:23Z, completed 18:26:37Z); `build`
  (started 18:26:44Z, completed 18:30:14Z) steps: unit tests 18:26:56-18:29:53Z (177 s), version
  alignment 0 s, Decision Ledger 0 s, layer/engine 18:29:53-18:30:03Z (10 s), typecheck
  18:30:03-18:30:08Z (5 s), build 18:30:08-18:30:11Z (3 s), upload 18:30:11-18:30:12Z (1 s);
  `deploy` (created 18:30:14Z, started 18:30:23Z, completed 18:30:32Z).
- `50360385733` CI, push, head `b1c17aa1c`, created 18:26:13Z, success, completed 18:34:45Z. Test
  job: unit suite 18:28:53-18:32:45Z (232 s), gates to 18:33:04Z, step 49 layer/engine
  18:33:04-18:33:15Z, typecheck 18:33:15-18:33:19Z, build 18:33:21-18:33:22Z, reflow
  18:33:48-18:34:38Z (50 s), subpath 18:34:38-18:34:40Z.
- `50364909754` Deploy, head `594dd2114`, failure, updated 18:55:04Z: guard success; build failure
  at gate step 18:51:38-18:55:00Z; later build steps and deploy skipped. CI `50364906506` on the
  same SHA: cancelled, updated 18:54:46Z.
- `50366156683` Deploy, head `5fac10d06`, cancelled: run updated 19:02:35Z, build job cancelled
  19:02:34Z with gate step cancelled 18:58:41-19:02:32Z; deploy job cancelled 19:02:35Z. CI
  `50366146004` on that SHA: created 18:57:59Z, success, updated 19:09:31Z (in progress at
  19:02:34Z).
- `50366936461` Deploy, head `0cbbf3d40`, failure, updated 19:07:44Z: guard job 19:02:54-19:03:12Z
  (page ends 19:03:09), build job 19:03:20-19:07:44Z, gate failed 19:03:29-19:07:41Z, deploy
  skipped. CI `50366931247` attempt 2: `run_started_at` 19:11:10Z, success, updated 19:18:56Z
  (attempt object updated 19:18:57Z).
- `50368691690` Deploy, head `a65e86f77`, failure, updated 19:16:05Z: guard job 19:12:09-19:12:23Z
  (page ends 19:12:20), build job 19:12:31-19:16:04Z, gate failed 19:12:41-19:16:02Z, deploy
  skipped. CI `50368689769`: cancelled, updated 19:15:53Z.
- `50371929555` CI, push, head `3e094d451`, created 19:29:57Z, failure, updated 19:36:47Z; Test
  job 19:30:40-19:36:46Z, unit suite step passed 19:30:55-19:36:44Z, step 7
  `Verify no unit test fails that is not on the known-red list` failed 19:36:44-19:36:45Z, later
  steps skipped; Build & Size Checks success 19:30:40-19:31:15Z.
- Tip check: `3e094d451` is the tip pushed at 19:29:57Z; `9db0138a1`'s push runs start 19:42:00Z,
  so at 19:41 UTC `3e094d451` was still the main tip. Deploy workflow runs from 19:20 to 20:20 UTC:
  only `50377652942` on `797696415` (20:02:43Z); no Deploy run on `3e094d451`.
