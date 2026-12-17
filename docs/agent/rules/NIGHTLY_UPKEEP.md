SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Nightly upkeep: the scheduled job, its issue, and what to do with it

**Last-Edited Timestamp:** 2026-12-16

## PART 1 — FOR HUMANS

`.github/workflows/nightly-upkeep.yml` runs every night at 09:17 UTC (03:17 CST / 04:17 CDT). It
does the small repo upkeep nobody owns. It refreshes `KNOWLEDGE_BASE.md` and opens a pull request if
it changed. It checks one rotating small slice of `docs/agent/rules/` and `docs/agent/state/` for
stale facts and dead links. It lists unreferenced screenshots and drops them through a pull request
only after they were listed unreferenced on two runs at least one day apart. It never pushes to
`main` and never makes a check red on `main`.

It reports by a GitHub issue labelled `nightly-upkeep`, titled `Nightly upkeep YYYY-MM-DD: N
findings` (`1 finding` when N is 1). The issue is what wakes Bo. A quiet night files no issue.

When one arrives: read it first. If it names a pull request, open it and check what changed or
what would be dropped; a dropped file can be restored from the commit named in the pull request.
If it names no pull request, fix the stale docs or failed checks it lists. If a doc gate failed,
fix it on a branch and land through the Merge Train.

## PART 2 — FOR AI / DEVELOPERS

- Workflow: `.github/workflows/nightly-upkeep.yml` (`Nightly Upkeep`), cron `17 9 * * *` UTC and
  `workflow_dispatch`.
- Script: [`scripts/nightly-upkeep.ts`](../../../scripts/nightly-upkeep.ts); `--dry-run` runs every
  scan and check without changing a branch, the state file or `main`.
- Permissions: `contents: write`, `pull-requests: write`, `issues: write`; default `GITHUB_TOKEN`
  only.
- Branches: `nightly-upkeep/refresh` (one open upkeep PR) and `backup/nightly-upkeep-state`
  (candidate list `nightly-upkeep-state.json`); `main` is never pushed to.
- Doc slice: 28-day rotation over `docs/agent/rules/*.md` and `docs/agent/state/*.md`, checked with
  the existing `npm run check:doc-claims` and `npm run verify:agent-doc-links`.
- Screenshot safety: `export/`, `import/`, `upload/`, `old/`, `.gitkeep` and the fastlane phone
  screenshots are never touched; deletions go only to the pull request.
- One-time cleanup: commit `c2f32db0c`; backup branch
  `backup/screenshots-before-cleanup-2026-12-16`.
- State page: [`docs/agent/state/nightly-upkeep-2026-12-16.md`](../state/nightly-upkeep-2026-12-16.md).
