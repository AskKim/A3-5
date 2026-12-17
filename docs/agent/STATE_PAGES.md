SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Dev — State Pages

## PART 1 — FOR HUMANS

### The rule

No agent takes a job without a state page that another agent could pick up cold. Kim approved this as
a standing rule on 2026-12-14.

### What the page holds

Six things, and no more:

- which chat and which plan the work belongs to;
- what is done;
- what is in flight;
- what waits on whom;
- the files touched;
- the next exact step.

It is not a chat summary. It is the state of the work, written so a stranger can continue it.

It lives in the repo, or in the agent's own folder, and its name is chosen so a reader finds it without
asking. A page nobody can find is not a state page.

### How it is enforced

In three places.

It is named in `AR:` work-order briefs. It is checked at the end of a turn, before the work is called done. And an
agent that cannot name its state page has not finished.

The point is the cost of a memory wipe: with the page in place, a wipe costs a read, not the work.

### Kim's reason, in her words

Memory is what makes an assistant trustworthy on this team. If it wipes after she has taught it
everything, the teaching is redone. And it can wipe while she sleeps.

### Her condition for trust, in her words

A memory failure does not lose her trust, because hiccups happen and she has been in tech a long time.
What loses it is refusing to work the problem — not taking the drop, not doing the post-mortem, not
changing something so the next one does not happen.

The test is not "did it break". The test is "did it come back with the cause and the fix, and is the
fix in place". Two failures of the same kind is a refusal, not bad luck.

### Where the rule stands

This page is the rule, not the state-page index. The real index is the `state/` table in
[`docs/agent/README.md`](./README.md). The formal decision row in `docs/decisions/decisions.json` is not yet written:
that part waits until Kim confirms the wording.

## PART 2 — FOR AI / DEVELOPERS

**The rule, stated for a brief:** no agent takes a job without a state page that another agent could
pick up cold. Approved by Kim as a standing rule on 2026-12-14.

**The six fields of a state page:** the chat and the plan; what is done; what is in flight; what waits
on whom; the files touched; the next exact step. Not a chat summary.

**Where it lives:** in the repo, or in the agent's own folder. Named so a reader finds it without
asking.

**How it is checked:** it is named in `AR:` work-order briefs; it is checked at the end of a turn before the work
is called done; an agent that cannot name its state page has not finished.

**Why:** a memory wipe costs a read instead of the work. Kim's words: memory is what makes an
assistant trustworthy on this team, and it can wipe while she sleeps.

**Her condition for trust, in her words:** a memory failure does not lose her trust, because hiccups
happen and she has been in tech a long time. What loses it is refusing to work the problem — not
taking the drop, not doing the post-mortem, not changing something so the next one does not happen.
The test is not "did it break" but "did it come back with the cause and the fix, and is the fix in
place". Two failures of the same kind is a refusal, not bad luck.

**Status of the record:** this page is the rule. No row exists in `docs/decisions/decisions.json` for
it yet; that row waits on Kim confirming the wording, so `verify:decisions` covers nothing here.
