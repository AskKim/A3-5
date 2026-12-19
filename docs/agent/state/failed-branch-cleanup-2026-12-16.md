SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — automatic `failed-*` branch cleanup (2026-12-16)

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

- **Chat and plan.** One job on branch `freebuff/7fd5b3f8083411404cfe1ee0`, based on fresh
  `origin/main` `ea6e931f7fde2f4716599f0cc88b427c67dd8880`. No plan file or claim owns this job.
- **Kim's decision.** Kim chose **option 2** from
  `QUARANTINE_BRANCH_PILE_2026-12-16.md` — retired 2026-12-18; see docs/agent/state/quarantine-branch-pile-2026-12-16.md:
  delete the merged `failed-*` branches only, keep the unique-work branches, and make the cleanup
  automatic. On 2026-12-16 Kim refined the rule: delete a `failed-*` branch when all of its changes
  are already on current `origin/main`, including a branch whose changes reached main in another
  form (a patch-equivalent or merge-only branch whose `git cherry` shows no `+` line). Keep any
  branch with a `+` line, any change not on main, any fetch or ref error, the two named branches,
  and any branch inside the grace period. The owner-register row `decision-quarantine-branch-pile`
  was removed from the open queue because the register keeps only unfinished work. The findings
  page keeps the facts and records the decision and refinement.
- **What changed.** `.github/workflows/cleanup-failed-branches.yml` now runs on a schedule
  (`17 */6 * * *`) and by manual dispatch, calling `scripts/cleanup-failed-branches.ts`. A branch is
  deleted only after a fresh fetch proves all its changes are already on current `origin/main`:
  `git cherry origin/main <branch>` shows zero `+` lines (the branch may be an ancestor, a
  patch-equivalent, or a merge-only branch whose content is on main), and the tip is older than
  the grace period (default 24 hours). `git merge-base --is-ancestor` still records whether the tip
  is an ancestor for the report. The two named branches
  (`failed-1797174786868-2df7169`, `failed-1797425408934-022acf1`), every branch with a `+` line,
  every branch with any fetch, ref, cherry or push error, and every other prefix (`main`,
  `release`, `backup/*`, `queue-*`) are kept. The rule pages now say delete only when all changes
  are on current `origin/main` (including patch-equivalent and merge-only), and keep on any doubt.
- **Report.** Each real run prints a short summary (deleted, kept because unmerged, kept for another
  reason, listing the unmerged branches), writes it to the step summary, and updates ONE rolling
  GitHub issue labelled `failed-branch-cleanup` (marker `<!-- failed-branch-cleanup -->`) instead of
  opening a new issue each run. A dry run reports only and changes no branch or issue.
- **Existing pile.** On the first real dispatch (`workflow_dispatch`, `dry_run=false`,
  `min_age_hours=0`, workflow run `49867469995`, 2026-12-16T18:06:15Z) the cleanup workflow deleted
  294 merged `failed-*` branches and kept 72 unmerged ones, listed on issue #44. The two named
  branches remained. Nothing was deleted by hand. The six merge-only branches from the findings
  page stayed because the old rule kept every non-ancestor; after the refinement all six were
  checked again: each still existed, none was an ancestor of `origin/main`, and each had zero `+`
  lines in `git cherry`, so all their changes were already on `main`. The updated workflow deleted
  them on a later real run.
- **Files touched.** `scripts/cleanup-failed-branches.ts`,
  `src/domain/__tests__/cleanupFailedBranches.test.ts`,
  `.github/workflows/cleanup-failed-branches.yml`, `.github/workflows/nightly-upkeep.yml` (comment
  only), `src/domain/humanAttentionRegister.ts` (finished row removed),
  `docs/agent/rules/LANDING.md`, `docs/agent/rules/START_FAST.md`,
  `docs/agent/rules/START_AS_A_NEW_ASSISTANT.md`, `docs/agent/team/README.md`,
  `docs/agent/team/LANDED.md`, `docs/agent/findings/QUARANTINE_BRANCH_PILE_2026-12-16.md`,
  `docs/agent/state/quarantine-branch-pile-2026-12-16.md`,
  `docs/agent/state/landing-idle-docs.md`, this page, `docs/README.md`, `docs/agent/README.md`,
  `AskKim/buffy` `WORKFLOW_DEPLOYMENT.md`, `.github/README.md`, `.github/WORKFLOWS_GUIDE.md`,
  `KNOWLEDGE_BASE.md` and `src/app/adminWorkflows.ts` (both regenerated), and the `bo` wire entry
  with the rebuilt `docs/agent/team/wire/INDEX.md`. No prompt, scorecard, deploy file, budget,
  ceiling, keep-off list, `AskKim/Pedigree` path or four working folder was touched.
- **Landing and pile after landing.** The work landed through the Merge Train at `306fea05a`
  (2026-12-16 19:06:51Z, queue `queue-1797447978791-54aa5b6`), which merges `8b1c90093` and this
  page into `origin/main`; branch `freebuff/7fd5b3f8083411404cfe1ee0` is gone. Later cleanup runs
  (dispatch `49880927852` at 19:10:02Z on `306fea05a`, then the scheduled runs on 2026-12-17)
  deleted the six merge-only branches from the findings page. Both named branches remain on
  `origin` and are still hard-kept. At 2026-12-17 22:53Z `origin` had 158 `failed-*` heads;
  issue #44's latest report (2026-12-17T22:10:52Z) showed 3 deleted, 80 kept unmerged and 74 kept
  for another reason. The three needs-a-call branches named on 2026-12-17 still wait on a person;
  no branch was deleted by hand.

## PART 2 — FOR AI / DEVELOPERS

**Branch.** `freebuff/7fd5b3f8083411404cfe1ee0` from fresh `origin/main` `ea6e931f7`.

**Done.**

- Added `scripts/cleanup-failed-branches.ts` with exported `cleanupFailedBranches()`,
  `formatCleanupReport()` and `summariseCleanup()`, following `scripts/merge-train.ts` structure.
  It lists only remote heads matching `failed-` with no slash, refreshes `origin/<base>` and each
  branch before inspection, records `git merge-base --is-ancestor <tip> origin/<base>` for ancestry
  in the report, and requires `git cherry origin/<base> origin/<branch>` to succeed with zero `+`
  lines (all changes on current `origin/main`; the tip may be an ancestor, a patch-equivalent, or a
  merge-only branch whose content is on main). It enforces `minAgeHours`, hard-keeps
  `PROTECTED_FAILED_BRANCHES`, deletes with `--force-with-lease` for the checked tip, and keeps on
  every fetch/ref/cherry/push error.
- Changed `.github/workflows/cleanup-failed-branches.yml` to scheduled real cleanup plus manual
  dispatch (manual `dry_run` default `true`), with `contents: write` and `issues: write`.
- Reporting: `GITHUB_STEP_SUMMARY` plus one rolling issue `failed-branch-cleanup` with marker
  `<!-- failed-branch-cleanup -->`, edited in place when open.
- Added 9 tests `src/domain/__tests__/cleanupFailedBranches.test.ts` against temporary bare
  `origin` repos: merged deleted, a merge-only branch whose changes are all on main deleted,
  merge-only with an unlanded line kept, unmerged kept and listed, unique patch kept, two named
  branches kept even when merged, dry run deletes nothing, grace period keeps, unreadable remote
  keeps all, other prefixes untouched.
- Updated the old never-delete rule in `LANDING.md`, `START_FAST.md`,
  `START_AS_A_NEW_ASSISTANT.md`, `team/README.md`, `LANDED.md` and the dated
  `landing-idle-docs.md`; updated workflow descriptions in `WORKFLOW_DEPLOYMENT.md`,
  `.github/README.md` and `.github/WORKFLOWS_GUIDE.md`.
- Removed the finished owner-register row `decision-quarantine-branch-pile` (open-only register
  format); recorded Kim's option-2 decision in the findings page.
- Added one `bo` wire entry and this state page with README rows.

**Not done.** No branch was deleted, renamed or pruned by hand. The existing pile was cleaned only
by the repository cleanup workflow (starting with run `49867469995`, then later dispatch and
scheduled runs). No prompt, scorecard, deploy file, budget, ceiling, keep-off list,
`AskKim/Pedigree` file or the four working folders changed.

**Checks.** Required checks on this branch tree: see the `bo` wire entry and the landing line for
each result.
