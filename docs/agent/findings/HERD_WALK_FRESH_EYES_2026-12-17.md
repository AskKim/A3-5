SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Herd walk state page fresh-eyes read — 2026-12-17

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

This is a read-only check of
[`docs/agent/state/herd-walk-2026-12-15.md`](../state/herd-walk-2026-12-15.md) on fresh
`origin/main` `e41316a4c` (`e41316a4cb1c965b891a69f40ad99053527460ef`), fetched on 2026-12-17.
All 91 lines (78 non-blank; 6,056 bytes) were read in one pass; no part was skipped. Every path,
name, count, commit, fix, open finding, register row, screenshot and scope claim was checked against
the current tree, git history, landing merge `c446ccea3`, the 38 screenshots, the existing README
rows and the outbound `bo` wire entry. The reusable fresh-eyes shape in `AskKim/buffy`
`agent/IDLE_WORK_SHAPES.md` was read (123 lines, 13,510 bytes). The source page was not edited;
docs only. No code, copy, gate, script, test or workflow file changed.

**Result: 5 breaks.**

| Lines | What the page says | What the tree shows | Fix in one sentence |
| --- | --- | --- | --- |
| 26-27 | The open bulk-delete finding says "the toast says an animal is \"gone for good\" while its named stub stays listed in Archived". | Commit `c0243aa70` (2026-12-16, ancestor of current main) changed the delete wording. Current `describeDeletedAnimals` in `src/hooks/workspaceStore/useAnimalsCrud.ts` returns `<names> moved to Archived. Restore to Active Herd brings ... cleared details ...`; `gone for good` is no longer in that file. The confirm step still offers only `Confirm Delete (N)` and `Cancel` (`HerdBulkActionBar.tsx:140-153`), and `buildAnimalStub` still leaves the record stub in Archived, so the rest of the finding stays open. | Say the delete toast wording was later fixed in `c0243aa70`; keep the confirm warning and the record stub as open. |
| 50-51, 65-73, 75-79, 90-91 | "Landing state is in the `bo` wire entry"; "In flight: landing through the Merge Train from `freebuff/63a7bba1870a84040050725e`"; "Next exact step: `npm run land` through the Merge Train, then confirm the landed tip on `origin/main`." | The branch landed on 2026-12-15 in merge `c446ccea3` (2026-12-15T16:39:32Z; parents `22b9eda72` and `cbcf5b6d1`) through queue `queue-1797352516126-cbcf5b6`; code commit `36f508d20` and tip `cbcf5b6d1` are ancestors of current main `e41316a4c`. The remote `freebuff/63a7bba1870a84040050725e` and queue refs are gone. The `bo` wire entry at `docs/agent/team/wire/bo.md:657-660` and later entries still say "Landing through the Merge Train" and have no landed note. | Record the landed merge and queue, say only the seven owner rows wait, set Next exact step to none, and point at the landed state. |
| 62-63 | "wrote the findings page, this state page, six owner register rows in `src/domain/humanAttentionRegister.ts`". | Commit `74e757e7b` adds seven `id: 'decision-herd-...'` rows, and current `src/domain/humanAttentionRegister.ts:531-639` still holds those seven rows, the same seven IDs named on lines 34 and 75-78. | Change "six" to "seven". |
| 74 | "Code commit `36f508d20`; docs commits `74e757e7b`, `12ce73726`, `8fe880bbb`." | Three later documentation commits on the same branch before landing also changed the findings page, state page, wire files and `KNOWLEDGE_BASE.md`: `723c9162e`, `7f3c0cfd7` and `cbcf5b6d1`. All are ancestors of `c446ccea3` and current main; the source page's own last change is `cbcf5b6d1`. | Add `723c9162e`, `7f3c0cfd7` and `cbcf5b6d1` to the docs-commit list. |
| 80-89 | Files touched lists the code files, `KNOWLEDGE_BASE.md`, the findings and state pages, 38 PNGs, `docs/README.md` and `src/domain/humanAttentionRegister.ts`; it does not list wire files. | The job's commits (`12ce73726`, `8fe880bbb`, `723c9162e`, `7f3c0cfd7`, `cbcf5b6d1`) also changed `docs/agent/team/wire/bo.md` and `docs/agent/team/wire/INDEX.md`; landing merge `c446ccea3` carries both (`bo.md` +36 lines, `INDEX.md` 1 line changed). The Files touched list omits both while Done says a `bo` wire entry was written. | Add `docs/agent/team/wire/bo.md` and `docs/agent/team/wire/INDEX.md` to Files touched and note the rebuilt wire index. |

### What matched

- **Shape and history:** SPDX header, title, `Last-Edited Timestamp: 2026-12-15`, both PART
  headings, 91 lines (78 non-blank, 6,056 bytes), blob
  `203d66e826a50e69ca3430d0761a3e69fa79b134`. The source page was created in `74e757e7b`
  (2026-12-15T14:53:41Z) and last changed in `cbcf5b6d1` (2026-12-15T16:32:26Z); its five
  commits are `74e757e7b`, `8fe880bbb`, `723c9162e`, `7f3c0cfd7` and `cbcf5b6d1`. Code commit
  `36f508d20` has parent `0b773c8b7`, matching the stated base. No plan file names this walk.
- **Three fixed copy-truth claims:** commit `36f508d20` changes `HerdScreen.tsx`,
  `HerdBulkActionBar.tsx`, `HerdListCard.tsx`, three tests and `KNOWLEDGE_BASE.md`. It adds
  `archivedOnlyCount` and `${archivedOnlyCount} archived` to the Active hint, changes the empty
  Archived sentence to `No rabbit has been archived yet. Retired, archived, sold and deceased
  records show here.`, and changes `Tick Sheet (12)` to `Tick Sheet (up to 12)`. Current code
  still holds all three changes, and the tests at `herdRegistry.render.test.tsx`,
  `herdScreenBulkAndFilters.render.test.tsx` and `herdBulkActionBar.test.tsx` assert the new copy.
- **Fixed-copy screenshots:** visual reads of `390-20`, `1280-20`, `390-21` and `1280-21` show
  the fixed empty Archived sentence, `Active hides 1 retired, 1 archived.`, and
  `Tick Sheet (up to 12)`. Older screenshots `390-02`, `390-04` and `390-09` show the old
  sentence, old hint (`Active hides 1 retired, 1 cull-pending, 1 sold, 1 deceased.`) and old
  `Tick Sheet (12)` label. `390-08` shows the Archived scope, and `390-15` shows the 55-rabbit
  list.
- **Screenshots and links:** all 38 PNGs exist under
  `docs/agent/state/herd-walk-2026-12-15/`; 19 are 390 × 844 and 19 are 1280 × 900. The findings
  page names all 38 files with 0 missing and 0 unnamed. The source page's findings link and
  screenshot folder link resolve.
- **Open findings and register rows:** all seven `decision-herd-*` register rows exist on current
  main (`humanAttentionRegister.ts:531-639`), matching the seven IDs listed at lines 75-78. The
  other described open behaviors still match the tree: `Restore to Active` is unconditional and
  still reports a count from `animalIds.length` even when no row updates; `pedigree-cards` is
  hidden and gates `Mark Available For Sale`; blank tattoo sorts first with `(a.tattoo || '')`;
  the row subtitle keeps `${a.breed} ${a.variety}` and shows the double dot; the footer prints
  `Viewing` from the virtual `windowRange`; the search placeholder, accessible name and matched
  fields disagree and `Clear Search` clears only the query; and the backup alert still comes from
  `backupStatus.ts`. The stale bulk-delete toast quote is break 1.
- **Checks and scope:** the scripts named on the page exist (`verify:human-register`,
  `verify:chunks`, `verify:gates`). The job's commits changed 13 non-PNG files; none is a prompt,
  scorecard, deploy file, budget, keep-off list, shows file, `AskKim/Pedigree` path or dependency.
  `docs/README.md:327-328` holds the two existing rows for the findings and state pages, plus the
  screenshot-list bullet at line 700; `docs/agent/README.md:260,547` holds the state and findings
  rows.

### Notes (not counted as breaks)

- **Historical runs not replayed:** the browser measurements (row heights, 0 controls past the
  viewport edge, sideways scroll, tab order, console/page errors), the red-first test counts
  (3 failed / 67 passed, then 4 files / 100 tests), the build/chunk/gate results and the full
  8050-test run are recorded readings from 2026-12-15. They were not replayed in this read; the
  existing tests, fixed-copy screenshots, findings page and `bo` wire entries agree with them.
- **Later README rows:** `docs/agent/README.md` rows for this findings page and state page were
  added later in `9edfad5b7` (2026-12-17). The 2026-12-15 job changed only `docs/README.md`, so
  the source page's Files touched list is right to name only that README.
- **Wire landing state:** the `bo` wire entry has pre-landing entries only; no later entry records
  landing merge `c446ccea3`. That supports the landing-state break above; no separate row is
  counted.
- **LANDED entry:** `docs/agent/team/LANDED.md` has no Herd walk bullet, and the source page does
  not claim one; no break.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Fresh `origin/main` `e41316a4cb1c965b891a69f40ad99053527460ef` (`e41316a4c`), fetched
2026-12-17. Source page 91 lines (78 non-blank, 6,056 bytes), blob
`203d66e826a50e69ca3430d0761a3e69fa79b134`; last change `cbcf5b6d1`
(2026-12-15T16:32:26Z). Read-only on the source page. Changed files for this job: this findings
page and one row in each of `docs/README.md` and `docs/agent/README.md`. No source page, code,
copy, gate, script, test or workflow changed.

**Evidence read.** `docs/agent/state/herd-walk-2026-12-15.md`;
`docs/agent/findings/KEEPER_WALK_HERD_2026-12-15.md`; `docs/README.md`; `docs/agent/README.md`;
`docs/agent/team/wire/bo.md`; `docs/agent/team/LANDED.md`;
`docs/agent/state/delete-words-tell-the-truth-2026-12-16.md`;
`src/components/HerdScreen.tsx`; `src/components/herd/HerdBulkActionBar.tsx`;
`src/components/herd/HerdListCard.tsx`; `src/components/herd/herdSelectors.ts`;
`src/components/AnimalEditorModal.tsx`; `src/hooks/workspaceStore/useAnimalsCrud.ts`;
`src/app/moduleHiderIds.ts`; `src/domain/humanAttentionRegister.ts`; the three focused tests and
`herdSelectors.test.ts`; all 38 PNGs under `docs/agent/state/herd-walk-2026-12-15/`; commits
`0b773c8b7`, `36f508d20`, `74e757e7b`, `12ce73726`, `8fe880bbb`, `723c9162e`, `7f3c0cfd7`,
`cbcf5b6d1`, `16b14adab`, `332fcc69d`, `ac14acc82`, `d63e3d879`, `6fa01d1ab`, `00d960ce8`,
`22b9eda72`, `c446ccea3`, `c0243aa70`, `9edfad5b7`; the reusable shape at
`https://raw.githubusercontent.com/AskKim/buffy/main/agent/IDLE_WORK_SHAPES.md`.

**Commands and probes.**

| Check | Result |
| --- | --- |
| Work shape fetch | `https://raw.githubusercontent.com/AskKim/buffy/main/agent/IDLE_WORK_SHAPES.md` HTTP 200, 13,510 bytes (123 lines) |
| `wc -l -c`, non-blank count, `git hash-object` on source page | 91 lines, 78 non-blank, 6,056 bytes, blob `203d66e826a50e69ca3430d0761a3e69fa79b134` |
| `git log --follow --format='%H %cI %s'` on source page | commits `74e757e7b`, `8fe880bbb`, `723c9162e`, `7f3c0cfd7`, `cbcf5b6d1`; last `cbcf5b6d1` (2026-12-15T16:32:26Z) |
| Base and code commit | `36f508d20` parent `0b773c8b7`; commit changes 3 source files, 3 tests and `KNOWLEDGE_BASE.md` |
| Landing chain | queue `queue-1797352516126-cbcf5b6`; landing merge `c446ccea3` (parents `22b9eda72`, `cbcf5b6d1`, 2026-12-15T16:39:32Z); all job commits are ancestors of `c446ccea3` and current main; remote `freebuff/63a7bba1870a84040050725e` and queue refs are absent |
| Current fix probes | `HerdScreen.tsx:726-742` (`archivedOnlyCount`, `${archivedOnlyCount} archived`); `HerdListCard.tsx:101` (new Archived sentence); `HerdBulkActionBar.tsx:76` (`Tick Sheet (up to 12)`) |
| Delete wording probe | commit `c0243aa70` (2026-12-16) is an ancestor of current main; current `describeDeletedAnimals` says `moved to Archived` and `Restore to Active Herd brings ... cleared details`; `gone for good` absent from `useAnimalsCrud.ts`; `HerdBulkActionBar.tsx:140-153` still has only `Confirm Delete (N)` and `Cancel` |
| Register probe | `74e757e7b` adds 7 `decision-herd-*` rows; current `humanAttentionRegister.ts:531-639` holds 7 such IDs |
| Job-commit file union | 13 non-PNG files, including `docs/agent/team/wire/bo.md` and `docs/agent/team/wire/INDEX.md`; landing merge `c446ccea3` changes both wire files and `docs/README.md` (+3 lines) |
| Screenshot probe | 38 PNGs exist; 19 at 390 × 844 and 19 at 1280 × 900; findings page names 38 unique files, 0 missing, 0 unnamed; visual read of 9 representative PNGs supports old and fixed copy, Archived scope and 55-rabbit list |
| README probe | `docs/README.md:327-328,700`; `docs/agent/README.md:260,547`; `docs/agent/README.md` rows added in `9edfad5b7` (2026-12-17) |
| Standing checks on this findings branch | `npm run audit:docs -- --check`, `npm run verify:agent-doc-links`, `git diff --check`; results in the landing report |

**Line-by-line coverage.**

| Lines | Checked | Result |
| --- | --- | --- |
| 1-9 | SPDX, title, Last-Edited Timestamp, PART heading | Header and date match; no break |
| 10-16 | Walk scope, workspaces, seeded records, findings page link | Findings page and screenshots support the scope; link resolves; no break |
| 17-24 | Three copy-truth fixes in `36f508d20` | Commit, source, tests and fixed screenshots match all three; no break |
| 26-34 | Open findings list and seven owner register rows | Break 1: bulk-delete toast wording was fixed in `c0243aa70`; Break 3: line 34 says seven rows while line 62 says six; other findings and register count match |
| 36-42 | What passed and what was not checked | Recorded browser pass list not replayed; screenshots and code agree; no break |
| 44-45 | 38 screenshots and folder link | 38 PNGs exist, dimensions split 19/19, all named in findings page; no break |
| 47-51 | Checks run and wire landing pointer | Named scripts exist; build/test numbers match wire records; landing pointer is covered by break 2; no other break |
| 55-59 | Chat, branch, no plan file, base and code commit | Chat/branch and base ancestry match; no plan file; no break |
| 60-64 | Done summary: fixes, screenshots, pages, owner rows, docs README row, wire entry | Break 3: says six rows not seven; docs README has two rows; wire entry exists; no other break |
| 65-74 | In-flight landing, merged tip checks, docs commits | Break 2: branch landed in `c446ccea3` and Next step is stale; Break 4: docs-commit list omits `723c9162e`, `7f3c0cfd7`, `cbcf5b6d1`; merge ancestry and recorded test counts match |
| 75-79 | Seven Kim decision rows and landing blocker | Seven IDs match current register; "Nothing blocks ... from landing" is covered by break 2; no other break |
| 80-89 | Files touched and scope exclusions | Break 5: wire `bo.md` and `INDEX.md` omitted; scope exclusions match job commits; no other break |
| 90-91 | Next exact step | Break 2: branch already landed; `npm run land` is stale and landed confirmation is already true |

**Checks for this findings page.** `npm run audit:docs -- --check`,
`npm run verify:agent-doc-links` and `git diff --check` run on this branch before landing; results
are in the landing report. Only this findings page and one row in each README were added; the
source state page, code, copy, gates, scripts and workflows were not edited.
