# A3-5 — Ownership

## PART 1 — FOR HUMANS

Kim decides the things that cannot be undone: the licence, the money, the tag, the live deploy, and any large change of plan.

Casey, Terry, Jamie and Frank work the queue with her. Bea and Bo are the assistants ([team/README.md](./README.md) §The ladder); they run the order of work, and a piece is finished only when its goal is checked in the running app and its commits are on `main` (`AGENTS.md` §5.4 and §8).

A coding agent gets one work order in one chat. It claims its plan file before it starts when one exists, writes a work order file only for a non-trivial feature ([WORK_ORDER_PROTOCOL.md](../rules/WORK_ORDER_PROTOCOL.md)), and cleans up after itself when it ends: branches, scratch files, test data.

## PART 2 — FOR AI / DEVELOPERS

- Kim owns: licence, budget, tag, live deploy, and the decisions the record names as hers — the owner register ([`humanAttentionRegister.ts`](../../../src/domain/humanAttentionRegister.ts)) and [`DECISIONS.md`](./DECISIONS.md). Bea has final authority on taste-call disagreements after the three-step order ([`team/README.md`](./README.md) §How a taste call ends); a fix is not an owner row.

- The assistants, Bea and Bo, run the work-order loop; the plan queue is [`REMAINING_WORK.md`](../state/REMAINING_WORK.md), the owner queue is [`humanAttentionRegister.ts`](../../../src/domain/humanAttentionRegister.ts), and landings follow the Merge Train order in [`LANDING.md`](../rules/LANDING.md).

- An agent owns one branch and one landing through the Merge Train ([`LANDING.md`](../rules/LANDING.md)), and lands only its own branch when its gates are green.

- An agent never merges another agent's branch, never pushes to `AskKim/Pedigree`, and never edits `prompts/master_system_prompt.md` without explicit confirmation from the user ([`AGENTS.md`](../../../AGENTS.md) §1).

- Housekeeping is part of the order: the during-work and after-work rules, Kim's "Good Housekeeping" trigger and the removed/kept/why report live in [`HOUSEKEEPING.md`](../rules/HOUSEKEEPING.md).

- Never touch a file Kim asked to keep, and never touch the live repo.

- A chat whose only leftovers are optional improvements is housekept, closed, and treated as done.
