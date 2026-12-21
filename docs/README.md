# Documentation Index

Where to read and where to write. The top-level `README.md` is the front door; this page is the map
for everything behind it.

## PART 1 — FOR HUMANS

What the app is, and how to run it: [the front page](../README.md).

What ships in V3: `AskKim/buffy` `V3_SHIPPABLE_SURFACE.md`.

What still needs a person before V3: [FRIEND_READY_FLOOR.md](https://github.com/AskKim/buffy/blob/main/agent/FRIEND_READY_FLOOR.md).

What only you can decide: [the owner queue](../src/domain/humanAttentionRegister.ts).

The rules every assistant follows: [the rules pages](./agent/rules/).

What the walks found: [WALK_FINDINGS.md](./agent/reports/WALK_FINDINGS.md).
## PART 2 — FOR AI / DEVELOPERS

## Read this first

| Document | What it answers |
| --- | --- |
| [`agent/findings/ICS_TITLE_VARIANTS_2026-12-20.md`](./agent/findings/ICS_TITLE_VARIANTS_2026-12-20.md) | Finding ICS-TITLE-VARIANTS-1 on fresh `origin/main` `d2101d43c`: real ICS title shapes seen today, one-animal and no-pair titles stay skipped for the keeper to read and the app does not pick a mate, `?` parents stay skipped with Create disabled, both-animal titles match or offer create once per import, and a wording proposal only for both-animal rows; no app code changed. |
| [`agent/findings/ZOOM_REFLOW_2026-12-20.md`](./agent/findings/ZOOM_REFLOW_2026-12-20.md) | Report-only zoom reflow look on fresh `origin/main` `d62025d4c`: Pedigree, Add animal form, Shows and Reports at 390 wide at 200% and 400% browser zoom; clipped controls per screen 21/24, 8/19, 10/23, 37/41; 18 screenshots under `docs/agent/state/zoom-reflow-2026-12-20/`; Add animal form confined to a 48 px scroll slot; no page scrolls sideways; no source or copy changed. |
| [`agent/findings/ZOOM-CONTROL-WALK-2026-12-21.md`](./agent/findings/ZOOM-CONTROL-WALK-2026-12-21.md) | Read-only per-control zoom walk on fresh `origin/main` `7178641c5`: 195 controls checked at 390 px and 1280 px at 200% and 400% (690 control checks), 81 clipped checks across 55 controls; top bar, bottom nav and sample dialog clean; preview panel hidden overflow clips its controls; no app code changed. |
| [`agent/findings/BRANCH_TRIAGE_2026-12-20.md`](./agent/findings/BRANCH_TRIAGE_2026-12-20.md) | Report-only remote branch triage on fresh `origin/main` `8603d41d8`: 340 remote branch refs at measurement (339 non-main); 170 merged into `main` (103 other plus 67 landed `queue-*`/`freebuff/*`/`failed-*` leftovers on 66 commits), 53 stale with unique work older than 7 days, 116 with unique work newer than 7 days, and 25 cross-cutting odd refs (`main` protected, 5 names with `!`, 2 malformed ids, 4 merge-only tips and duplicate refs on shared commits); no branch over GitHub's ref length limit; no branch deleted, renamed or pushed. |
| [`agent/findings/KEEPER-ERROR-MESSAGES_2026-12-20.md`](./agent/findings/KEEPER-ERROR-MESSAGES_2026-12-20.md) | Keeper error and warning message walk on fresh `origin/main` `06734cdb9`: 64 message families that already tell the keeper the next step and 36 named dead ends (`ERR-DEADEND-*`) that do not (1 common, 25 uncommon, 10 only when something is broken), each with screen, action, cause and a plain sentence to add; Admin, Developer, dev preview and hidden modules excluded; report-only, no app code changed. |
| [`agent/findings/OFFLINE-SWITCH-NETWORK-WALK_2026-12-20.md`](./agent/findings/OFFLINE-SWITCH-NETWORK-WALK_2026-12-20.md) | Read-only offline-switch network walk on fresh `origin/main` `f984f5928`: every outbound request with sender, trigger, switch check and no-network result; 9 named defects, 4 reachable in keeper V3 (`OFFLINE-SW-BROWSER-UPDATE-1`, `OFFLINE-GCAL-READ-1`, `OFFLINE-GCAL-TOKEN-1`, `OFFLINE-EXTERNAL-LINKS-1`) and 5 in dev/Admin/audit-only code; weather, cloud folder sync, installer builds and app-driven update checks are held; no app code changed. |
| [`agent/findings/DEFECT_DONE_WITHOUT_CHECK_SWEEP_FRESH_EYES_2026-12-20.md`](./agent/findings/DEFECT_DONE_WITHOUT_CHECK_SWEEP_FRESH_EYES_2026-12-20.md) | Shape 19 done-without-check sweep on fresh `origin/main` `25d07ca12` and `AskKim/staging` `main` `daef977`: 137 `[DONE]` rows in 14 staging plan files checked (0 `[DONE]` rows in `docs/agent/state/`); no check found for 5 rows — OPFS pool rows S1, S2, S4 (adapter, probe, lease and tests absent; pool driver not shipped) and retired plan-tooling rows B1, B2 (freshness scripts and `verify:plan-freshness` gone); no keeper can hit those 5 today; Android phone proof and real Windows runs remain open elsewhere; report-only. |
| [`agent/state/IMPORT-RECEIPT-TOTAL-2026-12-20.md`](./agent/state/IMPORT-RECEIPT-TOTAL-2026-12-20.md) | Import receipt refused-row total fixed on fresh `origin/main` `7bdd0cb64`: keeps the existing lines and adds `Refused: 1 row — not in the 6-row file total above (named in the preview warning).` only when a row was refused; red test first, 390 and 1280 screenshots, no change to parsing, refusals or the preview warning. |
| [`agent/state/EMPTY-STATES-2026-12-20.md`](./agent/state/EMPTY-STATES-2026-12-20.md) | `EMPTY-STATES-1` on fresh `origin/main` `525f7ff4f`: verified the Economics, Mileage and Settings empty-state fixes already on main; removed the dead Master Task List hint in `PairingLoggerSection` and stopped passing the full herd as `activeAnimals` in `ShowsScreen`; two red-first tests, 141 related tests pass, no count, filter or stored value changed. |
| [`agent/state/BREED-PICKER-SR-2026-12-20.md`](./agent/state/BREED-PICKER-SR-2026-12-20.md) | `BREED-PICKER-SR-1` on fresh `origin/main` `692cca3fa`: folded the Open / Close Breed options toggle into the combobox as a pointer-only `aria-hidden` arrow; red-first tests show one field for a screen reader, 78 related tests pass, Add Rabbit tree checked at 390 and 1280 (comboboxes `Breed` and `Variety / Color`, no options button), R3-3 Tab order and arrow/Enter behavior kept. |
| [`agent/state/POLL-LIST-GATE-GAP-2026-12-20.md`](./agent/state/POLL-LIST-GATE-GAP-2026-12-20.md) | `POLL-LIST-GATE-GAP-1` on fresh `origin/main` `ff60db153`: page numbered items 9 -> 11 after adding `WT_POINTERS.md` and the Dev chat box artifact; gate `REQUIRED_READS` 11 -> 13 and pass line prints the live count; wake card item made conditional, wake README read order matches `POLL_LIST.md`, no new gate or CI change. |
| [`agent/state/DOC-CLAIMS-STALE-PATHS-2026-12-20.md`](./agent/state/DOC-CLAIMS-STALE-PATHS-2026-12-20.md) | Stale doc claims fixed on fresh `origin/main` `d63e56399`: `check:doc-claims` 29 before, 0 after; dead paths in `COVERAGE.md`, R3 hooks and R4 screen-tests findings replaced with plain words naming deletion commits `9a64d3a1a`, `3e8084da3` and `524e1a19f`; no page deleted, no source or check changed. |
| [`agent/state/w7-duplicate-helpers-2026-12-19.md`](./agent/state/w7-duplicate-helpers-2026-12-19.md) | W7 cleanup job on fresh `origin/main` `83d64df86` (rebased onto `64518157d`): new `npm run scan:duplicate-helpers` re-ran the old 34-name scan and found 91 non-test helper names with different bodies (361 with tests); merged safe duplicates `parseDollarsToCents`, `isValidYmdIso`, `chartXAt` (was `xAt`), `sha256HexPure`/`rotr`, engine `toUint8Array` and `detectDelimiter` into existing homes with public exports kept, focused 9 files / 115 tests pass, `npx tsc --noEmit` pass, budget pass both directions with no ceiling changed (dev preview base `/A3-5/` 114 chunks / 663 edges / 133 entries / 4953 KiB, boot 23 / 1217 KiB; keeper base `/` 106 / 617 / 126 / 4602 KiB, boot 23 / 1213 KiB); 85 non-test names left with grouped reasons, including `getTouchMetrics` (raw client vs viewport coordinates); plan moved to `AskKim/staging` on main before landing, so the old A3-5 plan row was not kept. |
| [`agent/state/google-oauth-redirect-setup-2026-12-19.md`](./agent/state/google-oauth-redirect-setup-2026-12-19.md) | 2026-12-19 09:01 CST Google OAuth redirect look/fix job finished on fresh `origin/main` `64518157d`: proved every redirect builder (Calendar/Tasks and cloud app-folder browser paths, desktop loopback, Android custom scheme), build-time `VITE_GOOGLE_CALENDAR_OAUTH_CLIENT_ID` read and workflow passthrough, no hardcoded production origin or client ID, and the Android return `org.askkim.wrapper.oauth:/oauth2redirect`; found and fixed `OAUTH-REDIRECT-BASE-1` — both browser builders now use `import.meta.env.BASE_URL` so Settings/Import-Export sign-in returns to `https://askkim.github.io/A3-5/` or `https://askkim.github.io/Pedigree/`; copy-ready Google console JavaScript origin and four redirect URIs; code fix on `main` as `75e8141e9`; red-first 3 failed then 6 focused files / 227 tests and `tsc` pass; `/Pedigree/` build proof; `verify:gates` timed out locally at 295 s; state page and README rows landed through Merge Train. |
| [`agent/findings/HERD_KEEPER_WALK_2026-12-19.md`](./agent/findings/HERD_KEEPER_WALK_2026-12-19.md) | One rabbit keeper walk of the Herd screen on the public preview `https://askkim.github.io/A3-5/`, build `HM1EDT_P` (`f5b4aff8`, built 2026-12-19 20:11), at 390 × 844 touch emulation and 1280 × 900, with the built-in sample herd (293 animals): search, filters, sort/group, Ivy's card checked against Edit, Pedigree and Birth Cert, add/edit/delete; 27 screenshots; 16 findings worst first (Age filter has no `All` and hides 4 Juniors while Sex/Age/Breed counts disagree with rows, card `14/14 3-gen (100%)` vs Pedigree not eligible and 8 missing ARBA fields, `Restore to Active` no-op on Active, bulk delete confirm has no warning, no for-sale control, phone sort/view controls below the list), and the 2026-12-15 findings now fixed. |
| [`app/README.md`](./app/README.md) | Documents the app itself reads, with the admin ones under `admin/`; Kim's 2026-12-19 ruling: these pages are app requirements, so they stay in A3-5 while their reader needs them. |
| [`repo/README.md`](./repo/README.md) | The repo-admin pages that cannot move: one line per load-bearing page, its reader and why it stays in A3-5, plus where docs pages sit. |
| [`agent/findings/CODE_REVIEW_IMAGES_2026-12-20.md`](./agent/findings/CODE_REVIEW_IMAGES_2026-12-20.md) | Image/junk chunks D1-D3 and T6 first review and 2026-12-20 two-pass action under the ruling that findings pages are not load-bearing: removed 240.22 MB (1,999 files) total, including the 25.93 MB decision block cleared in the second pass (D1 all 86.22 MB, D2 125.21 MB, D3 22.77 MB, T6 6.02 MB); left 27.31 MB — live D2 15.10 MB, D3 findings text 0.29 MB, two D3 24-hour-hold folders 3.88 MB, `public/` 8.04 MB including `public/ocr`; 163 buffy pages listed with lost images/folders. |
| [`agent/findings/CODE_REVIEW_R1_DOMAIN_2026-12-20.md`](./agent/findings/CODE_REVIEW_R1_DOMAIN_2026-12-20.md) | Code review R1 domain chunk on fresh `origin/main` `ac46a1d01` (442 files, 437 code: 175 production + 262 tests, 5.33 MB): 18 duplicate-code groups, 3 test-only files (2 remove candidates), 16 low-value tests, 12 broken path occurrences over 8 targets, and 17 token-cost items; report-only, no fixes. |
| [`agent/findings/CODE_REVIEW_R2_STORAGE_2026-12-20.md`](./agent/findings/CODE_REVIEW_R2_STORAGE_2026-12-20.md) | Read-only storage chunk review on fresh `origin/main` `550bdd881`: 16 duplicate groups (45 copies, 29 redundant), 0 files nothing needs, 53 tests to delete (34 mock-only, 8 visible-code-only, 11 duplicate-assertion copies; 27 exact-assertion groups / 59 tests found), 2 broken comment paths, 56 files >= 400 lines (21 source, 35 tests), 13 exact duplicate blocks; no code changed. |
| [`agent/findings/CODE_REVIEW_R3_HOOKS_2026-12-20.md`](./agent/findings/CODE_REVIEW_R3_HOOKS_2026-12-20.md) | Read-only R3 hooks test review on fresh `origin/main` `550bdd881`: 188 files under `src/hooks` (2,018,328 bytes), 113 test files (+3 support files in test folders), 1,369 declared tests; 110 files earn their place, 3 files earn nothing (9 tests saved, deletable whole), 0 broken or blind files; proof lines for each leftover file, no fixes. |
| [`agent/findings/CODE_REVIEW_R4_SCREEN_TESTS_2026-12-20.md`](./agent/findings/CODE_REVIEW_R4_SCREEN_TESTS_2026-12-20.md) | R4 screen-tests review on fresh `origin/main` `ac46a1d01`: 251 test files under `src/components` (`src/screens` absent), 2,853 declared tests; 228 files earn their place, 23 files earn nothing (83 tests saved, deletable whole), 0 broken or blind. On 2026-12-20 the 23 dead files were deleted; five one-line assertions moved to staying tests and the rest were already covered, with a done table on the page. |
| [`agent/findings/CODE_REVIEW_R5_SCREENS_2026-12-20.md`](./agent/findings/CODE_REVIEW_R5_SCREENS_2026-12-20.md) | Code review R5 screens chunk on fresh `origin/main` `8603d41d8`: `src/screens/` is absent, so read the 117 files at the root of `src/components/` (116 production + 1 README, 0 tests, 56,376 lines / 2,450,129 bytes); measured optimization table with 8 rows and 3 highest-value cuts (largest: the dead header install button file plus two exclusive tests, 310 lines / 12,669 bytes), 6 duplicate groups, 1 test-only remove candidate, 7 stale or contradictory statements, 7 screen code/doc disagreements; report-only. |
| [`agent/findings/CODE_REVIEW_R6_FEATURES_2026-12-20.md`](./agent/findings/CODE_REVIEW_R6_FEATURES_2026-12-20.md) | Code review R6 feature folders on fresh `origin/main` `feff9585d`: `src/features/` (32 files) plus the 23 feature folders under `src/components/` (202 files) = 234 files (219 production, 14 tests, 1 README, 2.46 MB); 21 duplicate groups (including 7 unused lazy panel declarations in live files), 0 files that could go whole, 16 low-value tests, 6 doc statements; report-only. |
| [`agent/findings/CODE_REVIEW_R7_APP_SHELL_2026-12-20.md`](./agent/findings/CODE_REVIEW_R7_APP_SHELL_2026-12-20.md) | Code review R7 app and shell chunk on fresh `origin/main` `ac46a1d01` (121 files: 116 under `src/app/` plus 5 shell files, 48 test files, 444 declared tests): 19 duplicate groups, 2 test-only remove candidates, 17 weak tests, 17 stale or contradictory statements, and 12 broken-link occurrences over 8 targets (6 moved, 1 deleted, 1 wrong link); report-only, no source changed. |
| [`agent/findings/CODE_REVIEW_R8_ENGINE_UTILS_NATIVE_2026-12-20.md`](./agent/findings/CODE_REVIEW_R8_ENGINE_UTILS_NATIVE_2026-12-20.md) | Code review R8 engine, features support, utils and native chunk on fresh `origin/main` `2432b5342`: 164 files (88 production, 71 tests, 4 READMEs, 1 JSON, 45,763 lines, 1,627,235 bytes); 29 duplicate groups, 0 files that could go whole, 53 low-value tests, 23 doc statements; report-only. |
| [`agent/findings/CODE_REVIEW_T1_SCRIPTS_2026-12-20.md`](./agent/findings/CODE_REVIEW_T1_SCRIPTS_2026-12-20.md) | Code review T1 scripts root chunk on fresh `origin/main` `eb5de244a` (149 root files: 126 TS, 9 MJS, 2 SH, 1 PY, 10 JSON, 1 README; 1,727,674 bytes / 39,473 lines): 21 exact duplicate groups (8,288 B / 315 L redundant), 8 runnable scripts with no production caller (3 unheld leftovers 77,843 B), 40 of 138 runnable scripts with no direct package entry, 17 stale references over 16 targets, token cost 431,918 estimated tokens (median import closure 18,668 B); report-only, no files changed or deleted. |
| [`agent/findings/CODE_REVIEW_T2_SCRIPTS_LIB_2026-12-20.md`](./agent/findings/CODE_REVIEW_T2_SCRIPTS_LIB_2026-12-20.md) | Code review T2 scripts lib and fixtures chunk on fresh `origin/main` `108fb6c05` (22 production lib files 185,643 B / 4,267 L plus 7 fixture files 52,239 B / 1,929 L = 29 files 237,882 B / 6,196 L): 3 duplicate groups in chunk plus 1 root reimplementation still present, 9 exact duplicate function bodies (2,570 B / 70 L redundant), 33 function/const and 30 type exports with 0 importers (6 dead declarations 1,721 B / 33 L), 0 live broken references (1 historical mention, 1 stale fixture README block), token cost 237,882 B / ≈59,471 estimated tokens (median helper closure 7,214 B), 3 unread fixture files (104 B) plus stale README block (535 B); report-only, no files changed or deleted. |
| [`agent/findings/CODE_REVIEW_D4_AGENT_TEXT_2026-12-20.md`](./agent/findings/CODE_REVIEW_D4_AGENT_TEXT_2026-12-20.md) | Code review D4 agent text chunk on fresh `origin/main` `4708255af`: 118 Markdown pages, 2,978,603 bytes (≈744,651 estimated tokens); boot path 73,538 B A3-5 (≈18,384 tokens) and 133,187 B with buffy pages (≈33,297 tokens); 8 repetition groups, 11 stale pages or patterns, 0 unread pages, 0 broken Markdown links, 29 dead path claims (26 in R3/R4 review pages, 3 in COVERAGE.md), 7 leftovers; report-only. |
| [`agent/findings/STANDING_CHECKS_2026-12-20.md`](./agent/findings/STANDING_CHECKS_2026-12-20.md) | Shape 15 standing checks audit on fresh `origin/main` `0887baa05`: 108 checks sorted from `scripts/gates.json` (56), package `verify:*` and `check:*` outside gates (25, including the deep `verify:merge-integrity`), and `.github/workflows/` checks not listed there (27); each row gives what it asserts, the break it catches, cost and one of three proof classes; update: `verify:landing-merge` now runs on every landing (3.8s) and proves the landing merge kept every file and newer copy its parents had, beside the old deep 179.2s audit; three least proof for cost were `verify:merge-integrity` replace with a cheaper fact check, repo-ops build-hygiene remove, repo-ops repo-health keep; `check:doc-claims` reports 18 stale claims on base. |
| [`agent/findings/IDLE_SHAPE_READ_1_2026-12-20.md`](./agent/findings/IDLE_SHAPE_READ_1_2026-12-20.md) | Read-only check of every open row in `AskKim/staging` `plans/` against `AskKim/A3-5` and `AskKim/staging` `origin/main`: 92 open rows checked, 19 with a stale path or retired command; one line per bad row. |
| [`agent/findings/BOOT_NAMES_SWEEP_2026-12-20.md`](./agent/findings/BOOT_NAMES_SWEEP_2026-12-20.md) | Boot-read files swept for retired commands and moved pages: three stale names fixed (`AGENTS.md` land-cleanup link, the deleted `adminPlanRunSummary` row in `docs/README.md`, and the deleted-file example in `LANDING.md`); plans-queue wording in `LANDING.md` left alone and listed. |
| [`agent/findings/MERGE_TRAIN_STALL_2026-12-20.md`](./agent/findings/MERGE_TRAIN_STALL_2026-12-20.md) | Merge Train stall diagnosed on `origin/main` `ac46a1d01`: `push` runs 70 success / 48 failure / 175 pending-cancelled and only 5 `schedule` runs in about 20 hours; drains froze `main` with FATAL on a 256-byte `failed-*` ref (run 50600202934, GH005), FATAL on a vanished queue branch (run 50602144101), and a 15-minute budget exit with 1 landed and 12 deferred (run 50598500759); fixed `scripts/merge-train.ts` only (shortest-name primary, safe too-long quarantine, skip vanished branch); no workflow, gate or budget changed. |
| [`agent/findings/HEALTH_REFERENCE_SPECIES_WALK_2026-12-20.md`](./agent/findings/HEALTH_REFERENCE_SPECIES_WALK_2026-12-20.md) | One keeper walk of the Health Reference panel on the built audit app (`ac46a1d0`) at 390 × 844 and 1280 × 900 with the sample herd for all 11 offered species: each species picker value, panel heading and species-matched manuals, 22 screenshots; one defect proved (`doesReferenceMatchSpecies` matches by substring), so Cat gets the Cattle manual, Cattle gets the Feline manual, Guinea Pig gets the Swine / Pig manual, Horse is not selectable; no source change. |
| [`agent/findings/docs-no-reader-2026-12-19.md`](./agent/findings/docs-no-reader-2026-12-19.md) | Docs with no reader audit on fresh `origin/main` `f8ad84cae`: 698 tracked Markdown pages under `docs/`, 116 have a reader and 582 have none (434 state, 96 findings, 45 move to `AskKim/buffy`, 7 other keeps); full table grouped by folder, one line each; no page moved, deleted or rewired. |
| [`AskKim/staging/plans/two-device-handoff-2026-12-19.md`](https://github.com/AskKim/staging/blob/main/plans/two-device-handoff-2026-12-19.md) | Moved to the staging plans home; work orders and handoffs live there. |
| [`agent/state/starter-csv-template-2a-2026-12-19.md`](./agent/state/starter-csv-template-2a-2026-12-19.md) | State page for keeper first-hour finding 1: the one shared "Download Starter CSV Template" button now sits in 2A beside "Import Herd (.CSV)" (side by side at 1280, directly under it at 390) and stays in 2B; one shared download helper keeps the file and notice the same in both places; new render test checks the 2A block and the same CSV content, focused 8 files / 265 tests, tsc, build, chunks, gates, landing-tree and wire-index pass; no wording changed. |
| [`agent/state/spaghetti-w2-unused-exports-2026-12-20.md`](./agent/state/spaghetti-w2-unused-exports-2026-12-20.md) | W2 read-only unused-export look on fresh `origin/main` `e9fe87d2e`: 142 runtime exports read nowhere outside their own file in 80 files (9 plain delete, 108 un-export only, 25 keep for dynamic import or string-title evidence); every symbol has file span and coverage before→after; all 117 hypothetical safe deletions leave area floors clear and no zero-coverage file; no code deleted. |

| [`app/admin/IPHONE_UPDATE_PAGE_NOT_FOUND_2026-12-17.md`](./app/admin/IPHONE_UPDATE_PAGE_NOT_FOUND_2026-12-17.md) | Kim's 2026-12-17 09:17 CST iPhone stale-update report on fresh `origin/main` `e578e205b`: offline Admin/Developer stale route replaced the recovery notice with near-blank `Page not found` and showed `could not fetch .`; three defects fixed (`STALE-NOTICE-REPLACED-BY-404-1`, `STALE-CHUNK-BLANK-FILENAME-1`, `STALE-ADMIN-DEV-BOUNDARY-1`) with red-first tests (7 files / 77 tests), keeper base / boot closure trimmed to 1,242,095 B under the 1,213 KiB limit, same-origin A/B build reproduction at 390 × 844, fixed notice with `Reload to update` and plain network wording, screen-by-screen Settings/Import-Export/Developer/Admin evaluation, and the budget/online-only decision needed before precaching Admin or cold Developer. |
| [`app/admin/OFFLINE_SWITCH_BUILD_UPDATE_2026-12-17.md`](./app/admin/OFFLINE_SWITCH_BUILD_UPDATE_2026-12-17.md) | Idle job 44's second walk in the Cloud browser on fresh `origin/main` `987e91267`, production keeper build A `assets/index-ZqIqeck9.js` (`builtAt` `2026-12-17T16:12:53.820Z`, `commit` `987e9126`, `dev: false`, base `/`, 378,402 B, sha256 `6d17fcef06904b669e13f087249ab9d8c4f9f3f69268ac80aa84089e576a69ae`) against same-origin marker builds B `assets/index-Br7Dmc7F.js`, C `assets/index-B6xPLt8g.js` and D `assets/index-CvClg4PJ.js`: Manual App Offline Mode ON (`Status: Manual App Offline Mode`, pill `Manual Offline — work saved here`, `pedigree_manual_offline_v1` `true`), B deployed and a reload at `/settings/` updated the app A → B (`Settings (second build) — The Free Pedigree Project`, banner `App Update Ready Offline`), and a stale-shell 404 with the switch ON forced a `?fresh=` reload B → C (`Settings (third build) — The Free Pedigree Project`); switch OFF and D deployed: focus updated C → D once (`Settings (fourth build) — The Free Pedigree Project`) and a second reload and focus kept D with no loop; defects `OFFLINE-BUILD-UPDATE-ON-1` and `OFFLINE-STALE-FRESH-RELOAD-ON-1`, done condition NOT met on the reload path, no code fixed. |
| [`app/admin/NETWORK_BACK_AFTER_QUEUE_CLOUD_WALK_2026-12-17.md`](./app/admin/NETWORK_BACK_AFTER_QUEUE_CLOUD_WALK_2026-12-17.md) | Idle job 48 cloud-browser walk on fresh `origin/main` `cff50d4ea`, production keeper build `assets/index-DTwc90wU.js` (`builtAt` `2026-12-17T15:31:38.601Z`, `commit` `cff50d4e`, `dev: false`, base `/`, entry sha256 `12ba38300c3558247845aba016d74cc246c48f527c190157e83f4934a2af832d`, 378,402 B, precache 128 entries / 4407.78 KiB): cloud Chrome 158 at 1024 × 693 with in-page offline emulation; seeded sample Rabbit, queued 16 outbox ops across 8 offline items (`Job48 Queue Edited`/`Q48-ADD`, weight `Job48 offline weight`, breeding + 6 cascaded chores, `Job48 offline chore`, `Job48 Queue Farm`, Google Calendar mode + auto-add, `Job48 calendar probe`), then brought the network back and disabled Manual Offline Mode: **nothing arrived, was written, or was shown twice**; all 8 queued items did not drain (`QUEUE-STUCK-1`–`QUEUE-STUCK-8`, 16 ops left in IndexedDB, no sync request), plus `QUEUE-STALE-1` (Development shows `Outbox: 0` / `0 ops` until `Reload Sync Outbox State` shows 16), `QUEUE-STALE-2` (stale `Manual App Offline Mode active — network actions held locally.` after disable) and `QUEUE-UI-3` (`Open Sync & Delta Channel UI` lands on Import / Export Hub with no Sync section); complementary to the earlier headless walk `NETWORK_BACK_AFTER_QUEUE_2026-12-17.md`; no code fixed; limits: Cloud browser only, in-page offline emulation, 1024 × 693 only, native folder picker aborted. |
| [`agent/state/orphan-docs-retired-cards-2026-12-17.md`](./agent/state/orphan-docs-retired-cards-2026-12-17.md) | State page for the orphan docs and retired wake cards job on branch `ci/orphan-docs-retired-cards-2026-12-17`: `.github/workflows/orphan-docs-retired-cards.yml` runs every Sunday at `41 2 * * 0` UTC and on `workflow_dispatch`, lists tracked `docs/**/*.md` pages with no inbound link and no index mention plus wake cards whose chat label is not live, updates one rolling GitHub issue labelled `orphan-docs-retired-cards` (clean or with path-and-reason findings), never edits a file, never pushes `main`, never opens a PR; tests, rule, proof and untouched list recorded. |
| [`ORPHAN_DOCS_AND_RETIRED_WAKE_CARDS.md`](./agent/rules/ORPHAN_DOCS_AND_RETIRED_WAKE_CARDS.md) | The orphan docs and retired wake cards rule: the weekly workflow, how orphans and live chat labels are derived, the rolling issue labelled `orphan-docs-retired-cards`, that it only reports and never edits files or pushes `main`, and what to do when findings arrive. |
| [`agent/state/doc-index-check-2026-12-17.md`](./agent/state/doc-index-check-2026-12-17.md) | State page for the scheduled doc index row check (offload candidate 4): `.github/workflows/doc-index-check.yml` runs daily at 09:53 UTC and by manual dispatch, `scripts/check-doc-index.ts` checks state and findings page rows in `docs/agent/README.md` and `docs/README.md`, stale rows and rule-named pages on fresh `main`, reports to one rolling `doc-index-check` issue and never edits repository files. |
| [`agent/state/owner-register-digest-2026-12-17.md`](./agent/state/owner-register-digest-2026-12-17.md) | State page for the scheduled owner register liveness digest (offload candidate 5): `.github/workflows/owner-register-digest.yml` runs daily at 09:27 UTC and by manual dispatch, runs `verify:human-register` and `owner:queue` on fresh `main`, lists open hard and soft rows with one-line asks, flags moved evidence anchors or closed tracked plans, updates one rolling `owner-register-digest` issue and never edits the register or any repository file. |
| [`OWNER_REGISTER_DIGEST.md`](./agent/rules/OWNER_REGISTER_DIGEST.md) | The daily owner register digest rule: the job runs `verify:human-register` and `owner:queue`, lists open hard and soft rows with one-line asks, flags moved evidence anchors or closed tracked plans, updates one rolling issue and never edits the register or any file. |
| [`agent/state/weekly-doc-sweep-2026-12-17.md`](./agent/state/weekly-doc-sweep-2026-12-17.md) | State page for the weekly doc sweep job on branch `ci/weekly-doc-sweep-2026-12-17` from fresh `origin/main` `f02951df4`: `.github/workflows/weekly-doc-sweep.yml` runs the full `check:doc-claims`, `verify:agent-doc-links` and `audit:docs -- --check` sweep every Sunday at `23 2 * * 0` UTC and on `workflow_dispatch`, updates one rolling GitHub issue labelled `weekly-doc-sweep` (clean or with file-path findings), never edits a file, never pushes `main`, never opens a PR; tests, rule, proof and untouched list recorded. |
| [`WEEKLY_DOC_SWEEP.md`](./agent/rules/WEEKLY_DOC_SWEEP.md) | The weekly doc sweep rule: the workflow exists, what it checks each Sunday, the rolling issue labelled `weekly-doc-sweep`, that it only reports and never edits files or pushes `main`, and what to do when findings arrive. |
| [`READING_CYCLE.md`](./agent/rules/READING_CYCLE.md) | The reading cycle: pointer passes over eight groups in four days, with the pointer sheet on `AskKim/buffy` `agent/team/WARM_POINTERS.md`, every page's current path, the on-demand list, the daily awareness check, and the queue rule with the two Central slot times. |
| [`POLL_LIST.md`](./agent/rules/POLL_LIST.md) | The poll read list from lesson 11: the pages read at the start of every poll or wake, the `npm run verify:poll-list` check that fails when the list loses a read or an A3-5 path is gone, and the line that no check can see whether a chat really read them. |
| [`app/admin/CALENDAR_BRED_DUE_2026-12-17.md`](./app/admin/CALENDAR_BRED_DUE_2026-12-17.md) | Defect CAL-BRED-DUE-1 on Kim’s real 469-event calendar: old-style `Dam - Bred (Sire)` and `Dam bred (Sire)` parsing, dam-first unprefixed titles with missing animals and fallback species, Bred + Due same-pairing dedupe, one-per-batch missing-animal creation, `?` parent skip, due-duplicate consumption after create, awaited 77-task bulk clear on Tasks screen, and the new Task List Spreadsheet (.CSV) exporter; 24-event real excerpt browser walk at 1280 × 900 and 390 × 844, 315 animals / 19 breedings / 103 chores, 77 overdue cleared with 24 open + 2 done left, CSV before/after check; real file not committed. |
| [`app/admin/DOCS_MOVE_INVENTORY_2026-12-17.md`](./app/admin/DOCS_MOVE_INVENTORY_2026-12-17.md) | Inventory only, no file moved: every candidate for the move from `AskKim/A3-5` to `AskKim/buffy` under `WORKING_TOGETHER.md` rule 8 — team prose docs, old walk and audit reports (including archive reports and proof), and the five `AskKim/staging` staging folders — each with what it is, what names it, and a MOVE, STAY on dev or UNCLEAR call; MOVE batches grouped, check-read docs named, and the unclear calls listed for Kim. |



| [`agent/state/nightly-upkeep-2026-12-16.md`](./agent/state/nightly-upkeep-2026-12-16.md) | State page for the nightly upkeep job: workflow `.github/workflows/nightly-upkeep.yml` (daily 09:17 UTC and `workflow_dispatch`), what it does on fresh `main` (knowledge refresh PR, one rotating doc-freshness slice, unreferenced-screenshot 1-day grace and PR, light doc gates, one issue labelled `nightly-upkeep` only when there is something to say), how to run it by hand, the screenshot state branch and the one-time cleanup at `c2f32db0c`. |
| [`app/admin/screenshot-cleanup-2026-12-16.md`](./app/admin/screenshot-cleanup-2026-12-16.md) | State page for the 2026-12-16 screenshot cleanup on branch `chore/screenshot-cleanup-2026-12-16` from fresh `origin/main` `a2bed0189`: backup branch `backup/screenshots-before-cleanup-2026-12-16` at `a2bed0189cd2ec8a38f7f032ddbb933c55a43291` cut first; recount found `1,948` images, `1,509` referenced, `439` unreferenced; deleted `437` unreferenced images, restored two fastlane phone screenshots that `verify:android` requires, kept five emptied folders with `.gitkeep`, listed every dropped path in the commit message; no referenced image, `export/`, `import/`, `upload/`, `old/`, prompt, scorecard, deploy, budget, ceiling, keep-off or `AskKim/Pedigree` file touched. |
| [`agent/state/repeat-questions-2026-12-16.md`](./agent/state/repeat-questions-2026-12-16.md) | Idle-work job 17 on branch `docs/repeat-questions-2026-12-16` based on `d4e760e19`: ten real repeat questions from the ask files, wire and state/findings pages, each with the answering file and heading in the agents' own words — nine fixed by a link or pointer only, one added a dated answer paragraph to `docs/agent/rules/MEASURING.md`; `AGENTS.md` §1 links the page and the standing answer files; docs only, no code, test, copy, ceiling or keep-off change. |
| [`app/admin/QR_HANDOFF_2026-12-16.md`](./app/admin/QR_HANDOFF_2026-12-16.md) | Idle-work job 13 look-and-record walk on fresh `origin/main` `11d57db23`: made the Shareable Pedigree Card QR at 3, 5 and 8 generations in seeded workspace `Job 13 QR Herd` (subject `Deep Root 8G`, `D8T-256`), decoded each QR PNG with zxing-cpp 3.2.2 (all three are the same QR Code v6-M text `http://127.0.0.1:3013/pedigree/?route=herd&species=Rabbit&animalId=univ-rabbit-ixyniv`, 6,222 B SVG / 3,941 B PNG), card files 14,994 / 17,361 / 18,204 B carry the depth's pedigree and open offline, but the QR carries no pedigree data and does not stop at any depth (`PEDIGREE_QR_GENERATIONS = 3` unused by the card; still printed at 8); buyer fresh phone online shows Getting Started and never the scan notice, buyer with own workspace shows `Scanned animal profile was not found in local records on this device…` for 5 s, fresh offline phone gets Chrome `ERR_INTERNET_DISCONNECTED`, seller's own phone opens Herd profile of Deep Root 8G; keeper build hides `pedigree-cards` so the QR was made on `build:audit` with local override; 13 images under `agent/state/job-13-qr-handoff-2026-12-16/`; no code or copy changed. |
| [`AskKim/staging/plans/job-13-qr-handoff-2026-12-16.md`](https://github.com/AskKim/staging/blob/main/plans/job-13-qr-handoff-2026-12-16.md) | Moved to the staging plans home; work orders and handoffs live there. QR images stay in A3-5. |
| [`agent/findings/PEDIGREE_KEEPER_WALK_2026-12-19.md`](./agent/findings/PEDIGREE_KEEPER_WALK_2026-12-19.md) | One rabbit keeper walk of Pedigree on the public preview `https://askkim.github.io/A3-5/`, build `A4-C-75_` (last successful Pages deploy `2ccd948dc`), at 390 × 844 touch emulation and 1280 × 900, with 15 typed rabbits and a 12.5% inbred Juniper family: click counts, depth 3/4/8 Gen screen versus print, four export doors plus `Blank Template` tested, 14 screenshots; 10 findings worst first (Print calls `window.print()` on the app page, `8 Gen` draws 15/511 cards, phone tree clipped and card text overlapping, no generation or sire/dam labels on the tree, export words and desktop toolbar clipping, 3 Gen certificate below the 4-generation document floor, default Alder subject, Home helper missing, COI/ARBA jargon). |
| [`agent/findings/TASKS_CARE_BREEDING_KEEPER_WALK_2026-12-19.md`](./agent/findings/TASKS_CARE_BREEDING_KEEPER_WALK_2026-12-19.md) | One rabbit keeper walk of Tasks, Care Journal and Breeding on the public preview `https://askkim.github.io/A3-5/`, build `CwfEQK05` · commit `55d313d6` (same as fresh `origin/main`), at 390 × 844 touch emulation and 1280 × 900 with two typed rabbits (Bramble CP-001, Clover CP-002): Tasks add/tick/undo/delete/reload, long title and future due date, `Breeding Tick Sheet`; Care Journal empty, Journal Note with long summary/notes, future date tooltip, weight format, delete; Breeding pairing and kindling (6 live / 1 stillborn / 5 weaned → 5 kits), cascade tasks, certificate; 21 screenshots; 10 findings worst first (no untied Care Journal entry/no own screen, kindling creates 5 kits for 6 live, no task edit, no care entry edit, Herd default Adults hides new kits, Tasks has no task print, stale kindling chores stay open, pair order and COI jargon, weight format rejected after Save, no visible form labels). |
| [`app/admin/KEEPER_WALK_REPORTS_ECONOMICS_2026-12-15.md`](./app/admin/KEEPER_WALK_REPORTS_ECONOMICS_2026-12-15.md) | The 2026-12-15 keeper walk of Reports and Economics at 390 × 844 and 1280 × 900 on a fresh Rabbit workspace with both modules turned on through Settings → Admin: empty and populated states, exact report and ledger figures, six red-first fixes (CSV failure alert, receipt count date window, CSV/Print search footer, hidden Shows metric, hidden 4-H/FFA header copy, raw `lbs_oz` label), seven owner register rows and 70 screenshots. |
| [`app/admin/KEEPER_WALK_HERD_2026-12-15.md`](./app/admin/KEEPER_WALK_HERD_2026-12-15.md) | The 2026-12-15 keeper walk of the Herd screen at 390 × 844 and 1280 × 900 on a local production build (fresh Rabbit workspaces): every control fit without sideways scroll, empty/one/ten/fifty-five-animal states, search, chips, sorts, breed view, Archived scope, bulk archive/restore and delete, the Sold/Deceased offload prompt, three fixed copy-truth defects red-first (`Active hides` now names Archived-status records, Archived empty copy names them, `Tick Sheet (up to 12)`), and seven open findings with owner register rows, with 38 screenshots. |
| [`agent/MEMORY_JOGGER.md`](./agent/MEMORY_JOGGER.md) | **Read on every poll.** One line per thing a fresh assistant must never forget — the chat box is a channel, an artifact is scratch paper, the wire is a mailbox, the repo is the record, land with `npm run land`, a guess is declared, a fix names its defect — each line naming the page that says it in full. |
| [`agent/team/wake/README.md`](./agent/team/wake/README.md) | The per-chat wake card home, beside `wire/` and `ask/`: one file per chat named by its chat label, holding exactly three single-line fields — wire mark (main tip plus time), next step, proof line — read after the memory jogger; `npm run verify:wake-cards` gates the shape and the one jogger pointer line. |
| [`agent/WORKER_UPDATE.md`](./agent/rules/WORKER_UPDATE.md) | `npm run check:worker-update`: builds two versions, serves the first, then the second at the same address, and says whether a reload picks the new build up, whether the old one stays in the cache, which build opens the deep links offline, and what a first visit does when the worker cannot install. Not in the gates, and why. |
| [`agent/DOC_CLAIMS.md`](./agent/rules/DOC_CLAIMS.md) | `npm run check:doc-claims`: reads the docs and the checks' own pass lines and lists every path, `npm run` name, `?route=` value or page they promise that the tree does not have. Not in the gates, and why. |
| [`agent/OFFLINE_DEEP_LINKS.md`](./agent/rules/OFFLINE_DEEP_LINKS.md) | `npm run check:offline-deep-links`: from a real build, opens every deep-linkable route with the network cut and checks the page rendered, the title, the `page-title` heading and that nothing reached the network. Not in the gates, and why. |
| [`app/admin/KEEPER_WALK_SHOWS_AWARDS_AND_LEGS_2026-12-15.md`](./app/admin/KEEPER_WALK_SHOWS_AWARDS_AND_LEGS_2026-12-15.md) | The first end-to-end keeper walk of Shows, awards and legs on the dev build at 390 × 844 and 1280 × 900: the exact doors from the Herd, the show/award/leg flows, the awkward states (no show, no date, no animals, delete after leg), ARBA registration surviving hidden modules, the promises the screens do not keep, two small landed fixes (hub Shows card gated on judge; spaces-only name saving in silence), and six owner register rows raised. |
| [`app/admin/spaghetti-w6-coat-explorer-allele-options.md`](./app/admin/spaghetti-w6-coat-explorer-allele-options.md) | Row W6 of the spaghetti-shape residuals plan: the Coat Explorer's two allele selects now share one local option renderer; ClientCrmScreen re-scanned and left as wiring only. |
| [`agent/MEASURING.md`](./agent/rules/MEASURING.md) | One command per quoted number, with the base, the direction and the file it lands in. |
| [`agent/START_HERE.md`](./agent/rules/START_HERE.md) | **A person at a terminal starts here.** `npm run start:here` prints this checkout's state — `main`, the tree, the queue, owner rows, gates, coverage and the install ceilings — then the reading order and the one file to read first. An AI agent reads `START_AS_A_NEW_ASSISTANT.md` for the rules. |
| [`../README.md`](../README.md) | What the app is, how to run it, the verification commands, the workflow list. |
| [`agent/SHAPES_AND_WORDS.md`](./agent/rules/SHAPES_AND_WORDS.md) | The app's shapes and words, for anyone designing a module or the engine: the ten groupings, the two shapes the engine is missing, item versus event, the two kinds of file, and Kim's cull vocabulary. |
| [`agent/MODULES_AND_OVERLAPS.md`](./agent/rules/MODULES_AND_OVERLAPS.md) | The module plan and where modules meet, the companion to `SHAPES_AND_WORDS.md`: which module holds each thing, which module owns it, the calendar versus the breeding calendar, the three Admin charts, and the corrections that cross-check made. |
| [`../ARCHITECTURE.md`](../ARCHITECTURE.md) | The three-layer boundaries, the hybrid wrapper rule, and the domain guardrails. |
| [`WIRING_GUIDE.md`](./WIRING_GUIDE.md) | The joints: how boot, storage, the native bridge, routes, the registry, the service worker, prompts and the importer registry are plugged into each other, and the gate each seam answers to. |
| [`../AGENTS.md`](../AGENTS.md) | Binding rules for every assistant, including the full-sweep routine and the receipts report. |
| [`AGENT_READING_MAP.md`](./agent/rules/AGENT_READING_MAP.md) | What an assistant should read on a coding task, in what order, what to skip, and where each rule lives. |
| [`PEDIGREE_FROM_BACKUP.md`](./agent/rules/PEDIGREE_FROM_BACKUP.md) | The engine-with-no-browser proof: `npm run pedigree:from-backup` prints a four-generation tree from a backup file, and what that does and does not prove. |
| [`MEMORY_MAP.md`](./agent/state/MEMORY_MAP.md) | What the app holds while it is used: the heap after first paint and after seven more steps, measured on the keeper build (base `/`) at 390 and 1280 with a generated 427-animal herd, the top three consumers, the reductions that are safe or need a decision, and where a browser heap reading stops being a device reading. |
| [`PEDIGREE_EXPRESS_PLAN.md`](./agent/rules/PEDIGREE_EXPRESS_PLAN.md) | Kim's plan for the core copy, the second and much lighter app: its five preconditions, the fork-and-strip start, the V5–V6 window, the go/no-go that bins it, and the line that "lean" is the AI Studio workaround and not this product. |
| [`team/wire/INDEX.md`](./agent/team/wire/INDEX.md) | The wire's generated index: one row per author file, its newest entry's date, and a gist of it. Author files: [`bea.md`](./agent/team/wire/bea.md), [`bo.md`](./agent/team/wire/bo.md), [`terry.md`](./agent/team/wire/terry.md), [`jamie.md`](./agent/team/wire/jamie.md), [`frank.md`](./agent/team/wire/frank.md), [`casey.md`](./agent/team/wire/casey.md), [`dana.md`](./agent/team/wire/dana.md), [`nora.md`](./agent/team/wire/nora.md), [`chats.md`](./agent/team/wire/chats.md) (the one wire file an agent chat may write, signed with its own chat label). |
| Buffy team pages (Batch 4, 2026-12-18) | Moved out of A3-5 to `AskKim/buffy`: `agent/START_AS_A_NEW_ASSISTANT.md`, `agent/START_FAST.md`, `agent/WORKING_TOGETHER.md`, `agent/RECAP.md`, `agent/MEMORY_AND_JUDGEMENT.md`, `agent/WHAT_AN_ASSISTANT_CAN_DO.md`, `agent/HOUSEKEEPING.md`, [`agent/team/CHANNEL.md`](https://github.com/AskKim/buffy/blob/main/agent/team/CHANNEL.md), `agent/team/STATE_OF_PLAY.md`, `agent/team/RULINGS_2026-12-13.md`, `agent/team/OWNERSHIP.md`, `agent/team/LANDED.md`, [`agent/team/MISC_BRIDGE.md`](https://github.com/AskKim/buffy/blob/main/agent/team/MISC_BRIDGE.md), `agent/team/WIRE_HOWTO.md`; see [`AskKim/buffy` `agent/MOVED_FROM_A3_5.md`](https://github.com/AskKim/buffy/blob/main/agent/MOVED_FROM_A3_5.md). |
| [`team/HANDS_OFF.md`](./agent/team/HANDS_OFF.md) | The hands-off list: one row per path a chat holds (a gate, the chunk budget, the merge train, a plan file), who holds it and until when. |
| [`team/README.md`](./agent/team/README.md) | The team folder's front door: what it holds, the landing rule, and how to keep it current. |
| [`team/DECISIONS.md`](./agent/team/DECISIONS.md) | The rulings already made, with the reason kept. |
| [`team/ASK.md`](./agent/team/ASK.md) | The ask line's signpost: the questions moved into one append-only file per author under `ask/`, and this page says where to write, with which command, and how an answer names its question. |
| [`team/ask/INDEX.md`](./agent/team/ask/INDEX.md) | The ask line's generated index: one row per author file, its newest entry, how many of that author's questions are still open, and a gist. Author files: [`bea.md`](./agent/team/ask/bea.md), [`bo.md`](./agent/team/ask/bo.md), [`terry.md`](./agent/team/ask/terry.md), [`jamie.md`](./agent/team/ask/jamie.md), [`frank.md`](./agent/team/ask/frank.md), [`casey.md`](./agent/team/ask/casey.md), [`dana.md`](./agent/team/ask/dana.md), [`nora.md`](./agent/team/ask/nora.md). |
| [`FRIEND_TEST_KIT.md`](./agent/rules/FRIEND_TEST_KIT.md) | The Alpha 3 keeper test for someone who does not use the repo: one page a friend follows on a phone in about fifteen minutes — two animals, a weight, a breeding, a pedigree, a backup out and that backup back in — what to see at each step, what to write when it fails, five questions in words, no account or telemetry, and the three things it cannot cover. |
| [`WALK_FINDINGS.md`](./agent/reports/WALK_FINDINGS.md) | Six walk pages in one: the first run, a stranger's first ten minutes, the first-time keeper walk, the full keeper walk (26 findings), the heavy-use walk and the edge-case sweep — every finding with its screen, width, steps to repeat, severity and date, the passes, what was not walked, and the findings since fixed with the commit and the check that proved each. |
| [`SITE_FIELD_GUIDE.md`](./agent/state/SITE_FIELD_GUIDE.md) | A dated snapshot of the shipped app for a team assistant: every route, what each screen reads and writes, the data layer and domain modules, the module switches, the gates, and the oddities seen in a real click-through. Re-check it against `main` before quoting it. |
| [`OLD_DEVICE_AND_BROWSER_FLOOR.md`](./agent/rules/OLD_DEVICE_AND_BROWSER_FLOOR.md) | The three browser floors, why they disagree, the five things we overlook for old devices and browsers with a severity for each, and the API-floor gate that keeps the newest one from returning. |
| [`LANDING.md`](./agent/rules/LANDING.md) | How a landing works now and what the train really runs: `npm run land` enqueues a `queue-*` branch, the single-writer Merge Train merges it, runs its four checks and fast-forwards `main`, what a quarantine means, and the merge-integrity drop defect with the five legs of its guard. |
| [`PLAN_LIFECYCLE.md`](./agent/rules/PLAN_LIFECYCLE.md) | Plan-claim lifetimes, parent/child claims, labels and reconcile. |
| [`WORK_ORDER_PROTOCOL.md`](./agent/rules/WORK_ORDER_PROTOCOL.md) | The startup `PLANS:` check, handoff YAML schema, decision-ledger milestone, resume and clear rules. |
| Shared timings | The shared timings page now lives in [`AskKim/buffy` `agent/TIMINGS.md`](https://github.com/AskKim/buffy/blob/main/agent/TIMINGS.md). |
| [`ASSISTANT_ROUND.md`](./agent/rules/ASSISTANT_ROUND.md) | The brief rule that briefs vary what shape of work they ask for, then the `AR:` and `WO:` assistant-round reply shapes: when the owner-facing block is dropped and how a `WO:` round replies. The vary-briefs rule is not machine-checked: briefs are not stored in the repo. |
| [`HIDE_MODULE.md`](./agent/rules/HIDE_MODULE.md) | The 4-part `hide-module` system (runtime filter, Vite screen/panel stubber, payload pruner, changelog sync) vs `hider-helper`. |
| [`fixtures/import-samples/README.md`](./fixtures/import-samples/README.md) | The import samples: each file with where it came from, the sentence that none of them has ever come out of Evans Software or Everbreed, and defect FX-1 with the check that keeps the label (`npm run verify:fixtures`). |
| [`MODULE_KEEP_OFF.md`](./agent/state/MODULE_KEEP_OFF.md) | The keep-off list: the modules that may not quietly come back, the ruling or unproven claim behind each, and defect KOFF-1 with the check that proves it (`npm run verify:keep-off`, in the normal gates). |
| [`MODULE_FIELD_HOMES.md`](./agent/rules/MODULE_FIELD_HOMES.md) | The rule that a field or a button belongs to the module that displays it, its three homes, and the audit of what is still floating. |
| [`NIGHTLY_UPKEEP.md`](./agent/rules/NIGHTLY_UPKEEP.md) | The nightly upkeep rule: the workflow exists, what it does each night, that it reports by a GitHub issue labelled `nightly-upkeep` and wakes Bo, and what to do when one arrives. |
| [`LESSONS_BUFFY_B_2026-12-13.md`](./archive/agent/LESSONS_BUFFY_B_2026-12-13.md) | Lessons from one seat on 2026-12-13 and 2026-12-16, eleven in all and numbered 1–11, four parts each: what happened, what it cost, the rule, how to notice next time. One of two logs; Bea keeps the other. Lesson 11's poll read list is [`POLL_LIST.md`](./agent/rules/POLL_LIST.md), checked by `npm run verify:poll-list`. |
| [`LIVE_HOSTING_AND_TOPOLOGY.md`](./agent/rules/LIVE_HOSTING_AND_TOPOLOGY.md) | Branch topology, the live-hosting lock and how to report a blocked check. |
| [`BROWSER_EVIDENCE.md`](./agent/rules/BROWSER_EVIDENCE.md) | Three browser pages in one: the rootless recipe that lets `verify:reflow-browser` run without root, how to drive a real screen in the chat browser and trust the result, and the observed click-through run with its throwaway library prefix and blocked-browser contract. |
| [`FRONT_END_CRAWL.md`](./agent/reports/FRONT_END_CRAWL.md) | The 2026-12-13 crawl of the built site with Chromium: every page's headings, canonical, title, JSON-LD and no-JS copy, the sitemap, robots and 404 the build really emitted, the offline cold open, and the four breaks it found — three dead allowlisted deep links, a two-heading no-JS document, and a bare redirect stub. |
| [`app/admin/V4_ENGINE_SHAPE_SURVEY.md`](./app/admin/V4_ENGINE_SHAPE_SURVEY.md) | Where the code already holds the V4 engine shape and where it drifts, measured 2026-12-12; the records the survey work order writes and the stale V4 counts it corrects. |
| [`../ROADMAP.md`](../ROADMAP.md) | Milestones, the current release scope, and the extraction strategy. |
| [`../EXTRACTION_INVENTORY.md`](../EXTRACTION_INVENTORY.md) | File-by-file classification of what is content-agnostic and what is pedigree domain. |
| [`../MODULES.md`](../MODULES.md) | Generated module split: every non-test source file, classified. |

## Knowledge base

[`../KNOWLEDGE_BASE.md`](../KNOWLEDGE_BASE.md) is the whole-repository map, written for a person and an
assistant at once. It is generated from the chapters below plus live facts, so edit the chapter —
never the render — and run `npm run knowledge:write`; `npm run verify:knowledge-base` fails when the
render is stale.

- [`../KNOWLEDGE_BASE.md`](../KNOWLEDGE_BASE.md) — the single-document render (start here).
- [`knowledge/01-system-overview.md`](./knowledge/01-system-overview.md) — what the product is, the stack, the layers, the request path and the footprint.
- [`knowledge/02-frontend.md`](./knowledge/02-frontend.md) — boot, routes, screens, the store contract, design tokens, accessibility and performance posture.
- [`knowledge/03-data-and-storage.md`](./knowledge/03-data-and-storage.md) — the SQLite schema, persistence routing, OPFS, backups, restore order, sync and memory budgets.
- [`knowledge/04-domain-engines.md`](./knowledge/04-domain-engines.md) — every entity, COI/pedigree maths, genetics, calendars, analytics, shows, import/export and the improvement registry.
- [`knowledge/05-engine-features-app.md`](./knowledge/05-engine-features-app.md) — the content-agnostic engine, feature modules, composition root, ports, module hiding and the browser edge.
- [`knowledge/06-platform-build-release.md`](./knowledge/06-platform-build-release.md) — every Vite plugin, chunking, the service worker, prerendering, native wrappers, CI and release identity.
- [`knowledge/07-engineering-system.md`](./knowledge/07-engineering-system.md) — dependencies, scripts, every gate, conventions, and how to add each kind of thing.
- [`knowledge/08-history-and-hard-lessons.md`](./knowledge/08-history-and-hard-lessons.md) — the past bugs that produced today's invariants.
- [`knowledge/09-evaluation-and-review.md`](./knowledge/09-evaluation-and-review.md) — the dated evidence pass: what was run, what passed, what was found and what was not checked.
- [`knowledge/10-live-and-dev-repositories.md`](./knowledge/10-live-and-dev-repositories.md) — the live repo versus this dev copy, which Pages site is the product, and who starts each deploy.

## Working documents

### Agent pages, by folder

- [`agent/README.md`](./agent/README.md) — the index of the four folders below, and the page to open when you want one page that lists them all.

Four folders under `docs/agent/`, each with one job. `state/` is what is true at the start of a run,
`rules/` is the detail behind one-line rules, `findings/` is what a walk or a measurement proved and
kept, and `reports/` is dated one-off evidence. A page under `rules/` is never deleted alone: deleting
one deletes a rule's explanation.

#### `state/` — read at the start of a run

- [`ARCHIVE.md`](./agent/state/ARCHIVE.md) — Where old A3-5 pages went: `AskKim/buffy` holds the moved pages (map in `agent/MOVED_FROM_A3_5.md`), Tier 2 state and findings will go to `AskKim/buffy` `agent/archive/state/` and `agent/archive/findings/`, and staging lives in `AskKim/staging`.
- [`MEMORY_MAP.md`](./agent/state/MEMORY_MAP.md) — What the app holds while it is used: the heap after first paint and after seven more steps, measured on the keeper build (base `/`) at 390 and 1280 with a generated 427-animal herd, the top three consumers, the reductions that are safe or need a decision, and where a browser heap reading stops being a device reading.
- [`SITE_FIELD_GUIDE.md`](./agent/state/SITE_FIELD_GUIDE.md) — A dated snapshot of the shipped app for a team assistant: every route, what each screen reads and writes, the data layer and domain modules, the module switches, the gates, and the oddities seen in a real click-through. Re-check it against `main` before quoting it.
- [`V4_ENGINE_SHAPE_SURVEY.md`](./app/admin/V4_ENGINE_SHAPE_SURVEY.md) — Where the code already holds the V4 engine shape and where it drifts, measured 2026-12-12; the records the survey work order writes and the stale V4 counts it corrects.
- [`calendar-import-bred-due-2026-12-17.md`](./app/admin/calendar-import-bred-due-2026-12-17.md) — Defect CAL-BRED-DUE-1: Kim’s real calendar title shapes (dam-first `Bred`/`Due`, old-style `Dam - Bred (Sire)`, `Dam bred (Sire)`, inside-bracket sire, date- and note-prefixed titles), Bred + Due dedupe, one-per-batch animal creation, `?` parent skip, Tasks screen Clear overdue tasks with counted named confirmation, Task List Spreadsheet CSV export, browser walk numbers and CSV checks.
- [`MODULE_KEEP_OFF.md`](./agent/state/MODULE_KEEP_OFF.md) — The keep-off list: the modules that may not quietly come back, the ruling or unproven claim behind each, and defect KOFF-1 with the check that proves it (`npm run verify:keep-off`, in the normal gates).
- [`REMAINING_WORK.md`](./agent/state/REMAINING_WORK.md) — signpost: plans, work orders and handoffs live in `AskKim/staging` `plans/`; an open plan is claimed on the wire.
- [`V3_TAG.md`](./agent/V3_TAG.md) — what the V3 tag means now: Kim's 2026-12-14 gate (a friend imports their own herd through CSV, uses the app a day without a dead end, gets data out and in whole; CSV in and out fully at V3), the Evans and Everbreed importers after V3 and before V4, Admin/Developer durability and Back Up Now, the device bar and the 2026-12-19 firm offline-fix tag block with Kim's one phone check not yet done, the testing to the end, and what is already proved and what is not.



#### `rules/` — the detail behind a one-line rule

- [`AGENT_READING_MAP.md`](./agent/rules/AGENT_READING_MAP.md) — What an assistant should read on a coding task, in what order, what to skip, and where each rule lives.
- [`AI_STUDIO_FAST_BOOT.md`](./agent/rules/AI_STUDIO_FAST_BOOT.md) — the AI Studio import fast-boot facts and the three-line boot reply, moved out of `AGENTS.md` §0.
- [`ALPHA_3_RELEASE_READINESS.md`](./agent/rules/ALPHA_3_RELEASE_READINESS.md) — what `main` says about alpha.3, what the release gate still refuses, the dispatch commands and the after-checks.
- [`ARCHITECTURE_PASS.md`](./agent/rules/ARCHITECTURE_PASS.md) — the merged architecture-pass page: the routine (layer order, finding bar, record and proof shape) and pass 1 as its first dated record.
- [`BROWSER_EVIDENCE.md`](./agent/rules/BROWSER_EVIDENCE.md) — the merged browser page: the rootless browser-library recipe, how to drive a real screen in the chat browser, and the observed click-through run.
- [`COVERAGE.md`](./agent/rules/COVERAGE.md) — the merged coverage page: the dark lines closed by tests and the ones unreachable by design, plus the measured 2026-12-10 post-split baseline on both sides of the engine split.
- [`DOC_CLAIMS.md`](./agent/rules/DOC_CLAIMS.md) — `npm run check:doc-claims`: reads the docs and the checks' own pass lines and lists every path, `npm run` name, `?route=` value or page they promise that the tree does not have. Not in the gates, and why.
- [`DOC_INDEX_ROWS.md`](./agent/rules/DOC_INDEX_ROWS.md) — The daily doc index row check: every state and findings page has its row in the `docs/agent/README.md` tables and its entry in `docs/README.md`, no row is stale, every page a rule names exists, reports to one rolling `doc-index-check` issue and never edits a file.
- [`OWNER_REGISTER_DIGEST.md`](./agent/rules/OWNER_REGISTER_DIGEST.md) — The daily owner register liveness digest: runs `verify:human-register` and `owner:queue` on fresh `main`, lists open hard and soft rows with one-line asks, flags moved evidence anchors or closed tracked plans, updates one rolling `owner-register-digest` issue and never edits the register or any file.
- [`ENGINE_DIGEST.md`](./agent/rules/ENGINE_DIGEST.md) — the 2,500 B digest of non-negotiables that every generated primer for a platform without `AGENTS.md` auto-load embeds.
- [`ENGINE_REPO_SETUP.md`](./agent/rules/ENGINE_REPO_SETUP.md) — the owner's steps to create the `engine` repository, the settings that matter, what lands first and the command that proves the switch.
- [`FRIEND_TEST_KIT.md`](./agent/rules/FRIEND_TEST_KIT.md) — The Alpha 3 keeper test for someone who does not use the repo: one page a friend follows on a phone in about fifteen minutes — two animals, a weight, a breeding, a pedigree, a backup out and that backup back in — what to see at each step, what to write when it fails, five questions in words, no account or telemetry, and the three things it cannot cover.
- [`FULL_SWEEP_RUNBOOK.md`](./agent/rules/FULL_SWEEP_RUNBOOK.md) — The full-sweep routine moved out of `AGENTS.md`: Phase 1 gate table, guardrails, launcher steps, report contract and the live-hosting hard stop.
- [`HIDE_MODULE.md`](./agent/rules/HIDE_MODULE.md) — The 4-part `hide-module` system (runtime filter, Vite screen/panel stubber, payload pruner, changelog sync) vs `hider-helper`.
- Buffy team pages (Batch 4, 2026-12-18) — moved out of A3-5 to `AskKim/buffy`: `agent/START_AS_A_NEW_ASSISTANT.md`, `agent/START_FAST.md`, `agent/WORKING_TOGETHER.md`, `agent/RECAP.md`, `agent/MEMORY_AND_JUDGEMENT.md`, `agent/WHAT_AN_ASSISTANT_CAN_DO.md`, `agent/HOUSEKEEPING.md`, [`agent/team/CHANNEL.md`](https://github.com/AskKim/buffy/blob/main/agent/team/CHANNEL.md), `agent/team/STATE_OF_PLAY.md`, `agent/team/RULINGS_2026-12-13.md`, `agent/team/OWNERSHIP.md`, `agent/team/LANDED.md`, [`agent/team/MISC_BRIDGE.md`](https://github.com/AskKim/buffy/blob/main/agent/team/MISC_BRIDGE.md), `agent/team/WIRE_HOWTO.md`; see [`AskKim/buffy` `agent/MOVED_FROM_A3_5.md`](https://github.com/AskKim/buffy/blob/main/agent/MOVED_FROM_A3_5.md).
- [`IOS_STORAGE_ROUTING.md`](./agent/rules/IOS_STORAGE_ROUTING.md) — WebKit eviction, the native-SQLite bridge route and desktop parity.
- [`LANDING.md`](./agent/rules/LANDING.md) — the merged landing page: `npm run land`, the `queue-*` branch, the single-writer Merge Train and its four checks, quarantine, the merge-integrity drop defect and the five legs of its guard.
- [`LIVE_HOSTING_AND_TOPOLOGY.md`](./agent/rules/LIVE_HOSTING_AND_TOPOLOGY.md) — Branch topology, the live-hosting lock and how to report a blocked check.
- [`MEASURING.md`](./agent/rules/MEASURING.md) — One command per quoted number, with the base, the direction and the file it lands in.
- [`MODULES_AND_OVERLAPS.md`](./agent/rules/MODULES_AND_OVERLAPS.md) — The module plan and where modules meet, the companion to `SHAPES_AND_WORDS.md`: which module holds each thing, which module owns it, the calendar versus the breeding calendar, the three Admin charts, and the corrections that cross-check made.
- [`MODULE_FIELD_HOMES.md`](./agent/rules/MODULE_FIELD_HOMES.md) — The rule that a field or a button belongs to the module that displays it, its three homes, and the audit of what is still floating.
- [`OFFLINE_DEEP_LINKS.md`](./agent/rules/OFFLINE_DEEP_LINKS.md) — `npm run check:offline-deep-links`: from a real build, opens every deep-linkable route with the network cut and checks the page rendered, the title, the `page-title` heading and that nothing reached the network. Not in the gates, and why.
- [`OLD_DEVICE_AND_BROWSER_FLOOR.md`](./agent/rules/OLD_DEVICE_AND_BROWSER_FLOOR.md) — The three browser floors, why they disagree, the five things we overlook for old devices and browsers with a severity for each, and the API-floor gate that keeps the newest one from returning.
- [`PEDIGREE_EXPRESS_PLAN.md`](./agent/rules/PEDIGREE_EXPRESS_PLAN.md) — Kim's plan for the core copy, the second and much lighter app: its five preconditions, the fork-and-strip start, the V5–V6 window, the go/no-go that bins it, and the line that "lean" is the AI Studio workaround and not this product.
- [`PEDIGREE_FROM_BACKUP.md`](./agent/rules/PEDIGREE_FROM_BACKUP.md) — The engine-with-no-browser proof: `npm run pedigree:from-backup` prints a four-generation tree from a backup file, and what that does and does not prove.
- [`PLAN_LIFECYCLE.md`](./agent/rules/PLAN_LIFECYCLE.md) — Plan-claim lifetimes, parent/child claims, labels and reconcile.
- [`PLATFORM_RULES_FINDINGS.md`](./agent/rules/PLATFORM_RULES_FINDINGS.md) — what each assistant platform loads and the cap it enforces, the ten rule primers and their sizes, the Freebuff mechanics, and what is left to fix.
- [`PLATFORM_SHELLS.md`](./agent/rules/PLATFORM_SHELLS.md) — the browser, Android WebView, Apple and desktop shells and the `@engine/bridge/*` contract each one implements.
- [`REFACTOR_PLAN_WORKSPACE_STORE.md`](./agent/rules/REFACTOR_PLAN_WORKSPACE_STORE.md) — plan only: the store's seams in order, what each cut buys, what could break, and why the 13-file list is stale.
- [`RULE_DETAILS.md`](./agent/rules/RULE_DETAILS.md) — late-biting rule detail moved out of `AGENTS.md`: coverage timing, baseline builds, budget re-records, skill publishing, landing follow-through.
- [`SHAPES_AND_WORDS.md`](./agent/rules/SHAPES_AND_WORDS.md) — The app's shapes and words, for anyone designing a module or the engine: the ten groupings, the two shapes the engine is missing, item versus event, the two kinds of file, and Kim's cull vocabulary.
- [`SILENT_CATCH_REASONS.md`](./agent/rules/SILENT_CATCH_REASONS.md) — the durable classification of silent `catch` clauses.
- [`START_HERE.md`](./agent/rules/START_HERE.md) — **A person at a terminal starts here.** `npm run start:here` prints this checkout's state — `main`, the tree, the queue, owner rows, gates, coverage and the install ceilings — then the reading order and the one file to read first. An AI agent reads `START_AS_A_NEW_ASSISTANT.md` instead.
- [`SWEEP_RULED_OUT_AND_PHASES.md`](./agent/rules/SWEEP_RULED_OUT_AND_PHASES.md) — the merged sweep page: every landed fix and ruled-out surface with its evidence, plus the Phase 2 repo-inventory and Phase 3 live-environment tables.
- [`WORKER_UPDATE.md`](./agent/rules/WORKER_UPDATE.md) — `npm run check:worker-update`: builds two versions, serves the first, then the second at the same address, and says whether a reload picks the new build up, whether the old one stays in the cache, which build opens the deep links offline, and what a first visit does when the worker cannot install. Not in the gates, and why.
- [`WORK_ORDER_PROTOCOL.md`](./agent/rules/WORK_ORDER_PROTOCOL.md) — The startup `PLANS:` check, handoff YAML schema, decision-ledger milestone, resume and clear rules.
- [`ASSISTANT_ROUND.md`](./agent/rules/ASSISTANT_ROUND.md) — The brief rule that briefs vary what shape of work they ask for, then the `AR:` and `WO:` assistant-round reply shapes: when the owner-facing block is dropped and how a `WO:` round replies.

#### `findings/` — one page per area, proved and kept


- [`HEALTH_REFERENCE_SPECIES_WALK_2026-12-20.md`](./agent/findings/HEALTH_REFERENCE_SPECIES_WALK_2026-12-20.md) — One keeper walk of the Health Reference panel on the built audit app at 390 and 1280 with the sample herd for all 11 offered species: one defect proved (species matching by substring makes Cat get Cattle, Cattle get Feline, and Guinea Pig get Swine / Pig); Horse is not selectable; no source change.
- [`BOOT_NAMES_SWEEP_2026-12-20.md`](./agent/findings/BOOT_NAMES_SWEEP_2026-12-20.md) — Boot-read files swept for retired commands and moved pages: three stale names fixed (`AGENTS.md` land-cleanup link, the deleted `adminPlanRunSummary` row in `docs/README.md`, and the deleted-file example in `LANDING.md`); plans-queue wording in `LANDING.md` left alone and listed.
- [`MERGE_TRAIN_STALL_2026-12-20.md`](./agent/findings/MERGE_TRAIN_STALL_2026-12-20.md) — Merge Train stall diagnosed on `origin/main` `ac46a1d01`: runs cancelled while pending (175), drain FATAL on a 256-byte `failed-*` ref (run 50600202934) and on a vanished queue branch (run 50602144101), and a 15-minute budget exit with 1 landed and 12 deferred (run 50598500759); fixed `scripts/merge-train.ts` only.
- [`V3_TAG_PAGE_CHECK_2026-12-19.md`](./agent/findings/V3_TAG_PAGE_CHECK_2026-12-19.md) — Fresh-eyes check of `V3_TAG.md` against `origin/main`, the live decisions, `AskKim/buffy` `agent/team/RULINGS_2026-12-19.md`, today's state pages and `PHONE_TEST_LIST.md`: claim / repo now / keep or fix table, fixed scope, ceilings, retired pointer, wording and the 2026-12-19 firm offline-fix tag block with Kim's one phone check not yet done; packet 3's train revert blocker is recorded at the end.
- [`KEEPER_WALK_HERD_2026-12-15.md`](./app/admin/KEEPER_WALK_HERD_2026-12-15.md) — The 2026-12-15 Herd screen keeper walk at 390 and 1280 on a local production build: empty, one-animal and 55-animal states, search, chips, sorts, breed view, Archived scope, bulk actions, three fixed copy-truth defects and seven owner register rows.

- [`MEMORY_MAP_PAGE_CHECK_2026-12-20.md`](./agent/findings/MEMORY_MAP_PAGE_CHECK_2026-12-20.md) — Fresh-eyes read of `docs/agent/state/MEMORY_MAP.md` on fresh `origin/main` `0887baa05` (initial read `d403a01f2`; concurrent `10ea1c524` fixed the floor, `npm run build`, CSV count, settle/CDP range, seed size and timestamp while the read was open): five-check table (no dead paths; all named local and buffy paths exist; MEASURING.md still names the page), remaining breaks worst first (after-first-pass numbers lack a named script/seed/raw output; wrong commit/base pair; "two reductions" lists three; clean-checkout claim omits Playwright browser setup; missing SPDX; page-update rule and LIVE_DOCS reason unenforced); page untouched.

#### `reports/` — dated, one-off evidence

- [`FRONT_END_CRAWL.md`](./agent/reports/FRONT_END_CRAWL.md) — The 2026-12-13 crawl of the built site with Chromium: every page's headings, canonical, title, JSON-LD and no-JS copy, the sitemap, robots and 404 the build really emitted, the offline cold open, and the four breaks it found — three dead allowlisted deep links, a two-heading no-JS document, and a bare redirect stub.
- [`WALK_FINDINGS.md`](./agent/reports/WALK_FINDINGS.md) — the merged walk record: six walk pages (first run, first ten minutes, first-time keeper, the keeper walk, heavy use, edge cases) in one page, every finding with its screen, its steps, its severity and its date, the open ones first, and the fixed ones with the check that proved each.

### Per-platform deltas

These pages are not rules of their own: each is the short delta that a generated primer for one
assistant embeds. Edit the page, never the primer.

- [`agent/platforms/freebuff.md`](./agent/platforms/freebuff.md) — Freebuff-only delta: one-line verdict, five-minute shell, sandbox reset, single Cloud browser, `cloud_git`.
- [`agent/platforms/gemini.md`](./agent/platforms/gemini.md) — Gemini / AI Studio / Antigravity delta: startup check, plan claims, auto-handoff schema, resume and cleanup.
- [`agent/platforms/claude.md`](./agent/platforms/claude.md) — Claude Code delta, embedded after the engine digest in `CLAUDE.md`.
- [`agent/platforms/copilot.md`](./agent/platforms/copilot.md) — GitHub Copilot delta, embedded after the engine digest in `.github/copilot-instructions.md`.
- [`agent/platforms/cursor.md`](./agent/platforms/cursor.md) — Cursor delta, the body of `.cursor/rules/project.mdc`.
- [`agent/platforms/windsurf.md`](./agent/platforms/windsurf.md) — Windsurf delta, embedded after the engine digest in `.windsurfrules`.
- [`agent/platforms/cline.md`](./agent/platforms/cline.md) — Cline delta, embedded after the engine digest in `.clinerules`.
- [`agent/platforms/roo.md`](./agent/platforms/roo.md) — Roo Code delta, embedded after the engine digest in `.roorules` and its byte-identical twin `.roo/rules/project.md`.
- Generated primers (`GEMINI.md`, `FREEBUFF.md`, `CLAUDE.md`, Copilot, Cursor, Windsurf, Cline, Roo) are rendered from these pages by `npm run regen:agent-config`; edit the page, never the primer.

### Contracts

- [`contracts/store-contract.md`](./contracts/store-contract.md) — the `useWorkspaceStore`
  public surface, its 205-key snapshot and the required changelog. `npm run verify:contract` fails
  when the snapshot and this file disagree.

### Security and owner checks

- [`THREAT_MODEL.md`](./THREAT_MODEL.md) — the durable asset, adversary, trust-boundary and
  hardening baseline; the sweep's `hardening-check` re-verifies it.
- The owner queue lives in code: [`src/domain/humanAttentionRegister.ts`](../src/domain/humanAttentionRegister.ts),
  with an explicit `hard`/`soft` tier and its sign-offs on each row.

### Decisions (ADRs)

- [`decisions/0001-destructive-restore.md`](./decisions/0001-destructive-restore.md) — every
  destructive restore goes through one orchestrator, in one order.
- [`decisions/0002-platform-depth-gates.md`](./decisions/0002-platform-depth-gates.md) — what each
  depth gate fails on, and the two rules that keep its ceilings honest.
- [`decisions/0003-retire-pre-rename-storage-names.md`](./decisions/0003-retire-pre-rename-storage-names.md)
  — the old names are retired outright: no compatibility readers, no copy migration.
- [`decisions/0004-defer-history-rewrite.md`](./decisions/0004-defer-history-rewrite.md) — the
  historical spelling stays in git history; deferred indefinitely, for stated reasons.
- [`decisions/decisions.json`](./decisions/decisions.json) — the decision ledger: every settled
  cross-cutting choice as a `soft`, `rule` or `gated` row, seeded from the four ADRs above plus the
  repo-wide boundaries. `gated` rows name the npm gate that fails when the decision is undone, and
  `npm run verify:decisions` checks the whole file (schema, ids, dates, `supersededBy`, paths, gates
  and the on-disk invariants). Build-excluded: only `tsx` reads it.

### Audit records

- [`antigravity-qa-run-a.md`](./archive/antigravity-qa-run-a.md) — Run A empirical Q&A from an Antigravity
  session on which rule files auto-load, the 24,000-byte truncation boundary, precedence, and
  unverified `.agents/rules/` behavior.
- [`ai-studio-qa-run-a.md`](./archive/ai-studio-qa-run-a.md) — Run A empirical Q&A from an AI Studio
  session on what it auto-loads, its own 24 KB cut and visible marker, platform-over-repo
  precedence, and the `.agents/` discovery it could not verify from inside a session.

### Plans and handoffs

- Work orders, handoffs and plans live in `AskKim/staging` `plans/`. They are read-only from A3-5;
  a plan edit goes on the wire for an assistant to apply.
Claims and plan files live with the plans in `AskKim/staging` `plans/`.
- [`plans/suggestions-backlog.md`](./plans/suggestions-backlog.md) — the owner's scratch pad of
  unimplemented suggestions, worked one entry at a time.

### Release and operations

- [`HOW_TO_UPDATE_RELEASE_FROM_MAIN.md`](./HOW_TO_UPDATE_RELEASE_FROM_MAIN.md) — promoting `main`
  to the frozen `release` presentation branch.
  and which local gate it mirrors.
- [`DEPLOY_WHAT_PUBLISHES_WHAT.md`](./DEPLOY_WHAT_PUBLISHES_WHAT.md) — the three copies of
  `deploy-pages.yml` side by side: what starts each, what each publishes, its URL, whether search
  engines may index it, its base path, and the rule that the live `release` and `main` stay Kim-only.
- [`../.github/WORKFLOWS_GUIDE.md`](../.github/WORKFLOWS_GUIDE.md) — the same workflows as a
  beginner's click-by-click guide.
- [`FULL_SWEEP_SKILL.md`](./FULL_SWEEP_SKILL.md) — the portable audit routine mirrored by
  `AGENTS.md` §"Full sweep".
- [`RECEIPTS_SKILL.md`](./RECEIPTS_SKILL.md) — the portable, non-blocking evidence-report rule
  mirrored by `AGENTS.md` §"Receipts" and pasted into prompts outside this repo.
- [`AGENT_RULES_GENERATED_FILES.md`](./AGENT_RULES_GENERATED_FILES.md) — the ledger merge plumbing,
  the claim pairing and the entry-id procedure that used to sit in `AGENTS.md` §6.

## Generated files: never hand-edit

| File | Regenerate with |
| --- | --- |
| `../MODULES.md` | `npx tsx scripts/list-modules.ts --write` |
| `../dist/robots.txt`, `../dist/sitemap.xml` | `npm run build` (values come from `package.json#homepage`) |

`npm run verify` re-renders the generated documents from their sources and reports every line that
drifts, so a hand edit cannot survive a gate run. A prompt guardrail or an app-wide decision is a row
in [`decisions/decisions.json`](./decisions/decisions.json), gated by `npm run verify:decisions`.

## Operator pages shown in Admin

[`PRE_RELEASE_DEVICE_VERIFICATION.md`](../src/app/adminDocs/PRE_RELEASE_DEVICE_VERIFICATION.md) is the pre-release browser and
device sweep: the external test tools, the legacy engine matrix, the offline and storage round-trip
checks, and the sign-off gate before merging to `release`. It is the owner's process document and is
shown at **Admin → Pre-release verification**, bundled with the Admin chunk only.

The Admin **Run** page (`src/components/RunPage.tsx`) reads three short pages from the same folder:
[`RUN_RULES.md`](../src/app/adminDocs/RUN_RULES.md) (what one run does, and the two facts the decision
table does not hold), [`SOURCES_AND_TRAPS.md`](../src/app/adminDocs/SOURCES_AND_TRAPS.md) (the source
ladder and the traps), and [`RUN_PERMISSIONS.md`](../src/app/adminDocs/RUN_PERMISSIONS.md) (whose
permissions the page talks about, and where each list lives). They point at
`decisions/decisions.json` instead of copying it.

## Agent expectations

[`AGENT_EXPECTATIONS.md`](../src/app/adminDocs/AGENT_EXPECTATIONS.md) is the one-page how-to for picking up work —
where the queue is, how to claim an order and read its heartbeat, the four commands in order, landing on
`main` and looking at the changed screen, which repo is live, and what needs the owner (the V3 pin and the
`[OWNER]` rows) — plus the two rules every agent here is held to: verification is reported as one line, and
pushback is expected rather than tolerated. The binding text is in `../prompts/master_system_prompt.md` §1 and `../AGENTS.md` §1, pinned
by `PRM-015` and `PRM-016`; the Admin screen shows this page in a modal, so it ships with the Admin
chunk and stops being requested when the admin module is hidden.

[`MISSION_GOALS.md`](./MISSION_GOALS.md) is the paste-ready goal template for `/mission` runs: the
handoff it names, the gates and the landing that close a block, the self-solve default and the
conditions that still stop a run, and why the claim comes after the branches are clean.

## Module-level documentation

The layer and folder READMEs describe the code inside them:

- [`../sites/README.md`](../sites/README.md) — the hosted-build staging folder: manifest, Worker and the gitignored `public/` copy of `dist/`.
- [`../src/README.md`](../src/README.md) — the source root, the boot-locked entry files, and every layer.
- [`../src/app/README.md`](../src/app/README.md) — composition root and wiring.
- [`../src/app/ports/README.md`](../src/app/ports/README.md) — the capability ports screens are allowed to use.
- [`../src/components/README.md`](../src/components/README.md) — screens and shared UI pieces.
- [`../src/domain/README.md`](../src/domain/README.md) — the livestock and pedigree domain.
- [`../src/domain/importers/README.md`](../src/domain/importers/README.md) — import formats and their registry.
- [`../src/domain/exporters/README.md`](../src/domain/exporters/README.md) — export formats and their registry.
- [`../src/domain/genetics/README.md`](../src/domain/genetics/README.md) — coat-colour genetics steps (species specs, parsing, inference, simulation).
- [`../src/engine/README.md`](../src/engine/README.md) — content-agnostic engine rules and map.
- [`../src/features/README.md`](../src/features/README.md) — reusable feature modules.
- [`../src/hooks/README.md`](../src/hooks/README.md) — the workspace store and its actions.
- [`../src/hooks/workspaceStore/README.md`](../src/hooks/workspaceStore/README.md) — the workspace-store slices.
- [`../src/native/README.md`](../src/native/README.md) — the bridge surface the Android shell calls.
- [`../src/storage/README.md`](../src/storage/README.md) — browser storage, SQLite split, workers.
- [`../src/utils/README.md`](../src/utils/README.md) — the swappable browser-edge helpers.
- [`../android-wrapper/app/src/main/java/org/askkim/pedigree/wrapper/README.md`](../android-wrapper/app/src/main/java/org/askkim/pedigree/wrapper/README.md) — the Kotlin bridges.
- [`../prompts/preflight/uni/scripts/readme.md`](../prompts/preflight/uni/scripts/readme.md) — the preflight tooling scripts.
- [`../scripts/README.md`](../scripts/README.md) — what each verification gate does.

### Tooling, wrappers and storefront

- [`../.github/README.md`](../.github/README.md) — what the CI workflows, guardrails and assistant instructions are.
- [`../prompts/README.md`](../prompts/README.md) — which prompt file binds an agent and which copies are superseded.
- [`../fastlane/README.md`](../fastlane/README.md) — the Play Store listing copy the APK ships with.
- [`../android-wrapper/README.md`](../android-wrapper/README.md) — the thin Android WebView shell and its bridges.
- [`../apple-wrapper/README.md`](../apple-wrapper/README.md) — the iOS/macOS `WKWebView` contract blueprint.
- [`../ios-wrapper/README.md`](../ios-wrapper/README.md) — the placeholder for future iOS build files.
- [`../desktop-wrapper/README.md`](../desktop-wrapper/README.md) — the Windows/macOS/Linux desktop blueprint.

## Archive

[`archive/`](./archive/) holds the superseded material that a rule, a check or a poll still reads in
this repo: Bea's and Buffy's lessons log, the PR review that `verify:human-register` checks, and the
two Run A platform Q&As. Nothing in the archive is build input.

The archive map and the other 24 archived pages moved to `AskKim/buffy` on 2026-12-17:
`archive/README.md` there is the map of archived pages, what each one holds and the page that
replaced it.
