SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — tag readiness truth pass, 2026-12-16

**Last-Edited Timestamp:** 2026-12-16
**Branch:** `docs/tag-readiness-truth-2026-12-15`
**Base:** fresh `origin/main` at `b8559e5a267116b0a6e7e6e636eaca75c607f61d`, fetched 2026-12-16
**Page corrected:** [`../TAG_READINESS_2026-12-14.md`](../TAG_READINESS_2026-12-14.md)

## PART 1 — FOR HUMANS

This pass re-read the whole tag-readiness page against the tree and history at `b8559e5a2`. It
changed only docs: the readiness page, this state page, and the two docs index rows. No app code,
test, ceiling, budget, gate, deploy, register, wire or ask file was changed.

**Counts.** The page carries **67 claim entries**: 11 proof-table rows, 8 open-table rows, 29
closed/settled bullets, 11 "what is not proven" bullets and 8 owner-only bullets. Sub-claims,
quoted numbers, citations and file/line references inside them were also checked. Every cited sha
exists and is an ancestor of `origin/main` by `git merge-base --is-ancestor`; every relative link
resolves; every cited state/finding/test path exists.

**What was stale or superseded, and what changed.**

- **Size and output numbers** in proof row 11, the size-margin bullet and PART 2 were stale from
  `d1533fa3a`: entry `index-9qcZZw68.js` 376,545 B / 4,383 B room / 107 chunks / 616 edges /
  precache 127 entries / 4,359 KiB / boot 25 chunks / 1,202 KiB. Fresh `npm run build`,
  `npm run verify:chunks` and `stat` at `b8559e5a2` give `index-C87Itivv.js` **379,522 B** =
  370.63 KiB against 372 KiB (380,928 B), **1,406 B room**; 108 chunks, 629 static edges, largest
  code chunk 371 KiB, precache 129 entries / 4,389 KiB, boot 25 chunks / 1,212 KiB. Ceilings are
  unchanged (112 / 641 / 132 / 4,488 / 29 / 1,213). Both readings are quoted on the page.
- **CSV and calendar rows (1, 4, 5, 10)** lacked the newest proof: V3 bar reproof commit
  `a494ca57a`, landed merge `e8427cc85`, built at `3ec5f52e9`. Row 4 also cited
  `HubBackupPanel.tsx:354` and said no 2026-12-14 walk pressed CSV out; the button is at line 381
  and the 2026-12-15 reproof exported and re-imported `pedigree-export-2026-12-15.csv` (1,079 B,
  41 columns, 4 rows) at both widths. Row 10 now says no full seven-path walk was run on
  `b8559e5a2`; only the two V3 bar paths were re-proved.
- **BCS row C20** was stale: it cited the superseded `5976bf302` 1–5 control with `Custom (e.g.
  1–9)`. Current main has `a625acb27` (one 1–9 scale, presets 1–9, `Custom (1–9)`) and `09ee0df91`
  (old untagged scores on `/5`, schema v18). The page now cites the audit-tail measurement at
  `dab4ad789` and the freshest BCS schema proof: state-page commit `92d40d360`, landed
  `3c367f33b` (v17 → v18 in place, old values kept, new `7/9` survives backup → clean workspace).
- **Other superseded/stale proofs corrected:** C1 (newest merged-tree row 398–507, 281 px gap);
  C8 (old "not reproduced" replaced by fixes `af8029573` + `2ef67af49`, facts 445–625, 163 px above
  bar); C9 (decision's no-wool-module premise is stale: `wool` is hidden and the panel is inside
  `ModuleOwned`; not reachable on the keeper build; decision row not edited); C10 (checkbox replaced
  by button `14598d3bf`; save note `a0dc65e73`; hidden when Shows is off by `d8a029a28`); C19
  (`a0dc65e73` adds the `All Sexes` sentence; `growth` hidden); C17 (`ce1fa8fcc` phone-only fix
  superseded by `0aaa0863d`, both widths, desktop y 1172 → 843); C15 (newest home-first-screen
  measurement plus `293b5d681` / `a7a5843b1`); C3 and C2 (chip facets superseded by `adc939376`
  compact selects; old line 1232-1267 stale); C21 (top bar links only from 1280, Growth hidden,
  Import / Export left with its doors; current measurement audit-tail); C13 (`backupStatus.ts`
  lines 404-405, not 456/480); F10-6 (lines 169, 193, 213, 292); restore-prompt stale count
  (`WipedStorageRecoveryModal.tsx:118` compute, `:280` render, not `:106`; post-fix card look
  unverified); Breed warning (direct commit `f7751df3f`, not a merge; warning text/path checked);
  F10-7 landing (merge `80caa568d` of `23705c4ce`, not `e09c6fa82`; test file now 8 tests); import
  receipt wording (`523620bc8`, `d3edc0d9a`); four fields row closed by `3c78e346c` and split into
  Import show fields (`decision-import-show-fields`) and For-sale control
  (`decision-herd-for-sale-control-owner`); open-row count is now **8** with that split.
- **Counts and stale sentences:** module count changed from ten keep-off modules to **twelve**
  (`MODULE_KEEP_OFF.md`); the "no page explains why" sample-count sentence was replaced by the
  `fix-sample-count-gap.md` explanation; "full browser clear ... new install with no warning" was
  updated for `f7fe64a24` (Home/Getting Started every screen, honest sentence, `Been here before?`
  door); the CSV-loop bullet now distinguishes Kim's phone note from the desktop repo loops
  (herd CSV, release-walk `.zip`, BCS JSON backup); hidden Calendar is distinguished from the
  Breeding month grid; the "tax/Money wording" bullet now says tax wording on the hidden economics
  screens.
- **Pages found stale outside this job and not edited at the time; later corrected:**
  `findings/TWO_TABS.md` said care-log/Bench/archive/cage writes were not compared, and now records
  the `ac21514e9` guard and the four checks in `twoTabsLeftovers.test.tsx`;
  `state/import-receipt-wording-2026-12-15.md` said "not landed" in its header, and now records
  `d3edc0d9a` landed at merge `f0704d8bf`; `V3_TAG.md` said ten keep-off modules, and now says
  eleven; the `AUDIT_SWEEP` rows for C9/C15/C21 now carry newer-proof pointers. Decisions
  `2026-12-12-wool-panel-stays-global-until-its-own-module` and
  `2026-12-14-herd-chips-are-filters-not-a-breakdown` remain active while describing UI that has
  changed. The readiness page says where its proof no longer rests on them.

**What remains unproven, and what settles it.**

- **A full seven-step release walk on `b8559e5a2`.** Only CSV in/out and Breeding Calendar
  read-back were re-proved on `3ec5f52e9` (`a494ca57a`/`e8427cc85`); five release-walk steps
  (rows 6, 7, plus add/offline/etc. in `AskKim/buffy` `audits/RELEASE_WALK_2026-12-14.md`) remain proofs on `e09c6fa82`.
  Settle: run the full release walk on a built current tip at 390×844 and 1280×900.
- **Delete-and-restore at the current tip (row 6).** Not re-run on `b8559e5a2`. Settle: browser
  delete/restore step on the current build at both widths.
- **Cleared-store card look and OPFS restore at the current tip (row 8).** The restore walk is on
  base `7e8735e6a`; the count changed in `1be8715ff`/`a9380b8df`, and the post-fix card look is
  explicitly unverified in `fix-restore-prompt-stale-count.md`. Settle: browser clear with the
  marker and vault kept (Detonate → clear site data → reload) at phone and desktop widths with the
  console open, then restore.
- **Two-tab real windows at the current tip (row 9).** The real-tab walk is on `2d06dfbb1` at
  390×844 in desktop cloud-browser tabs, not a phone. Settle: rerun the weight, care-log and photo
  paths on the current build at both widths; the Node tests pin the race.
- **C11 pedigree measurements.** The 184 px chart card / 422 px tree viewport / 100% opening zoom
  numbers come from the 2026-12-14 fit/order state pages; no newer walk on `b8559e5a2` was found
  and nothing examined contradicts them. Settle: remeasure at 390×844 on the current build.
- **The phone and device bar.** Galaxy A16 short chain is Kim's word; iPhone 15 checks are Bea's
  record and not in the repo; the four Storage Stress pass boxes in `PHONE_TEST_LIST.md` are
  unticked; no real phone walk is in the repo. A real Chrome-on-Android whole-origin clear was not
  reproduced (Cricket Icon 5 screenshot only). Settle: run `PHONE_TEST_LIST.md` with build, state
  and time recorded; record the iPhone 15 checks and a real Chrome Android clear.
- **Phone export loops beyond the herd CSV.** Kim's 2026-12-15 12:44 CST note says only the herd
  CSV round trip has been done by her; the repo has desktop loops (herd CSV, release-walk `.zip`,
  BCS full JSON backup). Settle: file → re-upload → read-back on a real phone for non-CSV files.
- **Product reading of "the month grid on the Breeding page".** `V3_TAG.md` marks this reading
  unconfirmed; the Breeding Calendar month grid is a modal opened from Breeding. Settle: Kim's
  reading of the bar.
- **Not in the files:** whether a keeper expects a dated weight list; what a real Everbreed or
  Evans export carries in its weight column; whether the tax wording on the hidden economics
  screens is settled. Settle: owner answer and a real export sample.
- **Not walked on purpose:** Evans and Everbreed importers, the hidden Calendar screen, the twelve
  keep-off modules. They are outside the tag.
- **C10/C19 wording is behind hidden modules.** Their fixes are in source and were walked on the
  audit build with `shows`/`growth` overrides; the keeper build hides both screens. Satisfied for
  the tag while hidden; revisit if either module returns.

## PART 2 — FOR AI / DEVELOPERS

### Proof-table rows (11)

| Row | Claim | What was checked | Verdict | What changed in the main page |
| --- | --- | --- | --- | --- |
| 1 | CSV import lands animals, parents, weights, pens | `84e9bb3a6`, `e09c6fa82`, state page, reproof build `3ec5f52e9`, commit `a494ca57a`, merge `e8427cc85` | true; proof updated | Named newest reproof commit/landing; counts confirmed 4/2/2/1, 4/0/4/1, 4/0/4/0. |
| 2 | Messy spreadsheet no longer breaks import | `findings/CSV_IMPORT_EDGE_CASES.md` and its 17 shapes; IMP-619–625 | true | No change. |
| 3 | Import receipt tells truth; second import adds nothing | `syncAndExports.ts`, `platformImportGained.test.ts` (8 tests now, 7 at move), `HubImportsPanel.tsx:85-103`, receipt commits `523620bc8`/`d3edc0d9a`, state page | stale | Corrected F10-7 landing to `80caa568d`/`23705c4ce` (not `e09c6fa82`); added later receipt proof; noted state page header then said not landed (later corrected: header records `d3edc0d9a` landed at merge `f0704d8bf`). |
| 4 | CSV out writes a real file | `WALK_FINDINGS.md`, `HubBackupPanel.tsx:381`, reproof run 3 download/re-import | stale | Fixed line 354 → 381; added 2026-12-15 `pedigree-export-2026-12-15.csv` proof and commit/landing; kept old walk. |
| 5 | Breeding reads back from month grid | tag/release walks, `v3-bar-reproof` `.ics` 5/3/3/2 → 3 created, Dec Bred 3 / Jan Due 3 before/after reload | true; proof updated | Named `a494ca57a` / `e8427cc85` newest proof. |
| 6 | Deleted animal comes back whole | `AskKim/buffy` `audits/RELEASE_WALK_2026-12-14.md` step 4 on `e09c6fa82` | true (historical; not re-run at tip) | Added that it is an `e09c6fa82` walk not re-run on `b8559e5a2`. |
| 7 | Backup out and back into empty workspace | release walk step 5 on `e09c6fa82`; BCS schema proof on `3ec5f52e9`, `92d40d360` landed `3c367f33b` | true; proof updated | Added supplementary full-JSON backup → clean workspace proof; marked not re-run. |
| 8 | Not silently overwritten when main DB gone | `STORAGE_CLEARED_DIALOG.md`, base `7e8735e6a`, `WipedStorageRecoveryModal.tsx:118,280`, `fix-restore-prompt-stale-count.md` | stale | Added later count fix (`1be8715ff`, landed `a9380b8df`), corrected lines 106 → 118/280, noted post-fix card look unverified and restore not re-run. |
| 9 | Two tabs no longer lose same animal silently | `993e02db6`, `62380b558`, `ac21514e9`, tests, `two-tab-real-windows` state page, `findings/TWO_TABS.md` | stale | Replaced stale findings-page citation with test files; noted its stale "not compared" paragraph; kept two-tab walk on `2d06dfbb1`. |
| 10 | Whole release walk passes | `AskKim/buffy` `audits/RELEASE_WALK_2026-12-14.md` on `e09c6fa82`; reproof paths on `3ec5f52e9` | stale / unproven at tip | Says no full seven-path walk on `b8559e5a2`; other five steps remain proofs on `e09c6fa82`. |
| 11 | Keeper build inside every size ceiling | `npm run build`, `verify:chunks`, `stat` at `b8559e5a2` | stale | Replaced old numbers with 379,522 B / 1,406 B room / 108 chunks / 629 edges / 129 precache / 4,389 KiB / 25 boot / 1,212 KiB; kept old reading beside it. |

### Open-table rows (8)

| Row | Claim | What was checked | Verdict | What changed in the main page |
| --- | --- | --- | --- | --- |
| Four fields (old row) | Owner, cull kind, for-sale state, cost unread | `ANIMAL_FIELDS_WITH_NO_SCREEN_2026-12-15.md`, `3c78e346c`, `AnimalProfileView.tsx:600-602,585,604`, register | stale (closed) | Moved to closed list; old `defect-animal-fields-with-no-screen` deleted; split into the two rows below. |
| Import show fields | `importShowName`/`importShowAward` stored/restored, no screen/export | `humanAttentionRegister.ts:515`, field table, evidence paths | true (new open row) | Added as owner row replacing part of Four fields. |
| For-sale control | `forSale` reads on profile/herd, only control inside hidden `pedigree-cards` | `humanAttentionRegister.ts:563`, `AnimalEditorModal.tsx:1173`, `AnimalProfileView.tsx:604` | true (new open row) | Added as owner row replacing part of Four fields. |
| Six generations | Blank write-in prints at 49% portrait / 37% landscape at six generations | `humanAttentionRegister.ts:408`, `printPageBox` rule in `team/DECISIONS.md`, tests | true | Kept. |
| Memory reductions | Recommendations in `MEMORY_MAP.md`, not orders | file exists, prior content | true | Kept. |
| Durability limit | Stated limit, image unreadable stops with a sentence | `DURABILITY_KILL_POINTS.md` exists | true | Kept. |
| Store limit | 23,501 rows / 9.0 s / 392 MB desktop only | `ONE_OWNER_STORE.md` exists, prior content | true | Kept. |
| V4 barrel gaps | Seven barrel gaps, engine shape survey | `V4_ENGINE_SHAPE_SURVEY.md` exists | true | Kept. |
| Offline bar words | Desktop pill vs phone sentence differ by `lg:hidden` at 1280 | `App.tsx:797,939`; class `lg:hidden`; regression walk | true | Kept. |

### Closed/settled bullets (29)

| Row | What was checked | Verdict | What changed in the main page |
| --- | --- | --- | --- |
| C3 | `0f209f9a5` superseded by `adc939376`; `HerdScreen.tsx:1340,1355,1368`; audit-tail | superseded | Rewritten to compact status/sex/age selects; old page kept as earlier record. |
| C13 | `backupStatus.ts:404-405`; test exists; state page exists | stale | Fixed cited lines 456/480 → 404-405; added state page link. |
| C14 | release walk step 7; audit-tail; `SettingsOverviewPanel.tsx:225-235`, `moduleHiderIds.ts:172` | true | Added newest audit-tail measurement and code coordinates. |
| Three screens | `decision-three-open-screens-without-a-page` absent from register; commits `05e4a3b15`/`cc1c9ad12` ancestors | true | Kept. |
| Restore refusal | `backupSentences.ts:87-108`; `src/components/__tests__/importRestorePlainSentences.test.tsx` exists | true | Added full test path. |
| Breed spelling | ruling `e427e6403`; warning actually landed `f7751df3f` | stale | Replaced "warning not in source" with later-landing pointer. |
| Floor register hygiene | C2 proof history; C7 misread; `LitterOutcomeModal.tsx:543-578` card, date field `:229-330` | stale | Updated path and line numbers; noted C2 later proof. |
| C11 | commits `c1f361c95`/`533a4e076`/`79b4fff7c`/`f425e7e26`/`40cda0e88`; two state pages; 184/422/100% figures | true | Kept; state page is historical (noted in unproven). |
| Breed warning | `f7751df3f` is a direct commit; `AnimalEditorSpeciesFields.tsx:99`, `breedSpelling.ts:51`; both test files exist | stale | Corrected merge wording; added code/tests paths. |
| Herd-chips decision | decisions.json row active; UI superseded by `adc939376` | stale | Noted decision still active but describes a chip row that no longer exists; decision file not edited. |
| C20 | `a625acb27` + `09ee0df91`; `BenchScreen.tsx:1039,1042,1071`, `bench.ts:45`; audit-tail; BCS schema proof `92d40d360`/`3c367f33b` | superseded | Replaced old 5976bf302 proof with current scale/schema evidence. |
| C8 | `af8029573` + `2ef67af49`; `first-screen-crowding` after table 445–625, bar 788 | superseded | Replaced stale "not reproduced" note with fix and measurements. |
| C9 | `moduleHiderIds.ts:212`; `AnimalProfileView.tsx:1376`; audit-tail; decision active but premise stale | stale | Rewritten to hidden module / not reachable; noted decision row stale. |
| C1 | `a081c803f`, `ae70a828d`, `2ef67af49`; after row 398–507, 281 px gap | superseded | Replaced old 660–772 / 16 px measurement with newest merged-tree number. |
| C4 | `689b7bbd1`, merge `020c15f5e`; `first-animal-doors` walk; earlier state page | true | Added branch commit, merge, newest walk. |
| C5 | `d1378667a`, merge `5058efa40`; `first-animal-doors` walk; earlier state page | true | Added branch commit, merge, newest walk. |
| C10 | `14598d3bf`, `a0dc65e73`, `d8a029a28`; `HerdCareJournal.tsx:307-337`; state page; Shows hidden | superseded | Replaced checkbox proof with button, save note, hidden gate and audit-build caveat. |
| Two-tab leftovers | `ac21514e9`; `twoTabsLeftovers.test.tsx`; `TWO_TABS.md` (later corrected: records the guard) | true | Added note that findings page paragraph was stale; tests are proof. |
| C15 | `293b5d681`, merge `a7a5843b1`; `ShellModals.tsx:109-112`; `home-first-screen` 0 dialogs | true | Updated to newest proof and commit/test details. |
| C19 | `6d5207a49` + `a0dc65e73`; `GrowthAndSurvivalLab.tsx:651-681`; growth hidden; state page | superseded | Replaced old preset-proof wording with All Sexes sentence and hidden-module caveat. |
| C17 | `ce1fa8fcc` superseded by `0aaa0863d`; home-first-screen 449 / 843 (was 1172) | superseded | Replaced old phone-only y numbers and "no state page" with newest both-width proof. |
| C18 | `b7f2de2c8`, `f81d5d8aa`, `451587a24`; `device-words-and-memo` state page | true | No change. |
| C21 | `c29e01f9a` + `552e2bc1d`; `PrimaryNav.tsx:48-49`; `moduleHiderIds.ts:182`; audit-tail | stale | Replaced "Growth in bar" with current 1280 bar (Growth hidden, Import/Export left out). |
| F10-6 | `27a21fc59`; labels at `PreviewToolbar.tsx:169,193,213,292`; state page | stale | Fixed line 168/192/212 → current lines; added state page. |
| C2 | `c79eb9eda`, `0f209f9a5` superseded by `adc939376`; `HerdScreen.tsx:1335-1379`; audit-tail | superseded | Replaced chip proof with compact selects; noted no count changed. |
| Two-tab whole-record save | `993e02db6` ancestor; findings page and test files | true | Kept. |
| Restore prompt stale count | `1be8715ff`/`a9380b8df`; `WipedStorageRecoveryModal.tsx:118,280`; register row absent; state page | stale | Fixed line 106 → 118/280; added fix/landing; noted card look unverified. |
| Archived list | `8fff1ebda` ancestor; `HerdListCard.tsx:92,100-104`; state page exists | true | Added commit, lines and state page link. |
| Four fields | closed by `3c78e346c`; register row absent; profile lines; findings page | stale | Moved to closed list and replaced in open table by two owner rows. |

### "What is not proven" bullets (11)

| Bullet | Verdict | What changed / what settles |
| --- | --- | --- |
| Galaxy A16 / iPhone 15 / four Storage Stress boxes | true (unchanged) | Matches `V3_TAG.md` and `PHONE_TEST_LIST.md`; settle by recording phone passes. |
| Only herd CSV full export → re-upload → read-back | stale | Distinguished Kim's phone note from desktop repo loops; no phone loop beyond CSV proven. |
| Sample counts moved / no page explains | stale | Replaced with `fix-sample-count-gap.md` explanation (Explore more dropped photo, fixed). |
| Full browser clear shows no dialog | stale | Updated for `f7fe64a24` Home/Getting Started + honest sentence + `Been here before?` door; real Android clear still unproven. |
| Automatic vault backup stale by design | true | Line range `useIdleMaintenance.ts:106-118` verified; 30-day note at line 113. |
| Two-tab real windows | true (historical build) | State page, 12 screenshots and tests verified; entry `index-BEpy-hFc.js` 376,545 B matches that build; not re-run at tip. |
| Phone, Safari, Firefox not covered | true | Kept. |
| Size margin 4,383 B | stale | Updated to 1,406 B / 379,522 B and quoted old reading. |
| Month grid product call | true | Kept; settle with Kim's reading. |
| Not in files (weight list, Everbreed/Evans weight column, tax wording) | stale wording | Changed "tax/Money" to tax wording on hidden economics screens; substance remains unproven. |
| Not proven and not walked | stale | Ten keep-off modules → twelve; hid Calendar distinguished from Breeding month grid. |

### Owner-only bullets (8)

| Bullet | Verdict | What changed |
| --- | --- | --- |
| Tag itself / live deploy / device bar / six generations / memory reductions | true | Kept; device bar still partly met at most. |
| Money settled | true | Added commit `e72752fe8` hiding Stud / Service Fee with economics. |
| Four saved fields (old) | stale | Replaced by Import show fields (`decision-import-show-fields`) and For-sale control (`decision-herd-for-sale-control-owner`); owner/breeder/cull kind now show, cost settled with economics. |

### History, links and numbers

- Every backticked 7–40 character sha in the main page (including all table rows) was checked with
  `git merge-base --is-ancestor <sha> origin/main` at `b8559e5a267116b0a6e7e6e636eaca75c607f61d`;
  every one exited 0. The ancestry table now lists the new proof commits and corrects the false
  claims that F10-7 landed at `e09c6fa82` and that `f7751df3f` was a merge.
- Every relative link in the main page resolves from `docs/agent/`.
- File/line checks on tip: `HubBackupPanel.tsx:381` (CSV label), `backupStatus.ts:404-405`,
  `backupSentences.ts:87-108`, `WipedStorageRecoveryModal.tsx:118,280`,
  `PreviewToolbar.tsx:169,193,213,292`, `HerdScreen.tsx:1340,1355,1368,1379`,
  `AnimalProfileView.tsx:600-602,604,1376`, `moduleHiderIds.ts:172,182,212`,
  `SettingsOverviewPanel.tsx:225-235`, `HerdCareJournal.tsx:307-337`,
  `GrowthAndSurvivalLab.tsx:651-681`, `AnimalEditorSpeciesFields.tsx:99`,
  `breedSpelling.ts:51`, `BenchScreen.tsx:1039,1042,1071`, `domain/bench.ts:45`,
  `HerdListCard.tsx:92,100-104`, `LitterOutcomeModal.tsx:543-578`, `useIdleMaintenance.ts:106-118`,
  `PrimaryNav.tsx:48-49`, `App.tsx:797,939`.
- Fresh build at `b8559e5a2` (2026-12-16T00:50:54.987Z): `dist/build.json` entry
  `assets/index-C87Itivv.js`, 379,522 B, commit `b8559e5a`; `verify:chunks` PASS, 108 chunks, 629
  static edges, largest code chunk 371 KiB, precache 129 entries / 4,389 KiB, boot 25 chunks /
  1,212 KiB, 29 hidden modules (the warning names 29); keeper ceilings unchanged at 112 / 641 /
  132 / 4,488 / 29 / 1,213.

### Checks

- `npm run build` — exit 0; `npm run verify:chunks` — exit 0 (output above).
- `git diff --check` — exit 0.
- `npm run audit:docs -- --check` — exit 0: 3963 files scanned, 69 README(s), 0 finding(s).
- `npm run verify:gates` — exit 0: `PASS — every gate in this half is green.` (coverage floor not run).
- `npm run verify:agent-doc-links` — exit 0: 1942 Markdown links across 347 files resolve; 216 fragments match.
- `npm run check:doc-claims` — exit 0: 1223 source(s) read, every path, `npm run` name, `?route=` value and claimed page backed by the tree.
