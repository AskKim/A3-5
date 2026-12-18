SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — doc index rows (2026-12-17)

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

This job added the missing index rows to `docs/agent/README.md` for the pages under
`docs/agent/state/` and `docs/agent/findings/`.

On fresh `origin/main` `f6421636d`, `npm run check:doc-index -- --dry-run` reported 201
state/findings pages missing a row in the `docs/agent/README.md` tables: 153 state pages and 48
findings pages. It also reported 0 missing `docs/README.md` entries, 0 stale rows and 5 rule
references to 3 pages that are not in the tree (`docs/agent/COVERAGE_DARK_LINES.md`,
`docs/agent/SWEEP_ALREADY_RULED_OUT.md`, `docs/HUMAN_ACK.md`).

Added 201 rows, one per missing page, in the `state/` and `findings/` tables. Each row links to the
page and gives a short plain summary from that page's own title and opening lines. Existing rows and
wording were left untouched.

The three rule-named pages were checked. `COVERAGE_DARK_LINES.md` and
`SWEEP_ALREADY_RULED_OUT.md` were merged into `docs/agent/rules/COVERAGE.md` and
`docs/agent/rules/SWEEP_RULED_OUT_AND_PHASES.md` and are archived under `AskKim/buffy`
`archive/agent/`; the remaining rule mentions are historical notes or retired-render records, so no
rule wording was changed. `docs/HUMAN_ACK.md` was retired on 2026-12-09 and was not written again.

## PART 2 — FOR AI / DEVELOPERS

**Branch:** `docs/doc-index-rows-2026-12-17`, cut from fresh `origin/main` `f6421636d`; newest
`origin/main` is merged again before queueing through the Merge Train.

**Files changed.** `docs/agent/README.md` (201 new rows),
`docs/agent/state/doc-index-rows-2026-12-17.md` (this page), `docs/README.md` (row for this page),
`docs/agent/team/wire/bo.md` and `docs/agent/team/wire/INDEX.md` (one `bo` wire entry).

**Checks.** On this branch: `npm run check:doc-index -- --dry-run` reports 253 state pages, 130
findings pages, 46 rule files, 0 missing `docs/agent/README.md` rows, 0 missing `docs/README.md`
rows, 0 stale rows and the 5 historical missing rule-named page mentions listed above;
`npm run audit:docs -- --check` 0 findings; `npm run verify:agent-doc-links` PASS;
`npm run verify:gates` PASS. No rule wording was changed.

**Not touched.** No prompt, scorecard, deploy file, budget, ceiling, `verify:*` threshold,
`AskKim/Pedigree`, or `export/`, `import/`, `upload/`, `old/` file was changed.
