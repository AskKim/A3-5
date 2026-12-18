SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Failed-branch cleanup state page fresh-eyes read — 2026-12-17

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

This is a read-only check of
[`docs/agent/state/failed-branch-cleanup-2026-12-16.md`](../state/failed-branch-cleanup-2026-12-16.md)
on fresh `origin/main` `62160b1adc6fcc12681999f92c2d91312c6211b7` (`62160b1ad`), fetched on
2026-12-17. All 98 lines (88 non-blank), 7,190 bytes, were read in one pass; no part was skipped.
Every path, file name, count, command, timestamp, quoted word, state and pointer was checked against
the current tree, the creation and refinement commits (`7df41c982`, `8b1c90093`), landing merge
`306fea05a`, the cleanup script, workflow, tests, rule pages, findings and state pages, the `bo`
wire entry, GitHub API run/job/issue records and live remote `failed-*` heads. The reusable
fresh-eyes read shape in `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md` was read through GitHub raw
(HTTP 200, 11,422 bytes). The source page was not edited; docs only. No code, copy, gate, script,
test or workflow file changed.

**Result: 4 breaks; all 4 fixed in `4a09b2fdb`.**

| Lines | What the page says | What the tree shows | Fix in one sentence | Fix status |
| --- | --- | --- | --- | --- |
| 37-38 | The first real dispatch was workflow run `49867469995` at `2026-12-16T18:06:46Z`. | GitHub run `49867469995` is `workflow_dispatch` on `main` `92bd74f37`, created and started at **2026-12-16T18:06:15Z** and completed 18:15:50Z; `18:06:46Z` is the start time of job step 5, `Audit and Clean Failed Branches` (18:06:46Z–18:15:46Z; issue #44 was created 18:15:45Z). | Cite the run's created time 18:06:15Z, or say 18:06:46Z is the cleanup step start. | Fixed in `4a09b2fdb` — source page now cites the run's created time `2026-12-16T18:06:15Z`. |
| 45-56 | **Files touched.** The list names the script, test, workflow, nightly comment, register, rules, findings, state pages, READMEs, workflow docs and the `bo` wire entry. | Commit `7df41c982` touched 23 files and `8b1c90093` touched 19 files; the list omits **`KNOWLEDGE_BASE.md`** and **`src/app/adminWorkflows.ts`** (touched in both commits) and the regenerated **`docs/agent/team/wire/INDEX.md`** (touched in `7df41c982`). The `bo` wire entry itself records regenerating `KNOWLEDGE_BASE.md` and `src/app/adminWorkflows.ts`. | Add `KNOWLEDGE_BASE.md`, `src/app/adminWorkflows.ts` and the rebuilt wire `INDEX.md` to the Files touched list. | Fixed in `4a09b2fdb` — Files touched now includes `KNOWLEDGE_BASE.md`, `src/app/adminWorkflows.ts` and the rebuilt `docs/agent/team/wire/INDEX.md`. |
| 57-59 | **Next exact step.** Merge fresh `origin/main` before queueing and land through the Merge Train on a green main, then dispatch the cleanup workflow with `dry_run=false` so it deletes the six merge-only branches. | The work already landed at merge `306fea05a` (2026-12-16 19:06:51Z, `queue-1797447978791-54aa5b6`; its second parent `54aa5b69a` carries the page blob `9fe277f88` and `8b1c90093` is an ancestor of `origin/main`), the job branch `freebuff/7fd5b3f8083411404cfe1ee0` is gone from origin, all six merge-only branch names are gone from origin, and cleanup has run again (dispatch `49880927852` at 19:10:02Z on `306fea05a`; scheduled runs 00:12:53Z, 06:01:43Z, 13:16:31Z and 22:10:19Z on 2026-12-17; issue #44 updated 22:12:18Z with 3 deleted, 80 kept unmerged, 74 kept for another reason; 153 `failed-*` heads remain). | Record the landing `306fea05a` and the cleanup runs that removed the six merge-only branches, and replace the completed next step with the remaining pile state. | Fixed in `4a09b2fdb` — Next exact step is replaced by the landing at `306fea05a`, the later cleanup runs that deleted the six merge-only branches, the named and needs-a-call branches, and the 158-head 2026-12-17 pile snapshot; the existing-pile sentence now uses past tense. |
| 80-84 | The added tests cover a "patch-equivalent/merge-only whose changes are all on main deleted" case. | `src/domain/__tests__/cleanupFailedBranches.test.ts` has 9 tests; the deletion test is `deletes a merge-only failed-* branch whose changes are all already on main`, built from a true merge-only branch (a merge whose other parent is on main), and `8b1c90093` replaced the earlier patch-equivalent test (`same change, different commit`) with it. No standalone patch-equivalent test exists, though the test file header and the test's own reason check still say "patch-equivalent or merge-only". All other listed cases exist (other prefixes untouched is in the first test). | Say the deletion test is merge-only, or add a patch-equivalent test; do not claim a patch-equivalent test that is absent. | Fixed in `4a09b2fdb` — Part 2 now says 9 tests and names a merge-only branch whose changes are all on main, with no patch-equivalent test claim. |

### What matched

- Page shape and base: 98 lines, 88 non-blank, 7,190 bytes, blob
  `9fe277f88ef56364ed9a86be8dd2639e247ce06f`; last content commit `8b1c90093` (2026-12-16
  18:42:28Z); base `ea6e931f7fde2f4716599f0cc88b427c67dd8880` is an ancestor of `7df41c982`. The
  one Markdown link, to `../findings/QUARANTINE_BRANCH_PILE_2026-12-16.md`, exists; no bridge-repo
  name appears.
- Kim's decision and the register: `QUARANTINE_BRANCH_PILE_2026-12-16.md` records option 2 and the
  later refinement, and `decision-quarantine-branch-pile` is absent from
  `src/domain/humanAttentionRegister.ts`, whose header says the queue is open-only; the findings
  page keeps the facts and the decision. `LANDING.md`, `START_FAST.md`,
  `START_AS_A_NEW_ASSISTANT.md`, `team/README.md`, `LANDED.md` and `landing-idle-docs.md` carry the
  refined delete-only-when-all-changes-are-on-main rule and the keep list.
- Script and workflow: `.github/workflows/cleanup-failed-branches.yml` runs on cron `17 */6 * * *`
  and `workflow_dispatch` (manual `dry_run` default `true`, `min_age_hours` default 24; schedule
  forces `DRY_RUN=false`, `MIN_AGE_HOURS=24`), calls `scripts/cleanup-failed-branches.ts`, and has
  top-level `contents: read` with job `contents: write` and `issues: write`.
  `scripts/cleanup-failed-branches.ts` exports `cleanupFailedBranches`, `formatCleanupReport` and
  `summariseCleanup`; it lists only slash-free `failed-*` heads, fetches the base and each branch
  fresh, computes `git merge-base --is-ancestor` and `git cherry` with zero `+` lines required,
  defaults `minAgeHours` to 24, hard-keeps `PROTECTED_FAILED_BRANCHES` (the two named branches),
  deletes with `--force-with-lease` for the checked tip, keeps on every fetch/ref/cherry/push error,
  and dry run neither deletes nor publishes. Other prefixes are never candidates.
- Focused test on the current tree: `npx vitest run
  src/domain/__tests__/cleanupFailedBranches.test.ts` passed **9 tests**; the test count and the
  other listed case names match, with the patch-equivalent gap in break 4. The test file uses
  temporary bare `origin` plus worktree repos and never touches GitHub.
- Pile, runs and issue: GitHub API lists 11 runs of the cleanup workflow. Run `49867469995` is
  `workflow_dispatch`, conclusion `success`, on `main` `92bd74f37`, job `153668430151` succeeded;
  issue #44 is open, labelled `failed-branch-cleanup`, begins with `<!-- failed-branch-cleanup -->`,
  was created 2026-12-16T18:15:45Z and has one comment (the 2026-12-17 unmerged report). The latest
  run `50169816801` is a scheduled success at 2026-12-17T22:10:19Z; issue #44 was updated
  22:12:18Z with `Deleted: 3`, `Kept because unmerged: 80`, `Kept for another reason: 74`. Both
  named branches still exist on origin; the six merge-only branch names from the findings page are
  all absent from origin, consistent with the updated workflow deleting them on later real runs.
  One old merge-only tip still in the local object store (`b9b4c79`) is not an ancestor of
  `origin/main` and has zero `+` lines in `git cherry`.
- Landing and later work: `8b1c90093` is an ancestor of `origin/main`; landing merge `306fea05a`
  (2026-12-16 19:06:51Z) merges `queue-1797447978791-54aa5b6` and contains the page blob
  `9fe277f88`; the job branch is absent from origin; dispatch `49880927852` (19:10:02Z) ran on
  `306fea05a`. Later jobs rescued the two named branches in `7eb517ed3c` (the cleanup script still
  hard-keeps them), added the unmerged-report workflow and script on 2026-12-17, and named three
  needs-a-call branches; these are later history, not source-page claims.
- Other commits and docs: `7df41c982` changed `.github/workflows/nightly-upkeep.yml` by comment only;
  `8b1c90093` changed no nightly workflow. Both commits contain no prompt, scorecard, deploy file,
  budget, ceiling, keep-off list, `AskKim/Pedigree` path or four-working-folder file. The `bo` wire
  entry and both README rows exist, and the workflow descriptions in `docs/WORKFLOW_DEPLOYMENT.md`,
  `.github/README.md` and `.github/WORKFLOWS_GUIDE.md` match the scheduled/manual cleanup.

### Notes

- The rolling-issue lookup in `defaultPublishReport` runs
  `gh issue list --state open --search 'failed-branch-cleanup in:body' --jq '.[0].number // empty'`
  and edits the first open match; it does not filter by label or check the marker. Label and marker
  are applied when a new issue is opened. Issue #44 is labelled and marked today, so the page's
  description holds in practice; the later unmerged-report script requires the marker separately.
  Not counted as a break.
- The rendered cleanup report has no ancestry column: the script stores `ancestor` in each item
  result and uses it in reason text ("not an ancestor of origin/main"; "fully merged" versus
  "patch-equivalent or merge-only"), while other kept reasons do not mention ancestry. The claim
  that `git merge-base --is-ancestor` records ancestry for the report is true at the summary/result
  level, so it is noted, not counted.
- The `bo` wire entry added in `7df41c982` still describes the pre-refinement ancestor-only rule and
  records the focused test run as 8/8, before `8b1c90093` added the ninth test; the landing line in
  `LANDED.md` describes the merged result. The source page points to both for check results; this is
  outside the source page's own claims and is noted only.
- The 294 deleted and 72 kept-unmerged counts and the original issue #44 body could not be
  independently re-read: the issue body is rolling and was overwritten by later runs, and the run
  logs endpoint returns HTTP 403 for an unauthenticated caller. They match the findings page and
  the state page's snapshot.
- The source page is a 2026-12-16 snapshot: current `origin/main` has 153 `failed-*` heads, the six
  merge-only branches are gone, issue #44 now reports the 2026-12-17 run, and the two named
  branches remain on origin even though their work landed in `7eb517ed3c`. This drift is noted, not
  counted.
- The check results the source page points to are not quoted on the page itself; `LANDED.md` and
  the `bo` wire entry carry the check lists. The commit messages end with the Codebuff footer.

## PART 2 — FOR AI / DEVELOPERS

**Base.** Fresh `origin/main` `62160b1adc6fcc12681999f92c2d91312c6211b7` (`62160b1ad`), fetched
2026-12-17. `docs/agent/state/failed-branch-cleanup-2026-12-16.md` is 98 lines (88 non-blank),
7,190 bytes, blob `9fe277f88ef56364ed9a86be8dd2639e247ce06f`; last content commit `8b1c90093`
(2026-12-16 18:42:28Z). Read-only on the source page; docs only.

**Evidence read.**
- `docs/agent/state/failed-branch-cleanup-2026-12-16.md` (98 lines),
  `docs/agent/findings/QUARANTINE_BRANCH_PILE_2026-12-16.md`,
  `docs/agent/state/failed-branch-rescue-2026-12-16.md`,
  `docs/agent/state/failed-branch-unmerged-report-2026-12-17.md`,
  `docs/agent/rules/LANDING.md`, `docs/agent/rules/START_FAST.md`,
  `docs/agent/rules/START_AS_A_NEW_ASSISTANT.md`, `docs/agent/team/README.md`,
  `docs/agent/team/LANDED.md`, `docs/agent/state/landing-idle-docs.md`,
  `docs/README.md`, `docs/agent/README.md`, `docs/agent/team/wire/bo.md`,
  `docs/agent/team/wire/INDEX.md`, `docs/WORKFLOW_DEPLOYMENT.md`, `.github/README.md`,
  `.github/WORKFLOWS_GUIDE.md`.
- `scripts/cleanup-failed-branches.ts`, `.github/workflows/cleanup-failed-branches.yml`,
  `.github/workflows/nightly-upkeep.yml`, `src/domain/__tests__/cleanupFailedBranches.test.ts`,
  `src/domain/humanAttentionRegister.ts`; commits `7df41c982`, `8b1c90093`, `306fea05a`,
  `54aa5b69a`, `b569daae3`, `e65d743c3`; GitHub API runs `49867469995`, `49880927852`, their
  jobs, all 11 cleanup runs, issue #44 and its comments.

**Probes run.**
- `git fetch origin main`; base `62160b1adc6fcc12681999f92c2d91312c6211b7`; page `wc -l -c` and
  `git hash-object`; `git log -1 --format='%H %ci %s' -- docs/agent/state/failed-branch-cleanup-2026-12-16.md`
  gave `8b1c9009344a4f53eb741761a9b11c241cce7d6f 2026-12-16 18:42:28 +0000`.
- Work-shape fetch: `https://raw.githubusercontent.com/AskKim/buffy/main/agent/IDLE_WORK_SHAPES.md`
  HTTP 200, 11,422 bytes (earlier in this work order).
- `git show --name-only --format='' 7df41c982` (23 files) and `8b1c90093` (19 files);
  `git show 7df41c982 -- .github/workflows/nightly-upkeep.yml` comment-only; `git show 7df41c982`
  for `bo.md`, `INDEX.md`, `LANDED.md`; `git show 8b1c90093 -- src/domain/__tests__/cleanupFailedBranches.test.ts`;
  `grep -n 'decision-quarantine-branch-pile' src/domain/humanAttentionRegister.ts` absent.
- `git merge-base --is-ancestor 8b1c90093 origin/main` exit 0; `git log --ancestry-path --merges
  8b1c90093..origin/main`; `git show 306fea05a:docs/agent/state/failed-branch-cleanup-2026-12-16.md
  | git hash-object --stdin` gave `9fe277f88ef56364ed9a86be8dd2639e247ce06f`.
- `git ls-remote --heads origin`: `freebuff/7fd5b3f8083411404cfe1ee0` count 0; both named branches
  present; all six merge-only names absent; 153 `failed-*` heads. `git cat-file -t b9b4c79` commit;
  `git merge-base --is-ancestor b9b4c79 origin/main` exit 1; `git cherry origin/main b9b4c79` zero
  `+` lines; the other five old tips are absent from the local object store.
- `npx vitest run src/domain/__tests__/cleanupFailedBranches.test.ts`: 9 tests passed; the file
  defines 9 `it(` cases.
- GitHub API: run `49867469995` `workflow_dispatch`, success, created/started
  2026-12-16T18:06:15Z, completed 18:15:50Z, head `92bd74f37`; job `153668430151` started
  18:06:20Z, step 5 `Audit and Clean Failed Branches` 18:06:46Z–18:15:46Z. Run `49880927852`
  `workflow_dispatch`, success, created 2026-12-16T19:10:02Z, head `306fea05a`. Runs list: 11
  total; latest `50169816801` scheduled success 2026-12-17T22:10:19Z; scheduled runs 2026-12-17 at
  00:12:53Z, 06:01:43Z, 13:16:31Z and 22:10:19Z. Issue #44 open, labels `['failed-branch-cleanup']`,
  created 2026-12-16T18:15:45Z, updated 2026-12-17T22:12:18Z, body begins with the marker, latest
  report header `2026-12-17T22:10:52Z` with deleted 3 / unmerged 80 / other 74; one comment
  `2026-12-17T13:48:32Z`. Run and job log download returned HTTP 403 (`Must have admin rights to
  Repository.`).
- Standing checks on this findings branch: `npm run audit:docs -- --check`,
  `npm run verify:agent-doc-links`, `git diff --check`; results are in the landing report.

**Coverage.**

| Lines | Checked | Result |
| --- | --- | --- |
| 1-16 | Title, Last-Edited, job branch, base commit, no plan claim | page counts/blob match; base and job branch match history; job branch now deleted after landing |
| 17-21 | Kim option 2, refinement, register removal, findings record | findings page and rules match; register row absent; open-only comment matches |
| 22-32 | Schedule, manual dispatch, cherry rule, ancestor record, protected branches, errors, prefixes, rule pages | workflow and script match; rule pages match; ancestry recorded in item results/reason text (noted); no other false claim |
| 33-36 | Report summary, step summary, one rolling issue with label/marker, dry run | issue #44 is labelled and marked; lookup uses broad body search (noted); dry run deletes/publishes nothing |
| 37-44 | First run, 294/72, issue #44, named branches, six merge-only branches | run ID/inputs and issue #44 match; run timestamp 18:06:46Z is step start, not run created time → break 1; 294/72 not independently readable (logs 403, issue rolling); six merge-only now absent |
| 45-56 | Files touched and untouched scope | commit file lists show three omissions → break 2; no prompt/scorecard/deploy/budget/ceiling/keep-off/Pedigree/working-folder file touched |
| 57-59 | Next exact step | already landed at `306fea05a`, job branch gone, six merge-only gone, cleanup ran again → break 3 |
| 61-78 | Branch, exported functions, script behavior, workflow permissions, report issue | branch/script/workflow/report match; job-level `contents: write` and `issues: write` present under top-level `contents: read` |
| 79-84 | Test cases | 9 tests pass and most cases match; no standalone patch-equivalent test exists, only merge-only deletion → break 4 |
| 85-98 | Rule/workflow docs, register, wire entry, READMEs, Not done, Checks | listed docs changed; register row removed; wire entry and README rows exist; `bo` wire entry is pre-refinement and 8/8 (noted); landing line and wire entry carry check lists |

**Checks for this findings page.** `npm run audit:docs -- --check`,
`npm run verify:agent-doc-links` and `git diff --check` run on this branch before landing; results
are in the landing report. The read changed no source page, code, copy, gate, script, test or
workflow. The next job this reveals is the fix round for these four source-page breaks.
