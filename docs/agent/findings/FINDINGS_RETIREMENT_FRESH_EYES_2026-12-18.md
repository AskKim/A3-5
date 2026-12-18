SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Fresh-eyes read — findings retirement landing, 2026-12-18

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

This is a read-only check of
[`docs/agent/state/findings-retirement-landed-2026-12-18.md`](../state/findings-retirement-landed-2026-12-18.md)
on fresh `origin/main` `629ddbf38`
(`629ddbf38f4bf43052c65ed8286b7bc25c076c7d`), fetched 2026-12-18. I checked the counts,
the 151 deleted files, the 9 skipped register-cited files and their exact register rows and
lines, the 7 REFERENCE files, the 28 KEEP files, the 5 NEEDS files, the post-sweep findings
files, the README removals, the 98 inbound link changes, the plan and decision pointers, the
commit ancestry claim and the `tools`/checks lines against the tree, git history, the staging
sweep report and the three second-pass pages. No state page, findings file, README or source
file was edited in this read.

**Result: 4 breaks.**

**Fix status (2026-12-18, fix round on fresh `origin/main` `02547f6cb`, commit `7d463f99b`).** All 4 breaks are fixed in [`docs/agent/state/findings-retirement-landed-2026-12-18.md`](../state/findings-retirement-landed-2026-12-18.md): the left-on-main count is now 58 at landing merge `397263987` with the 59 folder-count cause, the later `HOME_CONTENT_ORDER_1` file and the REFERENCE move noted (52 at `629ddbf38`, 57 at this fix read); the landing-time post-sweep count is now 9 with the REFERENCE move to `docs/agent/state/` and fresh-main counts noted; the Basis now says 5 KEEP/NEEDS/post-sweep files and 1 skipped file were edited in place by the link sweep; and **Files touched** now names `docs/agent/team/wire/chats.md`. Both README rows for this findings page now say the same true facts. The old wire entry is left as written history; a new wire entry notes this fix. The read below is kept as written and the break count stays 4.

| Line | What it says | What is true | Proof |
| --- | --- | --- | --- |
| 22 | `Findings files left on main after this landing` is 59. | The landing merge `397263987` left 58 Markdown findings files (49 judged-kept + 9 post-sweep), plus 75 screenshot PNGs in 3 folders. The 59 came from `ls docs/agent/findings` counting the 3 screenshot folders as files: at basis `f54f1cbd9` 56 remaining Markdown files + 3 folders = 59 entries. Fresh tip `629ddbf38` has 52 Markdown findings files: after the landing, `HOME_CONTENT_ORDER_1_2026-12-18.md` landed in `0abbd824b` (making 59 on `0a8749e7d`), then the separate REFERENCE job moved the 7 REFERENCE pages to `docs/agent/state/` in `cdffc3346`. | `git ls-tree -r --name-only 397263987 docs/agent/findings` gives 58 `.md` and 75 `.png` = 133 paths; `7055c9420` before deletion is 209 `.md`; `f54f1cbd9` is 207 `.md` + 3 folders; `0a8749e7d` is 59 `.md`; `629ddbf38` is 52 `.md`; `git log --diff-filter=A -- docs/agent/findings/HOME_CONTENT_ORDER_1_2026-12-18.md` gives `0abbd824b`; `cdffc3346` (`docs(state): move 7 REFERENCE findings pages to state`) is in main's history. |
| 68 | `the 10 findings files added after the sweep` (and that they were not touched). | At the landing there were 9 files added after the sweep base `c71eb2497`: 7 were already present at basis `f54f1cbd9` (207 `.md` − 200 `.md`), and 2 more landed on main before the merge (`FINDINGS_NEEDS_FRESH_EYES_2026-12-18.md`, `TIMINGS_RULE_FRESH_EYES_2026-12-18.md`), giving 49 judged-kept + 9 = 58 on `397263987`. The 10th, `HOME_CONTENT_ORDER_1_2026-12-18.md`, came after the landing. The page's 10 came from `ls` at `f54f1cbd9`: 207 Markdown files + 3 screenshot folders = 210 entries, minus the report's 200 = 10. Fresh tip does have 10 post-sweep files, but only because of the later file, not this landing. | `git ls-tree -r --name-only c71eb2497 docs/agent/findings` has 200 `.md`; `f54f1cbd9` has 207; `397263987` has 58 = 28 KEEP + 5 NEEDS + 7 REFERENCE + 9 skipped + 9 post-sweep; `0a8749e7d` has 59 with `HOME_CONTENT_ORDER_1_2026-12-18.md`; `629ddbf38` has 52 after the 7 REFERENCE files moved out, and 10 post-sweep files remain. |
| 68 | The 5 NEEDS files, the 28 KEEP files and the 10 post-sweep findings files `were not judged by this job and were not touched`. | They were not judged or deleted, but 5 of those files were edited in place by the landing's inbound-link sweep: 3 KEEP (`KEEPER_WALK_ANIMAL_RECORD_2026-12-15.md`, `KEEPER_WALK_BACKUP_RESTORE_COLD_STORE_2026-12-15.md`, `KEEPER_WALK_IMPORT_EXPORT_FLOWS_2026-12-14.md`), 1 NEEDS (`ADMIN_QUICK_ADD_1_WALK_2026-12-18.md`) and 1 post-sweep (`NETWORK_BACK_AFTER_QUEUE_CLOUD_WALK_FRESH_EYES_2026-12-18.md`). The skipped `NETWORK_BACK_AFTER_QUEUE_CLOUD_WALK_2026-12-17.md` was also edited. Each edit replaces a link to a deleted findings file with plain text naming the carrier. This also contradicts line 72, which lists remaining findings pages among the 72 pages changed. | `git diff --name-status 7055c9420 ceb6d35e1 -- docs/agent/findings` shows 6 `M` files and 151 `D` files; the `M` diffs show only the `— retired 2026-12-18;` link replacements; all 6 files exist on fresh main. |
| 63 | `Files touched` lists this page, both READMEs, 72 other Markdown pages, the plan, the decisions file and the 151 deleted findings files. | The landing also changed `docs/agent/team/wire/chats.md`, where it added the 15:05 CST wire entry (the `Did:` line is at current line 40). The landing diff has 229 files: 228 named in the page plus `docs/agent/team/wire/chats.md`. | `git diff --name-status 7055c9420 ceb6d35e1` has 229 entries; `git diff 7055c9420 ceb6d35e1 -- docs/agent/team/wire/chats.md` adds the entry; `git diff --name-only 7055c9420 ceb6d35e1` has no other unlisted file. |

**What matched.** All 151 claims of deletion are true: the 151 listed names are exactly the
151 findings files deleted in `ea885b4aa`, and none exists on fresh `629ddbf38`. All 160
confirmed files (151 deleted + 9 skipped) existed at basis `f54f1cbd9`. The 9 skipped files
exist and are still cited by `src/domain/humanAttentionRegister.ts` at the exact lines and
row ids the page gives (342; 435–511; 543–639; 656–784; 802; 823, 827; 870, 874; 891, 895;
1146). Their README rows and links are present in both READMEs before and after the landing.
The 7 REFERENCE files were left in place at the landing for the separate move job and now
live in `docs/agent/state/` after that job ran (`cdffc3346`, `75f022e4f`); the state page's
"waits on the separate move job" was true at the landing and that job has since landed. The
28 KEEP, 5 NEEDS and 10 post-sweep files exist; the current findings directory has 52
Markdown files = 42 judged-kept (28 KEEP + 5 NEEDS + 9 skipped) + 10 post-sweep. One
automated scan found 0 Markdown links to any deleted findings file on fresh main. The README
count holds as rows: `docs/README.md` lost 145 table rows + 11 findings bullet rows = 156
findings rows covering 150 files (6 files had both a table and a bullet row), its one
secondary `BREED_SPELLING` link was changed to plain text, and `docs/agent/README.md` lost
151 table rows, for 307 README rows in total. The link count holds: 97 replacement
occurrences across 72 other Markdown pages, plus 1 in `docs/README.md` = 98. Plan row 12 of
`docs/plans/workorder-network-gain-loss-1.yaml` still names
`docs/agent/state/network-gain-loss-1-2026-12-17.md`; decision
`2026-12-12-sample-legs-predate-the-show-record` still has
`"where": "src/domain/sampleData.ts"`; the breed-alias decision
`2026-12-14-breed-alias-warns-on-the-form-first` still names the retired findings page and
`docs/agent/state/fix-f10-4-breed-default.md` in `why`. No source, test, screenshot or
register file is in the landing diff, the three second-pass pages were untouched, and the
landing page has README rows in both READMEs. No line ref, commit hash or README row it
names is stale: `f54f1cbd9` is in main's history, and the 138 distinct non-ancestor commit
hashes found in the 151 deleted pages at `f54f1cbd9` all occur on lines recorded as `failed-*`
or pull-request branch tips, inside 8 pages as the page says.

**Not re-checked from the repo.** The sweep's RETIRE/CARRIED judgments themselves were not
re-judged; only the 130 + 17 and second-pass counts were checked against the staging report
and the three second-pass pages. The landing's PASS lines for `audit:docs --check`,
`verify:agent-doc-links`, `verify:gates` and `git diff --check` were not re-run on
`397263987` in this read.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Fresh `origin/main` `629ddbf38`
(`629ddbf38f4bf43052c65ed8286b7bc25c076c7d`) on 2026-12-18, after
`git fetch origin main && git merge --ff-only origin/main`. The state page was read with
`nl -ba`; it has not changed since `ea885b4aa`, so its line numbers 22, 63 and 68 are stable
on fresh main. Counts used `git ls-tree -r --name-only` at `c71eb2497`, `f54f1cbd9`,
`7055c9420`, `397263987`, `0a8749e7d` and `629ddbf38`; diffs used `7055c9420..ceb6d35e1`
(the branch before the landing merge) and `397263987`; the register scan used
`origin/main:src/domain/humanAttentionRegister.ts`; the sweep counts came from the staging
report `AskKim/staging` `staging/findings-retirement-sweep-2026-12-18/REPORT.md` fetched on
2026-12-18 (200 files at `c71eb2497`, RETIRE 130, CARRIED 17, REFERENCE 7, NEEDS 5,
CHECK 41). Landing history: `ea885b4aa` (`docs(findings): retire 151 confirmed findings
files`), merge with main `ceb6d35e1`, landing merge `397263987` (2026-12-18 21:45:01 UTC;
first parent `d1b19b7c0`, second parent `ceb6d35e1`). `0abbd824b` (2026-12-18 21:30:03 UTC)
added `HOME_CONTENT_ORDER_1_2026-12-18.md`; it is not in `397263987` (it merged to main in
`0a8749e7d`, 2026-12-18 21:56:36 UTC). `cdffc3346` (2026-12-18 22:10:23 UTC,
`docs(state): move 7 REFERENCE findings pages to state`) moved the 7 REFERENCE files; the
fresh tip `629ddbf38` merges its follow-up `75f022e4f`.

### Break 1 — wrong "left on main after this landing" count (page line 22)

The landing merge `397263987` has 58 `.md` files under `docs/agent/findings` and 75 `.png`
files in 3 screenshot folders (`hidden-module-surface-sweep-2026-12-15`,
`ics-auto-add-csv-roundtrip-2026-12-17`, `settings-device-setup-2026-12-15`), 133 paths in
all. The 58 are 49 judged-kept (28 KEEP + 5 NEEDS + 7 REFERENCE + 9 skipped) + 9 post-sweep.
`0a8749e7d` later had 59 `.md` files after `HOME_CONTENT_ORDER_1_2026-12-18.md` landed. On
fresh `629ddbf38` there are 52 `.md` files: 42 judged-kept (28 KEEP + 5 NEEDS + 9 skipped)
+ 10 post-sweep; the 7 REFERENCE pages now live under `docs/agent/state/`.

The 59 in the page is a directory-entry count at the basis: `f54f1cbd9` has 207 `.md` files
and the 3 folders (210 entries); deleting 151 findings leaves 56 `.md` + 3 folders = 59
entries. So 59 is not the number of findings files left on main after this landing; that
number is 58 at the merge (52 on fresh tip after the later HOME file and the separate
REFERENCE move).

### Break 2 — wrong landing-time "10 findings files added after the sweep" count (page line 68)

The sweep report counts 200 files (`200 .md`) at `c71eb2497`. The counts by commit are:

| Commit | `.md` findings | Added after sweep | Role |
| --- | ---: | ---: | --- |
| `c71eb2497` | 200 | 0 | sweep base |
| `f54f1cbd9` | 207 | 7 | page basis |
| `7055c9420` | 209 | 9 | main merged by the landing branch |
| `397263987` | 58 | 9 | landing merge (49 judged-kept + 9) |
| `0a8749e7d` | 59 | 10 | fresh tip before the REFERENCE move (+ `HOME_CONTENT_ORDER_1`) |
| `629ddbf38` | 52 | 10 | fresh tip after the 7 REFERENCE files moved to `state/` |

The 9 files added after the sweep at landing are:
`CI_DEPLOY_DEDUP_FRESH_EYES_2026-12-18.md`,
`COVERAGE_BACKLOG_ANIMALPHOTOGALLERY_FRESH_EYES_2026-12-18.md`,
`COVERAGE_WEAK_SPOTS_FRESH_EYES_2026-12-18.md`,
`FINDINGS_NEEDS_FRESH_EYES_2026-12-18.md`,
`LANDING_NEXT_THREE_FRESH_EYES_2026-12-18.md`,
`MERGE_TRAIN_TIMING_FRESH_EYES_2026-12-18.md`,
`NETWORK_BACK_AFTER_QUEUE_CLOUD_WALK_FRESH_EYES_2026-12-18.md`,
`TIMINGS_RULE_FRESH_EYES_2026-12-18.md` and
`WINDOWS_INSTALLER_BUILD_AUDIT_FRESH_EYES_2026-12-18.md`. The 10th on fresh tip is
`HOME_CONTENT_ORDER_1_2026-12-18.md` from `0abbd824b`, after this landing. The page's 10
came from counting the 3 screenshot folders: `ls` at `f54f1cbd9` gives 207 `.md` + 3 folders
= 210 entries, and 210 − 200 = 10. A fresh-tip count of 10 is true only because of that later
file and does not describe the landing; one of the 9 landing-time post-sweep files was also
touched (Break 3).

### Break 3 — false "not touched" claim for KEEP, NEEDS and post-sweep findings (page line 68)

`git diff --name-status 7055c9420 ceb6d35e1 -- docs/agent/findings` shows 6 modified existing
findings pages (and 151 deletions). Five of the 6 are in the groups the page says were not
touched:

- KEEP: `KEEPER_WALK_ANIMAL_RECORD_2026-12-15.md` (`IMPORT_RECEIPT_WORDS.md` link changed),
  `KEEPER_WALK_BACKUP_RESTORE_COLD_STORE_2026-12-15.md` (`ANIMAL_FIELDS_WITH_NO_SCREEN_2026-12-15.md`
  link changed), `KEEPER_WALK_IMPORT_EXPORT_FLOWS_2026-12-14.md` (`RESTORE_ONTO_A_WORKSPACE.md`
  and `DURABILITY_KILL_POINTS.md` links changed).
- NEEDS: `ADMIN_QUICK_ADD_1_WALK_2026-12-18.md` (`ADMIN_QUICK_ADD_1_2026-12-18.md` link
  changed).
- Post-sweep: `NETWORK_BACK_AFTER_QUEUE_CLOUD_WALK_FRESH_EYES_2026-12-18.md` (a link to
  `NETWORK_BACK_AFTER_QUEUE_2026-12-17.md` changed).

The sixth is the skipped `NETWORK_BACK_AFTER_QUEUE_CLOUD_WALK_2026-12-17.md` (link to
`NETWORK_BACK_AFTER_QUEUE_2026-12-17.md` changed). Each diff is only a replaced link turned
into plain text naming the carrier with `— retired 2026-12-18;`. The files were not judged
or deleted, but `were not ... touched` is false. Line 72 already says remaining findings
pages are among the 72 other Markdown pages whose inbound links were replaced. All 6 files
still exist on fresh `629ddbf38`.

### Break 4 — incomplete `Files touched` list (page line 63)

The landing diff `7055c9420..ceb6d35e1` has 229 paths: 151 deletions, 1 addition (this state
page), and 77 modifications. The modifications are the two READMEs, 72 other Markdown pages
with link replacements, `docs/plans/workorder-network-gain-loss-1.yaml`,
`docs/decisions/decisions.json`, and `docs/agent/team/wire/chats.md`. The `Files touched`
list names all of these except `docs/agent/team/wire/chats.md`. Its diff adds the landing
wire entry:

```text
### 2026-12-18 15:05 CST — chats (chat: freebuff/5aef3b0d2bf27b75b94672dd)

- Did: Findings retirement landing on fresh origin/main f54f1cbd9: confirmed 160 ...
```

On fresh `629ddbf38` that entry's `Did:` line is `docs/agent/team/wire/chats.md:40` (it
moved down as newer wire entries were added). The list has 228 paths;
`docs/agent/team/wire/chats.md` is the missing 229th.

### Other claims checked (match)

- **Deletion and kept files.** All 151 names in the page match the 151 findings files
  deleted in `ea885b4aa`; `git ls-tree` at `f54f1cbd9` contains all 160 confirmed files
  (151 + 9 skipped), and fresh `629ddbf38` has none of the 151 deleted names. On fresh main
  the 28 KEEP, 5 NEEDS, 9 skipped and 10 post-sweep files exist under `docs/agent/findings`
  (52 `.md` total with the 7 REFERENCE pages now in `docs/agent/state/`).
- **REFERENCE move.** The page's "7 REFERENCE files left in place (separate move job)" was
  true for the landing; `cdffc3346` and follow-up `75f022e4f` later moved all 7 to
  `docs/agent/state/` with the same file names, and all 7 exist there on fresh `629ddbf38`.
  This is the separate job the page names, not a break in the landing record.
- **Register guard.** `origin/main:src/domain/humanAttentionRegister.ts` still cites all 9
  skipped files at the exact page lines: `IPHONE_UPDATE_PAGE_NOT_FOUND_2026-12-17.md:342`;
  `KEEPER_WALK_SHOWS_AWARDS_AND_LEGS_2026-12-15.md:435,450,465,481,496,511`;
  `KEEPER_WALK_HERD_2026-12-15.md:543,559,575,591,607,623,639`;
  `KEEPER_WALK_REPORTS_ECONOMICS_2026-12-15.md:656,678,700,722,743,762,784`;
  `QR_HANDOFF_2026-12-16.md:802`; `DOCS_MOVE_INVENTORY_2026-12-17.md:823,827`;
  `NETWORK_BACK_AFTER_QUEUE_CLOUD_WALK_2026-12-17.md:870,874`;
  `OFFLINE_SWITCH_BUILD_UPDATE_2026-12-17.md:891,895`;
  `CALENDAR_BRED_DUE_2026-12-17.md:1146`. The landing diff does not touch the register.
  All 9 skipped files keep their README links in both READMEs before and after the landing.
- **README rows.** `docs/README.md` removed 145 table rows + 11 findings bullet rows = 156
  rows covering 150 unique files (6 targets appear in both a table row and a bullet row) and
  changed one secondary `BREED_SPELLING_F10-4.md` bullet line to plain text; raw diff is 157
  `-` lines and 2 `+` lines (the added landing row and the changed bullet). The 11 bullet
  rows plus 145 table rows cover 150 files, and adding the `BREED_SPELLING` secondary target
  gives 151 deleted files. `docs/agent/README.md` removed 151 table rows and added the
  landing row. Both READMEs have a row for this state page.
- **Inbound links.** The added `— retired 2026-12-18;` phrase occurs 97 times across 72
  non-README Markdown pages and once in `docs/README.md`, 98 in total. A fresh-tree scan of
  Markdown link destinations found 0 links to any of the 151 deleted names.
- **Carrier pointers.** `docs/plans/workorder-network-gain-loss-1.yaml:12` names
  `docs/agent/state/network-gain-loss-1-2026-12-17.md`; decision
  `2026-12-12-sample-legs-predate-the-show-record` has `"where": "src/domain/sampleData.ts"`;
  decision `2026-12-14-breed-alias-warns-on-the-form-first` `why` names the retired
  `BREED_SPELLING_F10-4.md` and `docs/agent/state/fix-f10-4-breed-default.md`. The four
  named plan files exist, and `docs/decisions/decisions.json` and the register exist. The
  three second-pass pages are untouched in the landing diff.
- **Commit ancestry.** Extracting all hex tokens that resolve to commits from the 151
  deleted pages at `f54f1cbd9` gives 1,306 commit-hash occurrences, 138 distinct
  non-ancestors of `origin/main`. Every non-ancestor occurrence is on a line with a
  `failed-*` or `pull/` marker, in exactly 8 deleted pages. `f54f1cbd9` is an ancestor of
  `origin/main`.
- **No source, test, screenshot or register change.** `git diff --name-status 7055c9420
  ceb6d35e1` has only `docs/` paths; no `.png` path and no `src/domain/humanAttentionRegister.ts`
  path; the 151 deletions are all `.md` findings files.

### Not re-checked from the repo

- The sweep verdicts for the 151 deleted files and the second-pass verdicts were not
  re-judged; only the report counts (130 + 17 on 200 files at `c71eb2497`) and the three
  second-pass results (batch 1 = 3, batch 2 = 7, batch 3 = 3; 28 KEEP, 5 NEEDS) were checked.
- The landing job's PASS lines for `audit:docs --check`, `verify:agent-doc-links`,
  `verify:gates` and `git diff --check` on `397263987` were not re-run here; the checks in
  this read run only on the fresh tree with this page added.
- Whether `f54f1cbd9` was the very latest `origin/main` at the instant of the sweep is not
  reconstructed; it is in main's history and the sweep report's 200 files at `c71eb2497`
  matches `git ls-tree`.
