SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Weekly doc sweep fresh-eyes read — 2026-12-17

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

This is a read-only check of
[`docs/agent/rules/WEEKLY_DOC_SWEEP.md`](../rules/WEEKLY_DOC_SWEEP.md)
on fresh `origin/main` `df92cd1d2` (`df92cd1d2f99825e703dcac9a73764c3c7b61901`), fetched on
2026-12-17. All 40 lines were read in one pass; no part was skipped. Every path, workflow name,
command, schedule, permission, quote and pointer was checked against the current tree, and the
reusable fresh-eyes read shape in `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md` was read. A local
`npx tsx scripts/weekly-doc-sweep.ts --dry-run` run exited 0 and printed the three-check issue text.
The source page was not edited, and no workflow or code file changed; docs only. The page names no
bridge repository (the current public bridge repo name is `AskKim/staging`); its only AskKim text is
the SPDX line.

**Result: 3 breaks.**

| Lines | What the page says | What the tree shows | Fix in one sentence |
| --- | --- | --- | --- |
| 25-28 | "`cleanup-failed-branches.yml` (02:17 every six hours)" sits beside the Sunday 02:23 sweep as a schedule that does not collide. | `.github/workflows/cleanup-failed-branches.yml:31` has cron `"17 */6 * * *"`, which runs at 00:17, 06:17, 12:17 and 18:17 UTC, not at 02:17. The weekly workflow header comment at `.github/workflows/weekly-doc-sweep.yml:12-13` repeats "02:17 every six hours", but the cleanup workflow's cron is the schedule GitHub uses. The sweep at Sunday 02:23 is still clear of those actual cleanup times. | Say `cleanup-failed-branches.yml` runs at minute 17 every six hours (00:17, 06:17, 12:17, 18:17 UTC), not at 02:17. |
| 15-16, 32 | "Each finding names its file path." and "The parsers keep the file path at the start of each finding line." | `scripts/audit-docs.ts:181-184` emits a gate-index finding as `npm run ${name} missing from scripts/README.md`, and `parseAuditDocs` (`scripts/weekly-doc-sweep.ts:200-204`) keeps any `- ` line as printed, so that line starts with `npm run`, not a file path. A tool error is also counted as a finding (`findingCount`, `:238-240`) and printed as `- Tool error: ...` (`:298`) with no file path, while the report says each item names its file path (`:261`). Current `check:doc-claims` and link findings do start with `path:line`. | Say findings keep the file path at the start where the tool prints one, and name the exceptions: `audit:docs` missing-script lines start with `npm run` and tool-error lines have no file path. |
| 36-38 | "Rolling issue: label `weekly-doc-sweep`, marker `<!-- weekly-doc-sweep -->`. An open issue with the marker is edited in place; a new one is opened only when none is open." | `publishRollingIssueBody` (`scripts/weekly-doc-sweep.ts:357-376`) lists open issues with `gh issue list --state open --search "weekly-doc-sweep in:body" --json number --jq '.[0].number // empty'`. It does not filter by label `weekly-doc-sweep` and does not search for the marker `<!-- weekly-doc-sweep -->`; it edits the first open issue whose body matches that search text and opens a new issue only when the search returns no match. The created issue does get the label and the marker is written at the top of its body (`:68-69,246,409`). | Say the lookup searches open issue bodies for `weekly-doc-sweep` and edits the first match, or change the lookup to filter on the label or the marker. |

### Fix status (2026-12-17)

All three breaks still held on fresh `origin/main` `c573801d32b4b8b2d554f5b216d6c8c80e973eb7` when
re-checked before the edit; none was moot. The source page was fixed in commit
`9c877c89b1ab5114e43311d6a0a4ba7be62dfbb6`; no app code, copy, gate or workflow file changed.

| Break (lines) | Status | Fix commit and result |
| --- | --- | --- |
| Cleanup schedule (25-28) | Fixed in source page; workflow comment open | `9c877c89b` — the page now says `cleanup-failed-branches.yml` runs at minute 17 every six hours (00:17, 06:17, 12:17, 18:17 UTC), taken from the cron line. |
| File-path findings (15-16, 32) | Fixed | `9c877c89b` — both parts now say findings keep the file path at the start where the tool prints one, and name the exceptions: `audit:docs` missing-script lines start with `npm run`, and tool-error lines have no file path. |
| Rolling-issue lookup (36-38) | Fixed | `9c877c89b` — the page now says the lookup searches open issue bodies for `weekly-doc-sweep` and edits the first match; it does not filter by the label or the marker, and opens a new issue only when no open issue matches that search. |

### Open pointer for Kim or Bea

`.github/workflows/weekly-doc-sweep.yml:12-13` still says the failed-branch cleanup "runs at 02:17
every six hours". The cleanup workflow's own cron at `.github/workflows/cleanup-failed-branches.yml:31`
is `"17 */6 * * *"` (00:17, 06:17, 12:17, 18:17 UTC). Agents did not edit the workflow file; Kim or
Bea should correct that comment or approve a workflow edit.

### What matched

- Page shape: SPDX header on lines 1-2, title on line 4, both `PART 1 — FOR HUMANS` and
  `PART 2 — FOR AI / DEVELOPERS` headings, 40 lines, and two Markdown links. The rule link
  `./NIGHTLY_UPKEEP.md` opens `docs/agent/rules/NIGHTLY_UPKEEP.md`, and the state link
  `../state/weekly-doc-sweep-2026-12-17.md` opens
  `docs/agent/state/weekly-doc-sweep-2026-12-17.md`. The page is indexed in `docs/README.md`
  (rule and state rows) and `docs/agent/README.md` (rule and state rows);
  `docs/agent/MEMORY_JOGGER.md:33` carries the same Sunday 02:23 UTC and rolling-issue summary. No bridge-repo name appears; the only AskKim text is the SPDX line.
- Date: `**Last-Edited Timestamp:** 2026-12-17` matches the only commit that touches the page,
  `370bab4ac` at 2026-12-17T12:24:24+00:00 (`ci(weekly-doc-sweep): add weekly full doc-claims and
  dead-link sweep job`).
- Workflow: `.github/workflows/weekly-doc-sweep.yml` exists, has name `Weekly Doc Sweep` (line 17),
  cron `"23 2 * * 0"` (line 21, Sunday 02:23 UTC), `workflow_dispatch` (line 22), concurrency group
  `weekly-doc-sweep` with `cancel-in-progress: false`, `timeout-minutes: 15`, checkout of `main`
  with `fetch-depth: 1`, Node from `.nvmrc`, `npm ci --no-audit --no-fund`, and
  `npx tsx scripts/weekly-doc-sweep.ts` (line 60).
- Schedules: `repo-ops.yml:16` is `"0 2 * * 0"` (Sunday 02:00 UTC); `security-audit.yml:13` is
  `"0 6 * * 1"` (Monday 06:00 UTC); `codeql.yml:25` is `"0 5 * * 1"` (Monday 05:00 UTC). Those three
  match the page, and the sweep does not collide with the actual cleanup times. Another Sunday job,
  `orphan-docs-retired-cards.yml:21` at `"41 2 * * 0"` (02:41 UTC), is not listed; it starts 18
  minutes after the sweep, whose 15-minute timeout ends at 02:38 UTC, so no scheduled overlap
  appears.
- Script: `scripts/weekly-doc-sweep.ts` exists and exports `DOC_CHECKS`,
  `parseCheckDocClaims`, `parseAgentDocLinks`, `parseAuditDocs`, `parseCheckOutput`,
  `weeklyDocSweep`, `formatWeeklyDocSweepReport` and `summariseWeeklyDocSweep`. `--dry-run` (and
  `DRY_RUN=true`) runs every check, prints the issue text and sets no publisher
  (`scripts/weekly-doc-sweep.ts:459-460,464-478`). A local dry run on this base exited 0 with
  `Done — 2 finding(s)`: `check:doc-claims` failed on two current `COVERAGE.md` findings at lines
  1089 and 1145 (outside this page), `verify:agent-doc-links` passed, `audit:docs -- --check` passed,
  and the script printed `Dry run complete; nothing was edited and the rolling issue was not
  changed.`
- Checks: `DOC_CHECKS` (`scripts/weekly-doc-sweep.ts:38-57`) runs
  `npm run --silent check:doc-claims`, `npm run --silent verify:agent-doc-links` and
  `npm run --silent audit:docs -- --check`. Those package scripts exist at `package.json:97,75,41`
  and map to `scripts/check-doc-claims.ts`, `scripts/verify-agent-doc-links.ts` and
  `scripts/audit-docs.ts`. The dry-run output showed the current `check:doc-claims` findings starting
  with `docs/agent/rules/COVERAGE.md:1089` and `:1145`; the parser keeps those `file:line` starts.
- Permissions and read-only behavior: top-level `permissions: contents: read` (lines 28-29) and job
  permissions `contents: read` plus `issues: write` (lines 36-38); the step sets `GH_TOKEN` and
  `GITHUB_TOKEN` from `${{ github.token }}` and `REPO` from `${{ github.repository }}`, with no
  `secrets.*` use (lines 56-59). The script runs the three checks and only `gh label create`,
  `gh issue list/edit/create`; its temporary report file is under `os.tmpdir()`
  (`scripts/weekly-doc-sweep.ts:352-354,417-419`). No workflow step pushes, writes a branch or opens
  a pull request, and no `contents: write` permission exists.
- Rolling issue creation and clean result: marker `<!-- weekly-doc-sweep -->` and label
  `weekly-doc-sweep` are constants (`scripts/weekly-doc-sweep.ts:68-69`); the report starts with the
  marker (line 246); a clean run prints `Clean result: all three checks passed — no stale doc claims,
  no dead links and no doc drift.` (lines 254-257); the issue is created with `--label weekly-doc-sweep`
  (line 409). A normal run publishes every time and a dry run does not
  (`:459-460`); the finding exit code stays 0 in `main()` and in the top-level catch
  (`:478,499`). A missing token or repo skips the issue update (lines 346-351).
- Tests: `src/domain/__tests__/weeklyDocSweep.test.ts` exists (210 lines) and tests the parsers,
  finding report with file paths, clean report, dry-run no-publish, and tool-error handling with
  injected check output; it says it never touches GitHub or the tree.
- Nightly link: `docs/agent/rules/NIGHTLY_UPKEEP.md` describes the nightly job's separate issue
  (`nightly-upkeep`) and the 28-day rotation over `docs/agent/rules/*.md` and
  `docs/agent/state/*.md`; `scripts/nightly-upkeep.ts:53,118-130` sets `DOC_SLICES = 28` and picks
  one slice per day. Its "one-in-28 slice" and "separate issue" wording matches.

## PART 2 — FOR AI / DEVELOPERS

**Base.** Fresh `origin/main` `df92cd1d2f99825e703dcac9a73764c3c7b61901`, fetched 2026-12-17.
The target page has one commit, `370bab4ac`. Read-only check; no source page, workflow, code or copy
file changed.

**Evidence read.**
- `docs/agent/rules/WEEKLY_DOC_SWEEP.md` (40 lines).
- `.github/workflows/weekly-doc-sweep.yml` (60 lines), `cleanup-failed-branches.yml`,
  `repo-ops.yml`, `security-audit.yml`, `codeql.yml`, `nightly-upkeep.yml`,
  `orphan-docs-retired-cards.yml`.
- `scripts/weekly-doc-sweep.ts` (501 lines), `scripts/nightly-upkeep.ts`,
  `scripts/audit-docs.ts`, `scripts/check-doc-claims.ts`, `scripts/verify-agent-doc-links.ts`,
  `scripts/lib/doc-claims.ts`.
- `src/domain/__tests__/weeklyDocSweep.test.ts` (210 lines),
  `docs/agent/state/weekly-doc-sweep-2026-12-17.md` (79 lines),
  `docs/agent/rules/NIGHTLY_UPKEEP.md` (41 lines), `package.json`, `docs/README.md`,
  `docs/agent/README.md`, `docs/agent/MEMORY_JOGGER.md`.

**Probes run.**
- `git fetch origin main` and `git log -1` showed base
  `df92cd1d2f99825e703dcac9a73764c3c7b61901`; `git log --oneline -- docs/agent/rules/WEEKLY_DOC_SWEEP.md`
  showed only `370bab4ac`.
- `npx tsx scripts/weekly-doc-sweep.ts --dry-run` exited 0 with `Done — 2 finding(s)`:
  `check:doc-claims` FAIL (2 findings at `docs/agent/rules/COVERAGE.md:1089,1145`),
  `verify:agent-doc-links` PASS (0 findings), `audit:docs -- --check` PASS (0 findings), and the
  dry-run end line saying nothing was edited and the rolling issue was not changed.
- Cron expressions read from each named workflow and converted to UTC times.
- Standing checks on this findings branch: `npm run audit:docs -- --check`,
  `npm run verify:agent-doc-links`, `git diff --check`; results are in the landing report.

**Coverage.**

| Lines | Checked | Result |
| --- | --- | --- |
| 10-13 | Sunday 02:23 UTC cron; three checks; 28-day nightly slice | match |
| 15-17 | Rolling issue, file-path findings, clean update, no file/push/PR | file-path break; rest match |
| 19-21 | Action on findings; nightly slice and separate issue link | match |
| 25-28 | Workflow name, cron, dispatch; sibling workflow times | cleanup schedule break; rest match |
| 29-30 | Script path; `--dry-run` behavior | match; local dry run confirmed |
| 31-32 | Exact three commands; path at start of each finding line | path-at-start break for audit index gaps and tool errors |
| 33-35 | Top-level/job permissions; default token; no secrets; no write/push/PR | match |
| 36-38 | Rolling issue label/marker lookup; every-run update; exit 0 | lookup break; update and exit code match |
| 39-40 | Test file path; state page link | match |

**Checks for this findings page.** `npm run audit:docs -- --check`,
`npm run verify:agent-doc-links` and `git diff --check` run on this branch before landing; results
are in the landing report. The read changed no source page, code, workflow or copy; the fix
follow-up changed only the source page and this status, no app code, copy, gate or workflow file.
