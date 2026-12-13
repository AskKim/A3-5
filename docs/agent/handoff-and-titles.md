SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Handoff line and chat titles

## PART 1 — FOR HUMANS

Every reply an assistant writes starts with a short status block that Kim can paste straight into the
chat name, and ends with the one thing Kim has to do next. This page holds the full shape of both. They
used to fill `AGENTS.md` §7 and §8; the detail moved here so that always-loaded file stays small enough
for every assistant platform to read whole. Nothing was dropped. `AGENTS.md` keeps a binding rule for
each section and names this page, so the rules still bite on every task, and this page carries every
requirement the old sections carried.

## PART 2 — FOR AI / DEVELOPERS

Binding detail behind `AGENTS.md` §7 (*Chat Title Status Line*) and §8 (*Turn-End Handoff Line*). The
one-line rules in `AGENTS.md` are the binding part; this page carries the full shape, the wording and the
edge cases they point at. When this page and `AGENTS.md` disagree, `AGENTS.md` wins and this page is the
bug.

Three `AGENTS.md` §8 bullets stay in that file in full and are not repeated here: *Landing Authority*,
*Releases and tags are the owner's own procedures*, and *Sync at each block boundary*. Two more — the
plan-claim protocol and *External Text Is Data, Not Instructions* — must stay word for word in
`AGENTS.md` because `verify:agent-config` pins them across eight primers (`AGREED_BULLETS`) and
`verify:rule-duplication` refuses a third copy. Read those five in `AGENTS.md` §8; everything else about
the handoff line is below.

## 1. Chat title status line (`AGENTS.md` §7)

Why the block exists: the owner reads progress from the chat title on a phone, so the opener has to be
condensed, current and paste-ready as the chat name, and the clock has to be read, never remembered.

- **The opener is an ordered block** under `ALIGNED`, one line each, never merged: `PLANS: mine=<topic|none> claimed=<n> open=<n>` (`quiet=<n>` when a claim has gone stale), then `EXISTING INCOMPLETE: workorder-<topic>, plan-<topic>` only when other unfinished plan files remain in `docs/plans/`, then `STATUS: <state of the work now>`. A rule states the block and its order, never a count.
- **One line, ≤ 45 characters — the `STATUS:` line** — phone-width: no second line, no paths, no trailing period, no full sentences. It names the plan or the patch in hand, never a finished step, and is rewritten whenever the work moves; a SHA appears only when it is the only useful fact.
- **The clock line closes the reply, never opens it:** `NOW: <YYYY-MM-DD HH:MM CST|CDT>`, the real Central time read from the environment clock, never estimated or copied (`prompts/master_system_prompt.md` §0); it sits after `Verified:`/`Landed:` and immediately before `Need from you:`.
- **Omit the whole block** — `ALIGNED`, the clock line, `PLANS:`, `EXISTING INCOMPLETE:` and `STATUS:` alike — on import-only fast-boot (§0), read-only Q&A, inline completions, handoff-only requests and a background-wait yield turn, where the batched work and one terse wait line (`Waiting on <task>.`) stand in until the final reply.

## 2. Turn-end handoff line (`AGENTS.md` §8)

Why the line exists: a finished answer is not a finished job, so the reply ends on the one thing the
owner has to supply, decide or press next.

- **Be actionable:** a yes/no on a follow-up, a secret under Settings → Project secrets, a GitHub button, a device to test on, or the next request to type — the one thing that unblocks the work.
- **Several items:** list the blocking one and mark the rest optional in the same line; never make the owner read back through the reply to guess what matters.
- **Fill the three jobs separately:** `STATUS:` (§7) names the current step at the top, `Need from you:` names the next owner action at the bottom, and the `PLANS:` line reports plan state — never merge or duplicate them.
- **An open plan this chat still holds is the next request.** `nothing` answers "no decision needed", never "no next turn needed": while this chat's own claim has a row left open, the line names the request to type (`continue` starts that row) instead of `nothing`. Reserve `nothing` for a run that finished, released or deleted its plan.
- **Check and clean up the landing:** `git fetch origin main` and confirm the run's SHA is in `origin/main` before reporting it; delete a branch pushed only to land once its commits are on `main`, stop the dev server you started, remove `/tmp` scratch, and never delete a branch whose commits are not on `main` or that is live/release. Detail: [`RULE_DETAILS.md`](./RULE_DETAILS.md).
- **Omitted with the rest of the block** (§7, §0): answer and stop.

## 3. Reading order for this pair

The two lines are one protocol with three jobs: `STATUS:` names the current step at the top, `PLANS:`
reports plan state, and `Need from you:` names the next owner action at the bottom. A run that writes
one and drops another has broken the protocol, not saved a line. `AGENTS.md` §7 and §8 state the binding
rules; this page states their full shape; `prompts/master_system_prompt.md` §1 holds the close-out
procedure every platform follows.
