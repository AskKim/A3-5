SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# A3-5 — What to keep, what to drop, and how to decide

**Last-Edited Timestamp:** 2026-12-13

## PART 1 — FOR HUMANS

The format of a note is easy. The judgement is the part a new assistant cannot work out alone, so this page is the judgement written down: what is worth keeping, what is not, and the questions that decide it.

It applies to assistants' notes as much as to repo pages. A chat's memory dies with the chat. Scratch files die with the session. What survives is what someone wrote into the repo, so anything that fails these questions should not be written at all, and anything that passes them should be written the same hour.

## PART 2 — FOR AI / DEVELOPERS

### The four questions
Ask them in this order, and stop at the first that settles it.

1. **Will a new assistant be wrong without it?** If yes, it is durable. It goes in the repo, in a page a newcomer is told to read.
2. **Can it be re-derived in under five minutes by measurement?** If yes, do not store the number; store the command. A tip hash, a test count and a file listing are all one command away, and every stored copy of them will be wrong by lunchtime.
3. **Will it be false after the next landing?** If yes, it is state, not knowledge. Keep it in scratch or in the team folder's state page, dated, and expect it to be replaced rather than corrected.
4. **Is it a decision or a fact?** Decisions keep the reason and the person. Facts keep the commit and the base they were measured at. A fact without a commit is a rumour; a decision without a reason will be argued again.

### What we keep
- A ruling, with the reason, in the owner's own terms, and where it is enforced (a test, a gate, a file).
- A trap that cost time: the symptom, the cause, and how to notice next time. The third part is the one that pays.
- Where a thing lives: which file holds the number, who owns the surface, which page a newcomer reads.
- The command that produces a number, rather than the number.
- The shape of a failure: what the log said, what it meant, what was wrong underneath.

### What we drop
- Anything on its way to being true: the current tip, the count that is about to change, today's list of open branches.
- Anything the code says better than prose does. If a reader can open the file, do not paraphrase it.
- Anything that only mattered during one conversation and has no second reader.
- Duplicated rules. Two copies of a rule is how a rule stops being read — link instead.

### How to write one
- One page, one subject, and a title a stranger can search for.
- Date the page and name the commit it was true at.
- Supersede, never silently rewrite. A wrong page that is marked superseded teaches more than a deleted page.
- When two assistants write the same page, keep both, mark each as one of two, and merge on evidence rather than on seniority.
- End with how to notice next time, or the page is an anecdote.

### The judgement question, in one line
Would the next person be able to do this work without asking anyone? If yes, it is written well enough. If they would have to ask, the missing sentence is the one to add — not a longer explanation of everything else.
