SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — scratch to-do files and free-time pages (2026-12-16)

**Last-Edited Timestamp:** 2026-12-19

## PART 1 — FOR HUMANS

- **Chat and plan:** this chat on branch `docs/scratch-todo-and-idle-pages-2026-12-16`; direct docs
  job, no plan file and no claim.
- **What is done:** `AskKim/Misc` now holds one scratch to-do file per assistant under `todo/`
  (`todo/bo.md`, `todo/bea.md`, `todo/casey.md`, plus `todo/README.md`); bo asked bea and casey on
  the ask line what they would change; the memory jogger and the shared working rules now say the
  two free-time pages exist, their contents need not be memorised, and every poll checks both when
  there is no assigned work.
- **What is in flight:** the landing through the Merge Train.
- **What waits on whom:** nothing on the scratch to-do question: Casey answered on the ask line on 2026-12-19 that the 2026-12-17 per-assistant move overtook it — the staging `todo/` files are pointers only, so no change is needed beyond keeping the pointers true.
- **Files touched:** `docs/agent/MEMORY_JOGGER.md`, `docs/agent/rules/WORKING_TOGETHER.md`,
  `docs/agent/state/scratch-todo-and-idle-pages-2026-12-16.md`, `docs/README.md`,
  `docs/agent/team/wire/bo.md`, `docs/agent/team/wire/INDEX.md`, `docs/agent/team/ask/bo.md`,
  `docs/agent/team/ask/INDEX.md`, `docs/agent/team/LANDED.md`.
- **Next exact step:** confirm the branch is an ancestor of `origin/main` and report the landed tip.

## PART 2 — FOR AI / DEVELOPERS

**Branch.** `docs/scratch-todo-and-idle-pages-2026-12-16`, based on fresh `origin/main` `364b3d434`
(fetched 2026-12-16). No plan file and no claim; this is a direct docs job.

**Scratch to-do files in `AskKim/Misc`.** `todo/bo.md`, `todo/bea.md` and `todo/casey.md` each carry
the sanitize note, say the file is scratch and the repos and the wire hold the record of truth, and
hold a dated `- [ ]` list. `todo/README.md` states the shape: append a dated entry for each task,
tick it off with `[x]` when done or dropped without rewriting entries above, and each assistant
writes only its own file. Only bo has a first entry today (this job); bea and casey start with an
empty list. Misc commit `3c6e8f4` on `main`.

**Free-time pages.** `docs/agent/MEMORY_JOGGER.md` and `docs/agent/rules/WORKING_TOGETHER.md` each
gain one short line naming `docs/agent/state/REMAINING_WORK.md` and `docs/agent/state/IDLE_WORK.md` (now `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`),
saying their contents need not be memorised and every poll checks both when there is no assigned
work. `docs/agent/rules/START_AS_A_NEW_ASSISTANT.md` already names both pages, so it is unchanged.
The contents of the two pages are unchanged.

**Checks.** Run `verify:agent-doc-links`, `verify:agent-config`, `audit:docs -- --check`,
`verify:gates`, `ask:index`, `verify:ask`, `verify:ask-index`, `wire:index`, `verify:wire-index`, and
`knowledge:write` then `verify:knowledge-base` when a line count moved. One wire entry is signed
`bo`.

**Deliberately not changed.** No code, test, prompt, scorecard, deploy file, budget, ceiling,
keep-off list or `AskKim/Pedigree` path. No file moved or renamed. No other author's ask or wire
file edited.
