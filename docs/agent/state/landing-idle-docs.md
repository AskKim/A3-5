SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — three docs pages waiting to land, 2026-12-14

**Last-Edited Timestamp:** 2026-12-14

## PART 1 — FOR HUMANS

Kim lifted the freeze on the work queue on 2026-12-14. Three docs branches written earlier the same
day were finished and checked, but they were never landed. This page is the memory of that job: which
branch is landing, which one landed and as what, what failed, and what is left.

Read the table, then read "Next exact step" at the bottom of Part 2. A fresh agent can pick the job up
from this page alone.

### The three landings

Each one lands on its own. They are not squashed together and nothing is forced.

| # | Branch | Commit | Page it adds | State |
| --- | --- | --- | --- | --- |
| 1 | `job4-empty-states-2026-12-14` | `36166f74b` | `docs/agent/EMPTY_STATES_2026-12-14.md` | **LANDED** as `2cc53df30` (from `2893338bc`), after two quarantines |
| 2 | `freebuff/offline-readiness-2026-12-14` | `1366a755c` | `docs/agent/OFFLINE_READINESS_2026-12-14.md` | **LANDED** as `8a3029ca6` (from `f424633ea`), first try |
| 3 | `docs/keeper-error-messages` | `f8da05d4b` | `docs/agent/KEEPER_ERROR_MESSAGES_2026-12-14.md` | in flight |

### What each page holds

1. **Empty states.** A read of the source on 2026-12-14: 35 empty states on 16 routes, 25 pass, 10
   fail the test that a screen must say why it is empty and what to do next. The ten are listed worst
   first with the exact words a keeper sees and the file that holds them.
2. **Offline readiness.** Nine keeper actions traced through to the device write, and the five things
   that still leave the device when Manual App Offline Mode is on.
3. **Keeper error messages.** 71 error messages a keeper build can reach, quoted word for word with
   its screen and file: 25 pass, 46 carry a finding.

## PART 2 — FOR AI / DEVELOPERS

### Facts fixed before the first landing

- The remote is `https://github.com/AskKim/A3-5.git`. `main` at the start of the job: `bc253bca1`.
- Each branch is one commit ahead of `main` and 24 commits behind it. Each adds one page under
  `docs/agent/` and one row in `docs/README.md`. No app code, gate or deploy file.
- All three merge with `main` without a conflict (`git merge-tree --write-tree origin/main <branch>`
  printed a tree and no conflict block).
- This sandbox has no `GH_TOKEN`/`GITHUB_TOKEN` and no git credential helper, so `npm run land` cannot
  run its push itself. The push goes through the chat's `cloud_git`, which pushes a named local branch;
  the branch is named `queue-<unix_ms>-<shortsha>` exactly as `scripts/land.ts` names it, which is what
  the Merge Train drains. The poll is a plain `git fetch` plus `git merge-base --is-ancestor`, which
  needs no token.
- Local git identity is set for this clone only: `Buffy <buffy@users.noreply.github.com>`.

### The landing routine, per branch

1. `git checkout -B landing/<name> origin/<branch>`.
2. `git merge --no-commit origin/main` — merge, never a whole-tree copy; fix a conflict on the branch,
   never on `main`.
3. Update this page, add the `docs/agent/team/LANDED.md` line, and keep the `docs/README.md` row.
   A `LANDED.md` bullet goes at the **end** of its date section, not the top: every other chat inserts
   at the top of the same section, and a top insert from two branches at once is the conflict that
   quarantined this landing twice.
4. Run the gates: `npm run verify:gates` then `npm run audit:docs -- --check` (audit:docs is also a
   gate in `scripts/gates.json`).
5. `npm run verify:landing-tree`, then push the commit to a `queue-<unix_ms>-<shortsha>` branch.
6. Poll `origin/main` for ancestry, and watch for a `failed-<id>` branch. A `failed-*` branch is a
   quarantine: stop, report the gate it names, do not retry blindly.
7. After the landing: `git fetch origin main`, prove ancestry, and run `npm run audit:docs -- --check`
   and `npm run verify:gates` on the landed tip.

### Record of the run

| Step | What happened |
| --- | --- |
| Landing 1, try 1 | Branch merged with `main` on `landing/job4-empty-states` with no conflict; state page, README rows and the `LANDED.md` line added; `verify:gates` PASS, `audit:docs -- --check` 0 findings over 2,228 files, `verify:landing-tree` PASS. Queued as `queue-1797273259663-fe72ef4`. |
| Landing 1, quarantine | The Merge Train parked it as `failed-1797273259663-fe72ef4`: `conflict in docs/agent/team/LANDED.md`. Cause: another landing (`669417f54`) reached `main` after my merge and added its own `LANDED.md` bullet in the same place. Not a gate failure and not `main`'s fault. |
| Landing 1, try 2 | Re-merged `origin/main` and queued `queue-1797273726749-0cebd1e` (`0cebd1e18`). |
| Landing 1, quarantine 2 | Parked as `failed-1797273726749-0cebd1e`: the same `LANDED.md` conflict, again with a landing that arrived while this one waited (`2eccba5f0`). Two failures of the same kind, so the cause is the shared file, not bad luck. |
| Landing 1, repair 2 | Merged `origin/main` again and moved this landing's `LANDED.md` bullet to the end of the `### 2026-12-14` section, above `### 2026-12-13`. Every concurrent landing writes its bullet at the top of that section, so a bullet at the bottom cannot collide with it. The bullet says why it sits there. |
| Landing 1, try 3 | Queued `queue-1797273955170-2893338` (`2893338bc`). `Landed` after 150 s as merge `2cc53df30`; `git merge-base --is-ancestor 2893338bc origin/main` proved it. |
| Landing 1, landed checks | On the landed tip `2cc53df30`: `verify:gates` PASS (every gate in the half green), `audit:docs -- --check` 0 findings over 2,228 files. |
| Landing 2, merge | `landing/offline` from `origin/freebuff/offline-readiness-2026-12-14`, merged with `origin/main` with no conflict; the branch adds only the page and its `docs/README.md` row. `LANDED.md` bullet added at the end of the day section, same reason as landing 1. |
| Landing 2, queue | Queued `queue-1797274389155-f424633` (`f424633ea`); `verify:gates` PASS, `audit:docs -- --check` 0 findings over 2,229 files, `verify:landing-tree` PASS. Landed after 135 s as merge `8a3029ca6`. |
| Landing 2, landed checks | On the landed tip `8a3029ca6`: `verify:gates` PASS, `audit:docs -- --check` 0 findings over 2,233 files. |
| Landing 3, merge | `landing/keeper` from `origin/docs_keeper-error-messages`, merged with `origin/main`. One conflict, in `docs/README.md`: landing 2's row and landing 3's row are added at the same place, so both are kept, landing 2's first. Nothing else conflicted. |

### Quarantine branches, kept on purpose

`failed-1797273259663-fe72ef4` and `failed-1797273726749-0cebd1e` hold the two quarantined tries for
landing 1. Both were `LANDED.md` conflicts with landings that arrived while this one waited. Never delete
them and never reuse their names.

### Next exact step

Land landing 3: run `verify:gates` and `audit:docs -- --check` on `landing/keeper`, push it to a new
`queue-<unix_ms>-<shortsha>` branch, and poll `origin/main`. Then run both checks on the landed tip,
finish this page, and stop. No fourth landing is planned.
