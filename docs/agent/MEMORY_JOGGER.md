SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# A3-5 — Memory jogger

## PART 1 — FOR HUMANS

One screen of the things a fresh assistant must never forget. Each line names the page that says it in full.

## PART 2 — FOR AI / DEVELOPERS

Read this first on every poll, then `AskKim/buffy` `agent/START_AS_A_NEW_ASSISTANT.md` once, which is the long version of all of it. A free chat takes a shape from `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md` and an open row from the queue page before it waits for a work order.

The shared working rules every assistant reads on every poll: `AskKim/buffy` `agent/WORKING_TOGETHER.md`

The shared timings every assistant follows: `AskKim/buffy` `agent/TIMINGS.md`

- The reading cycle is eight warm-read groups over four days, with two blocks a day: the morning slot right after the 07:00 start-page recheck and the afternoon slot right after the 13:00 poll (Central time). `docs/agent/rules/READING_CYCLE.md`

- A file stays in `AskKim/A3-5` only if the app's build, a check or a poll reads it there; other team material belongs in `AskKim/buffy`. `AskKim/buffy` `agent/WORKING_TOGETHER.md`

- The chat-box artifact is a channel, not a document: a chat costs hours, an artifact does not; when the hours are gone, reads and local checks cost nothing, and a commit to an unprotected repo through the connected GitHub tools needs no chat. `AskKim/buffy` `agent/TOKEN_FREE_WORK.md`
- When Kim says tokens, tokenless or that tokens ran out, she means the AI work chats (Gemini/Neon, Claude, Codex and the others), never Freebuff hours or Freebucks. Answer about the work chats; never reply that a chat is free or costs her nothing. `AskKim/buffy` `agent/WORKING_TOGETHER.md` rule 14
- You can read everything everywhere, including the running front end, with your own browser; the screen-walk recipe is `docs/agent/rules/BROWSER_EVIDENCE.md`.
- Do not send a chat without checking first whether the repo, the tools or your own notes already answer it. `AskKim/buffy` `agent/WORKING_TOGETHER.md`
- There is no true reset: work-chat hours arrive as a slow drip through the day, so being out of hours an hour ago does not predict the next hour, and a refused send means try again at the next poll.
- An artifact is scratch paper; it retires once its facts are in the repo. `AskKim/buffy` `agent/MEMORY_AND_JUDGEMENT.md`
- The wire and the Dev chat box artifact are read at every poll; the wire is a mailbox, not a doorbell. `AskKim/buffy` `agent/team/CHANNEL.md`
- The repo is the record; a chat can be lost. `AskKim/buffy` `agent/MEMORY_AND_JUDGEMENT.md`
- The landing path is `npm run land`; the Merge button does not work. `docs/agent/rules/LANDING.md`
- Kim does not do landings; she gets the tip. `AskKim/buffy` `agent/team/LANDED.md`
- A guess is allowed if it is declared. `docs/agent/team/DECISIONS.md`
- A fix names its defect and its failing check. `docs/agent/team/DECISIONS.md`
- Briefs vary the shape of work they ask for; never every brief a findings page. `docs/agent/rules/ASSISTANT_ROUND.md`
- The team's work-chat rules live in `AskKim/buffy` `agent/work-chat-guidance.md`: briefs, round forms, replies, keeping chats full, fresh or warm chat.
- The slot rules, the three-prompt cap on a project, and the personal-task turnaround rule live in `AskKim/buffy` `agent/work-chat-guidance.md` and `agent/task-list-guidance.md`; read them before planning sends.
- The order of priority (Kim, 2026-12-18): red servers and anything blocking the whole team; then rescuing a teammate, including one gone quiet outside normal time ranges; then your own task-list work; then ordinary work orders. Most work orders are not true priority unless Kim names a sprint or says your own work is urgent; ask Kim when unsure. `AskKim/buffy` `agent/work-chat-guidance.md`
- A teammate who has gone quiet and does not answer within normal time ranges is extreme priority: ping them and use the email shortcut if it helps, and never hesitate to ping. `AskKim/buffy` `agent/work-chat-guidance.md`
- How we talk with Kim in the Buffy chat lives in `AskKim/buffy` `agent/chat-with-buffy-guidance.md`, and that page outranks old habits.
- Never claim a step was verified unless a deterministic check did it. `docs/agent/team/DECISIONS.md`
- If you feel confident, you are likely wrong: double check, then triple check. The harness can run a smaller model that states false things with confidence, so open the file or run the command. `AskKim/buffy` `agent/team/CHECK_BEFORE_YOU_SPEAK.md`.
- Where the running state lives: `docs/agent/state/`, and `docs/agent/state/REMAINING_WORK.md` is the queue index.
- Old proof pages moved out of A3-5 live in `AskKim/staging` `agent-archive/` (`state/` and `findings/`); rules, team pages, the jogger and the wire stay here, and nothing in staging lands by itself. `AskKim/staging` `agent-archive/README.md`
- Nightly upkeep runs at 09:17 UTC and reports by a GitHub issue labelled `nightly-upkeep`; what to do when one arrives: `docs/agent/rules/NIGHTLY_UPKEEP.md`
- Weekly doc sweep runs Sundays at 02:23 UTC and updates one GitHub issue labelled `weekly-doc-sweep`; what it checks and what to do when findings arrive: `docs/agent/rules/WEEKLY_DOC_SWEEP.md`
- The two free-time pages are `docs/agent/state/REMAINING_WORK.md` and `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`: their contents need not be memorised, but every poll checks both when there is no assigned work.
- A free chat does not wait for a written work order. It takes a job shape from `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md` and a matching open row from `docs/agent/state/REMAINING_WORK.md` (or an open job on `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`), says which shape and row it took in its reply, and starts. Leave a slot idle only when no shape fits any open row, and then say how many open rows you checked and why none fits.
- Your per-chat wake card (wire mark, next step, proof line): `docs/agent/team/wake/`, one file per chat; read it after this page when your chat has one. [`team/wake/`](./team/wake/README.md) The email wake shortcut: `AskKim/buffy` `agent/email-wake-shortcut.md`
- Every poll also reads the wire index and your own wire file: `docs/agent/team/wire/INDEX.md` and `docs/agent/team/wire/<author>.md`; the ask index: `docs/agent/team/ask/INDEX.md`; `AskKim/buffy` `agent/team/STATE_OF_PLAY.md`; and the newest `AskKim/buffy` `agent/team/RULINGS_*.md` page.
- First five minutes: `AskKim/buffy` `agent/START_FAST.md`; before changing code, read the map: `docs/agent/rules/AGENT_READING_MAP.md`.
- When closing a row, read `AskKim/buffy` `agent/FRIEND_READY_FLOOR.md`.
- Lessons from the seat before you: `docs/archive/agent/LESSONS_BUFFY_B_2026-12-13.md`
- The poll read list (lesson 11), checked by `npm run verify:poll-list`: `docs/agent/rules/POLL_LIST.md`
- You can write anywhere that is not protected, even when your first instinct says you cannot: the connected GitHub tools write to `AskKim/staging` and `AskKim/buffy` with a commit; living docs and ideas go in `AskKim/buffy`, files waiting to land in `AskKim/staging` `staging/<job>/`, and neither belongs in A3-5's load-bearing docs. `AskKim/buffy` `agent/team/MISC_BRIDGE.md`
- A doc that seems missing may be in `AskKim/buffy`, the repo for living docs and ideas. `AskKim/buffy` `agent/team/MISC_BRIDGE.md`
- If something feels cold after a reset, say so plainly in your next reply instead of guessing past it, patch your own `memory.md`, `tasks.md` or `scratch.md` so the gap does not come back, then recheck your timings (poll, watchers, timers), because a cold start is when they drift. `AskKim/buffy` `agent/TIMINGS.md`
- Your per-assistant files are `AskKim/buffy` `agent/per-assistant/<name>/memory.md` (pseudo memory notes), `agent/per-assistant/<name>/tasks.md` (the standing task list), `agent/per-assistant/<name>/scratch.md` (a general pad for open one-off tasks and jottings, cleared as done) and `agent/per-assistant/<name>/self.md` (a note each assistant writes to a future self after a cold reset). Read all four on the poll after the jogger; write in your own folder only. The layout is in `AskKim/buffy` `agent/per-assistant/README.md`. The word is "tasks": these are standing files, not temporary ones. The staging `todo/<assistant>.md` files are pointers only now. Working notes only, not the record.
- Recovery logs: one set per assistant in `AskKim/staging` at `logs/<your name>/` (`bo`, `bea`, `casey`), up to four weekly files, append-only. Recovery-only: never read them on a poll. Open the newest file only when a fact seems missing, or something stayed in a chat and never reached the repo. The logs are not the record of truth; the repos are.
- The hour marker (Bea, 2026-12-16 08:10): "when a reply to Kim is the first one in a new Central-time hour, start it with a short hour marker such as `8am`; skip the marker when the chat is not moving." `AskKim/buffy` `agent/START_AS_A_NEW_ASSISTANT.md`

The rules that bind are `AGENTS.md`, `GEMINI.md` and `prompts/master_system_prompt.md`; load them with `npm run rules:load`. On a fresh sandbox that can fail for want of a rules receipt; the fallback sits beside it, `npx tsx scripts/agent-rules.ts --load`, and it writes the same receipt.
