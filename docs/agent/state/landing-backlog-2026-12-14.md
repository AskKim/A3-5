SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — the five-branch landing backlog, 2026-12-14

**Last-Edited Timestamp:** 2026-12-14

## PART 1 — FOR HUMANS

Five finished branches are waiting on `main`. This page is the memory of landing them, one at a
time, in this order: code fixes first, docs pages last. A fresh assistant reads this page and knows
which one is done, which one stopped, and why.

The rule for every row: one branch, one landing, straight merge, nothing forced. Run the gates and
the docs audit before the landing and again on the landed tip. If a branch fails its gates, or its
landing is parked twice, stop that branch, write the reason here, and carry on with the next one.

| # | Branch | What it carries | State |
| --- | --- | --- | --- |
| 1 | `freebuff/8a9de0a57801455a709cde40` | F10-1: a door that names a hidden module goes with its module, plus the decision row | landed as `6722f8269` |
| 2 | `freebuff/f95d167b79fdef589d0128da` | The sample-data menu rows made pressable, with its screenshots | landed as `fa5b9472c` |
| 3 | `freebuff/bd5e3cc098e2cd80baf888fc` | Empty-state words, and the reason the restore door dropped | landed as `cc69873ee` |
| 4 | `freebuff/0b498950ca2290b2438afa9d` | The delete-and-restore counts page | landed as `df552592e` |
| 5 | `freebuff/802aa3797a2fa136339e78f0` | The add-animal Tab-order page | landed as `78501581d` |

All five are on `main` as of 2026-12-14, one landing each, in the order above. Four landed on their
first queue branch. Branch 3 was parked once and landed on its second.

`main` was on `35b142724` when this page was written. That tip moves with every landing, so read it
with `git fetch origin main` and `git log --oneline -1 origin/main` instead of trusting the hash.

### What is left

Nothing on the five branches: every one is an ancestor of `main` and green on its landed tip. The
one branch with a parked landing kept its `failed-*` branch on purpose, `failed-1797279615461-46c776d`,
so no commit was lost; the fix was to merge `origin/main` into the branch and queue it again, and the
file it quarrelled over was `docs/agent/team/LANDED.md`, at the end of the day section.

## PART 2 — FOR AI / DEVELOPERS

**Last-Edited:** 2026-12-14

### The routine for one branch

1. `git fetch origin main`, then branch off `origin/main` and merge `origin/freebuff/<id>` in with a
   real merge. Never `-s ours`, never a whole-tree checkout.
2. Write the `docs/agent/team/LANDED.md` bullet at the END of the `### 2026-12-14` section — above
   `### 2026-12-13`, after the last bullet already there, never the first line under the heading.
   Two chats adding at the top of that section is what parked two queue branches twice on
   2026-12-14.
3. Update this page with the branch's gate results and state.
4. Run `npm run verify:gates` and `npm run audit:docs -- --check`.
5. Push the tip through the chat's cloud git to `queue-<unix_ms>-<shortsha>`; `npm run land` cannot
   push from this sandbox. Poll `git fetch origin main` with `git merge-base --is-ancestor <sha>
   origin/main`, and read the result from the `merge-train` commit status.
6. On the landed tip, run both checks again, then start the next branch.
7. A `failed-*` result is quarantine: read its reason, fix the branch, never `main`, never reuse the
   failed branch. Twice parked means stop and record why.

### The rows as they stand

| # | Branch | Tip | Landing |
| --- | --- | --- | --- |
| 1 | `8a9de0a5` | `60e95028d` | `6722f8269` on the first queue branch, `queue-1797277993367-bb078d7`; commit `bb078d779` |
| 2 | `f95d167b` | `84ea0dfdc` | `fa5b9472c` on the first queue branch, `queue-1797278856078-cdc058a`; commit `cdc058aca` |
| 3 | `bd5e3cc0` | `362b199ba` | `cc69873ee` on its second queue branch, `queue-1797280700860-ce0c73a`; commit `ce0c73a59`. Quarantined once as `failed-1797279615461-46c776d` — a conflict in `docs/agent/team/LANDED.md` with a landing that arrived while it queued — then `origin/main` was merged in and it was re-queued |
| 4 | `0b498950` | `d4e9fce66` | `df552592e` on the first queue branch, `queue-1797281512681-5af9c8e`; commit `5af9c8ee3` |
| 5 | `802aa379` | `4ddeb1214` | `78501581d` on the first queue branch, `queue-1797282391168-1005bd9`; commit `1005bd946` |
