SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — three docs pages landed, 2026-12-14

**Last-Edited Timestamp:** 2026-12-14

## PART 1 — FOR HUMANS

Kim lifted the freeze on the work queue on 2026-12-14. Three docs branches written earlier the same day
were finished and checked, but never landed. This page is the memory of the job that landed them: which
branch landed and as what, what failed, and what is left.

**The job is done.** All three pages are on `main`, each landed on its own, one landing at a time,
through the Merge Train. Nothing was squashed into one landing and nothing was forced.

### The three landings

| # | Branch | Commit handed to the train | Page it adds | Landed as |
| --- | --- | --- | --- | --- |
| 1 | `job4-empty-states-2026-12-14` | `36166f74b`, then `2893338bc` | `AskKim/buffy` `audits/EMPTY_STATES_2026-12-14.md` | merge `2cc53df30`, after two quarantines |
| 2 | `freebuff/offline-readiness-2026-12-14` | `1366a755c`, then `f424633ea` | `AskKim/buffy` `audits/OFFLINE_READINESS_2026-12-14.md` | merge `8a3029ca6`, first try |
| 3 | `docs/keeper-error-messages` | `f8da05d4b`, then `43b7a5021` | `AskKim/buffy` `audits/KEEPER_ERROR_MESSAGES_2026-12-14.md` | merge `911bd7301`, first try |

Each landing also added that page's `docs/README.md` row. No app code, gate or deploy file was touched,
and no page's own words were changed.

### What each page holds

1. **Empty states.** A source read of 2026-12-14: 35 empty states on 16 routes, 25 pass, 10 fail the
   test that a screen must say why it is empty and what to do next. The ten are listed worst first with
   the exact words a keeper sees and the file that holds them.
2. **Offline readiness.** Nine keeper actions traced to the device write that keeps each one local, and
   the network paths with the exact sentence a keeper sees — including the Manual App Offline Mode
   switch, what it holds back, and the five things that still leave while it is on.
3. **Keeper error messages.** 71 error messages a keeper build can reach, quoted word for word with
   their screen and file: 25 pass, 46 carry a finding, worst first.

## PART 2 — FOR AI / DEVELOPERS

### How the landings ran

- `main` at the start: `bc253bca1`. Each branch was one commit ahead of `main` and 24 commits behind it,
  adding one page under `docs/agent/` and one `docs/README.md` row.
- This sandbox has no `GH_TOKEN`/`GITHUB_TOKEN` and no git credential helper, so `npm run land` could
  not run its own push. The push went through the chat's `cloud_git`, to a branch named exactly as
  `scripts/land.ts` names it, `queue-<unix_ms>-<shortsha>`, which is what the Merge Train drains. The
  poll was a plain `git fetch` plus `git merge-base --is-ancestor`, which needs no token.
- The cause of a quarantine was read from the `merge-train` commit status on the pushed sha
  (`/repos/AskKim/A3-5/commits/<sha>/statuses`), which is public for a public repo.
- Local git identity is set for this clone only: `Buffy <buffy@users.noreply.github.com>`.

### The one repeated failure, and its fix

Landing 1 was quarantined twice with the same cause: `conflict in docs/agent/team/LANDED.md`.
Another chat landed in the minutes between the merge with `main` and the train's run, and every chat
writes its landing bullet as the first line of the `### 2026-12-14` section. Two such inserts at the
same place conflict.

The fix is where the bullet goes, not how hard the retry is. A bullet at the **end** of the day section
(above `### 2026-12-13`) cannot collide with a newest-first insert at the top. Landings 1, 2 and 3 all
use that position, and each of the two later landings went through on its first try.

Two failures of the same kind is a refusal, not bad luck, so the position rule is written into the
state-page routine below and landings 2 and 3 followed it.

### Record of the run

| Step | What happened |
| --- | --- |
| Landing 1, try 1 | Merged `main` (`fd8ee0b22` line) with no conflict; `verify:gates` PASS, `audit:docs` 0 findings over 2,228 files, `verify:landing-tree` PASS. Queued `queue-1797273259663-fe72ef4`. |
| Landing 1, quarantine 1 | `failed-1797273259663-fe72ef4`: `conflict in docs/agent/team/LANDED.md`, because `669417f54` landed while the branch waited. |
| Landing 1, try 2 | Re-merged `main`, kept both bullets, queued `queue-1797273726749-0cebd1e` (`0cebd1e18`). |
| Landing 1, quarantine 2 | `failed-1797273726749-0cebd1e`: the same conflict, this time with `2eccba5f0`. |
| Landing 1, repair | Moved the bullet to the end of the day section and said why in the bullet. |
| Landing 1, try 3 | Queued `queue-1797273955170-2893338` (`2893338bc`). Landed after 150 s as merge `2cc53df30`. |
| Landing 1, landed checks | On `2cc53df30`: `verify:gates` PASS, `audit:docs -- --check` 0 findings over 2,228 files. |
| Landing 2 | `landing/offline` merged `main` with no conflict; `verify:gates` PASS, `audit:docs` 0 findings over 2,229 files, `verify:landing-tree` PASS. Queued `queue-1797274389155-f424633` (`f424633ea`). Landed after 135 s as `8a3029ca6`. |
| Landing 2, landed checks | On `8a3029ca6`: `verify:gates` PASS, `audit:docs -- --check` 0 findings over 2,233 files. |
| Landing 3 | `landing/keeper` merged `main` with one conflict in `docs/README.md` (landing 2's row and landing 3's row at the same place). Both rows kept, landing 2's first. `verify:gates` PASS, `audit:docs` 0 findings over 2,234 files, `verify:landing-tree` PASS. Queued `queue-1797274774473-43b7a50` (`43b7a5021`). Landed after 150 s as `911bd7301`. |
| Landing 3, landed checks | On `911bd7301`: `verify:gates` PASS, `audit:docs -- --check` 0 findings over 2,234 files. The three pages are present in the tree. |
| This landing | This page is rewritten to the final state and gets its own `LANDED.md` line. |

### Left on purpose

- `failed-1797273259663-fe72ef4` and `failed-1797273726749-0cebd1e` were quarantined branches. They
  held the two tries that lost on `LANDED.md`. At that landing the rule was that they are kept and
  never deleted or reused; since 2026-12-16 the cleanup workflow deletes a `failed-*` branch when
  all its changes are already on current `origin/main` (including a patch-equivalent or merge-only
  branch with no `+` line in `git cherry`), and the 2026-12-16 18:06 UTC cleanup run removed both.
- No wire entry was written for these landings. The wire roster is closed (`bea`, `bo`, `terry`,
  `jamie`, `frank`, `casey`) and this chat's name is not on it, so the `LANDED.md` lines carry the
  record until Kim says which name to use.
- The `queue-*` branches stay on `origin`; deleting a remote branch needs a token this sandbox does not
  have. Their commits are on `main`, so they are safe to delete later.

### The routine, for the next job that lands a docs branch

1. `git checkout -B landing/<name> origin/<branch>`.
2. `git merge --no-commit origin/main` — merge, never a whole-tree copy; fix a conflict on the branch,
   never on `main`.
3. Add the `docs/agent/team/LANDED.md` bullet at the **end** of its date section, keep the
   `docs/README.md` row, and update this page.
4. Run `npm run verify:gates` and `npm run audit:docs -- --check`, then `npx tsx
   scripts/verify-landing-tree.ts`.
5. Push the commit to `queue-<unix_ms>-<shortsha>` and poll `origin/main`; read the `merge-train`
   status on the sha when a `failed-<id>` branch appears.
6. After the landing, prove ancestry and run both checks on the landed tip.

### Next exact step

Nothing is left to land. The next job that touches these pages re-reads this page first, then works
from the queue in `docs/agent/state/REMAINING_WORK.md`.
