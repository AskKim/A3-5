SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# CI and Deploy dedup state page fresh-eyes read — 2026-12-18

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

This is a read-only fresh-eyes check of
[`docs/agent/state/ci-deploy-dedup-2026-12-18.md`](../state/ci-deploy-dedup-2026-12-18.md)
on fresh `origin/main` `ac322c547` (`ac322c5478619b933e5dfefe148c54f7e7551b33`), fetched on
2026-12-18. All 114 lines (96 non-blank, 8,162 bytes) were read. The page blob is
`40711d6dfad77c74d1cc0ab3b612964a6714db04`, last changed in `134c709a5`
(2026-12-18T20:38:04Z) and unchanged since.

An earlier fresh-eyes read on `ec14bb317` found 2 breaks. Commit `134c709a5` fixed both: lines
21-22 and 80-81 now say Deploy removed 5 steps running 7 commands, with no `tsc` step and
`bun run lint` is `tsc --noEmit`; lines 68-70 now say Deploy still runs
`bun run build --base=...` and `bun run verify:chunks`. This read rechecked both fixes and every
other claim against the tree, git history and the public GitHub REST API.

**Result: 0 breaks.**

Numbered breaks: none. Every claim on the current page matches the tree and the Actions records at
`ac322c547`.

### What matched

- **The two commits and merges.** `e25bb38e7` (`ci(pages): reuse CI result and drop duplicate
  deploy checks`, only `.github/workflows/deploy-pages.yml`, 58 insertions / 21 deletions) merged
  as `d2c05e4fd`; `fcf3e2c4f` (`ci(pages): queue deploys so a CI-backed deploy is not cancelled`,
  only `deploy-pages.yml`, 3 insertions / 1 deletion) merged as `3e094d451`. The landing push and
  CI run `50371929555` on `3e094d451` were created 19:29:57Z.
- **Removed and kept Deploy steps.** At `e25bb38e7^`, `deploy-pages.yml` lines 154-170 had five
  removed steps running seven commands: `Run domain unit tests` (`bun run test`),
  `Verify version alignment` (`bun run verify:versions`), `Verify Decision Ledger`
  (`bun run verify:decisions`), `Verify layer boundaries and engine typecheck` (`bun run
  verify:layers`, `bun run verify:engine`, `bun run verify:extraction`) and
  `Run TypeScript typecheck (lint)` (`bun run lint`). `package.json:19` maps `lint` to
  `tsc --noEmit`; there is no `tsc` script. Deploy keeps Bun install, the Bun subpath build
  (`--base`), `verify:chunks`, artifact file checks, `scripts/verify-site-identity.ts`, artifact
  upload and Pages deploy.
- **The CI gate.** Current `deploy-pages.yml` adds `actions: read` (line 54), a gate step
  `Require CI to pass for this commit before deploying` (lines 151-193) before Bun setup/install,
  and `concurrency: pages` `cancel-in-progress: false` (lines 58-62). The gate polls
  `actions/workflows/ci.yml/runs?head_sha=<SHA>&event=push`, sorts newest first, requires
  `status=completed` and `conclusion=success`, fails on a completed non-success run, and fails
  after 1680 s (28 min) if no run appears or the run is still unfinished.
- **The queue change.** `fcf3e2c4f` changed only `cancel-in-progress: true` to `false` with a
  comment, matching lines 29-31 and 83.
- **Docs-only overlap.** `10aac766c` (merged `0cbbf3d40`) changed only `.github/workflows/ci.yml`
  and `scripts/merge-train.ts`; `ci.yml` still runs the full unit suite, gates, lint/oxlint, root
  build, reflow and Pages subpath build except on docs-only diffs, and `merge-train.ts` skips the
  dev Pages publish on docs-only drains. The rule page
  `docs/agent/rules/LIVE_HOSTING_AND_TOPOLOGY.md` lines 76-80 names the dev copy's CI reuse and
  kept Bun steps.
- **Actions runs.** The public API records match every run id, outcome, duration and window on the
  page, including Deploy `50360387350` (unit tests 18:26:56-18:29:53Z = 177 s; publish completed
  18:30:32Z), CI `50360385733` (unit suite 18:28:53-18:32:45Z = 232 s; run completed 18:34:45Z),
  fail-closed Deploy runs `50364909754`, `50366936461` and `50368691690`, cancelled Deploy
  `50366156683` with CI `50366146004` then still running, CI `50366931247` attempt 2 succeeding
  at 19:18:56Z, and red CI `50371929555` (unit suite 19:30:55-19:36:44Z; baseline gate
  19:36:44-19:36:45Z). No Deploy run exists with `head_sha=3e094d451`.
- **Paths, commands and README rows.** Every cited path and script exists; the named local
  commands exist in `package.json`; the state README rows in `docs/agent/README.md:51` and
  `docs/README.md:42` match the page and their links resolve. The `lint and typecheck` wording in
  those rows names the single removed step `Run TypeScript typecheck (lint)`, not a second step.

### Notes (not counted as breaks)

- **Line 19 landing time.** `3e094d451`'s merge commit timestamp is 19:26:42Z; 19:29:57Z is the
  push/landing time when its CI, Preflight, Guardrails and CodeQL runs were created. Read as the
  landing time, the line is true.
- **Line 37 "guard succeeded, build/deploy skipped".** The deploy job and the build job's later
  steps were skipped, while the build job itself is `failure` because the gate step failed. Lines
  91-92 and the table state this correctly.
- **Line 42 "(19:41 UTC)".** At 19:41Z `3e094d451` was still the `origin/main` tip: its landing
  push runs started 19:29:57Z, and the next push (`9db0138a1`) started CI run `50374097664` at
  19:42:00Z.
- **Guard job windows.** `50360387350` guard job was created 18:26:16Z, started 18:26:23Z and
  completed 18:26:37Z (the page's 18:26:16-18:26:37 is created-to-completed, 21 s; the job ran
  14 s). `50368691690` guard job ran 19:12:09-19:12:23Z (page ends 19:12:20, the last step's end).
  `50366936461` guard job completed 19:03:12Z (page ends 19:03:09, the last step's end).
- **Line 30 cancellation time.** Run `50366156683` has `updated_at` 19:02:35Z; the build job was
  cancelled at 19:02:34Z, which PART 2 lines 92-93 state.

### Not re-checked

- The local mock bash runs at lines 103-104 and local housekeeping at lines 107-114 were not
  replayed; the named scripts and paths exist in the tree.
- "Kim's structural job" ownership cannot be checked from the repo.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** `origin/main` at read: `ac322c5478619b933e5dfefe148c54f7e7551b33` (`ac322c547`). Target
page blob `40711d6dfad77c74d1cc0ab3b612964a6714db04`, 114 lines, last changed in `134c709a5`
(`docs(state): fix 2 CI/Deploy dedup fresh-eyes breaks`, committer 2026-12-18T20:38:04Z), which
changed only the state page and this findings page. No source, workflow, gate, budget or threshold
was changed by this read. The earlier read at `ec14bb317` found 2 breaks; both fixes are verified
at lines 21-22, 68-70 and 80-81, and no break is open.

**Workflow commits (lines 15-19).**

- `e25bb38e7` (`ci(pages): reuse CI result and drop duplicate deploy checks`, 18:42:37Z, parent
  `19f35511c`): only `.github/workflows/deploy-pages.yml` (58 insertions, 21 deletions); merge
  `d2c05e4fd` (parents `19f35511c`, `e25bb38e7`, 18:43:23Z).
- `fcf3e2c4f` (`ci(pages): queue deploys so a CI-backed deploy is not cancelled`, 19:13:27Z,
  parent `a65e86f77`): only `.github/workflows/deploy-pages.yml` (3 insertions, 1 deletion); merge
  `3e094d451` (parents `93a687a73`, `fcf3e2c4f`, 19:26:42Z). Push and CI run `50371929555`
  created 19:29:57Z; `main` was still at `3e094d451` at 19:41Z before `9db0138a1`'s CI run
  `50374097664` started at 19:42:00Z.

**Deploy workflow at `ac322c547` (lines 15-31, 77-90).**

- `deploy-pages.yml:54` adds `actions: read`; lines 58-62 set `concurrency: pages` with
  `cancel-in-progress: false`.
- Removed steps were `e25bb38e7^:.github/workflows/deploy-pages.yml:154-170` (5 steps, 7
  commands: `bun run test`, `verify:versions`, `verify:decisions`, `verify:layers`,
  `verify:engine`, `verify:extraction`, `bun run lint`). `package.json:19` has
  `"lint": "tsc --noEmit"`; no `tsc` script or step exists.
- Gate step lines 151-193: `GH_TOKEN`, `REPO`, `SHA: ${{ github.sha }}`; endpoint
  `/repos/${REPO}/actions/workflows/ci.yml/runs?head_sha=${SHA}&event=push&per_page=20`; sort by
  `created_at` descending; pass on `status=completed` and `conclusion=success`; fail immediately
  on a completed non-success run; fail at `deadline = now + 1680` when no run appears or the
  newest run is not completed.
- Kept/added lines 198-270: Bun setup, conditional `bun install --frozen-lockfile`, configure
  Pages, `bun run build --base="$BASE_PATH"`, `bun run verify:chunks`, `robots.txt` /
  `sitemap.xml` / `404.html` / manifest / base-path checks, `bun scripts/verify-site-identity.ts
  --base="$BASE_PATH"`, `actions/upload-pages-artifact@v3`, `actions/deploy-pages@v4`.
- Header comments lines 33-39 say CI covers the unit suite with coverage, versions, decisions,
  layers/engine/extraction and lint, and Deploy keeps Bun install, subpath build, `verify:chunks`,
  artifact checks and site-identity check.

**Rule page and overlap (lines 48-50, 87-90).** `10aac766c` (parent `594dd2114`, 18:57:30Z)
changed only `.github/workflows/ci.yml` and `scripts/merge-train.ts`, merged as `0cbbf3d40`
(parents `5fac10d06`, `10aac766c`, 18:58:34Z). Current `ci.yml` has a `changes` job outputting
`docs_only` and skips `verify` and `build-size` on docs-only diffs; `scripts/merge-train.ts` sets
`drainNeedsPublish` false on docs-only drains and skips the dev Pages publish. Current
`docs/agent/rules/LIVE_HOSTING_AND_TOPOLOGY.md:76-80` names the Bun-only kept steps, CI reuse and
fail-closed behaviour.

**GitHub Actions readings (public REST API, 2026-12-18).**

- `50360387350` Deploy, `workflow_dispatch`, head `b1c17aa1c`, created 18:26:14Z, success,
  updated 18:30:33Z. Jobs: `guard` created 18:26:16Z, started 18:26:23Z, completed 18:26:37Z;
  `build` started 18:26:44Z, completed 18:30:14Z (unit tests 18:26:56-18:29:53Z = 177 s; version
  and decisions 0 s each; layers/engine 18:29:53-18:30:03Z; typecheck 18:30:03-18:30:08Z; build
  18:30:08-18:30:11Z; upload 18:30:11-18:30:12Z); `deploy` created 18:30:14Z, started 18:30:23Z,
  completed 18:30:32Z.
- `50360385733` CI, push, head `b1c17aa1c`, created 18:26:13Z, success, updated 18:34:45Z. Test
  job: unit suite 18:28:53-18:32:45Z (232 s), gates to 18:33:04Z, layer/engine
  18:33:04-18:33:15Z, typecheck 18:33:15-18:33:19Z, build 18:33:21-18:33:22Z, reflow
  18:33:48-18:34:38Z (50 s), subpath build 18:34:38-18:34:40Z.
- `50364909754` Deploy, head `594dd2114`, created 18:51:00Z, failure, updated 18:55:04Z: guard
  success (18:51:02-18:51:22Z); build failure at gate step 18:51:38-18:55:00Z; deploy skipped.
  CI `50364906506` on the same SHA: created 18:50:59Z, cancelled, updated 18:54:46Z.
- `50366156683` Deploy, head `5fac10d06`, created 18:58:03Z, cancelled, updated 19:02:35Z:
  guard success; build job cancelled 19:02:34Z with gate step 18:58:41-19:02:32Z; deploy job
  cancelled 19:02:35Z. CI `50366146004` on that SHA: created 18:57:59Z, success, updated
  19:09:31Z (still running at 19:02:34Z).
- `50366936461` Deploy, head `0cbbf3d40`, created 19:02:19Z, failure, updated 19:07:44Z: guard
  job 19:02:54-19:03:12Z (last step ends 19:03:09Z), build job 19:03:20-19:07:44Z, gate failed
  19:03:29-19:07:41Z, deploy skipped. CI `50366931247` attempt 2: `run_started_at` 19:11:10Z,
  success, updated 19:18:56Z.
- `50368691690` Deploy, head `a65e86f77`, created 19:12:01Z, failure, updated 19:16:05Z: guard
  job 19:12:09-19:12:23Z (last step ends 19:12:20Z), build job 19:12:31-19:16:04Z, gate failed
  19:12:41-19:16:02Z, deploy skipped. CI `50368689769`: cancelled, updated 19:15:53Z.
- `50371929555` CI, push, head `3e094d451`, created 19:29:57Z, failure, updated 19:36:47Z: Test
  job 19:30:40-19:36:46Z; unit suite step passed 19:30:55-19:36:44Z; step 7
  `Verify no unit test fails that is not on the known-red list` failed 19:36:44-19:36:45Z; later
  steps skipped; Build & Size Checks success 19:30:40-19:31:15Z.
- Deploy workflow runs for head `3e094d451`: `total_count=0`. CI run for next main push
  `9db0138a1`: `50374097664`, created 19:42:00Z.

**README rows checked.** `docs/agent/README.md:51` and `docs/README.md:42` state the same commits,
gate, removed/kept checks, concurrency change, before/after runs and post-fix CI result; links
resolve.

**Checks on this docs commit:** `npm run audit:docs -- --check`, `npm run verify:agent-doc-links`,
`npm run verify:gates`, `git diff --check`.
