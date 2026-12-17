SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Friend-ready floor fresh-eyes read — 2026-12-17

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

This is a read-only check of [`docs/agent/state/FRIEND_READY_FLOOR.md`](../state/FRIEND_READY_FLOOR.md)
on fresh `origin/main` `12ab1dc2e`. All 128 lines (105 non-blank) were read word for word. Every named
path, link, commit, gate and "closed" or "open" claim was checked against the tree, the merged walk
report, `team/STATE_OF_PLAY.md`, `TAG_READINESS_2026-12-14.md`, the state pages, tests and the two
register rows it names. The source page was not edited; no code or copy changed; `docs/decisions/decisions.json`
was not touched.

**Result: 18 breaks.**

**Fix status:** all 18 breaks fixed in commit `13a02e3f8` (2026-12-17); none left open.

| Line | What the page says | What the tree shows | Fix in one sentence |
| --- | --- | --- | --- |
| 15-17, 112, 124 | "Every row comes from ... the 26 findings of `KEEPER_WALK_2026-12-13.md`, the two proofs that walk did not take, and the open register rows"; C22's Source is `BCS-OLD-SCORES-1`; line 124 says the list "adds no requirement the walk and the register did not already name". | C22 is a later body-condition defect (BCS-OLD-SCORES-1, 2026-12-15, fixed in `09ee0df91`; [state page](../state/bcs-old-scores-2026-12-15.md)); it is not one of the 26 findings in [WALK_FINDINGS.md](../reports/WALK_FINDINGS.md) W3, one of the two untaken proofs, or a register row. | Say the list also carries later defect rows such as C22 from `BCS-OLD-SCORES-1` (or limit the "every row" and "no new requirement" sentences to the walk and register rows). |
| 16, 29 | Both links are labelled with the source file names `KEEPER_WALK_2026-12-13.md` and `WALK_FIRST_TIME_KEEPER.md`, and both point to `../reports/WALK_FINDINGS.md`. | Those source pages now live in the archive at [KEEPER_WALK_2026-12-13.md](../../archive/agent/KEEPER_WALK_2026-12-13.md) and [WALK_FIRST_TIME_KEEPER.md](../../archive/agent/WALK_FIRST_TIME_KEEPER.md); the linked target is the merged six-walk [WALK_FINDINGS.md](../reports/WALK_FINDINGS.md), and neither source filename exists in `docs/agent/reports/`. | Label the links as `WALK_FINDINGS.md` (or link the archive source pages) and name the part that holds the quoted findings. |
| 32, 49, 84, 119 | "Fourteen can-wait rows are also closed"; "Of the 22 can-waits, 8 are real and still open"; heading "Can wait (22 — 14 closed, 8 open)"; "The 8 open can-waits above stay open". | The table itself has 15 CLOSED can-wait rows (C2-C8, C10, C12-C14, C16, C18, C20, C22), 6 open (C1, C9, C11, C15, C17, C21) and 1 moot (C19). Line 32's list names 14 closed rows and leaves out C18. | Make the four counts and the line-32 list agree with the table (15 closed, 6 open, 1 moot as written, with C18 named) after applying the row fixes below. |
| 40, 42, 44, 74, 96, 98, 110, 112 | Rows M2, C6, C8, C20 and C22 say "fixed by this commit" or "by this change", and the intro repeats it, with no commit ID. | The page's own proof rule (lines 60-61) says the State cell carries the commit; these five CLOSED rows carry none. The fixes exist on main: M2 `8f652c051`, C6 `5467b1eb8`, C8 `af8029573` (with `2ef67af49`), C20 `a625acb27`, C22 `09ee0df91`. | Name the landed fix commit in each of those five State cells and in the intro instead of "this commit" or "this change". |
| 73 | M1 says "parent pickers drop non-adults (the early-breeding warning stays a warning)". | The picker filter exists (`src/components/breeding/useBreedingBindings.tsx:232-246` uses `isAnimalNonAdult`), but no early-breeding warning exists in the breeding or outcome paths. The only warning there is `birthGapWarning` for a due date more than 7 days before or after the recorded birth (`src/components/breeding/LitterOutcomeModal.tsx:117-132,292-296`); the "still only warns" sentence at `useBreedingBindings.tsx:235` is a code comment with no matching UI. | Drop the early-breeding warning clause, or name the actual birth-date gap warning. |
| 76 | M4 says the Shows herd leg button moved to the hidden `leg-entry` stub, and E-Legs has "the herd control inside the hidden `leg-entry` stub". | `leg-entry` was retired by `56b6e153e` (2026-12-15, on main); `e-legs` owns both the E-Legs screen and the Herd E-Legs button ([shows-awards-legs-fixes-2026-12-15.md](../state/shows-awards-legs-fixes-2026-12-15.md), `src/app/moduleHiderIds.ts:195-196,439-444`, `src/components/HerdScreen.tsx:1580-1586`). `/e-legs/` and `/shows/` are now in `DEEP_LINKABLE_ROUTE_NAMES` (`src/domain/deepLinkRoutes.ts:22-24`); while hidden, their prerendered pages and sitemap entries are still left out of the build (`scripts/verify-hidden-omission.ts:406-429`). | Say `e-legs` owns the screen and the Herd E-Legs button (the `leg-entry` stub is retired), and that hidden `/e-legs/` and `/shows/` still have no prerendered page. |
| 82, 102 | M10 says "the text calls it information"; C12 says the card is "a neutral readiness note that says it is information about the tree, not an error". | `c493b5015` (2026-12-15, on main) changed the wording. Current `src/components/pedigree/PedigreeControlsPanel.tsx:421,430-437` reads `Not eligible for ARBA show registration yet — {subjectKnown3Gen}/14 Gen 1–3 ancestors named` and "Type Sire …, Dam … and their parents back 3 generations. It blocks nothing else: herd records, weights, breedings and backups still work.", plus `{blockingNodeCount} still needed: …`. It no longer says "information about the tree" or "not an error"; the neutral `role="status"`, no-`workspace-danger` part still holds (`pedigreeScreenModes.render.test.tsx:399`). | Quote the current ARBA note and its blocks-nothing-else sentence, and keep the neutral-status proof. |
| 91 | C1: "The first herd row starts ~770 px down; at 844 px tall no animal is on screen" — status open. | Fixed on main after the walk: `ae70a828d` moved the herd list above the sort row on phones and `2ef67af49` tightened the phone spacing (merge `a081c803f`). Newest measurement at 390 × 844: first row 398–507, bottom bar at 788, 281 px clear gap ([first-screen-crowding-2026-12-15.md](../state/first-screen-crowding-2026-12-15.md), lines 104-119); [row-fix-2026-12-14.md](../state/row-fix-2026-12-14.md) line 183 notes the floor register still listed C1 as open. `TAG_READINESS_2026-12-14.md` closed it. | Mark C1 **CLOSED** with `ae70a828d`, `2ef67af49` and the 398–507 / 281 px measurement. |
| 33, 92-93 | C2 and C3 are closed by `c79eb9eda` and `0f209f9a5` with `Sex` / `Age` / `Flags` chip facets; C3 quotes the chip row `Age Kits (0) Juniors (4) Adults (7)` and two screenshots. | `adc939376` (2026-12-15, on main) replaced the chip row with compact selects. Current `src/components/HerdScreen.tsx:1335-1379` has `select#herd-status-select`, `herd-sex-select` and `herd-age-select`; there is no chip row and no `Juniors (0)` chip button. [audit-tail-2026-12-15.md](../state/audit-tail-2026-12-15.md) line 24 confirms C3 was already fixed by `adc939376`; the cited [chip state page](../state/herd-age-filter-exclusive-2026-12-15.md) and screenshots are historical. | Say the chip rows were superseded by `adc939376`'s compact selects and mark the chip state page and screenshots historical. |
| 94 | C4 cites `src/components/HerdScreen.tsx:1389` for the empty card's `Register First Rabbit`. | Line 1389 is the `Withdrawal` filter label. The empty-card button `Register First {speciesProfile.name}` is at `src/components/herd/HerdListCard.tsx:115-126` (text at 124); the duplicate toolbar Add is suppressed at `HerdScreen.tsx:1590-1604`. The cited test `herdScreenBulkAndFilters.render.test.tsx:621` exists and still matches the behavior. | Point the citation at `HerdListCard.tsx:124` (and `HerdScreen.tsx:1593-1604` for the suppressed toolbar Add). |
| 97 | C7 says the date field and its messages end at `LitterOutcomeModal.tsx:224-263`, and the milestone card is at `:516-574`. | Line 224 is the dialog Close button; the Actual Birth Date field and its messages are `src/components/breeding/LitterOutcomeModal.tsx:260-310` (gap warning at 292-296). The milestone card is `:543-738`, wrapped in `<ModuleOwned moduleId="growth">` at `:545`; `growth` is hidden (`src/app/moduleHiderIds.ts:176`), so the card is not in the keeper build (test `breedingScreenResiduals.render.test.tsx:260-294` expects it absent). | Update the ranges to 260-310 and 543-738 and note that the milestone card sits behind hidden `growth` in the keeper build. |
| 99 | C9: the wool panel asks for IAGARB scores on a New Zealand Red — status open. | `wool` is a hidden module (`src/app/moduleHiderIds.ts:106,206`); `src/components/herd/AnimalProfileView.tsx:1375` wraps the panel in `<ModuleOwned moduleId="wool">`; measured on the keeper build at 390 and 1280: no wool panel on the New Zealand Red page ([audit-tail-2026-12-15.md](../state/audit-tail-2026-12-15.md) line 25). The latent missing breed gate stays inside the hidden module ([TAG_READINESS_2026-12-14.md](../TAG_READINESS_2026-12-14.md) C9 note). | Mark C9 **moot while hidden** like C19, and keep the latent breed-gate note for any future wool unhide. |
| 101 | C11: "The tree is below the fold; the chart starts at `Fit 31%`" — status open. | The tree is still below the fold at 390 (chart card 508–1361, tree viewport 887–1360 at tip `4601742cf`; [release-walk-at-tip-2026-12-15.md](../state/release-walk-at-tip-2026-12-15.md) C11 section), but opening zoom is `100%` at both widths, not `Fit 31%` (`src/components/pedigree/pedigreeTypes.ts:84-90`; `usePedigreeScreenBindings.tsx:1162`; release-walk-at-tip table row "Opening zoom, both widths"). `c1f361c95` made below-1024 trees open at drawn size; `29fc6d91c` later moved controls before the chart. | Keep "tree below the fold" and replace `Fit 31%` with the current `100%` opening zoom. |
| 103 | C13 cites `src/domain/backupStatus.ts:456,480` for the corrected backup wording. | The wording is in `backupReminderDownloadDetail` at `src/domain/backupStatus.ts:402-405` (string at 405), used at `:485-486` and `:509-510`; lines 456 and 480 are other banner strings. [tag-readiness-truth-2026-12-15.md](../state/tag-readiness-truth-2026-12-15.md) line 154 already corrected the same 456/480 citation to 404-405 for `TAG_READINESS`. The behavior and `backupStatus.test.ts` match. | Change the citation to `src/domain/backupStatus.ts:404-405` (call sites 485-486, 509-510). |
| 104 | C14 says the Developer button is wired at `SettingsOverviewPanel.tsx:231-243`. | The Developer button is `src/components/settings-sync/SettingsOverviewPanel.tsx:225-235`, with `onClick={onOpenDevelopment}` at line 228; lines 237-243 are the Admin button. [audit-tail-2026-12-15.md](../state/audit-tail-2026-12-15.md) line 26 confirms 225-235, and the 2026-12-14 release walk step 7 matches the behavior. | Change the line range to `SettingsOverviewPanel.tsx:225-235` (onClick at 228). |
| 105 | C15: `Select Livestock Herd` opens over the setup card, so two headings stack — status open. | Fixed by `293b5d681` (merge `a7a5843b1`): `src/components/ShellModals.tsx:109-112` computes `gettingStartedOpen` and closes the picker, and `:246` skips rendering it while setup is unfinished. Measured on the keeper build at 390 and 1280: 0 dialogs and 0 `Select Livestock Herd` text after `Herd` or `r` during Getting Started; the picker opens after setup ([home-first-screen-2026-12-15.md](../state/home-first-screen-2026-12-15.md)); test `shellModals.render.test.tsx` passes. | Mark C15 **CLOSED** with `293b5d681` / merge `a7a5843b1` and the 0-dialog measurement at both widths. |
| 107 | C17: the marketing paragraph, the pre-alpha warning and the stats strip all come before `Your Livestock` — status open. | Fixed by `0aaa0863d` on main at both widths: `HomeSpeciesScreen.tsx:426-427,690-693` puts `Your Livestock` at order 6, the workspace hero at order 7 and Week Ahead at order 8. Measured after the fix: 390 livestock y 449 before marketing 1020; 1280 livestock y 843 (was 1172) before marketing 1311; red-first then 34/34 tests ([home-first-screen-2026-12-15.md](../state/home-first-screen-2026-12-15.md)). `TAG_READINESS_2026-12-14.md` closed it. | Mark C17 **CLOSED** with `0aaa0863d` and the 449 / 843 measurements. |
| 111 | C21: Bench, Memo and Import / Export are not in the top bar (Growth is hidden) — status open. | Bench and Memo are in `PRIMARY_NAV_ITEMS` (`src/components/PrimaryNav.tsx:21,23,25`; Bench and Memo use `hidden xl:inline-block` at `:48-49`), filtered by `isAppRouteEnabled`; Growth is hidden (`moduleHiderIds.ts:176`), so it stays out. `c29e01f9a` and `552e2bc1d` fixed Bench and Memo on main; measured at 1280: `Bench` x628 and `Memo` x855, pressing `Memo` opens the memo screen; Import / Export is not in the nav and was deliberately left with its Settings and All Species doors ([audit-tail-2026-12-15.md](../state/audit-tail-2026-12-15.md) line 28). | Rewrite the row as Bench and Memo in the 1280 top bar (Growth hidden), Import / Export still on its existing doors, and mark C21 **CLOSED** with `c29e01f9a` / `552e2bc1d`. |

### What matched

- All 9 Markdown links (7 distinct targets) resolve: `WALK_FINDINGS.md`, `STATE_OF_PLAY.md`,
  `AskKim/buffy` `audits/RELEASE_WALK_2026-12-14.md`, and the five state pages `herd-age-filter-exclusive-2026-12-15.md`,
  `fix-backup-directions-2026-12-14.md`, `device-words-and-memo-2026-12-15.md`,
  `bcs-old-scores-2026-12-15.md` (the other two are the same target repeated). The two screenshots
  named in C3 exist at `docs/agent/state/shots-age-chips-390.png` and `shots-age-chips-1280.png`.
- All 16 distinct quoted commit IDs are real commits and ancestors of fetched `origin/main`
  `12ab1dc2e`: `020c15f5e`, `05e4a3b15`, `0f209f9a5`, `18e46672d`, `1beac618c`, `25880e461`,
  `2ad0df8db`, `451587a24`, `5058efa40`, `a9994c64f`, `b0d9ea3dc`, `c79eb9eda`, `c822702f4`,
  `cc1c9ad12`, `e09c6fa82`, `f57495f1a`.
- The tag gate paragraph matches the V3 gate sentence and the paragraph after it in
  [`STATE_OF_PLAY.md`](../team/STATE_OF_PLAY.md): the friend CSV-in / day-use / data-out loop, Evans
  and Everbreed after V3 and before V4, and no such import claimed until a real export proves it.
- The two named register rows exist in `src/domain/humanAttentionRegister.ts`:
  `release-offline-reload` at line 133 (M7) and `decision-first-run-device-card` at line 392 (C16).
- `WALK_FINDINGS.md` W3 reports 26 findings, so the "26 findings" count is right; the rows that cite
  W1-W26 and the first-time walk rows map to existing parts.
- M2's quoted sentence matches `src/components/herd/AnimalProfileView.tsx:261-264` for the missing
  parent cases, including "Parents are missing, so this is not proof they are unrelated." and the
  `· incomplete pedigree` suffix at `:807`; tests are in `animalProfileView.render.test.tsx`.
- M3's cost field is wrapped in `ModuleOwned moduleId="economics"` and `economics` is hidden
  (`moduleHiderIds.ts:179`); `hiddenModuleFieldHomes.render.test.tsx` exists and covers the cost
  field (the file now has more cases than the original 3). M4's Tasks page and deep links exist
  (`tasks` is active at `moduleHiderIds.ts:188`, `tasks` is in `DEEP_LINKABLE_ROUTE_NAMES`, and
  `TasksScreen.tsx` carries the `Tasks — Rabbit` copy); `scripts/reachability.ts` exists.
- M5's `public/404.html` carries the viewport meta and `%SITE_BASE%` placeholders. M8, M9 and M10
  each name a fix commit (`b0d9ea3dc`, `c822702f4`, `a9994c64f`) that is on main; M6 and M7 are
  written as browser-at-390-and-1280 proofs, which is the page's second proof shape.
- C5's write is at `src/components/SpeciesDashboardScreen.tsx:772-778`, with the route guard at 769
  (the cited line is one line above the write). C10's show-leg button, saved/refused notice,
  double-tap guard and Shows-only gate match the code and the cited tests. C16's `Measured here`
  line is at `DeviceCapabilityCard.tsx:247`. C18's aside `Notes are saved on this device. Keep your
  own backup copy: Open Backup Hub.` is at `SpeciesMemoScreen.tsx:549-572` below the memo editor.
  C20's 1–9 scale line and C22's `/5` vs `/9` labels, old-score note and schema v18 fields match
  `BenchScreen.tsx`, `bodyConditionScale.ts` and the named tests/state page. C19 is correctly moot
  while `growth` is hidden. C6, C8, C10 and C14's behavior matches the fixed state pages.

### Notes (not counted as breaks)

- Lines 80-82 say "landed in this commit" for M8-M10 but each already names its fix commit; the
  landing merges are on main, so this is a wording looseness, not a missing commit ID.
- C4 cites the landing merge `020c15f5e` and C5 cites `5058efa40`; the underlying fixes are
  `689b7bbd1` and `d1378667a` per `TAG_READINESS_2026-12-14.md`. Both cited merges are on main, so
  the rows still name a landed commit.
- C1's line 91 and C4/C5/C8/C10/C20/C22 contain browser reachability numbers and screenshots from
  earlier walks. I checked their source/tests/state pages, not a fresh browser build.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Fresh `origin/main` `12ab1dc2e` (`12ab1dc2e896c06a321529cf78f16778e718f2b6`).
The branch merged fresh `origin/main` `7fd570fef` before landing; that merge changed README index
rows, other findings pages, `KNOWLEDGE_BASE.md`, wire/state pages and storage-worker tests, not this
source page or any line, path, commit or register row checked here.
`docs/agent/state/FRIEND_READY_FLOOR.md` is 128 lines (105 non-blank), 32 table rows: 10 musts (all
CLOSED as written) and 22 can-waits (15 CLOSED, 6 open, 1 moot as written). Read-only check; no source
page, code, copy or decision ledger edited.

### Fix status

- Break 1 (lines 15-17, 112, 124) — fixed in `13a02e3f8`: the source paragraph and the no-new-requirement bullet now include later defect rows such as C22 from `BCS-OLD-SCORES-1`.
- Break 2 (lines 16, 29) — fixed in `13a02e3f8`: both links are labelled `WALK_FINDINGS.md` and name the `KEEPER_WALK_2026-12-13.md` and `WALK_FIRST_TIME_KEEPER.md` parts they quote.
- Break 3 (lines 32, 49, 84, 119) — fixed in `13a02e3f8`: counts now read 19 closed, 1 open and 2 moot while hidden; C18 is in the closed list.
- Break 4 (lines 40, 42, 44, 74, 96, 98, 110, 112) — fixed in `13a02e3f8`: M2, C6, C8, C20 and C22 now name their landed fix commits, and M8-M10 say on main instead of landed in this commit.
- Break 5 (line 73) — fixed in `13a02e3f8`: the early-breeding warning clause is dropped from M1.
- Break 6 (line 76) — fixed in `13a02e3f8`: M4 says `56b6e153e` retired `leg-entry`, `e-legs` owns the screen and Herd button, and hidden `/e-legs/` and `/shows/` pages are omitted from the keeper build.
- Break 7 (lines 82, 102) — fixed in `13a02e3f8`: M10 and C12 quote the current ARBA note, its blocks-nothing-else sentence and `role="status"`, with current wording by `c493b5015`.
- Break 8 (line 91) — fixed in `13a02e3f8`: C1 is CLOSED with `ae70a828d` and `2ef67af49`, first row 398–507 and 281 px clear gap.
- Break 9 (lines 33, 92-93) — fixed in `13a02e3f8`: C2 and C3 say `adc939376` compact selects superseded the chips and mark the chip state page and screenshots historical.
- Break 10 (line 94) — fixed in `13a02e3f8`: C4 cites `HerdListCard.tsx:124` and toolbar suppression at `HerdScreen.tsx:1593-1604`.
- Break 11 (line 97) — fixed in `13a02e3f8`: C7 uses ranges 260-310 and 543-738, says `growth` is hidden and the keeper build omits the card behind `ModuleOwned` at line 545.
- Break 12 (line 99) — fixed in `13a02e3f8`: C9 is moot while hidden; `wool` is hidden and the keeper build omits the panel, with the latent breed gate kept as a note.
- Break 13 (line 101) — fixed in `13a02e3f8`: C11 keeps open status, replaces `Fit 31%` with `100%` opening zoom and records the 887 px tree viewport at 390 × 844.
- Break 14 (line 103) — fixed in `13a02e3f8`: C13 cites `backupStatus.ts:404-405` with call sites 485-486 and 509-510.
- Break 15 (line 104) — fixed in `13a02e3f8`: C14 cites `SettingsOverviewPanel.tsx:225-235` with `onClick` at 228.
- Break 16 (line 105) — fixed in `13a02e3f8`: C15 is CLOSED with `293b5d681` / merge `a7a5843b1` and the 0-dialog measurement at both widths.
- Break 17 (line 107) — fixed in `13a02e3f8`: C17 is CLOSED with `0aaa0863d` and the 449 / 843 measurements.
- Break 18 (line 111) — fixed in `13a02e3f8`: C21 is CLOSED with `c29e01f9a` / `552e2bc1d`; Bench and Memo show in the 1280 top bar, `growth` is hidden and omitted, and Import / Export keeps its existing doors.

**Commands run.**

| Command | Result |
| --- | --- |
| Python parse of the page | 128 lines, 105 non-blank; 9 links / 7 targets; 16 distinct commit tokens; 32 rows (10 M closed; 15 C closed, 6 C open, 1 C moot) |
| `git cat-file -t` and `git merge-base --is-ancestor <hash> FETCH_HEAD` on all 16 quoted hashes | all 16 are commits and ancestors of `12ab1dc2e` |
| `git merge-base --is-ancestor` on fix commits for stale rows | `ae70a828d`, `2ef67af49`, `a081c803f`, `293b5d681`, `a7a5843b1`, `0aaa0863d`, `c29e01f9a`, `552e2bc1d`, `adc939376`, `56b6e153e`, `c493b5015`, `8f652c051`, `5467b1eb8`, `af8029573`, `a625acb27`, `09ee0df91` all on main |
| `rg` / `sed` on source, tests and state pages | confirmed the line numbers, wording and hidden-module facts cited in the table |
| `npm run audit:docs -- --check`, `npm run verify:agent-doc-links`, `git diff --check` | run on this branch before landing; results are in the landing report |

**Line-by-line coverage.**

| Lines | Checked | Result |
| --- | --- | --- |
| 1-14 | title, timestamp, scope intro | match; "last edited 2026-12-15" predates later fixes and the 2026-12-16 release walk, reflected in the stale rows above |
| 15-17 | source paragraph, every row comes from walk, proofs and register | break 1 (C22 is a later defect row); break 2 (link label) |
| 18-20 | tag gate quote and `STATE_OF_PLAY.md` pointer | matches the V3 gate paragraph |
| 22-29 | all ten musts summary, Shows/Tasks/E-Legs ruling, M8-M10 first-time walk, second link label | break 2 at 29; All ten claimed closed matches the table and main; M8-M10 fixes on main |
| 30-46 | closed can-wait list, commits and proofs | breaks 3 (count/C18 omission), 4 ("this commit"), 8 (chip commits superseded); the other listed rows and scores match source/tests/state pages |
| 48-50 | can-wait count sentence | break 3 (8 open vs table's 6 open + 1 moot) |
| 52-68 | Part 2 evidence column, proof rule and table headings | proof rule matches; break 4 notes the five CLOSED rows that omit the commit it asks for |
| 69-82 | must table M1-M10 | breaks 4 (M2 "this commit"), 5 (M1 warning), 6 (M4 `leg-entry`), 7 (M10 wording); M2-M10's remaining source, tests, commits and M6/M7 proof shapes checked |
| 84-90 | can-wait heading and intro | break 3 heading count; intro sentence matches |
| 91-112 | can-wait table C1-C22 | breaks 4 (C6/C8/C20/C22 "this commit"), 8 (C1), 9 (C2/C3), 10 (C4), 11 (C7), 12 (C9), 13 (C11), 14 (C13), 15 (C14), 16 (C15), 17 (C17), 18 (C21); C5, C6, C8, C10, C16, C18, C19, C20 and C22 behavior/source/tests otherwise match |
| 114-120 | what is left, landing claim and open can-wait count | break 3 at 119; M8-M10 landing and proof wording matches the help row |
| 121-128 | what the list does not do | break 1 at 124 (C22 came from BCS-OLD-SCORES-1, not the walk or register); closure rule matches the page's own proof rule; M6/M7 browser-proof wording matches the second bullet |

**Could not verify.** The browser-width proofs and coordinates were not re-run on a fresh build: M8,
M9 and M10 reachability positions; C4 and C5 `Register First Rabbit` reachability y-values; C1's
770 px and C8/C10/C20/C22 browser measurements; and M6's 293-animal ZIP restore and M7's offline
reload. They were checked against source, tests, state pages and commits only. M6's and M7's browser
proofs appear on the floor page and its sources; M7's `release-offline-reload` register row exists,
but I found no separate state page or commit for the M6 restore / M7 offline proof beyond the page
and wire notes. The current build was not served or opened; no source, test, gate, ceiling or deploy
file was changed.

**Checks for this findings page.** `npm run audit:docs -- --check`,
`npm run verify:agent-doc-links` and `git diff --check` run on this branch before landing; results
are in the landing report. Docs only: this page plus one index row in `docs/README.md` and one in
`docs/agent/README.md`; no source page edit and no `docs/decisions/decisions.json` edit.
