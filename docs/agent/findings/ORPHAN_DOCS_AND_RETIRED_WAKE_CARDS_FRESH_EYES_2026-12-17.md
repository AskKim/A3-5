SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Orphan docs and retired wake cards fresh-eyes read — 2026-12-17

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

This is a read-only check of
[`docs/agent/rules/ORPHAN_DOCS_AND_RETIRED_WAKE_CARDS.md`](../rules/ORPHAN_DOCS_AND_RETIRED_WAKE_CARDS.md)
on fresh `origin/main` `52b31f096` (`52b31f09610cb0956305ae652eb408d69e25a1ac`), fetched
2026-12-17. I first read it at `09626c136` and re-fetched before editing; the source page,
workflow, script, tests, state page, sibling schedules and referenced findings were unchanged
(only `docs/agent/team/wire/chats.md` gained chat rows among the cited files). All 51 lines (43
non-blank) were read word for word. Every path, file name, workflow schedule, permission, gate,
state, quoted wording and pointer was checked against the workflow, script, tests, state page,
sibling workflows, indexes and a live `--dry-run` probe. The source page was not edited; no code
or copy changed. The page names no bridge repository, so the current public bridge repo name
`AskKim/staging` is not involved; its only AskKim text is the SPDX line.

**Result: 3 breaks.**

**Fix status (2026-12-17, commit `6c1315373`).** All three breaks are fixed in
[`ORPHAN_DOCS_AND_RETIRED_WAKE_CARDS.md`](../rules/ORPHAN_DOCS_AND_RETIRED_WAKE_CARDS.md) in
`6c1315373` after re-checking the cron line, script lines and source wording on fresh
`origin/main` `a600be17a`; none was moot, and the source page is the only file changed by the fix.
The read below is kept as written.

- **Lines 30-31 — fixed in `6c1315373`:** the page now says `cleanup-failed-branches.yml` runs at
  minute 17 every six hours (00:17, 06:17, 12:17 and 18:17 UTC), written from the cron line
  `.github/workflows/cleanup-failed-branches.yml:31` (`"17 */6 * * *"`).
- **Lines 42-43 — fixed in `6c1315373`:** live labels are now described as derived from both the
  `(chat: ...)` heading labels and `- Chat:` labels in `docs/agent/team/wire/chats.md` and the
  `label` field of `docs/plans/claims/*.json`; nothing is hardcoded.
- **Lines 47-48 — fixed in `6c1315373`:** the rolling issue text now says the lookup searches open
  issue bodies for `orphan-docs-retired-cards`, edits the first match in place, and opens a new
  issue only when no open issue matches that search.

**Open pointer for Kim or Bea (not fixed here).** The orphan workflow header comment
(`.github/workflows/orphan-docs-retired-cards.yml:13`) and the state page
(`docs/agent/state/orphan-docs-retired-cards-2026-12-17.md:19`) still say the failed-branch cleanup
runs at "02:17 every six hours". The actual cron at
`.github/workflows/cleanup-failed-branches.yml:31` is `"17 */6 * * *"` (00:17, 06:17, 12:17 and
18:17 UTC). Both files were left unchanged as the work order asked; Kim or Bea should correct
those comments or approve a workflow edit.

**Fix status (2026-12-18, commit `17a68d333`).** Bea approved the correction at 13:02. Commit
`17a68d333` changes the two workflow header comments
(`.github/workflows/orphan-docs-retired-cards.yml:13` and `.github/workflows/weekly-doc-sweep.yml:13`)
and the state page (`docs/agent/state/orphan-docs-retired-cards-2026-12-17.md:19`) to say the
failed-branch cleanup runs at minute 17 every six hours (00:17, 06:17, 12:17, 18:17 UTC), matching
`.github/workflows/cleanup-failed-branches.yml:31` (`"17 */6 * * *"`). It also sets the state page's
Last-Edited Timestamp to 2026-12-18. The read and its 3 breaks are unchanged.

| Lines | What the page says | What the tree shows | Fix in one sentence |
| --- | --- | --- | --- |
| 30-31 | "The slot does not collide with `repo-ops.yml` (Sunday 02:00), `weekly-doc-sweep.yml` (Sunday 02:23), `cleanup-failed-branches.yml` (02:17 every six hours), `security-audit.yml` (Monday 06:00) or `codeql.yml` (Monday 05:00)." | `.github/workflows/cleanup-failed-branches.yml:31` has cron `"17 */6 * * *"`, which runs at minute 17 of hours 00, 06, 12 and 18 UTC — 00:17, 06:17, 12:17 and 18:17 UTC — not at 02:17. The orphan workflow header comment (`.github/workflows/orphan-docs-retired-cards.yml:13`) and the state page (`docs/agent/state/orphan-docs-retired-cards-2026-12-17.md:19`) repeat "02:17 every six hours", but the cleanup workflow's cron is the schedule GitHub uses. The other four times match their workflows: `repo-ops.yml:16` is `"0 2 * * 0"`, `weekly-doc-sweep.yml:21` is `"23 2 * * 0"`, `security-audit.yml:13` is `"0 6 * * 1"` and `codeql.yml:25` is `"0 5 * * 1"`. The orphan slot at Sunday 02:41 UTC is still clear of all actual cleanup times. | Say `cleanup-failed-branches.yml` runs at minute 17 every six hours (00:17, 06:17, 12:17 and 18:17 UTC), not at 02:17. |
| 42-43 | "Live labels are derived from `- Chat:` labels in `docs/agent/team/wire/chats.md` and the `label` field of `docs/plans/claims/*.json`; nothing is hardcoded." | `deriveLiveChatLabels` (`scripts/orphan-docs-retired-cards.ts:233-256`) reads `- Chat:` lines with `/^\s*-\s*Chat:\s*(.+?)\s*$/gm` at `:236-239`, then also reads parenthetical labels with `/\(chat:\s*([^)]+?)\s*\)/g` from the same `chats.md` at `:240-243`; it reads each `docs/plans/claims/*.json` `label` field at `:244-254`. All are lowercased. `docs/agent/team/wire/chats.md:19` says each entry carries its label in the heading `— chats (chat: <label>)` and on its own `- Chat: <label>` line. The fresh file has 96 `- Chat:` lines and 97 `(chat:` matches (one is the line 19 example), and the fresh dry run reports 70 live chat labels. | Say live labels are derived from both the `(chat: ...)` heading labels and `- Chat:` labels in `docs/agent/team/wire/chats.md` and the `label` field of `docs/plans/claims/*.json`; nothing is hardcoded. |
| 47-48 | "Rolling issue: label `orphan-docs-retired-cards`, marker `<!-- orphan-docs-retired-cards -->`. An open issue with the marker is edited in place; a new one is opened only when none is open." | `publishRollingIssueBody` (`scripts/orphan-docs-retired-cards.ts:436-511`) runs `gh issue list --repo … --state open --search "orphan-docs-retired-cards in:body" --json number --jq ".[0].number // empty"` at `:448-466`, takes the first result at `:467`, and edits that issue's body at `:468-480`; it never uses `ISSUE_MARKER` (`:45`) in the search and never checks the matched body for it. Any open issue whose body contains the label text matches, even without the marker or the label. The marker is written at the start of the report (`formatOrphanDocsReport`, `:325`) and the new issue is opened only when the search returns no match, with `--title ISSUE_TITLE --label ISSUE_LABEL` after `gh label create` (`:481-507`). | Say the lookup searches open issue bodies for `orphan-docs-retired-cards`, edits the first match, and opens a new issue only when no open issue matches that search; or change the lookup to filter on the marker or the label. |

### What matched

- Shape and indexes: SPDX header on lines 1-2, title on line 4, timestamp on line 6, both PART
  headings on lines 8 and 26, 51 lines (43 non-blank). The page has rows in `docs/README.md:62`
  and `docs/agent/README.md:320`; both summaries match the page. Its two Markdown links open
  `docs/agent/rules/WEEKLY_DOC_SWEEP.md` (line 23, 45 lines) and
  `docs/agent/findings/DOC_REACHABILITY_2026-12-16.md` (line 24, 116 lines); the state link on
  line 51 opens `docs/agent/state/orphan-docs-retired-cards-2026-12-17.md` (80 lines). No bridge
  repository is named; the only AskKim text is the SPDX line.
- Workflow and schedules: `.github/workflows/orphan-docs-retired-cards.yml` exists, is named
  `Orphan Docs and Retired Wake Cards` (line 17), runs on cron `"41 2 * * 0"` (line 21, Sunday
  02:41 UTC) and `workflow_dispatch` (line 22), with concurrency group
  `orphan-docs-retired-cards` and `cancel-in-progress: false` (lines 24-26). It checks out `ref:
  main` with `fetch-depth: 1` (lines 40-44), sets up Node from `.nvmrc`, installs with
  `npm ci --no-audit --no-fund`, and runs `npx tsx scripts/orphan-docs-retired-cards.ts` (line
  60). Sibling crons match except the cleanup time covered by break 1; the 02:41 slot does not
  collide with any of them.
- Permissions and read-only behavior: top-level `contents: read` is at lines 28-29; the `report`
  job adds `issues: write` alongside `contents: read` at lines 36-38. The run step sets
  `GH_TOKEN` and `GITHUB_TOKEN` from `${{ github.token }}` and `REPO` from
  `${{ github.repository }}` (lines 56-59); there is no `secrets.*` use. The script only reads
  tracked files and calls `gh label create` and `gh issue list/edit/create`; its report file is
  under `os.tmpdir()` (`scripts/orphan-docs-retired-cards.ts:443-445`). No workflow or script
  step pushes, writes a branch or opens a pull request.
- Script and dry run: `scripts/orphan-docs-retired-cards.ts` exists (597 lines). A local
  `npx tsx scripts/orphan-docs-retired-cards.ts --dry-run` on fresh `52b31f096` exited 0 and
  printed `Done — 8 finding(s)` with 592 tracked `docs/**/*.md` pages scanned, 7 orphan pages,
  1 retired wake card and 70 live chat labels. It printed the issue body starting with
  `<!-- orphan-docs-retired-cards -->` and `Base: fresh main at 52b31f096…`, then
  `Dry run complete; nothing was edited and the rolling issue was not changed.` The dry run
  sets no publisher (`:550`), and normal runs set exit code 0 in `main()` (`:569`) and in the
  top-level catch (`:589`).
- Orphan rule: `INDEX_FILES` (`scripts/orphan-docs-retired-cards.ts:50-54`) is exactly
  `docs/README.md`, `docs/agent/README.md` and `docs/agent/MEMORY_JOGGER.md`. `linksIn`
  (`:160-177`) toggles fenced blocks at `:165-168`, removes inline code spans at `:170`, and
  skips `!` image matches at `:171-172`; `resolveLink` (`:180-197`) resolves relative links and
  ignores external or site-root targets. `indexMentionedPages` (`:215-230`) checks links and
  path-like `.md` tokens in the three index files. `scanOrphanDocsAndRetiredCards` (`:283-319`)
  restricts pages to tracked `docs/**/*.md`, excludes self-links, and lists pages with neither an
  inbound link nor an index mention with the stated reason. `scripts/verify-agent-doc-links.ts`
  uses the same fence toggle and inline-code removal (`:81-97`), and
  `docs/agent/findings/DOC_REACHABILITY_2026-12-16.md` lines 23 and 51 describe the same
  fence/inline-code and non-image link method.
- Retired-card rule: `WAKE_DIR` and the fixed-file exclusion for `README.md` and `TEMPLATE.md`
  are at `scripts/orphan-docs-retired-cards.ts:57-58`; `findRetiredWakeCards` (`:259-280`) scans
  direct `.md` children only, takes the heading label with `/^# Wake card — (.+)$/m` at `:270`,
  falls back to the file stem at `:271`, and compares case-insensitively at `:272`. The current
  card `docs/agent/team/wake/c4912ab.md` starts with `# Wake card — c4912ab`. Break 2 covers the
  missing `(chat: ...)` live-label source.
- Rolling issue and tests: label `orphan-docs-retired-cards`, marker
  `<!-- orphan-docs-retired-cards -->` and title `Orphan docs and retired wake cards` are the
  constants at `scripts/orphan-docs-retired-cards.ts:45-47`; the report starts with the marker
  at `:325`, and a clean run puts `Clean result: no orphan docs pages and no retired wake cards`
  in the body. A normal run publishes every time and a dry run skips publishing (`:550-551`);
  findings keep exit code 0. Break 3 covers the lookup mismatch. The test file
  `src/domain/__tests__/orphanDocsRetiredCards.test.ts` exists (244 lines, six tests) and covers
  fence/code/image links, orphans, retired and live cards, live labels from wire and claims,
  report text, clean result and dry-run no-publish.

### Notes (not counted as breaks)

- The live dry run reports 7 orphan pages and 1 retired wake card on fresh `52b31f096` (8
  findings total). The page describes the rule, not a clean tree, and it states that findings
  keep exit code 0; the probe confirmed that. Not a break.
- The same wrong "02:17 every six hours" cleanup time also appears in the orphan workflow header
  comment (`.github/workflows/orphan-docs-retired-cards.yml:13`) and the state page
  (`docs/agent/state/orphan-docs-retired-cards-2026-12-17.md:19`). This read changed no workflow,
  state or source page; an agent should fix those comments separately, or Kim or Bea should
  approve a workflow edit.
- `docs/agent/rules/ORPHAN_DOCS_AND_RETIRED_WAKE_CARDS.md` has one commit, `c9b2a026b`
  (2026-12-17 13:03, `ci(orphan-docs-retired-cards): add weekly orphan docs and retired wake
  card job`); its timestamp matches that date.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Read on branch `fresh-eyes-orphan-docs`; first read at fresh `origin/main` `09626c136`
(`09626c136963278b5237675287cce66b5a431391`), re-fetched before editing at
`52b31f096` (`52b31f09610cb0956305ae652eb408d69e25a1ac`) at 2026-12-17 19:08 UTC (13:08 CST).
The source page, workflow, script, tests, state page, sibling schedules, `verify-agent-doc-links`
and `DOC_REACHABILITY_2026-12-16.md` were unchanged between the two tips; only
`docs/agent/team/wire/chats.md` gained rows among the cited files. All 51 lines of
`docs/agent/rules/ORPHAN_DOCS_AND_RETIRED_WAKE_CARDS.md` were read; the source page was not
edited. Only this findings page and the two index rows are changed.

**Evidence read.**

- `docs/agent/rules/ORPHAN_DOCS_AND_RETIRED_WAKE_CARDS.md` (51 lines, 43 non-blank).
- `.github/workflows/orphan-docs-retired-cards.yml` (60 lines),
  `cleanup-failed-branches.yml`, `repo-ops.yml`, `weekly-doc-sweep.yml`, `security-audit.yml`,
  `codeql.yml`.
- `scripts/orphan-docs-retired-cards.ts` (597 lines), `scripts/verify-agent-doc-links.ts`.
- `src/domain/__tests__/orphanDocsRetiredCards.test.ts` (244 lines),
  `docs/agent/state/orphan-docs-retired-cards-2026-12-17.md` (80 lines),
  `docs/agent/findings/DOC_REACHABILITY_2026-12-16.md` (116 lines),
  `docs/agent/rules/WEEKLY_DOC_SWEEP.md` (45 lines), `docs/agent/team/wire/chats.md`,
  `docs/plans/claims/workorder-android-sign-in-return.json`, `docs/README.md`,
  `docs/agent/README.md`, `docs/agent/MEMORY_JOGGER.md`.

**Commands and probes.**

| Check | Result |
| --- | --- |
| `npm run rules:load` | PASS; binding rules loaded and receipt refreshed |
| `git fetch -q origin +refs/heads/main:refs/remotes/origin/main`, `git merge --ff-only origin/main` | first read `09626c136`; branch-prepared fresh tip `52b31f096`; cited files unchanged except `docs/agent/team/wire/chats.md` |
| `wc -l docs/agent/rules/ORPHAN_DOCS_AND_RETIRED_WAKE_CARDS.md`; `grep -c .` | 51 lines, 43 non-blank |
| `nl -ba` on page, workflow, script, tests, state page, sibling workflows | page 1-51; workflow 1-60; script 1-597; tests 1-244; state page 1-80; cleanup cron at `.github/workflows/cleanup-failed-branches.yml:31`; workflow permissions at `:28-38`, env at `:56-59`, run at `:60` |
| `npx tsx scripts/orphan-docs-retired-cards.ts --dry-run` | exit 0; 592 docs pages, 7 orphans, 1 retired card, 8 findings, 70 live labels; body starts `<!-- orphan-docs-retired-cards -->`; dry-run message printed; no `gh` call |
| `grep -cE '^\s*-\s*Chat:' docs/agent/team/wire/chats.md`; `grep -cE '\(chat:' docs/agent/team/wire/chats.md` | 96 bullet labels and 97 parenthetical matches (one is the line 19 example) |
| `grep -n "ISSUE_MARKER\|ISSUE_LABEL\|ISSUE_TITLE" scripts/orphan-docs-retired-cards.ts` | constants at `:45-47`; marker written in report at `:325`; search uses `ISSUE_LABEL` at `:458`; create uses both at `:486` and `:500` |
| `git log -1 --format='%h %ad %s' -- docs/agent/rules/ORPHAN_DOCS_AND_RETIRED_WAKE_CARDS.md` | `c9b2a026b` 2026-12-17 13:03 `ci(orphan-docs-retired-cards): add weekly orphan docs and retired wake card job` |
| Bridge-name grep on the page | only line 1 `AskKim`; no `AskKim/Misc` or `AskKim/staging` reference |
| Standing checks on this findings branch | `npm run audit:docs -- --check`, `npm run verify:agent-doc-links`, `git diff --check`; results are in the landing report |

**Line-by-line coverage.**

| Lines | Checked | Result |
| --- | --- | --- |
| 1-2 | SPDX header | match |
| 4, 6 | Title and Last-Edited Timestamp | match |
| 8 | PART 1 heading | match |
| 10-14 | Weekly Sunday 02:41 UTC run; two scans on fresh `main`; rolling issue; no file edit, push or PR | match workflow cron/checkout/script; live-label source detail is break 2 at 42-43; rolling lookup detail is break 3 at 47-48 |
| 16-19 | Issue label; findings name path and reason; clean result updates same issue; read-only | match issue body format, clean text and script/workflow read-only behavior; lookup wording covered by break 3 |
| 21-24 | Advice on findings; Merge Train; links to sweep rule and reachability findings | match; both linked files exist |
| 28-32 | Workflow name, cron, dispatch, sibling schedule times | break 1: cleanup cron is 00:17/06:17/12:17/18:17 UTC, not 02:17; rest match |
| 33-34 | Script path; `--dry-run` prints issue text without changing the issue | match; local dry run exited 0 and printed report |
| 35-39 | Orphan rule; three index files; fence/code skip; links to sibling method pages | match `linksIn`, `resolveLink`, `indexMentionedPages`, `scanOrphanDocsAndRetiredCards`, `verify-agent-doc-links` and reachability method |
| 40-43 | Wake-card rule; README/TEMPLATE excluded; heading or stem label; live-label sources | break 2: live labels also include `(chat: ...)` heading labels; rest match |
| 44-46 | Permissions; default token; no secrets; no push, branch or PR | match workflow lines 28-38, 56-59 and script |
| 47-49 | Rolling label/marker; marker lookup; every run updates; exit 0 on findings | break 3: lookup searches `orphan-docs-retired-cards in:body`, not the marker; marker/label/report, update and exit 0 match |
| 50 | Test file path | match; 244 lines, six tests |
| 51 | State page link | match; file exists (80 lines) and link resolves |

**Checks for this findings page.** `npm run audit:docs -- --check`,
`npm run verify:agent-doc-links` and `git diff --check` run on this branch before landing; results
are in the landing report. The read changed no source page, code, workflow or copy; only this
findings page and the two README rows were added.
