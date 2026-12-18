SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — idle job 19, closed items without a check

**Last-Edited Timestamp:** 2026-12-16
**Chat:** Freebuff (this chat)
**Branch:** `job-19-done-without-check`
**Base:** fresh `origin/main` at `fc3e775c156227806a815576a0d0f6824343d2d4` (`fc3e775c1`), fetched 2026-12-16
**Findings page:** `DONE_WITHOUT_CHECK_2026-12-16.md` — retired 2026-12-18; see docs/agent/state/done-without-check-2026-12-16.md

## PART 1 — FOR HUMANS

This is the record for idle job 19: *the defect list swept for anything marked done without a
check.* Look and record only — **no code, copy, gate, ceiling, count or keeper-facing word changed.**

### Result

- **25 closed items swept.** Each was marked done or fixed in a findings page, state page,
  decision register row or wire entry with a changed file or a sentence as evidence and no
  failing-then-passing check behind it in its own record.
- **1 item a keeper could still hit:** the Pedigree chart button still reads bare `ARBA Reg (15)`.
  Decision row `2026-12-14-arba-reg-badge-names-the-thing` (and `team/DECISIONS.md` 2026-12-14)
  says the chart badge reads `15 things to fix in the 3-gen tree` and never a bare
  `ARBA Reg (15)`. On `fc3e775c1`, `PedigreeCanvas.tsx:193` still renders `ARBA Reg (15)`; no test
  checks the badge wording, and `pedigreeScreenModes.render.test.tsx:392` asserts the readiness
  banner omits `things to fix`. The readiness card and its heading were fixed separately; only the
  chart button is wrong. **Answered 2026-12-16:** fixed in
  `docs/agent/state/fix-arba-reg-badge-wording-2026-12-16.md` § *What changed* (test at
  `pedigreeScreenModes.render.test.tsx:465`, commit `29566336e` on main).
- **6 closed with no check, code handled:** install tap note in page flow; sample-data removal row
  affordance; offline-readiness docs count; Windows workflow `NODE_ENV` scope; marker-only
  wiped-storage card (`isMarkerOnly`); the stale `2026-12-14-herd-chips-are-filters-not-a-breakdown`
  register row (later ruling replaced it).
- **18 closed with a check now:** 21 focused Vitest files (280 tests) passed, `verify:contrast`
  passed; the existing tests or gates pin the closed behaviour.

### Files changed

- Added `docs/agent/findings/DONE_WITHOUT_CHECK_2026-12-16.md`.
- Added this state page.
- Added two rows to `docs/README.md` (findings page and state page).
- Appended one wire entry signed `bo` with `npm run wire:append -- --author bo …` and ran
  `npm run wire:index`.
- No file under `src/`, `scripts/`, `public/`, `package*.json`, `.github/` or any deploy/budget/
  keep-off/prompt file was touched. The scorecard, `prompts/master_system_prompt.md`, deploy files,
  budgets, the keep-off list and AskKim/Pedigree were not touched.

## PART 2 — FOR AI / DEVELOPERS

### Method

- Read every `docs/agent/findings/*.md` and `docs/agent/state/*.md` marker for `Done`/`Fixed`,
  every `docs/decisions/decisions.json` row and `team/DECISIONS.md` entry that records a fix, and
  every `docs/agent/team/wire/*.md` entry whose `Did` says a defect was fixed.
- Kept items with no red-first / failing-first check in their record; read the cited source and
  test on `fc3e775c1`; ran the focused tests and `verify:contrast`.

### Checks on this branch tip

- `npx vitest run` on 21 focused files — 15 files / 176 tests passed, then 6 files / 104 tests
  passed (both exit 0).
- `npx vitest run src/hooks/__tests__/pauseReportingAndHeapCeiling.test.tsx src/hooks/__tests__/persistenceFailureReporting.test.tsx` — PASS (2 files / 9 tests).
- `npm run verify:contrast` — PASS (66 pairs, lowest 3.11:1).
- `npm run audit:docs -- --check` — PASS (4,151 files scanned, 69 READMEs, 0 findings).
- `npm run verify:gates` — PASS (every gate in this half is green; coverage floor not run by this command).

### Landing

Landed through the Merge Train on a green `origin/main`; the landing commit and gate results are
recorded on the wire entry and in the landing record.

### Next job revealed

Put the one record/code gap (`2026-12-14-arba-reg-badge-names-the-thing`) to Bo or Kim: change the
chart button wording with a red-first test, or retire the decision row. Then re-sweep the
2026-12-16 landings.
