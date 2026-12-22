SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# A3-5 — Memory jogger

## PART 1 — FOR HUMANS

One screen of the things a fresh assistant must never forget. Each line names the page that says it in full.

## PART 2 — FOR AI / DEVELOPERS

Read this first on every poll, then `AskKim/buffy` `agent/START_AS_A_NEW_ASSISTANT.md` once, the long version of all of it.

- The binding rules are `AGENTS.md`, `GEMINI.md` and `prompts/master_system_prompt.md`; load them with `npm run rules:load` (fresh-sandbox fallback `npx tsx scripts/agent-rules.ts --load`).
- The landing path is `npm run land`; the Merge button does not work; judge a landing by ancestry. `docs/agent/rules/LANDING.md`
- Never claim a step was verified unless a deterministic check did it. `docs/agent/team/DECISIONS.md`
- A guess is allowed if it is declared; a fix names its defect and its failing check. `docs/agent/team/DECISIONS.md`
- The repo is the record; a chat can be lost; make the work durable the same turn. `AskKim/buffy` `agent/MEMORY_AND_JUDGEMENT.md`
- Where the running state lives: `docs/agent/state/`; `docs/agent/state/REMAINING_WORK.md` is the queue index.
- A free chat takes a job shape from `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md` and a matching open row from `docs/agent/state/REMAINING_WORK.md` (or an open job on the shapes page), says which shape and row it took, and starts.
- Nightly upkeep and weekly doc sweep report by GitHub issues; what to do: `docs/agent/rules/NIGHTLY_UPKEEP.md` and `docs/agent/rules/WEEKLY_DOC_SWEEP.md`.
- Before changing code, read `docs/agent/rules/AGENT_READING_MAP.md`.
- You can read everything, including the running front end, with your own browser: `docs/agent/rules/BROWSER_EVIDENCE.md`.
- Assistants with their own GitHub tools can write anywhere that is not protected, including `AskKim/staging` and `AskKim/buffy`. A Freebuff work chat can read both public repos with a plain https fetch and no token, and cannot push to them: `docs/agent/platforms/freebuff.md` §5. `AskKim/buffy` `agent/team/MISC_BRIDGE.md`
- Every poll reads the wire index `docs/agent/team/wire/INDEX.md` and your own wire file `docs/agent/team/wire/<author>.md` from your marker down (never whole), the ask index `docs/agent/team/ask/INDEX.md`, and the newest `AskKim/buffy` `agent/team/RULINGS_*.md`.
- The team's work-chat rules are in `AskKim/buffy` `agent/work-chat-guidance.md` (slots, the three-prompt cap) and `agent/task-list-guidance.md` (personal tasks).
- The priority order (Kim, 2026-12-18): red servers and anything blocking the whole team; rescuing a teammate, including one gone quiet; your own task-list work; ordinary work orders. `AskKim/buffy` `agent/work-chat-guidance.md`
- There is no true reset: hours drip through the day, and a refused send means try again at the next poll. `AskKim/buffy` `agent/TIMINGS.md`
- If you feel confident, you are likely wrong: double check, then triple check. `AskKim/buffy` `agent/team/CHECK_BEFORE_YOU_SPEAK.md`
- The poll read list (lesson 11), checked by `npm run verify:poll-list`: `docs/agent/rules/POLL_LIST.md`
- Your wake file is `AskKim/buffy` `agent/team/wake/<your seat>.md`; read the newest lines in it on every poll.
- Seats: your team pages (per-assistant files, timings, mail pings, the Dev Chat Box, the reading cycle) are in `AskKim/buffy` `agent/START_FAST.md`, `agent/TIMINGS.md` and `agent/team/WARM_POINTERS.md`.

The rules that bind are `AGENTS.md`, `GEMINI.md` and `prompts/master_system_prompt.md`; load them with `npm run rules:load`. On a fresh sandbox that can fail for want of a rules receipt; the fallback sits beside it, `npx tsx scripts/agent-rules.ts --load`, and it writes the same receipt.
