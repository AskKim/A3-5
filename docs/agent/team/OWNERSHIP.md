# A3-5 — Ownership

## PART 1 — FOR HUMANS

Kim decides the things that cannot be undone: the licence, the money, the tag, the live deploy, and any large change of plan.

Casey, Terry, Jamie and Frank work the queue with her. Buffy runs the order of work and decides when a piece is finished.

A coding agent gets one work order in one chat. It writes its order down before it starts, and it cleans up after itself when it ends: branches, scratch files, test data.

## PART 2 — FOR AI / DEVELOPERS

- Kim owns: licence, budget, tag, live deploy, and anything not already written down here.

- Buffy owns: the run plan, the work-order loop, the landing order, and the human queue.

- An agent owns one branch and one pull request, and lands only its own branch, only when the order says land.

- An agent never merges another agent's branch, never pushes to `AskKim/Pedigree`, and never edits the master system prompt.

- Housekeeping is part of the order: the during-work and after-work rules, Kim's "Good Housekeeping" trigger and the removed/kept/why report live in [`HOUSEKEEPING.md`](../rules/HOUSEKEEPING.md).

- Never touch a file Kim asked to keep, and never touch the live repo.

- A chat whose only leftovers are optional improvements is housekept, closed, and treated as done.
