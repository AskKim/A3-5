SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Channel fresh-eyes read — 2026-12-16

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

This is a read-only fresh-eyes check of [`docs/agent/team/CHANNEL.md`](../team/CHANNEL.md) on fresh `origin/main` `298489ced`, which was unchanged through `788aec7ec` when this branch merged `main` before landing. All 201 lines (145 non-blank) were read word for word; every named path, command and rule was checked against the tree, and the mail wake recipe was checked against the shared Gmail account and Kim's private note about the addresses made on 2026-12-15. The page was not edited; no code, copy, `TAG_READINESS` or verdict changed. No email address, password or key is copied into this page.

**Result: 8 breaks.** Each row names the line and a one-sentence fix.

**Fix status (2026-12-17):** all eight breaks are fixed in `677fac1d8` on [`CHANNEL.md`](../team/CHANNEL.md); the read below is kept as written.

| Line | What the page says | What the tree and account show | Fix in one sentence |
| --- | --- | --- | --- |
| 12-13 | The wire is one append-only file per author: `bea.md`, `bo.md`, `terry.md`, `jamie.md`, `frank.md`, `casey.md`. | The wire folder has seven author files: those six plus `chats.md`; `wire/INDEX.md` has seven author rows; `WIRE_HOWTO.md`, `START_AS_A_NEW_ASSISTANT.md` and `CHANNEL.md` lines 34 and 166 name `chats` as the seventh author. | Add `chats.md` as the agent-chat file so the opening list matches the seven-author roster. |
| 39-42 | A person's entry "carries no chat label"; when a reader sees one, "the proof refuses it". | `scripts/lib/teamWire.ts` (`entryProblems`, around lines 347-368) never fails a chat label on a person's file: it only rejects a label that is a person's name, checks that the heading and `Chat:` line agree, and requires a label only in `chats.md`. `appendWireEntry` allows `--chat` on a person author and writes it; `verify:wire` passes with published entries such as `bo (chat: c8c703f)` (`wire/bo.md:780, 857, 864`), and `CHANNEL.md` lines 172-173 say `--chat` on a person's author is allowed. | Replace lines 39-42 with what the proof does: a person's entry may carry an optional chat label, only `chats.md` requires one, and a label may never be a person's name; remove the self-contradiction with lines 172-173. |
| 76-87, 180-185 | "The filter reads the subject"; each assistant has one subject token; Casey's token is `WAKE-CASEY`; "the token is the whole of the routing"; a token on the wrong thread "arrives and is never read, with no second signal"; filter on the per-assistant token in the shared inbox. | The shared Gmail account has no filters (`GMAIL_LIST_FILTERS` is empty), so no Gmail filter reads the subject. The only wake-related message in that account is the 2026-12-14 17:39 UTC test from Kim's shared Gmail to itself, subject `WAKE test - Casey wake channel`; its body says "an email whose subject starts with WAKE reaches my thread." The rule evidenced is a `WAKE` subject prefix on Kim's shared Gmail account; `WAKE-CASEY` appears nowhere else in the tree or account except this page and `LANDED.md:115` reporting this page's wording. The page calls the inbox "the shared inbox" and "one mail account" but never names Kim's shared Gmail as the wake account. | Rewrite the recipe to the rule that is proved: Kim's shared Gmail account is the wake account, a subject that starts with `WAKE` reaches the thread, and any per-assistant token rule must name the mechanism that enforces it (not a Gmail filter) and Kim's dated word for it; drop the unproved wrong-thread/no-second-signal claim unless it is recorded. |
| 74-87, 180-185 | The recipe names one shared mail account and one token per assistant, says "the token is the whole of the routing", and never mentions the addresses made on 2026-12-15. | Kim's private chat artifact `Three free email addresses (no phone)` (updated 2026-12-15 07:18 UTC) says three free addresses were made on 15 Dec 2026 for A3-5: one each on Proton, Secria and Aster Mail, all logged in and working with a welcome mail in each inbox. With a three-address side to the recipe, "one mail account" and "the token is the whole of the routing" are at best incomplete. | Add the three-address side of the recipe by provider and rule only (no address, password or key), and state how the three addresses relate to Kim's shared Gmail account and to routing. |
| 89-100, 186-188 | "Every poll keeps a 'last seen' note outside memory: its own file, in its own folder"; each poll reads the index, reads entries newer than the cursor and rewrites the cursor. | No cursor file path is named, and no cursor file exists in the A3-5 tree or in `AskKim/Misc` `todo/` or `logs/`. The poll lists in `WORKING_TOGETHER.md`, `START_AS_A_NEW_ASSISTANT.md` and `AGENT_READING_MAP.md` do not mention a cursor file; a wake card holds `Wire mark: main <sha> <time>`, not a per-poll entry cursor; no script or gate reads or writes one. The page's own promise (lines 5-7) is to describe what exists. | Name the cursor file's path, folder and format when it exists, or list the cursor rule under "What is not built yet"; if the wake card's wire mark is the cursor, point the rule at it instead. |
| 174-175 | `npm run verify:wire` checks "entry shape, author matches the file, plain text, freshness". | `docs/agent/team/WIRE.md` PART 2 and `scripts/verify-wire.ts` also enforce ledger row C1 from 2026-12-15: an entry that quotes a size must name its base and its direction. `verify:wire` PASSes on the tree and prints legacy entries from before that date. | Add the size base-and-direction rule to the gate bullet, or point that bullet at `WIRE.md` so a reader does not fail `verify:wire` by following `CHANNEL.md`. |
| 134-141 | "Today, one assistant's 20-minute poll fired on schedule and reported nothing"; "round-trip cost is about ten minutes each way at a 20-minute period ... under an hour at worst". | The text dates from the page's creation on 2026-12-13 (`d97ccf828`); "Today" is stale and no date, wire entry or other record in the tree states the silent poll or the ten-minutes-each-way measurement. | Date the measurement and name the record it came from, or move it to a dated report so "Today" cannot be read as the current day. |
| 150-156 | "Bo's own mail wake is not connected. The browser attempt failed"; "the wire is still read by whoever opens it, so a wake mechanism is still needed for both." | No record in the tree gives Bo's mail-wake state or the browser attempt, and the one wake test in the shared Gmail is Casey's; "Bo's own mail wake" also sits badly with the shared-account model in lines 76-80. The "still needed for both" sentence contradicts lines 61-80, which describe a 20-minute scheduled wake already running and a mail watcher recipe "we run now". | Add a date and source for Bo's wake state (or remove it), and say which wake mechanism is missing for the ask line and the wire instead of saying a wake mechanism is still needed when two are described above. |

**Fix status (2026-12-17).** All eight breaks are fixed in `677fac1d8`:

- Lines 12-13 — fixed in `677fac1d8`: `chats.md` is added to the wire file list as the one file an agent chat writes.
- Lines 39-42 — fixed in `677fac1d8`: the page now says a person's entry usually carries no chat label, a person's own chat may add `--chat` on their author, and `verify:wire` accepts that label when the heading and `Chat:` line agree and the label is not a person's name; it refuses a person's-name label, a heading/`Chat:` mismatch and any `chats.md` entry with no label.
- Lines 76-87, 180-185 (wake-by-mail recipe) — fixed in `677fac1d8`: the recipe is marked as the rule the wake intends; it runs on Kim's shared Gmail account; the 2026-12-14 wake test proved only a subject starting with `WAKE`, not an exact per-assistant subject; no Gmail filter exists in the shared account; the wrong-thread claim is marked unproven; the exact per-assistant token is removed from the page.
- Lines 74-87, 180-185 (three free addresses) — fixed in `677fac1d8`: the page names only that Kim made three free addresses on 2026-12-15 for A3-5, one per assistant, for this recipe; no address, provider name, password or key was added.
- Lines 89-100, 186-188 — fixed in `677fac1d8`: the page says plainly that no cursor file, path or mechanism exists in the tree, marks the rule as intended and not built, and adds the cursor rule to "What is not built yet".
- Lines 174-175 — fixed in `677fac1d8`: the `verify:wire` gate list now includes a quoted size on or after 2026-12-15 naming its base and direction.
- Lines 134-141 — fixed in `677fac1d8`: "Today" is dated to 2026-12-13 and the round-trip figures are marked unsourced.
- Lines 150-156 — fixed in `677fac1d8`: Bo's mail wake status is marked unsourced, and the page now says the wire and ask line have no file-change wake, so a file-change wake is still needed for both.

**Notes, not breaks.**

- Lines 104-109 and 193-195 (Terry, Jamie and Frank are teammates and a wire entry is a report) and lines 111-122 and 189-192 (bad news goes to four places) are dated Kim rules in `CHANNEL.md`, but neither appears independently in `DECISIONS.md` or `RULINGS_2026-12-13.md`. They are dated so a later reader knows they go stale; if they still bind, a dated decision row or ruling would make them checkable against a second record.
- Lines 61-63 and 176-178 (the 15-minute floor, 20-minute period and five-minute background command) are platform limits with no record outside this page except Bea's original wire entry (`wire/bea.md:154`); they cannot be checked against the platform from the tree.
- Lines 166-173 call the chat label "free text"; `scripts/lib/teamWire.ts:588` also refuses a label longer than 120 characters and collapses whitespace. The 120-character cap is worth one clause beside "free text".
- Line 51-52, added in `697a34fd`, matches `AskKim/buffy` `agent/TOKEN_FREE_WORK.md` ("Read it and the wire on a timer, a couple of times a day") and the `Dev - Chat Box` artifact exists in the workspace; that line stands.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** `docs/agent/team/CHANNEL.md` on fresh `origin/main` `298489ced97c42e8cd9eeaf94871ef7de923b162`; the branch merged `origin/main` `7e4a76177` before editing and `788aec7ec` before queueing; `CHANNEL.md` is unchanged across that range (`git diff 298489ced..788aec7ec -- docs/agent/team/CHANNEL.md` is empty). 201 lines, 145 non-blank, 8 breaks. Read-only on `CHANNEL.md`; docs only.

**Commands run.** No command was run that changes the wire.

| Command | Result |
| --- | --- |
| `npm run wire:append -- --author bea "test did" "test claim" "test waits"` on a temporary copy of `docs/agent/team/wire/` | PASS: `one entry by bea in docs/agent/team/wire/bea.md; the file now holds 37 entries and ... INDEX.md was rebuilt`; temporary copy deleted, workspace clean |
| `npm run wire:append -- --author chats "did" "claim" "waits"` | exit 1: `[wire:append] REFUSED — --author chats needs --chat <label> — an entry in docs/agent/team/wire/chats.md must say which chat wrote it` |
| `npm run wire:append -- --author chats --chat bo "did" "claim" "waits"` | exit 1: `[wire:append] REFUSED — "--chat bo" is a person's name — a chat signs its own label (a chat id, a chat title or both), never a person; only bo writes --author bo` |
| `npm run verify:wire-index` | PASS — `docs/agent/team/wire/INDEX.md matches 7 author file(s) holding 322 entry(s)` |
| `npm run verify:wire` | PASS — `7 author file(s), 322 entry(s); newest 2026-12-16 23:28 CST by chats`, with legacy size lines printed for entries before 2026-12-15 |
| Gmail account inspection (`GMAIL_LIST_FILTERS`, `GMAIL_LIST_LABELS`, `GMAIL_FETCH_EMAILS`) | 0 filters; 7 author files; 37 inbox messages; one wake-related message, the 2026-12-14 17:39 UTC test from Kim's shared Gmail to itself, subject `WAKE test - Casey wake channel`, body says a subject starting with `WAKE` reaches the thread |

**All named paths exist.**

- `docs/agent/team/wire/{bea,bo,terry,jamie,frank,casey,chats}.md` and `docs/agent/team/wire/INDEX.md`
- `docs/agent/team/ask/` (six author files and `INDEX.md`), `docs/agent/team/MISC_BRIDGE.md`
- `AskKim/Misc` `logs/README.md` (the public URL in lines 145-148 returns the recovery-log rules: four weekly files, append-only, sanitized, never read on a poll), `logs/<assistant>/<ISO week>.md`, `todo/<assistant>.md`, `staging/<job>/MANIFEST.md`
- `AskKim/buffy` and `AskKim/Pedigree` are public repos; `AskKim/Pedigree` matches the permission rule in lines 128-132 and 196-197

**Line-by-line coverage.**

| Lines | Checked | Result |
| --- | --- | --- |
| 1-8 | title, purpose, "describes what exists" promise | part match; breaks below where the page describes a cursor and wake states that are not recorded |
| 9-20 | wire definition, author files, fields, generated index | break at 12-13 (`chats.md` missing); fields, index shape and author counts match |
| 21-27 | append command, index gate and its message | match; append tested on a temporary copy, refusal paths tested, `verify:wire-index` PASS, error text names `npm run wire:index` |
| 29-47 | who writes where, chat labels, brief rule | break at 39-42 (proof does not refuse a person's chat label; lines 172-173 say it is allowed); rest matches `WIRE_HOWTO.md` and `teamWire.ts` |
| 49-55 | mailbox not doorbell, twice-daily reading cadence | match `AskKim/buffy` `agent/TOKEN_FREE_WORK.md` and the `Dev - Chat Box` artifact |
| 57-72 | three wake mechanisms, timer limits, event watcher, background command | matches the page's own later section; platform limits have no second record in the tree |
| 74-87 | wake-by-mail recipe | breaks at 76-87 and 74-87 (filter, token, account, wrong-thread claim, three addresses) |
| 89-100 | cursor rule | break: no file path, no cursor file, no reader or writer in the tree |
| 102-109 | teammate wire entry is a report | dated Kim-by-Casey rule; no independent record in `DECISIONS.md` or `RULINGS_2026-12-13.md` |
| 111-122 | bad news goes to four places | dated Kim rule; no independent record in `DECISIONS.md` or `RULINGS_2026-12-13.md` |
| 124-132 | permission never travels by wire or email | match `START_AS_A_NEW_ASSISTANT.md` and `WORKING_TOGETHER.md`; `AskKim/Pedigree` named correctly |
| 134-141 | measured silent poll and round-trip cost | break: undated "Today", no record of the measurement in the tree |
| 143-148 | recovery logs, rules URL, four weekly files | match `AskKim/Misc` `logs/README.md` and `MISC_BRIDGE.md` |
| 150-156 | what is not built; ask line split | ask-line split matches `docs/agent/team/ask/`; break at Bo's wake state and "still needed for both" |
| 158-167 | PART 2 wire, index, append roster | match (append roster has all seven authors; heading template for chats is completed at 168-173) |
| 168-175 | chat door, label rules, gates | lines 168-173 match `teamWire.ts`; break at 174-175 (size base-and-direction rule omitted); 120-character label cap not stated |
| 176-179 | wake mechanisms in PART 2 | same as 57-72 |
| 180-185 | wake by mail in PART 2 | breaks at 180-185 (same filter, token, account and three-address breaks) |
| 186-188 | cursor in PART 2 | break: no path or mechanism named |
| 189-192 | bad news four places in PART 2 | same as 111-122 (dated rule, no independent record) |
| 193-195 | teammate report in PART 2 | same as 102-109 (dated rule, no independent record) |
| 196-197 | permission in PART 2 | match |
| 198-201 | bridge repo, living docs, scratch pads, recovery logs | match `MISC_BRIDGE.md` and the `AskKim/Misc` tree |

**Checks for this findings page.** `npm run audit:docs -- --check`, `npm run verify:agent-doc-links` and `git diff --check` run on this branch before landing; results are in the landing report. No code, app copy, `TAG_READINESS` or verdict changed; `CHANNEL.md` was not edited by the read. The follow-up fixes landed in `677fac1d8` (see Fix status above).
