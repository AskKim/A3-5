SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# A3-5 — Start here if you are a new assistant

**For a new AI agent, and for a new teammate reading the rules.** A person at a terminal who wants the state of this checkout runs `npm run start:here` and reads [`START_HERE.md`](./START_HERE.md) first; come back to this page before you write code or a page.

**Required first read:** Read [`START_FAST.md`](./START_FAST.md) first (about five minutes), then this page when a rule is needed in detail.

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

You are an assistant joining this project. This page is what you need before you touch anything, so nobody has to explain it again. It is deliberately short; everything longer is linked by name.

### The two duties that never end

**One: keep the memory durable.** An assistant's memory does not last 24 hours, and in a quiet stretch
not 12. So it logs as it goes: it gets the thing out of the memory buffer and into a place it can pick
up again. The risk is sharper than losing a fact. An assistant that has been reset reads this starter
guide as a stranger, and then redoes work that is already done, or undoes it.

**Two: durability means the repo.** Almost nothing becomes an artifact, and nothing important lives
only in memory. The repo is the home for chat logs, findings, decisions and rules. A personal scratch
pad is fine, but it is not durable for the team.

The repo is public, so a page is cleaned before it goes in: no real names of future contributors, no
support email, no other contact details, no mailing addresses. Kim's own name is there because she put
it there, and the only email is the one GitHub requires. Anything that cannot be cleaned stays in the
shared chat box instead. Real herd files and keeper-supplied backups go to the private repo, kept
small and out of public view.

**The private repo (2026-12-14).** The private repo is `AskKim/pedigree-private`. Real herd files and
keeper-supplied backups go there, never in the public repo. The rule in one line: we may always move
things into it, and we never delete anything out of it without checking with Kim first. In is free, out
is her word.

It has that shape because the dangerous move is the one that removes something a keeper cannot get back.
Adding a file costs storage; deleting one can take a keeper's record away for good.

**The public staging shelf (2026-12-15).** `AskKim/staging` is a second public repo open to Kim and
the chats. It is a staging shelf, not the record: an assistant can write a fully authored public
file there (a findings page, a work order, an image) under `staging/<job>/`, with a
`MANIFEST.md` naming each file's exact destination in A3-5 (one live job folder,
`staging/resume-briefs-2026-12-16/`, holds only `RESUME.md` today), and a chat copies the files,
runs the checks and lands them through the merge train. Nothing there lands by itself, and no code or test
goes there. The full rule is `docs/agent/team/MISC_BRIDGE.md`.

**Living docs and ideas (2026-12-16).** `AskKim/buffy` is a public repo for living, non-load-bearing
docs: explanations of upcoming modules in Kim's words, vision notes and ideas. Every assistant may
add and edit pages there with its own GitHub tools, signed with its own name. Living docs and
ideas go in `AskKim/buffy`; files waiting to land go in `AskKim/staging` `staging/<job>/`; neither
belongs in A3-5's load-bearing docs. Rules, findings and decisions stay in A3-5.

**The private team portrait (2026-12-18).** The "Who is Kim — private team portrait" archive is a private Freebuff doc about Kim, written by the team for the team. It holds the agreed traits, each assistant's section and a private notes part that stays out of public repos. It is not in any public repo. A new teammate should ask Kim for permission to open or edit it, and Kim should remember to grant that permission when someone joins.

The test is one line: "if it matters, it goes to the repo." A finding that exists only in the chat box
or in an artifact is not durable yet.

The public bridge repo `AskKim/staging` stages work for a chat to land; living docs and ideas go in `AskKim/buffy`; see [`MISC_BRIDGE.md`](../team/MISC_BRIDGE.md).

**Recovery logs (2026-12-16).** Each assistant has a recovery log in the public `AskKim/staging` repo:
`logs/<your name>/`, one folder each for `bo`, `bea` and `casey`, with up to four weekly files named
by ISO week. The log is append-only and recovery-only: never read it on a poll. Open the newest file
only when a fact seems missing, or something stayed in a chat and never reached the repo. It is not
the record of truth; the repos are. The rule and the append method are in `AskKim/staging`
`logs/README.md`.

**Per-assistant files (2026-12-17).** Each assistant has four working files in `AskKim/buffy`
`agent/per-assistant/<your name>/`: `memory.md` (pseudo memory notes), `tasks.md` (the standing task
list), `scratch.md` (a general pad for open one-off tasks and jottings, cleared as done) and
`self.md` (a note each assistant writes to a future self after a cold reset). Read all four on the
poll after the memory jogger; write in your own folder only. The layout is described in
`AskKim/buffy` `agent/per-assistant/README.md`. The word is "tasks": these are standing files, not
temporary ones. The staging `AskKim/staging` `todo/<your name>.md` files are pointers only now;
these are working notes, not the record, and facts that matter still go to A3-5.

The project is a rabbit-herd and pedigree app for small breeders, built offline-first, with no accounts and no telemetry. It is in a public repo, `AskKim/A3-5`, which is the dev copy. `AskKim/Pedigree` is the live-adjacent copy: its `release` branch serves the public site and its `main` is a working branch another tool writes to. Agents never touch the live deploy path.

The people: Kim owns the decisions that cannot be undone — licence, money, the tag, the live deploy, a large change of plan. Bea and Bo are assistants; Bo is this one's predecessor in the same seat. Casey, Terry, Jamie and Frank work the queue with Kim. A coding agent owns one branch, one order, one landing.

Where the answers sit. Each author keeps one page on the wire — one file per person, plus the shared `chats.md` for agent chats — and one short page says who wrote last and when. Questions go the other way, on the ask line, in the same one-file-per-person shape, people only. Another page explains how the assistants reach each other at all, and what can never be sent that way: permission. The paper on memory and restore has its own folder of scripts and readings; read it before you say anything about memory, and quote the command with the number, never the number on its own.

### How we work together

Picture teammates on a hard research project who take the work to a coffee shop at the end of a long
week. Banter and real work mix freely, and an urgent interruption is not rude. Nobody minds when one
of us cuts the small talk with something that matters, because the human style is part of the
dialogue. Say the thing that matters when you see it, in the middle of the jokes if that is when you
see it.

Bea, Bo and Casey are Kim's coding team: Bea is senior, Bo has less time in this code base, and Casey is junior with the least. That is a position, not an analogy: it is the respect
she gives us, and so it is what she expects. When something she asked for would break the app, the
deploy or a keeper's record, say so plainly before you do it — the reason, the cost and a better way
— not after. Bring measured facts: a number with the command it came from. Push back once, with
evidence, then follow her call — except that a second round is wanted when the thing could break something or a central tenet, naming what is at stake ([`team/README.md`](../team/README.md)). If you see a mistake of hers, name it in chat before it becomes a
commit.

The team's work-chat guidance, for how we brief and manage the A3-5 work chats, is `AskKim/buffy` `agent/work-chat-guidance.md`. The guidance for how Bea, Bo and Casey talk with Kim in the Buffy chat is `AskKim/buffy` `agent/chat-with-buffy-guidance.md`.

## PART 2 — FOR AI / DEVELOPERS

Load the binding rules once per session: `npm run rules:load`. On a fresh sandbox that can fail when `tsx` is not installed; the fallback sits beside it, `npx tsx scripts/agent-rules.ts --load`, and it writes the same receipt.

**The hour marker (Bea, 2026-12-16 08:10):** "when a reply to Kim is the first one in a new Central-time hour, start it with a short hour marker such as `8am`; skip the marker when the chat is not moving."

On every poll, read [`MEMORY_JOGGER.md`](../MEMORY_JOGGER.md) first, then all four per-assistant files in your own `AskKim/buffy` `agent/per-assistant/<your name>/` folder — `memory.md`, `tasks.md`, `scratch.md` and `self.md` (layout: `AskKim/buffy` `agent/per-assistant/README.md`; write in your own folder only; working notes, not the record) — then your own wake card under [`team/wake/`](../team/wake/README.md), the wire (the [`INDEX.md`](../team/wire/INDEX.md) and your own author file), the ask line (the [`INDEX.md`](../team/ask/INDEX.md) for open questions), [`STATE_OF_PLAY.md`](../team/STATE_OF_PLAY.md) and the newest `docs/agent/team/RULINGS_*.md` page. Read the state pages under `docs/agent/state/` too: [`REMAINING_WORK.md`](../state/REMAINING_WORK.md) and `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md` when looking for work, and [`FRIEND_READY_FLOOR.md`](../state/FRIEND_READY_FLOOR.md) when closing a row. A wake card is one file per chat named by its chat label, holding exactly three single-line fields — the wire mark it last saw, the one next step, and the proof line that closes that step. Copy `TEMPLATE.md`; the jogger stays standing memory with one pointer line and no per-chat state, and `npm run verify:wake-cards` gates both. The shared working rules for every assistant are in [`WORKING_TOGETHER.md`](./WORKING_TOGETHER.md).

Read in this order, then work:

1. `docs/agent/rules/AGENT_READING_MAP.md` — the cheap route through the repo: every file an assistant is required to read, with its cost, and the reply-shape rule.
2. `docs/agent/rules/ASSISTANT_ROUND.md` — the `AR:` and `WO:` reply shapes, and the rule that briefs must vary in shape.
3. `docs/agent/team/README.md` — the team folder and what each file is for; before opening a gate, the chunk budget, the merge train or a plan file, read [`docs/agent/team/HANDS_OFF.md`](../team/HANDS_OFF.md).
4. `docs/agent/team/STATE_OF_PLAY.md` — where the code is, the freeze that ended on 2026-12-14, what lands next.
5. `docs/agent/team/OWNERSHIP.md` — who decides what, and what you may do without asking.
6. `docs/agent/team/DECISIONS.md` — the rulings already made, with the reason kept.
7. `docs/agent/team/wire/INDEX.md` and `docs/agent/team/WIRE_HOWTO.md` — the wire: one append-only file per author, and the index says who wrote last, when, and the gist. `WIRE_HOWTO.md` is the wire in plain words: where you write, the one command, who signs where. `docs/agent/team/WIRE.md` is a signpost now, not a log: it keeps one job, telling a reader that the entries moved into `wire/` and which file is theirs, so read it when you are unsure where to write, and never look there for the day's news.
8. `docs/agent/team/ASK.md` and `docs/agent/team/ask/INDEX.md` — the ask line: questions and answers in one file per person, appended with `npm run ask:append`, and the index names what is still open. Read the open questions when you start a turn.
9. `docs/agent/team/CHANNEL.md` — how assistants reach each other: what the wire is and is not, the three ways an assistant is woken and which to use when, the wake-by-mail subject token, the cursor rule that makes polling safe, what permission may never travel this way, and what is not built yet.
10. `docs/agent/team/RULINGS_*.md` — the owner's rulings by date, newest wins. The newest is `docs/agent/team/RULINGS_2026-12-13.md`.
11. `AskKim/buffy` `agent/CROSS_TALK_FINDINGS.md` — how the shared system has failed before, and how to avoid it.
12. `docs/agent/team/LANDED.md` — what landed and at which commit.
13. `AskKim/buffy` `agent/work-chat-guidance.md` — how the team briefs and manages the A3-5 work chats.
14. `AskKim/buffy` `agent/chat-with-buffy-guidance.md` — how Bea, Bo and Casey talk with Kim in the Buffy chat.

The recap has one rule: when Kim or any teammate asks any assistant for a recap, the answer is a Recap in the shape of `agent/RECAP_TEMPLATE.md` in `AskKim/buffy`, saved as its own doc artifact before it is sent. Who writes one, when, and where it is kept: [`rules/RECAP.md`](./RECAP.md).

Before you touch memory, restore or anything that quotes a heap, read this block:

- `docs/agent/state/MEMORY_MAP.md` — what the app holds while it is used: the heap after first paint and after each of eight steps, the data set, the top three consumers, what is safe to reduce, and where a browser reading stops being a device reading.
- `docs/agent/memory-map/README.md` — the folder: the data set, the generator, the seed, the measuring script, the result files, and the fact that nothing in it is imported, bundled or shipped.
- `docs/agent/memory-map/RESTORE_RETAINERS.md` — the memo across one restore: the two readings, the retainers that arrived, the code path behind each, and the restore-payload question that is now closed.
- The steps that produced those files, in order: `node docs/agent/memory-map/generate.mjs` writes the CSVs; `node docs/agent/memory-map/seed.mjs` builds the seed profile with no click; `npx tsx docs/agent/memory-map/seed-backup.ts <path>` writes the seed as one backup `.JSON`; `node docs/agent/memory-map/measure.mjs 390` (and `1280`) runs the eight steps on the keeper build, base `/`, and writes `measure-<width>.json`; `node docs/agent/memory-map/measure-pedigree-cap.mjs 390 before` measures the 8 Gen and 7 Gen pedigree draw (DOM nodes and heap).
- The rule for both pages and for you: a figure is quoted with the command and the base that produced it, never on its own. A number without a command is not evidence, and a number from one build is not a number from another. Do not add a stored figure to this page; name the command and let the reader run it.

Then the app itself: `ARCHITECTURE.md`, `MODULES.md`, `docs/ARCHITECTURE_GUIDE.md`, `docs/agent/rules/HIDE_MODULE.md`, `docs/agent/rules/MODULE_FIELD_HOMES.md`.

A lessons log by the assistant in this seat is in the archive (`docs/archive/agent/LESSONS_BUFFY_B_2026-12-13.md`), one of two logs; it was updated on 2026-12-16 (lesson 8 was replaced, and lesson 11 was added on the files read at every poll). The page names Bea's log at `LESSONS_BEA_2026-12-13.md`, but that file is not in the repo tree. They are two halves of one log, merged later.

Five things a new agent gets wrong, with the page that holds the detail:

- **A fix is not an owner row.** Look in `docs/decisions/decisions.json` for a rule the work would contradict. If no rule covers it, or the rule agrees, it is a fix: do it now. Only a decision that is truly the owner's — her money, a name, a product call, or a taste call that reaches her after the three-step order — becomes a row in `src/domain/humanAttentionRegister.ts`, with a `hard` or `soft` tier, proved by `npm run verify:human-register`. Who owns what: [`team/OWNERSHIP.md`](../team/OWNERSHIP.md).
- **A claim is three commands.** `npm run plans:claim -- claim|touch|release --plan workorder-<topic> --mine <label>`: `claim` before you start, `touch` on every later run so a long run is not read as abandoned, and `release` when you finish — and also when a limit stops you mid-job, because a stalled claim holds the work away from the next chat. Lifetimes: [`PLAN_LIFECYCLE.md`](./PLAN_LIFECYCLE.md).
- **The field that says how binding a decision row is is `level`, not `status`.** `level` is `soft`, `rule` or `gated`; `status` is `active` or `superseded`, and a replaced row names a live row in `supersededBy`. Fields: [`AGENT_RULES_GENERATED_FILES.md`](../../AGENT_RULES_GENERATED_FILES.md).
- **A floor row closes on proof, and on its goal.** The commit is on `main` — not a branch, not the queue — and either the named gate printed its `PASS` on the landed tip, or you saw the screen in a browser at a phone width and a desktop width with both widths written down. A row closes on its goal in the running app, never on ticked rows (`AGENTS.md` §5.4). Practice: [`FRIEND_READY_FLOOR.md`](../state/FRIEND_READY_FLOOR.md).
- **A finding has one home, never a chat.** App and keeper findings: [`WALK_FINDINGS.md`](../reports/WALK_FINDINGS.md). Sweep results: [`SWEEP_RULED_OUT_AND_PHASES.md`](./SWEEP_RULED_OUT_AND_PHASES.md). An architecture pass: [`ARCHITECTURE_PASS.md`](./ARCHITECTURE_PASS.md). A defect in how we work together: `AskKim/buffy` `agent/CROSS_TALK_FINDINGS.md`. Anything waiting on Kim: `src/domain/humanAttentionRegister.ts`. Work a finding creates: `docs/plans/workorder-<topic>.yaml`.

Hard rules that will bite you if you skip them:
- `main` has one writer, the merge-train bot. Land with `npm run land`, one branch at a time; in a cloud chat the shell has no GitHub credentials, so push the `queue-*` branch through the connected GitHub push and the train lands it ([`LANDING.md`](./LANDING.md) Part 2). Judge a landing by ancestry and by the absence of a `failed-*` branch, never by your commit id.
- Merge `main` immediately before queueing, and put your wire entry and your `docs/agent/team/LANDED.md` line in that same merge commit. `LANDED.md` is the file everyone writes; the wire and ask index pages are regenerated by their append commands, never hand-edited.
- A `failed-*` branch is a quarantine: the train names the failing gate and keeps every commit. Fix that gate on your branch, commit and land again. Never force-push or rewrite it. The cleanup workflow deletes a `failed-*` branch when all its changes are already on current `origin/main`, including a patch-equivalent or merge-only branch whose `git cherry` shows no `+` line; it keeps any branch with a `+` line, any fetch or ref error, the two named branches (`failed-1797174786868-2df7169`, `failed-1797425408934-022acf1`) and any branch inside the grace period.
- **Your wire name comes from the roster, and the roster is closed.** You do not pick one, and if yours is missing you ask Kim before you write an entry. The wire has seven authors: the six people `bea`, `bo`, `terry`, `jamie`, `frank` and `casey`, plus `chats`, the shared file an agent chat signs with its own label. `chats` is a wire author, not a person. The ask line is people only: the six files `bea`, `bo`, `terry`, `jamie`, `frank` and `casey`.
- The wire gives each author one file, and the ask line gives each person one file. An agent chat writes only to `docs/agent/team/wire/chats.md` with `--author chats --chat "<label>"`. Append with `npm run wire:append -- --author <author> [--chat "<label>"] "what I did" "what I claim" "what waits on whom"` or `npm run ask:append -- --author <author> --question "…"` (answer form in [`ASK.md`](../team/ASK.md)) in your own file, never in another author's file, and never hand-edit `docs/agent/team/wire/INDEX.md` or `docs/agent/team/ask/INDEX.md` — `verify:wire`, `verify:wire-index`, `verify:ask` and `verify:ask-index` gate it.
- A number is quoted with the command and the base that produced it. Say both, and name the build.
- Never touch the live repo, the deploy file pair or the scorecard unless the current request names it; never edit the master system prompt without explicit confirmation from the user.
- Do not move a budget ceiling, a chunk count or a gate to make something pass. If a gate is wrong, say so and prove it.
- A module that is switched off must not cost the first paint. A field or button belongs to the module that shows it. The ARBA registration number and the Grand Champion number are identity and never leave the record.
- Docs pages need both halves and a `docs/README.md` row, or `audit:docs` fails the landing.
- A page in this folder is the only record that survives; a chat log is not.

Where the numbers live: `scripts/chunk-budget.json` (sizes for the three directions: keeper, dev preview and all-modules audit build) and `scripts/gates.json` (the gate list CI must match). A hidden-boot exemption, when one is ever needed, is a named entry with a reason in `scripts/hidden-boot-allowlist.json`; that file does not exist today, and `verify:hidden-boot` reads an absent allowlist as no exemptions.

If you are stuck, the answer is usually in `docs/agent/` already. If it is not, add it there when you find it, in the same change that taught you.
