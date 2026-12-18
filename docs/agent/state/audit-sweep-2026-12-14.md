SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — the audit sweep of 2026-12-14

**Last-Edited Timestamp:** 2026-12-14

## PART 1 — FOR HUMANS

**The chat and the plan.** One Freebuff chat, one sitting, no plan file in `docs/plans/`,
so no claim was taken. The job: judge every open audit row against the exact `origin/main`
tip and write the judgement down. It changes no app code.

**What is done.**
[`audits/AUDIT_SWEEP_2026-12-14.md`](https://github.com/AskKim/buffy/blob/main/audits/AUDIT_SWEEP_2026-12-14.md) is written: the
seven F10 rows, the eighteen open can-waits of the friend-ready floor, the four owner rows
that name a keeper-visible defect plus one stale row, and the open lines held by the
`findings/` pages. Every row carries OPEN, FIXED or NOT IN THE FILES and the file and line
at tip `1762f1b55`. The four F10 fixes that landed today are named by the merge that landed
each: `1aa753f32` (F10-2), `e09c6fa82` (F10-7), `dfc0e6aed` (F10-3), `ae455c3b2`
(F10-4), `ce6dfd4fc` (F10-5).

**What is in flight.** Nothing. Two docs pages only, on the branch
`audit-sweep-2026-12-14`, cut from `origin/main` `1762f1b55`. The branch lands through the
merge train.

**One row was corrected on 2026-12-15.** C2 said the sex counters include the kits and
`Kits` counts them again, so the herd double counts. That was wrong, and it was proved
wrong against the code: `Bucks` and `Does` are the app's sex words, the chips are filters
that overlap on purpose, each chip's count uses its own list's rule, and no screen adds the
three. The real and smaller defect was reading the row at phone width, and it is fixed on
`main` (branch `fix/kit-double-count`) with one `Filter:` label and no count change. The sweep page
now says that in its one-line answer and in its C2 row.

**What waits on whom.** Nothing on this branch. The owner's own rows that the sweep found still open wait on her word, not on
code: money on a screen, the restore prompt's count, four saved fields with no screen, a
blank six-generation sheet, and the breed-alias ruling.

**The files touched.**

| File | What it is |
| --- | --- |
| `AskKim/buffy` `audits/AUDIT_SWEEP_2026-12-14.md` | the sweep itself, row by row |
| `docs/agent/state/audit-sweep-2026-12-14.md` | this page |
| `docs/README.md`, `docs/agent/README.md` | one index row each |

Nothing under `src/`, no gate, budget, ceiling or deploy file, and neither
`docs/agent/team/wire/` nor `docs/agent/team/ask/` was written.

**The next exact step.** Review
[`audits/AUDIT_SWEEP_2026-12-14.md`](https://github.com/AskKim/buffy/blob/main/audits/AUDIT_SWEEP_2026-12-14.md) and either land
`audit-sweep-2026-12-14` or send the row to fix first. The two stale rows want one action
each: delete `decision-three-open-screens-without-a-page` from
`src/domain/humanAttentionRegister.ts`, because M4 landed the work, and mark C7 closed on
`docs/agent/state/FRIEND_READY_FLOOR.md`, because the row itself is no longer in the code.

## PART 2 — FOR AI / DEVELOPERS

**The tip read:** `git log --oneline -1 origin/main` → `1762f1b55`. Every file and line in
the sweep is that tree's. The commit that landed each F10 fix is from
`docs/agent/team/LANDED.md`, today's section.

**The limit a next reader must carry:** no screen at this tip was looked at. Playwright's
Chromium will not start in this sandbox (`libglib-2.0.so.0` is not installed and
`playwright install-deps` needs root, which the sandbox refuses), and the cloud browser
cannot open the local server (`ERR_BLOCKED_BY_ADMINISTRATOR` on `127.0.0.1`,
`Sign-in required` on the preview host). Rows C1, C3, C8, C14 and C15 say *not looked at*
or *not re-proved* for that reason. A later run with a working browser completes them
without re-reading the code: the cause of each is named in its cell.

**The counts, so a later run can check them:** 7 F10 rows (6 fixed, F10-6 open), 18
can-waits (16 open, C7 fixed, C2 corrected on 2026-12-15), 5 owner rows (4 open, 1 stale), 5 open lines on `findings/`
pages (one shared with an owner row), 2 `findings/` pages fully closed, 1 page too big for
one sitting (`V4_ENGINE_SHAPE_SURVEY.md`, V4 architecture) and 4 pages with no row to judge.

**Gates:** `npm run audit:docs -- --check` was not run here; it is the gate that would
catch a missing index row. The two index rows were added by hand to `docs/README.md` and
`docs/agent/README.md` in the same change.
