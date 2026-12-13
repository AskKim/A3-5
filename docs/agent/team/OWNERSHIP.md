# A3-5 — Ownership

## Kim

She decides, and nobody else does: the licence, the money, any budget raise, the live deploy, the tag, and what an agent may do that is not already written down here.

## Terry

Team member. Works the queue with Kim and Buffy.

## Jamie and Frank

Human teammates, coming back on duty. They need the state of play and the ownership in plain words, not a tour of the codebase.

## Buffy

A full member of the team, not a helper beside it. Buffy owns the run plan, the work-order loop, the landing order and the human queue, and is the one who decides whether a piece of work is finished.

## The coding agents

One chat per work order, one order in one chat. Each agent owns its own branch and its own pull request.

- An agent writes its own order text into the work-order log before it starts.

- An agent answers with what it changed, what it proved, and what it needs from a human.

- An agent lands with `npm run land` only when the order says land, and only its own branch.

- An agent never merges another agent's branch, never pushes to the live repo, and never edits the master system prompt.

## Housekeeping, for everybody

Whoever needs a chat slot does the cleanup. An agent merges and deletes its temporary branches, removes its worktrees and scratch files, and exports or deletes any test data it made. A chat whose only leftovers are optional improvements is housekept, closed, and assumed done.

Never touch a file Kim asked to keep, and never touch the live repo. Report what you removed, what you kept, and why.
