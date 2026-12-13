SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Queue survey — 2026-12-12, 20:57Z

## PART 1 — FOR HUMANS

This is a snapshot, not a plan. It answers one question: which rows can a chat take right now. Read
the table's **Gate** column first — a post-release row is not free work, and a pre-release-gate row is
waiting on someone else. If a row says live claim, that chat owns it.

## PART 2 — FOR AI / DEVELOPERS

Read-only. Built from `docs/plans/*.yaml` and `docs/plans/claims/*.json` on the fetched base
(`git fetch origin main:refs/claim/base`, base `59e871cb`) and from `npm run plans:claim -- list`.
It replaces the earlier survey, which quoted a tree that has moved.

## The three gate states, as read here

- **post-release** — the plan's `target_release` is `v0.1.0-alpha.4 or later`, or the owner has shut it
  until alpha.3 is tagged. Not free work, whatever the claim state says.
- **pre-release-gate** — an alpha.3 row that must land before the tag but cannot start now: its own
  blocker is an unfinished row in another plan, or a decision only the owner can make.
- **normal** — an alpha.3 row that could start today.

## Open plans

| Plan | Open rows | Gate | Claim | Owner |
| --- | --- | --- | --- | --- |
| `workorder-header-menu-and-hidden-docs` | 2 (4 done) | normal | live `c963fb8`, 18:36Z | other chat |
| `workorder-onboarding-persistence` | 1 | normal | live `c80cd5d`, 18:09Z | other chat |
| `workorder-prompt11-part-a` | 2 (5 done) | normal | live `c80cd5d`, 17:03Z | other chat |
| `workorder-browser-libs-audit-size-and-c4` | 1 (2 done) | pre-release-gate | free | nobody — J3 needs C1–C3, and C2 is an `[OWNER]` row |
| `workorder-unreachable-screens` | 1 (2 done) | pre-release-gate | free | nobody — U3 is parked until the hidden modules return |
| `handoff-opfs-sahpool-hardening` | 3 (3 done) | post-release | free | nobody — shut by the owner until alpha.3 is tagged |
| `handoff-v4-boot-lock-shims-and-cutover` | 1 (3 done, 2 owner) | post-release | live `cb1bd82`, 17:55Z | other chat |
| `handoff-v4-package-shell-and-gate-split` | 5 (1 done) | post-release | live `cb1bd82`, 18:49Z | other chat |
| `handoff-v4-barrel-and-import-cleanup` | 7 | post-release | free | nobody |
| `handoff-v4-engine-extraction` | 8 (1 done) | post-release | free | nobody — waits on the alpha.3 tag and the licence decision |
| `handoff-v4-post-extraction-launch-readiness` | 7 (1 owner) | post-release | free | nobody |

Eleven plan files, 38 open rows (21 done, 3 owner), 5 claimed, 0 quiet. No claim is inside the last
two hours of its window, and none has lapsed.

## What this leaves

No row is free, normal gate and worth a breeder's time today. The five normal rows sit on live
claims; the two free normal plans hold one blocked row each; the rest are post-release.
