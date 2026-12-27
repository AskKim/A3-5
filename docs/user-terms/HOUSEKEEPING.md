SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Housekeeping: during the work and after it

**Last-Edited Timestamp:** 2026-12-27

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

Findings come back as text, not files. A work chat or walk reports its result in its screen output as a short numbered list that Kim can use at once, with a completion or removal mark on each actionable row. It does not create a findings page, walk page, state page or set of screenshots for each run. Screenshots and other images are made only when Kim asks for them. When a durable record is needed, update the one existing page for that subject or put the file under `AskKim/staging` `workchat/`, and delete a staged file as soon as it is copied. Every file a chat commits or attaches is one the job asked for, and the handoff says why it exists. A turn that adds files Kim did not ask for fails Housekeeping even when the work itself is right.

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

The single failed-branch workflow runs every six hours and by manual dispatch. It re-checks
`failed-*` branches after a fresh fetch, deletes branches whose changes are already on `main`,
automatically merges and re-queues recoverable unmerged branches onto fresh `queue-*` branches for
the Merge Train, deletes unresolvable branches older than 72 hours, and updates the existing
cleanup rolling issue (`failed-branch-cleanup`).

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
- **Results as text:** report the result in the screen output as a short numbered list that Kim can use at once, with a completion or removal mark on each actionable row. Do not create a findings page, walk page, state page or screenshots for a run unless the job or Kim asks for them. Use the one existing page for a durable record, or `AskKim/staging` under `workchat/`, deleting a staged file as soon as it is copied. Commit and attach only files the job asked for, and say why each exists.
- **Quarantined `failed-*` branch:** it is not dead. Compare the work against current `main`; find
  any part `main` still needs or that benefited from the landing but was left out; keep or resubmit
  that part on a fresh `queue-*` branch and land it, then delete your own `failed-*` branch. The
  automatic failed-branch workflow also rescues recoverable branches and clears stale ones.
- **Single automated `failed-*` workflow:** `.github/workflows/cleanup-failed-branches.yml` runs
  `scripts/cleanup-failed-branches.ts` every 6 hours (`17 */6 * * *`) and by `workflow_dispatch`. It
  deletes `failed-*` branches with zero `+` lines in `git cherry` past `min_age_hours` (24h),
  rescues recoverable unmerged branches onto `queue-*` branches when `RESCUE=true`, deletes
  unresolvable branches older than `MAX_AGE_HOURS` (72h), keeps `PROTECTED_FAILED_BRANCHES`, and
  updates the rolling issue labeled `failed-branch-cleanup`.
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
