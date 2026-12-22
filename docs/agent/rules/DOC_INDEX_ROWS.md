SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Doc index rows: the daily check that state, findings and rule-named pages are indexed

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

`.github/workflows/doc-index-check.yml` runs every day at 09:53 UTC (03:53 CST / 04:53 CDT) and
by manual dispatch. It checks the newest `main` and never changes a file.

What it checks:

- every page under `docs/agent/state/` has a row in the `state/` table of `docs/agent/README.md`;
- every page under `docs/agent/findings/` has a row in the `findings/` table of
  `docs/agent/README.md`;
- every state and findings page has its entry in `docs/README.md`, reusing `npm run audit:docs`;
- no entry in either README points at a state or findings page that is gone;
- every page named by a rule in `docs/agent/rules/` exists.

It reports to ONE rolling GitHub issue labelled `doc-index-check`, titled `Doc index check`. The
issue lists each missing or stale row with its path and each missing rule-named page with the rule
and line. A clean run updates the same issue with a clean report. The job never opens a pull
request and never pushes to `main`.

When you land a new state page, add your line to this index.

When a report arrives, read it first. Add each missing row to the right table, fix or remove each
stale row, and fix any rule line that names a page that moved or was deleted. Land the fix through
the Merge Train. The issue is one rolling report, not a plan or a claim.

**How to run it by hand:** GitHub → Actions → **Doc Index Check** → **Run workflow** on `main`.
Locally, `npm run check:doc-index -- --dry-run` prints the issue body and changes nothing, and
`npm run verify:agent-index` runs the check as a gate: it exits 1 on any finding, so a missing row
fails a landing.

**Rule detail:** [`scripts/check-doc-index.ts`](../../../scripts/check-doc-index.ts) and
[`.github/workflows/doc-index-check.yml`](../../../.github/workflows/doc-index-check.yml). State
page: `AskKim/buffy` `agent/archive/state/doc-index-check-2026-12-17.md`.

## PART 2 — FOR AI / DEVELOPERS

- **Workflow:** `.github/workflows/doc-index-check.yml` (`Doc Index Check`), cron `53 9 * * *` UTC
  (after Nightly Upkeep at 09:17 UTC, off the hour, no cron collision) and `workflow_dispatch`.
- **Script:** `scripts/check-doc-index.ts`, npm script `check:doc-index`; `--dry-run` prints the
  issue body without calling `gh`. `--gate` (npm script `verify:agent-index`, in
  `scripts/gates.json` beside `verify:wire-index` and `verify:ask-index`) skips the issue and exits 1
  on any finding, so a new state or findings page with no row fails the landing.
- **Permissions:** top-level `contents: read`; the job grants `contents: read` and `issues: write`
  and uses only the default `GITHUB_TOKEN`. No branch is written and no repository file is edited.
- **Reuse:** runs `npm run audit:docs` and takes its `index gaps` lines for
  `docs/agent/state/*.md` and `docs/agent/findings/*.md` as missing `docs/README.md` entries
  (audit-docs already owns the general docs index check). It adds the `docs/agent/README.md`
  `state/` and `findings/` table row check, stale-row detection in both READMEs, and the
  rule-named-page existence check. `verify:agent-doc-links` stays the CI gate for dead links.
- **Rule-named pages:** scans `docs/agent/rules/*.md` outside fenced code for explicit `docs/...md`
  paths and relative Markdown links resolving under `docs/`; skips external URLs, and skips wildcards
  and `<placeholder>` paths only for explicit paths; relative links are resolved literally.
- **Issue:** label `doc-index-check`, title `Doc index check`, body marker
  `<!-- doc-index-check -->`. The script searches open issues for `doc-index-check in:body`, edits
  the first match's body in place, and when none exists opens a `Doc index check` issue with the
  `doc-index-check` label only when label creation succeeds. Exit code is 0 after a normal run,
  clean or not; findings are issue content, never a red scheduled run. With `--gate` the exit code
  is 1 when there is any finding, which is what `verify:agent-index` in `scripts/gates.json` uses;
  the scheduled workflow never passes `--gate`.
- **Tests:** `src/domain/__tests__/docIndexCheck.test.ts` covers the clean report, missing rows in
  both READMEs, wrong-table placement, stale rows, missing rule-named pages, audit output parsing
  and formatter output. `npm run workflows:write` keeps the workflow catalog synced;
  `verify:structure` checks `.github/structure.txt`.
- **Never touches:** prompts, the scorecard, `AskKim/Pedigree`, deploy files, budgets, ceilings,
  gates, or `export/`, `import/`, `upload/`, `old/`.
