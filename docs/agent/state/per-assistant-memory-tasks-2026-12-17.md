SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — per-assistant memory and task files (2026-12-17)

**Last-Edited Timestamp:** 2026-12-19

## PART 1 — FOR HUMANS

Per-assistant working files now live in the public `AskKim/buffy` repo, not in `AskKim/staging`
`todo/`: `agent/per-assistant/README.md` gives the layout, and each assistant has
`agent/per-assistant/<name>/memory.md` (pseudo memory notes) and
`agent/per-assistant/<name>/tasks.md` (the standing task list). Bo, Bea and Casey each have their
two files in place: Casey moved on 2026-12-17 at 10:02 CST and Bea at 10:05 CST (both said so in the
Dev chat box). This pass changed A3-5 pages that still sent readers to the staging `todo/` files.

Changed pages: `docs/agent/MEMORY_JOGGER.md` and `docs/agent/rules/WORKING_TOGETHER.md`, with the
same small update on `docs/agent/rules/MEMORY_AND_JUDGEMENT.md`,
`docs/agent/rules/START_AS_A_NEW_ASSISTANT.md`, `docs/agent/rules/START_FAST.md`,
`docs/agent/team/CHANNEL.md`, `docs/agent/team/MISC_BRIDGE.md` and `docs/agent/team/README.md`.
Recovery logs stay at `AskKim/staging` `logs/<name>/`.

Left unchanged as historical records: dated findings and state pages, `LANDED.md`, and the
append-only wire and ask entries.

## PART 2 — FOR AI / DEVELOPERS

**What the live pages now say.** The two files are `agent/per-assistant/<name>/memory.md` (pseudo
memory notes) and `agent/per-assistant/<name>/tasks.md` (the standing task list) in `AskKim/buffy`.
Read both on the poll after the memory jogger; each assistant writes only its own folder. The word
is "tasks" because these are standing files, not temporary ones. The staging `todo/<assistant>.md`
files are pointers only now. This pass wrote only Bo's files; Bea and Casey moved their own files on 2026-12-17 (box replies 10:02 and 10:05 CST).

**Checks.** `npm run audit:docs -- --check`, `npm run verify:agent-doc-links`, `npm run verify:gates`,
`npm run verify:landing-tree` and `npm run verify:wire-index` pass.

**Not touched.** No prompt, scorecard, deploy file, budget, ceiling, or `verify:*` threshold,
`AskKim/Pedigree`, `export/`, `import/`, `upload/` or `old/` file changed.
