SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Assistant rounds: the short close for AR: and WO: messages

## PART 1 — FOR HUMANS

Some rounds are briefings between assistants, not reports to the owner. On those rounds the full
owner-facing block (`ALIGNED`, `PLANS:`, `EXISTING INCOMPLETE:`, `STATUS:`, the `NOW:` clock line and
`Need from you:`) is text the owner never needs to read, and it costs tokens on every round. So on
those rounds the block is dropped and a shorter close is used.

The trigger is the first word of the message: `AR:` for an assistant round, `WO:` for a work-order
round. A message with neither keeps the full block exactly as it is today.

The full block stays on every round the owner reads. The owner reads it to know where a chat stands,
so it is never dropped there.

## PART 2 — FOR AI / DEVELOPERS

**Last-Edited:** 2026-12-15

### Round one — assistant round, first word `AR:`

An assistant-to-assistant briefing round, such as an assistant or the owner briefing a chat. Drop the
whole owner-facing block: no `ALIGNED`, no `PLANS:`, no `EXISTING INCOMPLETE:`, no `STATUS:`, no
`NOW:` line and no `Need from you:`.

Close instead with these lines, each on its own line, as many times as the work needs:

```
DONE <row or thing>: <commit>
OPEN <row or thing>: <the one blocker>
NEED: <the one thing from the sender, or nothing>
```

No prose summary and no owner-facing wording. Proof facts stay when the brief asks for them. The
wire entry and the state page are unchanged. Nothing else about the round changes: the same rules,
gates, reading order, claims and landing.

### Round two — work-order round, first word `WO:`

A message that asks only for a work-order file, where everything is predefined and there are no
questions. It is not a read-only round (it creates a file), so the assistant-round shortcut never
fires on it.

The whole reply is three lines, nothing else:

- line 1: `ALIGNED`
- line 2: the work-order file name
- line 3: `complete`

`ALIGNED` is never dropped on this round, because it is the owner's drift check.
