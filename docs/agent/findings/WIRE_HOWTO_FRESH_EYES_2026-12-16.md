SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Wire how-to fresh-eyes read — 2026-12-16

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

This is a read-only check of [`docs/agent/team/WIRE_HOWTO.md`](../team/WIRE_HOWTO.md) on fresh `origin/main` `a7bb85b33` (WIRE_HOWTO unchanged through `1576d55ac`). All 89 lines (64 non-blank) were read word for word, and each path, command, rule and claim was checked against the tree, `docs/agent/team/CHANNEL.md`, `docs/agent/team/WIRE.md`, `docs/agent/team/wire/`, `scripts/wire-append.ts`, `scripts/wire-index.ts`, `scripts/verify-wire.ts`, `scripts/verify-wire-index.ts`, `scripts/lib/teamWire.ts`, `scripts/gates.json`, CI and the Merge Train. The rule page was not edited in the read job; the five fixes were applied on 2026-12-17 in `e00ee94e8`. No code, copy, gate, decision row or verdict changed.

**Result: 5 breaks in the page.** Every named path exists and the append command works as written for people and chats. The breaks are one roster omission, one index row-count error, one false atomicity claim, one incomplete entry shape for chats, and one incomplete gate description.

**Fix status (2026-12-17):** all 5 fixed in `e00ee94e8`; the script was not changed.

| Line | What the page says | What the tree shows | Fix in one sentence |
| --- | --- | --- | --- |
| 12-17, 37 | "There is one file for each person" lists six files, and "it refuses a name that is not on the list above" | The roster is seven authors: the six people plus `chats`. `--author chats --chat "test-chat"` exits 0 (tested), so `chats` is accepted even though it is not in the list above. | Add `docs/agent/team/wire/chats.md` to the list, or say "the six people above plus `chats`". |
| 42 | "`docs/agent/team/wire/INDEX.md` is a short page with one row per person: their file, the date of their newest note, and one line about it." | The index has seven rows: `bea`, `bo`, `terry`, `jamie`, `frank`, `casey` and `chats`. Each row shows the date and time (`2026-12-16 23:47 CST`), not only the date. | Say "one row per author (the six people and `chats`), with the date and time of their newest note". |
| 78-79 | "stamps `America/Chicago` and calls `writeIndex`, so the entry and the index land together or not at all." | `appendWireEntry` writes the author file first, then calls `writeIndex`. In a temporary repo with `terry.md` removed, `wire:append --author bea ...` refused with the missing-file error but `bea.md` grew from 378 to 384 lines; the entry was written and the index was not rebuilt. | Say the entry is written first and `writeIndex` runs after it; if the index rebuild refuses, the entry is already written and the index is stale. |
| 82-84 | "The heading is `### YYYY-MM-DD HH:MM CST\|CDT — <author>`; the three lines are ... `Did:`, `Ref:` and `Do not repeat:`" | Chats entries carry `(chat: <label>)` in the heading and a fourth `- Chat: <label>` line; a person entry with `--chat` also gets both (tested). `CHANNEL.md` Part 2 says the chat heading is `— chats (chat: <label>)` and the own line is `- Chat: <label>`. | Add the optional `(chat: <label>)` heading suffix and the fourth `- Chat: <label>` line for entries with a chat label. |
| 85-86 | "`npm run verify:wire` (entry shape, author matches the file, plain text, freshness)" | `verify:wire` also enforces the chat-label rules (a label in `chats.md`, heading and `Chat:` line agree, no person's name) and the size base-and-direction rule from 2026-12-15. `CHANNEL.md` Part 2 names the size rule and says `verify:wire` enforces the chat rules. | Add the chat-label rules and the size base-and-direction rule to the gate description. |

### Fix status

- **Lines 12-17, 37 — fixed in `e00ee94e8`:** `chats.md` is now in the roster list, and the page says the command accepts `--author chats` for the shared chat file while a chat's own label has its own rule below.
- **Line 42 — fixed in `e00ee94e8`:** the index now reads as one row per author file (the six people and `chats`, seven rows), with the date and time of its newest note.
- **Lines 78-79 — fixed in `e00ee94e8`:** the page now says the helper writes the entry to the author file first and then calls `writeIndex`; if `writeIndex` fails, the entry is already written and the index is stale, so fix the cause and run `npm run wire:index`. The script was not changed.
- **Lines 82-84 — fixed in `e00ee94e8`:** the entry shape now adds ` (chat: <label>)` to the heading and a fourth `- Chat: <label>` line when there is a chat label.
- **Lines 85-86 — fixed in `e00ee94e8`:** the `verify:wire` description now includes the chat-label rules and the size rule from 2026-12-15 (a quoted size names its base and direction).

### What matched

- **All named paths exist:** `docs/agent/team/wire/bea.md`, `bo.md`, `terry.md`, `jamie.md`, `frank.md`, `casey.md`, `chats.md`, `INDEX.md`, `scripts/wire-append.ts`, `scripts/gates.json` and `docs/agent/team/WIRE.md`. The page has no Markdown links to check; every inline path exists.
- **The append command works as written:** in a temporary repo, `wire:append -- --author bea "test did" "test ref" "test waits"` exits 0 and writes `bea.md`; `wire:append -- --author chats --chat "test-chat" ...` exits 0 and writes `chats.md`; `--chat` on a person's author exits 0.
- **The refusals work as written:** `--author chats` with no `--chat` is refused; `--chat bo` is refused as a person's name; `--file docs/agent/team/wire/bo.md` under `--author bea` is refused; `--author "Buffy A"` is refused with "signs as bea now".
- **The index and its gate match:** `docs/agent/team/wire/INDEX.md` has seven author rows; `npm run verify:wire-index` PASS — matches 7 author files holding 325 entries. The stale-index message names `docs/agent/team/wire/INDEX.md` and the fix `npm run wire:index`.
- **The wire gate matches the tree:** `npm run verify:wire` PASS — 7 author files, 325 entries, newest `2026-12-17 00:25 CST` by `chats`, with 52 legacy size lines printed and no failures. In a temporary repo, `verify:wire` failed a heading/`Chat:` mismatch, a person-name chat label, and a 2026-12-15 entry quoting `372 KiB` without a base or direction.
- **Who writes where agrees with `CHANNEL.md`:** a person's file is written only by that person; a chat writes only to `chats.md` and signs a free-text label; a label may never be a person's name; `--chat` on a person's author is allowed for that person's own chat; old `Buffy A` / `Buffy B` headings remain in `bea.md` / `bo.md` and resolve to `bea` / `bo`.
- **The gates are wired:** `verify:wire` and `verify:wire-index` are in `scripts/gates.json` and in `.github/workflows/ci.yml`; the Merge Train runs `npm run verify:gates` on every landing.
- **`WIRE.md` is a signpost:** it points at `wire/` and `wire/INDEX.md`, and holds no shared log entries.

### Wording note

- `WIRE_HOWTO.md` line 37 says the command "refuses to write in somebody else's file"; the helper enforces this by refusing a `--file` that does not match `--author`, not by knowing who is running it. The page's Part 2 line 78 states the `--file` rule accurately.

### Commands run

- `npm run rules:load` — PASS.
- `npm run audit:docs -- --check` — PASS; 4591 files scanned, 70 README(s), 0 finding(s).
- `npm run verify:agent-doc-links` — PASS; 3201 links across 468 files, 216 fragments.
- `npm run verify:wire` — PASS; 7 author file(s), 325 entry(s); newest `2026-12-17 00:25 CST` by `chats`.
- `npm run verify:wire-index` — PASS; `docs/agent/team/wire/INDEX.md` matches 7 author file(s) holding 325 entry(s).
- `git diff --check` — clean.
- Temporary git-repo tests of `wire:append` for a person, a chat, a chat with no label, a chat with a person's name, a wrong `--file`, a person with `--chat`, a legacy author, and the missing-author-file case; temporary `verify:wire` tests for a heading/`Chat:` mismatch, a person-name label, and a size without base or direction.

## PART 2 — FOR AI / DEVELOPERS

**Line-by-line coverage.**

| Lines | Checked | Result |
| --- | --- | --- |
| 1-6 | title, intro | match |
| 8-20 | where you write, six person files, nobody writes in another's file | break at 12-17 (roster list omits `chats.md`); rest matches |
| 22-38 | one command, three parts, four effects, refusals | break at 37 ("list above" omits `chats`); rest matches |
| 40-46 | index, `verify:wire-index`, fix command | break at 42 ("one row per person"); rest matches |
| 48-63 | agent chat, `chats.md`, label, refusals, person's name | match |
| 65-69 | short names, old `Buffy A` / `Buffy B` | match |
| 71-81 | read, append, `--file`, `America/Chicago`, `writeIndex`, `--chat` rules | break at 78-79 (atomicity); rest matches |
| 82-84 | files, marker, heading, three fields | break (chat heading suffix and fourth `Chat:` line omitted) |
| 85-87 | gates, `gates.json`, CI, Merge Train | break at 85-86 (gate description incomplete); rest matches |
| 88-89 | do not edit `WIRE.md`, `INDEX.md`, another's entry | match |

**Break details.**

1. **Lines 12-17 and 37 — the roster list omits `chats.md`.** The list names six person files; the roster in `scripts/lib/teamWire.ts` is `bea`, `bo`, `terry`, `jamie`, `frank`, `casey`, `chats`. Tested: `wire:append --author chats --chat "test-chat" "test did" "test ref" "test waits"` exits 0, so line 37's "refuses a name that is not on the list above" is false for `chats`. Add `docs/agent/team/wire/chats.md` to the list, or say "the six people above plus `chats`".
2. **Line 42 — the index has one row per author, not one per person.** `docs/agent/team/wire/INDEX.md` has seven rows: the six people and `chats`. Each row shows the date and time (`2026-12-16 23:47 CST`), not only the date. Say "one row per author (the six people and `chats`), with the date and time of their newest note".
3. **Lines 78-79 — the entry and index are not atomic.** `appendWireEntry` in `scripts/lib/teamWire.ts` writes the author file, then calls `writeIndex`. In a temporary repo with `terry.md` removed, `wire:append --author bea "atomic did" "atomic ref" "atomic waits"` refused with `docs/agent/team/wire/terry.md is missing`, but `bea.md` grew from 378 to 384 lines; the entry was written and the index was not rebuilt. Say the entry is written first and `writeIndex` runs after it; if the index rebuild refuses, the entry is already written and the index is stale.
4. **Lines 82-84 — the entry shape omits the chat label.** `appendWireEntry` writes `### <stamp> — <author> (chat: <label>)` and a fourth `- Chat: <label>` line when `--chat` is given, for `chats` and for a person's author. Current `chats.md` entries show both. `CHANNEL.md` Part 2 says the chat heading is `— chats (chat: <label>)` and the own line is `- Chat: <label>`. Add the optional heading suffix and fourth line.
5. **Lines 85-86 — the `verify:wire` description is incomplete.** `scripts/verify-wire.ts` and `scripts/lib/teamWire.ts` also enforce: a label in `chats.md`, heading and `Chat:` line agreement, no person's name as a chat label, and the size base-and-direction rule from 2026-12-15. Tested in a temporary repo: a heading/`Chat:` mismatch, a person-name label, and a 2026-12-15 entry quoting `372 KiB` without base or direction each fail `verify:wire`. `CHANNEL.md` Part 2 names the size rule and says `verify:wire` enforces the chat rules. Add both to the gate description.

**Checks.** `npm run audit:docs -- --check` PASS (4591 files, 70 READMEs, 0 findings); `npm run verify:agent-doc-links` PASS (3201 links, 468 files, 216 fragments); `npm run verify:wire` PASS (7 author files, 325 entries); `npm run verify:wire-index` PASS (7 author files, 325 entries); `git diff --check` clean. The rule page fixes are in `e00ee94e8`; docs only; no code, copy, gate, decision row or verdict changed.
