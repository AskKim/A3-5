SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Weekly doc sweep: the full doc-claims and dead-link check on a schedule

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

`.github/workflows/weekly-doc-sweep.yml` runs every Sunday at 02:23 UTC. It runs the three full
documentation checks over the whole tree — `npm run check:doc-claims`, `npm run
verify:agent-doc-links` and `npm run audit:docs -- --check` — so a stale claim or dead link does not
wait up to 28 days for Nightly Upkeep's one-in-28 slice.

It reports to one rolling GitHub issue labelled `weekly-doc-sweep`. Findings keep the file path at
the start where the tool prints one; an `audit:docs` missing-script line starts with `npm run`, and
a tool-error line has no file path. When all three checks pass, it updates the same issue with a
short clean result. It never edits a repository file, never pushes to `main` and never opens a pull
request.

When the issue shows findings: read the list, fix the named files on a branch, and land through the
Merge Train. The nightly slice and its separate issue are described in
[`NIGHTLY_UPKEEP.md`](./NIGHTLY_UPKEEP.md).

## PART 2 — FOR AI / DEVELOPERS

- Workflow: `.github/workflows/weekly-doc-sweep.yml` (`Weekly Doc Sweep`), cron `23 2 * * 0` UTC
  and `workflow_dispatch`. The slot does not collide with `repo-ops.yml` (Sunday 02:00),
  `cleanup-failed-branches.yml` (minute 17 every six hours: 00:17, 06:17, 12:17, 18:17 UTC),
  `security-audit.yml` (Monday 06:00) or `codeql.yml` (Monday 05:00).
- Script: `scripts/weekly-doc-sweep.ts`; `--dry-run` runs every check and prints the issue text
  without changing the rolling issue.
- Checks called as they are: `npm run check:doc-claims`, `npm run verify:agent-doc-links` and
  `npm run audit:docs -- --check`. The parsers keep the file path at the start where the tool
  prints one; an `audit:docs` missing-script line starts with `npm run`, and a tool-error line has
  no file path.
- Permissions: top-level `contents: read`; the job adds `issues: write`. It uses only the default
  `GITHUB_TOKEN`; no secrets. `main` is never pushed to, no branch is written and no pull request
  is opened.
- Rolling issue: label `weekly-doc-sweep`, marker `<!-- weekly-doc-sweep -->`. The lookup searches
  open issue bodies for `weekly-doc-sweep` and edits the first match; it does not filter by the
  label or the marker. A new issue is opened only when no open issue matches that search. Every run
  updates the issue, clean or not. Exit code stays 0 on a finding, so `main` never goes red.
- Tests: `src/domain/__tests__/weeklyDocSweep.test.ts`.
- State page: [`docs/agent/state/weekly-doc-sweep-2026-12-17.md`](../state/weekly-doc-sweep-2026-12-17.md).
