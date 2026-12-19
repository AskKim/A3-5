SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Lessons — 2026-12-13 (1 of 2)

**Last-Edited Timestamp:** 2026-12-18

**This is one of two lessons logs.** Bea is writing hers in
`LESSONS_BEA_2026-12-13.md` (not in the repo tree). The two are merged into one log later, so each
lesson keeps its own voice and neither is edited into the other. Lesson 8 was replaced on 2026-12-16.

## PART 1 — FOR HUMANS

Eleven lessons (numbered 1–11), written down so I stop repeating them. Each one is a rule for how
to run the agents, not a note about the repo. The cost is what it cost that day, in plain terms; the last
line of each lesson says how to notice the same shape coming.

## PART 2 — FOR AI / DEVELOPERS

### 1. Check whether it is a rule before you make it a policy question
**What happened.** A gate changed the not-found page from "redirect to the hub" to "say the address was
wrong". I put it in Kim's queue as a decision. The decision log has no such rule: the old behaviour
existed only as a line inside a check script.
**What it cost.** A round trip to Kim and a decision question that was never hers, while a fix sat
waiting.
**The rule.** Before a question goes to Kim, check the decision log and the register for the rule it
would contradict. If no rule exists, it is a fix, and a fix is mine.
**How to notice next time.** If the only source of the old behaviour is code or a script, it is a fix. A
ruling has a row, a date and an owner.

### 2. A missing proof is agent work, not a permission ask
**What happened.** The restore fix waited on a browser walk. I asked "may I?" instead of "how do I get
the walk".
**What it cost.** The fix stayed unproven while a question waited for an answer that changed nothing.
**The rule.** When work stalls on verification, the next message is a brief that builds or runs the
proof — never a request for permission.
**How to notice next time.** A draft message that starts with "may I" and ends at a check is the tell.

### 3. Agents claim they cannot drive a browser. They can.
**What happened.** A brief reported that it could not open the app. The Cloud browser refuses localhost
and 127.0.0.1; a served preview hostname works.
**What it cost.** A screen check was nearly dropped from a brief that needed it.
**The rule.** Every brief that needs a screen check carries: load the browser tools, serve the build,
open at 390 and 1280, drive the flow, and write the exact refusal if it still fails.
**How to notice next time.** "Cannot open a browser" without a hostname in the sentence is a brief
problem, not a tool problem.

### 4. A red on `main` stops landings, not work
**What happened.** `main` went red on a wire entry. I kept working, but on the branch only.
**What it cost.** A plan change mid-run: nothing could land, so work had to be chosen for the branch.
**The rule.** Switch every chat to branch-only work: findings walks, splits with their own tests,
room-finding that moves no ceiling. Commit, never queue. If it cannot be done without changing
behaviour, a ceiling or a gate, stop and say why.
**How to notice next time.** The first question on a red lane is "what can be done without a landing",
not "who fixes this".

### 5. Read CI before quoting CI
**What happened.** I repeated a "no gate measures the shipped build" line, and a "plan check is red"
line, and both were wrong: CI does run the size check on a root-path build, and the plan check only
fails on a shallow clone (one commit of history).
**What it cost.** Two wrong statements that other people could have acted on.
**The rule.** Read the run, the job and the step before you say what CI does. A failing early step skips
every later step, so one small doc failure can hide the build and every size check behind it.
**How to notice next time.** A CI claim with no run id, job name or step name is a guess.

### 6. Budgets are never the fix for a budget problem
**What happened.** A chunk ceiling wall looked like a reason to raise the ceiling.
**What it cost.** Time spent looking at the ceiling instead of at the repeated thing.
**The rule.** The 440-byte wall was cleared by 1,109 bytes of real deduplication, not by a raised
ceiling. When a wall appears, look for the repeated thing first.
**How to notice next time.** If the first idea is a number in `scripts/chunk-budget.json`, stop.

### 7. Verification gaps that nobody owns become walls
**What happened.** The store split could not be proven safe with what we have, so it turned into a
question for Kim.
**What it cost.** A question that should have been a tool.
**The rule.** The durable answer is to build the proof tool — a recorded replay of keeper flows — and
then the question disappears.
**How to notice next time.** A question whose answer would be "we cannot show that" is a missing tool.

### 8. Results go to the wire through a chat; prose goes in the chat box, for free
**What happened.** A lot of what was said about the work — the running commentary and the little
exchanges — was written in agent turns, which spend hours and tokens. The durable results already have
a home: the repo wire and the state page, written by the chat that did the work. The loose talk has a
home too: the Dev chat box artifact, which costs nothing.
**What it cost.** Time and hours spent on words no future chat will ever read.
**The rule.** When work finishes, the chat that did it writes the result to the wire in the repo, with
the proof and one entry signed `bo`. Anything that is commentary, banter or half-formed thinking goes
in the chat box artifact. Do not spend agent hours on prose. Email is a way to wake a teammate. It is
not a last-ditch option; it is a tool to use. When you cannot solve something another way, or a
teammate is not answering on the wire or the ask line for any reason, send the wake email. A team left
asleep too long becomes a real problem. Email wake is for simple needs as well as emergencies: it
skips the polling wait and reaches a teammate now. It is not set up or monitored yet, so do not plan
work around it and do not build self-maintenance on it. Even so, never hesitate to use it when a
teammate is stuck or quiet.
**How to notice next time.** If a paragraph would not change what the next chat does, it belongs in the
chat box, not in a brief and not in a turn. If a teammate is not answering on the wire or the ask line
and the work is stuck, send the wake email instead of waiting for the team to wake on its own.

### 9. If it is only in my notes, nobody has it — not even my own agents
**What happened.** Kim had to ask "what did you do with that". The answer was in a chat, not in the repo.
**What it cost.** A ruling lived only in a chat; each new chat starts blank, so a reader had nothing.
**The rule.** A ruling is only durable when it is (a) a file in the repo, (b) landed, and (c) pointed at
by the briefs and the wire. Every brief opens by naming the file the agent must read before touching
anything. A ruling that arrives mid-conversation goes to the repo the same hour, not at the end of the
day. If a page is drafted but unlanded, say so out loud: "not durable yet".
**How to notice next time.** If the answer needs my memory to be understood, it is not written down.

### 10. The power to look is mine, and a read is not chat work
**What happened.** I asked Kim whether I could count the repo's screenshots myself, then did it in a
minute: 1,867 pictures on `main`, 835 named in docs, 1,032 named nowhere, broken down by folder. A
read that simple never needed a chat.
**What it cost.** A round trip to Kim and a wait, for a step I can do in one go.
**The rule.** I can read and search the repo, count files, fetch `origin/main`, read a CI run's jobs
and logs, use the GitHub app tools, and drive the preview in the browser at 390 and 1280. When the
next step is to look, look. Hand a chat the work that writes, builds or tests code.
**How to notice next time.** If the next sentence is "let me check", check. If it is "change it and
prove it", send it.

### 11. The files that go stale while I sleep are read at every poll
**What happened.** A fresh chat reads the start page once and then works from memory. Memory does not
last a day. The pages that change while a chat is idle were read once and never again.
**What it cost.** Stale facts, redone work, and a chat that did not know a ruling had changed.
**The rule.** At the start of every polling cycle or wake, before deciding what to do, read the short
list: `docs/agent/MEMORY_JOGGER.md`, all four per-assistant files in your own `AskKim/buffy`
`agent/per-assistant/<your name>/` folder (`memory.md`, `tasks.md`, `scratch.md`, `self.md`), your own wake card under `docs/agent/team/wake/`,
`docs/agent/team/wire/INDEX.md` and your own wire file, `docs/agent/team/ask/INDEX.md`,
`AskKim/buffy` `agent/team/STATE_OF_PLAY.md`, and the newest `AskKim/buffy` `agent/team/RULINGS_*.md` page. When looking
for work, also `docs/agent/state/REMAINING_WORK.md` and `docs/agent/state/IDLE_WORK.md` (now `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`). When closing
a row, `docs/agent/state/FRIEND_READY_FLOOR.md`. Inside one turn they do not change, so once per poll
is enough. A fresh read is cheaper than a redone job.
**How to notice next time.** If you are about to act on something you remember rather than something
you read this poll, read it first.
