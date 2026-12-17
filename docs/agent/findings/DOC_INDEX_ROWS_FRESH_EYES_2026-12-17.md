SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Doc index rows fresh-eyes read — 2026-12-17

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

This is a read-only check of [`docs/agent/rules/DOC_INDEX_ROWS.md`](../rules/DOC_INDEX_ROWS.md)
on fresh `origin/main` `454988c3a` (`454988c3af5a5d5fbd0f1323551e13d5d700aaf8`), re-fetched at
branch prep on `4b4b917a1` (`4b4b917a194b4b4d4db0d6728a8fa2553d35bd63`), where the source page,
workflow, script, tests, audit-docs, state page, structure map and workflow catalog were unchanged
(only the two index READMEs gained another row). All 63 lines (51 non-blank) were read word for
word. Every path, file name, command, gate, count, state and pointer was checked against the
workflow, script, tests, audit-docs, README tables, state page, structure map and live probes. The
source page was not edited; no code or copy changed.

**Result: 2 breaks.**

**Fix status (2026-12-17, commit `af78970ba`).** Both breaks are fixed in
[`DOC_INDEX_ROWS.md`](../rules/DOC_INDEX_ROWS.md) in `af78970ba` after re-checking
`scripts/check-doc-index.ts` on fresh `origin/main` `b19c06a7a`; neither was moot, and the source
page is the only file changed by the fix. The read below is kept as written.

- **Lines 51-53 — fixed in `af78970ba`:** the rule-named scan now says external URLs are skipped,
  wildcard and `<placeholder>` skips apply only for explicit paths, and relative links are resolved
  literally.
- **Lines 54-56 — fixed in `af78970ba`:** the issue text now says the search uses
  `doc-index-check in:body`, edits the first match's body in place, and opens a `Doc index check`
  issue with the `doc-index-check` label only when label creation succeeds.

| Lines | What the page says | What the tree shows | Fix in one sentence |
| --- | --- | --- | --- |
| 51-53 | "**Rule-named pages:** scans `docs/agent/rules/*.md` outside fenced code for explicit `docs/...md` paths and relative Markdown links resolving under `docs/`; skips external URLs, wildcards and `<placeholder>` paths." | `scripts/check-doc-index.ts:245-285` uses `docsPathToken` at `:249`, whose character class excludes `*` and `<`, so explicit inline-code wildcard and placeholder paths produce no match. But `record` at `:251-262` only skips targets containing `...` or `//`, and relative Markdown links are recorded at `:278-282` after `resolveLink` (`:123-147`) without wildcard or placeholder checks. A synthetic probe of one rule with inline `docs/agent/state/*.md` and `docs/agent/state/<name>.md` plus links `[w](../state/*.md)` and `[p](../state/<name>.md)` returned no finding for the inline paths but two `missing-rule-page` findings for `docs/agent/state/*.md` and `docs/agent/state/<name>.md` (`SAMPLE.md:4` and `:5`). External URLs are skipped in `resolveLink` (`:127-135`), and fenced lines are toggled at `:269-273`. | Say wildcards and `<placeholder>` paths are skipped for explicit `docs/...md` paths while relative Markdown links are resolved literally (or add the same skip to relative Markdown links). |
| 54-56 | "The script searches open issues for the marker, edits the first match in place, and opens the issue (with the label) only when none exists." | `publishIssue` (`scripts/check-doc-index.ts:480-508`) runs `gh issue list ... --state open --search 'doc-index-check in:body' --json number --jq '.[0].number // empty'` (`:480-498`) and edits that first result's body (`:500-508`); `ISSUE_MARKER` is written into the body but is never used in the search and the matched body is never checked for it. On create, `gh label create doc-index-check --force` runs at `:510-526`, then `gh issue create` at `:527-538` adds `--label` only when `label.status === 0` (`:537`); if label creation fails, the issue still opens unlabelled (`:538-540`), and an existing match is edited only in body. The state page (`docs/agent/state/doc-index-check-2026-12-17.md:68-70`) itself records the query as `doc-index-check in:body`. | Say the script searches open issues for `doc-index-check in:body` (not the marker), edits the first match's body in place, and when none exists opens a `Doc index check` issue with the `doc-index-check` label only when label creation succeeds. |

### What matched

- Shape and index: SPDX header on lines 1-2, title on line 4, timestamp on line 6, both PART 1 and
  PART 2, 63 lines (51 non-blank). The page is indexed in the rules tables of `docs/README.md` and
  `docs/agent/README.md`; both row summaries match the page. No
  `AskKim/Misc` or `AskKim/staging` reference appears in the page; only the SPDX `AskKim` and line 62
  `AskKim/Pedigree` (the permanent home repo) appear.
- Workflow: `.github/workflows/doc-index-check.yml:22` names it `Doc Index Check`; the cron at `:26`
  is `53 9 * * *` UTC (09:53 UTC = 03:53 CST / 04:53 CDT), with `workflow_dispatch` at `:27`;
  checkout uses `ref: main` and `fetch-depth: 1` at `:45-49`; concurrency group `doc-index-check` is
  at `:29-31`; top-level `permissions: contents: read` is at `:33-34`; the job grants
  `contents: read` and `issues: write` at `:41-43`; only the default token is passed as `GH_TOKEN`
  and `GITHUB_TOKEN` at `:61-64`; the run step is `npx tsx scripts/check-doc-index.ts` at `:65`.
  The workflow writes no branch, file or pull request. `Nightly Upkeep` runs at `17 9 * * *`
  (`.github/workflows/nightly-upkeep.yml:26`), and all workflow crons are unique at 09:53.
- Commands and dry run: `package.json:98` defines `"check:doc-index": "tsx scripts/check-doc-index.ts"`.
  `npm run check:doc-index -- --dry-run` exited 0 and printed the summary plus the issue body:
  273 state pages, 153 findings pages, 47 rule files, 0 missing `docs/agent/README.md` rows, 0
  missing `docs/README.md` rows, 0 stale rows, 8 missing rule-named pages and 0 failed checks. It
  made no `gh` call and changed no repository file; findings do not set a red exit code.
- Checks and reuse: `checkAgentReadmeRows` and `checkDocsReadmeStaleRows`
  (`scripts/check-doc-index.ts:155-220`) match the current `### state/` and `### findings/` headings
  at `docs/agent/README.md:30,363`. `scripts/audit-docs.ts:185-192` builds the `index gaps` lines and
  `:325-328` prints them; `parseAuditDocsGaps` (`scripts/check-doc-index.ts:228-236`) reads the
  state/findings gap format, and `main()` runs `npm run --silent audit:docs` at `:553`.
  `verify:agent-doc-links` is the CI step at `.github/workflows/ci.yml:115` and is
  `package.json:75`.
- Rule scan and issue shape: the rule scan loops over `docs/agent/rules/*.md`, toggles fenced blocks
  at `scripts/check-doc-index.ts:269-273`, ignores external URLs in `resolveLink` (`:127-135`) and
  uses the marker, label and title constants to format the rolling issue body. The dry-run body
  starts with `<!-- doc-index-check -->` and `# Doc index check — 2026-12-17`.
- Tests and generated files: `src/domain/__tests__/docIndexCheck.test.ts` is 285 lines with six
  tests covering the clean report, missing rows in both READMEs, wrong-table placement, stale rows,
  missing rule-named pages, audit parsing and formatter output. `npm run workflows:write`
  (`package.json:29`) runs `scripts/workflow-catalog.ts --write` and writes
  `src/app/adminWorkflows.ts`; a read-only run matched the committed file and the catalog contains
  the Doc Index Check entry at `:100`. `verify:structure` (`package.json:40`) passed: the map names
  all 58 `.github/` files. All linked files exist, including the 85-line state page
  `docs/agent/state/doc-index-check-2026-12-17.md`.

### Notes (not counted as breaks)

- The live dry run reports 8 missing rule-named pages, all `docs/agent/COVERAGE_DARK_LINES.md`
  named by `docs/agent/rules/COVERAGE.md` at lines 586, 669, 822, 990, 1089, 1114, 1145 and 1288.
  The page describes the check, not a clean tree, and the check reports these as findings with exit
  0 as stated; this is not counted as a break.
- The workflow header comment lists six crons and omits newer schedules (`41 2 * * 0`,
  `27 9 * * *`, `47 8 * * *`, `23 2 * * 0`); none collides with `53 9 * * *`, so the page's "no cron
  collision" holds. The comment is not part of this rule page.
- `workflows:write` writes the generated Admin Workflows catalog `src/app/adminWorkflows.ts`, not
  `.github/README.md` or `.github/WORKFLOWS_GUIDE.md`; the page's "workflow catalog" matches the
  generated catalog and script name.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Read on branch `fresh-eyes-doc-index-rows` from fresh `origin/main` `454988c3a`
(`454988c3af5a5d5fbd0f1323551e13d5d700aaf8`) at 2026-12-17 18:19 UTC (12:19 CST), re-fetched before
editing on `4b4b917a1` (`4b4b917a194b4b4d4db0d6728a8fa2553d35bd63`), where the source page, workflow,
script, tests, audit-docs, state page, structure map and workflow catalog were unchanged. All 63
lines of `docs/agent/rules/DOC_INDEX_ROWS.md` were read; the source page was not edited. The tree
was checked directly with file reads, `nl -ba` line maps, `grep`, `git log`, `npm run check:doc-index
-- --dry-run`, a synthetic `checkRuleNamedPages` fixture, a workflow-catalog comparison and
`npm run verify:structure`. Only this findings page and the two index rows are changed.

**Commands and probes.**

| Check | Result |
| --- | --- |
| `npm run rules:load` | PASS; binding rules loaded and receipt refreshed |
| `git fetch -q origin +refs/heads/main:refs/remotes/origin/main`, `git merge --ff-only origin/main` | read tip `454988c3a`; branch-prepared tip `4b4b917a1`; cited page, workflow, script, tests, audit-docs, state page, structure map and catalog unchanged; only the two README rows changed at the later tip |
| `wc -l docs/agent/rules/DOC_INDEX_ROWS.md`; `grep -c .` | 63 lines, 51 non-blank |
| `nl -ba` on page, `.github/workflows/doc-index-check.yml`, `scripts/check-doc-index.ts`, `scripts/audit-docs.ts`, `src/domain/__tests__/docIndexCheck.test.ts`, `docs/agent/state/doc-index-check-2026-12-17.md` | page 1-63; workflow 1-65; script 1-597; audit-docs output at 185-192, 325-328; tests 1-285; state page 1-85 |
| `npm run check:doc-index -- --dry-run` | exit 0; 273 state pages, 153 findings pages, 47 rule files, 8 missing rule-named pages (all `docs/agent/COVERAGE_DARK_LINES.md` from `COVERAGE.md`); body starts `<!-- doc-index-check -->` and `# Doc index check — 2026-12-17`; no `gh` call |
| Synthetic `checkRuleNamedPages` probe in `/tmp` | one rule with inline-code wildcard/placeholder paths plus Markdown links `[w](../state/*.md)` and `[p](../state/<name>.md)` returned only the two link findings: `docs/agent/state/*.md` at line 4 and `docs/agent/state/<name>.md` at line 5 |
| `nl -ba scripts/check-doc-index.ts` issue section | `gh issue list ... --search 'doc-index-check in:body' --json number --jq '.[0].number // empty'` at `:480-498`; body edit at `:500-508`; label create at `:510-526`; `if (label.status === 0) args.push('--label', ISSUE_LABEL)` at `:537`; issue create at `:538-540` |
| `npx tsx scripts/workflow-catalog.ts` compared with `src/app/adminWorkflows.ts` | identical (`CATALOG_MATCH`); Doc Index Check entry at `src/app/adminWorkflows.ts:100` |
| `npm run verify:structure` | PASS; `.github/structure.txt` names all 58 files under `.github/`, `.github/workflows/` and `.github/instructions/` |
| `git log --format='%h %ad %s' --date=format:'%Y-%m-%d %H:%M' -- docs/agent/rules/DOC_INDEX_ROWS.md` | `14df852da` 2026-12-17 12:46 `feat(ci): add daily doc index row check workflow` |
| Path and bridge-name greps | all linked paths exist; no `AskKim/Misc` or `AskKim/staging` reference in the page; only SPDX `AskKim` and `AskKim/Pedigree` at line 62 |

**Line-by-line coverage.**

| Lines | Checked | Result |
| --- | --- | --- |
| 1-2 | SPDX copyright and license header | match |
| 4 | Page title | match |
| 6 | Last-Edited Timestamp | match |
| 8 | PART 1 heading | match |
| 10-11 | Workflow runs daily at 09:53 UTC (03:53 CST / 04:53 CDT), manual dispatch, newest `main`, never changes a file | match workflow cron, dispatch and `ref: main`; script and workflow write no repository file |
| 13-20 | Checks: state rows, findings rows, `docs/README.md` entries via `audit:docs`, stale rows, rule-named pages exist | match script/audit parsing and README headings; dry run currently reports 8 missing rule-named pages (note), check behavior matches |
| 22-25 | One rolling issue labelled `doc-index-check`, titled `Doc index check`; reports missing/stale rows and missing rule pages; clean report updates issue; no PR or push | match issue shape and format; label-on-create caveat and search-query mismatch covered by break 2 at 54-56 |
| 27-29 | Read report first; fix rows and rule lines; land through Merge Train; rolling report not a plan or claim | match issue body instructions and workflow purpose |
| 31-32 | Actions → Doc Index Check → Run workflow on `main`; local `npm run check:doc-index -- --dry-run` prints issue body and changes nothing | match workflow name, dispatch and dry-run probe |
| 34-36 | Links to script, workflow and state page exist | match; all three files exist |
| 38 | PART 2 heading | match |
| 40-41 | Workflow name, cron `53 9 * * *` UTC, after Nightly Upkeep 09:17 UTC, off hour, no cron collision, `workflow_dispatch` | match; Nightly Upkeep cron is `17 9 * * *`; 09:53 is unique |
| 42-43 | Script path, npm script `check:doc-index`, `--dry-run` without `gh` | match `package.json:98`, script lines 480-490 and dry-run path |
| 44-45 | Permissions top-level and job; default `GITHUB_TOKEN`; no branch or repository file edited | match workflow lines 33-43, 61-64 and script; only issue/label API writes |
| 46-50 | Reuse `audit:docs` index gaps for state/findings; adds README row, stale-row and rule-named checks; `verify:agent-doc-links` CI gate | match audit-docs output format, parser and CI step; break 1 qualifies one rule-scan claim at 51-53 |
| 51-53 | Rule-named scan scope, fenced code, explicit paths and relative links, external/wildcard/placeholder skips | break 1: wildcard and `<placeholder>` skips apply to explicit paths, not relative Markdown links; external URLs and fenced blocks skip correctly |
| 54-57 | Issue label/title/marker, marker search, first match edit, label on create, exit code 0 for normal findings | break 2: search uses `doc-index-check in:body` not the marker, and label is added only when label creation succeeds; marker/title formatting and exit code 0 confirmed |
| 58-61 | Tests coverage; `workflows:write`; `verify:structure` | match test file (six tests), generated admin workflow catalog and structure map PASS |
| 62-63 | Never touches prompts, scorecard, `AskKim/Pedigree`, deploy files, budgets, ceilings, gates or export/import/upload/old | match read-only script/workflow; no repository path write in code or workflow |

**Checks for this findings page.** `npm run audit:docs -- --check`,
`npm run verify:agent-doc-links` and `git diff --check` run on this branch before landing; results
are in the landing report. No source-page edit, code or copy change was made in this read.
