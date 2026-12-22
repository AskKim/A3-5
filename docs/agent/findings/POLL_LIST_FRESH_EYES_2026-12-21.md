SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Poll list fresh-eyes read — 2026-12-21

**Last-Edited Timestamp:** 2026-12-22
**Job:** Fresh-eyes read of `docs/agent/rules/POLL_LIST.md`, read only against two repos: fresh `origin/main` of `AskKim/A3-5` and `AskKim/buffy` main fetched over plain HTTPS. No source, test, page, gate, prompt or plan row changed; only this findings page and its three index rows were added.
**Base:** fresh `origin/main` `9db832ddee0fe56aa7d8e51906f8b09ab6c7e137` (`9db832dde`; first fetched at `b340a200b7f6a356f883d602704bdb611e940c52`, then re-fetched and merged before writing — the cited target files are identical), and `AskKim/buffy` main `d06c1190f0312ef12065e64d321c4b7dc93d0b4f` (`d06c1190f`; first fetched at `c5ea3773cc525fadac290189b1858dffc453e55b`, then re-fetched before writing — only Dana's per-assistant task files changed, all cited files are unchanged), read 2026-12-22.

## PART 1 — FOR HUMANS

**Short answer: `POLL_LIST.md` has 22 checkable claims. 19 HOLD, 2 BREAK, 1 unproven.**

The two breaks:

1. **The wake pages disagree about where a seat's wake state lives, and no check catches it.** `POLL_LIST.md:26` and `MEMORY_JOGGER.md:31` send the reader to `AskKim/buffy` `agent/team/wake/<your seat>.md`, a one-line ping file per seat. `AskKim/buffy` `agent/team/wake/README.md:5-13` confirms that home and lists the five seat files (`bea.md`, `bo.md`, `casey.md`, `dana.md`, `nora.md`). A3-5 `docs/agent/team/wake/README.md:10-24,31` instead puts a three-line per-chat wake card in A3-5 `docs/agent/team/wake/<chat-label>.md`, and `docs/agent/rules/AGENT_READING_MAP.md:43-45` repeats that per-chat card order. A3-5's folder holds only `README.md` and `TEMPLATE.md`. No check catches this: `verify:poll-list` only requires the token `agent/team/wake/<your seat>.md` (`scripts/verify-poll-list.ts:66`) and skips buffy paths (`:97-100`); `verify:wake-cards` scans only A3-5's `WAKE_DIR` (`scripts/lib/teamWake.ts:42`), passes with 0 cards, and its jogger check accepts any line containing `team/wake/` (`:261-277`), which the buffy path also satisfies. No check compares the pages.
2. **The newest `RULINGS_*.md` page cannot be relied on as the current rulings record today.** `AskKim/buffy` has `RULINGS_2026-12-13.md` and `RULINGS_2026-12-19.md`; the newest is `RULINGS_2026-12-19.md`. Its own line 13 limits it to decisions Kim made on 2026-12-19; lines 117-119 say its rulings still need rows in the decision ledger "once a chat with tokens can land them. Until then this page is the record." Three of its six headings have matching 2026-12-19 decision rows, three do not. No newer RULINGS page exists, while Kim's later 2026-12-21 box ruling lives at `agent/team/BOX_ROLLOUT_2026-12-21.md:3` and `agent/team/CHAT.md:3`. Rely on it only as the 2026-12-19 record, not as a complete current rulebook.

The other answers the job asked for:

- **Item 3 / wake pages:** They plainly disagree about the seat wake home; no check catches it (Break 1 above).
- **Item 8 / rulings:** Two pages exist; newest is `AskKim/buffy` `agent/team/RULINGS_2026-12-19.md`; reliable today only for 2026-12-19, not current (Break 2 above).
- **Item 9 / Kim's box:** It is not a file in either repo. Its real home is the Freebuff chat artifact **`Kim to Team`**, id `01a29aba-1c89-7100-afd2-1b8aa5c06163`, rev 44: 5 blocks, 1,782 characters — short. `POLL_LIST.md:33` spells it `Kim to team` (lowercase `t`) and gives no path; `AskKim/buffy` `agent/team/BOX_ROLLOUT_2026-12-21.md:9` and `agent/team/WARM_POINTERS.md:19` call it a chat artifact and short. The team work box's real path is `AskKim/buffy` `agent/team/CHAT.md`.
- **Item 11 / `FRIEND_READY_FLOOR.md`:** Exists at `AskKim/buffy` `agent/FRIEND_READY_FLOOR.md` (138 lines). Closing a row is where team pages send the reader: `agent/START_FAST.md:53`, `agent/WORKING_TOGETHER.md:47,141`, and the page's own proof rule at `agent/FRIEND_READY_FLOOR.md:66-76`. Its scope is the V3 floor/defect rows (`:10-13`), not every plan row. **No line asks for a retired check:** none of the four paperwork gates retired in `5a9deee10c` (`verify:hands-off`, `verify:reading-cycle`, `verify:brief-variety`, `verify:poll-list`) is named in the page; `scripts/reachability.ts:35` and `scripts/verify-hidden-omission.ts:85` exist. `verify:poll-list` was restored in `54a13abb4` and is live (`package.json:103`, `scripts/gates.json:36`, `.github/workflows/ci.yml:213`).
- **Item 6 / what `verify:poll-list` really checks:** It checks that 13 required token groups appear somewhere in `POLL_LIST.md` (`scripts/verify-poll-list.ts:60-95,113-119`), that backticked A3-5 paths with no `*`, `<`, space, `…` or `AskKim/` exist on disk (`:36,97-100,121-128`), and that `MEMORY_JOGGER.md` contains the substring `docs/agent/rules/POLL_LIST.md` (`:135-139`). On this tip it checked 7 backticked A3-5 paths, all existing; `docs/agent/MEMORY_JOGGER.md` was checked twice, so six distinct files. It skips every buffy path, the archive markdown link at `POLL_LIST.md:9`, and the `<your seat>` / `<author>` placeholders. **Path-only places:** `:121-128` only calls `fs.existsSync`; it never reads size, mtime, content, or checks that a cited page still says what `POLL_LIST` claims. **Cannot see staleness:** tokens at `:113-119` can be satisfied by prose anywhere or repeated text; the jogger check at `:135-139` is a bare substring, not a pointer line; no check looks for stale, outdated, or contradictory readings in the cited pages. The three deliberate-failure scratch runs (lost read, missing path, lost jogger pointer) each exited 1 as claimed.
- **Item 7 / does the receipt let a check see a real read?** No. `rules:load` writes `/tmp/pf-rules-receipt.<cwdhash>.json` containing only a timestamp and SHA-256 hashes of `AGENTS.md`, `GEMINI.md` and `prompts/master_system_prompt.md` (`scripts/agent-rules.ts:39-52,111-116`). `verify:agent-config` compares those three digests and fails a dirty tree with no receipt (`scripts/verify-agent-config.ts:773-820`). It does not record `POLL_LIST.md`, any other poll page, or whether a chat read them; a chat can run the loader without reading and can read without running it. The sentence at `POLL_LIST.md:16-17` is still true.
- **Per-item homes:** All 11 numbered reads exist at the homes named, with the wake-home disagreement above as the exception: item 1 `docs/agent/MEMORY_JOGGER.md`; item 2 all four files for all five seats under `AskKim/buffy` `agent/per-assistant/<name>/`; item 3 five seat wake files under `AskKim/buffy` `agent/team/wake/` (but see Break 1 for A3-5's other home); item 4 `AskKim/buffy` `agent/team/WT_POINTERS.md`; item 5 A3-5 `docs/agent/team/wire/INDEX.md` plus eight author files; item 6 A3-5 `docs/agent/team/ask/INDEX.md`; item 7 `AskKim/buffy` `agent/team/STATE_OF_PLAY.md`; item 8 two RULINGS pages; item 9 `AskKim/buffy` `agent/team/CHAT.md` plus artifact `Kim to Team`; item 10 A3-5 `docs/agent/state/REMAINING_WORK.md` and `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`; item 11 `AskKim/buffy` `agent/FRIEND_READY_FLOOR.md`.

### Note for a later row

- The wake disagreement is a real conflict between A3-5 `docs/agent/team/wake/README.md` / `AGENT_READING_MAP.md` and `POLL_LIST.md` / `MEMORY_JOGGER.md` + buffy's seat wake files. One of those homes needs to win, and a check should compare the pointer lines, not just accept the `team/wake/` substring.
- `RULINGS_2026-12-19.md` is still the "record" for three rulings not yet in the decision ledger, and later Kim rulings are only in the boxes. A live rulings index or dated follow-up page would make item 8's "newest" instruction reliable.

## PART 2 — FOR AI / DEVELOPERS

### Claims and verdicts

| ID | Page line | Claim | Verdict | Evidence |
| --- | --- | --- | --- | --- |
| `C01` | 8-10 | Lesson 11 at `docs/archive/agent/LESSONS_BUFFY_B_2026-12-13.md` says stale pages are read every poll, not once from memory. | HOLD | File exists; lesson 11 heading at `:120` and rule at `:121-131` say this; the archived text still names the old A3-5 wake card and old FRIEND_READY_FLOOR path at `:126,130`. |
| `C02` | 12 | This page is that list. | HOLD | `POLL_LIST.md:21-36` has 11 numbered reads; `npm run verify:poll-list` reported all 13 required reads and 7 A3-5 paths on the tip. |
| `C03` | 12-13, 21 | Every poll or wake reads this list before deciding, and once per poll is enough. | unproven | No check observes a chat's reading; `scripts/verify-poll-list.ts:25-26,103-147` checks text and paths only, and the `rules:load` receipt does not cover this page (`scripts/agent-rules.ts:48-52,111-116`). |
| `C04` | 15-16, 38-41 | `verify:poll-list` fails when the page loses a read, an A3-5 path no longer exists, or the jogger loses its pointer; `--rule`/`--jogger` read scratch copies. | HOLD | `scripts/verify-poll-list.ts:60-95,113-139,149-176` implements all three; baseline exit 0 and three scratch failures (lost read, missing path, lost pointer) each exited 1. |
| `C05` | 16-17 | The check checks the list and paths only; no check can see whether a chat really read them. | HOLD | `scripts/verify-poll-list.ts:109-146` only reads text and calls `existsSync`; `rules:load` receipt stores hashes of only `AGENTS.md`, `GEMINI.md`, `prompts/master_system_prompt.md` (`scripts/agent-rules.ts:48-52,111-116`), compared by `scripts/verify-agent-config.ts:785-800,808-820`; no read state is recorded. |
| `C06` | 23 | Item 1: read `docs/agent/MEMORY_JOGGER.md` first. | HOLD | File exists; `POLL_LIST.md:23` lists it first and `MEMORY_JOGGER.md:31` points to the poll list; `docs/agent/LIVE_DOCS.txt:27` also says every poll reads it first. |
| `C07` | 24-25 | Item 2: all four per-assistant files in your own `AskKim/buffy` `agent/per-assistant/<name>/` folder exist. | HOLD | `AskKim/buffy` `agent/per-assistant/README.md:9` names the four files; all four exist for each of `bea`, `bo`, `casey`, `dana`, `nora` at buffy tip `d06c1190f`. |
| `C08` | 26 | Item 3: own wake file at `AskKim/buffy` `agent/team/wake/<your seat>.md`, a line wakes you, read the newest lines. | HOLD | Buffy `agent/team/wake/README.md:5-13` names one ping file per seat and lists all five files, which exist; `MEMORY_JOGGER.md:31` agrees; writing a line wakes the seat per the buffy page. |
| `C09` | 26 | Item 3's buffy wake home is the one wake home, and the wake pages agree. | **BREAK** | `POLL_LIST.md:26` and `MEMORY_JOGGER.md:31` plus buffy `agent/team/wake/README.md:5-13` use buffy seat ping files, while A3-5 `docs/agent/team/wake/README.md:10-24,31` puts a three-line per-chat card at A3-5 `docs/agent/team/wake/<chat-label>.md` (folder has only README/TEMPLATE) and `AGENT_READING_MAP.md:43-45` repeats it; no check catches this: `verify-poll-list.ts:66,97-100` only checks the token/skips buffy, `teamWake.ts:42,261-277` scans A3-5 `WAKE_DIR` and accepts `team/wake/` substring, and `verify:wake-cards` passed with 0 cards. |
| `C10` | 27 | Item 4: `AskKim/buffy` `agent/team/WT_POINTERS.md` is the one-line-per-rule pointer sheet. | HOLD | Buffy file exists; its line 5 says "This sheet is the poll read: one line per rule" and its table at `:7-26` has one line per rule. |
| `C11` | 28-29 | Item 5: A3-5 wire index and your own wire file exist. | HOLD | `docs/agent/team/wire/INDEX.md` exists; the folder holds eight author files (`bea`, `bo`, `casey`, `dana`, `frank`, `jamie`, `nora`, `terry`) plus `chats.md`; `scripts/verify-poll-list.ts:71-75` requires the two tokens. |
| `C12` | 30 | Item 6: `docs/agent/team/ask/INDEX.md` exists. | HOLD | A3-5 `docs/agent/team/ask/INDEX.md` exists alongside eight author ask files; `scripts/verify-poll-list.ts:76` requires the token. |
| `C13` | 31 | Item 7: `AskKim/buffy` `agent/team/STATE_OF_PLAY.md` exists at that home. | HOLD | Buffy file exists with heading `A3-5 — State of play` at `:1` and its last dated entry begins "As of 2026-12-14" at `:7`; this is a home/existence check only. |
| `C14` | 32 | Item 8: the newest `AskKim/buffy` `agent/team/RULINGS_*.md` page is selected by filename date. | HOLD | Buffy `agent/team/` has `RULINGS_2026-12-13.md` and `RULINGS_2026-12-19.md`; `RULINGS_2026-12-19.md` is newest, Last-Edited 2026-12-20 (`:4-6`). |
| `C15` | 32 | The newest RULINGS page is a current rulings record anyone can rely on today. | **BREAK** | `RULINGS_2026-12-19.md:13` limits itself to Kim's decisions on 2026-12-19 and `:117-119` says some rulings still need decision-ledger rows ("Until then this page is the record"); three of six headings match 2026-12-19 decision rows (`2026-12-19-plans-leave-a3-5`, `2026-12-19-only-what-an-ai-platform-needs-stays`, `2026-12-19-app-read-documents-live-under-docs-app`), three do not; no newer RULINGS page exists although Kim's 2026-12-21 box ruling is at `BOX_ROLLOUT_2026-12-21.md:3` and `CHAT.md:3`. |
| `C16` | 33 | Item 9: the team work box `AskKim/buffy` `agent/team/CHAT.md` exists and is read from your own marker. | HOLD | Buffy `agent/team/CHAT.md` exists; `:7-13` describes append-only posts and "reads from their own last-seen marker, or reads the last page"; `WARM_POINTERS.md:18` and `BOX_ROLLOUT_2026-12-21.md:7` repeat the path. |
| `C17` | 33 | Item 9: Kim's box `Kim to team` exists and is short. | HOLD | It is a Freebuff chat artifact, not a repo file: title `Kim to Team`, id `01a29aba-1c89-7100-afd2-1b8aa5c06163`, rev 44, 5 blocks, 1,782 chars; `BOX_ROLLOUT_2026-12-21.md:9` and `WARM_POINTERS.md:19` call it a chat artifact and short; `POLL_LIST.md:33` uses lowercase `team` and gives no path. |
| `C18` | 34-35 | Item 10: A3-5 `docs/agent/state/REMAINING_WORK.md` and `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md` exist at those homes. | HOLD | Both files exist; `REMAINING_WORK.md:12,23` is the queue pointer page and buffy `agent/IDLE_WORK_SHAPES.md:1-5` says it is the live idle-work page replacing the retired A3-5 list; `scripts/verify-poll-list.ts:84-89` requires both tokens. |
| `C19` | 36 | Item 11: `AskKim/buffy` `agent/FRIEND_READY_FLOOR.md` exists and closing a row is where it is used. | HOLD | Buffy file exists with 138 lines and its own "How a floor row is proved" rule at `:66-76`; buffy `agent/START_FAST.md:53` calls it "Closing a row", `agent/WORKING_TOGETHER.md:47,141` sends a closing row to it, and `POLL_LIST.md:36` names it; its own scope is the V3 floor/defect rows (`:10-13`). |
| `C20` | 36 | The page asks for nothing retired. | HOLD | `FRIEND_READY_FLOOR.md:35,85,126` names `scripts/reachability.ts` and `scripts/verify-hidden-omission.ts`, both existing, and `:71-74` asks for a named gate PASS or browser look; none of the four paperwork gates retired in `5a9deee10c` is named; `verify:poll-list` was restored in `54a13abb4` and is live at `package.json:103`, `scripts/gates.json:36`, `.github/workflows/ci.yml:213`. |
| `C21` | 15-17, 38-41 | `verify:poll-list` checks paths only where it checks paths, and cannot see staleness. | HOLD | `scripts/verify-poll-list.ts:121-128` uses only `fs.existsSync` on 7 backticked A3-5 paths (including `MEMORY_JOGGER.md` twice), skips buffy/template paths at `:36,97-100`, accepts required tokens anywhere at `:113-119`, and checks only the jogger substring at `:135-139`; no page content, mtime, or cross-page consistency check exists. |
| `C22` | 24-41 | Every named buffy/placeholder path and the archive lesson link is covered by the path check. | HOLD | The script explicitly skips `AskKim/` and `<...>` tokens (`scripts/verify-poll-list.ts:97-100`) and the archive link at `POLL_LIST.md:9` is a Markdown link, not a backticked token; those files were checked separately in this read and exist where named. |

### Counts

- Total claims: **22**
- HOLD: **19** (`C01`, `C02`, `C04`-`C08`, `C10`-`C14`, `C16`-`C22`)
- BREAK: **2** (`C09`, `C15`)
- unproven: **1** (`C03`)

### Commands run

| Command | Exit code | Result |
| --- | --- | --- |
| `git fetch origin +refs/heads/main:refs/remotes/origin/main` | 0 | `origin/main` read at `b340a200b7f6a356f883d602704bdb611e940c52`, later re-fetched at `9db832ddee0fe56aa7d8e51906f8b09ab6c7e137`. |
| `git -C /tmp/buffy-poll-read fetch https://github.com/AskKim/buffy.git main` | 0 | Buffy main tip `d06c1190f0312ef12065e64d321c4b7dc93d0b4f` (re-fetched before writing; initial read was `c5ea3773c`). |
| `npm run rules:load` | 0 | Loaded `AGENTS.md`, `GEMINI.md`, `prompts/master_system_prompt.md`; wrote receipt. |
| `npm run verify:poll-list` | 0 | PASS — 13 poll reads, 7 A3-5 paths exist, jogger points to `POLL_LIST.md`. |
| `npm run verify:poll-list -- --rule /tmp/poll-rule-missing-read.md` | 1 (expected) | FAIL — missing `FRIEND_READY_FLOOR.md` token. |
| `npm run verify:poll-list -- --rule /tmp/poll-rule-missing-path.md` | 1 (expected) | FAIL — `docs/agent/rules/MISSING_POLL_LIST.md` does not exist. |
| `npm run verify:poll-list -- --jogger /tmp/poll-jogger-lost.md` | 1 (expected) | FAIL — jogger has no pointer to `docs/agent/rules/POLL_LIST.md`. |
| `npm run verify:wake-cards` | 0 | PASS — 0 cards; gate scans A3-5 `WAKE_DIR` only. |
| `npm run verify:agent-config` | 0 | PASS — loaded rules match the tree; receipt current. |
| `npm run verify:agent-index` | 0 | PASS — final index checks after this page and index rows. |
| `npm run audit:docs` | 0 | PASS — final docs audit after this page and index rows. |
| `npm run verify:live-docs` | 0 | PASS — final LIVE_DOCS check after this page and index rows. |
| `npm run verify:agent-doc-links` | 0 | PASS — final doc link check after this page and index rows. |
| `npm run verify:gates` | 0 | PASS — final gates check on this tree. |
| `npm run verify:landing-tree` | 0 | PASS — final landing-tree check on this tree. |
| `npm run preflight:gen` | 0 | PASS — Preflight manifest valid (31 steps); generated files in sync. |
| `npm run preflight:lint` | 0 | PASS — preflight lint OK after the engine submodule was initialized. |
| `git submodule update --init --depth 1 packages/engine` | 0 | Initialized the `packages/engine` submodule after the fresh-main merge; before this, submodule-dependent links/gates failed on the fresh tree, not on this change. |

`npm run land` was not run: it lands a commit and is not a read-only check. Only this findings page and its `docs/README.md`, `docs/agent/README.md` and `docs/agent/LIVE_DOCS.txt` rows were added. No source, test, gate, prompt, plan row, `POLL_LIST.md`, `MEMORY_JOGGER.md`, wake page or `FRIEND_READY_FLOOR.md` was changed.
