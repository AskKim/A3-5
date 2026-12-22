# A3-5 — Ownership

## PART 1 — FOR HUMANS

Kim decides the things that cannot be undone: the licence, the money, the tag, the live deploy, and any large change of plan.

Casey, Terry, Jamie and Frank work the queue with her. Bea and Bo are the assistants (`AskKim/A3-5` `docs/agent/team/README.md` §The ladder); they run the order of work, and a piece is finished only when its goal is checked in the running app and its commits are on `main` (`AskKim/A3-5` `AGENTS.md` §5.4 and §8).

A coding agent gets one work order in one chat. It claims its plan file before it starts when one exists, writes a work order file only for a non-trivial feature (`AskKim/A3-5` `docs/agent/rules/WORK_ORDER_PROTOCOL.md`), and cleans up after itself when it ends: branches, scratch files, test data.

## PART 2 — FOR AI / DEVELOPERS

- Kim owns: licence, budget, tag, live deploy, and the decisions the record names as hers — the owner register (`AskKim/A3-5` `src/domain/humanAttentionRegister.ts`) and `AskKim/A3-5` `docs/decisions/decisions.json`. Bea has final authority on taste-call disagreements after the three-step order (`AskKim/A3-5` `docs/agent/team/README.md` §How a taste call ends); a fix is not an owner row.

- The assistants, Bea and Bo, run the work-order loop; the plan queue is `AskKim/A3-5` `docs/agent/state/REMAINING_WORK.md`, the owner queue is `AskKim/A3-5` `src/domain/humanAttentionRegister.ts`, and landings follow the Merge Train order in `AskKim/A3-5` `docs/agent/rules/LANDING.md`.

- An agent owns one branch and one landing through the Merge Train (`AskKim/A3-5` `docs/agent/rules/LANDING.md`), and lands only its own branch when its gates are green.

- An agent never merges another agent's branch, never pushes to `AskKim/Pedigree`, and never edits `AskKim/A3-5` `prompts/master_system_prompt.md` without explicit confirmation from the user (`AskKim/A3-5` `AGENTS.md` §1).

- Housekeeping is part of the order: the during-work and after-work rules, Kim's "Good Housekeeping" trigger and the removed/kept/why report live in [`docs/user-terms/HOUSEKEEPING.md`](https://github.com/AskKim/A3-5/blob/main/docs/user-terms/HOUSEKEEPING.md).

- Never touch a file Kim asked to keep, and never touch the live repo.

- A chat whose only leftovers are optional improvements is housekept, closed, and treated as done.
