SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Admin installer builds state page fresh-eyes read — 2026-12-17

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

This is a read-only check of
[`docs/agent/state/admin-installer-builds-2026-12-17.md`](../state/admin-installer-builds-2026-12-17.md)
on fresh `origin/main` `9504fef8c`, read at 2026-12-17 22:24 UTC. All 101 lines (85 non-blank,
6,699 bytes) were read before judging. Paths, file names, test counts and topics, code behaviour,
workflow files, commit history, live GitHub API data, run and workflow links, proof numbers and
limits were checked against the tree and the GitHub API. The source page was not edited; no code or
copy changed. The page has no Markdown links and names no bridge repo (`AskKim/Misc` or
`AskKim/staging`); its repo paths are `AskKim/A3-5`.

**Result: 3 breaks.**

**Fix status (2026-12-17, commit `5a46c8a54`).** All three breaks are fixed in
[`docs/agent/state/admin-installer-builds-2026-12-17.md`](../state/admin-installer-builds-2026-12-17.md)
in `5a46c8a54` after re-checking each break on fresh `origin/main` `de4e071dd`; none was moot, and
the source page is the only file changed by the fix. The read below is kept as written.

| Break | Status | What changed in the source page |
| --- | --- | --- |
| 1 — branch/chat name (38) | Fixed in `5a46c8a54` | Line now gives `freebuff/24db9b3ea414a71948edef85` for both chat and branch. `docs/agent/team/wire/chats.md:181,184,186` still has the 22-char string; not edited here. |
| 2 — test list (44-47) | Fixed in `5a46c8a54` | Adds "UTC time and short-sha formatting" and names the combined "HTTP failure and unreadable answer" test, listing all 13 test topics. |
| 3 — sign-in wording (98-99) | Fixed in `5a46c8a54` | Now says this state page records the sign-in requirement and the Admin page links to the run's Artifacts section instead without saying so. |

| Lines | What the page says | What the tree shows | Fix in one sentence |
| --- | --- | --- | --- |
| 38 | `Chat: freebuff/24db9b3ea414a71948ef85 (branch freebuff/24db9b3ea414a71948ef85).` | The actual branch has `de` before `f85`: `freebuff/24db9b3ea414a71948edef85`. All three branch merge commits `e01a32188`, `8f23246fd` and `ff56b5d14` name `freebuff/24db9b3ea414a71948edef85`; zero commit messages name the 22-char `…48ef85` string. The merge commits contain `a3e84d487` (the feature commit) as an ancestor. The wire row at `docs/agent/team/wire/chats.md:181,184,186` repeats the same 22-char string, outside this source page. | Use the actual branch name `freebuff/24db9b3ea414a71948edef85` (and align the chat label with the full ID if it is the same). |
| 44-47 | `src/app/__tests__/installerBuilds.test.ts` — "13 tests: parsing, fresh, main moved, expired by flag and by date, missing artifact, no successful run, newest success plus newer in-progress run, public-API orchestration without a token, offline, network failure, rate limit reset, HTTP and unreadable response." | The file does have **13** `it(...)` tests, but the list names **12** topics. It omits the test `formats UTC times and short shas plainly` at `src/app/__tests__/installerBuilds.test.ts:130`. `HTTP and unreadable response` is one test, `reports an HTTP failure and an unreadable answer gracefully`, at line 378. | Add the UTC/short-sha formatting test to the list and name HTTP failure plus unreadable answer as one test. |
| 98-99 | "Artifact download links still require a GitHub sign-in in the browser; the page says this and links to the run's Artifacts section instead." | `src/components/AdminInstallerBuildsPage.tsx` never says artifact downloads require a GitHub sign-in. Its header only says the page shows the newest builds "with links to GitHub. Read-only: this page sends no token and stores nothing." (lines 237-242); the run link says `Artifacts for run <id>` and the workflow link says `Workflow page` (lines 141, 152). A grep for sign-in/download/token in the component finds only the no-token header and comments; the tests assert no sign-in text. | Reword the limit to say the state page records the sign-in requirement and the Admin page links to the run's Artifacts section instead, because the Admin page does not say it. |

### What matched

- **Shape, base and index:** title, `Last-Edited Timestamp: 2026-12-17`, both PART headings and
  101 lines (85 non-blank, 6,699 bytes); last content commit `a3e84d487` (2026-12-17 16:56 UTC),
  which is on `origin/main`. No Markdown links and no bridge-repo names. The page is indexed at
  `docs/README.md:544` and `docs/agent/README.md:330`. The page lacks an SPDX header, as do 20 of
  the 290 current state pages; `audit:docs` has 0 findings, so this is not counted as a break.
- **Files and Admin wiring:** `src/app/installerBuilds.ts`,
  `src/components/AdminInstallerBuildsPage.tsx`, the two focused test files and
  `src/components/__tests__/adminScreen.render.test.tsx` exist. `AdminScreen.tsx` imports the
  panel, keeps `showInstallerBuilds` state, returns the panel in place at lines 131-132 and adds
  one tool card at lines 403-405. Commit `a3e84d487` changes 17 files and does not touch routes,
  module ids, `vite.config.ts` or any chunk setting; the keeper build remains 108 chunks / 630
  static edges.
- **Tests and entry points:** test counts are 13 (`installerBuilds.test.ts`), 7
  (`adminInstallerBuildsPage.render.test.tsx`) and 11 total in `adminScreen.render.test.tsx`, which
  is 31 in the focused command. The new AdminScreen test at lines 75-88 opens the panel in place
  from the **Installer builds** card, sees the alert on a 503, and returns to Admin. The focused
  command passed 31/31 and `npx tsc --noEmit` exited 0. All listed test areas except the omission in
  break 2 match; the component's `formatUtc`/short-sha formatting test was the omitted one.
- **Reads and freshness rules:** `INSTALLER_REPO` is `AskKim/A3-5`; the module reads
  `/repos/AskKim/A3-5/commits/main`,
  `/actions/workflows/build-android-apk.yml/runs?branch=main&per_page=10`,
  `/actions/workflows/build-windows-installer.yml/runs?branch=main&per_page=10` and
  `/actions/runs/<run_id>/artifacts?per_page=100`. Expected names match the code and the two
  workflow uploads: `pedigree-debug-apk`, `pedigree-release-apk`, `windows-installer-nsis`,
  `windows-installer-msi`, `windows-portable-zip`. Both workflows are `workflow_dispatch` only.
  The newest `completed` + `success` run is picked; stale covers no success, unknown main tip,
  moved `head_sha`, missing artifact, `expired: true` or `expires_at` at/before the check time;
  a newer non-completed run is shown without changing freshness. Requests send only
  `Accept: application/vnd.github+json`, use `cache: 'no-store'`, and send no Authorization header.
  Failure kinds are exactly `offline`, `rate-limited`, `network`, `http`, `bad-response`; no storage
  or writes exist in the module or panel.
- **Links and live GitHub data:** the run URL format is
  `https://github.com/AskKim/A3-5/actions/runs/<id>#artifacts` and the workflow URL format is
  `https://github.com/AskKim/A3-5/actions/workflows/<file>`. On 2026-12-17 the run page and both
  workflow pages answered HTTP 200 without a token; the artifact zip API endpoint answered HTTP
  401. GitHub API reads confirm `main` commit `984b0a8` (2026-12-17 16:24:03 UTC, the commit named
  in the live check), Android run `49969510018` (`completed`/`success`, head `c280b0bcc`,
  2026-12-17T03:40:07Z), Windows run `49990832125` (`completed`/`success`, head `2fb472a0c`,
  2026-12-17T06:18:29Z), all five artifacts present and `expired: false`, APK expiry
  2026-12-31T03:45-46Z (14 days left at 16:27 UTC), Windows expiry 2027-03-17T06:18:31Z (90 days
  left), and no non-completed run newer than either success in the runs list before the check.
- **Proof numbers and scope:** `scripts/gates.json` has 57 gates and `verify:gates` passes.
  Current `verify:chunks` prints the keeper 108 chunks, 630 static edges and boot 25 chunks / 1213
  KiB named on line 89. The dev-preview and keeper precache figures on lines 90-92 match the
  pre-`ADMIN-DEV-BULLETPROOF-1` measurement recorded in `scripts/chunk-budget.json` (dev preview
  130 entries / 4414 KiB; keeper 128 entries / 4410 KiB); later commit `e804c6ae8` changed those
  budgets after this state page. Commit `a3e84d487` does not touch budgets or ceilings. `.gitignore`
  line 47 ignores `shots/`, and no `shots/` file is tracked or in the feature commit.
- **Not re-run (recorded state, not counted):** the browser look at 1280 × 900 and 390 × 844
  (`scrollWidth` 1280/380), the zero-console-error and cut-network observations, and the screenshot
  removal were not replayed in this read. The component contains the `Could not check the installer
  builds` error heading and `Check again` button the page names, and the render tests cover network
  failure/retry and offline. The exact second of the live API read cannot be replayed; the recorded
  main commit and all five artifacts match the API, so no timing break is counted.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Fresh `origin/main` `9504fef8c7459342fa4a9125c86b9c131207b09c` (`9504fef8c`), fetched
2026-12-17 22:24 UTC. Source page 101 lines, 85 non-blank, 6,699 bytes, blob
`ba5a7de2895b5dbe83a40f53b7dfa9d595a38438`; last content commit `a3e84d487` (2026-12-17 16:56:35Z).
Read-only on the source page. Changed files for this job: this findings page and one row in each of
`docs/README.md` and `docs/agent/README.md`.

**Evidence read.** `docs/agent/state/admin-installer-builds-2026-12-17.md` (101 lines);
`src/app/installerBuilds.ts`; `src/components/AdminInstallerBuildsPage.tsx`;
`src/components/AdminScreen.tsx`; `src/app/__tests__/installerBuilds.test.ts`;
`src/components/__tests__/adminInstallerBuildsPage.render.test.tsx`;
`src/components/__tests__/adminScreen.render.test.tsx`; `.github/workflows/build-android-apk.yml`;
`.github/workflows/build-windows-installer.yml`; `scripts/gates.json`;
`scripts/chunk-budget.json`; `.gitignore`; `docs/README.md`; `docs/agent/README.md`;
`docs/agent/team/wire/chats.md`; commits `a3e84d487`, `e01a32188`, `8f23246fd`, `ff56b5d14`,
`e804c6ae8`, `984b0a8`; GitHub API commits, runs, artifacts and HTTP responses.

**Commands and probes.**

| Check | Result |
| --- | --- |
| `git fetch -q origin +refs/heads/main:refs/remotes/origin/main`; `git merge --ff-only origin/main` | base `9504fef8c7459342fa4a9125c86b9c131207b09c`; source page unchanged since `a3e84d487` |
| `wc -l`; `grep -c .`; `wc -c`; `git hash-object` on source page | 101 lines, 85 non-blank, 6,699 bytes, blob `ba5a7de2895b5dbe83a40f53b7dfa9d595a38438` |
| `git show -s --format='%h %ci %P %s' e01a32188 8f23246fd ff56b5d14` | all three merge commits end `into freebuff/24db9b3ea414a71948edef85`; `e01a32188` first parent `a3e84d487` |
| `git log --all --format='%s' \| grep -Fc <branch string>` | 0 for `freebuff/24db9b3ea414a71948ef85`; 3 for `freebuff/24db9b3ea414a71948edef85` |
| `grep -nE "^\s*it\(" src/app/__tests__/installerBuilds.test.ts src/components/__tests__/adminInstallerBuildsPage.render.test.tsx` | 13 and 7 tests; the 13 include `formats UTC times and short shas plainly` at line 130; `reports an HTTP failure and an unreadable answer gracefully` is one test at line 378 |
| `grep -niE "sign[- ]?in\|download\|token" src/components/AdminInstallerBuildsPage.tsx` | no sign-in text; header says no token/stores nothing; run link says `Artifacts for run <id>` |
| `npx vitest run <3 focused files>`; `npx tsc --noEmit` | 3 files, 31 tests passed; tsc exit 0 |
| `git show --name-only --format='' a3e84d487`; `git show a3e84d487 -- …` | 17 files; no route/module/chunk/budget/workflow/prompt/ceiling edit |
| `npm run verify:gates`; `npm run verify:chunks` | PASS; `scripts/gates.json` has 57 entries; verify:chunks keeper 108 chunks, 630 edges, boot 25 / 1213 KiB |
| GitHub API: commit `984b0a8`, runs `49969510018` and `49990832125`, both artifacts endpoints | exact commits and run IDs; two Android artifacts expire 2026-12-31, three Windows artifacts expire 2027-03-17; all `expired: false`; no newer non-completed run before the check |
| `curl` page checks: run URL, both workflow URLs, artifact zip API | 200, 200, 200; zip endpoint 401 without token |
| `.gitignore:47`; `git ls-files \| grep shots/`; commit file list | `shots/` ignored, no tracked shots, none in commit |
| Standing checks on this findings branch | `npm run audit:docs -- --check`, `npm run verify:agent-doc-links`, `git diff --check`; results in the landing report |

**Line-by-line coverage.**

| Lines | Checked | Result |
| --- | --- | --- |
| 1-17 | Title, timestamp, PART 1, Admin card, API-only read, workflow pair, Fresh/Stale rules, in-progress sentence | shape and card/label match; API/workflow/freshness rules match; no break here |
| 18-33 | Sign-in requirement, 401, run/workflow links, displayed fields, live check values, browser look, read-only | API 401/200 links, fields and all live values match; component has the named failure heading/button; browser observations not replayed |
| 34-55 | PART 2, chat/branch, implementation paths, AdminScreen wiring, test lists | break 1 at line 38 (branch typo); break 2 at lines 44-47 (omitted formatting test, 12 topics for 13 tests); other files, card/in-place/no-chunk claims and 7-test list match |
| 57-74 | API endpoints, run selection, artifact names, stale conditions, in-progress rule, headers, failure kinds, links | match code and workflows; live API and HTTP 200/401 confirm links and values |
| 76-93 | Focused suites, tsc, live API proof, browser look, chunks/hidden-omission/bundle-budget proof, no budget edit | 31 tests and tsc 0 match; gates 57 and keeper chunk figures match; dated dev/keeper precache values match pre-bulletproof record; no budget edit in commit |
| 95-101 | Limits: no device install, sign-in wording, untouched scope, no new dependency | break 3 at lines 98-99 (`the page says this` is false); other limits match the commit and code |

**Checks for this findings page.** `npm run audit:docs -- --check`,
`npm run verify:agent-doc-links` and `git diff --check` run on this branch before landing; results
are in the landing report. Only this findings page and the two README rows were added; the source
state page, code, copy, gates, scripts and workflows were not edited.
