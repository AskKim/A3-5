SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Housekeeping: during the work and after it

**Last-Edited Timestamp:** 2026-12-20

## PART 1 — FOR HUMANS

Housekeeping has two parts: what an assistant keeps clean while it works, and what it cleans up when
the work is done or handed off.

During the work, the tree holds only the files the job needs. Scratch files and temp files stay
outside the tracked tree, or they are removed before the commit. Stray downloads, screenshots, demo
archives, exported backups and test exports do not stay in the tree; `verify:landing-tree` refuses
some of these and names the path. One branch and one claim cover the work, and the working tree is
clean when the work is done. Do not leave worktrees, background servers or test data behind. Do not
touch a file Kim asked to keep, and do not touch the live repo.

After the work or at handoff, merge or delete temporary branches, remove worktrees, and remove
scratch files, temp files and claim files. Export or delete test data that can be shelved. Then
report three things: what was removed, what was kept, and why.

This pass runs at the end of every turn or work order. A chat whose only leftovers are optional
improvements is housekept, closed and treated as done. A chat does not guess that the whole project
is finished. When Kim says "Good Housekeeping" at or near the end of a mission, run the full final
cleanup pass and report it.

"Tidy" is not our word. It stays for the keeper's cleanup step: DB-TIDY-1, the Tidy button beside
Backup in `AskKim/staging` `plans/workorder-after-tag-tidy.yaml`, and the home-repo tidy row
`settings-about-and-branches` in `src/domain/humanAttentionRegister.ts`. Agent cleanup is called
Housekeeping, so briefs and docs do not say "tidy up" for it.

A quarantined `failed-*` branch is not dead. The chat compares its work against current `main` and
finds any part that `main` still needs, or that benefited from the landing but was left out. It
keeps or resubmits that part on a fresh `queue-*` branch and lands it, then deletes its own
`failed-*` branch. The automatic failed-branch cleanup still covers chats that vanish mid-failure
and strand a branch.

The scheduled failed-branch unmerged report runs daily at 08:47 UTC and by manual dispatch. It
re-checks the `failed-*` branches still off `main` after a fresh fetch, names the old ones and the
failed gate each one shows when known, notes the three branches that need a call, and comments on
the existing cleanup rolling issue. It is report-only: it never deletes a branch, never marks one
for deletion and never opens a new issue.

No new checklist, owner-only row or gate comes with this rule; the checks already there cover what
they cover.

## PART 2 — FOR AI / DEVELOPERS

- **During the work:** keep only the files the job needs in the tree. Put scratch and temp files
  outside the tracked tree, or delete them before the commit. Leave no stray download, screenshot,
  demo archive, exported backup or test export in the tree; `npm run verify:landing-tree`
  (`scripts/verify-landing-tree.ts`) refuses some of them and names the path. Keep one branch and one
  claim, and finish with a clean working tree. Remove worktrees, background servers and test data you
  started. Never touch a keep file or the live repo.
- **After the work or at handoff:** merge or delete temp branches; remove worktrees; remove scratch
  and temp files and claim files (a plan is claimed and released on the wire: the old `plans:claim`
  and `plans:sync` commands are retired, `AskKim/staging` `plans/README.md`, and the lifetimes are in
  [`docs/agent/rules/PLAN_LIFECYCLE.md`](../agent/rules/PLAN_LIFECYCLE.md)); export or delete
  shelfable test data. Report what was removed, what was kept and why.
- **Quarantined `failed-*` branch:** it is not dead. Compare the work against current `main`; find
  any part `main` still needs or that benefited from the landing but was left out; keep or resubmit
  that part on a fresh `queue-*` branch and land it, then delete your own `failed-*` branch. The
  automatic failed-branch cleanup still stays for chats that vanish mid-failure and strand a branch.
- **Unmerged `failed-*` report:** `.github/workflows/report-failed-branches.yml` runs
  `scripts/report-failed-branches.ts` daily at `47 8 * * *` UTC and by `workflow_dispatch`. It calls
  `cleanupFailedBranches({ dryRun: true })` after a fresh fetch of `origin/main` and the origin
  `failed-*` heads, reuses the same `git cherry` test, and lists the unmerged branches with age,
  branch names older than 72 hours, and the failed gate from the `merge-train` commit status when
  known. It notes the three needs-a-call branches (`failed-1797117143000-baf844964`,
  `failed-1797117374000-a75228519`, `failed-1797117766000-a75228519`) without marking them for
  deletion, and comments only on the existing rolling issue labelled `failed-branch-cleanup`; it
  never deletes a branch, never pushes to `main`, never edits repo files and never opens an issue
  or PR.
- **When this pass runs:** at the end of every turn or work order, and a full final pass when Kim
  asks. A chat whose only leftovers are optional improvements is housekept, closed and treated as
  done; never claim the whole project is finished unless the record says so.
- **Trigger phrase:** "Good Housekeeping" from Kim at or near the end of a mission means run the full
  final cleanup pass and report it.
- **Word use:** "Tidy" stays for the keeper's cleanup step (DB-TIDY-1, the Tidy button beside Backup in
  `AskKim/staging` `plans/workorder-after-tag-tidy.yaml`) and the home-repo tidy row `settings-about-and-branches`
  in `src/domain/humanAttentionRegister.ts`. Agent cleanup is Housekeeping; briefs and docs must not
  say "tidy up" for it.
- **No new gate, checklist or owner-only row:** reuse the existing checks and records
  (`verify:landing-tree`, `scripts/cleanup-failed-branches.ts`); add
  a new gate only when no existing check covers the case.
