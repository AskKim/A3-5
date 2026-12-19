SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — lessons enforced (2026-12-19)

**Last-Edited Timestamp:** 2026-12-19

## PART 1 — FOR HUMANS

This page answers one question for every lesson in
[`docs/archive/agent/LESSONS_BUFFY_B_2026-12-13.md`](../../archive/agent/LESSONS_BUFFY_B_2026-12-13.md):
what stops it from being forgotten today? It then records the one new check this job added for lesson
11, and the proof that the check goes red when the rule text is gone.

### What enforces each lesson today

| Lesson | Rule in six words or fewer | What enforces it today |
| --- | --- | --- |
| 1 | Check rule before asking Kim | nothing — a judgement step before a message goes to Kim. `verify:decisions` gates the decision ledger, but nothing checks whether a question should have been a fix. |
| 2 | Stalled proof is agent work | nothing — how a chat answers a stall is judgement, not a file shape. |
| 3 | Brief carries browser steps, refusal | nothing — briefs are not stored in the repo; `verify:reflow-browser` and `verify:click-through` prove the browser flows, not the words of a brief. |
| 4 | Red main blocks landings, not work | nothing — branch-only behaviour on a red lane is not recorded in a file. `verify:merge-integrity` and `verify:landing-tree` check landings, not what a chat does while `main` is red. |
| 5 | Read run, job, step first | nothing — `verify:sweep-parity` checks that full-sweep docs name real gates, not that a CI claim quotes a run. |
| 6 | Dedupe first; never raise ceiling | nothing for the rule — `verify:chunks` and `verify:bundle-budget` hold the ceilings, but they cannot tell whether a wall was cleared by deletion or by a raised number. |
| 7 | Build proof tool, not question | nothing — building the missing proof is judgement and a new tool, not a file shape. |
| 8 | Wire result, signed bo, proof | Partly `verify:wire` — it checks each entry's `Did:`, `Ref:`, `Do not repeat:`, Central time and author-owned file; `verify:wire-index` checks the index. Chat-box prose and the "signed `bo`" signature itself: nothing. |
| 9 | Durable ruling: file, landed, pointed | nothing for the rule — `verify:decisions` and `verify:agent-doc-links` check ledger rows and links, not that briefs and the wire point at a ruling file. |
| 10 | When next step is look, look | nothing — a read is judgement, not a file shape. |
| 11 | Read stale pages every poll | **now `verify:poll-list`** — before this job, nothing checked the poll list: `verify:reading-cycle` checks only the paths in `READING_CYCLE.md`, and `verify:wake-cards` checks only the jogger's one wake pointer line. |

### Step 2 — why lesson 11 was picked

Lessons 1, 2, 3, 4, 5, 6, 7, 10 and 9 are rules about judgement, a chat's next message, or briefs
that are sent between chats and never stored in the repo. A check that reads files cannot test them
without inventing words nobody wrote.

Lesson 11 has a testable shape: its rule is a list of pages to read at every poll, the list lives in
two repo files (`docs/agent/MEMORY_JOGGER.md` and the archived lesson 11 text), and every A3-5 path
on it can be opened. The 2026-12-19 reading-cycle walk had just found moved team pages and poll lists
missing the four per-assistant files, so the list is live and worth holding still.

### The check

- **Name.** `npm run verify:poll-list` (`scripts/verify-poll-list.ts`), wired into `package.json`,
  `scripts/gates.json`, `.github/workflows/ci.yml`, and the gate table in `scripts/README.md`. It
  runs in about a second, so it is in `scripts/gates.json`.
- **What it fails on.** `docs/agent/MEMORY_JOGGER.md` losing a line for any of the 11 poll reads
  (the jogger first, the four per-assistant files `memory.md`/`tasks.md`/`scratch.md`/`self.md`, the
  wake card, the wire index, the reader's own wire file, the ask index, `STATE_OF_PLAY.md`, the
  newest `RULINGS_*.md` page, `REMAINING_WORK.md`, `IDLE_WORK_SHAPES.md`, `FRIEND_READY_FLOOR.md`);
  a backticked A3-5 path in the jogger that does not exist on disk (`AskKim/buffy` paths are
  external and skipped, as in `verify:reading-cycle`); or `docs/archive/agent/LESSONS_BUFFY_B_2026-12-13.md`
  losing its `### 11.` block or any item of the list inside its rule text.
- **Test.** `src/domain/__tests__/verifyPollList.test.ts` (3 tests) runs the real gate on scratch
  trees: a complete list passes, a missing lesson 11 block fails, and a dropped jogger line plus a
  gone path fails.
- **No existing assertion was weakened.** No prompt file, `prompts/master_system_prompt.md`,
  scorecard, deploy file, app code or existing check changed.

## PART 2 — FOR AI / DEVELOPERS

**Branch.** `freebuff/a3e6711558b8a776e1735568`, based on fresh `origin/main` `fc495d8c3` (fetched
2026-12-19). Direct docs-and-check job, so there is no plan file and no claim.

**Files touched.**

- `scripts/verify-poll-list.ts` — the gate, pure `checkPollList` plus `--jogger <path>` and
  `--lessons <path>` for scratch-copy proof.
- `src/domain/__tests__/verifyPollList.test.ts` — 3 focused tests over scratch trees.
- `package.json` (`verify:poll-list`), `scripts/gates.json`, `.github/workflows/ci.yml`,
  `scripts/README.md` — the gate is wired and documented.
- `KNOWLEDGE_BASE.md` — regenerated with `npm run knowledge:write` for the new script.
- `docs/agent/state/lessons-enforced-2026-12-19.md` — this page.
- `docs/README.md`, `docs/agent/README.md` — the state row for this page.
- `docs/agent/team/wire/bo.md` and `docs/agent/team/wire/INDEX.md` — one `bo` wire entry and its
  regenerated index.

**Red-first proof (scratch copies; real tree untouched, then restored).**

Lesson 11 rule text deleted from a scratch copy of the lessons log:

```
$ npx tsx scripts/verify-poll-list.ts --lessons .scratch-poll-check/LESSONS.md
[verify:poll-list] FAIL — 1 problem(s):
  - .scratch-poll-check/LESSONS.md has no "### 11." lesson block — the poll-list rule text is gone (read stale pages at every poll)
red_exit=1
```

The wire/ask/state-of-play/rulings poll line deleted from a scratch copy of the jogger:

```
$ npx tsx scripts/verify-poll-list.ts --jogger .scratch-poll-check/MEMORY_JOGGER.md
[verify:poll-list] FAIL — 5 problem(s):
  - .scratch-poll-check/MEMORY_JOGGER.md has no line for the wire index (docs/agent/team/wire/INDEX.md) — every poll must name it (lesson 11)
  - .scratch-poll-check/MEMORY_JOGGER.md has no line for your own wire file (docs/agent/team/wire/<author>.md) — every poll must name it (lesson 11)
  - .scratch-poll-check/MEMORY_JOGGER.md has no line for the ask index (docs/agent/team/ask/INDEX.md) — every poll must name it (lesson 11)
  - .scratch-poll-check/MEMORY_JOGGER.md has no line for the state-of-play page (STATE_OF_PLAY.md) in the poll list — every poll must name it (lesson 11)
  - .scratch-poll-check/MEMORY_JOGGER.md has no line for the newest rulings page (RULINGS_*.md) — every poll must name it (lesson 11)
red_jogger_exit=1
```

`rm -rf .scratch-poll-check` followed; `git status --short docs/agent/MEMORY_JOGGER.md
docs/archive/agent/LESSONS_BUFFY_B_2026-12-13.md` was empty.

**Green run on the real tree.**

```
$ npm run verify:poll-list
[verify:poll-list] PASS — docs/agent/MEMORY_JOGGER.md names all 11 poll reads (jogger, four per-assistant files, wake card, wire index and own wire file, ask index, state of play, newest rulings, remaining work, idle shapes, friend-ready floor), 20 A3-5 path(s) exist, and docs/archive/agent/LESSONS_BUFFY_B_2026-12-13.md lesson 11 keeps the list.
green_exit=0
```

**Focused test.**

```
$ npx vitest run src/domain/__tests__/verifyPollList.test.ts
Test Files  1 passed (1)
     Tests  3 passed (3)
vitest_exit=0
```

**Required checks on this branch.** `npm run audit:docs -- --check`, `npm run verify:agent-config`,
`npm run verify:agent-doc-links`, `npm run verify:human-register`, `npm run verify:knowledge-base`,
`npm run verify:gates`, `npm run wire:index` and `npm run verify:wire-index` are run before the
branch is committed; the results are quoted in the `bo` wire entry.

**Landing state.** Not queued to the Merge Train: `origin/main` was red on 2026-12-19 at `83d64df86`
(CI run `50505763149` completed with failure), so the work is left committed and pushed on branch
`freebuff/a3e6711558b8a776e1735568` on top of merged `origin/main` `83d64df86`. When `main` is green,
merge fresh `origin/main` and queue it with `npm run land`.
