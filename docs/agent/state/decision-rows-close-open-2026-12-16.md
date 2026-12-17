SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — close decision-row pointer OPEN list, 2026-12-16

**Last-Edited Timestamp:** 2026-12-16
**Branch:** `proof/decision-rows-close-open-2026-12-16`, cut from fresh `origin/main` `6187a5e0cdc3dbbf782aa3445bea179ee473707a` and re-merged with fresh `origin/main` `6653d009b452b66db915cb20f8f8e792e28f90b3` and `7ff1c8c4927f3a75028f24a54073516ce06a11ff` before pushing
**Chat and plan:** this seat's chat; no plan file — Casey's brief for Kim governs.

## PART 1 — FOR HUMANS

This pass closes the pointer OPEN list from DECISION-ROWS-SUPERSEDE-1 where a short true edit or a
one-line supersession note makes the page accurate. It leaves dated records untouched.

### Changed

- `docs/agent/TAG_READINESS_2026-12-14.md` — the herd-chips bullet now says the amended
  `2026-12-14-herd-chips-are-filters-not-a-breakdown` row is superseded by
  `2026-12-15-herd-compact-selects-replace-chips`; the C9 bullet now says the old wool row
  `2026-12-12-wool-panel-stays-global-until-its-own-module` is superseded by
  `2026-12-15-wool-panel-moves-into-wool-module`, with current source lines `:206` and `:1375`.
- `docs/agent/team/DECISIONS.md` — added a one-line supersession note to the 2026-12-14
  herd-chips bullet, naming `2026-12-15-herd-compact-selects-replace-chips` and `adc939376`.
  Its old words stay as the dated line's history.
- `docs/agent/state/decision-rows-close-open-2026-12-16.md` — this page.
- `docs/README.md` and `docs/agent/README.md` — index row for this page.
- `docs/agent/team/LANDED.md` — landing line for this docs-only pass.

### Left untouched, and why

- `docs/agent/findings/SITE_FIELD_GUIDE.md` lines 407 and 477 — written 2026-12-12 and explicitly a
  snapshot that must be re-checked against `main`; the wool observation was true that day, when no
  wool module existed. It is a dated record.
- `AskKim/buffy` `audits/REGRESSION_WALK_2026-12-14.md` lines 27, 43 and 84 — a dated report of the 2026-12-14
  regression walk on tip `f40d5e656`; its words describe what that walk saw and the amendment made
  that day, so it stays as history.
- `docs/agent/state/tag-readiness-truth-2026-12-15.md` lines 71–72 — a dated state page of the
  2026-12-15 truth pass at its base; saying the two rows remained active was true at that base.
- `docs/agent/state/row-fix-c-2026-12-14.md` line 53 — a dated state page recording why C9 was not
  taken at that tip; the old wool row was active then.

Other old-id mentions outside the prior OPEN list are also left untouched because they are dated
records, archives, the landing log, the live decision ledger or earlier state pages:
`AskKim/buffy` `audits/AUDIT_SWEEP_2026-12-14.md` line 159,
`docs/agent/findings/DONE_WITHOUT_CHECK_2026-12-16.md` lines 50 and 66,
`docs/agent/state/done-without-check-2026-12-16.md` line 33,
`docs/agent/state/docs-stale-tag-pages-2026-12-15.md` lines 20 and 28,
`docs/agent/state/decision-rows-supersede-2026-12-15.md`,
`docs/agent/team/LANDED.md` past landing lines, and
`AskKim/buffy` `archive/agent/TEAMMATE_DAY_REPORT.md` lines 123 and 134.

### Sources

- Decision ledger: `docs/decisions/decisions.json` holds 105 rows on this base. The old rows
  `2026-12-12-wool-panel-stays-global-until-its-own-module` and
  `2026-12-14-herd-chips-are-filters-not-a-breakdown` are `superseded` with `supersededBy` naming
  `2026-12-15-wool-panel-moves-into-wool-module` and
  `2026-12-15-herd-compact-selects-replace-chips`; their decision and why text is unchanged.
- Wool: Kim's own choice on 2026-12-15 (WOOL-HIDE-1), `docs/agent/state/wool-hide-1.md`, the `wool`
  row in `docs/agent/state/MODULE_KEEP_OFF.md`, `src/app/moduleHiderIds.ts:206` and
  `src/components/herd/AnimalProfileView.tsx:1375`.
- Herd chips: commit `adc93937673f5d59d9e7911222fc022714526453` (`fix(herd): compact filter row and
  breed dropdown`), with `herd-status-select`, `herd-sex-select` and `herd-age-select` at
  `src/components/HerdScreen.tsx:1340,1355,1368` and the breed dropdown at `:1446`.

## PART 2 — FOR AI / DEVELOPERS

### Done

- Updated `docs/agent/TAG_READINESS_2026-12-14.md` lines 121–126 and 146–153 to point at the live
  superseding rows and current source lines.
- Added the one-line supersession note to `docs/agent/team/DECISIONS.md` line 39.
- Added this state page and index rows in `docs/README.md` and `docs/agent/README.md`.
- Added the docs-only landing line in `docs/agent/team/LANDED.md`.
- Left all dated records listed above untouched, including the four pages named in the brief.

### In flight

This branch waits to land through the merge train. It is cut from fresh `origin/main`
`6187a5e0cdc3dbbf782aa3445bea179ee473707a` and merged with fresh `origin/main`
`6653d009b452b66db915cb20f8f8e792e28f90b3` and `7ff1c8c4927f3a75028f24a54073516ce06a11ff`;
the merged ledger passes `npm run verify:decisions` with 105 rows. Merge fresh `origin/main` again
before pushing the queue branch. `npm run land` is not used because its push authentication fails
in a cloud shell; push the queue branch with the connected GitHub push and watch the merge train.

### What waits on whom

Nothing waits on Kim or Bea for this pass. Any future edit to the dated pages in the left-untouched
list would be a separate wording job.

### Files touched

- `docs/agent/TAG_READINESS_2026-12-14.md`
- `docs/agent/team/DECISIONS.md`
- `docs/agent/state/decision-rows-close-open-2026-12-16.md`
- `docs/README.md`
- `docs/agent/README.md`
- `docs/agent/team/LANDED.md`

### Next exact step

Run `npm run verify:decisions`, `npm run audit:docs -- --check`, `npm run verify:agent-doc-links`,
`npm run verify:gates`, `npm run check:doc-claims` and `git diff --check`; merge fresh `origin/main`
if it moved; commit and push a `queue-*` branch with `cloud_git`; confirm the merge commit on
`origin/main` and no `failed-*` branch.
