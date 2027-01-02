SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Doc index rows: the retired daily doc check

**Last-Edited Timestamp:** 2027-01-02

## PART 1 — FOR HUMANS

The daily `Doc Index Check` workflow (`.github/workflows/doc-index-check.yml`, cron `53 9 * * *`)
was deleted in `479d0bc6c` and its script `scripts/check-doc-index.ts` in `78c9839bf`, both on
2026-12-26. No scheduled
job or gate checks `docs/agent/README.md` state rows, stale `docs/README.md` rows, or the pages named
by a rule in `docs/agent/rules/`. The rolling `doc-index-check` issue is no longer updated.

What still checks the doc index:

- `npm run audit:docs -- --check` is a manual check. It exits 1 on findings and is not in
  `scripts/gates.json`. It reports each internal `docs/**` page missing from `docs/README.md`,
  including `docs/agent/state/*.md`, plus other doc drift.
- Weekly Doc Sweep (`.github/workflows/weekly-doc-sweep.yml`, `23 2 * * 0`) runs
  `audit:docs -- --check` over the whole tree and updates one rolling issue (`weekly-doc-sweep`).
  It is report-only and never changes a file.
- Nightly Upkeep (`.github/workflows/nightly-upkeep.yml`, `17 9 * * *`) also runs
  `audit:docs -- --check` and files one new issue per night (`nightly-upkeep`) when there is
  something to report. It can open a pull request for its other upkeep work, but never pushes to
  `main`.

When you land a new state page, still add its entry to `docs/README.md` and its row in
`docs/agent/README.md`. That is convention; no gate or scheduled job checks the
`docs/agent/README.md` row any more.

**How to run it by hand:** `npm run audit:docs -- --check`. There is no GitHub Actions workflow to
dispatch.

**Rule detail:** [`scripts/audit-docs.ts`](../../../scripts/audit-docs.ts),
[`.github/workflows/nightly-upkeep.yml`](../../../.github/workflows/nightly-upkeep.yml) and
[`.github/workflows/weekly-doc-sweep.yml`](../../../.github/workflows/weekly-doc-sweep.yml). The
workflow tables in `.github/README.md` and `.github/WORKFLOWS_GUIDE.md` still list the deleted
workflow. State page: `AskKim/buffy` `agent/archive/state/doc-index-check-2026-12-17.md`.

## PART 2 — FOR AI / DEVELOPERS

- **Removed:** `.github/workflows/doc-index-check.yml` (`Doc Index Check`, cron `53 9 * * *`) and
  the `.github/structure.txt` entry were deleted in `479d0bc6c`; `scripts/check-doc-index.ts`,
  `src/domain/__tests__/docIndexCheck.test.ts`, and npm scripts `check:doc-index` and
  `verify:agent-index` were deleted in `78c9839bf` (both 2026-12-26). None are in the tree today.
- **Current check:** `scripts/audit-docs.ts`, npm script `audit:docs`; manual, not in
  `scripts/gates.json`; `--check` exits 1 on findings. Its `index gaps` section reports each
  internal `docs/**` page missing from `docs/README.md` (state pages included), each `src/**` README
  missing from `docs/README.md`, and each `verify:*`, `audit:*`, `list:*` or `regen:*` npm script
  missing from `scripts/README.md`. It does not check `docs/agent/README.md` rows, stale rows, or
  rule-named page existence.
- **Scheduled callers:** Nightly Upkeep (`17 9 * * *`) and Weekly Doc Sweep (`23 2 * * 0`) run
  `npm run audit:docs -- --check`; a failure is reported in the issue, not a red run. Weekly Doc
  Sweep updates one rolling issue (`weekly-doc-sweep`) on every run; Nightly Upkeep files one new
  issue (`nightly-upkeep`) per night that has findings and can open a pull request for knowledge
  refresh or screenshot drops.
- **Stale references:** `.github/README.md` and `.github/WORKFLOWS_GUIDE.md` still list
  `doc-index-check.yml`, and the `docs/agent/README.md` row for this page still says "daily doc
  index row check".
- **Tests:** `src/domain/__tests__/weeklyDocSweep.test.ts` covers the weekly sweep output parsers;
  there is no `docIndexCheck` test. `npm run workflows:write` keeps the workflow catalog
  (`src/app/adminWorkflows.ts`) synced; `scripts/verify-structure.ts` (run by `npm run verify:docs`)
  checks `.github/structure.txt`.
- **Never touches:** prompts, the scorecard, `AskKim/Pedigree`, deploy files, budgets, ceilings,
  gates, or `export/`, `import/`, `upload/`, `old/`.
