SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Failed-branch unmerged report state page fresh-eyes read — 2026-12-17

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

This is a read-only check of
[`docs/agent/state/failed-branch-unmerged-report-2026-12-17.md`](../state/failed-branch-unmerged-report-2026-12-17.md)
on fresh `origin/main` `5bd4c3465f8bf7ef7189088714b8595539c54792` (`5bd4c3465`), fetched on
2026-12-17. All 92 lines (82 non-blank), 6,742 bytes, were read in one pass; no part was skipped.
Every path, file name, count, cron, command, quoted word, state and pointer was checked against the
current tree, the page's creation commit `f55842a7e`, the branch merges and quarantined branches,
landing merge `d45f86992`, the report script, workflow, tests, rule and catalog docs, the `bo` wire
entry, GitHub run `50067545107`, issue #44 and its comment, and live remote refs and crons. The
reusable fresh-eyes read shape in `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md` was read through GitHub
raw (HTTP 200, 11,422 bytes). The source page was not edited; docs only. No code, copy, gate,
script, test or workflow file changed.

**Result: 4 breaks; all 4 fixed in `b2b46e67e`.**

| Lines | What the page says | What the tree shows | Fix in one sentence | Fix status |
| --- | --- | --- | --- | --- |
| 20-21 | The daily cron is `` `47 8 * * * *` `` (six fields across the line wrap). | `.github/workflows/report-failed-branches.yml:24` has `cron: "47 8 * * *"` (five fields), and the same page's Part 2 at line 77 prints `47 8 * * *`; the extra trailing `*` is inside the code span. | Make the Part 1 code span `47 8 * * *` so it matches the workflow and Part 2. | Fixed in `b2b46e67e` — Part 1 now prints the five-field cron `47 8 * * *` matching the workflow and Part 2. |
| 21-23 | "Minute 47 and hour 8 collide with no other schedule: cleanup is `17 */6`, Nightly Upkeep is `17 9`, the Merge Train polls `*/30`, and the weekly jobs are `0 2` Sunday, `0 5` Monday and `0 6` Monday." | No other cron fires at **08:47**, so the slot itself is clean. But the Merge Train's `*/30 * * * *` fires at 08:00 and 08:30, so hour 8 is not free of other runs; and the schedule list misses crons already on the tree at `f54933750` and current main: `53 9 * * *` (`doc-index-check.yml`), `23 2 * * 0` (`weekly-doc-sweep.yml`), `41 2 * * 0` (`orphan-docs-retired-cards.yml`), plus `27 9 * * *` (`owner-register-digest.yml`) on current main. The page's own Part 2 names the three parallel workflows. | Say the 08:47 slot does not collide with another cron, note that the Merge Train runs at :00 and :30 each hour, and list the current schedules (or drop the exhaustive list). | Fixed in `b2b46e67e` — source page now says the 08:47 slot collides with no other cron, notes the Merge Train runs at 08:00 and 08:30, and lists the current schedules (doc-index check, owner-register digest, weekly doc sweep, orphan-docs retired cards, repo-ops, CodeQL, security audit). |
| 41-47 | **Files touched.** The list names the workflow, script, test, structure file, regenerated `src/app/adminWorkflows.ts`, rule and catalog docs, state page, both READMEs and one `bo` wire entry. | The page's creation commit `f55842a7e` also changes **`KNOWLEDGE_BASE.md`**, and landing merge `d45f86992` also carries the rebuilt **`docs/agent/team/wire/INDEX.md`**; the `bo` wire entry itself records `KNOWLEDGE_BASE.md` as added. The other listed paths match the landing diff. | Add `KNOWLEDGE_BASE.md` and the rebuilt `docs/agent/team/wire/INDEX.md` to Files touched. | Fixed in `b2b46e67e` — Files touched now includes `KNOWLEDGE_BASE.md` (regenerated) and the rebuilt `docs/agent/team/wire/INDEX.md`. |
| 48-49, 89-90 | **Next exact step.** Queue the merged tree through the Merge Train and land; then the daily schedule refreshes the comment on issue #44, or a manual `workflow_dispatch` on main runs it at once. **Not done** says the scheduled or manual workflow run on main posts the comment. | The work already landed at merge `d45f86992` (2026-12-17 13:41:09Z, `queue-1797514832170-f549337`, parents `cc71a7bd1` + `f54933750`; `f55842a7e`, `f54933750` and `d45f86992` are ancestors of `origin/main`). Manual run `50067545107` is a `workflow_dispatch` success: created 13:46:49Z on `d45f86992` (`main`), job `154354144166` step 5 `Report Unmerged Failed Branches` ran 13:47:18Z–13:48:32Z, and issue #44 has one `github-actions[bot]` comment (id `7808017319`) at 13:48:32Z with `<!-- failed-branch-unmerged-report -->`, report time `2026-12-17T13:47:19Z`, base `d45f869`, 71 unmerged (56 older than 3 days). The job branch `freebuff/aaa2bb257e276733df65b7c7` still exists on origin at `f54933750`. | Replace the completed next step and the future-tense Not done line with the landing `d45f86992`, run `50067545107` and its issue #44 comment, and note the branch still on origin. | Fixed in `b2b46e67e` — Next exact step is replaced by the landing at `d45f86992`, manual run `50067545107` and its issue #44 comment, and the branch still on origin; Part 2 and Not done now use past tense. |

### What matched

- Page shape and base: 92 lines, 82 non-blank, 6,742 bytes, blob
  `c2b78c9588c25d6107ec5104f96a1fc284e2303b`; last content commit `f54933750` (2026-12-17
  13:40:14Z, merge of `origin/main` `4d92d28c7` into the job branch); page added at `f55842a7e`
  (2026-12-17 12:44:02Z) whose parent is the stated base `e627ac7c9` (2026-12-17 12:25:04Z).
  `e627ac7c9`, `4d92d28c7` and `f54933750` are ancestors of `origin/main`; no plan file in
  `docs/plans` names this branch or job. No Markdown links are used; the only repo name is
  `AskKim/Pedigree` in the untouched-scope sentence.
- Chat, quarantines and branch: the four named `failed-*` refs still exist on origin at
  `c0de5cb`, `d4d033e`, `ef9bc41` and `4be3a95`; their commits are the successive merge commits
  `d4d033e0c`, `ef9bc417a`, `4be3a954a` on the job branch, and `f54933750` merges `4be3a954a` with
  `origin/main` `4d92d28c7`. Part 2's "newest origin/main `4d92d28c7` with `weekly-doc-sweep.yml`,
  `doc-index-check.yml` and `orphan-docs-retired-cards.yml`" matches the tree at `4d92d28c7`: all
  three workflow files exist there.
- What it does: `scripts/report-failed-branches.ts` exports `reportFailedBranches()`,
  `formatUnmergedReport()`, `summariseUnmergedReport()`, `extractFailedGate()`,
  `fetchFailedGate()`, `formatAge()`, `findRollingIssueNumber()`, `REPORT_MARKER`,
  `OLD_BRANCH_HOURS` (72) and `NEEDS_A_CALL_FAILED_BRANCHES`. `freshFetch` fetches
  `origin/<base>` and `refs/heads/failed-*`; `cleanupFailedBranches({ dryRun: true, minAgeHours: 0
  })` reuses the cleanup rule; `summary.unmerged` is the `unlandedCommits > 0` list; age uses the
  tip committer date with the 72-hour threshold; `fetchFailedGate` reads `merge-train`
  failure/error statuses from the GitHub API when repo and token are set; `extractFailedGate`
  handles `verify:*`, `preflight:*`, `gen-preflight`, `rules:load`, `merge conflict`, `npm ci`,
  `git commit`, `post-git-merge.sh`, `auto-claim commit` and `push to main`; the needs-a-call list
  is exactly `failed-1797117143000-baf844964`, `failed-1797117374000-a75228519` and
  `failed-1797117766000-a75228519`; the report lists unmerged branches with age, older-than-3-days
  section, failed gate and notes, and marks none for deletion.
- Where it writes and proof: `findRollingIssueNumber` searches open issues with
  `failed-branch-cleanup in:body`, requires `<!-- failed-branch-cleanup -->`, throws when no marked
  issue exists and returns a number; `defaultPublishReport` only runs `gh issue comment`; nothing
  deletes a branch, pushes to `main`, edits repo files (the temp file is under `os.tmpdir()`) or
  opens a PR. Issue #44 is open, labelled `failed-branch-cleanup`, its body starts with
  `<!-- failed-branch-cleanup -->`, and its single comment is the 2026-12-17T13:48:32Z unmerged
  report from run `50067545107`. Focused test run on the current tree: `npx vitest run
  src/domain/__tests__/reportFailedBranches.test.ts` passed **5 tests**; the cases cover an
  unmerged needs-a-call branch with age, old-branch note and failed gate, a merged branch left
  present and unlisted, the clean one-line body, gate extraction, rolling-issue lookup/refusal and
  the empty-report format.
- Workflow and docs: `.github/workflows/report-failed-branches.yml` is named
  `Failed Branch Unmerged Report`, runs on `workflow_dispatch` and cron `47 8 * * *`, has top-level
  `contents: read`, job `contents: read`, `issues: write`, `statuses: read`,
  `actions/checkout@v7` with `fetch-depth: 0`, `actions/setup-node@v7` with `.nvmrc` and npm
  cache, `npm ci --no-audit --no-fund` and `timeout-minutes: 15`. `HOUSEKEEPING.md` PART 1 and
  PART 2 carry the schedule, reuse, three ids and report-only limits. `.github/README.md`,
  `.github/WORKFLOWS_GUIDE.md`, `docs/WORKFLOW_DEPLOYMENT.md` and `.github/structure.txt` have the
  report rows; `src/app/adminWorkflows.ts` holds the generated workflow entry; `docs/README.md:103`
  and `docs/agent/README.md:68` link the source page; the `bo` wire entry at lines 27-31 records
  this job. The landing diff contains no prompt, scorecard, deploy file, budget, ceiling, keep-off
  list, `AskKim/Pedigree` path or `export/`, `import/`, `upload/` or `old/` file.

### Notes

- The cleanup script's own rolling-issue lookup takes the first open issue matching
  `failed-branch-cleanup in:body` without checking the marker; the report script requires
  `<!-- failed-branch-cleanup -->`. The page's "same search and marker the cleanup script uses" is
  fair for the shared constants; the stricter marker check is the report script's. Not counted.
- The page says the checks are detailed in Part 2, and Part 2 says to see the `bo` wire entry for
  exact commands and results. The wire entry records results (`focused tests 19/19`, `tsc` exit 0,
  `audit:docs` 0 findings and the verify checks) as a summary, not exact command lines, and predates
  the landing merge; no LANDED line was found for this landing. Not counted as a break.
- The local simulated runs quoted on lines 37-40 were not re-run by this read; the focused test
  file passes 5 tests and the live issue #44 comment confirms the report body format. The other
  checks were not re-run either; the standing checks for this findings page are listed in Part 2.
- `owner-register-digest.yml` (`27 9 * * *`) is on current main but not at `f54933750`; it was
  added after this page landed. The other missing schedules were already present at `f54933750`.
- The job branch `freebuff/aaa2bb257e276733df65b7c7` remains on origin at `f54933750` after landing;
  the page does not claim it was deleted, so this is noted only.
- The source page is a 2026-12-17 landing snapshot; `origin/main` has moved on and the remote has
  160 `failed-*` heads now. This drift is noted, not counted.

## PART 2 — FOR AI / DEVELOPERS

**Base.** Fresh `origin/main` `5bd4c3465f8bf7ef7189088714b8595539c54792` (`5bd4c3465`), fetched
2026-12-17. `docs/agent/state/failed-branch-unmerged-report-2026-12-17.md` is 92 lines (82
non-blank), 6,742 bytes, blob `c2b78c9588c25d6107ec5104f96a1fc284e2303b`; last content commit
`f54933750` (2026-12-17 13:40:14Z); first added in `f55842a7e` (2026-12-17 12:44:02Z, parent
`e627ac7c9`). Read-only on the source page; docs only.

**Evidence read.**
- `docs/agent/state/failed-branch-unmerged-report-2026-12-17.md` (92 lines),
  `scripts/report-failed-branches.ts`, `.github/workflows/report-failed-branches.yml`,
  `src/domain/__tests__/reportFailedBranches.test.ts`,
  `src/domain/__tests__/cleanupFailedBranches.test.ts`,
  `scripts/cleanup-failed-branches.ts`, `docs/agent/rules/HOUSEKEEPING.md`,
  `docs/WORKFLOW_DEPLOYMENT.md`, `.github/README.md`, `.github/WORKFLOWS_GUIDE.md`,
  `.github/structure.txt`, `src/app/adminWorkflows.ts`,
  `docs/agent/team/wire/bo.md`, `docs/agent/team/wire/INDEX.md`, `docs/README.md`,
  `docs/agent/README.md`, `docs/agent/team/LANDED.md`.
- Commits `f55842a7e`, `d4d033e0c`, `ef9bc417a`, `4be3a954a`, `f54933750`, `4d92d28c7`,
  `e627ac7c9`, `d45f86992`; GitHub API report workflow runs, run `50067545107` and its job
  `154354144166`, issue #44 and its comments.

**Probes run.**
- `git fetch origin 'refs/heads/main:refs/remotes/origin/main'`; base
  `5bd4c3465f8bf7ef7189088714b8595539c54792`; page `wc -l -c`, `awk 'NF'` and `git hash-object`
  gave 92 lines, 82 non-blank, 6,742 bytes, `c2b78c9588c25d6107ec5104f96a1fc284e2303b`;
  `git log -- docs/agent/state/failed-branch-unmerged-report-2026-12-17.md` gave `f54933750`,
  `4be3a954a`, `ef9bc417a`, `d4d033e0c`, `f55842a7e`.
- Work-shape fetch: `https://raw.githubusercontent.com/AskKim/buffy/main/agent/IDLE_WORK_SHAPES.md`
  HTTP 200, 11,422 bytes (earlier in this chat).
- `git show --name-only --format='' f55842a7e` (13 files); `git show --stat d45f86992` (15 files);
  `git log -1` for `f55842a7e`, `f54933750`, `d45f86992`, `4d92d28c7`, `e627ac7c9`;
  `git merge-base --is-ancestor` for `e627ac7c9`/`4d92d28c7`/`f54933750`/`f55842a7e` and
  `origin/main`; `git grep -h 'cron:' f54933750 -- .github/workflows` (10 crons) and on
  `origin/main` (11 crons); `git ls-tree --name-only 4d92d28c7:.github/workflows` for the three
  parallel workflows; `git show d45f86992:.github/workflows/report-failed-branches.yml`.
- `git ls-remote --heads origin` for the four failed refs (all present), the job branch (present at
  `f54933750`) and `failed-*` count (160). `git log` for the quarantine merge commits
  `d4d033e0c`, `ef9bc417a`, `4be3a954a`; landing `d45f86992` parents `cc71a7bd1` + `f54933750`.
- `npx vitest run src/domain/__tests__/reportFailedBranches.test.ts`: 5 tests passed.
- GitHub API: report workflow runs total 1; run `50067545107` `workflow_dispatch`, success,
  created/started 2026-12-17T13:46:49Z, head `d45f86992`, branch `main`; job `154354144166`
  success 13:46:54Z–13:48:35Z, step 5 `Report Unmerged Failed Branches` 13:47:18Z–13:48:32Z.
  Issue #44 open, label `failed-branch-cleanup`, created 2026-12-16T18:15:45Z, updated
  2026-12-17T22:12:18Z, body starts with `<!-- failed-branch-cleanup -->`, comments 1; comment
  `7808017319` by `github-actions[bot]` at 2026-12-17T13:48:32Z starts
  `<!-- failed-branch-unmerged-report -->`, header `2026-12-17T13:47:19Z`, base `origin/main` at
  `d45f869`, 71 unmerged, 56 older than 3 days, needs-a-call list of the three ids. Source page's
  Part 1 `47 8 * * * *` confirmed by `sed -n '20,21p' | cat -A`; workflow and Part 2 line 77 show
  `47 8 * * *`.
- Standing checks on this findings branch: `npm run audit:docs -- --check`,
  `npm run verify:agent-doc-links`, `git diff --check`; results are in the landing report.

**Coverage.**

| Lines | Checked | Result |
| --- | --- | --- |
| 1-17 | Title, Last-Edited, job branch, base, quarantines, merges, no plan claim | page counts/blob match; base and four failed refs match; `4d92d28c7` merge and branch parentage match |
| 18-23 | Added workflow/script/test, daily cron, schedule collision list | workflow/script/test exist; Part 1 cron has an extra `*` → break 1; hour-8/Merge-Train and current-schedule list claim incomplete → break 2 |
| 24-40 | Fresh fetch, reused cleanup rule, unmerged list, age, failed gate, needs-a-call list, comment-only writes, proof | script matches all checked behavior; issue #44 comment matches; focused test 5 passes; simulated runs not re-run (noted) |
| 41-47 | Files touched and untouched scope | commit/landing diff shows two omissions → break 3; no prompt/scorecard/deploy/budget/ceiling/keep-off/Pedigree/export/import/upload/old file |
| 48-49 | Next exact step | already landed at `d45f86992` and run `50067545107` posted the issue #44 comment → break 4 |
| 51-61 | Part 2 branch, merge `4d92d28c7`, quarantines, wire handling, regenerated docs | branch/merges/quarantine merge chain and three parallel workflows match; wire entry and INDEX in landing diff |
| 63-75 | Exports, fresh fetch, cleanup reuse, unlanded filter, gate lookup, rolling issue finder and refusal | all exports and behaviors match; marker difference with cleanup script noted |
| 76-84 | Workflow triggers, permissions, actions, timeout, rule note, catalog docs, generated adminWorkflows | workflow file and catalog/rule docs match |
| 85-87 | Test cases | 5 tests pass and cover the listed cases |
| 88-92 | Not done, issue comment pointer, Checks pointer | issue #44 now has the one run comment → break 4 includes the future-tense Not done line; bo wire entry summary noted |

**Checks for this findings page.** `npm run audit:docs -- --check`,
`npm run verify:agent-doc-links` and `git diff --check` run on this branch before landing; results
are in the landing report. The read changed no source page, code, copy, gate, script, test or
workflow. The next job this reveals is the fix round for these four source-page breaks.
