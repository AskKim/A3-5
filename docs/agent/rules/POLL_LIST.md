SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# The poll read list

## PART 1 — FOR HUMANS

Lesson 11 of
[`LESSONS_BUFFY_B_2026-12-13.md`](../../archive/agent/LESSONS_BUFFY_B_2026-12-13.md) says the pages
that go stale while a chat sleeps are read at every poll, not once from memory.

This page is that list. Read it at the start of every polling cycle or wake, before you decide what
to do. Inside one turn these pages do not change, so once per poll is enough.

`npm run verify:poll-list` fails when this page loses a read, when an A3-5 path named here no longer
exists, or when the memory jogger loses its pointer to this page. It checks the list and its paths
only: no check can see whether a chat really read them.

## PART 2 — FOR AI / DEVELOPERS

At every poll or wake, read:

1. `docs/agent/MEMORY_JOGGER.md` first.
2. All four per-assistant files in your own `AskKim/buffy` `agent/per-assistant/<your name>/` folder:
   `memory.md`, `tasks.md`, `scratch.md`, `self.md`.
3. Your own wake file under `AskKim/buffy` `agent/team/wake/<your seat>.md`: a line written there wakes you, and you read the newest lines in it.
4. `AskKim/buffy` `agent/team/WT_POINTERS.md`, the one-line-per-rule pointer sheet.
5. `docs/agent/team/wire/INDEX.md` and your own wire file
   `docs/agent/team/wire/<author>.md`.
6. `docs/agent/team/ask/INDEX.md`.
7. `AskKim/buffy` `agent/team/STATE_OF_PLAY.md`.
8. The newest `AskKim/buffy` `agent/team/RULINGS_*.md` page.
9. The team work box `AskKim/buffy` `agent/team/CHAT.md`, read for lines newer than your own marker, and Kim's box `Kim to team`, read whole because it is short.
10. When looking for work, `docs/agent/state/REMAINING_WORK.md` and `AskKim/buffy`
   `agent/IDLE_WORK_SHAPES.md`.
11. When closing a row, `AskKim/buffy` `agent/FRIEND_READY_FLOOR.md`.

**The check.** `npm run verify:poll-list` (`scripts/verify-poll-list.ts`) fails when an item above
is missing from this page, when a backticked A3-5 path on this page does not exist on disk
(`AskKim/buffy` paths are in another repo and skipped), or when `docs/agent/MEMORY_JOGGER.md` has
no line naming `docs/agent/rules/POLL_LIST.md`. `--rule <path>` and `--jogger <path>` read scratch
copies for a deliberate-failure proof.
