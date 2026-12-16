SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — shared working rules (2026-12-16)

**Last-Edited Timestamp:** 2026-12-16

## PART 1 — FOR HUMANS

- **Chat and plan:** this chat on branch `docs/shared-working-rules-2026-12-16`; direct docs job, no
  plan file and no claim.
- **What is done:** the shared working rules live in `docs/agent/rules/WORKING_TOGETHER.md`; the
  memory jogger and start page each point at it; docs rows and the wire entry are added.
- **What is in flight:** the landing through the Merge Train.
- **What waits on whom:** nothing waits on Kim; the landing waits on the train.
- **Files touched:** `docs/agent/rules/WORKING_TOGETHER.md`,
  `docs/agent/state/shared-working-rules-2026-12-16.md`,
  `docs/agent/MEMORY_JOGGER.md`, `docs/agent/rules/START_AS_A_NEW_ASSISTANT.md`, `docs/README.md`,
  `docs/agent/team/wire/bo.md`, `docs/agent/team/wire/INDEX.md`.
- **Next exact step:** confirm the branch is an ancestor of `origin/main` and report the landed tip.

## PART 2 — FOR AI / DEVELOPERS

**Branch.** `docs/shared-working-rules-2026-12-16`, based on fresh `origin/main` `b82d8f957`
(fetched 2026-12-16). No plan file and no claim; this is a direct docs job.

**Rule page.** `docs/agent/rules/WORKING_TOGETHER.md` holds the seven shared working rules with the
reason for each, plus the exact poll list and links. It links lessons 8, 10 and 11; the fresh tree
has lesson 8 in `docs/archive/agent/LESSONS_BUFFY_B_2026-12-13.md`, while lessons 10 and 11 are on
the branches `freebuff/b6331b9bc16907b3592bbfae` and `docs/lesson-11-poll-files-2026-12-16` and
were read from there.

**Pointers.** `docs/agent/MEMORY_JOGGER.md` and `docs/agent/rules/START_AS_A_NEW_ASSISTANT.md` each
gain one short line pointing at the rule page; the rules are not copied into them.

**Checks.** Run `verify:agent-doc-links`, `verify:agent-config`, `audit:docs -- --check`,
`verify:gates`, `wire:index`, `verify:wire-index`, and `knowledge:write` then
`verify:knowledge-base` when a line count moved. One wire entry is signed `bo`.

**Deliberately not changed.** No code, test, prompt, scorecard, deploy file, budget, ceiling,
keep-off list or `AskKim/Pedigree` path. No file moved or renamed.
