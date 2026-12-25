SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Shape 19 — defects marked done without a check (2026-12-25)

**Last-Edited Timestamp:** 2026-12-25
**Job:** idle shape 19 from `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`: "The defect list swept for anything marked done without a check. Done when each one says whether a keeper could still hit it." Docs only: no app code, no test, no gate, no prompt, no `AGENTS.md`, no fix.
**Base:** `AskKim/A3-5` `origin/main` `ee1f62ff8`.
**Update 2026-12-25:** two of the walk-needed rows (#25 `SHAPE7-ACCEPT-DEFAULT-1` and #26 `SHAPE7-BREED-TOAST-1`) have since been walked on `origin/main` `f652dd9c7`; both pass.

## Counts at the top

| Measure | Count |
| --- | --- |
| Rows found | **71** |
| Rows with proof | **66** |
| Rows with none (only the word done) | **5** |
| Rows with proof that is a commit or a source read only (no named test, gate or walk) | **10** |
| Rows with a named test, gate/command or recorded browser walk | **56** |

Some rows are register blocks and cover more than one defect. Covered defects: 14 edge-case rows, 15 term pairs, 21 clipped Settings controls, 35 rewritten error-message families, 3 closed B3 gaps, 3 closed B5 gaps, 2 closed B4 gaps and 3 closed backup/CSV gaps. The 5 rows with no proof are `S1`, `S2`, `S4`, `B1` and `B2`.

**Proof bar used (from the job):** a named test, a recorded state page walk with the screen and the words, or a commit that carries the fix. "None" means the page only says fixed, done, landed or closed.

## PART 1 — FOR HUMANS

### Rows with no proof at all (only the word done)

| # | Defect | Where it says done | What proves it | Could a keeper still hit it? |
| --- | --- | --- | --- | --- |
| 13 | `S1` OPFS SAH pool adapter | `DEFECT-DONE-NO-CHECK-2026-12-21.md` row (staging plan `handoff-opfs-sahpool-hardening.yaml` L6) | Nothing. | **No.** Read of `src/`: `sqliteOpfsVfsAdapter` and `probeOpfsSahPoolVfs` are not in `src/`, so no keeper path reaches the missing probe test. |
| 14 | `S2` writer lease and read-only follower | Same page, staging L7 | Nothing. | **No.** The pool driver is not on main (`src/` search is empty); no keeper path reaches it. |
| 15 | `S4` pool init snapshot, integrity, timeout, fallback | Same page, staging L9 | Nothing. | **No.** Same: the pool driver is not on main. |
| 16 | `B1` plan row quotes the command, not the figure | Same page, staging ledger L9 | Nothing. | **No.** Plan-authoring tooling only; no keeper screen. |
| 17 | `B2` freshness gate prints cited commands | Same page, staging ledger L10 | Nothing. | **No.** Plan tooling only; no keeper screen. |

Each row's next job is already named on `DEFECT-DONE-NO-CHECK-2026-12-21.md`: land the OPFS pool adapter with its probe, lease and init tests in one change (S1, S2, S4); re-add `verify:plan-freshness` or retire the row (B1, B2).

### Rows where the proof is a commit or source read only (no named test or walk)

These rows have proof under the bar, but the proof is weak. The "Keeper could still hit it?" cell says "cannot tell without a walk" where that is the honest answer, and names the walk.

| # | Defect | Proof (quoted) | Could a keeper still hit it? |
| --- | --- | --- | --- |
| 25 | `SHAPE7-ACCEPT-DEFAULT-1` step 3 header loads the sample herd after `Add your first animal` | `SHAPE-7-FIRST-TEN-MINUTES-2026-12-23.md` says fixed after in `SHAPE7-FIRST-RUN-DEFECTS-1`. Commit `196c84ca2` "fix(first-run): hide sample shortcut after own-animal door and name new sire in toast" (merge `744b6ee4b`), editing `gettingStarted.render.test.tsx`. The original record named no red-first test and no post-fix walk. **Walk after the fix:** `origin/main` `f652dd9c7` (entry `assets/index-BsNmwYKy.js`, `builtAt` `2026-12-25T10:02:33.064Z`, 390 × 844; 0 console errors, 0 page errors, 0 failed requests): **PASS**. Before the choice the step 3 header shows `Finish with sample herd`. After choosing `Add your first animal` the shortcut is gone (0 buttons of that name) and the page stays on step 3 with `GETTING STARTED · STEP 3 OF 3`. | No hit seen. The shortcut is gone after the choice and the page stays on step 3. |
| 26 | `SHAPE7-BREED-TOAST-1` breeding toast does not name a typed new Sire | Same commit `196c84ca2` / merge `744b6ee4b`, editing `breedingScreen.deep.render.test.tsx`; new words `Added <name> to the Herd. Check its details.` The original record named no post-fix walk. **Walk after the fix:** `origin/main` `f652dd9c7` (entry `assets/index-BsNmwYKy.js`, `builtAt` `2026-12-25T10:02:33.064Z`, 390 × 844 and 1280 × 900; 0 console errors, 0 page errors, 0 failed requests): **PASS**. Toast words: `Logged Walk Doe × Walk Buck and scheduled 6 tasks. Added Walk Buck to the Herd. Check its details.` Shown in 199 ms at 390 and 202 ms at 1280. | No hit seen. |
| 40 | A11Y `F2` no `contentinfo` landmark | `A11Y-PREFLIGHT-2026-12-23.md`: "FIXED in merge `c5296ad0b` ... Footer moved after `</main>` in `App.tsx`". No test named. | Cannot tell without a walk. Walk: desktop screen, footer landmark is `contentinfo`. |
| 41 | A11Y `F3` Add Task blank submit has no ARIA error | Same page: "FIXED in merge `c5296ad0b` ... `TasksScreen`/`NewTaskForm` now wire `aria-invalid`, `aria-describedby` and `<p id="err" role="alert">Task title is required.</p>`". No test named. | Cannot tell without a walk. Walk: Tasks → Add Task, blank title, submit; screen reader reads the alert. |
| 42 | A11Y `F4` hidden file inputs unnamed | Same page: "FIXED in merge `c5296ad0b` ... `aria-label` on all four hidden file inputs". No test named. | Cannot tell without a walk. Walk: Import/Export file buttons at 390 have names. |
| 43 | A11Y `F5` memo inline link under 24 px | Same page: "CLOSED in merge `72e199cf5`: the Memo Pad aside block and its `Open Import/Export` button were removed"; `MEMO-NOTE-OUT-2026-12-23.md` records the removed test. | No. The block and button are gone; there is no control to hit. |
| 49 | Security `F6` PBKDF2 floor MED | `SECURITY-AUDIT-2026-12-23.md`: "MED fixed ... New passphrase-export default is 600,000 ... old 210,000 files still open"; code read only. No test named. | No hit seen. No test pins 600,000; a test reading `DEFAULT_PBKDF2_ITERATIONS` settles it (a walk would not show it). |
| 61 | `MERGE-ONE-1` button said `Merge 1 Animals Into This App` | `MERGE-ONE-1-2026-12-22.md`: "Commit `52f3957f0` (code, tests and regenerated `KNOWLEDGE_BASE.md`)". No post-fix walk named. | Cannot tell without a walk. Walk: import one animal, the review button reads `Merge 1 Animal Into This App`. |
| 64 | `K3-POLISH-1` 16 px choice boxes and wrong calendar summary | `K3-POLISH-2026-12-22.md`: "Commit `0278b161e` (code and tests)"; before measurements only in the page, and "Bea's read of the new sentence ... is open". | Cannot tell without a walk. Walk: repeat-import and calendar reviews at 390 and 1280; choice boxes are at least 44 px and the summary reads `1 entry matches a saved breeding and starts on Skip.` |
| 69 | `MEMORY_JOGGER` doc breaks (`C01` and one more) | `MEMORY_JOGGER_FRESH_EYES_2026-12-21.md`: "Both fixes landed later in commit `0bea7547628def5bfc1951fdd5cbd0d5210198f8` and merge `5ea482d0b370e0a510413345929df62d824a546d`". | No keeper screen; this is an agent-only doc page. |
| 70 | `AGENTS.md` five factual breaks | `AGENTS_MD_FRESH_EYES_2026-12-22.md`: "The five factual breaks now fixed"; "Both paths were checked with `git ls-tree` against the submodule commit pinned on main". | No keeper screen; agent instructions only. |
| 71 | `LANDING.md` five BREAKs | `LANDING_FRESH_EYES_2026-12-22.md`: "Fix round on 2026-12-22 ... fixed all five BREAKs in `LANDING.md`"; each break is re-read against the tree. | No keeper screen; landing rules only. |

### All rows found

Proof type: **walk** = state page walk with screen and words; **test** = named test; **gate** = named command or check; **commit** = commit or merge only; **none** = only the word done.

| # | Defect | Marked done on | Proof type | Proof (quoted line) | Keeper risk |
| --- | --- | --- | --- | --- | --- |
| 1 | `WALK_FIRST_TIME 1` | `WALK_FINDINGS.md` fixed table | walk | "Seen in a browser at 390 and 1280 on the tree that commit `b0d9ea3dc` makes." | No hit seen. |
| 2 | `WALK_FIRST_TIME 5` | `WALK_FINDINGS.md` fixed table | walk | "Seen at both widths: `Parents` visible with no details group opened and Flint selectable as the Sire." | No hit seen. |
| 3 | `WALK_FIRST_TIME 11` | `WALK_FINDINGS.md` fixed table | walk | "Seen at both widths: no `workspace-danger` class or child, no console error." | No hit seen. |
| 4 | `TEN_MINUTES R4` / `KEEPER 7` Economics sentence | `WALK_FINDINGS.md` fixed table; `NEW-KEEPER-COPY-WALK-2026-12-22.md` | commit + walk | "Commit `5467b1eb8` ... no `src/` file contains `Turn on the Economics module`, and the breeding form shows no such sentence at 390 or 1280. No test pins its absence." | No hit today (sentence gone, module hidden). It could come back unseen because no test pins its absence. |
| 5 | `TEN_MINUTES C1` (`IMP-619`, `IMP-620`) | `WALK_FINDINGS.md` fixed table | test | "Named tests: `clears a red restore refusal when the keeper picks a file for the spreadsheet importer` ... `describeImportApplied` in `src/components/__tests__/importOutcomeMessages.test.tsx`". | No hit seen. |
| 6 | `EDGE` deletes, double taps, offline | `WALK_FINDINGS.md` fixed table | test | "The rendered-DOM tests named in W5, and `scripts/edge-case-probe.ts` / `scripts/edge-case-probe-3.ts`." | No hit seen. |
| 7 | `EMPTY-STATES-1` | `V4-SHAPE-19-CLOSED-WITHOUT-CHECK-2026-12-22.md` | test + walk | "Two red-first tests named in the state page (`never shows the dead no-Master-Task-List sentence when no tasks are generated`, `keeps archived animals out of the active show string until archived stock is included`), 141 related tests; later 390 walk ... 18 states pass". | No hit seen. |
| 8 | `FIRST-IMPORT-COPY-1` | Same page | walk | "Browser look at 390 and 1280 with console open; screenshots viewed then removed; focused 8 files / 186 tests". | No hit seen. |
| 9 | `IMPORT-RECEIPT-TOTAL-1` | Same page | test + walk | "Named red-first test `says plainly that a refused row is not in the receipt file-row total` ...; screenshots at 390 and 1280 on the fixed tree". | No hit seen. |
| 10 | `NEW-KEEPER-WALK-12-17-1` copy and layout | `NEW-KEEPER-COPY-WALK-2026-12-22.md` | walk | "Walked the changed copy at 390 × 844 and 1280 × 900 on the keeper build: Add Animal, Edit Animal, the Herd care journal, the breeding form, the kindling form, and the Import / Export hub". | No hit seen on those screens. |
| 11 | `MAIN-RED-AFTER-HUB-1` (items 1–5) | `V4-SHAPE-19-CLOSED-WITHOUT-CHECK-2026-12-22.md`; `NEW-KEEPER-COPY-WALK-2026-12-22.md` | test | "Items 1, 2, 3, 5: five focused test files / 136 tests" and item 4 "One test in `src/domain/__tests__/keeperSettingsSectionNames.test.ts` pins all six restore hints ... `pins all six restore hints to the exact words Settings -> Backup, Install & Shortcuts`". | No hit seen. |
| 12 | `PHASE A — docs/screenshots` | `V4-SHAPE-19-CLOSED-WITHOUT-CHECK-2026-12-22.md` | gate | "`audit:docs -- --check` and `verify:agent-doc-links` pass on clean tree". | Not a keeper defect; no keeper screen. |
| 13–17 | `S1`, `S2`, `S4`, `B1`, `B2` | `DEFECT-DONE-NO-CHECK-2026-12-21.md` | none | See the no-proof table above. | No; none is reachable by a keeper. |
| 18 | `KOFF-1` hidden module comes back active | `MODULE_KEEP_OFF.md` | gate | "`npm run verify:keep-off` ... Proof it is red on the defect and green on the real tree". | No hit seen. |
| 19 | `FRESH_EYES_EDGE_CASES.yaml` 14 `[DONE]` rows | `FRESH_EYES_EDGE_CASES.yaml` | test | "All fourteen rows are closed in this run: the first eight in the earlier landing (`82289f3e`) and the six follow-up rows in the fix commit named below"; evidence block names the tests (for example `restores the previous entries when a clearExisting restore...`); "re-verified on `843fa51a` ... tsc/lint=pass | verify:gates=pass". | No hit seen. |
| 20 | `TERMS-TWO-NAMES` 15 pairs | `TERMS-TWO-NAMES-2026-12-21.md`; `TERMS-TWO-NAMES-FIX-2026-12-21.md` | test + walk | "all 15 rows are fixed"; "The 26 focused test files were updated to the new strings and run before the source edits: 26 files failed, 43 tests failed. After ... all 26 files pass, 641 tests"; walked at 390×844 and 1280×900 on base `5782dc24b`. | No hit seen. |
| 21 | `ZOOM-SETTINGS-1` 21 clipped controls | `ZOOM-SETTINGS-1-2026-12-22.md` | test + walk | "fix 1 `ce8aa3b28` ... fix 2 `16790fe7b` ... fix 3 `b4ab5ef27`"; tests "`SettingsAndSyncScreen zoom reflow at 390 px` ... Both were red first on the source, then green"; "72/72 pass"; after screenshots listed. | No hit seen. |
| 22 | `ERROR-WORDS` 36 dead-end families (35 fixed; slow boot left a dead end) | `ERROR-WORDS-2026-12-21.md`; `ERROR-WORDS-FIX-2026-12-21.md`; `ERROR-WORDS-ROUND2-2026-12-21.md` | test + walk | "the 36 dead ends on this page were each rewritten ... 35 moved to OK; 1 (slow boot ...)"; "only the 36 test files that pin the changed words were run"; round 2 adds guard test `keeperFailureSentences.test.ts`; "390 wide walk ... reached six changed message families and saw the new words in each"; round 2 "All seven first-walk screens showed their new sentence." | No hit seen on rewritten rows. Slow-boot notice stays a dead end on purpose; it is not a closed row. |
| 23 | `ERR-DEADEND-PDF-HIDDEN-SCANNER-1` | `ERROR-FIX-PDF-SKIP-2026-12-21.md` | test | "**The failing check.** `src/components/__tests__/externalImporterPanel.render.test.tsx`"; "focused test file 12/12 PASS". | No hit seen. |
| 24 | `ERR-WRONG-WAY-GCAL-CONNECT-1` | `ERROR-FIX-GCAL-CONNECT-2026-12-21.md` | walk | "390 px and 1280 px look ... with the Google calendar-list request answered 401"; fix in `connectGoogleCalendarAction` lists writable calendars before setting connected. | No hit seen. |
| 27 | `SHAPE43-OFFLINE-SUFFIX-1` | `SHAPE-43-OFFLINE-DAY-2026-12-23.md` fixes table | walk | "Fix commit `aca7105cd` ... Keeper build `assets/index-CXUrnmPK.js` ... walked ... at 390 × 844 and 1280 × 900, 0 console errors. Breeding toast exact words: `... Saved on this device only. Not sent.`" | No hit seen. |
| 28 | `SHAPE43-BACKUP-OFFDEVICE-CLAIM-1` | Same page | walk | "Fix commit `048218f6d` ... walked ... at 390 × 844 and 1280 × 900 ... banner keeps `No copy saved off this device yet`". | No hit seen. |
| 29 | `NETWORK-HICCUP-STUCK-OFFLINE-1` | `SHAPE-72-NETWORK-FLAPS-2026-12-23.md` | walk | "fixed in `d7223b7b3`, landed on `origin/main` in `f7074c957`; the post-fix re-run above confirms the 200 ms hiccup no longer sticks" (re-run on landed build at 1280 × 900 and 390 × 844). | No hit seen. |
| 30 | `CAPTIVE-PORTAL-DEEP-LINK-1` | `SLOW-CAPTIVE-NETWORK-2026-12-23.md` | gate | "fixed in commit `0066fb762` (merged as `77683dad3`) by `src/sw.ts` and covered by `npm run check:captive-portal-deep-link`". | No hit seen; the check is a command, not a browser walk. |
| 31 | `STORAGE-FULL-BACKUP-SILENT-1` | `STORAGE-FULL-2026-12-23.md` | test + walk | "Fix landed: merge `d8c8cd3bc` (commit `b9d9060d3` ...)"; "Run 2 verdict: MET after merge `d8c8cd3bc`"; focused 3 files / 73 tests. | No hit seen. |
| 32 | `STORAGE-FULL-FIRST-RUN-STALL-1` | `STORAGE-FULL-FIRST-RUN-STALL-1-2026-12-25.md` | test (contradicted) | "added one test, `shows the storage-full alert and recovery door on step 3 when Finish setup is refused` ... 30/30" (fix commit `384aaa441`, merge `decbea1f0`). The later walk `STORAGE-FULL-FIRST-RUN-WALK-2026-12-25.md` on `8565af04` says: "no alert within 30,028 ms" (items 3a, 3c FAIL); click banner button: "URL went `/` → `/import-export/` ... screen stayed `Welcome to The Free Pedigree Project` (`GETTING STARTED · STEP 3 OF 3`)" (item 4 FAIL). | **Yes. A keeper can still hit it today.** Under full storage `Finish setup` shows no new alert and no alert button; the banner's `Open Recovery & Backups` changes the URL but leaves the keeper on step 3. The component test passes only because its mock returns `'storage-full'`; `App.tsx:940-942` swallows the outcome and `workspaceRoutes.ts:116-121` holds the wizard on every route. Next job: new work order to fix both in `App.tsx` and the route hold, then repeat the walk. |
| 33 | `UPDATE-MID-BACKUP-WRITE-1` | `UPDATE-DURING-SAVE-2026-12-23.md` | test + walk | "Fixed in `UPDATE-MID-BACKUP-WRITE-1` (commit `705b3d570`, merge `6322e483c`)"; test "`waits for a backup write to finish, then applies the waiting update` ... failed before the fix ... passes after it"; "The repeat walk on `4b2a2d0b9` confirms the fix in Run 1 and Run 2." | No hit seen. |
| 34 | Update card enabled while a write is pending (related gap, no ID) | Same page | walk | "The button is now disabled by `disabled={hasOpenModal || databaseWritePending || pwaUpdate.applying}` at `src/App.tsx:1130`; `Later` still works (click hid the card in both repeat runs)". | No hit seen. |
| 35 | `BACKUP-PARTIAL-FILE-1` | `UPDATE-DURING-SAVE-2026-12-23.md`; `SHAPE-30-TAB-CLOSE-MID-WRITE-2026-12-23.md` | test | "Landed in merge `c47abe170` (commit `17f3c8b81`)"; later `backupPartialFile.test.ts` "(a 0-byte leftover is gone on the next open and a file with bytes is kept)". | No hit seen in the test; no browser walk. |
| 36 | `TAB-CLOSE-SAVE-A-BACKUP-NO-NOTICE-1` | `SHAPE-30-TAB-CLOSE-MID-WRITE-2026-12-23.md` Settled | test | "fixed ... in merge `bbbdd853` (code commit `8ae44ecc4`)"; "`src/hooks/__tests__/opfsVaultActions.test.ts` (a cut or refused `Save a backup` leaves the marker, the next open shows the line, and a successful save clears it)". The page says "No browser re-walk was run for this fix". | Cannot tell without a walk. Walk: close the tab while `Save a backup` holds its close, reopen; Herd banner shows `Your last backup did not finish. Nothing was changed. Open Recovery & Backups and save again.` |
| 37 | `TAB-CLOSE-SAVE-A-BACKUP-0B-LEFTOVER-1` | Same page | test | "`src/storage/__tests__/backupPartialFile.test.ts` (a 0-byte leftover is gone on the next open and a file with bytes is kept)"; "fixed" in merge `bbbdd853` (commit `8ae44ecc4`). No browser re-walk. | Cannot tell without a walk. Walk: close the tab while `Save a backup` holds its close, reopen; `/backups` holds no unindexed 0-byte `manual-vault-*.vault.zip`. |
| 38 | `COUNT-S12-01` Home card `3 Does Due Soon` named 2 does | `COUNT-S12-01-2026-12-24.md` | walk | "on the keeper build the card reads `3 Does Due Soon` and accounts for all 3 (`+1 more`), and with 8 due does reads `8 Does Due Soon` and accounts for all 8 (`+6 more`) ... at 390 px and 1280 px"; "No new test (manual check only ...)". | No hit seen in the walk. No test pins the `+N more` line; it could regress unseen. |
| 39 | A11Y `F1` controls under 24 px | `A11Y-PREFLIGHT-2026-12-23.md` | test | "FIXED in merge `ad5241fd8` ... `desktopTargetSizes.test.ts` covers both rules." | No hit seen. |
| 44 | Security `F1` PDF Flate bomb HIGH | `SECURITY-AUDIT-2026-12-23.md` | test | "HIGH fixed in `@askkim/offline-pwa-engine` 0.1.0-alpha.5, landed in A3-5 merge `96b449df69799f5dcde2bb4b3d0a3273806440c0`"; pinned by `archiveAndCsvUtilsRefusals.test.ts`. | No hit seen. |
| 45 | Security `F2` photo decoded before dimension check MED | Same page | test | "MED fixed in merge `d35f060b2` (commit `c1337ac26`)"; test `webImageOptimizer.test.ts` "rejects a tiny image ...". | No hit seen. |
| 46 | Security `F3` ICS size and event caps MED | Same page | test | "MED fixed in merge `d35f060b2` (commit `c1337ac26`)"; test `calendarImportModalArms.render.test.tsx` "refuses an oversized calendar file ...". | No hit seen. |
| 47 | Security `F4` SQLite row cap MED | Same page | test | "MED fixed in merge `00eacd950` (commit `47a39822d`)"; test `sqliteSnapshotReaders.test.ts`. | No hit seen. |
| 48 | Security `F5` JSON collection caps MED | Same page | test | "MED fixed in merge `00eacd950` (commit `47a39822d`)"; test `domainEngineResiduals.test.ts` "refuses a backup with one entry over any collection ...". | No hit seen. |
| 50 | Security `F7` ZIP forged-size truncation LOW | Same page | test | "LOW fixed in `@askkim/offline-pwa-engine` 0.1.0-alpha.5, landed in A3-5 merge `96b449df69799f5dcde2bb4b3d0a3273806440c0`"; pinned by `archiveAndCsvUtilsRefusals.test.ts`. | No hit seen. |
| 51 | `SEC-FIX-SQLITE-IDENT-1` unquoted SQLite identifier INFO | `SECURITY-PASS-DB-INPUT-2026-12-23.md` | test | "Fixed on main before this page landed: `eae6795c4` (merge `e5fdf9629`) quotes the imported SQLite identifier and adds `webSqliteSchema.test.ts` coverage". | No hit seen. |
| 52 | Personal Barn B3: `W1-1`, `W1-2`, `W1-4` | `PERSONAL-BARN-B3-GOOGLE-CALENDAR-2026-12-22.md` | walk | "W1-1, W1-2 and W1-4 are closed"; keeper build walked at 390 and 1280, screenshots listed; "W1-3 is still blocked because no Google OAuth client ID ships" (open, not a row). | No hit seen on the walked screens; steps after connect were not walked and are not claimed. |
| 53 | Personal Barn B5: `W3-1`, `W3-2`, `W3-3` | `PERSONAL-BARN-B5-2026-12-22.md` | walk + test | "all three B5 gaps closed"; shots at 390 and 1280 show `Ear Number` label and placeholder, one-press save toast, visible `Doe`/`Owned`; "Targeted suite: 12 files / 288 tests". | No hit seen. |
| 54 | Personal Barn B4: `W2-1`, `W2-2` | `V4-B4-BREEDING-NESTBOX-GAPS-2026-12-22.md` | walk + test | "W2-1 and W2-2 are closed in source with focused tests and 12 browser screenshots at 390 × 844 and 1280 × 900"; tests expect `Do Tasks` → `onOpenSpecies('Rabbit', 'tasks')` and `Due ${date}`. | No hit seen. |
| 55 | Backup / restore / CSV: `W4-1`, `W4-2`, `W4-3` | `BACKUP-RESTORE-CSV-2026-12-22.md` | walk | "Browser walk at 390 × 844 and 1280 × 900"; result card in view; "`Saved ... to your browser's Downloads folder (293 animals, 1 embedded photo).` at both widths". | No hit seen. |
| 56 | `CORRUPT-STRING-ACCEPTED-1` | `CORRUPT-STRING-ACCEPTED-2026-12-22.md` | walk | "landed on `origin/main` as merge `50b5cc561` (`89283a01d`)"; "Walk at 390 × 844 and 1280 × 900" with refusal and unsealed-warning sentences. | No hit seen. |
| 57 | `CONFLICT-WORDS-1` | `CONFLICT-WORDS-2026-12-22.md` | walk | Keeper build walked (`commit b06a0182`), screenshots `conflict-390.webp`, `after-reload-390.webp` and 1280 set. | No hit seen. |
| 58 | `RECOVERY-WARNING-ORDER-1` | `RECOVERY-WARNING-2026-12-22.md` | walk | Keeper build walked (`commit 3edc682c`); "A sealed backup still restores at once with no warning." | No hit seen. |
| 59 | `PHOTO-UPLOAD-REFUSAL-1` | `PHOTO-UPLOAD-REFUSAL-2026-12-22.md` | walk | Keeper build walked (`commit cc83ce3a`); screenshots under `PHOTO-UPLOAD-REFUSAL-2026-12-22/`. | No hit seen. |
| 60 | `PEDIGREE-PICKER-SEARCH-1` | `PEDIGREE-PICKER-SEARCH-1-2026-12-22.md` | walk | "Code commit `24445160e` (code and tests)"; keeper build walked (`commit 0deee8e6`). | No hit seen. |
| 62 | `DUPLICATE-ROW-CONFLICT-1` | `DUPLICATE-ROW-CONFLICT-2026-12-22.md` | walk | "What the walk proved at 390 × 844 and 1280 × 900". | No hit seen. |
| 63 | `TWO-TAB-OVERWRITE-GAP-1` | `TWO-TAB-OVERWRITE-GAP-2026-12-22.md` | walk | "fix code commit `94422da08`"; "The conflict alert now names every field the overwrite replaces before it writes". | No hit seen. |
| 65 | `PHOTO-PERSIST-HARDENING-1` | `PHOTO-PERSIST-HARDENING-1-2026-12-23.md` | test | "`src/hooks/__tests__/animalsCrud.test.ts`: orphan-free test and persist-once test. 33 tests pass." | No hit seen in tests; no browser walk named. |
| 66 | `NARROW-DENSE-FIX-1` rows `R1`, `R2` | `NARROW-DENSE-FIX-1-2026-12-24.md` | walk | "Both rows met at 320 × 568"; before and after screenshots in `NARROW-DENSE-FIX-1-2026-12-24/`. | No hit seen. |
| 67 | `PEDIGREE-CARD-FIT-1` | `PEDIGREE-CARD-FIT-1-2026-12-24.md` | walk | Before/after table: "390 × 844 | 0/15 (truncate) | 0.0 px ... unchanged (truncate per card)"; 320 after screenshots. | No hit seen. |
| 68 | `PRINT-DATE-LOCAL-DAY-1` | `PRINT-DATE-LOCAL-DAY-1-2026-12-24.md` | walk + test | Before shape 34: certificate `Issued Jan 1, 2027`; after this walk: `Issued Dec 31, 2026` and `Generated Dec 31, 2026`; focused 3 files / 23 tests. | No hit seen. |

### The three rows most likely to hurt a keeper

1. **`STORAGE-FULL-FIRST-RUN-STALL-1`** (#32) — marked fixed with a component test, but its own browser walk on the landed build fails items 3a, 3c and 4. A keeper with full storage taps `Finish setup` and gets no new alert; `Open Recovery & Backups` changes the URL but stays on Getting Started step 3. Next job: new work order for the `App.tsx` outcome wire and the first-run route hold, then repeat the walk.
2. **A11Y `F3` Add Task blank submit** (#41) — marked fixed in merge `c5296ad0b` by source read only, with no named test or walk. A screen-reader keeper who submits a blank task title may get no announced error. Next job: a rendered test that asserts `aria-invalid` and the `Task title is required.` alert.
3. **`TAB-CLOSE-SAVE-A-BACKUP-NO-NOTICE-1`** (#36) — its fix has a named test but no browser re-walk on a landed build. If it fails, a keeper who closes the tab while `Save a backup` holds its close gets no notice that the backup did not finish, so they may trust a backup that does not exist. Next job: browser re-walk of the `Save a backup` tab close on a landed build.

### Next jobs named by this sweep (not done here)

- `STORAGE-FULL-FIRST-RUN-STALL-1`: new work order for the `App.tsx` outcome wrapper and `workspaceRoutes.ts` first-run hold; the existing work order is not enough.
- `SHAPE7-FIRST-RUN-DEFECTS-1`: add a named red-first test for `SHAPE7-ACCEPT-DEFAULT-1`, and a 1280 look at step 3 for that row (its walk was at 390 only). Both post-fix walks are now done: row 25 at 390 and row 26 at 390 and 1280.
- A11Y `F2`, `F3`, `F4`: add rendered tests for the footer landmark, the Add Task error alert and the four hidden input names.
- `K3-POLISH-1`: add after-fix measurements of the review choice targets and the calendar summary sentence.
- `TAB-CLOSE-SAVE-A-BACKUP-NO-NOTICE-1` and `-0B-LEFTOVER-1`: browser re-walk of the `Save a backup` tab close on a landed build.
- `TEN_MINUTES R4` and `COUNT-S12-01`: add a test that pins the absent Economics sentence and the `+N more` line.

## PART 2 — FOR AI / DEVELOPERS

- **What was read:** `docs/agent/state/REMAINING_WORK.md`; `docs/agent/known-red-tests.json`; both earlier shape 19 sweeps (`DEFECT-DONE-NO-CHECK-2026-12-21.md`, `V4-SHAPE-19-CLOSED-WITHOUT-CHECK-2026-12-22.md`); `docs/agent/reports/WALK_FINDINGS.md`; `docs/agent/FRESH_EYES_EDGE_CASES.yaml`; `docs/agent/state/MODULE_KEEP_OFF.md`; the dated state and findings pages with a closing word in a table row or a defect-ID status line, and the fix-round state pages named in the table above; `docs/README.md`, `docs/agent/README.md` and `docs/agent/LIVE_DOCS.txt` index rows.
- **Scope rule:** a row is one defect ID, one named register row, or one register block (count stated in the Counts table). Open defects, plan rows, refactors, owner-queue items, pure before/after logs without a closed defect row, and `.yaml` plan statuses outside the two named lists are not rows.
- **Page limit:** the tree holds 654 state pages and 100 findings pages. The sweep read the named lists and every page the closing-word/defect-ID search matched; it did not open every dated page that carries no closed defect row (for example fresh walk logs and scorecards). A fix log that only says "fixed" with no defect ID or proof was not counted.
- **No app code, test, gate, prompt or `AGENTS.md` was touched; nothing found was fixed here.**
