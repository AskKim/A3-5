SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Boot-file stale-name sweep — 2026-12-20

**Last-Edited Timestamp:** 2026-12-20
**Base:** fresh `origin/main` `7678cf1ff`, merged through `0887baa05` before landing.
**Job:** sweep every file an agent or tool reads at boot for retired commands and moved pages.

**State today (2026-12-20):** Still real in part — `docs/agent/rules/LANDING.md` lines 21, 132, 147, 359 and 375 still name `plans:sync`, `verify:plans` and `plans:claim`, none of which is in `package.json`; the three names this sweep fixed stay fixed.

## PART 1 — FOR HUMANS

Three stale names sat in files an agent reads at boot. All three are fixed.

- `AGENTS.md` linked `HOUSEKEEPING.md` at its old `docs/agent/rules/` path; the page lives in
  `AskKim/buffy` `agent/HOUSEKEEPING.md`, and the line now names that path.
- `docs/README.md` listed a generated `adminPlanRunSummary.ts` file and its `npm run` command;
  the plans queue drop deleted both, so the row is gone.
- `docs/agent/rules/LANDING.md` named the same deleted file as its merge-conflict example; the
  example now names `MODULES.md`.

No retired `verify:` check name remains in the boot-read files. The plans wording in
`docs/agent/rules/LANDING.md` still names `plans:sync`, `verify:plans` and `plans:claim`, which are
no longer in `package.json`; it is left alone for the chat dropping the plans queue and listed here.

## PART 2 — FOR AI / DEVELOPERS

| Stale name | Where | Fix |
| --- | --- | --- |
| `docs/agent/rules/HOUSEKEEPING.md` | `AGENTS.md` landing-cleanup line | Replaced the dead link with `AskKim/buffy` `agent/HOUSEKEEPING.md`; generated size renders refreshed. |
| `../src/app/adminPlanRunSummary.ts` and `npm run plan-run-summary` | `docs/README.md` generated-files table | Row removed; the file and script were deleted by the plans queue drop. |
| `src/app/adminPlanRunSummary.ts` | `docs/agent/rules/LANDING.md` merge-conflict example | Example changed to `MODULES.md`. |

Left alone: `docs/agent/rules/LANDING.md` lines 21, 132, 147, 359 and 375, which name `plans:sync`,
`verify:plans` and `plans:claim` in plans-queue wording. `REMAINING_WORK.md`, the wire and the ask
files stay where they are. No `verify:hands-off`, `verify:reading-cycle`, `verify:brief-variety` or
`verify:poll-list` name remains in the boot-read files.
