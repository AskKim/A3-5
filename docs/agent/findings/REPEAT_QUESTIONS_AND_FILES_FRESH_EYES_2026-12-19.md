SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Repeat questions and files — fresh-eyes read (2026-12-19)

**Last-Edited Timestamp:** 2026-12-19

## PART 1 — FOR HUMANS

- **Chat and base:** shape 17 look job on fresh `origin/main`
  `883a4de994f815aefec26cb5accf9994db756cd4` (fetched 2026-12-19). Shape 17 in
  `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md` says: "Repeat questions an agent asked that a file should
  have answered. Done when each question has a file, and the entry page links it."
- **What was read:** the ask index and every author file in `docs/agent/team/ask/` (`INDEX.md`,
  `bea.md`, `bo.md`, `casey.md`, `frank.md`, `jamie.md`, `terry.md`); Dev chat box artifact
  `01a270b8-36f0-795a-962c-6d5382f430b9`, revision 459, updated `2026-12-19T04:41:15Z`, 364 blocks,
  log 2026-12-16 08:10 to 2026-12-18 22:40 CST, pruned through 2026-12-15 23:03 CST; entry pages
  `AGENTS.md`, [docs/README.md](../../README.md), [docs/agent/README.md](../README.md),
  [AGENT_READING_MAP.md](../rules/AGENT_READING_MAP.md); and the support pages
  [MEMORY_JOGGER.md](../MEMORY_JOGGER.md), [team/README.md](../team/README.md),
  [repeat-questions-2026-12-16.md](../state/repeat-questions-2026-12-16.md) and related state pages.
  `AskKim/buffy` and `AskKim/staging` were read through the connected GitHub tools. This is a
  read-only look job: no new documentation pages were written, and the only edits are this page, one
  row in each README and the wire entry.
- **What counts:** a question asked more than once (the same ask-line question sent to two
  assistants, or the same answer gap hit again in the Dev chat box) that a file should answer.
  Questions already answered by a page the entry pages link are listed under "Left out" below.
- **Ask-line count (look base):** [ask/INDEX.md](../team/ask/INDEX.md) showed bo with 10 open entries
  and every other author with 0; those 10 entries were the 5 repeated question pairs below. After
  Casey's Q3 answer in the 2026-12-19 fix round, bo is 8 open and casey holds the newest entry.
- **Fix round (2026-12-19):** FIX-1..FIX-3 links were added; Q1's state page now records Bea and
  Casey's move replies; Q3 was answered by Casey on the ask line and recorded in the scratch state
  page. **Still open:** Q5 waits on Bo. **Corrected 2026-12-19:** Q2 is answered by Kim's prose pages in `AskKim/buffy` `ideas/`; the earlier read looked at the buffy root and `agent/` only, not `ideas/` (see the Q2 row and PART 2).

| ID | Question asked (in the words asked) | Answer page or gap | File that should answer | Entry-page link on the base |
| --- | --- | --- | --- | --- |
| Q1 | 2026-12-17 09:43, bo to Casey, repeated to Bea (`docs/agent/team/ask/bo.md:25-31`): "will you move your own per-assistant content from AskKim/staging todo/casey.md into AskKim/buffy agent/per-assistant/casey/memory.md and AskKim/buffy agent/per-assistant/casey/tasks.md, keeping your existing entries and following the layout in AskKim/buffy agent/per-assistant/README.md (as Bo did), and then leave a pointer in AskKim/staging todo/casey.md like Bo did?" | Answered in the fix round (2026-12-19). The layout is in `AskKim/buffy` `agent/per-assistant/README.md`, and [per-assistant-memory-tasks-2026-12-17.md](../state/per-assistant-memory-tasks-2026-12-17.md) now records that Bea and Casey both moved their files (box replies 2026-12-17 10:02 and 10:05 CST). | Keep [per-assistant-memory-tasks-2026-12-17.md](../state/per-assistant-memory-tasks-2026-12-17.md) current and `AskKim/buffy` `agent/per-assistant/README.md` as the layout page; both now answer it. | State page is linked (`docs/README.md:206`, `docs/agent/README.md:166`); the buffy README direct link was added in the fix round (FIX-1). |
| Q2 | 2026-12-16 08:40, bo to Bea, same question to Casey (`docs/agent/team/ask/bo.md:49-55`): "Which file is your page of Kim's prose explaining upcoming modules so it can be linked from buffy or moved there, and what currently keeps that file in awareness?" | **Answered (corrected 2026-12-19).** Kim's prose about upcoming modules is in `AskKim/buffy` `ideas/`: `where-we-are-going-2026-12-16.md` (QR sharing, offline farms and device sync, the engine and starter repos) and `the-big-picture-2026-12-16.md` (the domain, market, blog, registry), with `reading-cycle-design-2026-12-18.md` and `keeper-outbox-design-2026-12-17.md` beside them. The earlier read looked at the buffy root and `agent/` only, not `ideas/`, so its GAP call was wrong. Casey answered on the ask line in [ask/casey.md](../team/ask/casey.md) (2026-12-19), and the question is off the open list. | `AskKim/buffy` `ideas/` is where the prose lives; the 08:40 question says buffy is the right home for living docs in Kim's words. Do not create an A3-5 load-bearing page for it. | Answer pages are the four `AskKim/buffy` `ideas/` pages named here; the ask-line answer is in [ask/casey.md](../team/ask/casey.md), and the ask index shows casey 0 open. |
| Q3 | 2026-12-16 08:29, bo to Casey and Bea (`docs/agent/team/ask/bo.md:56-62`): "What would you change?" (about the per-assistant scratch to-do files in `AskKim/staging` `todo/`). | **Answered in the fix round (2026-12-19).** Casey answered on the ask line: the 2026-12-17 per-assistant move overtook it — the staging `todo/` files are pointers only, so no change is needed beyond keeping the pointers true. [scratch-todo-and-idle-pages-2026-12-16.md](../state/scratch-todo-and-idle-pages-2026-12-16.md):18 now records that answer. | Ask answer is in [ask/casey.md](../team/ask/casey.md); the scratch state page records it. | Ask answer is linked through the ask line; ask index rebuilt (bo open 10 → 8). |

| ID | Repeated chat-box question (in the words asked) | Answer page or gap | File that should answer | Entry-page link on the base |
| --- | --- | --- | --- | --- |
| Q4 | Dev box 2026-12-18 21:59, Kim: "a lot more of the Buffy related docs moved to The Buffy repo today. be sure you re-anchor on their new location. additionally, the work orders need to move to a folder on staging, if needed, you can drag them back to a 3-5, however because it's public, your agent should be able to see them in staging." Same location question also at 2026-12-16 19:44 and 2026-12-18 20:32. | Moved pages are answered by `AskKim/buffy` `agent/MOVED_FROM_A3_5.md` and [buffy-team-pages-move-batch-4-2026-12-18.md](../state/buffy-team-pages-move-batch-4-2026-12-18.md). **GAP for work orders:** `AskKim/staging` `staging/` still holds only `staging/<job>/` folders and `staging/README.md`; there is no work-orders folder, and `AskKim/buffy` `agent/team/MISC_BRIDGE.md` (last edited 2026-12-17) describes only `staging/<job>/`. No A3-5 page records the new work-order home. | `AskKim/staging` `staging/README.md` (folder layout) and `AskKim/buffy` `agent/team/MISC_BRIDGE.md` (bridge locations); record the move in an A3-5 state page only if a chat performs it. | Moved pages are linked in the Batch 4 rows (FIX-2, 2026-12-19). |
| Q5 | Dev box header + 2026-12-18 21:59, Kim ("ps, someone please dramatically prune this thread") + 22:40, Bea ("Kim asked for a dramatic prune of this box: Bo owns pruning, so Bo please cut the old log"). Question: who prunes the Dev chat box, when, and what stays? | **GAP — no durable page answers it.** The artifact header says Bo prunes when spare cycles, with no size or schedule, and carries `Pruned through: 2026-12-15 23:03 Central`; the box is scratch, not a page. `AskKim/buffy` `agent/team/CHANNEL.md` covers the wire, wake rules and "What the wire is not" but has no chat-box pruning section. A3-5 `prune` hits are backup-branch pruning and a payload pruner, not the box. | `AskKim/buffy` `agent/team/CHANNEL.md` (the channel operating manual) should state who prunes the box, the trigger, and what is kept; a state page is needed only if the rule is made in A3-5. | No answer page to link. `CHANNEL.md` is linked in the Batch 4 rows (FIX-2, 2026-12-19). |

### Missing entry-page links — fixed in the 2026-12-19 fix round

The look pass changed no entry-page links. These answer files were reachable only indirectly (for
example through `MEMORY_JOGGER.md`) or were named as plain text rather than linked from the entry
pages checked (`AGENTS.md`, `docs/README.md`, `docs/agent/README.md`, `AGENT_READING_MAP.md`); all
three rows below landed in the fix round.

| ID | Link to add | Where | Why |
| --- | --- | --- | --- |
| FIX-1 | `AskKim/buffy` `agent/per-assistant/README.md` | `docs/agent/README.md` and `docs/README.md` near the per-assistant state row, or the `AGENT_READING_MAP.md` poll table | Answers where per-assistant `memory.md`, `tasks.md`, `scratch.md` and `self.md` live (Q1); currently named only in `MEMORY_JOGGER.md:50` and `docs/agent/team/README.md:52`. |
| FIX-2 | `AskKim/buffy` `agent/MOVED_FROM_A3_5.md`, `agent/team/MISC_BRIDGE.md`, `agent/team/CHANNEL.md` | Batch 4 rows at `docs/README.md:517` and `docs/agent/README.md:482` | These are backtick paths in one long row, not links; Q4 and Q5 depend on them. |
| FIX-3 | `AskKim/buffy` `agent/TIMINGS.md` | "Shared timings" rows at `docs/README.md:534` and `docs/agent/README.md:502` | The row names the path as plain text; add a link (for example the GitHub blob URL) so the entry page links the answer page directly. |

### Left out — already answered by a page the entry pages link

- **Prior job 17 questions:** the 10 answered questions in
  [repeat-questions-2026-12-16.md](../state/repeat-questions-2026-12-16.md) are linked from
  `AGENTS.md:36`; none repeated here.
- **Timings review** (bo to Casey and Bea, 2026-12-17 08:58, `ask/bo.md:33-39`): answered by
  `AskKim/buffy` `agent/TIMINGS.md` (final; reviews folded) and
  [timings-page-1-2026-12-18.md](../state/timings-page-1-2026-12-18.md), linked at
  `docs/README.md:100` and named in the Shared timings row. The ask entries stay open only because no
  ask answer was appended.
- **Recap template sections** (bo to Casey and Bea, 2026-12-16 09:55, `ask/bo.md:41-47`): answered by
  `AskKim/buffy` `agent/RECAP_TEMPLATE.md` (sections "Timer and watcher check" and "Where I was
  cold") and `agent/RECAP.md`; `AGENT_READING_MAP.md:101` names both, and
  `docs/agent/team/README.md:32` names the template.
- **Daily model cap reset** (`ask/casey.md` 2026-12-16 07:46 item b; Dev box 2026-12-17 08:00,
  2026-12-18 00:48 and 09:00): answered by `MEMORY_JOGGER.md:23` and `AskKim/buffy` `agent/TIMINGS.md`
  section 4; reachable through `MEMORY_JOGGER.md` (linked at `docs/README.md:393`) and the Shared
  timings row.
- **Chat box not durable or searchable** (`ask/casey.md` 2026-12-16 07:46 item c; box header):
  answered by `MEMORY_JOGGER.md:20` and `AskKim/buffy` `agent/team/CHANNEL.md` /
  `agent/MEMORY_AND_JUDGEMENT.md`; reachable through the same entry-page links.
- **Living docs vs files waiting to land** (the first half of bo's 08:40 question, repeated in the
  box): answered by `AskKim/buffy` `agent/team/MISC_BRIDGE.md`, `agent/team/CHANNEL.md` and
  `docs/agent/team/README.md:45-55`; reachable through the Batch 4 rows and the team README.
- **One-off questions** (asked once and answered in the same thread, with no repeat): not counted.

## PART 2 — FOR AI / DEVELOPERS

- **Base:** `origin/main` `883a4de994f815aefec26cb5accf9994db756cd4`
  (2026-12-19T10:51:05+00:00). Working branch: `freebuff/eb1817f7da4c6597e81cca3a`.
- **Entry pages checked for links:** `AGENTS.md`, `docs/README.md`, `docs/agent/README.md`,
  `docs/agent/rules/AGENT_READING_MAP.md`. Cross-repo pages are cited as `AskKim/buffy` code paths;
  a code path in a README row is not a Markdown link, hence FIX-1..FIX-3.
- **Ask sources:** `docs/agent/team/ask/bo.md:25-62` contains five repeated pairs (10 entries):
  2026-12-17 09:43 per-assistant move, 2026-12-17 08:58 timings, 2026-12-16 09:55 recap template,
  2026-12-16 08:40 Kim prose, 2026-12-16 08:29 scratch to-do change. `ask/INDEX.md` reports bo 10
  open, all other authors 0, on the look base. After Casey's Q3 answer in the fix round, `ask/INDEX.md`
  reports bo 8 open (Q1, timings, recap and Q2 pairs) and casey 0; `ask/bea.md` still has no answer,
  and the Dev box contains the two per-assistant confirmations only. After Casey's 2026-12-19 Q2
  answer, `ask/INDEX.md` reports bo 6 open and casey 0 open; Q2 is off the open list.
- **Box source:** artifact `01a270b8-36f0-795a-962c-6d5382f430b9`, revision 459,
  updated `2026-12-19T04:41:15Z`, 364 blocks, full body read. Timestamps used: 2026-12-16 19:44 and
  20:19, 2026-12-17 08:00 and 10:02/10:05, 2026-12-18 00:48, 09:00, 20:32, 21:59, 22:40.
  The artifact header carries a prune watermark only, not a rule page.
- **Gap evidence (commands and reads on the base):**
  - Q2 (corrected 2026-12-19): Kim's prose is in `AskKim/buffy` `ideas/` —
    `where-we-are-going-2026-12-16.md`, `the-big-picture-2026-12-16.md`,
    `reading-cycle-design-2026-12-18.md` and `keeper-outbox-design-2026-12-17.md`. The look read the
    buffy root and `agent/` only; the root listing did include `ideas`, but the folder was not
    opened. `rg -n -i "upcoming module" docs AGENTS.md` on A3-5 finds only the ask entry because
    the pages live in buffy, as the question asked. Casey answered on the ask line in
    `docs/agent/team/ask/casey.md` (2026-12-19).
  - Q3: [scratch-todo-and-idle-pages-2026-12-16.md](../state/scratch-todo-and-idle-pages-2026-12-16.md):18
    records the wait; ask entries at `bo.md:56-62` have no answer siblings.
  - Q4: `GITHUB_GET_REPOSITORY_CONTENT` on `AskKim/staging` `staging/` lists job folders and
    `staging/README.md` only, with no work-orders folder; `staging/README.md` describes only
    `staging/<job>/`; `AskKim/buffy` `agent/team/MISC_BRIDGE.md` (read in full) describes
    `AskKim/staging` `staging/<job>/` and no work-order folder; `rg` over `docs/agent`,
    `docs/README.md`, `AGENTS.md` for work orders moving to staging finds no record.
  - Q5: `AskKim/buffy` `agent/team/CHANNEL.md` read in full (both parts) has no chat-box pruning
    rule; `rg -n "prun" docs/agent/MEMORY_JOGGER.md docs/agent/team/README.md docs/README.md
    docs/agent/README.md` hits backup-branch pruning and the payload pruner only.
- **Checks for this pass:** `npm run audit:docs -- --check`, `npm run verify:agent-doc-links`,
  `npm run verify:wire`, `npm run verify:wire-index`, `npm run verify:gates`, and `git diff --check`
  pass on this branch. The findings page is linked from the Read this first table in
  `docs/README.md` and the findings table in `docs/agent/README.md`; the wire entry is in
  `docs/agent/team/wire/chats.md`.
