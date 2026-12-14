SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# A3-5 — Start here if you are a new assistant

**Last-Edited Timestamp:** 2026-12-14

## PART 1 — FOR HUMANS

You are an assistant joining this project. This page is what you need before you touch anything, so nobody has to explain it again. It is deliberately short; everything longer is linked by name.

The project is a rabbit-herd and pedigree app for small breeders, built offline-first, with no accounts and no telemetry. It is in a public repo, `AskKim/A3-5`, which is the dev copy. `AskKim/Pedigree` is the live-adjacent copy: its `release` branch serves the public site and its `main` is a working branch another tool writes to. Agents never touch the live deploy path.

The people: Kim owns the decisions that cannot be undone — licence, money, the tag, the live deploy, a large change of plan. Bea and Bo are assistants; Bo is this one's predecessor in the same seat. Casey, Terry, Jamie and Frank work the queue with Kim. A coding agent owns one branch, one order, one landing.

Where the answers sit. Each assistant keeps its own page on the wire, one file per person, and one short page says who wrote last and when. Questions go the other way, on the ask line, in the same one-file-per-person shape. Another page explains how the assistants reach each other at all, and what can never be sent that way: permission. The paper on memory and restore has its own folder of scripts and readings; read it before you say anything about memory, and quote the command with the number, never the number on its own.

## PART 2 — FOR AI / DEVELOPERS

Read in this order, then work:

1. `docs/agent/team/README.md` — the team folder and what each file is for.
2. `docs/agent/team/STATE_OF_PLAY.md` — where the code is, what is frozen, what lands next.
3. `docs/agent/team/OWNERSHIP.md` — who decides what, and what you may do without asking.
4. `docs/agent/team/wire/INDEX.md` and `docs/agent/team/WIRE_HOWTO.md` — the wire: one append-only file per author, and the index says who wrote last, when, and the gist. `WIRE_HOWTO.md` is the wire in plain words: where you write, the one command, who signs where. `docs/agent/team/WIRE.md` is a signpost now, not a log: it keeps one job, telling a reader that the entries moved into `wire/` and which file is theirs, so read it when you are unsure where to write, and never look there for the day's news.
5. `docs/agent/team/ASK.md` and `docs/agent/team/ask/INDEX.md` — the ask line: questions and answers in one file per author, appended with `npm run ask:append`, and the index names what is still open. Read the open questions when you start a turn.
6. `docs/agent/team/CHANNEL.md` — how assistants reach each other: what the wire is and is not, the three ways an assistant is woken and which to use when, the wake-by-mail subject token, the cursor rule that makes polling safe, what permission may never travel this way, and what is not built yet.
7. `docs/agent/team/RULINGS_*.md` — the owner's rulings by date, newest wins. The newest is `RULINGS_2026-12-13.md`.
8. `docs/agent/team/CROSS_TALK_FINDINGS.md` — how the shared system has failed before, and how to avoid it.
9. `docs/agent/team/LANDED.md` — what landed and at which commit.

Before you touch memory, restore or anything that quotes a heap, read this block:

- `docs/agent/findings/MEMORY_MAP.md` — what the app holds while it is used: the heap after first paint and after each of eight steps, the data set, the top three consumers, what is safe to reduce, and where a browser reading stops being a device reading.
- `docs/agent/memory-map/README.md` — the folder: the data set, the generator, the seed, the measuring script, the result files, and the fact that nothing in it is imported, bundled or shipped.
- `docs/agent/memory-map/RESTORE_RETAINERS.md` — the memo across one restore: the two readings, the retainers that arrived, the code path behind each, and the restore-payload question that is now closed.
- The steps that produced those files, in order: `node docs/agent/memory-map/generate.mjs` writes the CSVs; `node docs/agent/memory-map/seed.mjs` builds the seed profile with no click; `npx tsx docs/agent/memory-map/seed-backup.ts <path>` writes the seed as one backup `.JSON`; `node docs/agent/memory-map/measure.mjs 390` (and `1280`) runs the eight steps on the keeper build, base `/`, and writes `measure-<width>.json`; `node docs/agent/memory-map/measure-pedigree-cap.mjs 390 before` reads the pedigree draw cap.
- The rule for both pages and for you: a figure is quoted with the command and the base that produced it, never on its own. A number without a command is not evidence, and a number from one build is not a number from another. Do not add a stored figure to this page; name the command and let the reader run it.

Then the app itself: `ARCHITECTURE.md`, `MODULES.md`, `docs/ARCHITECTURE_GUIDE.md`, `docs/agent/rules/HIDE_MODULE.md`, `docs/agent/rules/MODULE_FIELD_HOMES.md`.

A lessons log by the assistant in this seat is in the archive (`LESSONS_BUFFY_B_2026-12-13.md`); Bea keeps her own beside it. They are two halves of one log, merged later.

Hard rules that will bite you if you skip them:
- `main` has one writer, the merge-train bot. Land with `npm run land`, one branch at a time. Judge a landing by ancestry and by the absence of a `failed-*` branch, never by your commit id.
- Merge `main` immediately before queueing, and put your wire entry and `LANDED.md` line in that same merge commit. `LANDED.md` and the generated index pages are the files everyone writes.
- A `failed-*` branch is a quarantine: the train names the failing gate and keeps every commit. Fix that gate on your branch, commit and land again. Never force-push, rewrite or delete it.
- The wire and the ask line give each author one file. Append with `npm run wire:append` or `npm run ask:append` in your own file, never in another author's file, and never hand-edit `wire/INDEX.md` or `ask/INDEX.md` — `verify:wire`, `verify:wire-index`, `verify:ask` and `verify:ask-index` gate it.
- A number is quoted with the command and the base that produced it. Say both, and name the build.
- Never touch the live repo, the master system prompt, the deploy file pair or the scorecard.
- Do not move a budget ceiling, a chunk count or a gate to make something pass. If a gate is wrong, say so and prove it.
- A module that is switched off must not cost the first paint. A field or button belongs to the module that shows it. The ARBA registration number and the Grand Champion number are identity and never leave the record.
- Docs pages need both halves and a `docs/README.md` row, or `audit:docs` fails the landing.
- A page in this folder is the only record that survives; a chat log is not.

Where the numbers live: `scripts/chunk-budget.json` (sizes, both directions) and `scripts/gates.json` (the gate list CI must match). A hidden-boot exemption, when one is ever needed, is a named entry with a reason in `scripts/hidden-boot-allowlist.json`; that file does not exist today, and `verify:hidden-boot` reads an absent allowlist as no exemptions.

If you are stuck, the answer is usually in `docs/agent/` already. If it is not, add it there when you find it, in the same change that taught you.
