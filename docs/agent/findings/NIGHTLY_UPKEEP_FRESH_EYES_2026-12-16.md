SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Nightly upkeep fresh-eyes read — 2026-12-16

**Last-Edited Timestamp:** 2026-12-16

## PART 1 — FOR HUMANS

This is a read-only check of [`docs/agent/rules/NIGHTLY_UPKEEP.md`](../rules/NIGHTLY_UPKEEP.md) on fresh `origin/main` `49afd1f08`. All 40 lines (32 non-blank) were read word for word, and the schedule, paths, commands, label and issue shape were checked against `.github/workflows/nightly-upkeep.yml`, `scripts/nightly-upkeep.ts`, the scripts it calls, the state page, the remote branches, and a live `--dry-run`. The rule page was not edited; no code, copy, workflow, gate, decision row or verdict changed.

**Result: 2 breaks in the rule page.** The schedule and workflow match, every named path exists, every command works as written, and the label matches. The breaks are the issue title when there is one finding, and instruction steps that assume every issue names a pull request.

**Follow-up (2026-12-17):** both breaks are fixed in `8cde7497e`; the read above is kept as written.

| Line | What the page says | What the tree shows | Fix in one sentence |
| --- | --- | --- | --- |
| 17-18 | The issue is titled `Nightly upkeep YYYY-MM-DD: N findings`. | `scripts/nightly-upkeep.ts:636` uses `finding` when the count is 1 and `findings` otherwise (`finding${findingsCount === 1 ? '' : 's'}`); the crash issue at line 733 is `Nightly upkeep ${TODAY}: 1 finding` too. The label `nightly-upkeep` matches `ISSUE_LABEL` at line 52. | Write `Nightly upkeep YYYY-MM-DD: N finding(s)` or say `1 finding` and `N findings`. |
| 20-22 | "When one arrives: read it first. Open the pull request it names and check what changed or what would be dropped. A dropped file can be restored from the commit named in the pull request. If a doc gate failed, fix it on a branch and land through the Merge Train." | `scripts/nightly-upkeep.ts:601-622` files an issue for stale doc findings alone or for failed checks alone with no pull request (`pr` stays `null`): the title is then `Nightly upkeep YYYY-MM-DD: N findings`, the first line is `Needs a look: N stale doc finding(s).`, and the body has no pull-request bullet (`:637-678`). The page gives no step for that issue and says nothing about stale-doc findings except the gate case. | Make the pull-request step conditional ("If the issue names a pull request...") and add what to do with stale-doc findings when no pull request is named. |

**Fix status (2026-12-17, commit `8cde7497e`).**

- **Lines 17-18 — fixed in `8cde7497e`:** the title shape now reads `Nightly upkeep YYYY-MM-DD: N findings` (`1 finding` when N is 1).
- **Lines 20-22 — fixed in `8cde7497e`:** the pull-request step is conditional, and an issue with no pull request says to fix the stale docs or failed checks it lists; the doc-gate branch-and-land step stays.

### What matched

- **Schedule and workflow:** `.github/workflows/nightly-upkeep.yml` exists with name `Nightly Upkeep` (line 22), cron `"17 9 * * *"` (line 26) and `workflow_dispatch` (line 27). 09:17 UTC is 03:17 CST / 04:17 CDT. Page lines 10 and 26-27 match.
- **Dry run as written:** `npx tsx scripts/nightly-upkeep.ts --dry-run` exits 0, runs the scans and checks, and leaves the working tree clean. On `2026-12-17` it checked slice 1/28 (10 pages), found 0 slice findings, listed 1960 tracked images (2 protected, 67 unreferenced, 7 past grace), refreshed 0 knowledge files, passed `verify:agent-doc-links` and `audit:docs -- --check`, and reported the dry-run issue as `Nightly upkeep 2026-12-17: 2 findings`.
- **Paths and commands exist:** `.github/workflows/nightly-upkeep.yml`, `scripts/nightly-upkeep.ts` (the `../../../scripts/nightly-upkeep.ts` link resolves from `docs/agent/rules/`), `docs/agent/state/nightly-upkeep-2026-12-16.md`, `KNOWLEDGE_BASE.md`, `docs/agent/rules/` and `docs/agent/state/` all exist. `npm run check:doc-claims` exits 0 (PASS, 1347 sources), and `npm run verify:agent-doc-links` passes; both scripts are in `package.json`.
- **Permissions and token:** the workflow has top-level `contents: read`, overridden by job permissions `contents: write`, `pull-requests: write`, `issues: write`; it passes only `${{ github.token }}` as `GH_TOKEN` and `GITHUB_TOKEN`. Page lines 30-31 match the job's effective permissions.
- **Branches and state:** `PR_BRANCH = 'nightly-upkeep/refresh'`, `STATE_BRANCH = 'backup/nightly-upkeep-state'` and `STATE_FILE = 'nightly-upkeep-state.json'` match lines 32-33; both remote branches exist and neither script push targets `main`. The state branch holds `{ "updated": "2026-12-16", "candidates": ... }` with 7 candidates.
- **Doc slice and screenshot safety:** `DOC_SLICES = 28` matches line 34; `PROTECTED_PREFIXES` has `export/`, `import/`, `upload/`, `old/` and `fastlane/metadata/android/en-US/images/phoneScreenshots/`, and `.gitkeep` is checked; the two tracked phone screenshots are under that fastlane folder. Screenshot deletions are committed and pushed only to the upkeep PR branch.
- **One-time cleanup and state page:** commit `c2f32db0c` exists (it landed the screenshot deletions), remote branch `backup/screenshots-before-cleanup-2026-12-16` exists, and the state page link resolves.
- **Quiet night and label:** `findingsCount === 0` returns with no issue (line 625); the label is `nightly-upkeep` and normal and crash paths both try to create the issue with that label.

### Notes (not counted as breaks)

- **Line 18, "The issue is what wakes Bo":** `docs/agent/team/CHANNEL.md:66,177` names a new-issue event watcher as one wake mechanism and `docs/agent/team/wire/bo.md:91` says Bo reads any `nightly-upkeep` issue. No watcher configuration lives in this repo, so this depends on platform setup outside the tree; no page says Bo's issue wake is off (only Bo's mail wake is recorded as not connected, `CHANNEL.md:152`).
- **Line 11, "opens a pull request if it changed":** the script also opens or updates the upkeep pull request when eligible screenshots are dropped, even if `KNOWLEDGE_BASE.md` did not change. The sentence is narrower than the work but not false.
- **Line 28-29, `--dry-run`:** the script still runs `npm run knowledge:write` in the working tree, but on the clean fresh tree it changed no file; the promise made on the page is only that no branch, state file or `main` changes, and that held.

## PART 2 — FOR AI / DEVELOPERS

**Base:** fresh `origin/main` `49afd1f089fa63a641f6389cfa16a28473c2b7ab` (`49afd1f08`), fetched 2026-12-17 from `AskKim/A3-5`. `docs/agent/rules/NIGHTLY_UPKEEP.md` is unchanged since `e8e8edf8706a56a438a77098004681b060724475` (2026-12-16) and is 40 lines (32 non-blank).

**Method:** read all 40 lines of `docs/agent/rules/NIGHTLY_UPKEEP.md` word for word; checked every path, command and rule against `.github/workflows/nightly-upkeep.yml`, `scripts/nightly-upkeep.ts`, `scripts/check-doc-claims.ts`, `scripts/verify-agent-doc-links.ts`, `package.json`, `docs/agent/state/nightly-upkeep-2026-12-16.md`, `docs/agent/team/CHANNEL.md`, remote refs (`backup/nightly-upkeep-state`, `backup/screenshots-before-cleanup-2026-12-16`), and a live `--dry-run`. Read-only on the rule page; docs only.

**Commands run.**

| Command | Result |
| --- | --- |
| `npm run rules:load` | PASS; receipt written to `/tmp/pf-rules-receipt.4ccd4d6d4a38.json` |
| `npx tsx scripts/nightly-upkeep.ts --dry-run` | exit 0; slice 1/28 (10 pages), 0 slice findings, 7 screenshots past grace, 0 knowledge files changed, both gates PASS; `git status --short` clean |
| `npm run check:doc-claims` | exit 0; PASS, 1347 sources read |
| `git ls-remote origin ...` | `backup/nightly-upkeep-state` and `backup/screenshots-before-cleanup-2026-12-16` present |
| `npm run audit:docs -- --check` | PASS; 0 findings |
| `npm run verify:agent-doc-links` | PASS |
| `git diff --check` | clean |

**Line-by-line coverage.**

| Lines | Checked | Result |
| --- | --- | --- |
| 1-8 | SPDX, title, `Last-Edited Timestamp` | match |
| 10-15 | schedule, knowledge refresh, doc slice, screenshots, no main push, no red check | match; line 11 note on PR for screenshot drops |
| 17-18 | issue label, title, wake, quiet night | break at 17-18 (singular title); label and quiet night match; line 18 wake note |
| 20-22 | what to do when an issue arrives | break at 20-22 (assumes a pull request and omits stale-doc-only issues) |
| 24-31 | workflow name/cron/dispatch, script and `--dry-run`, permissions | match; line 28-29 note on dry-run `knowledge:write` |
| 32-37 | branches, doc slice rotation, screenshot safety | match |
| 38-40 | cleanup commit, backup branch, state page link | match |

**Break details.**

1. **Lines 17-18 — issue title singular/plural.** `scripts/nightly-upkeep.ts:636` builds `const issueTitle = \`Nightly upkeep ${TODAY}: ${findingsCount} finding${findingsCount === 1 ? '' : 's'}\``; the crash path at line 733 uses `Nightly upkeep ${TODAY}: 1 finding`. The page's template says `N findings` for every N, so it is wrong when N is 1. The label matches `ISSUE_LABEL = 'nightly-upkeep'` at line 52.
2. **Lines 20-22 — instructions assume a pull request exists.** The script opens a pull request only when `knowledge.files.length > 0 || dropped.length > 0` (`:601`); `findingsCount` also counts `staleFindings` and `checkFailures` (`:621-622`), so an issue can be filed with `pr === null`. Its body then has the first line `Needs a look: N stale doc finding(s).` or failed checks, no pull-request bullet (`:637-678`), and there is no pull request to open or commit to restore from. The page's second sentence also only covers a failed doc gate, not stale-doc findings. Make the pull-request step conditional and add the stale-doc step.

**Checks.** `npm run audit:docs -- --check` PASS; `npm run verify:agent-doc-links` PASS; `git diff --check` clean. No rule page edit; docs only; no code, copy, workflow, gate, decision row or verdict changed.
