SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Working together fresh-eyes read — 2026-12-16

**Last-Edited Timestamp:** 2026-12-16

## PART 1 — FOR HUMANS

This is a read-only check of [`docs/agent/rules/WORKING_TOGETHER.md`](../rules/WORKING_TOGETHER.md) on fresh `origin/main` `ec66216f7`. All 84 lines were read word for word and each path, command and rule was checked against the tree. The rule page was not edited; no code, copy, `TAG_READINESS` or verdict changed.

**Result: 5 breaks.** Each row names the line and a one-sentence fix.

**Follow-up (2026-12-17):** all five breaks and the two notes are fixed in `d72ebed6f`; the read above is kept as written.

| Line | What the page says | What the tree shows | Fix in one sentence |
| --- | --- | --- | --- |
| 15, 82 | Rule 1 cites "(Lesson 10.)" and PART 2 lists "lessons 8, 10 and 11". | `docs/archive/agent/LESSONS_BUFFY_B_2026-12-13.md` has headings 1-9 and 11; there is no lesson 10. `docs/agent/state/lessons-enforced-2026-12-16.md` says lesson 10 and Bea's half are still absent; `docs/agent/team/wire/bo.md` says lesson 10 is not yet on main. | Drop "(Lesson 10.)" and change "lessons 8, 10 and 11" to "lessons 8 and 11" (or land lesson 10 first). |
| 23-24 | A `WO:` chat "replies only `ALIGNED`, the order name, `complete`, and the finished file path." | `docs/agent/rules/ASSISTANT_ROUND.md` line 63 says a `WO:` round replies with only `ALIGNED`, the work-order name, and `complete`; `START_AS_A_NEW_ASSISTANT.md` says the same. | Drop "and the finished file path" or add it to `ASSISTANT_ROUND.md` and the start page. |
| 25-26 | "Results go to the wire through a chat in the `AR:`/`WO:` short form." | The wire entry shape is `Did:`/`Ref:`/`Do not repeat:` (`WIRE_HOWTO.md`, `CHANNEL.md`); `AR:`/`WO:` are brief/reply shapes (`ASSISTANT_ROUND.md`). | Drop "in the `AR:`/`WO:` short form" or say the chat writes the wire entry in the wire's three fields and its reply follows `ASSISTANT_ROUND.md`. |
| 40-43 | Rule 8 says the recap template belongs in `AskKim/buffy`. | `docs/agent/team/RECAP_TEMPLATE.md` is still in A3-5; no script references it and no poll page reads it. The shared copy is in `AskKim/buffy` `agent/RECAP_TEMPLATE.md` (confirmed by `docs/agent/team/ask/bo.md` and the raw file). | Move the A3-5 copy to a pointer or delete it and update links to the buffy copy, or record the check/poll that needs it in A3-5. |
| 71-72 | "Wire: append with `npm run wire:append -- --author <author> "did" "claim" "waits"`; an agent chat signs its own label in `docs/agent/team/wire/chats.md`." | `npm run wire:append -- --author chats "did" "claim" "waits"` exits 1: `[wire:append] REFUSED — --author chats needs --chat <label> — an entry in docs/agent/team/wire/chats.md must say which chat wrote it`. `WIRE_HOWTO.md` and `CHANNEL.md` show `--author chats --chat "<label>"`. | Show the agent-chat form with `--chat "<label>"` (or add `[--chat "<label>"]` and say it is required for `chats`). |

**Fix status (2026-12-17).** All five breaks and the two notes are fixed in `d72ebed6f`:

- Lines 15, 82 — fixed in `d72ebed6f`: no lesson in the archived log fits "a read is your own job", so the Lesson 10 cite is dropped; PART 2 now lists lessons 8 and 11.
- Lines 23-24 — fixed in `d72ebed6f`: the `WO:` reply now says only `ALIGNED`, the order name, and `complete`.
- Lines 25-26 — fixed in `d72ebed6f`: results go to the wire in the `Did:`/`Ref:`/`Do not repeat:` shape, and `AR:`/`WO:` are named as brief and reply shapes.
- Lines 40-43 — fixed in `d72ebed6f`: rule 8 now says the shared recap template lives in `AskKim/buffy` at `agent/RECAP_TEMPLATE.md`; `docs/agent/team/RECAP_TEMPLATE.md` was not moved or deleted.
- Lines 71-72 — fixed in `d72ebed6f`: the agent-chat wire command now shows `--author chats --chat "<label>"`.
- Note (rule 8 audit wording) — fixed in `d72ebed6f`: "audit reports" changed to "audits".
- Note (rule 9 cloud-chat push path) — fixed in `d72ebed6f`: added "in a cloud chat, push through the connected GitHub tool."

### What matched

- All named paths exist: `docs/agent/MEMORY_JOGGER.md`, `docs/agent/team/wake/` (`README.md`, `TEMPLATE.md`, `c4912ab.md`), `docs/agent/team/wire/INDEX.md` and the seven author files (`bea`, `bo`, `terry`, `jamie`, `frank`, `casey`, `chats`), `docs/agent/team/ask/INDEX.md` and the six author files, `docs/agent/team/STATE_OF_PLAY.md`, `docs/agent/team/RULINGS_2026-12-13.md` (the only rulings page), `docs/agent/state/REMAINING_WORK.md`, `docs/agent/state/IDLE_WORK.md` (now `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`), `docs/agent/state/FRIEND_READY_FLOOR.md`, `docs/agent/team/WIRE_HOWTO.md`, `docs/agent/team/CHANNEL.md`, `docs/agent/team/MISC_BRIDGE.md`, `docs/agent/rules/ASSISTANT_ROUND.md`, `docs/archive/agent/LESSONS_BUFFY_B_2026-12-13.md`, and `AGENTS.md` §8.
- The poll list, the two free-time pages, the friend-ready floor, the wake-card shape, the wire/ask roster, the staging/living-docs/scratch-pad/recovery-log rules, the wake-email subject/body rule, and the `AGENTS.md` §8 unpushed-branch rule match the pages they cite.
- `npm run wire:append` with a person author works as written; the break is only the missing `--chat` for `--author chats`.
- The `AR:`/`WO:` reply shapes themselves match `ASSISTANT_ROUND.md`; the break is the extra "finished file path" on line 23 and the wire-entry wording on line 25.

### Notes (not counted as breaks)

- Rule 8 also names "audit reports" as belonging in `AskKim/buffy`. A3-5 still holds audit-named pages such as `AskKim/buffy` `audits/AUDIT_SWEEP_2026-12-14.md`, `AskKim/buffy` `audits/AUDIT_BUILD_SCREENS.md` and `docs/agent/findings/SAMPLE_DATA_AUDIT.md`; the 2026-12-16 decision record keeps findings and state pages in A3-5, so this may be wording rather than a clear break.
- Rule 9 says to push a branch to origin before a turn ends. A cloud chat has no GitHub credentials in its shell, so it uses the connected GitHub push; the start page now says this. The rule is doable as written, but it does not name the cloud-chat path.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Fresh `origin/main` `ec66216f7ff8d61debd6f3299aa08ad2f49967bc` (`ec66216f7`). The checks ran at `3cdcc8f0b`; the branch was rebased onto `ec66216f7` before landing. `docs/agent/rules/WORKING_TOGETHER.md` is 84 lines and unchanged from `3cdcc8f0b` through `ec66216f7`; the only cited page changed in that range is `docs/README.md` (five added rows), and the cited rule pages were read at `3cdcc8f0b`. Read-only on the rule page; docs only.

**Commands run.**

| Command | Result |
| --- | --- |
| `npm run rules:load` | PASS; receipt written to `/tmp/pf-rules-receipt.*.json` |
| `npm run wire:append -- --author chats "did" "claim" "waits"` | exit 1: `[wire:append] REFUSED — --author chats needs --chat <label> — an entry in docs/agent/team/wire/chats.md must say which chat wrote it` |
| `npm run wire:append` (bare) | exit 1: usage line with `--author <bea|bo|terry|jamie|frank|casey|chats> [--chat "<label>"] "what I did" "what I claim" "what waits on whom"` |

**Line-by-line coverage.**

| Lines | Checked | Result |
| --- | --- | --- |
| 1-11 | SPDX, title, date, who the rules bind, read on every poll | match |
| 13-16 | rule 1: reads are your own job | break at line 15 (Lesson 10 missing) |
| 17-20 | rule 2: pre-staging | match |
| 21-24 | rule 3: pre-staged batches use `WO:` | break at lines 23-24 (finished file path) |
| 25-27 | rule 4: results on the wire, prose in the chat box | break at lines 25-26 (`AR:`/`WO:` wire form) |
| 28-30 | rule 5: email wakes a teammate | match |
| 31-36 | rule 6: poll list and free-time pages | match |
| 37-39 | rule 7: rules bind the whole team | match |
| 40-44 | rule 8: dev vs `AskKim/buffy` | break at lines 40-43 (recap template still in A3-5) |
| 45-49 | rule 9: push branch before turn ends | match (`AGENTS.md` §8) |
| 50-54 | rule 10: turn summary is not proof | match (`MEMORY_JOGGER.md`) |
| 56-69 | PART 2 poll list and free-time pages | match |
| 71-73 | wire append command | break at lines 71-72 (missing `--chat` for agent chats) |
| 74-79 | staging, living docs, scratch pads, recovery logs | match |
| 80-84 | reply shapes, lessons, wake email | break at line 82 (Lesson 10 missing); rest match |

**Checks for this findings page.** `npm run audit:docs -- --check`, `npm run verify:agent-doc-links` and `git diff --check` run on this branch before landing; results are in the landing report. Follow-up checks on `d72ebed6f`: `npm run audit:docs -- --check`, `npm run verify:agent-doc-links` and `git diff --check` passed. No code, copy, `TAG_READINESS` or verdict changed.
