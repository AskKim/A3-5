SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Fresh-eyes read — findings reference moves state page, 2026-12-18

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

This is a read-only check of
[`docs/agent/state/findings-reference-moves-2026-12-18.md`](../state/findings-reference-moves-2026-12-18.md)
(all 52 lines) on fresh `origin/main` `9de75d811`
(`9de75d81195472d473ab0968c9e294798b27d8f5`), fetched 2026-12-18. I checked the 7 old and new
paths, the older state data dictionary draft and the accepted findings dictionary, every commit
the page cites, the counts at the move and at the tip, the own links inside the moved pages, the
11 inbound-link pages, the decision strings, the README edits, both README rows and the wire
entry against the tree and git history. No state page, findings file, rule page, code file,
plan or README row was edited in this read.

**Result: 8 breaks.**

**Fix status (2026-12-18, fix round on fresh `origin/main` `b517e2b49`, commit `72527439b`).** All 8 breaks are fixed in [`docs/agent/state/findings-reference-moves-2026-12-18.md`](../state/findings-reference-moves-2026-12-18.md): the move is now attributed to `cdffc3346` (parent `be33c34c0`), merged in `c6f81b037`; the old state draft figures are 1020 lines / 6 flags at `2da6df9dd` and 1028 / 7 after `bef7417ba`; the code and plan line now says `cdffc3346` did not change them and follow-up `75f022e4f` changed `docs/plans/handoff-v4-engine-extraction.yaml` and 3 source comments (`scripts/measure.ts:120`, `src/components/AnimalPhotoGallery.tsx:78`, `src/domain/__tests__/ddRestore1.test.ts:6`), with workflows not edited and the 4 rule pages path-token only; the dictionary move now names `cdffc3346` (old state draft replaced, findings copy deleted) and move commits `cdffc3346` / `75f022e4f` with merges `c6f81b037` / `629ddbf38`; `docs/README.md` now says 6 table rows (5 moved pages + accepted dictionary) with `ONE_OWNER_STORE` a bullet; rule pointer refs are `START_AS_A_NEW_ASSISTANT.md:130` and `START_FAST.md:79` at `b517e2b49`; counts are now 51 / 394 at `cdffc3346` and 63 / 400 at `b517e2b49`; and the old 18:47 CST wire entry is left as written history while a new wire entry notes this fix. Both README findings rows now note this fix round; the break count stays 8 and the read below is kept as written.

| # | Lines | What it says | What is true | Proof |
| --- | --- | --- | --- | --- |
| 1 | 10 | All 7 pages `now live in docs/agent/state/` with the same file name on fresh `origin/main` `be33c34c0`. | At `be33c34c0` only the old state `DATA_DICTIONARY_2026-12-16.md` draft is in `state/`; the other 6 pages are still in `docs/agent/findings/` and absent from `state/`. The move is the child commit `cdffc3346` (parent `be33c34c0`), merged to main in `c6f81b037`. On fresh tip `9de75d811` all 7 exist in `state/` and none in `findings/`. | `git cat-file -e` at `be33c34c0` and `9de75d811`; `git show -s --format='%P' cdffc3346`; `git merge-base --is-ancestor cdffc3346 c6f81b037`. |
| 2 | 24 | The old state draft was `added in 2da6df9dd (1028 lines, 7 orphan fields flagged)`. | `2da6df9dd` created the draft at 1,020 lines with 6 `None found — see flags` rows. It became 1,028 lines with 7 flagged rows at `be33c34c0`, after the `bef7417ba` refresh (schema v18). The 1,028 / 7 figures are pre-move figures, not add-commit figures. | `git show 2da6df9dd:docs/agent/state/DATA_DICTIONARY_2026-12-16.md \| wc -l` (1020) and `grep -c 'None found — see flags'` (6); same at `bef7417ba` and `be33c34c0` gives 1028 and 7. |
| 3 | 30, 52 | `Code, workflows and plans: not edited.` and `Not changed: ... code, workflows and plans.` | Follow-up commit `75f022e4f` changed `docs/plans/handoff-v4-engine-extraction.yaml` (2 lines) and 3 source files: `scripts/measure.ts:120`, `src/components/AnimalPhotoGallery.tsx:78` and `src/domain/__tests__/ddRestore1.test.ts:6`. The page's own line 36 says the follow-up fixed those files. Four rule pages also got a path-token edit in `cdffc3346` (`MEASURING.md`, `START_AS_A_NEW_ASSISTANT.md`, `START_FAST.md`, `ARCHITECTURE_PASS.md`). Workflows were not edited. | `git show --name-only --format='' 75f022e4f`; `git show --stat cdffc3346`; `git show --name-status be33c34c0 cdffc3346`. |
| 4 | 42 | The old `state/` draft `was removed (git rm, commit 2da6df9dd)` and the findings copy moved into `state/DATA_DICTIONARY_2026-12-16.md` in commits `a963f38af`, `f75ac7fdc`, `714e9727c`, `c2bf73b88`. | `2da6df9dd` added that file (`create mode`, 1,020 lines); it did not remove it. The old draft was replaced in `cdffc3346`, where `docs/agent/state/DATA_DICTIONARY_2026-12-16.md` is modified and `docs/agent/findings/DATA_DICTIONARY_2026-12-16.md` is deleted (no `git rm` in `2da6df9dd`). The four 2026-12-16 commits wrote the findings dictionary (1,000 to 1,057 lines); they are not the move. The actual move commits are `cdffc3346` and follow-up `75f022e4f`, landed by merges `c6f81b037` and `629ddbf38`; the page names neither. | `git show --stat --summary 2da6df9dd`; `git show --stat --summary cdffc3346`; `git show -s --format='%P' cdffc3346 75f022e4f c6f81b037 629ddbf38`; `git show <commit>:docs/agent/findings/DATA_DICTIONARY_2026-12-16.md \| wc -l` for each cited commit. |
| 5 | 46 | `docs/README.md` `changed the 7 table rows (6 moved pages + the accepted dictionary) to agent/state/`. | Only 6 table rows changed to `agent/state/`: 5 moved pages (`EVANS_XPEDX_FORMAT`, `DEVICE_CLOCK_AND_ZONE`, `MEMORY_MAP`, `SITE_FIELD_GUIDE`, `V4_ENGINE_SHAPE_SURVEY`) and the accepted dictionary. `ONE_OWNER_STORE` was a findings bullet before and after, never a table row. The 7 added / 7 removed table lines include the new record row and the removed old duplicate state dictionary row, not 7 re-pathed rows. | `git show cdffc3346 -- docs/README.md` (table rows); `git show be33c34c0:docs/README.md \| grep -n ONE_OWNER_STORE` (line 662, bullet); `grep -n ONE_OWNER_STORE docs/README.md` (line 542, bullet). |
| 6 | 48 | The rule pointers are at `START_AS_A_NEW_ASSISTANT.md:126` and `START_FAST.md:77`. | On fresh tip `9de75d811` the `docs/agent/state/MEMORY_MAP.md` lines are at `START_AS_A_NEW_ASSISTANT.md:130` and `START_FAST.md:79`. Lines 126 and 77 hold other text (a RECAP rule line and `read its summary only and query the rest.`). The refs were right at `cdffc3346` and `75f022e4f`; later main edits shifted both files. `MEASURING.md:163` is still right. | `git show 9de75d811:... \| sed -n '126p'` / `grep -n MEMORY_MAP` and `sed -n '77p'` / `grep -n MEMORY_MAP`; same at `cdffc3346`; `git log --oneline cdffc3346..9de75d811 -- docs/agent/rules/START_AS_A_NEW_ASSISTANT.md docs/agent/rules/START_FAST.md`. |
| 7 | 50 | `docs/agent/findings/` has 51 Markdown files after the move; `docs/agent/state/` has 394. | On fresh tip `9de75d811` `docs/agent/findings/` has 59 `.md` files and `docs/agent/state/` has 400 `.md` files. 51 and 394 were true at `cdffc3346`: since then 8 findings pages and 6 state pages landed (plus one state screenshot `.png`). The 58-before and 387-before figures hold at `be33c34c0`, and 51 = 58 − 7 holds at `cdffc3346`. | `git ls-tree -r --name-only <commit> docs/agent/findings \| grep -c '\.md$'` and the same for `docs/agent/state` at `be33c34c0` (58 / 387), `cdffc3346` (51 / 394), `75f022e4f` (52 / 395) and `9de75d811` (59 / 400); `git diff --name-status cdffc3346 9de75d811 -- docs/agent/findings docs/agent/state`. |
| 8 | wire `chats.md:130-132` | The 15:59 CST wire entry says `No other findings file, rule text, code, workflow or plan changed` and `Do not repeat: ... docs/plans/handoff-v4-engine-extraction.yaml line 17 and a comment in src/domain/__tests__/ddRestore1.test.ts still name the old findings dictionary/survey path, left as is because plans and code were not edited.` | At fresh tip `9de75d811`, follow-up `75f022e4f` has changed the plan and 3 code files, and the cited lines now use `docs/agent/state/...` paths: `handoff-v4-engine-extraction.yaml:17`, `ddRestore1.test.ts:6`, `AnimalPhotoGallery.tsx:78` and `scripts/measure.ts:120`. No follow-up wire entry was added (`75f022e4f` does not touch the wire), so the old entry's status and leftover claim are stale. | `git show --name-only --format='' 75f022e4f`; `sed -n '17p' docs/plans/handoff-v4-engine-extraction.yaml`; `sed -n '6p' src/domain/__tests__/ddRestore1.test.ts`; `sed -n '78p' src/components/AnimalPhotoGallery.tsx`; `sed -n '120p' scripts/measure.ts`; `nl -ba docs/agent/team/wire/chats.md \| sed -n '128,133p'`. |

**What matched.** All 7 old paths and all 7 new paths in the table are exact: at `be33c34c0`
all 7 existed in `docs/agent/findings/` (none had been deleted), and on fresh tip `9de75d811`
all 7 exist in `docs/agent/state/` and their old findings paths are gone. The 6 plain renames
have no content change (`EVANS_XPEDX_FORMAT`, `ONE_OWNER_STORE`, `MEMORY_MAP`,
`SITE_FIELD_GUIDE`, `V4_ENGINE_SHAPE_SURVEY`) except `DEVICE_CLOCK_AND_ZONE.md`, whose 3 link
lines changed (2 to `update-check-stale-2026-12-15.md`, 1 to `device-words-and-memo-2026-12-15.md`),
and the findings dictionary copy differs from `state/DATA_DICTIONARY_2026-12-16.md` only in the
one `dd-restore-1-2026-12-16.md` link line. Those local links and the kept
`../memory-map/RESTORE_RETAINERS.md` and `../rules/BROWSER_EVIDENCE.md` links resolve; the
state dictionary has 1,057 lines, 628 field rows (704 table lines minus 38 header/separator
pairs) and 24 browser-store table rows. The 11 inbound-link pages and their link counts match
the PART 2 list (including the local links in `herd-list-search-keystroke.md` and
`dd-restore-1-2026-12-16.md`); the decision diff has 9 `where` and 1 `why` change, and at the
tip `decisions.json` has 0 old and 10 `docs/agent/state/DATA_DICTIONARY_2026-12-16.md` strings.
Both README rows for the state page exist and match its subject (`docs/README.md:36` table row,
`docs/README.md:540` bullet, `docs/agent/README.md:37` table row); `docs/agent/README.md` edit
description matches (record row plus 6 moved rows at the top of the state table, 7 findings
rows removed, dictionary description replaced, `dd-restore-1` row updated), and the data
dictionary's two README rows became one state row. The follow-up lines on the page
(`handoff-v4-engine-extraction.yaml:17`, `ddRestore1.test.ts:6`,
`AnimalPhotoGallery.tsx:78`, `scripts/measure.ts:120`) and `MEASURING.md:163` are exact on the
tip, and `75f022e4f` changed only the state page, that plan and 3 source comments. Old findings
path strings remain only in historical records (older state pages, `LANDED.md`, ask files and
wire files from other authors, plus this record's own move table).

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Fresh `origin/main` `9de75d81195472d473ab0968c9e294798b27d8f5` on 2026-12-18, after
`git fetch origin main && git checkout -B ... origin/main`. The state page is 52 lines and has
not changed since `75f022e4f`; its line numbers are stable on the tip. Move history:
`be33c34c0` (2026-12-18T21:45:08Z) is the parent of `cdffc3346` (2026-12-18T22:10:00Z,
`docs(state): move 7 REFERENCE findings pages to state`), which landed on main through
`c6f81b037` (2026-12-18T22:17:41Z, Merge `queue-1797632204842-287b30f`). Follow-up `75f022e4f`
(2026-12-18T22:32:25Z, parent `c6f81b037`) landed through `629ddbf38` (2026-12-18T22:33:10Z,
parents `c6f81b037` and `75f022e4f`). The page names none of those four commits. Checked with
`git ls-tree`, `git show`, `git diff`, `git cat-file`, `git merge-base` and line reads; the
page's four named checks ran on the fresh tip with this page and both README rows added.

### Break 1 — wrong `be33c34c0` basis for "now live in state" (page line 10; tip `9de75d811`)

At `be33c34c0`, `git cat-file -e` shows 6 of the 7 pages still in `docs/agent/findings/` and
not in `docs/agent/state/`: only the old state `DATA_DICTIONARY_2026-12-16.md` draft exists
under `state/`. `cdffc3346` has parent `be33c34c0` and is the commit that moves all 7; it is an
ancestor of `c6f81b037`. On fresh tip `9de75d811` all 7 new paths exist and none of the old
paths exists.

### Break 2 — wrong add-time figures for the old dictionary draft (page line 24; tip `9de75d811`)

At `2da6df9dd` (`Add the job 29 data dictionary page for every stored field`) the new
`docs/agent/state/DATA_DICTIONARY_2026-12-16.md` is 1,020 lines and has 6
`None found — see flags` rows. At `bef7417ba` (`Merge origin/main into job-29-data-dictionary
and refresh the dictionary to schema v18`) and at `be33c34c0` it is 1,028 lines with 7 flagged
rows. So `added in 2da6df9dd (1028 lines, 7 orphan fields flagged)` attributes the pre-move
size and flag count to the add commit.

### Break 3 — false "code, workflows and plans: not edited" / "Not changed: ... code ... plans" (page lines 30, 52; tip `9de75d811`)

`git show --name-only --format='' 75f022e4f` lists:

```text
docs/agent/state/findings-reference-moves-2026-12-18.md
docs/plans/handoff-v4-engine-extraction.yaml
scripts/measure.ts
src/components/AnimalPhotoGallery.tsx
src/domain/__tests__/ddRestore1.test.ts
```

The plan and 3 code files were edited by the follow-up job the page itself records at line 36.
`cdffc3346` also changed 4 rule pages (`rules/ARCHITECTURE_PASS.md`, `rules/MEASURING.md`,
`rules/START_AS_A_NEW_ASSISTANT.md`, `rules/START_FAST.md`), path token only, as line 48 says.
Workflows were not edited in either commit.

### Break 4 — wrong commit for the old draft removal and the dictionary move (page line 42; tip `9de75d811`)

`git show --stat --summary 2da6df9dd` has `create mode 100644
docs/agent/state/DATA_DICTIONARY_2026-12-16.md`, 1,020 lines; there is no removal or `git rm`.
`git show --summary --format='' cdffc3346` deletes `docs/agent/findings/DATA_DICTIONARY_2026-12-16.md`
and modifies `docs/agent/state/DATA_DICTIONARY_2026-12-16.md` (replacing the old draft). The
four 2026-12-16 commits `a963f38af`, `f75ac7fdc`, `714e9727c` and `c2bf73b88` all touch the
dictionary while it lives under `docs/agent/findings/` (lines 1,000 at `a963f38af`, 1,057 from
`f75ac7fdc` onward). The move commits are `cdffc3346` and `75f022e4f`, landed by `c6f81b037`
and `629ddbf38`; none is named on the page.

### Break 5 — extra README table row (page line 46; tip `9de75d811`)

`docs/README.md` re-paths 6 table rows to `./agent/state/`: `EVANS_XPEDX_FORMAT`,
`DEVICE_CLOCK_AND_ZONE`, `MEMORY_MAP`, `SITE_FIELD_GUIDE`, `V4_ENGINE_SHAPE_SURVEY` and
`DATA_DICTIONARY_2026-12-16`. `ONE_OWNER_STORE` is a findings bullet before the move
(`be33c34c0:docs/README.md:662`) and a state bullet after it (`docs/README.md:542`), never a
table row. The diff's 7 added and 7 removed table lines include the new record row and the
removed old duplicate state dictionary row.

### Break 6 — stale rule-pointer line refs (page line 48; tip `9de75d811`)

`git show 9de75d811:docs/agent/rules/START_AS_A_NEW_ASSISTANT.md | grep -n MEMORY_MAP` gives
line 130; line 126 is a RECAP rule line. `git show
9de75d811:docs/agent/rules/START_FAST.md | grep -n MEMORY_MAP` gives line 79; line 77 is
`read its summary only and query the rest.` Both refs were 126 and 77 at `cdffc3346` and
`75f022e4f`; later main edits shifted them. `MEASURING.md:163` still holds the path token.
The three cited path tokens themselves are `docs/agent/state/MEMORY_MAP.md` as claimed.

### Break 7 — stale directory counts at the tip (page line 50; tip `9de75d811`)

| Commit | `findings/*.md` | `state/*.md` | Role |
| --- | ---: | ---: | --- |
| `be33c34c0` | 58 | 387 | before the move |
| `cdffc3346` | 51 | 394 | move commit (page figures) |
| `75f022e4f` | 52 | 395 | follow-up |
| `9de75d811` | 59 | 400 | fresh tip |

Since `cdffc3346`, 8 findings pages landed (`FINDINGS_KEEP_HOMES_FRESH_EYES_2026-12-18.md`,
`FINDINGS_RETIREMENT_FRESH_EYES_2026-12-18.md`, `FINDINGS_SECOND_PASS_1_FRESH_EYES_2026-12-18.md`,
`FINDINGS_SECOND_PASS_2_FRESH_EYES_2026-12-18.md`, `HOME_CONTENT_ORDER_1_2026-12-18.md`,
`KEEPER_CHUNK_BUDGET_REUSE_FRESH_EYES_2026-12-18.md`, `TAP_AND_CONTRAST_PHONE_FIX_2026-12-18.md`
and `TIMINGS_FRESH_EYES_2026-12-18.md`) and 6 state pages (`calendar-empty-state-1-2026-12-18.md`,
`empty-states-and-errors-2026-12-18.md`, `home-content-order-1-2026-12-18.md`,
`new-guidance-pages-wired-2026-12-18.md`, `one-thing-two-names-2026-12-18.md` and
`tap-and-contrast-phone-2026-12-18.md`). The page's 51 / 394 describe `cdffc3346`, not the tip.

### Break 8 — stale wire entry repeats the false no-code/plan claim (wire `chats.md:130-132`; tip `9de75d811`)

The 15:59 CST entry (`docs/agent/team/wire/chats.md:128-133`) says no other findings file, rule
text, code, workflow or plan changed, and its `Do not repeat` line says
`docs/plans/handoff-v4-engine-extraction.yaml:17` and the comment in
`src/domain/__tests__/ddRestore1.test.ts` still name the old findings paths because plans and
code were not edited. At tip, `75f022e4f` changed the plan and 3 code files, and all four of
those file lines now name `docs/agent/state/...` paths (`AnimalPhotoGallery.tsx:78` and
`scripts/measure.ts:120` were also changed beyond the two the wire names). `75f022e4f` does not
touch the wire, so no later entry corrects the claim.

### Other claims checked (match)

- **Old and new paths.** All 7 old findings paths existed at `be33c34c0`; all 7 new state paths
  exist at `9de75d811`; none of the 7 old paths exists at the tip. The 6 other moved files are
  byte-identical to their findings copies; `DEVICE_CLOCK_AND_ZONE.md` changed only 3 link lines
  (2 to `update-check-stale-2026-12-15.md` at lines 17 and 133, 1 to
  `device-words-and-memo-2026-12-15.md` at line 24); the state dictionary copy differs from the
  findings copy only at line 108 (`dd-restore-1-2026-12-16.md` link). All link targets exist.
- **Dictionary contents.** The accepted state dictionary is 1,057 lines; its main field table
  has 628 data rows (704 `|` lines in lines 162–1026 minus 38 header/separator pairs), and the
  browser-storage appendix has 24 data rows, matching the 628 + 24 figures on the page.
- **Inbound links and decisions.** The 11 pages are exactly the files changed by the link sweep
  (plus the two READMEs): `TAG_READINESS_2026-12-14.md` (2), `V3_TAG.md` (2), `memory-map/README.md`
  (2), `state/herd-list-search-keystroke.md` (1 local), `state/dd-restore-1-2026-12-16.md`
  (1 local plus path text), `rules/ARCHITECTURE_PASS.md` (1), `team/STATE_OF_PLAY.md` (2 using
  `../state/EVANS_XPEDX_FORMAT.md`), `fixtures/import-samples/README.md` (1), and the path-token
  edits in `rules/MEASURING.md`, `rules/START_AS_A_NEW_ASSISTANT.md` and `rules/START_FAST.md`.
  `decisions.json` changed 9 `where` fields and 1 `why` sentence (10 strings); 0 old and 10 new
  strings at the tip.
- **README rows and edits.** The state-page rows are `docs/README.md:36`,
  `docs/README.md:540` and `docs/agent/README.md:37`, and their text matches the page's subject.
  `docs/agent/README.md` matches the PART 2 description: 7 added rows (record plus 6 moved) at
  the top of the state table, the dictionary row description replaced, 7 findings rows removed,
  the `dd-restore-1` row pointed at the state dictionary. `docs/README.md` matches except
  Break 5: record row in "Read this first", 6 findings bullets moved to the top of the state
  list, record bullet added, old duplicate state dictionary row removed, two dictionary rows
  became one state row.
- **Follow-up refs.** `docs/plans/handoff-v4-engine-extraction.yaml:17`,
  `src/domain/__tests__/ddRestore1.test.ts:6`, `src/components/AnimalPhotoGallery.tsx:78` and
  `scripts/measure.ts:120` all name `docs/agent/state/...` paths on the tip; `75f022e4f` changed
  those files and the state page only.
- **Left-open old path text.** Old findings path strings remain only in historical records:
  older state pages (`decision-rows-close-open-2026-12-16.md`,
  `decision-rows-supersede-2026-12-15.md`, `device-words-and-memo-2026-12-15.md`,
  `docs-start-fast-2026-12-15.md`, `pedigree-htm-reader-remove-2026-12-15.md`,
  `update-check-stale-2026-12-15.md`), `docs/agent/team/LANDED.md`,
  `docs/agent/team/ask/bea.md`, `docs/agent/team/ask/bo.md`, `docs/agent/team/wire/bea.md`,
  `docs/agent/team/wire/bo.md`, and this record's own move table.

### Not re-checked

- Casey's sweep report in `AskKim/staging`
  (`staging/findings-retirement-sweep-2026-12-18/REPORT.md`, section REFERENCE) is not in this
  repo; the page's description of it was not re-read.
- The moved pages' own historical measurements and reports were not re-judged; only their
  paths, byte-level diffs and links were checked.
- The page's four checks were not re-run at `cdffc3346`; they ran on the fresh tip with this
  page and both README rows added.
