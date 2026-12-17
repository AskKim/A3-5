SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Live hosting and topology fresh-eyes read — 2026-12-17

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

This is a read-only check of
[`docs/agent/rules/LIVE_HOSTING_AND_TOPOLOGY.md`](../rules/LIVE_HOSTING_AND_TOPOLOGY.md) on fresh
`origin/main` `9b3cdfb6f` (`9b3cdfb6ff6c787f7bb9324f16a0d5050708c65c`). All 141 lines (121 non-blank)
were read word for word. Each path, command, quote, site, branch, workflow name, owner row and pointer
was checked against the tree, the live `AskKim/Pedigree` workflow files and Pages runs, and the live
sites. The fresh-eyes shape was read from `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md` through GitHub raw.
The source page was not edited; docs only. No code, copy or other rules page changed.

**Result: 9 breaks.**

| Lines | What the page says | What the tree and live runs show | Proposed wording |
| --- | --- | --- | --- |
| 8 | "Some branches of this repository serve real people right now." | The page sits in the dev copy `AskKim/A3-5`; line 24 says the live product and working copy are not the same repository. `DEPLOY_WHAT_PUBLISHES_WHAT.md` says the public site is `AskKim/Pedigree` `release`. The preview `robots.txt` says `Disallow: /`; the live site's says `Allow: /`. | "Some branches of the live repository (`AskKim/Pedigree`) serve real people right now." |
| 29 | "the live build on 2026-12-09 came from `99766914` on 2026-11-29." | GitHub API: latest `github-pages` deployment **8141496832** on `release` at `997669148` was created **2026-11-29T06:51:30Z**; run **46235322201** on `release` with event `push` succeeded **2026-11-29T06:50:55Z**. No workflow run or deployment is on 2026-12-09. Live `version.json` is `0.1.0-alpha.2`; the release tip is still `997669148`. | "the live deploy is run **46235322201** on **`99766914`** (2026-11-29)." |
| 31 | "A working copy may have no Pages site configured, so `deploy-pages.yml` can fail there: that is a hosting setting, not a code defect." | This repo's `.github/workflows/deploy-pages.yml` `guard` queries the Pages API. On 404 or a branch source it writes `deploy=false`, a step summary and `::warning::`; the build and deploy jobs skip on `if: needs.guard.outputs.deploy == 'true'`. The run does not fail; the workflow comments say "skip cleanly". | "A working copy may have no Pages site configured, or a branch Pages source; the workflow's `guard` job sets `deploy=false`, warns and skips the build and deploy cleanly: that is a hosting setting, not a code defect." |
| 42-43 | "The home repo is not that case: its Pages source is GitHub Actions, so the publish press in [`HOW_TO_UPDATE_RELEASE_FROM_MAIN.md`] is required." | Live `AskKim/Pedigree` `release` `.github/workflows/deploy-pages.yml` lines 3-8 has `on: push` branches `main` and `release`, plus `workflow_dispatch`. Run 46235322201 was event `push` on `release` and succeeded; `DEPLOY_WHAT_PUBLISHES_WHAT.md` says a push there starts the deploy with no press. `HOW_TO_UPDATE_RELEASE_FROM_MAIN.md` still says a press is required; the live run contradicts that. | "The home repo is not that case: its Pages source is GitHub Actions; its `release` copy still starts on a push to `main` or `release`, while this tree's copy and the live `main` copy need the `Run workflow` press in `HOW_TO_UPDATE_RELEASE_FROM_MAIN.md`." |
| 60-61 | "Hosting plumbing is live infrastructure. `.github/workflows/deploy-pages.yml`, the deploy steps in `release.yml`, the Pages source setting, the custom domain, and the site-identity / `404.html` wiring ..." | `.github/workflows/release.yml` has jobs `release-pwa`, `release-android-apk` and `publish-github-release`. It builds and tests the PWA, runs line 195 `Verify GitHub Pages subpath production build`, builds the APK and publishes GitHub Release assets. It has no `configure-pages`, `upload-pages-artifact` or `deploy-pages` step; live `release` `release.yml` also has no Pages deploy step. | "`.github/workflows/deploy-pages.yml`, the release-publish steps in `release.yml`, the Pages source setting, the custom domain, and the site-identity / `404.html` wiring ..." |
| 68-73 | "Our copies are **manual only** — `workflow_dispatch` — because AI Studio can only code on `main`, so an automatic trigger could publish half-finished work ... The live repo's `release` copy is the exception: its file also runs on a push to `main` and `release` ..." | This repo's `.github/workflows/deploy-pages.yml` has `workflow_dispatch` **and** `workflow_call`. `scripts/merge-train.ts` dispatches it once per drain in `finally`, with 3 attempts. `verify:pages-publication` requires both triggers and that dispatch; `DEPLOY_WHAT_PUBLISHES_WHAT.md` says this repo publishes after a Merge Train drain or a Run workflow press. Live `main` copy is `workflow_dispatch` only; live `release` copy also has push to `main` and `release`. The page's own lines 80-88 say the dev repo publishes itself. | "This tree's copy has no push trigger: it runs on `workflow_dispatch` and `workflow_call`, and the Merge Train dispatches it once per drain so the dev preview publishes itself. The live repo's `main` copy is `workflow_dispatch` only; its `release` copy also runs on a push to `main` and `release`." |
| 80, 87-88 | "The dev repo publishes itself; the live repo does not (owner decision, 2026-12-11)." and "The live repo keeps the manual press: nothing there starts the publish without an owner." | Live `AskKim/Pedigree` `release` `.github/workflows/deploy-pages.yml` lines 3-8 has `on: push` branches `main` and `release`, plus `workflow_dispatch`. Run 46235322201 is event `push` on `release` (success, 2026-11-29). `DEPLOY_WHAT_PUBLISHES_WHAT.md` says a push there starts it with no press. Lines 96-98 of this page also say a push there can publish without a press. | "The dev repo publishes itself; the live repo's `main` copy does not (owner decision, 2026-12-11). The live repo's `release` copy still has the older push path on `main` and `release`, so a push there can publish without a press." |
| 90-95 | "`deploy-pages.yml` also sits in the live repo so it survives the copy back to dev, so its first `guard` step runs `bun scripts/assert-dev-pages-repo.ts` ..." | This repo's `.github/workflows/deploy-pages.yml` `guard` job steps are `Checkout repository` (`actions/checkout@v4`), `Set up Bun` (`oven-sh/setup-bun@v2`), then `Refuse to run outside the dev repo` (`bun scripts/assert-dev-pages-repo.ts`). The assert script is not the first step. The live `release` copy has no guard job or assert script; the live `main` guard has only the Pages API check. | "This tree's workflow `guard` job checks out the repo and sets up Bun, then runs `bun scripts/assert-dev-pages-repo.ts` before any build: `github.repository` equal to `AskKim/Pedigree` fails the run, and every other repo must be named by `DEV_PAGES_REPO` or it fails too (an unproven repo fails, never skips). The live repo's existing copies do not carry this guard. Set `DEV_PAGES_REPO` to `owner/repo` in the dev repo's Settings → Secrets and variables → Actions → Variables, and only there." |
| 126-128 | "a `GH_TOKEN` / `GITHUB_TOKEN` with `actions:read` (plus `repo` scope for a private repo) must be supplied, e.g. `GH_TOKEN=… node scripts/android-build-remote.mjs --ref main`." | `scripts/android-build-remote.mjs:14-15` says the token needs `actions:write` (and `repo` for private repos), and line 47 POSTs to `build-android-apk.yml/dispatches`. An `actions:read` token can read CI but fails that dispatch. Reading public CI runs and check runs needs no token; job logs return 403 without a token (measured). | "a `GH_TOKEN` / `GITHUB_TOKEN` with `actions:read` (plus `repo` scope for a private repo) to read CI, or `actions:write` for the Android build dispatch example `GH_TOKEN=… node scripts/android-build-remote.mjs --ref main`." |

### Fix status (2026-12-17 fix work order)

All 9 breaks were re-checked against fresh `origin/main` `d43af35ef` right before the edit. All 9 were
still present; none was moot. The source page was fixed in
`b76751652b552f1ed0511871e319ca9de64a730a` (`b76751652`, `fix(rules): apply LIVE_HOSTING_AND_TOPOLOGY
fresh-eyes fixes`): one file changed, 30 insertions and 27 deletions, blob `9d8fb4364` to `64a690fbc`,
141 to 144 lines. No app code, copy, workflow, deploy file or other rules page changed.

| Break | Lines | Status | Re-check on fresh `origin/main` `d43af35ef` |
| --- | --- | --- | --- |
| 1 | 8 | Fixed in `b76751652` | The page still sits in the dev copy `AskKim/A3-5`; A3-5 `robots.txt` still says `Disallow: /` and live Pedigree says `Allow: /`. Text now names the live repository `AskKim/Pedigree`. |
| 2 | 29 | Fixed in `b76751652` | Release tip is still `997669148` (2026-11-29T06:50:52Z) and live `version.json` is still `0.1.0-alpha.2`; latest `deploy-pages.yml` run is `46235322201` on `release`, event `push`, success 2026-11-29T06:50:55Z; deployment `8141496832` was created 2026-11-29T06:51:30Z. Text now names run `46235322201` on `99766914` (2026-11-29). |
| 3 | 31 | Fixed in `b76751652` | `.github/workflows/deploy-pages.yml` still sets `deploy=false` in the `guard` job, and build and deploy check `if: needs.guard.outputs.deploy == 'true'`. Text now says the guard warns and skips the build and deploy cleanly. |
| 4 | 42-43 | Fixed in `b76751652` | Fresh live `release` `deploy-pages.yml` lines 4-8 still has `push` branches `main` and `release` plus `workflow_dispatch`; run `46235322201` is event `push` on `release`, success. This tree's copy is `workflow_dispatch` plus `workflow_call`; live `main` is `workflow_dispatch` only. Text now separates the live `release` push from this tree's and live `main`'s press. |
| 5 | 60-61 | Fixed in `b76751652` | Fresh `release.yml` jobs are `release-pwa`, `release-android-apk` and `publish-github-release`; its only Pages reference is line 195 `Verify GitHub Pages subpath production build`, with no `configure-pages`, `upload-pages-artifact` or `deploy-pages` step. Live `release` `release.yml` has the verify step at line 150 and no Pages deploy. Text now says release-publish steps. |
| 6 | 68-73 | Fixed in `b76751652` | Fresh `deploy-pages.yml` triggers are `workflow_dispatch` and `workflow_call`; `scripts/merge-train.ts` dispatches once at line 505 with `PUBLISH_ATTEMPTS = 3` and calls `publishDevPages()` in `finally` at line 969; live `main` is `workflow_dispatch` only and live `release` also has push to `main` and `release`. Text now states this tree's triggers, the Merge Train dispatch and the live split. |
| 7 | 80, 87-88 | Fixed in `b76751652` | Fresh live `release` raw file has `push` to `main` and `release` plus `workflow_dispatch`; run `46235322201` is event `push`, success. Text now says the live repo's `main` copy does not publish itself and its `release` copy still has the older push path. |
| 8 | 90-95 | Fixed in `b76751652` | Fresh `deploy-pages.yml` `guard` job steps are `Checkout repository`, `Set up Bun`, then `Refuse to run outside the dev repo` (`bun scripts/assert-dev-pages-repo.ts`). Live `release` copy has no guard job or assert script; live `main` guard has only `Check Pages availability`. Text now states the guard order and that the live copies do not carry this guard. |
| 9 | 126-128 | Fixed in `b76751652` | `scripts/android-build-remote.mjs` header still requires `actions:write` (plus `repo` for private repos), and its dispatch URL is at line 58. Text now separates `actions:read` to read CI from `actions:write` for the Android build dispatch example. |

**Other pages with the same wording (not edited in this work order):**
`docs/agent/team/DECISIONS.md` carries no manual-deploy wording. `docs/HOW_TO_UPDATE_RELEASE_FROM_MAIN.md`
still carries the same manual-press wording (the "Publish it by hand" step, Method 2 called "the only
publish path", and the closing "nothing until **Run workflow** is pressed" line), although it also
names the live `release` push. That page and the two manual-deploy rows in
`docs/decisions/decisions.json` were left unchanged.

### What matched

- Header and shape: SPDX header, title `Live hosting, branch topology and blocked checks`, Part 1 and
  Part 2 headings and the intro match the docs contract; 141 lines, 121 non-blank. Git history shows the
  page moved into `docs/agent/` on 2026-12-02 in `879b6bb52`; lines 68-72 last changed in `c07ebd3a0`
  on 2026-12-14, and the folder sort is `ad82a13d3` on 2026-12-14.
- Page names no old `AskKim/Misc` or `AskKim/staging` reference, so the public bridge repo rename changes
  nothing here. It names only `AskKim/Pedigree` and the dev copy `AskKim/A3-5`.
- The AGENTS.md hard stop and pointers match: `AGENTS.md:39` names `AskKim/Pedigree` as live and
  `AskKim/A3-5` as dev copy; `AGENTS.md:171` carries Landing Authority; `AGENTS.md:175` carries the
  owner-only tag, push-tags and Release workflow rule; the anchor
  `#8-turn-end-handoff-line-required` resolves to `## 8. Turn-End Handoff Line (Required)`.
- `GEMINI.md:21-23` has the Live Hosting section, points to `AGENTS.md` §8 and the LIVE_HOSTING section
  anchor, and adds the AI Studio main-only fact.
- Live topology facts that match: `AskKim/Pedigree` `release` tip is `997669148` (2026-11-29), live
  `version.json` and `package.json` are `0.1.0-alpha.2`, live site answers 200 with
  `assets/index-Gy6j0lg1.js`; dev package is `0.1.0-alpha.3`, dev preview answers 200 with
  `assets/index-z88MiOYB.js` and its `robots.txt` says `Disallow: /`. `package.json` `homepage` and the
  live repository `homepage` both name `https://askkim.github.io/Pedigree/`; `AskKim/A3-5` repository
  homepage is null. Live `main` head is `24ec4e559` (2026-12-06).
- `docs/DEPLOY_WHAT_PUBLISHES_WHAT.md` and `docs/HOW_TO_UPDATE_RELEASE_FROM_MAIN.md` exist and resolve.
  `DEPLOY_WHAT_PUBLISHES_WHAT.md` matches the live `release` push copy and the dev preview copy;
  `HOW_TO_UPDATE_RELEASE_FROM_MAIN.md` still says the press is required and is the source of breaks 4
  and 7.
- `.github/workflows/deploy-pages.yml` is Bun-only and carries the named pieces: `oven-sh/setup-bun@v2`,
  `bun install`, `bun run test`, `verify:versions`, `verify:decisions`, `verify:layers`,
  `verify:engine`, `verify:extraction`, `lint`, `build`, `verify:chunks`,
  `bun scripts/verify-site-identity.ts --base=...`, `actions/configure-pages@v5`,
  `actions/upload-pages-artifact@v3` and `actions/deploy-pages@v4`. Its triggers are
  `workflow_dispatch` and `workflow_call`; no `push` trigger is in the file.
- `scripts/assert-dev-pages-repo.ts` refuses `AskKim/Pedigree`, refuses an unset or mismatched
  `DEV_PAGES_REPO`, and exits 1 (never skips); the workflow passes `DEV_PAGES_REPO` into the guard and
  build. `scripts/verify-pages-publication.ts` checks the Bun tools/actions, the manual and called
  triggers, the guard position and script, the single train dispatch, no second publish path and no
  `push` trigger. `npm run -s verify:pages-publication` printed PASS.
- `scripts/merge-train.ts` has exactly one `deploy-pages.yml/dispatches` call with `PUBLISH_ATTEMPTS = 3`,
  runs `publishDevPages()` in `finally`, prints `::error::` on refusal and sets the
  `merge-train-pages` error status. `land-queue.yml` has no publish job. The removed
  `.github/workflows/reusable-pages-deploy.yml` was dropped in `55b106747` on 2026-12-11. Live
  `release`'s older automatic push path (lines 96-99) matches the raw live file and run 46235322201.
- `build-android-apk.yml` exists with `workflow_dispatch` and Java 17 / Gradle 8.13 / Android SDK steps;
  `scripts/verify-android.ts` is the static Android stand-in; `package.json` has
  `verify:android`, `verify:pages-publication` and `verify:coverage`; `verify` runs `verify:gates`,
  `verify:coverage` and `verify:test-baseline`; `@vitest/coverage-v8` is `^5.1.2` in devDependencies.
- Blocked-check facts match where tested: unauthenticated job logs URL
  `/repos/AskKim/A3-5/actions/runs/50095364966/logs` returned HTTP 403; public API run/check-run reads
  need no token; `scripts/android-build-remote.mjs --ref main` exists and dispatches a workflow. The
  known blocked Android check, its `verify:android` stand-in and the coverage statement match.

### Notes and what could not be verified

- The public Pages API `GET /repos/AskKim/Pedigree/pages` and `/repos/AskKim/A3-5/pages` returned HTTP
  404 without a token even though both sites answer 200. I could not read `build_type` or the custom
  domain directly from that API; the `Deploy to GitHub Pages` workflow runs that configure, upload and
  deploy through Actions, plus the docs, support the workflow-source statement. The page's "no Pages
  site (404)" diagnostic needs an authenticated token; an unauthenticated 404 does not prove absence.
- The live repo has two active decision rows that still say the live deploy is pressed by hand
  (`2026-12-04-manual-bun-only-pages-deploy-on-release` and
  `2026-12-11-live-deploy-manual-dev-deploy-cannot-reach-live`), and `HOW_TO_UPDATE_RELEASE_FROM_MAIN.md`
  repeats that. The live `release` workflow file and run 46235322201 show the older push trigger is
  still active. This read flags the source page breaks that follow those docs; it does not edit those
  other pages or the decision rows.
- The custom domain setting was not readable through the unauthenticated Pages API, and no `CNAME` file
  exists in the dev tree. It is listed as live plumbing and was not counted as a break.
- `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md` was read through GitHub raw; no local copy exists. No
  other repository outside `AskKim/Pedigree` and `AskKim/buffy` was opened for this read.
- Full `npm run verify` and `npm run build` were not run; this was a docs-only read. The standing
  checks were run on this branch before landing; results are in the landing report.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Fresh `origin/main` `9b3cdfb6ff6c787f7bb9324f16a0d5050708c65c` (`9b3cdfb6f`), fetched at
the start of the read on 2026-12-17. `docs/agent/rules/LIVE_HOSTING_AND_TOPOLOGY.md` blob
`9d8fb4364b934211149b72e1db60020ceb806c20`, 141 lines (121 non-blank). It was not edited; only this
findings page and its two README rows were added. No code, copy, gate, workflow or other rule changed.

**Commands and probes.**

| Check | Result |
| --- | --- |
| `git fetch origin +refs/heads/main:refs/remotes/origin/main` and `git log -1 origin/main` | `9b3cdfb6ff6c787f7bb9324f16a0d5050708c65c`, 2026-12-17T16:08:27Z |
| `wc -l` and non-blank count on `LIVE_HOSTING_AND_TOPOLOGY.md` | 141 lines, 121 non-blank; blob `9d8fb4364b934211149b72e1db60020ceb806c20` |
| `git log --follow` and `git blame` on the target | moved 2026-12-02 in `879b6bb52`; lines 68-72 changed 2026-12-14 in `c07ebd3a0`; folder sort `ad82a13d3` |
| `npm run rules:load` | PASS; receipt `/tmp/pf-rules-receipt.e3956f0e850f.json` |
| `AskKim/buffy` raw `agent/IDLE_WORK_SHAPES.md` | HTTP 200, 11,422 B; `main` and `master` returned the same file |
| `rg` on source for repo names | no `AskKim/Misc` or `AskKim/staging`; only `AskKim/Pedigree` and `AskKim/A3-5` |
| `package.json` probe | `homepage=https://askkim.github.io/Pedigree/`; `verify` runs `verify:gates`, `verify:coverage`, `verify:test-baseline`; `@vitest/coverage-v8 ^5.1.2`; `verify:android`, `verify:pages-publication`, `verify:coverage` exist |
| GitHub repo and branch probes | Pedigree homepage matches live URL; A3-5 homepage null; release tip `997669148` at 2026-11-29; live `main` `24ec4e559`; Pedigree branches have no personal/test branch; owner register has `decision-personal-branch` |
| GitHub raw live workflows | Pedigree `release` deploy-pages has `push` branches `main` and `release` plus `workflow_dispatch`; Pedigree `main` deploy-pages is `workflow_dispatch` only with Pages API guard; live release `release.yml` has no Pages deploy |
| Live GitHub Actions and deployment API | Pedigree deploy run `46235322201` on `release`, event `push`, `997669148`, success 2026-11-29T06:50:55Z; deployment `8141496832` created 2026-11-29T06:51:30Z; no 2026-12-09 deployment |
| Live site probes | `https://askkim.github.io/Pedigree/` 200, bundle `assets/index-Gy6j0lg1.js`, `version.json` `0.1.0-alpha.2`; A3-5 200, bundle `assets/index-z88MiOYB.js`; A3-5 robots `Disallow: /`, Pedigree robots `Allow: /` |
| Workflow and script probes | `deploy-pages.yml` guard steps checkout, Bun, assert; `release.yml` jobs `release-pwa`, `release-android-apk`, `publish-github-release`, no Pages deploy; `merge-train.ts` dispatch count 1, `PUBLISH_ATTEMPTS = 3`, call in `finally`; `reusable-pages-deploy.yml` deleted in `55b106747`; `land-queue.yml` has no publish job |
| `npm run -s verify:pages-publication` | PASS |
| Logs API probe | `GET /repos/AskKim/A3-5/actions/runs/50095364966/logs` without a token: HTTP 403 |
| `curl` repo pages API | `GET /repos/AskKim/Pedigree/pages` and `GET /repos/AskKim/A3-5/pages` without a token: HTTP 404 (sites still answer 200; build_type/custom domain unread) |
| `npm run audit:docs -- --check`, `npm run verify:agent-doc-links`, `git diff --check` | run on this branch before landing; results are in the landing report |

**Line-by-line coverage.**

| Lines | Checked | Result |
| --- | --- | --- |
| 1-10 | SPDX header, title, Part 1 heading, intro | break 1 (line 8: "this repository"); rest matches |
| 12-20 | Part 2 heading, move date, AGENTS hard stop, GEMINI pointer | match `AGENTS.md:39,171,175`, `GEMINI.md:21-23`, history `879b6bb52` |
| 22-33 | topology table rows: Pedigree release, Pedigree main, working copy, personal/test branch | break 2 (line 29 live build date); break 3 (line 31 fail wording); main/working/personal rows match `DEPLOY_WHAT_PUBLISHES_WHAT.md`, owner row and branch list |
| 34-49 | sweep consequences: resolve URL, Pages source mismatch, live date/version, personal branch workflows | break 4 (lines 42-43 press required); lines 36-41, 44-46 and 47-49 match `package.json`, live `version.json`, release tip `997669148` and `build-android-apk.yml` |
| 51-59 | live branches stay as they are; owner-only rule | matches the live branch policy and AGENTS §8 |
| 60-79 | hosting plumbing, live branches lock, Bun-only workflow, copies and push triggers | break 5 (lines 60-61 `release.yml` deploy steps); break 6 (lines 68-73 manual-only copies); Bun steps/actions, live release push exception and `DEPLOY_WHAT_PUBLISHES_WHAT.md` link match |
| 80-89 | dev repo publishes itself; one dispatch per drain; `verify:pages-publication` | break 7 (lines 80, 87-88 live manual press); merge-train `finally`, 3 attempts, status annotation, removed reusable workflow, no land-queue publish job and verify gate match |
| 90-95 | dev workflow refuses to run in live repo; guard assert and `DEV_PAGES_REPO` setting | break 8 (line 91 first guard step; live copies lack guard); assert logic and variable placement match |
| 96-99 | live repo still carries older push path; Kim's decision to fix; reading only | matches live `release` raw file, run `46235322201` and active decision row |
| 100-114 | explicit request, owner tags/releases, development branches unrestricted, nothing live | matches `AGENTS.md:171,175`, `docs/agent/rules/LIVE_HOSTING_AND_TOPOLOGY.md` rule text and owner-only release row |
| 116-117 | "update release" route: promote development branch to release, then let site republish | matches the live release push trigger and run; `HOW_TO_UPDATE_RELEASE_FROM_MAIN.md` prose conflict is noted under breaks 4 and 7 |
| 119-136 | blocked checks: private repo token, job logs, repository settings, missing SDK, format | break 9 (lines 126-128 token scope and Android example); logs 403, settings/SDK and format wording match |
| 138-141 | known blocked Android APK check, `verify:android`, coverage package and `verify:coverage` | match `scripts/verify-android.ts`, `build-android-apk.yml`, `package.json` and `@vitest/coverage-v8` |

**Checks for this findings page.** On this branch before landing: `npm run audit:docs -- --check`,
`npm run verify:agent-doc-links` and `git diff --check`; exit codes and counts are in the landing
report. No source-page edit, code or copy change.
