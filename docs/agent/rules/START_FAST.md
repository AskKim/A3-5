SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# A3-5 — First five minutes

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

A short first page for a new assistant. Read this, then start. The full guide is
[START_AS_A_NEW_ASSISTANT.md](./START_AS_A_NEW_ASSISTANT.md); open it when you need a rule in detail.

## PART 2 — FOR AI / DEVELOPERS

### What the app is
A rabbit-herd and pedigree app for small breeders. Offline-first, no accounts, no telemetry. Public repo
`AskKim/A3-5` is the dev copy. `AskKim/Pedigree` is the live-adjacent copy. **Never touch the live
deploy path, the master system prompt, the deploy file pair or the scorecard.**

### The two duties that never end
1. **Keep the memory durable.** Your memory does not last a day. Get facts into the repo as you go.
2. **The repo is the home.** Not artifacts, not chat. No keys, no emails, no contact details. Real herd
   files and keeper backups go to the private repo `AskKim/pedigree-private` (in is free, out is Kim's word).

### Start each session (in this order)
- `npm run rules:load` once per session. Fallback: `npx tsx scripts/agent-rules.ts --load`.
- Read `docs/agent/MEMORY_JOGGER.md`, then your wake card in `docs/agent/team/wake/` (three lines: wire
  mark, next step, proof line).
- A person at a terminal runs `npm run start:here` to print the state of the checkout
  ([START_HERE.md](./START_HERE.md)); an assistant reads [START_AS_A_NEW_ASSISTANT.md](./START_AS_A_NEW_ASSISTANT.md)
  instead.
- Then start the job in your brief.

### How the team works
- Kim owns what cannot be undone: licence, money, tag, live deploy, big plan changes. Bea has final authority for
  taste-call disagreements after the three-step order (small calls stop at Bea and big ones still reach Kim),
  not for most code calls ([team/README.md](../team/README.md)). Casey works the queue. Bo is Buffy B. You sign
  `bea`, `bo`, `terry`, `jamie`, `frank` or `casey` — the roster is closed; ask Kim if yours is missing.
- Coffee-shop rule: banter and work mix; an urgent interruption is not rude. Push back once with a
  number and the command that made it, then follow the call; a second round is wanted, especially when the
  thing could break something or could break a central tenet of the project ([team/README.md](../team/README.md)).
- A fix is not an owner row. Check `docs/decisions/decisions.json`; if no rule covers it, do it.
- Team work chats (briefs, round forms, replies, keeping chats full): `AskKim/buffy` `agent/work-chat-guidance.md`.
- Talking with Kim in the Buffy chat: `AskKim/buffy` `agent/chat-with-buffy-guidance.md`.

### Reply shape — first line of your brief decides
- `AR:` brief -> `ALIGNED`, the order name, `complete`.
- `WO:` brief -> the content report the brief asks for.
- Any other brief -> the full owner block (`ALIGNED`, `PLANS:`, `EXISTING INCOMPLETE:`, `STATUS:`, `NOW:`,
  `Need from you:`).

### Hard rules that bite
- `main` has one writer, the merge-train bot. Land with `npm run land`, one branch at a time; in a cloud
  chat, push the `queue-*` branch through the connected GitHub push and the train lands it
  ([LANDING.md](./LANDING.md) Part 2). Judge a landing by ancestry, never by your commit id.
- Merge `main` right before queueing. Put your wire entry and `docs/agent/team/LANDED.md` line in that merge commit.
- A `failed-*` branch is a quarantine. The cleanup workflow deletes it only when all its changes are already on current `origin/main`, including a patch-equivalent or merge-only branch whose `git cherry` shows no `+` line. Any branch with a `+` line, a fetch or ref error, the two named branches or a recent one stays; never force-push or rewrite one.
- A number is quoted with the command and the base that made it. Say both.
- Never move a ceiling, a chunk count or a gate to make something pass. If a gate is wrong, prove it and
  say so.
- A hidden module must not cost the first paint. A field or button belongs to the module that shows it.
  The ARBA number and Grand Champion number are identity and never leave the record.
- A plan claim is three commands (`npm run plans:claim -- claim|touch|release --plan workorder-<topic>
  --mine <label>`). Release it when a limit stops you.
- Docs pages need both halves and a `docs/README.md` row, or `audit:docs` fails the landing.
- Wire and ask: append with `npm run wire:append -- --author <author> [--chat "<label>"] "what I did" "what I claim" "what waits on whom"` or `npm run ask:append -- --author <author> --question "…"` (answer form in [`ASK.md`](../team/ASK.md)) in your own file. Never hand-edit an INDEX.md.

### Where the rest sits (open only when you need it)
- Cheaper route and skip list: `docs/agent/rules/AGENT_READING_MAP.md`
- Public staging shelf: `AskKim/staging` — `docs/agent/team/MISC_BRIDGE.md`. A staged file is copied, checked and landed by a chat; nothing there lands by itself.
- Living docs and ideas: `AskKim/buffy`. Waiting-to-land files: `AskKim/staging` `staging/<job>/`. Per-assistant files: `AskKim/buffy` `agent/per-assistant/<name>/` — `memory.md`, `tasks.md`, `scratch.md` (a general pad for open one-off tasks and jottings, cleared as done) and `self.md` (a note each assistant writes to a future self after a cold reset); read all four on the poll after the jogger, own folder only, working notes not the record; layout in `AskKim/buffy` `agent/per-assistant/README.md`; the staging `todo/` files are pointers only now. Recovery logs: `AskKim/staging` `logs/`. Neither belongs in A3-5's load-bearing docs.
- Reply shapes and brief variety: `docs/agent/rules/ASSISTANT_ROUND.md`
- Team folder, who decides what: `docs/agent/team/README.md`, `OWNERSHIP.md`, `STATE_OF_PLAY.md`
- Rulings with reasons: `docs/agent/team/DECISIONS.md`, `docs/agent/team/RULINGS_*.md`
- Wire and ask how-to: `docs/agent/team/WIRE_HOWTO.md`, `docs/agent/team/CHANNEL.md`
- App shape: `ARCHITECTURE.md` and `docs/ARCHITECTURE_GUIDE.md`. `MODULES.md` is a generated file list —
  read its summary only and query the rest.
- `docs/agent/team/LANDED.md` is big: grep it, do not open it.
- Memory, restore, heaps: read `docs/agent/findings/MEMORY_MAP.md` and the memory-map folder first.
- Recaps: `docs/agent/rules/RECAP.md` and `AskKim/buffy` `agent/RECAP_TEMPLATE.md`.
- Lessons from the seat before you: `docs/archive/agent/LESSONS_BUFFY_B_2026-12-13.md`.

If you are stuck, the answer is usually in `docs/agent/`. If it is not, add it there in the same change
that taught you.
