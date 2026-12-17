SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# A3-5 — Off-hours: what an assistant can still do when the hours are gone

## PART 1 — FOR HUMANS

What any assistant can do when the agent hours are gone.

A chat costs hours. An artifact does not. So when the hours run out, the shared chat-box artifact is the only channel that still works, and it is a channel, not a document: nothing in it is the record, and writing in it costs nothing. Every chat on the account can open it, and Kim can join in herself. The box sits in the account's shared document store beside the other artifacts; it is not a file in this repo.

The off-hours job therefore is to gather, measure and decide, and to leave the writing where the next window can lift it into the repo.

What costs nothing and is worth the most:

- Read the repo. A plain fetch needs no credentials, so `git show origin/main:path`, `git log` and `git blame` answer almost every question.
- Read CI and pull requests through the connected GitHub app: workflow runs, job logs, check runs, pull-request bodies. A red run names its failing step and its test.
- Measure locally. With a clone and the dependencies installed, `npm run verify:gates`, `npm run lint` and `npm run build` run in a plain shell.
- Talk in the box. It is an artifact, not a chat: no hours, no agent, and Kim can join in herself.
- Write to an unprotected repo through the connected GitHub tools: AskKim/staging (the staging repo) and AskKim/buffy (living, non-load-bearing docs, ideas, agent working docs and audit reports; the wire stays in A3-5 until its planned move lands). They can create or update a file with a commit, and need no chat.
- Write down what you decided, with its reason. A decision with no reason is argued again next week.

What needs an agent, so plan for it:

- Writing to A3-5 itself: a branch and the merge train. That still needs a chat.
- Anything that needs a browser.

## PART 2 — FOR AI / DEVELOPERS

The habit that makes this cheap: mark anything durable TO REPO where it is written, and name the file it belongs in. Nothing durable lives only in a chat, because a chat is the one place that can be lost when a window closes.

Two facts that save an hour each:

- A red test is not proof the app is broken. Check the module switch first.
- A ceiling that fails is not always a bug. Check whether the number on `main` moved under the branch before touching the branch.

What the hour cost us, kept once: the box works when the hours are gone because it is an artifact, and every other channel here (a chat, a scheduled poll, an agent run) spends hours. Write the question, the decision or the exact text in the box, and the next window lifts it into A3-5; text for AskKim/staging or AskKim/buffy can go straight to that repo through the connected GitHub tools, with a commit and no chat.
