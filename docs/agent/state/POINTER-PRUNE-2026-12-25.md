SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Pointer prune — candidate list — 2026-12-25

**Last-Edited Timestamp:** 2026-12-25
**Job:** pointer-only page prune under `docs/agent/`, fresh `origin/main` `762259eca`, branch `docs/pointer-prune-2026-12-25`.
**Rule:** a pointer-only page is a title, a date and one or two sentences that send the reader to another page, with no fact, number, decision or list that exists nowhere else. Git older tags already keep those copies, and pointer pages earn nothing.

## PART 1 — FOR HUMANS

The candidate list is the pages in `docs/agent/` outside `team/`, `wire/`, `findings/`, READMEs, indexes and `LIVE_DOCS.txt` that hold only a pointer to another page. Each row gives the path, its line count, the sentence it holds and the page it points to. Largest first, 2 files.

| Path | Lines | The sentence it holds | Page it points to | Step 2 result |
| --- | --- | --- | --- | --- |
| `docs/agent/rules/PLAN_LIFECYCLE.md` | 19 | "The plans queue and its claim commands are retired; plan files live in `AskKim/staging` `plans/`, and the current rule is in `WORK_ORDER_PROTOCOL.md`." | `docs/user-terms/WORK_ORDER_PROTOCOL.md` | Kept: the decisions ledger `where` rows name this path (3 rows in `docs/decisions/decisions.json`), the page itself records that it stays for them, and `HOUSEKEEPING.md`, `AGENT_READING_MAP.md`, `ARCHITECTURE_PASS.md` and the preflight prompts link it. |
| `docs/agent/rules/START_HERE.md` | 15 | "Run `npm run start:here` for the state of this checkout; for what to read, see `AGENT_READING_MAP.md` §1." | `docs/agent/rules/AGENT_READING_MAP.md` | Deleted: the target page holds the reading list, the three `rules:load` files and the loaded-files note; the one `npm run start:here` sentence moved into `AGENT_READING_MAP.md` §1, and inbound links now point there. |

Checked and left off the list:

- `docs/agent/rules/PLAN_LIFECYCLE.md` stays on the list because it fits the pointer definition and was checked in step 2; it is not deleted.
- `docs/agent/platforms/*.md` are not pointers: each holds a platform's own delta and is the source `npm run regen:agent-config` reads; deleting one fails `verify:agent-config`.
- `docs/agent/state/E7-FIXED-LISTS-ONE-NEW-SCREEN-2026-12-21.md` has 23 lines but records the job state and proof checks, not only a pointer.
- `docs/agent/state/ARCHIVE.md` and `docs/agent/state/REMAINING_WORK.md` are signposts but hold their own rules, counts and decisions.
- `docs/agent/rules/ENGINE_DIGEST.md` is the generated digest embedded in platform primers.

## PART 2 — FOR AI / DEVELOPERS

- **Scan:** every `docs/agent/**/*.md` outside `team/`, `wire/` and `findings/`, with metadata, headers and tables stripped, was measured for body size and link targets; the small files were read whole.
- **Not candidates by rule:** READMEs, indexes (`docs/README.md`, `docs/agent/README.md`, `docs/agent/LIVE_DOCS.txt`), anything under `docs/agent/team/` or `docs/agent/wire/`, and every `docs/agent/findings/` page.
- **No state page with a measured number, decision, budget row, owner call, walk result or test reader was deleted.** The only deleted file is `docs/agent/rules/START_HERE.md`.
- **Inbound links fixed:** `docs/agent/rules/AGENT_READING_MAP.md` (receives the `npm run start:here` sentence), `docs/agent/rules/READING_CYCLE.md`, `docs/agent/README.md`, `docs/README.md`, `docs/agent/LIVE_DOCS.txt`, `scripts/lib/start-here.ts`, and the `docClaims.test.ts` fixture path.
- **Index rows:** this state page is added to `docs/README.md`, `docs/agent/README.md` and `docs/agent/LIVE_DOCS.txt`; the deleted `START_HERE.md` rows are removed.
- **Budget:** no budget number changed. `scripts/chunk-budget.json` ceilings read at start: dev preview precache 5017 KiB, keeper precache 4661 KiB, boot 1213 KiB.
