SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Boot-file stale-name sweep — 2026-12-20

**Last-Edited Timestamp:** 2026-12-21
**Base:** fresh `origin/main` `7678cf1ff`, merged through `0887baa05` before landing.
**Job:** sweep every file an agent or tool reads at boot for retired commands and moved pages.

**State today (2026-12-21):** Fixed — `docs/agent/rules/LANDING.md` no longer names `plans:sync`, `verify:plans` or `plans:claim`; commit `1ea3321ae` (merge `d62e597c1`, on `main`) rewrote the plans paragraph to staging plans and wire claims with a link to `WORK_ORDER_PROTOCOL.md`, fixed the `scripts/pre-merge-check.ts:37` gate example and the `scripts/README.md` pre-merge row. `npm run check:doc-claims` passes on this tip; no test pins the text. The three names this sweep fixed stay fixed.

## PART 1 — FOR HUMANS

Three stale names sat in files an agent reads at boot. All three are fixed.

- `AGENTS.md` linked `HOUSEKEEPING.md` at its old `docs/agent/rules/` path; the page lives in
  `AskKim/buffy` `agent/HOUSEKEEPING.md`, and the line now names that path.
- `docs/README.md` listed a generated `adminPlanRunSummary.ts` file and its `npm run` command;
  the plans queue drop deleted both, so the row is gone.
- `docs/agent/rules/LANDING.md` named the same deleted file as its merge-conflict example; the
  example now names `MODULES.md`.

No retired `verify:` check name remains in the boot-read files. The plans wording in
`docs/agent/rules/LANDING.md` that named `plans:sync`, `verify:plans` and `plans:claim` was left
alone at this landing and is now fixed by `1ea3321ae`; no retired plan command name remains there.

## PART 2 — FOR AI / DEVELOPERS

| Stale name | Where | Fix |
| --- | --- | --- |
| `docs/agent/rules/HOUSEKEEPING.md` | `AGENTS.md` landing-cleanup line | Replaced the dead link with `AskKim/buffy` `agent/HOUSEKEEPING.md`; generated size renders refreshed. |
| `../src/app/adminPlanRunSummary.ts` and `npm run plan-run-summary` | `docs/README.md` generated-files table | Row removed; the file and script were deleted by the plans queue drop. |
| `src/app/adminPlanRunSummary.ts` | `docs/agent/rules/LANDING.md` merge-conflict example | Example changed to `MODULES.md`. |

Later fixed: `docs/agent/rules/LANDING.md` plans wording, fixed by `1ea3321ae`; at this landing the
page still named `plans:sync`, `verify:plans` and `plans:claim`. `REMAINING_WORK.md`, the wire and the
ask files stay where they are. No `verify:hands-off`, `verify:reading-cycle`, `verify:brief-variety`
or `verify:poll-list` name remains in the boot-read files.
