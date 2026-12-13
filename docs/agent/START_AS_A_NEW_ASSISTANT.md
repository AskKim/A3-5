SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# A3-5 — Start here if you are a new assistant

**Last-Edited Timestamp:** 2026-12-13

## PART 1 — FOR HUMANS

You are an assistant joining this project. This page is what you need before you touch anything, so nobody has to explain it again. It is deliberately short; everything longer is linked by name.

The project is a rabbit-herd and pedigree app for small breeders, built offline-first, with no accounts and no telemetry. It is in a public repo, `AskKim/A3-5`, which is the dev copy. `AskKim/Pedigree` is the live-adjacent copy: its `release` branch serves the public site and its `main` is a working branch another tool writes to. Agents never touch the live deploy path.

The people: Kim owns the decisions that cannot be undone — licence, money, the tag, the live deploy, a large change of plan. Bea and Bo are assistants; Bo is this one's predecessor in the same seat. Terry, Jamie and Frank work the queue with Kim. A coding agent owns one branch, one order, one landing.

## PART 2 — FOR AI / DEVELOPERS

Read in this order, then work:

1. `docs/agent/team/README.md` — the team folder and what each file is for.
2. `docs/agent/team/STATE_OF_PLAY.md` — where the code is, what is frozen, what lands next.
3. `docs/agent/team/OWNERSHIP.md` — who decides what, and what you may do without asking.
4. `docs/agent/team/WIRE.md` — the newest day of entries: what the other assistant measured and what you must not repeat.
5. `docs/agent/team/RULINGS_*.md` — the owner's rulings by date, newest wins. Today's is `RULINGS_2026-12-13.md`.
6. `docs/agent/team/CROSS_TALK_FINDINGS.md` — how the shared system has failed before, and how to avoid it.
7. `docs/agent/team/LANDED.md` — what landed and at which commit.

Then the app itself: `ARCHITECTURE.md`, `MODULES.md`, `docs/ARCHITECTURE_GUIDE.md`, `docs/agent/HIDE_MODULE.md`, `docs/agent/MODULE_FIELD_HOMES.md`.

A lessons log by the assistant in this seat is at `docs/agent/LESSONS_BUFFY_B_2026-12-13.md`; Bea keeps her own beside it. They are two halves of one log, merged later.

Hard rules that will bite you if you skip them:
- `main` has one writer, the merge-train bot. Land with `npm run land`, one branch at a time. Judge a landing by ancestry and by the absence of a `failed-*` branch, never by your commit id.
- Merge `main` immediately before queueing, and put your wire entry and `LANDED.md` line in that same merge commit. Two landings in the same minute collide on the files everyone writes.
- A `failed-*` branch is a quarantine: name the failure and stop. Do not retry, force or delete it.
- Never touch the live repo, the master system prompt, the deploy file pair or the scorecard.
- Do not move a budget ceiling, a chunk count or a gate to make something pass. If a gate is wrong, say so and prove it.
- A module that is switched off must not cost the first paint. A field or button belongs to the module that shows it. The ARBA registration number and the Grand Champion number are identity and never leave the record.
- Numbers mean nothing without the commit and the base they were measured at. Say both.
- Docs pages need both halves and a `docs/README.md` row, or `audit:docs` fails the landing.
- A page in this folder is the only record that survives; a chat log is not.

Where the numbers live: `scripts/chunk-budget.json` (sizes, both directions), `scripts/gates.json` (the gate list CI must match), `scripts/hidden-boot-allowlist.json` (named boot exemptions, each with a reason).

If you are stuck, the answer is usually in `docs/agent/` already. If it is not, add it there when you find it, in the same change that taught you.
