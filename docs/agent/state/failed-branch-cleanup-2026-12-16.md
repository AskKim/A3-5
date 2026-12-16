SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — automatic `failed-*` branch cleanup (2026-12-16)

**Last-Edited Timestamp:** 2026-12-16

## PART 1 — FOR HUMANS

- **Chat and plan.** One job on branch `freebuff/7fd5b3f8083411404cfe1ee0`, based on fresh
  `origin/main` `ea6e931f7fde2f4716599f0cc88b427c67dd8880`. No plan file or claim owns this job.
- **Kim's decision.** Kim chose **option 2** from
  [`../findings/QUARANTINE_BRANCH_PILE_2026-12-16.md`](../findings/QUARANTINE_BRANCH_PILE_2026-12-16.md):
  delete the merged `failed-*` branches only, keep the unique-work and merge-only branches, and
  make the cleanup automatic. The owner-register row `decision-quarantine-branch-pile` was removed
  from the open queue because the register keeps only unfinished work. The findings page keeps the
  facts and now records the decision.
- **What changed.** `.github/workflows/cleanup-failed-branches.yml` now runs on a schedule
  (`17 */6 * * *`) and by manual dispatch, calling `scripts/cleanup-failed-branches.ts`. A branch is
  deleted only after a fresh fetch proves its tip an ancestor of current `origin/main`
  (`git merge-base --is-ancestor`) and `git cherry` shows zero unlanded patches, and it is older
  than the grace period (default 24 hours). The two named branches
  (`failed-1797174786868-2df7169`, `failed-1797425408934-022acf1`), every unique-work or merge-only
  branch, every branch with any doubt, and every other prefix (`main`, `release`, `backup/*`,
  `queue-*`) are kept. The rule pages that said never delete a `failed-*` branch now say delete only
  a branch proved fully merged into current `origin/main`, and keep all others.
- **Report.** Each real run prints a short summary (deleted, kept because unmerged, kept for another
  reason, listing the unmerged branches), writes it to the step summary, and updates ONE rolling
  GitHub issue labelled `failed-branch-cleanup` (marker `<!-- failed-branch-cleanup -->`) instead of
  opening a new issue each run. A dry run reports only and changes no branch or issue.
- **Existing pile.** Nothing was deleted by hand in this job. The existing merged branches are left
  to the cleanup workflow itself: a manual dispatch with `dry_run=false` runs the same script, or
  the next scheduled run does.
- **Files touched.** `scripts/cleanup-failed-branches.ts`,
  `src/domain/__tests__/cleanupFailedBranches.test.ts`,
  `.github/workflows/cleanup-failed-branches.yml`, `.github/workflows/nightly-upkeep.yml` (comment
  only), `src/domain/humanAttentionRegister.ts` (finished row removed),
  `docs/agent/rules/LANDING.md`, `docs/agent/rules/START_FAST.md`,
  `docs/agent/rules/START_AS_A_NEW_ASSISTANT.md`, `docs/agent/team/README.md`,
  `docs/agent/team/LANDED.md`, `docs/agent/findings/QUARANTINE_BRANCH_PILE_2026-12-16.md`,
  `docs/agent/state/quarantine-branch-pile-2026-12-16.md`,
  `docs/agent/state/landing-idle-docs.md`, this page, `docs/README.md`, `docs/agent/README.md`,
  `docs/WORKFLOW_DEPLOYMENT.md`, `.github/README.md`, `.github/WORKFLOWS_GUIDE.md` and the `bo` wire
  entry. No prompt, scorecard, deploy file, budget, ceiling, keep-off list, `AskKim/Pedigree` path or
  four working folder was touched.
- **Next exact step.** Merge fresh `origin/main` before queueing; land through the Merge Train when
  the newest `main` tip's checks are green, then let the cleanup workflow handle the existing pile.

## PART 2 — FOR AI / DEVELOPERS

**Branch.** `freebuff/7fd5b3f8083411404cfe1ee0` from fresh `origin/main` `ea6e931f7`.

**Done.**

- Added `scripts/cleanup-failed-branches.ts` with exported `cleanupFailedBranches()`,
  `formatCleanupReport()` and `summariseCleanup()`, following `scripts/merge-train.ts` structure.
  It lists only remote heads matching `failed-` with no slash, refreshes `origin/<base>` and each
  branch before inspection, checks `git merge-base --is-ancestor <tip> origin/<base>` and
  `git cherry origin/<base> origin/<branch>` (zero `+` lines), enforces `minAgeHours`, hard-keeps
  `PROTECTED_FAILED_BRANCHES`, deletes with `--force-with-lease` for the checked tip, and keeps on
  every fetch/ref/cherry/push error.
- Changed `.github/workflows/cleanup-failed-branches.yml` to scheduled real cleanup plus manual
  dispatch (manual `dry_run` default `true`), with `contents: write` and `issues: write`.
- Reporting: `GITHUB_STEP_SUMMARY` plus one rolling issue `failed-branch-cleanup` with marker
  `<!-- failed-branch-cleanup -->`, edited in place when open.
- Added tests `src/domain/__tests__/cleanupFailedBranches.test.ts` against temporary bare `origin`
  repos: merged deleted, unmerged kept and listed, unique patch kept, merge-only kept, two named
  branches kept even when merged, dry run deletes nothing, grace period keeps, unreadable remote
  keeps all, other prefixes untouched.
- Updated the old never-delete rule in `LANDING.md`, `START_FAST.md`,
  `START_AS_A_NEW_ASSISTANT.md`, `team/README.md`, `LANDED.md` and the dated
  `landing-idle-docs.md`; updated workflow descriptions in `WORKFLOW_DEPLOYMENT.md`,
  `.github/README.md` and `.github/WORKFLOWS_GUIDE.md`.
- Removed the finished owner-register row `decision-quarantine-branch-pile` (open-only register
  format); recorded Kim's option-2 decision in the findings page.
- Added one `bo` wire entry and this state page with README rows.

**Not done.** No branch was deleted, renamed or pruned by hand; no cleanup workflow was dispatched
by this job before landing. No prompt, scorecard, deploy file, budget, ceiling, keep-off list,
`AskKim/Pedigree` file or the four working folders changed.

**Checks.** Required checks on this branch tree: see the `bo` wire entry and the landing line for
each result.
