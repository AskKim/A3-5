SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — plan staleness audit, 2026-12-15

**Last-Edited Timestamp:** 2026-12-15

## PART 1 — FOR HUMANS

The briefing said `docs/plans/workorder-pedigree-parent-path-and-arba-wording.yaml` still showed
both rows `[TODO]`. It does not: on `main` the plan was already marked `[DONE]` in `c753388b5`
and then removed, with its claim, in `5dbff3f63` because `verify:plans` refuses a finished plan
left in `docs/plans`. The code and tests came in `c493b5015`. I checked both rows and the moved
test on `main` and recorded the evidence rather than recreating the deleted file.

I also checked the 10 other `docs/plans/workorder-*.yaml` files against `main`. Three are stale
and were not edited: `workorder-coverage-repo-sweep-3.yaml`, `workorder-keeper-budget-direction.yaml`
and `workorder-windows-installer.yaml`. The other seven match `main`. The full evidence is in
`docs/agent/findings/PLAN_STALENESS_2026-12-15.md`.

## PART 2 — FOR AI / DEVELOPERS

- **Chat and branch:** `freebuff/bb3d73c8d292d51edc364038`; docs-only job.
- **Done:**
  - Confirmed `workorder-pedigree-parent-path-and-arba-wording.yaml` is absent from `main`; both rows are on `main` via `c493b5015` (code/tests), `c753388b5` (rows `[DONE]` with walk evidence), `5dbff3f63` (file and claim deleted). Verified `PedigreeControlsPanel.tsx:384`, `:388`, `:409`, `:413`, `:428` and `pedigreeScreenModes.render.test.tsx:376-437`.
  - Wrote `docs/agent/findings/PLAN_STALENESS_2026-12-15.md` with one line per plan and evidence for the 3 stale files.
  - Updated `docs/README.md` indexing for both new pages.
- **In flight:** nothing.
- **Waits on:** follow-up jobs (or the file owners) to update the 3 stale plan files — this job was required to leave them untouched.
  - `workorder-coverage-repo-sweep-3.yaml`: S9 and the eight split rows are landed on `main`; `next_action` is stale.
  - `workorder-keeper-budget-direction.yaml`: K1 and K2 are satisfied by `f956384f0` (both directions measured by train and CI).
  - `workorder-windows-installer.yaml`: run `49501968556` built the shell and three artifacts; remaining work is opening the shell on Windows and measuring runtime rows.
- **Files touched:** `docs/agent/findings/PLAN_STALENESS_2026-12-15.md`, `docs/agent/state/plan-staleness-2026-12-15.md`, `docs/README.md`, `docs/agent/team/wire/bo.md` and the generated wire index.
- **Proof:** `npm run verify:plans`, `npm run verify:plan-freshness`, `npm run verify:gates`, `npm run audit:docs -- --check` (results in the landing report).
- **Next exact step:** sync `main` and have the owning chats fix the three stale plan files as separate jobs.
