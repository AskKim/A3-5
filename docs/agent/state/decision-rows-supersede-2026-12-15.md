SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — two stale decision rows superseded, 2026-12-15

**Last-Edited Timestamp:** 2026-12-15
**Job:** DECISION-ROWS-SUPERSEDE-1
**Branch:** `proof/decision-rows-supersede-2026-12-15`, cut from fresh `origin/main` `543c476d6f5c045bac688414343612bdf1e9d0ca` and re-merged with fresh `origin/main` `79eaaa8bfedda538f4b87f3a935b84b9e6dcff5c` before landing
**Chat and plan:** this seat's chat; no plan file — Bea's ruling in the job brief is the authority.

## PART 1 — FOR HUMANS

Two active decision rows described screens that no longer exist. Both get one new row dated
`2026-12-15`. The old rows keep every word of their `decision` and `why` text; only the schema
metadata changes from `status: "active"` to `status: "superseded"` with `supersededBy` naming the new
row.

### The two new rows

| New row id (dated `2026-12-15`) | Supersedes old row id | Source for the fact |
| --- | --- | --- |
| `2026-12-15-wool-panel-moves-into-wool-module` | `2026-12-12-wool-panel-stays-global-until-its-own-module` | Kim's own choice on 2026-12-15 (WOOL-HIDE-1): [`wool-hide-1.md`](./wool-hide-1.md), the `wool` row in [`MODULE_KEEP_OFF.md`](./MODULE_KEEP_OFF.md), `src/app/moduleHiderIds.ts:106,206,461` and `src/components/herd/AnimalProfileView.tsx:1376`; code commit `60be634b4244cb4b50bc3310a7716c526b510442`. |
| `2026-12-15-herd-compact-selects-replace-chips` | `2026-12-14-herd-chips-are-filters-not-a-breakdown` | Commit `adc93937673f5d59d9e7911222fc022714526453` (`fix(herd): compact filter row and breed dropdown`, 2026-12-15 17:49 UTC), changing `src/components/HerdScreen.tsx`; the compact selects are `herd-status-select`, `herd-sex-select` and `herd-age-select` at lines 1340, 1355 and 1368, with the breed dropdown at line 1446. |

- **Wool.** Kim put Wool and Fiber in its own ships-off module. `MODULE_STATUS.wool` is `hidden`
  (`src/app/moduleHiderIds.ts:206`), `MODULE_MOUNTED_PANELS.wool` stubs
  `src/components/WoolHarvestPanel` (`:461`), and the profile wraps it in
  `<ModuleOwned moduleId="wool" label="Wool & Fiber harvests">`
  (`src/components/herd/AnimalProfileView.tsx:1376`). Kim's words in the WOOL-HIDE-1 state page:
  "wool has a ton of problems and is a very specialty situation that I'm not qualified to assess if
  it is even correct." The new row names the `wool` module it moved into and quotes the old row id.
- **Chips.** `adc939376` replaced the herd chips with compact status, sex and age dropdowns and a
  breed dropdown. The old row describes a screen that is gone. The new row says that, quotes the old
  row id, and names `adc939376`.

### Files touched

- `docs/decisions/decisions.json` — two rows appended at the end in the existing field order; on
  each old row only `status` and `supersededBy` changed. No existing `decision` or `why` text
  changed.
- `docs/agent/state/decision-rows-supersede-2026-12-15.md` — this page.
- `docs/README.md` — state-page index row added (the docs gate requires every docs page in the
  index).
- `docs/agent/README.md` — state-page index row added.
- `docs/agent/team/LANDED.md` — landing line added at the top of `### 2026-12-15`.
- `KNOWLEDGE_BASE.md` — rebuilt with `npm run knowledge:write` (decision count 92 → 94 and the two new rows in the newest twelve).
- `docs/agent/rules/AGENT_READING_MAP.md` — rebuilt with `npm run regen:agent-config` (the generated `KNOWLEDGE_BASE.md` byte figure moved from 151,559 to 150,343 B).

No other file changed. No app code, deploy file, workflow, gate script, `prompts/`, budget, ceiling,
keeper data, live origin or Kim's browser was touched.

### Pages with old ids reviewed and left unchanged (OPEN)

Every other occurrence of either old id was checked. Each sentence would become wrong, not just out
of date, if its old id were swapped for the new row id, and rewriting the sentence would change the
page's meaning. So none was rewritten; a reader who opens the old row in `decisions.json` is sent to
the live row by `supersededBy`.

- `AskKim/buffy` `audits/REGRESSION_WALK_2026-12-14.md` lines 27, 43 and 84 — the 2026-12-14 walk says the old
  chips row was amended on that date and describes its `Filter:` label. The new row says that
  screen is gone; swapping the id would make the amendment and regression text false.
- `docs/agent/team/LANDED.md` lines 141, 169, 175 and 181 — these are past landing records from
  2026-12-14 and earlier; putting a 2026-12-15 row id in them would rewrite history.
- `docs/agent/state/tag-readiness-truth-2026-12-15.md` lines 71–72 — says both old rows remain
  active while describing changed UI. Swapping in the new ids would make that sentence false.
- `docs/agent/state/row-fix-c-2026-12-14.md` line 53 — says the old wool row is `status: "active"`
  and keeps the panel global. Swapping the id would make that sentence false.
- `docs/agent/TAG_READINESS_2026-12-14.md` line 147 and the herd-chips bullet at lines 121–126 —
  describe the old wool row as still active with a stale premise and the amended old chips row as
  still active. Swapping ids would make both false.
- `docs/agent/findings/SITE_FIELD_GUIDE.md` lines 407 and 477 — the 2026-12-12 field guide says no
  wool module exists and records the old row. Swapping the id would make that false.
- `AskKim/buffy` `archive/agent/TEAMMATE_DAY_REPORT.md` lines 123 and 134 — a historical day report that says
  the old wool panel is on every rabbit page and settled by the old row. Swapping the id would make
  it false.
- `docs/agent/team/DECISIONS.md` line 39 — restates the old herd-chip rule in one line without an
  id; it is stale after `adc939376`, but changing its wording is outside the pointer-only limit.

## PART 2 — FOR AI / DEVELOPERS

### Done

- Appended `2026-12-15-wool-panel-moves-into-wool-module` (`soft`, `where:
  src/app/moduleHiderIds.ts`) and `2026-12-15-herd-compact-selects-replace-chips` (`rule`, `where:
  src/components/HerdScreen.tsx`) to `docs/decisions/decisions.json`.
- Marked `2026-12-12-wool-panel-stays-global-until-its-own-module` and
  `2026-12-14-herd-chips-are-filters-not-a-breakdown` as `superseded` with `supersededBy` pointing
  at the matching new row. Their `decision` and `why` strings are byte-for-byte unchanged.
- Added this state page and index rows in `docs/README.md` and `docs/agent/README.md`.
- Added the landing line in `docs/agent/team/LANDED.md`.
- Did not edit any other page that quotes an old row; the OPEN list above gives each page and why
  its sentence cannot take a pointer-only swap.

### In flight

This branch waits to land through the merge train. It is merged with fresh `origin/main`
`79eaaa8bfedda538f4b87f3a935b84b9e6dcff5c`; the merged ledger passes `npm run verify:decisions`
with 105 rows: the 94-row base after this job's two additions, plus 11 new `2026-12-16` rows that
landed on main while the job was stopped. No row from main was dropped or changed, and the two old
rows here changed only in `status` and `supersededBy`. Merge fresh `origin/main` again before
queueing.

### What waits on whom

Nothing waits on Kim or Bea for this job. The follow-up cleanup of the historical pages in the OPEN
list, if wanted, needs a wording job because those sentences cannot take a pointer-only edit.

### Files touched

- `docs/decisions/decisions.json`
- `docs/agent/state/decision-rows-supersede-2026-12-15.md`
- `docs/README.md`
- `docs/agent/README.md`
- `docs/agent/team/LANDED.md`
- `KNOWLEDGE_BASE.md` (generated by `npm run knowledge:write`)
- `docs/agent/rules/AGENT_READING_MAP.md` (generated by `npm run regen:agent-config`)

### Next exact step

Re-run `npm run audit:docs -- --check`, `npm run verify:agent-doc-links`, `npm run verify:gates`,
`npm run check:doc-claims`, `npm run verify:decisions` and `git diff --check`; if `npm run land`
cannot push from this shell, create a `queue-*` branch, push it with `cloud_git`, and wait for the
Merge Train result, then name the landing commit.
