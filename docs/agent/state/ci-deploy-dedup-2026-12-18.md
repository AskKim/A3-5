SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — CI and Deploy dedup 2026-12-18

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

Kim's structural job: the same commit ran the full unit suite in CI and again in Deploy's Bun build.
On push `b1c17aa1c` the two runs overlapped: Deploy `50360387350` spent 177 s in `bun run test` and
published at 18:30:32, while CI `50360385733` was still running its own unit suite (232 s) and did
not finish until 18:34:45.

Only `.github/workflows/deploy-pages.yml` changed, in two commits that landed through the Merge Train:

- `e25bb38e7` (`ci(pages): reuse CI result and drop duplicate deploy checks`), merged as `d2c05e4fd`.
- `fcf3e2c4f` (`ci(pages): queue deploys so a CI-backed deploy is not cancelled`), merged as
  `3e094d451` on 2026-12-18 19:29:57 UTC.

The Deploy build removed 5 steps running 7 commands (no `tsc` step; `bun run lint` is `tsc --noEmit`): `bun run test`,
`verify:versions`, `verify:decisions`, `verify:layers`, `verify:engine`, `verify:extraction` and `lint`. It now waits for the
`ci.yml` push run for its exact `github.sha`; a red, cancelled, missing (after 28 min) or unfinished
CI run fails the Deploy build before any Bun install, build or publish. Deploy keeps its own Bun
install, `bun run build --base=...`, `bun run verify:chunks`, artifact file checks,
`scripts/verify-site-identity.ts`, artifact upload and Pages deploy. Its header comments now say
what CI covers and what Deploy still checks alone.

The second commit changed Deploy concurrency from `cancel-in-progress: true` to `false`: a landing
burst had cancelled a queued Deploy before its CI result arrived (`50366156683`, cancelled 19:02:34).
Deploy runs now queue in order instead of cancelling each other.

What a real push showed:

- **Fail closed, CI cancelled.** Deploy `50364909754` on `594dd2114` failed the
  `Require CI to pass for this commit before deploying` step (18:51:38–18:55:00) because CI run
  `50364906506` on that SHA was `cancelled`; guard succeeded, build/deploy skipped.
- **Fail closed, CI not yet green.** Deploy `50366936461` on `0cbbf3d40` failed the same gate
  (19:03:29–19:07:41) before CI `50366931247` was rerun and concluded `success` at 19:18:56.
  Deploy `50368691690` on `a65e86f77` failed the gate 19:12:41–19:16:02 because CI
  `50368689769` on that SHA was cancelled at 19:15:53.
- **After the queue fix.** `3e094d451` is still the `main` tip (19:41 UTC). Its CI run
  `50371929555` is red: the unit suite step passed 19:30:55–19:36:44, then
  `Verify no unit test fails that is not on the known-red list` failed 19:36:44–19:36:45. No Deploy
  run was dispatched for `3e094d451` before this page was written, so a successful post-fix
  gate-and-publish Deploy run was not observed yet.

Context from another agent's landing: `10aac766c` (merged `0cbbf3d40`) makes CI skip heavy jobs on
docs-only pushes and the Merge Train skip the dev Pages publish on docs-only drains. The workflow
edits above do not change that path.

### Before and after (UTC, from Actions)

| Phase | Before: Deploy `50360387350` / CI `50360385733` on `b1c17aa1c` | After: Deploy runs on CI gate |
| --- | --- | --- |
| Deploy guard | 18:26:16–18:26:37 (21 s) | `50368691690` guard 19:12:09–19:12:20 (11 s) |
| Deploy unit tests | 18:26:56–18:29:53 (2 m 57 s = 177 s) | removed; CI unit suite covers it |
| Deploy version / decisions | 0 s each | removed; CI covers it |
| Deploy layers / engine | 18:29:53–18:30:03 (10 s) | removed; CI covers it |
| Deploy typecheck | 18:30:03–18:30:08 (5 s) | removed; CI covers it |
| Deploy build + upload | 18:30:08–18:30:11 build (3 s), upload 1 s | not reached on fail-closed runs |
| Deploy publish | 18:30:14–18:30:32 | not reached on fail-closed runs; `50364909754` gate failed 18:51:38–18:55:00, `50366936461` gate failed 19:03:29–19:07:41, `50368691690` gate failed 19:12:41–19:16:02 |
| CI unit suite | 18:28:53–18:32:45 (3 m 52 s = 232 s) | CI `50371929555`: 19:30:55–19:36:44 |
| CI gates / typecheck / build | gates to 18:33:04; layer 18:33:04–18:33:15; typecheck 18:33:15–18:33:19; build 18:33:21–18:33:22 | on `50371929555` the baseline gate failed at 19:36:44–19:36:45, later steps skipped |
| CI reflow / subpath build | 18:33:48–18:34:38 (50 s) / 18:34:38–18:34:40 | skipped on `50371929555` |

Before, Deploy published 18:30:32 while CI did not finish until 18:34:45; the same commit's unit
tests had run twice. After, CI is the only place the unit suite, versions, decisions,
layers/engine/extraction, lint and typecheck run; Deploy still runs `bun run build --base=...` and
`bun run verify:chunks`, and Deploy reads CI's result instead of repeating the checks.

## PART 2 — FOR AI / DEVELOPERS

- **CI unchanged by this job.** `.github/workflows/ci.yml` still runs the full unit suite with
  coverage, all gates, lint/oxlint, root build, reflow and Pages subpath build on every push to
  `main` (except the docs-only skip from `10aac766c`). Deploy does not replace any CI check.
- **Deploy workflow changes (`.github/workflows/deploy-pages.yml` only):** added `actions: read`;
  added the `Require CI to pass for this commit before deploying` step, which polls
  `actions/workflows/ci.yml/runs?head_sha=<SHA>&event=push`, takes the newest run by `created_at`
  and requires `status=completed` and `conclusion=success` within 1680 s; removed 5 steps running 7
  commands (no `tsc` step; `bun run lint` is `tsc --noEmit`); kept the Bun setup, `bun install --frozen-lockfile`,
  `bun run build --base=...`, `bun run verify:chunks`, artifact checks, `bun scripts/verify-site-identity.ts`,
  upload and deploy steps unchanged. `concurrency: pages` is now `cancel-in-progress: false`.
- **Deploy-only checks kept:** Bun install, Bun subpath production build, `verify:chunks` on that
  artifact, `robots.txt` / `sitemap.xml` / `404.html` / manifest / base-path checks,
  `verify-site-identity.ts`, Pages artifact upload and `actions/deploy-pages@v4`.
- **Other Agents' overlap:** `10aac766c` landed docs-only skipping in `ci.yml` and
  `scripts/merge-train.ts`; `e25bb38e7` + `fcf3e2c4f` are the only workflow commits from this job.
  `docs/agent/rules/LIVE_HOSTING_AND_TOPOLOGY.md` now names the dev copy's CI reuse and kept Bun
  steps instead of the removed duplicate checks.
- **Deploy run details:** `50364909754` guard succeeded; build job gate
  18:51:38–18:55:00 failed on CI `50364906506` `cancelled`. `50366156683` build job cancelled
  19:02:34 while waiting on CI `50366146004` (still in progress); this led to
  `cancel-in-progress: false`. `50366936461`: guard 19:02:54–19:03:09, build 19:03:20–19:07:44,
  gate failed 19:03:29–19:07:41; its CI `50366931247` was later rerun (attempt 2 19:11:10–19:18:56)
  and succeeded. `50368691690`: guard 19:12:09–19:12:20, build 19:12:31–19:16:04, gate failed
  19:12:41–19:16:02, deploy skipped; CI `50368689769` was cancelled 19:15:53.
- **Post-fix tip:** `main` `3e094d451` (merge of `fcf3e2c4f`), CI `50371929555` created 19:29:57,
  completed `failure` 19:36:47; unit suite step passed 19:30:55–19:36:44, baseline gate failed
  19:36:44–19:36:45, rest skipped. No Deploy run with `head_sha=3e094d451` existed at 19:41 UTC.
- **Local checks on the changed tree:** `npm run verify:pages-publication`,
  `npm run verify:agent-config`, `npm run verify:landing-tree`, `npm run verify:sweep-parity`,
  `npm run audit:docs -- --check`, `git diff --check`; mock bash runs of the CI gate passed its
  success and failure paths.
- **No live repo, release workflow, prompts, budgets or ceilings were touched.**

## Housekeeping

- Kept: this chat branch and the workflow commits `e25bb38e7` and `fcf3e2c4f`.
- Removed: local queue branches after their commits were proved on `origin/main`; no worktrees,
  temp branches or scratch files remain beyond ignored `node_modules`.
- Checked on this docs commit: `npm run audit:docs -- --check`, `npm run verify:agent-doc-links`,
  `npm run verify:wire`, `npm run verify:wire-index`, `npm run verify:agent-config`,
  `git diff --check`.
