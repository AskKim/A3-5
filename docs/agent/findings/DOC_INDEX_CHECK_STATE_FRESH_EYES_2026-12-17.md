SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Doc index check state page fresh-eyes read — 2026-12-17

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

This is a read-only check of
[`docs/agent/state/doc-index-check-2026-12-17.md`](../state/doc-index-check-2026-12-17.md) on fresh
`origin/main` `8b643a0f4`, read at 2026-12-17 21:00 UTC. All 85 lines (71 non-blank) were read
before judging. Paths, file names, counts, commands, schedules, workflow permissions, script
behaviour, quoted wording, tests, landing files, pointers and the live rolling issue were checked
against the tree, git history, fixtures, `git archive` snapshots of the named commits and the GitHub
API. The source page was not edited; no code or copy changed. The page names no bridge repo
(`AskKim/Misc` or `AskKim/staging`): its only repo mention is the allowed `AskKim/Pedigree` path in
the "Not touched" sentence.

**Result: 4 breaks.**

**Fix status (2026-12-17, commit `e75145f59`).** All four breaks are fixed in
[`docs/agent/state/doc-index-check-2026-12-17.md`](../state/doc-index-check-2026-12-17.md) in
`e75145f59` after re-checking each break on fresh `origin/main` `e18cb4ad2`; none was moot, and the
source page is the only file changed by the fix. The read below is kept as written.

| Break | Status | What changed in the source page |
| --- | --- | --- |
| 1 — first-report counts (39-40, 80) | Fixed in `e75145f59` | Now says `bfa9ea7ef` checked 247 state pages, 123 findings pages and 43 rule files; labels 248/123/44 as the branch tree `14df852da`; proof line now says "the branch counts above". |
| 2 — changed-file list (51-59) | Fixed in `e75145f59` | Adds `KNOWLEDGE_BASE.md` (regenerated) and `docs/agent/rules/AGENT_READING_MAP.md` (size update), matching all 18 files in `14df852da`. |
| 3 — cron list (17-18) | Fixed in `e75145f59` | Adds the four current crons `41 2 * * 0`, `27 9 * * *`, `47 8 * * *`, `23 2 * * 0`; the 09:53 UTC slot still collides with none. |
| 4 — wildcard/placeholder wording (28-29) | Fixed in `e75145f59` | Matches `DOC_INDEX_ROWS.md:52-53`: fenced examples are skipped; wildcards and `<placeholder>` paths are skipped only for explicit paths; relative Markdown links resolve literally. |

| Lines | What the page says | What the tree shows | Fix in one sentence |
| --- | --- | --- | --- |
| 39-40 | "On `origin/main` `bfa9ea7ef` the read-only run checked 248 state pages, 123 findings pages and 44 rule files." | Full `git ls-tree` counts at `bfa9ea7ef` are **247 state pages, 123 findings pages, 43 rule files**. The quoted 248/123/44 are the counts of the branch tree `14df852da` after adding this state page and `DOC_INDEX_ROWS.md` (confirmed by `runCheck` on `git archive` of both trees). The live rolling issue #46 (`Doc index check`, label `doc-index-check`, marker `<!-- doc-index-check -->`) was created 2026-12-17T13:05:30Z on fresh `origin/main` `5c5a9a357` and reports **249 state, 128 findings, 45 rule files** (201 missing rows, 0 stale, 5 missing rule pages). | Give `bfa9ea7ef`'s own counts (247 state, 123 findings, 43 rule files), or label 248/123/44 as the branch-tree `14df852da` dry run, and keep the live issue's counts separate. |
| 51-59 | "Files added or changed" lists 16 files, ending with the `bo` wire entry and rebuilt `docs/agent/team/wire/INDEX.md`. | Commit `14df852da` (`feat(ci): add daily doc index row check workflow`) changed **18 files**; the list omits `KNOWLEDGE_BASE.md` (regenerated) and `docs/agent/rules/AGENT_READING_MAP.md` (size update). `git show --name-only 14df852da` names both; the `bo` wire entry at `docs/agent/team/wire/bo.md:58` records both ("regenerated `src/app/adminWorkflows.ts` and `KNOWLEDGE_BASE.md`, updated `AGENT_READING_MAP.md` sizes"). | Add `KNOWLEDGE_BASE.md` (regenerated) and `docs/agent/rules/AGENT_READING_MAP.md` (size update) to the changed-file list. |
| 17-18 | "The slot is off the hour and collides with no other cron (`17 */6`, `0 5 Mon`, `*/30`, `17 9`, `0 2 Sun`, `0 6 Mon`)." | The six listed crons were the full set at `bfa9ea7ef`, and `53 9 * * *` still collides with none. The current tree has four more crons the list omits: `41 2 * * 0` (`orphan-docs-retired-cards.yml`), `27 9 * * *` (`owner-register-digest.yml`), `47 8 * * *` (`report-failed-branches.yml`) and `23 2 * * 0` (`weekly-doc-sweep.yml`). | Add the four current crons to the list, or say the 09:53 UTC slot collides with no current cron without an incomplete list. |
| 28-29 | Every rule-named page (explicit `docs/...md` paths and relative Markdown links) must exist; "fenced examples, wildcards and placeholders are skipped." | The skip is only complete for explicit backticked `docs/...md` paths: `docsPathToken` does not match `*` or `<...>`. Relative Markdown links are resolved literally; a fixture rule with `[wild](../state/*.md)` and `[placeholder](../state/<name>.md)` produced two `missing-rule-page` findings for `docs/agent/state/*.md` and `docs/agent/state/<name>.md`. The rule page already states the nuance: `docs/agent/rules/DOC_INDEX_ROWS.md:52-53` says wildcards and `<placeholder>` paths are skipped only for explicit paths, while relative links resolve literally. | Match the rule page wording: skip fenced examples; skip wildcards and `<placeholder>` paths for explicit paths; relative links resolve literally. |

### What matched

- Shape, links and bridge names: SPDX header on lines 1-2, title/last-edited on lines 4-6, both
  PART headings, 85 lines (71 non-blank). The link to
  `../findings/OFFLOAD_CANDIDATES_2026-12-17.md` resolves and candidate 4 there is the doc index
  check (state/findings rows, daily off-hour cron, one rolling issue, no file edits). The rule-page
  link `../rules/DOC_INDEX_ROWS.md` resolves. The source state page is indexed at
  `docs/README.md:82` and `docs/agent/README.md:61`; the rule page is indexed at
  `docs/README.md:617` and `docs/agent/README.md:331`.
- Workflow and script: `.github/workflows/doc-index-check.yml` exists, is named `Doc Index Check`,
  runs cron `53 9 * * *` (09:53 UTC) plus `workflow_dispatch`, checks out `main`, has top-level
  `contents: read` and job permissions `contents: read` + `issues: write` only, and uses only
  `${{ github.token }}` in `GH_TOKEN`/`GITHUB_TOKEN`. `scripts/check-doc-index.ts`,
  `npm run check:doc-index` (`tsx scripts/check-doc-index.ts`), `--dry-run` printing the issue body
  without calling `gh`, and `--dry-run` exit 0 were verified in the script and by running
  `npm run check:doc-index -- --dry-run` (current main, 285 state / 167 findings / 47 rules).
  The four checks match `runCheck()`: state/findings table membership in `docs/agent/README.md`,
  `docs/README.md` gaps parsed from `audit:docs` `index gaps` lines limited to state/findings, stale
  rows in both READMEs, and rule-named page existence (with the wildcard/placeholder wording break
  above).
- Tests and proof: `src/domain/__tests__/docIndexCheck.test.ts` has 6 `it(...)` tests covering the
  clean rolling body, missing `docs/agent/README.md` rows and `audit:docs` gap, wrong-table
  placement, stale rows in both READMEs with file/line, rule-named pages with fenced/wildcard/
  placeholder skips, and audit parsing (missing summary and non-zero exit become `tool-error`
  findings). The `bo` wire entry at `docs/agent/team/wire/bo.md:59` lists the branch checks
  (including focused test 6/6, gates, audit, links and config), and `docs/agent/team/wire/INDEX.md`
  was rebuilt in the same commit.
- Issue reporting: `publishIssue()` matches the described flow and mirrors
  `scripts/cleanup-failed-branches.ts`: labels/marker/title constants are `doc-index-check`,
  `<!-- doc-index-check -->` and `Doc index check`; it searches open issues with
  `doc-index-check in:body`, edits the first match in place, creates the issue with the label after
  label creation, uses one formatter for clean/findings bodies, and exits 0 on normal runs or 1 on a
  failed `gh` write. The live GitHub check returned exactly one open issue with this label: #46,
  title `Doc index check`, body starting `<!-- doc-index-check -->`, created
  2026-12-17T13:05:30Z on fresh `origin/main` `5c5a9a357`.
- First-report findings that do match at `bfa9ea7ef` and `14df852da`: 201 state/findings pages
  missing `docs/agent/README.md` rows (153 state, 48 findings), 0 missing `docs/README.md` entries
  from `audit:docs`, 0 stale rows, and 5 rule references to 3 absent pages
  (`docs/agent/COVERAGE_DARK_LINES.md`, `docs/agent/SWEEP_ALREADY_RULED_OUT.md`,
  `docs/HUMAN_ACK.md`). A full `git archive` check of both trees returned those exact counts and
  named those 3 paths (5 findings: `COVERAGE_DARK_LINES` 1, `SWEEP_ALREADY_RULED_OUT` 1,
  `HUMAN_ACK.md` 3). All three paths are still absent from the current tree.
- Branch and history: `14df852da` has parent `bfa9ea7ef`, matching "cut from fresh `origin/main`
  `bfa9ea7ef`"; `91f143fc3` merges `origin/main` into `ci/doc-index-check-2026-12-17`, and queue
  merge `5c5a9a357` landed it on `main`. The named branch ref is gone now, as expected after
  landing cleanup; the history claim is accurate and not counted as a break.
- Workflow documentation rows and generated files: `.github/structure.txt` lists
  `doc-index-check.yml`; `verify:structure` exists; `src/app/adminWorkflows.ts` contains the
  workflow and `workflows:write` exists; `scripts/README.md`, `.github/README.md`,
  `.github/WORKFLOWS_GUIDE.md` and `docs/WORKFLOW_DEPLOYMENT.md` carry the workflow row/tool row.
  `verify:agent-doc-links` is the CI gate at `.github/workflows/ci.yml:115`.
- Not touched and dated drift: the 18 files changed in `14df852da` include no prompt, scorecard,
  deploy file, budget, ceiling, gate threshold, Nightly Upkeep path, `AskKim/Pedigree` path, or
  `export/`, `import/`, `upload/`, `old/` file. Current `check:doc-index -- --dry-run` reports 285
  state / 167 findings / 47 rules and 8 findings (all current `COVERAGE_DARK_LINES.md` refs in
  `COVERAGE.md`); that is later drift, not a break in the dated first-report numbers. The branch
  tree's 248/123/44 dry-run counts line up with the source's line 80 proof; only the
  `origin/main bfa9ea7ef` attribution is the break.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** State page read in full on `origin/main` `8b643a0f4` (fetched 2026-12-17 21:00 UTC;
newer `1255432b8` fetched before writing, source page unchanged). Source page untouched. Changed
files for this job: this findings page and one row in each of `docs/README.md` and
`docs/agent/README.md`.

**Evidence read.** `docs/agent/state/doc-index-check-2026-12-17.md`;
`docs/agent/findings/OFFLOAD_CANDIDATES_2026-12-17.md`;
`.github/workflows/doc-index-check.yml`; `scripts/check-doc-index.ts`;
`src/domain/__tests__/docIndexCheck.test.ts`; `docs/agent/rules/DOC_INDEX_ROWS.md`;
`scripts/cleanup-failed-branches.ts`; `scripts/audit-docs.ts`; `package.json`;
`.github/structure.txt`; `src/app/adminWorkflows.ts`; `scripts/README.md`; `.github/README.md`;
`.github/WORKFLOWS_GUIDE.md`; `docs/WORKFLOW_DEPLOYMENT.md`; `docs/agent/team/wire/bo.md`;
`docs/agent/team/wire/INDEX.md`; `docs/README.md`; `docs/agent/README.md`; git commits
`bfa9ea7ef`, `14df852da`, `91f143fc3`, `5c5a9a357`; GitHub issue #46.

**Commands and probes.**

| Check | Result |
| --- | --- |
| `git fetch -q origin +refs/heads/main:refs/remotes/origin/main`, `git merge --ff-only origin/main` | read at `8b643a0f4`; newer fetch `1255432b8` before writing |
| `wc -l`; `grep -c .` on state page | 85 lines, 71 non-blank |
| `git show -s --format='%h %P %s' 14df852da`; `git show --name-only --format='' 14df852da` | parent `bfa9ea7ef`; 18 files, including `KNOWLEDGE_BASE.md` and `docs/agent/rules/AGENT_READING_MAP.md` |
| `git ls-tree --name-only <rev> docs/agent/{state,findings,rules}/ \| grep -c '\.md$'` | `bfa9ea7ef` 247/123/43; `14df852da` 248/123/44 |
| `git archive` + `runCheck()` on `bfa9ea7ef` and `14df852da` | both: missingAgent 201 (state 153, findings 48), missingDocs 0, stale 0, missingRule 5 over 3 paths; rule paths are the 3 named in the page |
| `npm run check:doc-index -- --dry-run` (current main) | exit 0; 285 state / 167 findings / 47 rules, 8 findings (current COVERAGE_DARK_LINES refs); prints rolling issue body; no `gh` call |
| cron grep on current tree vs `bfa9ea7ef` | current 11 cron lines; four extra crons `41 2 * * 0`, `27 9 * * *`, `47 8 * * *`, `23 2 * * 0`; `53 9 * * *` collides with none |
| wildcard/placeholder fixture on `checkRuleNamedPages()` | relative links `../state/*.md` and `../state/<name>.md` produce two `missing-rule-page` findings; explicit `docs/agent/state/*.md` stays quiet |
| `grep -c '  it(' src/domain/__tests__/docIndexCheck.test.ts` | 6 |
| GitHub APIs `issues?state=open&labels=doc-index-check` and `/issues/46` | one open issue #46, label `doc-index-check`, title `Doc index check`, marker present, created 2026-12-17T13:05:30Z on `5c5a9a357`; body counts 249/128/45, 201 missing rows, 0 docs gaps, 0 stale, 5 missing rule pages |
| `git show --name-only 14df852da` forbidden-path scan | no prompt/scorecard/deploy/budget/ceiling/gate/Nightly/Pedigree/export/import/upload/old file |
| Standing checks on this findings branch | `npm run audit:docs -- --check`, `npm run verify:agent-doc-links`, `git diff --check`; results in the landing report |

**Line-by-line coverage.**

| Lines | Checked | Result |
| --- | --- | --- |
| 1-8 | SPDX, title, timestamp, PART 1 heading | match; 85 lines, 71 non-blank |
| 10-37 | Offload candidate 4, workflow, cron list, script, four checks, rolling issue, permissions, hand-run, rule link | break 3 at 17-18 (incomplete current cron list; no collision remains) and break 4 at 28-29 (skip wording only applies to explicit paths); candidate 4, workflow name/cron/dispatch/permissions, script, npm script, dry-run, issue fields and rule link match |
| 39-44 | First report counts, missing rows, stale rows, missing rule refs | break 1 at 39-40 (248/123/44 are branch counts, not `bfa9ea7ef` 247/123/43; live issue #46 differs at 249/128/45); 201 (153/48), 0 docs gaps, 0 stale, 5 refs to 3 absent pages match both snapshots |
| 46-59 | PART 2 branch, cut/merge history, files added or changed list | break 2 at 51-59 (omits `KNOWLEDGE_BASE.md` and `docs/agent/rules/AGENT_READING_MAP.md` from the 18 changed files); branch cut/merge history matches commits; rest of file list matches |
| 61-72 | Reuse boundary, `publishIssue()` mirror, issue search/label/title/marker, dry-run, exit codes | match code and cleanup script; live issue #46 confirms one rolling issue; break 4's code nuance sits in `checkRuleNamedPages()` |
| 74-82 | Tests, proof, branch checks in `bo` wire entry | 6 tests cover all listed cases; `bo.md:58-59` has files and checks; line 80 branch dry-run counts match branch tree `14df852da`; break 1 explains the base-tip attribution |
| 84-85 | Not-touched list | commit `14df852da` touches no listed forbidden file or path |

**Checks for this findings page.** `npm run audit:docs -- --check`,
`npm run verify:agent-doc-links` and `git diff --check` run on this branch before landing; results
are in the landing report. Only this findings page and the two README rows were added; the source
state page was not edited.
