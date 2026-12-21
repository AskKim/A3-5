SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Per-chat wake cards

## PART 1 — FOR HUMANS

Every poll follows the shared read order in [`POLL_LIST.md`](../../rules/POLL_LIST.md). First the
standing memory, [`MEMORY_JOGGER.md`](../../MEMORY_JOGGER.md), which is the same for every chat. Then
the four per-assistant files in your own folder, then the one small wake card that belongs to this
chat, kept in this folder, when this chat has one: a wake card exists only when a chat has one, so a
chat with no card skips that read. The rest of the poll list is in
[`POLL_LIST.md`](../../rules/POLL_LIST.md).

A wake card holds three lines and nothing else: the main tip the chat last saw with the time, the
one next step for that chat, and the proof line that closes that step — the check and what it gave.
No history, no logs, no prose. When the card is full, the chat replaces a line; it never appends.

The card home is `docs/agent/team/wake/`, beside `wire/` and `ask/` in the shared team folder.
`wire/` and `ask/` already hold one file per author; this folder holds one file per chat, so a chat
owns its card the same way an author owns a wire file. The fixed names `README.md` and `TEMPLATE.md`
stay for the explanation and the shape; every other `.md` file is one chat's card, named by its chat
label (`<chat-label>.md`), never a person's name.

The check is `npm run verify:wake-cards`. It fails a card with a field outside the three, an empty
field, a multi-line or extra-text card, a card with no matching chat label, and a jogger that grows
per-chat state or loses its one pointer line. It does not fail a folder that holds no cards.

## PART 2 — FOR AI / DEVELOPERS

**Path and why.** `docs/agent/team/wake/<chat-label>.md`, with `README.md` (this page) and
`TEMPLATE.md`. It sits inside `docs/agent/team/` beside `wire/` and `ask/`, the two existing
one-file-per-writer homes, so the team folder stays the one place a chat's own record lives. One
file per chat means two chats never edit the same card. The label is the chat's own id or title in
lowercase slug form (`[a-z0-9][a-z0-9-]*`); it is not the wire's free-text `- Chat:` label copied word
for word, and it may not be one of the eight people's names.

**Card shape.** Heading plus exactly three single-line fields, in this order:

```
# Wake card — <chat label>

- Wire mark: main `<tip sha>` <YYYY-MM-DD HH:MM CST|CDT>
- Next step: <one line>
- Proof line: <the check that closes that step and what it gave>
```

- `Wire mark:` names `main`, the commit tip the chat last saw (7–40 lowercase hex), and a real
  Central time.
- `Next step:` is one non-empty line naming the one next step for this chat.
- `Proof line:` is one non-empty line naming the check that closes that step and its result.
- The heading's label must equal the file stem and be a lowercase slug; a missing heading, a
  mismatch, a placeholder or a person's name fails.
- Any other field (`- Owner:`, `- History:`, …), any extra prose line or any continuation line
  fails. `TEMPLATE.md` is held to the same three fields with placeholder values; `README.md` is a
  normal docs page.

**Jogger rule.** `docs/agent/MEMORY_JOGGER.md` keeps one pointer line to this folder and never
carries per-chat state: no card field (`Wire mark:`, `Next step:`, `Proof line:`), no main tip mark,
no chat label, no branch name, and no second mention of wake cards.

**Files and gate.** Start from [`TEMPLATE.md`](./TEMPLATE.md), save as `<chat-label>.md`, and run
`npm run verify:wake-cards` (wired into `npm run verify:gates`). `scripts/verify-wake-cards.ts` is
the CLI; `scripts/lib/teamWake.ts` holds the checks. `--dir <path>` reads another card folder and
`--jogger <path>` another jogger for a deliberate-failure proof. Wake cards are machine-shaped
records, like plan files: `scripts/audit-docs.ts` skips them for the docs-page header and index
rules, while this gate enforces their shape.

A chat has a wake card only when a chat has one; when no chat has one, this folder holds only
`README.md` and `TEMPLATE.md`.
