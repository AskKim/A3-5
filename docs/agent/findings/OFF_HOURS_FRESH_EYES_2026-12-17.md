SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Off-hours fresh-eyes read — 2026-12-17

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

This is a read-only check of `docs/agent/rules/OFF_HOURS.md` (now `AskKim/buffy` `agent/TOKEN_FREE_WORK.md`) on fresh
`origin/main` `4a65708fb` (`4a65708fbbb0b42e6b63ddb667b193277f290ea5`). All 37 lines (23 non-blank)
were read. Every named command, repo and claim was checked against the tree, the connected GitHub
tools and `AskKim/buffy`. The page names no Markdown links, paths, quotes, counts or commits. The
source page was not edited; docs only. No code or copy changed.

**Result: 3 breaks.**

**Fix status (2026-12-17):** all 3 breaks fixed in `5687f6191`; the reusable copy `AskKim/buffy/agent/TOKEN_FREE_WORK.md` fixed in `f748d5ecd`. None left open.

| Lines | What the page says | What the tree shows | Proposed wording |
| --- | --- | --- | --- |
| 8 | "What either Buffy can do when the agent hours are gone." | The team now has three coding assistants: Bea, Bo and Casey. `docs/agent/team/README.md` says "The people: ... Bea and Bo are assistants; Casey, Terry, Jamie and Frank work the queue with Kim" and "Bea, Bo and Casey are Kim's coding team"; `docs/agent/rules/START_FAST.md` says "Casey works the queue. Bo is Buffy B."; `docs/agent/rules/START_AS_A_NEW_ASSISTANT.md` names "Bea, Bo and Casey"; `docs/agent/rules/WORKING_TOGETHER.md` binds "bea, casey, bo and any future one"; the `AskKim/buffy` README is titled "Buffy" and says "Shared docs for the Buffy team (Bo, Bea, Casey)". The old two-seat labels `Buffy A` / `Buffy B` are now legacy aliases for `bea` / `bo` (`scripts/lib/teamWire.ts:49-50`, `docs/agent/team/ASK.md:41`). "either Buffy" names two. | "What any assistant can do when the agent hours are gone." |
| 20 | "Write to an unprotected repo through the connected GitHub tools: AskKim/Misc (the staging repo) and AskKim/buffy (non-structural docs, the wire, each assistant's chat logs)." | The `AskKim/buffy` `main` tree at `d88d2cd38` has only `README.md`, `agent/`, `archive/`, `audits/` and `ideas/`; it has no wire folder and no chat-log folder. Its README says it holds "living docs, ideas, agent working docs and audit reports that are not load bearing and are not staging", and "Rules, findings, decisions and the record of truth stay in `AskKim/A3-5`." The wire is still in A3-5 at `docs/agent/team/wire/` (7 author files plus `INDEX.md`): `docs/agent/team/DECISIONS.md:33` and decision `2026-12-16-team-prose-in-buffy-wire-and-ask-move-later` in `docs/decisions/decisions.json:1612` say moving the wire and ask line to buffy "is a plan, not done"; `docs/agent/team/MISC_BRIDGE.md` lines 17-21 and 150-152 say the same. Assistant recovery logs sit in `AskKim/Misc` `logs/<assistant>/` (`MISC_BRIDGE.md` lines 36-39), not in `AskKim/buffy`. The `AskKim/Misc` staging role and the create/update-file-with-a-commit tool match (`GITHUB_CREATE_OR_UPDATE_FILE_CONTENTS`, `GITHUB_COMMIT_MULTIPLE_FILES`). | "Write to an unprotected repo through the connected GitHub tools: AskKim/Misc (the staging repo) and AskKim/buffy (living, non-load-bearing docs, ideas, agent working docs and audit reports; the wire stays in A3-5 until its planned move lands). They can create or update a file with a commit, and need no chat." |
| 25-26 | "Writing to A3-5 itself: a branch, its checks and the merge train. That still needs a chat." / "Anything that runs the gate scripts or needs a browser." | The same page at line 18 says `npm run verify:gates`, `npm run lint` and `npm run build` "run in a plain shell". `package.json` defines `verify:gates` (`tsx scripts/run-gates.ts`), `lint` (`tsc --noEmit`) and `build` (`vite build`); `scripts/gates.json` holds 57 gate entries on the merged tree (56 at the read base, plus `verify:hands-off`); `AGENTS.md` §5.3 says a Markdown-only change "needs only `npm run verify:gates` locally". Gate scripts therefore do not need an agent; writing a branch to A3-5 and running the Merge Train do, and a cloud chat needs the connected GitHub push (`docs/agent/rules/LANDING.md:74-78,87`). | "Writing to A3-5 itself: a branch and the merge train. That still needs a chat." / "Anything that needs a browser." |

### What matched

- Header and shape: the title `A3-5 — Off-hours: what an assistant can still do when the hours are
  gone` and the two halves match the docs contract; `docs/README.md:521` and
  `docs/agent/README.md:152` already index the page on the landing tree. No Markdown links, named file paths, quotes,
  counts or commits appear in the page, so there were none to resolve or count.
- Line 10: "A chat costs hours. An artifact does not", the box as a channel and not a document,
  nothing in it is the record, and writing in it costs nothing match
  `docs/agent/MEMORY_JOGGER.md:18`, `docs/agent/rules/WORKING_TOGETHER.md` rule 4,
  `docs/agent/rules/MEMORY_AND_JUDGEMENT.md` ("the chat box ... Working memory ... is allowed and
  is not the record") and `docs/agent/team/CHANNEL.md` ("The wire and the Dev chat box artifact").
  "Every chat on the account can open it" and "the account's shared document store" are platform
  facts with no A3-5 record that contradicts them. "It is not a file in this repo" is true: the
  page is not in the tree.
- Line 12: gathering, measuring and deciding, with the writing left where the next window can lift
  it into the repo, matches `MISC_BRIDGE.md` (staging lift by a chat) and `WORKING_TOGETHER.md`
  rule 4.
- Line 16: "A plain fetch needs no credentials" and the `git show origin/main:path`, `git log` and
  `git blame` examples match `docs/agent/rules/WHAT_AN_ASSISTANT_CAN_DO.md` lines 15-17 and the
  cloud-chat no-credentials rule in `LANDING.md:74-78` and `CHANNEL.md`.
- Line 17: the connected GitHub tools cover workflow runs, jobs, job logs, check runs and
  annotations, and pull-request lists, bodies and files. Job logs carry the failing step and its
  test.
- Line 18: all three named commands exist in `package.json` (`verify:gates`, `lint`, `build`) and
  need only a clone with dependencies installed. The contradiction with lines 25-26 is break 3.
- Line 19: the box is an artifact, not a chat, and Kim can join in, the same as line 10.
- Line 20 (other than break 2): `AskKim/Misc` is the public staging shelf (`MISC_BRIDGE.md`),
  `AskKim/buffy` is the public living-docs repo assistants may edit directly with their own GitHub
  tools, and the connected GitHub tools can create or update a file with a commit.
- Line 21: the reason is kept with a decision, and a decision with no reason is argued again,
  matching `MEMORY_AND_JUDGEMENT.md` ("a decision without a reason will be argued again") and
  `docs/agent/team/DECISIONS.md` ("Each line keeps its reason", "so it is not argued twice").
- Line 30: the `TO REPO` habit matches `docs/agent/team/ask/casey.md:28` ("without a TO REPO line a
  finding dies at the next context clear"); "Nothing durable lives only in a chat" matches
  `START_AS_A_NEW_ASSISTANT.md` and `MEMORY_AND_JUDGEMENT.md`.
- Line 34: the module switch exists (`MODULE_STATUS` in `src/app/moduleHiderIds.ts`,
  `docs/agent/rules/HIDE_MODULE.md`); 32 modules are hidden at rest in the keeper build
  (`MEASURING.md`), so "check the module switch first" matches the tree.
- Line 35: `MEASURING.md` § *When a ceiling is red* says a red ceiling means the build in front of
  you is bigger than the recorded one, and the ceiling may move with `main` or under the branch;
  its allowed moves are cut dead weight, re-record with the reason in the commit, or ask Kim.
  The advice matches the tree.
- Line 37: the box as the no-hours channel matches line 10; the next window lifting text into
  A3-5 and commits to `AskKim/Misc` or `AskKim/buffy` through the connected GitHub tools match
  `MISC_BRIDGE.md` and `MEMORY_JOGGER.md:18`; a scheduled poll is a scheduled wake that runs the
  assistant (`CHANNEL.md` lines 62-64) and spends hours like an agent run.

### Notes (not counted as breaks)

- The page has no `**Last-Edited Timestamp:**` line; `npm run audit:docs -- --check` passes and
  other rules/team pages such as `CHANNEL.md` and `MEMORY_JOGGER.md` also omit it. Not counted.
- The reusable copy `AskKim/buffy/agent/TOKEN_FREE_WORK.md` (`main` `d88d2cd38`) has the same
  contradiction: "the project's checks, lint and build run in a plain shell" against "Anything
  that runs the project's gate scripts or needs a browser to click." It is outside the A3-5 tree
  and this page; not edited, noted only.
- The "no chat" write claim at lines 20 and 37 matches `MEMORY_JOGGER.md:18` and
  `TOKEN_FREE_WORK.md`; the A3-5 tree cannot itself test tool access with no chat open. What
  `WHAT_AN_ASSISTANT_CAN_DO.md` describes is a GitHub app, a cloud browser and a preview server
  the assistant already holds. Left as the tree states it, noted.
- "the shared chat-box artifact is the only channel that still works" (line 10) is read as the
  only chat channel; the same page lists no-chat GitHub reads and writes at lines 17, 20 and 37.
- `AskKim/buffy` `agent/` also holds `CROSS_TALK_FINDINGS.md`, `HELP_DOC_MEANINGS.md`,
  `IDLE_WORK_SHAPES.md`, `MOVED_FROM_A3_5.md`, `RECAP_TEMPLATE.md` and `TOKEN_FREE_WORK.md`;
  the tree has `archive/`, `audits/` and `ideas/` folders.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Fresh `origin/main` `4a65708fbbb0b42e6b63ddb667b193277f290ea5` (`4a65708fb`), fetched
at the start of the read. `docs/agent/rules/OFF_HOURS.md` is 37 lines (23 non-blank); its last
change is `aa2b935cb` on 2026-12-17 04:08:10 UTC (2026-12-16 22:08 CST) and the change before it
is `53e9b2193` on 2026-12-14 16:47:09 UTC. External snapshot: `AskKim/buffy` `main` at
`d88d2cd3831ec74ffb53e368d81bb27cdea37d2d` (`d88d2cd38`). Before landing, the branch merged fresh
`origin/main` `2c8c0f566` and then `a60122a28`; two queue pushes were parked as
`failed-1797503212394-9ae604b6f` and `failed-1797503495695-5afc8371f` on conflicts in
`docs/README.md` and `docs/agent/README.md`, resolved by keeping both sides' rows. The merge
added `verify:hands-off` (57 gate entries) and shifted the cited README and `MISC_BRIDGE.md` line
numbers, which were rechecked on the merged tree. Read-only on `OFF_HOURS.md`; docs only; no code, copy, decision, gate or test changed.

**Commands and probes.**

| Check | Result |
| --- | --- |
| `git fetch origin main`, `git rev-parse origin/main` | `4a65708fbbb0b42e6b63ddb667b193277f290ea5` at read start |
| `wc -l` and non-blank count on `OFF_HOURS.md` | 37 lines, 23 non-blank |
| `git log -1 --format='%h %ad %s' --date=iso -- docs/agent/rules/OFF_HOURS.md` | `aa2b935cb 2026-12-17 04:08:10 +0000 docs(rules): say unprotected repos take writes through the connected GitHub tools with no chat`; previous `53e9b2193 2026-12-14 16:47:09 +0000` |
| `git show aa2b935cb -- docs/agent/rules/OFF_HOURS.md` | 4 insertions, 4 deletions: added the unprotected-repo bullet, replaced the old "what needs an agent" list (repo writes, `npm run land`, browser) with the A3-5 branch/checks/merge-train line and the gate-scripts/browser line, and added the Misc/buffy tool sentence to line 37 |
| `package.json` scripts and `scripts/gates.json` | `verify:gates` (`tsx scripts/run-gates.ts`), `lint` (`tsc --noEmit`), `build` (`vite build`), `land` (`tsx scripts/land.ts`) exist; `scripts/gates.json` has 57 entries on the merged tree (56 at the read base; `verify:hands-off` added on main) |
| Connected GitHub tool listing | workflow runs, jobs, job logs, check runs and annotations, pull-request lists/bodies/files, `GITHUB_CREATE_OR_UPDATE_FILE_CONTENTS` and `GITHUB_COMMIT_MULTIPLE_FILES` exist |
| `GITHUB_GET_A_TREE` `AskKim/buffy` `main` | `d88d2cd38`; files/folders: `README.md`, `agent/`, `archive/`, `audits/`, `ideas/`; no wire or chat-log folder |
| `GITHUB_GET_REPOSITORY_CONTENT` `AskKim/buffy` | `README.md`, `agent/TOKEN_FREE_WORK.md`, `agent/IDLE_WORK_SHAPES.md` read |
| `docs/agent/team/wire/` and decision probe | wire holds `INDEX.md` plus 7 author files; `DECISIONS.md:33` and `decisions.json:1612` record `2026-12-16-team-prose-in-buffy-wire-and-ask-move-later` as a plan, not done |
| Text probes (`either Buffy`, `TO REPO`, `OFF_HOURS`) | `either Buffy` only at `OFF_HOURS.md:8`; `TO REPO` at `OFF_HOURS.md:30` and `team/ask/casey.md:28`; existing index rows at `docs/README.md:521` and `docs/agent/README.md:152` on the merged tree |
| Doc and code reads | `OFF_HOURS.md`, `WHAT_AN_ASSISTANT_CAN_DO.md`, `MISC_BRIDGE.md`, `MISC_BRIDGE_FRESH_EYES_2026-12-17.md`, `CHANNEL.md`, `MEMORY_JOGGER.md`, `MEMORY_AND_JUDGEMENT.md`, `WORKING_TOGETHER.md`, `START_AS_A_NEW_ASSISTANT.md`, `START_FAST.md`, `AGENT_READING_MAP.md`, `ASSISTANT_ROUND.md`, `HIDE_MODULE.md`, `MEASURING.md`, `DECISIONS.md`, `team/README.md`, `team/ask/casey.md`, `team/ask/bea.md`, `team/wake/README.md`, `LANDING.md`, `package.json`, `scripts/gates.json`, `scripts/lib/teamWire.ts` |

**Line-by-line coverage.**

| Lines | Checked | Result |
| --- | --- | --- |
| 1-4 | SPDX header and title | match |
| 6-8 | Part 1 heading and opening sentence | break at line 8: "either Buffy" names two; the team has Bea, Bo and Casey |
| 10-12 | box as no-hours channel, not the record, every chat can open it, Kim can join, not a repo file; off-hours job | match; platform-only facts noted |
| 14-16 | what costs nothing; read the repo with plain git fetch | match `WHAT_AN_ASSISTANT_CAN_DO.md` and cloud-chat credential rule |
| 17 | read CI and pull requests through connected GitHub app | match connected GitHub tools |
| 18 | measure locally with `verify:gates`, `lint`, `build` in a plain shell | commands exist; contradicts lines 25-26 (break 3) |
| 19 | talk in the box | match line 10 |
| 20 | write to unprotected repos: Misc, buffy; commit with no chat | break: buffy holds no wire or chat logs; wire stays in A3-5; recovery logs in Misc; Misc and commit tool match |
| 21 | write down decision with its reason | match `MEMORY_AND_JUDGEMENT.md`, `DECISIONS.md` |
| 23-25 | what needs an agent: A3-5 branch, checks, merge train needs a chat | break 3 on "its checks"; branch and Merge Train need a chat per `LANDING.md` |
| 26 | gate scripts or browser need an agent | break 3: gate scripts run in a plain shell per line 18 and `AGENTS.md` §5.3; browser needs a chat |
| 28-30 | Part 2 heading; TO REPO habit; nothing durable in a chat only | match `team/ask/casey.md:28`, `MEMORY_AND_JUDGEMENT.md` |
| 32-35 | red test/module switch; failed ceiling/main movement | match module switch (`moduleHiderIds.ts`, `HIDE_MODULE.md`) and `MEASURING.md` § *When a ceiling is red* |
| 37 | box works; other channels spend hours; write box text, next window lifts into A3-5; Misc/buffy commits with no chat | match `MISC_BRIDGE.md`, `MEMORY_JOGGER.md:18`, `CHANNEL.md`; platform claim noted |

**Checks for this findings page.** `npm run audit:docs -- --check`,
`npm run verify:agent-doc-links` and `git diff --check` run on this branch before landing; results
are in the landing report. No page edit, code or copy change.
