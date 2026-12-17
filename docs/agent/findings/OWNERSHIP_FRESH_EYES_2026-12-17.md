SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Ownership fresh-eyes read — 2026-12-17

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

This is a read-only check of [`docs/agent/team/OWNERSHIP.md`](../team/OWNERSHIP.md) on fresh
`origin/main` `0df4f93b8` (`0df4f93b8641536ed17623844a67a9ffb9081bd5`). All 25 lines (13 non-blank)
were read word for word. Every named path, link, name and claim was checked against the tree and the
rule pages it points to or overlaps: [`AGENTS.md`](../../../AGENTS.md),
[`WORKING_TOGETHER.md`](../rules/WORKING_TOGETHER.md), [`DECISIONS.md`](../team/DECISIONS.md),
[`HOUSEKEEPING.md`](../rules/HOUSEKEEPING.md), [`START_AS_A_NEW_ASSISTANT.md`](../rules/START_AS_A_NEW_ASSISTANT.md),
[`START_FAST.md`](../rules/START_FAST.md), [`team/README.md`](../team/README.md),
[`WIRE_HOWTO.md`](../team/WIRE_HOWTO.md), [`LANDING.md`](../rules/LANDING.md),
[`WORK_ORDER_PROTOCOL.md`](../rules/WORK_ORDER_PROTOCOL.md),
[`prompts/master_system_prompt.md`](../../../prompts/master_system_prompt.md),
[`AGENT_EXPECTATIONS.md`](../../../src/app/adminDocs/AGENT_EXPECTATIONS.md),
[`humanAttentionRegister.ts`](../../../src/domain/humanAttentionRegister.ts) and
[`teamWire.ts`](../../../scripts/lib/teamWire.ts). The page was not edited; no code or copy changed.

**Result: 8 breaks.**

**Fix status:** all 8 breaks fixed in commit `2266f63f6` (2026-12-17); none left open.

| Line | What the page says | What the tree shows | Fix in one sentence |
| --- | --- | --- | --- |
| 7, 15 | "Buffy runs the order of work and decides when a piece is finished." and "Buffy owns: the run plan, the work-order loop, the landing order, and the human queue." | `team/README.md` §The ladder names six people: "Bea and Bo are the assistants; Casey, Terry, Jamie and Frank work the queue with Kim." `START_AS_A_NEW_ASSISTANT.md:72` says "Bea and Bo are assistants; Bo is this one's predecessor in the same seat." `START_FAST.md:37-38` says "Bo is Buffy B. You sign `bea`, `bo`, `terry`, `jamie`, `frank` or `casey` — the roster is closed." `WIRE_HOWTO.md:12-17` uses Buffy A/B/C only as old aliases in parentheses; `scripts/lib/teamWire.ts:39,48-50` has the six person authors plus `chats` and maps only `buffy a`→`bea` and `buffy b`→`bo`. No current rule page defines a "Buffy" role; only `DECISIONS.md:85` still uses the name ("A higher-tier model's coding suggestions come to Buffy to judge and shape"). | Name the current team role or person and cite the page that defines it, instead of "Buffy". |
| 7 | "Buffy runs the order of work and decides when a piece is finished." | `AGENTS.md:112` (§5.4) says a work order or plan "is finished only after its goal is checked in the running app, never because its rows are ticked." `AGENTS.md:171-174` (§8) says "A work order is finished only when its commits are on `main`." No rule page gives a person or role the decision that a piece is finished. | Replace "decides when a piece is finished" with the completion test in `AGENTS.md` §5.4 and §8. |
| 9 | "A coding agent gets one work order in one chat. It writes its order down before it starts, and it cleans up after itself when it ends: branches, scratch files, test data." | `AGENT_EXPECTATIONS.md` §2 says how to pick up an order: claim it with `npm run plans:claim -- claim --plan workorder-<topic> --mine <label>`. `WORK_ORDER_PROTOCOL.md:31-34` saves `docs/plans/workorder-<topic>.yaml` only for a non-trivial feature (`>= 3 files` or `>= 3 steps`) or when asked to write a work order; `AGENTS.md` §8's claim applies to a plan file that exists. Docs-only briefs such as this one create no plan file (the run's `plans:sync` reported 0 new files and no plan was written). | Say the agent claims its plan file before starting when one exists, and writes a work order file only for a non-trivial feature (`WORK_ORDER_PROTOCOL.md`). |
| 13 | "Kim owns: licence, budget, tag, live deploy, and anything not already written down here." | `START_AS_A_NEW_ASSISTANT.md:130` and `START_FAST.md:42` say: "A fix is not an owner row. Look in `docs/decisions/decisions.json` ... If no rule covers it, or the rule agrees, it is a fix: do it now. Only a decision that is truly Kim's — her taste, her money, a name, a product call — becomes a row in `src/domain/humanAttentionRegister.ts`." `team/README.md` §How a taste call ends gives Bea final authority for taste-call disagreements after the three-step order: small calls stop at Bea and big ones reach Kim. | Limit Kim's catch-all to what the record names as hers (owner register and `DECISIONS.md`), not everything not written on this page. |
| 15 | "Buffy owns: the run plan, the work-order loop, the landing order, and the human queue." | No page defines "run plan", "work-order loop", "landing order" or "human queue" as Buffy's. The two queues in the tree are the plan queue `docs/agent/state/REMAINING_WORK.md` (`AGENT_EXPECTATIONS.md` §1) and the owner queue `src/domain/humanAttentionRegister.ts:12` ("The single source of the owner's queue"), whose rows the owner works and ticks (lines 46-48). Landings come only from the Merge Train (`LANDING.md:4-12`, `scripts/merge-train.ts`), and [`RULINGS_2026-12-13.md`](../team/RULINGS_2026-12-13.md) §Land one at a time says to sequence landings so one is in the train; neither names Buffy. | Name the queue or order meant and point to its page (`REMAINING_WORK.md`, `humanAttentionRegister.ts`, `LANDING.md`) and its current owner. |
| 17 | "An agent owns one branch and one pull request" | `LANDING.md:11` and `:81` say "You do not push to `main`, and you do not wait for a pull request or a review." `LANDING.md:105-106` says `npm run land` "never goes through a pull request." `prompts/master_system_prompt.md` §1 says "No pull request is needed." `DECISIONS.md:83` says CI runs on every pull request, including docs-only ones, but land docs-only work through the train instead. `START_AS_A_NEW_ASSISTANT.md:72` says "A coding agent owns one branch, one order, one landing." | Say one branch and one landing through the Merge Train (`LANDING.md`), not a pull request. |
| 17 | "and lands only its own branch, only when the order says land." | `AGENTS.md:171-174` §8 Landing Authority says any agent may commit, push and merge to `main` itself, and "A work order is finished only when its commits are on `main` ... so land it instead of asking." `prompts/master_system_prompt.md` §1 says any agent may commit, push and merge to `main` whenever it judges appropriate, without asking first. | Drop "only when the order says land": an agent lands its own finished branch when its gates are green, without waiting for the order to say land. |
| 19 | "An agent never merges another agent's branch, never pushes to `AskKim/Pedigree`, and never edits the master system prompt." | `AGENTS.md:27` says `prompts/master_system_prompt.md` is protected: "do not delete, move, or edit it without explicit confirmation from the user." `prompts/master_system_prompt.md:4` carries `DO_NOT_REMOVE_WITHOUT_CONFIRMATION` and §1 says "unless explicitly instructed by the user in the current prompt." `START_AS_A_NEW_ASSISTANT.md:143` also says "Never touch ... the master system prompt", so the pages disagree; `AGENTS.md` wins as canonical. | Add the explicit-user-confirmation exception (or point at `AGENTS.md` §1) instead of saying "never". |

### What matched

- All 25 lines (13 non-blank) were read. The page has one link,
  [`HOUSEKEEPING.md`](../rules/HOUSEKEEPING.md), and it resolves to
  `docs/agent/rules/HOUSEKEEPING.md`, which has both halves and Last-Edited 2026-12-17. The page names
  no commands, byte figures or numeric counts.
- Line 5 matches `START_AS_A_NEW_ASSISTANT.md:72` and `START_FAST.md:35`: Kim owns the decisions that
  cannot be undone — licence, money, tag, live deploy and a large change of plan (the page says
  "budget" in line 13; the owner-only budget ruling is consistent with it).
- Line 7's four queue names match `START_AS_A_NEW_ASSISTANT.md:72` and `team/README.md` §The ladder:
  Casey, Terry, Jamie and Frank work the queue with Kim.
- Line 9's cleanup list matches `HOUSEKEEPING.md` Part 2 ("After the work or at handoff": merge or
  delete temp branches, remove scratch and temp files, export or delete shelfable test data).
- Line 21 matches `HOUSEKEEPING.md`: the during-work and after-work rules, Kim's "Good Housekeeping"
  trigger phrase and the removed/kept/why report all live there, and the link target exists.
- Line 23 matches `HOUSEKEEPING.md` ("Do not touch a file Kim asked to keep, and do not touch the live
  repo"; Part 2: "Never touch a keep file or the live repo"). `AGENTS.md` §1 and
  `AGENT_EXPECTATIONS.md` §5 say `AskKim/Pedigree` is the live repo and agents are read-only there:
  no push, pull request, workflow dispatch or settings change. The page's "never pushes to
  `AskKim/Pedigree`" matches.
- Line 25 matches `HOUSEKEEPING.md` word for word: "A chat whose only leftovers are optional
  improvements is housekept, closed and treated as done."
- Line 19's "never merges another agent's branch" has no rule-page exception: `LANDING.md` has the
  Merge Train bot merge each `queue-*` branch, and an agent merges `origin/main` into its own branch.
- `WORKING_TOGETHER.md` adds no ownership rule that conflicts with this page, and the `DECISIONS.md`
  rulings on app behaviour (starter herd, ARBA identity, drawing depth, module hiding, importers) do
  not contradict its ownership lines, apart from the stale Buffy name noted above.
- `npm run audit:docs -- --check` and `npm run verify:agent-doc-links` pass; `git diff --check` exits
  0.

### Notes, not breaks

- `DECISIONS.md:85` still says "A higher-tier model's coding suggestions come to Buffy to judge and
  shape"; that is outside this page but is the only current page besides `OWNERSHIP.md` that still
  uses the Buffy name.
- "one work order in one chat" on line 9 matches `START_AS_A_NEW_ASSISTANT.md:72` ("one branch, one
  order, one landing") when read as one active order at a time; this chat has handled successive WOs
  in sequence, so it is not a lifetime limit.
- Line 13 says "budget" while line 5 and `START_FAST.md:35` say "money"; the budget ruling
  (`docs/plans/workorder-keeper-budget-direction.yaml`) puts budget decisions with Kim, so this is a
  wording difference, not a conflict.
- The page has no SPDX header or Last-Edited timestamp. Older team pages (`team/README.md`,
  `DECISIONS.md`, `STATE_OF_PLAY.md`) also omit them; `audit:docs` and `verify:licence` pass.

## PART 2 — FOR AI / DEVELOPERS

**Basis:** branch `work/ownership-fresh-eyes-2026-12-17` from fresh `origin/main`
`0df4f93b8641536ed17623844a67a9ffb9081bd5` (`0df4f93b8`), clean tree. Main moved during the job and
was merged before the queue push: `ea420c4ee` (`befe58dac` corrected `DECISIONS.md` wording and
`bf3cbab84` updated the TEAM_DECISIONS findings page; `DECISIONS.md:83` now says CI runs on every
pull request, including docs-only ones, but land docs-only work through the train instead, and
`DECISIONS.md:85` still names Buffy); `800b3ad0d` (`9503dfba2` fixed `WORK_ORDER_PROTOCOL.md` and
the failed-branch rescue landed; the cited `WORK_ORDER_PROTOCOL.md:31-34` text is unchanged); and
`12ab1dc2e` (the docs-move inventory and modules-and-overlaps fresh-eyes pages landed). The README
conflicts kept both incoming rows and the `OWNERSHIP` row, and no break changed. Subject:
`docs/agent/team/OWNERSHIP.md`, 25 lines, 13 non-blank. Subject not edited; only this findings page
and two README rows were added.

### Fix status

- Break 1 (lines 7, 15) — fixed in `2266f63f6`: "Buffy" is replaced by the assistants Bea and Bo, linked to `team/README.md` §The ladder; line 15 names the assistants and points to `REMAINING_WORK.md`, `humanAttentionRegister.ts` and `LANDING.md`.
- Break 2 (line 7) — fixed in `2266f63f6`: "decides when a piece is finished" is replaced by the completion test in `AGENTS.md` §5.4 and §8 (goal checked in the running app and commits on `main`).
- Break 3 (line 9) — fixed in `2266f63f6`: the agent claims its plan file before starting when one exists, and writes a work order file only for a non-trivial feature (`WORK_ORDER_PROTOCOL.md`).
- Break 4 (line 13) — fixed in `2266f63f6`: Kim's catch-all is limited to the decisions the record names as hers (owner register `humanAttentionRegister.ts` and `DECISIONS.md`), and Bea's final authority on taste calls after the three-step order is noted, with "a fix is not an owner row".
- Break 5 (line 15) — fixed in `2266f63f6`: the plan queue is `REMAINING_WORK.md`, the owner queue is `humanAttentionRegister.ts`, and landings follow the Merge Train order in `LANDING.md`.
- Break 6 (line 17) — fixed in `2266f63f6`: one branch and one landing through the Merge Train (`LANDING.md`), not a pull request.
- Break 7 (line 17) — fixed in `2266f63f6`: "only when the order says land" is dropped; the agent lands its own branch when its gates are green.
- Break 8 (line 19) — fixed in `2266f63f6`: the master-prompt rule now carries the explicit-user-confirmation exception and points to `AGENTS.md` §1.

### Commands run

| Command | Result |
| --- | --- |
| `npm run rules:load` | Exit 0; loaded `AGENTS.md`, `GEMINI.md`, `prompts/master_system_prompt.md` in that order and wrote the receipt. |
| `npm run plans:sync` | PASS at `0df4f93b8`; one warning for the stale claim `workorder-android-sign-in-return`. |
| `npm run audit:docs -- --check` | Exit 0; 4622 files scanned, 70 README(s), 0 finding(s), final run after this page, both README rows and the merged main. |
| `npm run verify:agent-doc-links` | PASS; 3337 Markdown links across 491 files and 216 fragments, final run after this page, both README rows and the merged main. |
| `npm run verify:licence` | PASS; AGPL-3.0-or-later licence, Apache-2.0 option and CI check intact. |
| `git diff --check` | Exit 0. |

### Line coverage

| Lines | Checked against | Outcome |
| --- | --- | --- |
| 1-4 | Title, PART 1 heading, other team pages / `audit:docs` | Title fine; no SPDX header (note, not a break). |
| 5 | `START_AS_A_NEW_ASSISTANT.md:72`, `START_FAST.md:35`, `DECISIONS.md`, `AGENTS.md` live-hosting/tag rules | Kim's undoable list matches. |
| 7 | `team/README.md` §The ladder, `START_AS_A_NEW_ASSISTANT.md:72`, `START_FAST.md:37-38`, `WIRE_HOWTO.md:12-17,70-72`, `teamWire.ts:39,48-50`, `AGENTS.md:112,171-174`, `DECISIONS.md:85` | Queue names match; "Buffy" role is a break (with line 15); completion decision is a break. |
| 9 | `AGENT_EXPECTATIONS.md` §2, `WORK_ORDER_PROTOCOL.md:31-34`, `AGENTS.md` §8, `HOUSEKEEPING.md` Part 2, `START_AS_A_NEW_ASSISTANT.md:72` | "writes its order down" is a break; order/branch and cleanup match. |
| 11-13 | PART 2 heading; `START_AS_A_NEW_ASSISTANT.md:130`, `START_FAST.md:42`, `team/README.md` §How a taste call ends, `DECISIONS.md` | Kim's list matches; "anything not already written down here" is a break. |
| 15 | `AGENT_EXPECTATIONS.md` §1, `REMAINING_WORK.md`, `humanAttentionRegister.ts:12,46-48`, `LANDING.md:4-12`, `RULINGS_2026-12-13.md`, `team/README.md` | "Buffy" is a break; queue/landing order terms are a break. |
| 17 | `LANDING.md:11,81,105-106`, `prompts/master_system_prompt.md` §1, `DECISIONS.md:83`, `START_AS_A_NEW_ASSISTANT.md:72`, `AGENTS.md:171-174` | "one pull request" and "only when the order says land" are breaks; own-branch rule matches. |
| 19 | `AGENTS.md:27`, `prompts/master_system_prompt.md:4` and §1, `START_AS_A_NEW_ASSISTANT.md:143`, live-repo rules | No-other-branch-merge and live-repo match; master-prompt "never" is a break. |
| 21 | `HOUSEKEEPING.md` Part 1/2, link resolution | All matches; link resolves. |
| 23 | `HOUSEKEEPING.md` Part 1/2, `AGENTS.md` §1, `AGENT_EXPECTATIONS.md` §5 | Matches. |
| 25 | `HOUSEKEEPING.md` Part 1/2 | Matches word for word. |
