SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — quarantine branch pile findings (2026-12-16)

**Last-Edited Timestamp:** 2026-12-16

## PART 1 — FOR HUMANS

- **Chat and plan.** One findings job on branch `docs/quarantine-branch-pile-2026-12-16`, cut from
  `origin/main` `c2f32db0c0cf32b35cb671bec6e899ce78be5d14`. No plan file or claim owns this job.
  Main was red at that tip; another chat is fixing it. This branch is committed and not queued for
  landing.
- **What is done.** Fetched all remote heads at 2026-12-16 15:03 UTC, counted branches by prefix
  (493 total; 349 `failed-*`), split `failed-*` into 281 fully merged, 68 not ancestors (62 with
  unique patches, 6 patch-equivalent only), checked shared tips (0 with main; 5 pairs share a tip),
  and listed the 21 unique-work branches with no same-subject commit on main. Read the code and
  workflows that create and read `failed-*`. Wrote
  `docs/agent/findings/QUARANTINE_BRANCH_PILE_2026-12-16.md` with the four options. Added the open
  owner-register row `decision-quarantine-branch-pile` in `src/domain/humanAttentionRegister.ts`
  with the four options, the recommendation and the two untouched unique-work branches.
- **What is in flight.** The branch was pushed, then merged with fresh `origin/main` `9840f0112`.
  Nothing was deleted, renamed or pruned.
- **What waits on whom.** Kim chose **option 2** on 2026-12-16: delete the merged ones only, keep
  the unique-work branches, and make cleanup automatic. Later on 2026-12-16 she refined the rule:
  delete a `failed-*` branch when all changes are already on current `origin/main`, including
  patch-equivalent and merge-only branches whose `git cherry` shows no `+` line; keep any branch
  with a `+` line, any fetch or ref error, the two named branches and a grace period. The
  owner-register row `decision-quarantine-branch-pile` was removed from the open queue as that
  format requires. The follow-up job is recorded in
  [`failed-branch-cleanup-2026-12-16.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/state/failed-branch-cleanup-2026-12-16.md). Two branches have
  no superseding evidence found and stay untouched: `failed-1797174786868-2df7169` (hands-off list
  gate, not on main) and `failed-1797425408934-022acf1` (lesson 8 recovery-keys decision row).
- **Files touched.** Findings page `docs/agent/findings/QUARANTINE_BRANCH_PILE_2026-12-16.md`,
  this state page, `docs/README.md`, `docs/agent/team/wire/bo.md`, the rebuilt
  `docs/agent/team/wire/INDEX.md` and the owner-register row in
  `src/domain/humanAttentionRegister.ts`.
- **Next exact step.** Done in the follow-up job: Kim chose option 2 and refined it to include
  patch-equivalent and merge-only branches whose changes are already on main; the cleanup workflow
  runs on a schedule and by manual dispatch, and the rule pages, tests and rolling issue report
  carry the new rule. See
  [`failed-branch-cleanup-2026-12-16.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/state/failed-branch-cleanup-2026-12-16.md).

## PART 2 — FOR AI / DEVELOPERS

**Branch.** `docs/quarantine-branch-pile-2026-12-16` from fresh `origin/main` `c2f32db0c`
(fetched 2026-12-16 15:03 UTC). Committed on the branch only; not queued or landed.

**Done.** Counts and unique-work analysis are in
`QUARANTINE_BRANCH_PILE_2026-12-16.md` — retired 2026-12-18; see docs/agent/state/quarantine-branch-pile-2026-12-16.md
PART 2. Key figures at 15:03 UTC: 493 remote branches; 349 `failed-*`, 23 `docs/*`, 49 `fix/*`,
1 `backup/*`, 1 `release*`, 1 `main`, 0 `queue-*`, 69 other; 281 `failed-*` ancestors of
`origin/main`, 68 not, 62 unique-patch, 6 patch-equivalent only; 0 shared with main's tip, 5
two-branch shared-tip pairs; 41 unique-work branches with same-subject commit on main, 21 without.
Follow-up: added owner-register row `decision-quarantine-branch-pile` in
`src/domain/humanAttentionRegister.ts`, named the two no-superseding-evidence branches in the
findings option table, pushed the branch, merged fresh `origin/main` `9840f0112` (kept both sides of
`docs/README.md` and `docs/agent/team/wire/bo.md`, rebuilt `docs/agent/team/wire/INDEX.md`).

**Not done.** No branch deleted, renamed or pruned; no cleanup workflow run; no code besides the
owner-register row, workflow, rule, test, prompt, scorecard, deploy file, budget, ceiling,
keep-off list or `AskKim/Pedigree` file changed. No state page beyond this one was added.

**Checks.** Required docs checks on this branch tree: see the `bo` wire entry for each result.
