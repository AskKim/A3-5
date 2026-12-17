SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Wake cards fresh-eyes read — 2026-12-17

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

This is a read-only check of the wake card instructions and the cards beside them:
[`docs/agent/team/wake/README.md`](../team/wake/README.md), `TEMPLATE.md` and the one card
`c4912ab.md`, on fresh `origin/main` `dc60e7f36`. All lines were read word for word and each path,
label, field and claim was checked against the tree, the wire files, the wake-card gate and the
remote branches. The wake pages were not edited; no code or copy changed.

**Result: 4 breaks in the wake pages.**

**Follow-up (2026-12-17):** the README breaks and the TEMPLATE note are fixed in `10dc6833f`; the
retired-card break stays a gap (see Fix status below). The read above is kept as written.

| Lines | What the page says | What the tree shows | Fix in one sentence |
| --- | --- | --- | --- |
| README 8-10 | "Every poll reads two pages. First the standing memory, `MEMORY_JOGGER.md` ... Then the one small wake card". | Current poll instructions name more pages. `START_AS_A_NEW_ASSISTANT.md:97` says every poll reads the jogger, the wake card, the wire index and own author file, the ask index, `STATE_OF_PLAY.md`, the newest `RULINGS_*.md` page, and state pages when looking for work or closing a row; `MEMORY_JOGGER.md:34-35` says the same ("Every poll also reads the wire index ..."). | Say a poll starts with these two pages, or point to the full poll list in `START_AS_A_NEW_ASSISTANT.md`. |
| README 31-33 | "The label is the chat's own id or title in lowercase slug form, matching the wire's `- Chat:` label convention (for example `c8c703f`, `c4912ab`)". | `CHANNEL.md:35,178` and `WIRE_HOWTO.md:54` call the wire chat label free text: a chat id, a chat title, or both. `wire/chats.md` has 39 distinct `- Chat:` labels, including `freebuff/0235c0d7f343d1fc039b9708` (`:32`), `freebuff-633db320e0726e495991958b` (`:25`) and `KINDLE-DIALOG-2`; they are not lowercase slugs. Neither `c8c703f` nor `c4912ab` appears in `chats.md`; both appear only on `wire/bo.md` own-chat entries from 2026-12-14/15, and neither `freebuff/c8c703f*` nor `freebuff/c4912ab*` branch exists on `origin`. | Say the card label must be a lowercase slug (`[a-z0-9][a-z0-9-]*`) that need not equal the wire `Chat:` label, and replace the stale examples. |
| README 66-67 | "`c4912ab.md` is the real card for this chat, labelled from its branch `freebuff/c4912ab300e4dac378614203`." | The README is shared by every chat, so "this chat" names no reader's chat; no `freebuff/c4912ab*` branch exists on `origin`; the chat label `c4912ab` is retired (it has no entry in `wire/chats.md`). | Call it an example card from an earlier chat and drop the dead branch reference, or replace it with a live chat card. |
| Card `c4912ab.md` 1, 3-5 | Heading `# Wake card — c4912ab`; wire mark `main d0f395818 2026-12-15 04:38 CST`; "Next step: None — the wake card landed on main as d0f395818; read the jogger and this card on the next poll."; one-time proof line. | The only card names a chat that is no longer in use: no `freebuff/c4912ab*` branch exists on `origin` and `c4912ab` is absent from `wire/chats.md`, whose recent entries use other labels (`freebuff-633db...` at `:25`, `freebuff/0235...` at `:32`, `freebuff/de5c...` at `:60`, `freebuff/613e...` at `:67`). The wire mark is the 2026-12-15 landing tip; line 4 says "None" instead of the one next step `README.md:47` requires; line 5 records the one-time landing checks. The folder has no card for any chat now writing to the wire. | Remove or archive the retired card and add a card for a chat in use from `TEMPLATE.md`. |

### What matched

- All named paths and links exist: `docs/agent/MEMORY_JOGGER.md` (the `../../MEMORY_JOGGER.md` link
  resolves), `docs/agent/team/wake/`, `wire/` and `ask/` beside it, `README.md`, `TEMPLATE.md`,
  `scripts/verify-wake-cards.ts`, `scripts/lib/teamWake.ts` and `scripts/audit-docs.ts`.
- `npm run verify:wake-cards` passed: 1 card in `docs/agent/team/wake/`, three single-line fields
  with a matching chat label, and one jogger pointer line with no per-chat state.
- `MEMORY_JOGGER.md:34` is the one pointer line to `team/wake/`; it has no second wake mention, no
  card field, no main tip mark, no chat label and no branch name.
- The card shape matches the gate: heading plus exactly `Wire mark`, `Next step` and `Proof line` in
  order; the heading label equals the file stem and is a lowercase slug. The card's wire mark names
  `main`, a real commit `d0f395818` (merge of `queue-1797330903296-83060ee`, 2026-12-15 10:35:47 UTC
  = 04:35:47 CST) and a real Central time. `TEMPLATE.md` carries the same three fields with
  placeholders and is exempt from the real-tip check.
- `verify:wake-cards` is wired into `scripts/gates.json`; `--dir <path>` and `--jogger <path>` exist
  in `scripts/verify-wake-cards.ts`. `scripts/audit-docs.ts` excludes the wake cards and
  `TEMPLATE.md` from the docs-page header and index rules while keeping `README.md` as a docs page,
  as README lines 63-64 say.
- No Markdown link in the wake pages is dead. The card fields do not contradict `CHANNEL.md`,
  `ASSISTANT_ROUND.md` or `WIRE_HOWTO.md`; the only wire mismatch is the label convention above.

### Notes (not counted as breaks)

- **TEMPLATE line 3** shows `<YYYY-MM-DD HH:MM CST>`, while README line 40 shows
  `<YYYY-MM-DD HH:MM CST|CDT>` and the gate accepts both labels (`isCentralClock` rejects `CST` in
  daylight time). The template is skipped by the real-tip check, so it passes; use `CST|CDT` when
  the page is next edited.
- **README lines 22-24** name only some failures of the gate. The gate also fails a missing required
  field, a missing or mismatched heading, a placeholder label, a person's name as label, a bad slug,
  a malformed wire mark or time, a missing `README.md` or `TEMPLATE.md`, no real card at all and a
  non-Markdown file in the folder. The sentence is not wrong; it is not the full list.
- **README line 17** says `wire/` and `ask/` hold one file per author. That holds for the wire (six
  people plus `chats`) and for the ask line (six people only; chats have no ask file).
- **Card line 5** paraphrases the gate output as "1 card, 3 fields, jogger pointer present". The
  current gate prints `PASS — 1 wake card(s) in docs/agent/team/wake/, each exactly three single-line
  fields ...`; it is a one-time record, not a live failure.

### Fix status (2026-12-17, commit `10dc6833f`)

- **README 8-10 — fixed in `10dc6833f`:** a poll now starts with these two pages and points to
  `START_AS_A_NEW_ASSISTANT.md` for the rest of the poll list.
- **README 31-33 — fixed in `10dc6833f`:** the label rule now says the card label is a lowercase
  slug, not the wire's free-text `- Chat:` label copied word for word; the stale `c8c703f` and
  `c4912ab` examples are removed.
- **README 66-67 — fixed in `10dc6833f`:** the example now calls `c4912ab.md` a real card from an
  earlier chat, kept as an example now that its branch is gone; the dead branch reference is
  removed.
- **TEMPLATE line 3 — fixed in `10dc6833f`:** the placeholder time label is now `CST|CDT`, matching
  README line 40 and the gate.
- **Card `c4912ab.md` 1, 3-5 — skipped as a gap in `10dc6833f`:** the card still names retired chat
  `c4912ab` and still holds the 2026-12-15 snapshot. Removing it makes `verify:wake-cards` fail
  because the folder must hold a real card, and adding a card for a chat in use means writing that
  chat's own card, another owner's page. The card stays until a live chat adds its own card or the
  gate accepts an empty card home; README line 66-67 now calls it an earlier chat's example.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Fresh `origin/main` `dc60e7f36` at the time of the read. `docs/agent/team/wake/README.md`
is 67 lines (52 non-blank), `TEMPLATE.md` is 5 lines (4 non-blank) and `c4912ab.md` is 5 lines (4
non-blank). No wake page was edited; docs only; no code or copy change.

**Commands run.**

| Command | Result |
| --- | --- |
| `npm run verify:wake-cards` | PASS — 1 card, three fields, matching label, one jogger pointer line, no per-chat state |
| `git ls-remote --heads origin 'freebuff/c4912ab*' 'freebuff/c8c703f*'` | no matching branch |
| `git ls-remote --heads origin 'freebuff/*'` | 40 `freebuff/*` branches, none named `c4912ab` or `c8c703f` |
| `grep` on `docs/agent/team/wire/chats.md` | 39 distinct `- Chat:` labels; none is `c4912ab` or `c8c703f`; recent labels are `freebuff-633db...`, `freebuff/0235...`, `freebuff/de5c...`, `freebuff/613e...` |
| `git show -s d0f395818` | real merge commit on `main`, 2026-12-15 10:35:47 UTC (04:35:47 CST) |

**Line-by-line coverage.**

| Lines | Checked | Result |
| --- | --- | --- |
| README 1-2 | SPDX header | match |
| README 4-10 | title, human intro, poll pages | break at 8-10 ("Every poll reads two pages") |
| README 12-14 | card holds three lines and no history | match |
| README 16-20 | card home, fixed names, one file per chat | match; card folder holds one card, for a retired chat (card row) |
| README 22-24 | gate failure summary | match; note on omitted failures |
| README 26-33 | PART 2 path, one file per writer, label convention | break at 31-33 (wire label is free text; examples not in use) |
| README 35-43 | card shape heading and three fields | match |
| README 45-53 | field rules, heading/label rules, TEMPLATE/README split | match |
| README 55-57 | jogger rule | match (`MEMORY_JOGGER.md:34`, gate PASS) |
| README 59-64 | TEMPLATE, gate, scripts, `--dir`/`--jogger`, audit-docs skip | match |
| README 66-67 | example card and branch | break (shared "this chat", dead branch, retired label) |
| TEMPLATE 1-5 | heading and three placeholder fields | match shape; note line 3 shows `CST` only |
| Card `c4912ab.md` 1-5 | heading, wire mark, next step, proof line | break (retired chat, stale 2026-12-15 state, "None" next step, no card for a chat in use) |

**Checks for this findings page.** `npm run audit:docs -- --check`,
`npm run verify:agent-doc-links` and `git diff --check` run on this branch before landing; results
are in the landing report. No wake-page edit, code or copy change.
