SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Weekly doc sweep: the full audit:docs check on a schedule

**Last-Edited Timestamp:** 2027-01-02

## PART 1 — FOR HUMANS

`.github/workflows/weekly-doc-sweep.yml` runs every Sunday at 02:23 UTC. It runs `npm run audit:docs
-- --check` over the whole tree, so doc drift does not wait up to 28 days for Nightly Upkeep's
one-in-28 slice. The doc-claims check (`npm run check:doc-claims`), its runner and its test were
removed in `78c9839bf`, and this sweep does not run it.

It reports to one rolling GitHub issue labeled `weekly-doc-sweep`. Findings keep the file path at
the start where the tool prints one; an `audit:docs` line about a script missing from
`scripts/README.md` starts with `npm run`, and a tool-error line has no file path. When the check
passes, it updates the same issue with a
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
- Check called as it is: `npm run audit:docs -- --check`. `npm run check:doc-claims` was removed
  in `78c9839bf` and this sweep does not run it. The parser keeps the file path at the start where
  the tool prints one; an `audit:docs` line about a script missing from `scripts/README.md` starts
  with `npm run`, and a tool-error line has no file path.
- Permissions: top-level `contents: read`; the job adds `issues: write`. It uses only the default
  `GITHUB_TOKEN`; no secrets. `main` is never pushed to, no branch is written and no pull request
  is opened.
- Rolling issue: label `weekly-doc-sweep`, marker `<!-- weekly-doc-sweep -->`. The lookup searches
  open issue bodies for `weekly-doc-sweep` and edits the first match; it does not filter by the
  label or the marker. A new issue is opened only when no open issue matches that search. Every run
  updates the issue, clean or not. Exit code stays 0 on a finding, so `main` never goes red.
- Tests: `src/domain/__tests__/weeklyDocSweep.test.ts`.
- State page: `AskKim/buffy` `agent/archive/state/weekly-doc-sweep-2026-12-17.md`.
