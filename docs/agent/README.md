SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Agent pages

## PART 1 — FOR HUMANS

This folder holds what an assistant reads, and what you can read when you want the reason behind a rule.

`state/` is what is true right now: what is left to do, what is red, what may not come back.

`rules/` is the long explanation behind a one-line rule in `AGENTS.md`. Deleting one of these pages
deletes a rule's explanation.

`findings/` is one page per area, proved and kept.

`reports/` is dated evidence: the walks, the audits, the crawls. A finding here was true on its date.

## PART 2 — FOR AI / DEVELOPERS

Binding detail behind the one-line rules in `AGENTS.md`, `GEMINI.md` and
`prompts/master_system_prompt.md`. The always-loaded files keep the rules that must bite in the first
few tool calls; these pages hold the tables, edge cases and mechanics those rules point at. Read the
map first: [`rules/AGENT_READING_MAP.md`](./rules/AGENT_READING_MAP.md), and read [`MEMORY_JOGGER.md`](./MEMORY_JOGGER.md) on every poll — it is one line per thing that must never be forgotten, each naming the page that says it in full.

A page under `rules/` is not scratch: remove it only together with the pointer to it in the
always-loaded file. `state/` pages are rewritten as the work moves. `reports/` pages are never
rewritten; a newer report is a new page.

### state/ — what is true at the start of a run

| Page | What it holds |
| --- | --- |
| [`EMPTY-STATES-WORDS-2026-12-21.md`](./state/EMPTY-STATES-WORDS-2026-12-21.md) | `EMPTY-STATES-WORDS-1` on fresh `origin/main` `d8aba8c91`: five failing empty states now name the next step (Gantt, hub Master Task List Done/Open) and two add `Reset Herd Filters` and `Reset Offloaded Filter`; red-first tests in four existing files, 111/111 pass; 390×844 and 1280×900 browser walk on keeper build `assets/index-CSrpgMat.js` (`fe3a966d`), 0 page errors; no other empty state changed. |
| [`PER-CHAT-CLAIMS-2026-12-21.md`](./state/PER-CHAT-CLAIMS-2026-12-21.md) | `PER-CHAT-CLAIMS-1`: one claim file per chat on staging (`claims/freebuff-<chat id>.md`), 8-hour work-chat hold and 1-hour Buffy hold unchanged, `npm run verify:claims` names both files on a same-row conflict and prints stale claims as takeable. |
| [`HALF-WRITE-2026-12-21.md`](./state/HALF-WRITE-2026-12-21.md) | Idle shape 30 half-write tab-close walk on fresh `origin/main` `f01423cc9` keeper build `assets/index-CJYabcmn.js`: closed the tab mid-save (edited animal), in import review and mid-merge, and mid-ZIP backup worker write; all three reopened in the old state, no half-written data, no keeper message about the interruption; backup temp `.crswap` 29,974 B and 0-byte `.zip` removed by boot sweep; docs only. |
| [`OFFLINE-2026-12-21.md`](./state/OFFLINE-2026-12-21.md) | Idle shape 14 offline walk on `d9c082efa` keeper build `index-fvON81Cu.js`: first screen is cached Home with `No connection. Everything you save stays on this device.`; works list covers load, add, edit, import, ZIP backup, restore and certificate; fails list has weather offline sentence (clear) and 2A Import Herd rejecting the 2A starter CSV template with a misleading `not the app's own` message (worst); follow-up copy row on `41205d421` fixed the 2A refusal, helper and Help words without changing what 2A or 2B accepts; print dialog and native folder picker not seen in headless. |
| [`FIRST-TEN-MINUTES-2026-12-21.md`](./state/FIRST-TEN-MINUTES-2026-12-21.md) | Idle shape 7 started on fresh `origin/main` `dffa93d12` (merged `294cea41c`), dev preview `assets/index-Dmu4SGBA.js`: new keeper's first ten minutes, 4-rabbit CSV in, one day (weight log and task), CSV and ZIP out, ZIP restore whole and CSV re-import partial; 24 stops with exact screen words, three worst: starter template rejected by `Import Herd (.CSV)`, backup status contradiction, CSV out/back loses task and care log; follow-up answer: Herd (.CSV) is animals only by design (41-column roster, current weight only); copy fix landed: 01 · System Backup now says the CSV is the herd roster for a spreadsheet, not a backup, cannot be restored, and points to Complete Backup (.ZIP) or Timestamped Full Backup (.JSON) for the whole workspace; 03 · Exporters uses Complete Backup (.ZIP); backup status copy fix landed (base fresh `origin/main` `458682476`): `No copy saved off this device yet`, `Off-device backup recommended`, and `Local snapshots stay in this browser.` beside Local Backups counts, no banner timing/count/`src/App.tsx` change; 390 × 844 look with local snapshots, `lint`/`verify:gates`/`verify:bundle-budget` PASS. |
| [`EMPTY-STATES-2026-12-21.md`](./state/EMPTY-STATES-2026-12-21.md) | Idle shape 4 empty-state walk on `df053b6fa`: 10 screens, 18 empty states, 3 failed (Herd Archived, Breeding Calendar selected day, Tasks Done). Follow-up copy row on `695973fda` fixed all 3; 390 x 844 rewalk shows all 18 pass, 0 fail. Copy only, no `src/App.tsx`, no ceiling raised. |
| [`SCREEN-WALK-COPY-2026-12-21.md`](./state/SCREEN-WALK-COPY-2026-12-21.md) | `SCREEN-WALK-COPY-1`: screen-walk copy row, words only. Backup banner drops `external` and the `(.JSON)` detail; import preview uses `File type`, `Files to import`, `Remove all files` and a plain import paragraph; backup check card uses `Backup check`, plain mode choices, `Record checks`, `Species in this backup file` and plain impact headings. No `src/App.tsx`, duplicate Home banner or cut sample lines touched; no ceiling raised. |
| [`IMPORT-EXPORT-HUB-WORDS-2026-12-20.md`](./state/IMPORT-EXPORT-HUB-WORDS-2026-12-20.md) | `IMPORT-EXPORT-HUB-WORDS-1` landed in merge `9a9ec2ed9`, row moved to `[DONE]`; part 1 SQLite door becomes `Replace Workspace (.SQLITE)` with replace/cannot-merge line and matching help entry; part 2 restore card becomes `archived)` and three plain integrity lines; final part: restore card uses plain delta words and names Local Backups under Section 01 for the safety copy, merge card drops `photo(s)`; focused tests, lint, gates, no ceiling raised. |
| [`w1-store-split-replay-gate-2026-12-21.md`](./state/w1-store-split-replay-gate-2026-12-21.md) | W1 P1–P4: replay gate + fixtures, red-first proof, P3 baseline, P3b keeper walk at 390/1280 (0 console errors; file-picker/disk step for Kim), P4 feed auto-purge slice landed `db65e4166` after the 4957 KiB precache trim; P5 extraction reverted at +3,382 B over the boundary. |
| [`OFFLINE-2-GUARD-WORDS-2026-12-20.md`](./state/OFFLINE-2-GUARD-WORDS-2026-12-20.md) | `OFFLINE-2-GUARD-WORDS-1` on fresh `origin/main` `9685059ff`: Startup Recovery Guard card tells an offline keeper to reconnect before pressing Reload Clean App; online footer unchanged; red-first test, 390/1280 look, no ceiling raised. |
| [`DOC-REACHABILITY-2026-12-20.md`](./state/DOC-REACHABILITY-2026-12-20.md) | `DOC-REACHABILITY-1` on fresh `origin/main` `21ef5a174`: orphan count 1 before, 0 after; REMAINING_WORK PART 2 names the five V4 engine prep plan sets in staging, docs/README names the archived PR review page. |
| [`PHOTO-GALLERY-DIM-2026-12-20.md`](./state/PHOTO-GALLERY-DIM-2026-12-20.md) | `PHOTO-GALLERY-DIM-1` on fresh `origin/main` `d62e597c13`: the photo gallery alert keeps the optimizer's pixel-limit reason (`Image "huge.png" (20000x300 px) exceeds the safe pixel resolution limit (16,384px / 100 MP).`) for a huge-dimension image and keeps the decode hint for renamed text and PDF failures; red-first and guard tests in `animalPhotoGalleryBacklog.render.test.tsx`; alert checked at 390 × 844 and 1280 × 900; no pixel limit, storage, layout, `src/App.tsx` or boot-lock change. |
| [`IMPORT-RECEIPT-TOTAL-2026-12-20.md`](./state/IMPORT-RECEIPT-TOTAL-2026-12-20.md) | Import receipt refused-row total fix: existing lines kept, refused-row sentence added only when a row was refused; tests and 390/1280 screenshots. |
| [`EMPTY-STATES-2026-12-20.md`](./state/EMPTY-STATES-2026-12-20.md) | `EMPTY-STATES-1` fix: empty-state sentences verified, dead Master Task List hint and full-herd prop removed; tests pass. |
| [`BREED-PICKER-SR-2026-12-20.md`](./state/BREED-PICKER-SR-2026-12-20.md) | `BREED-PICKER-SR-1` fix: Breed options folded into the combobox as a hidden arrow; tests and 390/1280 tree checks. |
| [`POLL-LIST-GATE-GAP-2026-12-20.md`](./state/POLL-LIST-GATE-GAP-2026-12-20.md) | `POLL-LIST-GATE-GAP-1` fix: poll list 13 reads incl. WT_POINTERS and Dev chat box, wake card conditional, wake README matches. |
| [`TAP-TARGETS-44-2026-12-20.md`](./state/TAP-TARGETS-44-2026-12-20.md) | `TAP-TARGETS-44-1` on fresh `origin/main` `7178641c5`: keeper screens 0 under 44 px after `61e4b7425`; 390 x 844 sweep found 10 left, all Growth chart points (7 growth at 3.6 px, 3 seasonal at 3.8 px); 44 x 44 overlay buttons with nearest-point taps fix all ten, dots unchanged, scrollWidth 390, no colour change, 39 tests pass; print dialogs not measured; toolbar targets open. |
| [`AFTER-TAG-TIDY-ARCHIVE-2026-12-21.md`](./state/AFTER-TAG-TIDY-ARCHIVE-2026-12-21.md) | After-tag tidy archive batch: 2 state and 2 findings pages moved to `AskKim/staging` `agent-archive/`. |
| [`EVANS-NAME-ONLY-2026-12-21.md`](./state/EVANS-NAME-ONLY-2026-12-21.md) | Evans name-only mentions reworked in 7 source files; protected pages and real `.XPEDX` names left. |
| [`TWO-TABS-ASLEEP-2026-12-21.md`](./state/TWO-TABS-ASLEEP-2026-12-21.md) | Asleep-tab catch-up test added and red-checked; no app code changed. |
| [`EVERY-SCREEN-CLIPS-2026-12-21.md`](./state/EVERY-SCREEN-CLIPS-2026-12-21.md) | Clipped-line fixes and 390/1280 recheck; Pedigree card text still clips (next job). |
| [`ZOOM-CLIPS-200-400-2026-12-21.md`](./state/ZOOM-CLIPS-200-400-2026-12-21.md) | `ZOOM-CLIPS-FIX-1` on fresh `origin/main` `924f22bd6`: fixed real clips at 200% and 400% zoom, worst values first (Edit Animal weight `10.04`, registration, breeder, owner, weight unit, sire/dam search; then long placeholders/selects); browser walk clean, dev preview stays 4961 KiB. |
| [`PHONE-WIDTH-PEDIGREE-2026-12-21.md`](./state/PHONE-WIDTH-PEDIGREE-2026-12-21.md) | Phone-width Pedigree: toolbar controls at 44 px tall and the phone subject picker helper; fit-on-open preview default held for Kim. |
| [`PEDIGREE-CARD-TEXT-2026-12-21.md`](./state/PEDIGREE-CARD-TEXT-2026-12-21.md) | Pedigree card text cut-line counts at 390/1280; stopped for Kim's choice. |
| [`OWNER-CALLS-2026-12-21.md`](./state/OWNER-CALLS-2026-12-21.md) | Three owner calls that hold the most rows: repeat-import duplicate skip, CSV conflict default, and Pedigree card text at 390; source-checked choices and waits, no decision made. |
| [`TWO-NAMES-2026-12-21.md`](./state/TWO-NAMES-2026-12-21.md) | One thing, two names: 31 keeper-facing word pairs with exact words, screens, word to keep and why; list for Kim, no code or copy changed. |
| [`TAP-AND-CONTRAST-2026-12-21.md`](./state/TAP-AND-CONTRAST-2026-12-21.md) | Idle shape 21 tap targets and contrast at phone width, with fix row on fresh `origin/main` `294cea41c`: 0 controls under 44 × 44, 0 contrast failures (selected Herd `Doe` label now `--workspace-ink`, 10.60:1), 112 controls closer than 8 px to a neighbour (25 severe, 87 tight), down from 175 close and 1 contrast failure; Tasks Edit/Delete, Species Hub task actions and move buttons, Herd list filters/actions and Breeding Calendar day grid now have 8 px gaps; CSS/colour only, no behaviour, no new screen, `src/App.tsx` untouched. |
| [`SCREEN-READER-2026-12-21.md`](./state/SCREEN-READER-2026-12-21.md) | Idle shape 20 add/edit/save-backup screen-reader walk plus fix row: first walk found 7 bad names; fix row on fresh `origin/main` `48554acc8` names all five backup `Restore` buttons by row kind/date/size and gives both `Subject Animal` pickers unique ids and labels; new count **0 bad names**; fresh AX read, focused 117 tests, lint, bundle budget and gates pass; names/ids/labels only. |
| [`ICS-IMPORT-FIXES-2026-12-21.md`](./state/ICS-IMPORT-FIXES-2026-12-21.md) | Calendar-import fixes parts 1 to 3, including species-unknown rows shown by default; duplicate-skip matching waits for Kim. |
| [`ZOOM-CLIP-320-2026-12-21.md`](./state/ZOOM-CLIP-320-2026-12-21.md) | `ZOOM-CLIP-320-1`: high-zoom select side padding and full-row 44 px birth-certificate option inputs; 9 listed 1280 px/400% controls now 0 clipped (Weight hint still clips at 1280 px/400%, 390 px widths unchanged). |
| [`VERIFY-SCRIPTS-GROUP-2026-12-21.md`](./state/VERIFY-SCRIPTS-GROUP-2026-12-21.md) | `VERIFY-SCRIPTS-GROUP-1`: 12 small one-check `verify:*` scripts grouped into 4 grouped commands plus `verify:naming`; `verify:*` 75 -> 67, gates 57 -> 52, every check still runs, grouped scripts pass on fresh main. |
| [`TRAIN-BATCH-QUEUE-2026-12-21.md`](./state/TRAIN-BATCH-QUEUE-2026-12-21.md) | `TRAIN-BATCH-QUEUE-1`: `npm run land:batch` queues 1-6 commits at once so one Merge Train run carries the batch; limit 6, failure case keeps one bad branch off `main` in `failed-*`, run stays red; real-run proof for batch success, batch failure and single-branch path. |
| [`ZOOM-REFLOW-200-400-1-2026-12-21.md`](./state/ZOOM-REFLOW-200-400-1-2026-12-21.md) | `ZOOM-REFLOW-200-400-1`: CSS-only high-zoom stacking and 11px control text at 640x512 and 320x512; walk leaves 4 flags at 200% and 17 at 400% named in the page; no ceiling or prompt change. |
| [`ERROR-FIX-PDF-SKIP-2026-12-21.md`](./state/ERROR-FIX-PDF-SKIP-2026-12-21.md) | `ERR-DEADEND-PDF-HIDDEN-SCANNER-1`: skipped `.pdf` at Imports 2B gives a CSV way out when the scanner is hidden and keeps the scanner sentence when `ocrScannerEnabled` is true; red-first render check, filename kept. |
| [`ERROR-WORDS-2026-12-21.md`](./state/ERROR-WORDS-2026-12-21.md) | Error words, idle shape 5: 102 keeper-reachable message families, now 101 plain with a way out and 1 dead end (slow-boot notice, no keeper action); fix round gave 35 dead ends a way out; screen, trigger, source file and worst three included. |
| [`ERROR-WORDS-FIX-2026-12-21.md`](./state/ERROR-WORDS-FIX-2026-12-21.md) | State page for the error-words copy round: 35 dead ends became plain sentences with a way out, 1 left as written with no action, new count 101 / 1; 390 wide walk of six changed messages; `App.tsx` untouched. |
| [`ERROR-WORDS-ROUND2-2026-12-21.md`](./state/ERROR-WORDS-ROUND2-2026-12-21.md) | State page for ERROR-WORDS round 2 on `b70cf3da0`: 15 more keeper-facing failure families given a plain next step, 2 messages left for an owner decision, guard test `keeperFailureSentences.test.ts`, seven 390 wide screenshots. |
| [`ERROR-FIX-GCAL-CONNECT-2026-12-21.md`](./state/ERROR-FIX-GCAL-CONNECT-2026-12-21.md) | State page for `ERR-WRONG-WAY-GCAL-CONNECT-1` on `a139e2a96b`: rejected pasted Google token shows the existing expired-session sentence and drops the false connected panel; failing check named; 390/1280 walk. |
| [`windows-shell-phase2-2026-12-21.md`](./state/windows-shell-phase2-2026-12-21.md) | Windows shell Phase 2/3 workorder by `buffy`: first-group extras built (start minimized, Jump List, `.json` file associations, drag-and-drop import), Linux static and pure-std tests only, Windows runtime checks open. |
| [`FIRST-IMPORT-COPY-2026-12-21.md`](./state/FIRST-IMPORT-COPY-2026-12-21.md) | First-import copy: starter real-animal warning on download and preview, plain words for importer name, Getting Started card, lifecycle heading, column mapping list, and one plain Merge sentence and Restore sentence each; copy only, checks and 390/1280 looks. |
| [`NEW-KEEPER-WALK-12-17-2026-12-21.md`](./state/NEW-KEEPER-WALK-12-17-2026-12-21.md) | New-keeper copy and layout fixes: plain words across import, Add, record, weigh, print, breeding, kindling, Home, Hub and backup, and Sync in ZIP README and restore hints; copy only, focused tests, tsc and gates. |
| [`DELETE-MARKER-WORDS-2026-12-21.md`](./state/DELETE-MARKER-WORDS-2026-12-21.md) | Deleted marker words: Herd badge and delete toast say Deleted for a deleted animal marker. |
| [`ZOOM-REFLOW-390-2026-12-21.md`](./state/ZOOM-REFLOW-390-2026-12-21.md) | Pedigree at 200%, certificate and print preview at 200% and 400%: wrapping and scroll fixes. |
| [`HERD-BANNER-WORDS-2026-12-21.md`](./state/HERD-BANNER-WORDS-2026-12-21.md) | Herd banner words: boot-locked `src/App.tsx` labels now say `Save a backup` and `Remind me in 24 hours`; same behavior, boot hash re-pinned, verify:gates and lint pass. |
| [`MAIN-RED-AFTER-HUB-2026-12-21.md`](./state/MAIN-RED-AFTER-HUB-2026-12-21.md) | Five round-12 red tests fixed: schema v19 pin plus v18 fixture, current Kindling date and terracotta badge copy, plain Settings restore hints (Backup, Install & Shortcuts), and a scroll waitFor; focused tests, tsc, gates. |
| [`AskKim/staging/agent-archive/state/DOC-CLAIMS-STALE-PATHS-2026-12-20.md`](https://github.com/AskKim/staging/blob/main/agent-archive/state/DOC-CLAIMS-STALE-PATHS-2026-12-20.md) | Archived from A3-5 in the after-tag tidy. Stale path claims cleared: `check:doc-claims` 29 to 0; dead paths replaced with the deletion commits. |
| [`w7-duplicate-helpers-2026-12-19.md`](./state/w7-duplicate-helpers-2026-12-19.md) | W7 cleanup: duplicate helper scan and safe merges; 85 names left apart with reasons; budget proof. |
| [`AskKim/staging/agent-archive/state/google-oauth-redirect-setup-2026-12-19.md`](https://github.com/AskKim/staging/blob/main/agent-archive/state/google-oauth-redirect-setup-2026-12-19.md) | Archived from A3-5 in the after-tag tidy. Google OAuth redirect look and fix: `BASE_URL` redirects, console URIs and Android return; fix on `main`. |
| [`ARCHIVE.md`](./state/ARCHIVE.md) | Where moved A3-5 pages went: the `AskKim/buffy` map and the Tier 2 archive homes. |
| [`AskKim/staging/plans/two-device-handoff-2026-12-19.md`](https://github.com/AskKim/staging/blob/main/plans/two-device-handoff-2026-12-19.md) | Moved to the staging plans home; work orders and handoffs live there. |
| [`starter-csv-template-2a-2026-12-19.md`](./state/starter-csv-template-2a-2026-12-19.md) | Keeper first-hour fix 1: starter CSV download sits in 2A beside Import Herd; tests, build and browser looks. |
| [`spaghetti-w2-unused-exports-2026-12-20.md`](./state/spaghetti-w2-unused-exports-2026-12-20.md) | W2 read-only unused-export look: 142 exports found, 9 delete, 108 un-export, 25 keep; no code deleted. |
| [`MEMORY_MAP.md`](./state/MEMORY_MAP.md) | Memory the app holds after first paint and seven steps, measured on the keeper build; top consumers and safe reductions. |
| [`SITE_FIELD_GUIDE.md`](./state/SITE_FIELD_GUIDE.md) | Dated snapshot of routes, data layer, modules, gates and oddities; re-check against `main` before quoting. |
| [`MODULE_KEEP_OFF.md`](./state/MODULE_KEEP_OFF.md) | The keep-off module list with the ruling behind each and the `verify:keep-off` check. |
| [`REMAINING_WORK.md`](./state/REMAINING_WORK.md) | Signpost: plans live in `AskKim/staging` `plans/`; an open plan is claimed on the wire. |
| [`repeat-questions-2026-12-16.md`](./state/repeat-questions-2026-12-16.md) | Ten repeat questions with answer links; nine needed only a pointer, one added a measuring note. |
| [`V3_TAG.md`](./V3_TAG.md) | What the V3 tag means: gate, importers, durability, offline-fix block and the open phone check. |
| [`AskKim/staging/plans/job-13-qr-handoff-2026-12-16.md`](https://github.com/AskKim/staging/blob/main/plans/job-13-qr-handoff-2026-12-16.md) | Moved to the staging plans home; QR images stay in A3-5. |
| [`READING_CYCLE.md`](./rules/READING_CYCLE.md) | Reading cycle: pointer passes over eight groups in four days, the warm pointer sheet and the slot rule. |

### rules/ — the detail behind a one-line rule

| Page | What it holds |
| --- | --- |
| [`ORPHAN_DOCS_AND_RETIRED_WAKE_CARDS.md`](./rules/ORPHAN_DOCS_AND_RETIRED_WAKE_CARDS.md) | The orphan docs and retired wake cards rule: the weekly scheduled report, how orphans and live chat labels are derived, its one rolling issue and that it only reports. |
| [`DOC_INDEX_ROWS.md`](./rules/DOC_INDEX_ROWS.md) | The daily doc index row check: what it checks, its rolling `doc-index-check` issue, its schedule and permissions, how to run it by hand, and what to do when a report arrives. |
| [`OWNER_REGISTER_DIGEST.md`](./rules/OWNER_REGISTER_DIGEST.md) | The daily owner register liveness digest: runs `verify:human-register` and `owner:queue`, lists open hard and soft rows with one-line asks, flags moved evidence anchors or closed tracked plans, updates one rolling issue and never edits the register or any file. |
| [`WEEKLY_DOC_SWEEP.md`](./rules/WEEKLY_DOC_SWEEP.md) | The weekly doc sweep rule: the scheduled full `check:doc-claims`, `verify:agent-doc-links` and `audit:docs -- --check` run, its one rolling issue and that it only reports. |
| [`AGENT_READING_MAP.md`](./rules/AGENT_READING_MAP.md) | What an assistant should read on a coding task, in what order, what to skip, and where each rule lives. |
| [`AI_STUDIO_FAST_BOOT.md`](./rules/AI_STUDIO_FAST_BOOT.md) | the AI Studio import fast-boot facts and the three-line boot reply, moved out of `AGENTS.md` §0. |
| [`ALPHA_3_RELEASE_READINESS.md`](./rules/ALPHA_3_RELEASE_READINESS.md) | what `main` says about alpha.3, what the release gate still refuses, the dispatch commands and the after-checks. |
| [`ARCHITECTURE_PASS.md`](./rules/ARCHITECTURE_PASS.md) | the merged architecture-pass page: the routine (layer order, finding bar, record and proof shape) and pass 1 as its first dated record. |
| [`BROWSER_EVIDENCE.md`](./rules/BROWSER_EVIDENCE.md) | the merged browser page: the rootless browser-library recipe, how to drive a real screen in the chat browser, and the observed click-through run. |
| [`COVERAGE.md`](./rules/COVERAGE.md) | the merged coverage page: the dark lines closed by tests and the ones unreachable by design, plus the measured 2026-12-10 post-split baseline on both sides of the engine split. |
| [`DOC_CLAIMS.md`](./rules/DOC_CLAIMS.md) | `npm run check:doc-claims`: reads the docs and the checks' own pass lines and lists every path, `npm run` name, `?route=` value or page they promise that the tree does not have. Not in the gates, and why. |
| [`ENGINE_DIGEST.md`](./rules/ENGINE_DIGEST.md) | the 2,500 B digest of non-negotiables that every generated primer for a platform without `AGENTS.md` auto-load embeds. |
| [`ENGINE_REPO_SETUP.md`](./rules/ENGINE_REPO_SETUP.md) | the owner's steps to create the `engine` repository, the settings that matter, what lands first and the command that proves the switch. |
| [`FRIEND_TEST_KIT.md`](./rules/FRIEND_TEST_KIT.md) | The Alpha 3 keeper test for someone who does not use the repo: one page a friend follows on a phone in about fifteen minutes — two animals, a weight, a breeding, a pedigree, a backup out and that backup back in — what to see at each step, what to write when it fails, five questions in words, no account or telemetry, and the three things it cannot cover. |
| [`FULL_SWEEP_RUNBOOK.md`](./rules/FULL_SWEEP_RUNBOOK.md) | The full-sweep routine moved out of `AGENTS.md`: Phase 1 gate table, guardrails, launcher steps, report contract and the live-hosting hard stop. |
| [`HIDE_MODULE.md`](./rules/HIDE_MODULE.md) | The 4-part `hide-module` system (runtime filter, Vite screen/panel stubber, payload pruner, changelog sync) vs `hider-helper`. |
| Buffy team pages (Batch 4, 2026-12-18) | Moved out of A3-5 to `AskKim/buffy`: `agent/START_AS_A_NEW_ASSISTANT.md`, `agent/START_FAST.md`, `agent/WORKING_TOGETHER.md`, `agent/RECAP.md`, `agent/MEMORY_AND_JUDGEMENT.md`, `agent/WHAT_AN_ASSISTANT_CAN_DO.md`, `agent/HOUSEKEEPING.md`, [`agent/team/CHANNEL.md`](https://github.com/AskKim/buffy/blob/main/agent/team/CHANNEL.md), `agent/team/STATE_OF_PLAY.md`, `agent/team/RULINGS_2026-12-13.md`, `agent/team/OWNERSHIP.md`, `agent/team/LANDED.md`, [`agent/team/MISC_BRIDGE.md`](https://github.com/AskKim/buffy/blob/main/agent/team/MISC_BRIDGE.md), `agent/team/WIRE_HOWTO.md`; see [`AskKim/buffy` `agent/MOVED_FROM_A3_5.md`](https://github.com/AskKim/buffy/blob/main/agent/MOVED_FROM_A3_5.md). |
| [`IOS_STORAGE_ROUTING.md`](./rules/IOS_STORAGE_ROUTING.md) | WebKit eviction, the native-SQLite bridge route and desktop parity. |
| [`LANDING.md`](./rules/LANDING.md) | the merged landing page: `npm run land`, the `queue-*` branch, the single-writer Merge Train and its four checks, quarantine, the merge-integrity drop defect and the five legs of its guard. |
| [`LIVE_HOSTING_AND_TOPOLOGY.md`](./rules/LIVE_HOSTING_AND_TOPOLOGY.md) | Branch topology, the live-hosting lock and how to report a blocked check. |
| [`MEASURING.md`](./rules/MEASURING.md) | One command per quoted number, with the base, the direction and the file it lands in. |
| [`MODULES_AND_OVERLAPS.md`](./rules/MODULES_AND_OVERLAPS.md) | The module plan and where modules meet, the companion to `SHAPES_AND_WORDS.md`: which module holds each thing, which module owns it, the calendar versus the breeding calendar, the three Admin charts, and the corrections that cross-check made. |
| [`MODULE_FIELD_HOMES.md`](./rules/MODULE_FIELD_HOMES.md) | The rule that a field or a button belongs to the module that displays it, its three homes, and the audit of what is still floating. |
| [`OFFLINE_DEEP_LINKS.md`](./rules/OFFLINE_DEEP_LINKS.md) | `npm run check:offline-deep-links`: from a real build, opens every deep-linkable route with the network cut and checks the page rendered, the title, the `page-title` heading and that nothing reached the network. Not in the gates, and why. |
| [`OLD_DEVICE_AND_BROWSER_FLOOR.md`](./rules/OLD_DEVICE_AND_BROWSER_FLOOR.md) | The three browser floors, why they disagree, the five things we overlook for old devices and browsers with a severity for each, and the API-floor gate that keeps the newest one from returning. |
| [`PEDIGREE_EXPRESS_PLAN.md`](./rules/PEDIGREE_EXPRESS_PLAN.md) | Kim's plan for the core copy, the second and much lighter app: its five preconditions, the fork-and-strip start, the V5–V6 window, the go/no-go that bins it, and the line that "lean" is the AI Studio workaround and not this product. |
| [`PEDIGREE_FROM_BACKUP.md`](./rules/PEDIGREE_FROM_BACKUP.md) | The engine-with-no-browser proof: `npm run pedigree:from-backup` prints a four-generation tree from a backup file, and what that does and does not prove. |
| [`PLAN_LIFECYCLE.md`](./rules/PLAN_LIFECYCLE.md) | Short retired notice: plans live in `AskKim/staging` `plans/`; current rule in `WORK_ORDER_PROTOCOL.md`. |
| [`POLL_LIST.md`](./rules/POLL_LIST.md) | The poll read list from lesson 11 and the `npm run verify:poll-list` check that holds it; a wake card is read only when the chat has one. |
| [`PLATFORM_RULES_FINDINGS.md`](./rules/PLATFORM_RULES_FINDINGS.md) | what each assistant platform loads and the cap it enforces, the ten rule primers and their sizes, the Freebuff mechanics, and what is left to fix. |
| [`PLATFORM_SHELLS.md`](./rules/PLATFORM_SHELLS.md) | the browser, Android WebView, Apple and desktop shells and the `@engine/bridge/*` contract each one implements. |
| [`RULE_DETAILS.md`](./rules/RULE_DETAILS.md) | late-biting rule detail moved out of `AGENTS.md`: coverage timing, baseline builds, budget re-records, skill publishing, landing follow-through. |
| [`SHAPES_AND_WORDS.md`](./rules/SHAPES_AND_WORDS.md) | The app's shapes and words, for anyone designing a module or the engine: the ten groupings, the two shapes the engine is missing, item versus event, the two kinds of file, and Kim's cull vocabulary. |
| [`SILENT_CATCH_REASONS.md`](./rules/SILENT_CATCH_REASONS.md) | the durable classification of silent `catch` clauses. |
| [`START_HERE.md`](./rules/START_HERE.md) | Pointer to `AGENT_READING_MAP.md` §1 with the first three reading steps; run `npm run start:here` for checkout state. |
| [`SWEEP_RULED_OUT_AND_PHASES.md`](./rules/SWEEP_RULED_OUT_AND_PHASES.md) | the merged sweep page: every landed fix and ruled-out surface with its evidence, plus the Phase 2 repo-inventory and Phase 3 live-environment tables. |
| Shared timings | The shared timings page now lives in [`AskKim/buffy` `agent/TIMINGS.md`](https://github.com/AskKim/buffy/blob/main/agent/TIMINGS.md). |
| [`WORKER_UPDATE.md`](./rules/WORKER_UPDATE.md) | `npm run check:worker-update`: builds two versions, serves the first, then the second at the same address, and says whether a reload picks the new build up, whether the old one stays in the cache, which build opens the deep links offline, and what a first visit does when the worker cannot install. Not in the gates, and why. |
| [`WORK_ORDER_PROTOCOL.md`](./rules/WORK_ORDER_PROTOCOL.md) | The startup `PLANS:` check, handoff YAML schema, decision-ledger milestone, resume and clear rules. |
| [`ASSISTANT_ROUND.md`](./rules/ASSISTANT_ROUND.md) | The brief rule that briefs vary what shape of work they ask for, then the `AR:` and `WO:` assistant-round reply shapes: when the owner-facing block is dropped and how a `WO:` round replies. |

### findings/ — one page per area, proved and kept

| Page | What it holds |
| --- | --- |
| [`EMPTY-STATES-WALK-2026-12-21.md`](./findings/EMPTY-STATES-WALK-2026-12-21.md) | Keeper empty-state walk on fresh `origin/main` `a139e2a96b` keeper build `assets/index-DS92UbZD.js` (`a139e2a9`, built 2026-12-21T11:03:38.896Z) at 390×844 and 1280×900: 10 keeper screens plus Animal Record and Offloaded animals dialog, 37 states checked, 32 pass, 5 fail — worst `EMPTY-DASHBOARD-1` Gantt `No scheduled rabbit tasks match the active filter.` (wrong cause, no next step), plus `EMPTY-HERD-1` filter empty and `EMPTY-IMPORTEXPORT-1` offloaded filter empty with no reset, and hub Master Task List Open/Done empties with no next step; 1 source-only; no app code changed. After the fix: `EMPTY-STATES-WORDS-1` changed the five sentences and added `Reset Herd Filters` and `Reset Offloaded Filter`; rewalked on keeper build `assets/index-CSrpgMat.js` (`fe3a966d`, built 2026-12-21T11:51:22.170Z) at 390×844 and 1280×900, all five show the exact proposed words and buttons, 0 page errors; red-first tests 111/111 pass. |
| [`ERROR-MESSAGES-WALK-2026-12-21.md`](./findings/ERROR-MESSAGES-WALK-2026-12-21.md) | Keeper error-message walk on `ed1fb1806`: 3 failing families after the `ERROR-WORDS` round fixed 35; worst is the Google Calendar connect error (wrong cause/way out, contradicts `Connected as Google Account`), plus skipped PDF pointing to the hidden Paper & PDF Scanner and the slow-boot note; walked at 390 and 1280; no app code changed. |
| [`LANDING_RULE_READ_2026-12-20.md`](./findings/LANDING_RULE_READ_2026-12-20.md) | Cold read of `LANDING.md`: 36 claim groups, 26 hold and 10 breaks, with page and source lines; page untouched. |
| [`SITE_FIELD_GUIDE_READ_2026-12-20.md`](./findings/SITE_FIELD_GUIDE_READ_2026-12-20.md) | Cold read of `SITE_FIELD_GUIDE.md`: 39 claim groups, 20 hold and 19 breaks, with page and source lines; guide untouched. |
| [`ICS_TITLE_VARIANTS_2026-12-20.md`](./findings/ICS_TITLE_VARIANTS_2026-12-20.md) | Calendar ICS title shapes: skipped rows stay for the keeper, `?` parents skip, matching and wording proposal only. |
| [`ZOOM_REFLOW_2026-12-20.md`](./findings/ZOOM_REFLOW_2026-12-20.md) | Report-only zoom reflow look at 200% and 400% on Pedigree, Add animal, Shows and Reports; clipped controls listed. |
| [`BRANCH_TRIAGE_2026-12-20.md`](./findings/BRANCH_TRIAGE_2026-12-20.md) | Report-only remote branch triage: merged, stale and odd refs counted; no branch deleted or pushed. |
| [`AskKim/staging/agent-archive/findings/KEEPER-ERROR-MESSAGES_2026-12-20.md`](https://github.com/AskKim/staging/blob/main/agent-archive/findings/KEEPER-ERROR-MESSAGES_2026-12-20.md) | Archived from A3-5 in the after-tag tidy. Keeper error and warning walk: 64 message families name a next step, 36 dead ends listed with plain fixes. |
| [`AskKim/staging/agent-archive/findings/OFFLINE-SWITCH-NETWORK-WALK_2026-12-20.md`](https://github.com/AskKim/staging/blob/main/agent-archive/findings/OFFLINE-SWITCH-NETWORK-WALK_2026-12-20.md) | Archived from A3-5 in the after-tag tidy. Read-only offline-switch network walk: every outbound request and 9 named defects; no app code changed. |
| [`DEFECT_DONE_WITHOUT_CHECK_SWEEP_FRESH_EYES_2026-12-20.md`](./findings/DEFECT_DONE_WITHOUT_CHECK_SWEEP_FRESH_EYES_2026-12-20.md) | Done-without-check sweep: 137 done rows checked, 5 rows have no check; report-only. |
| [`CODE_REVIEW_IMAGES_2026-12-20.md`](./findings/CODE_REVIEW_IMAGES_2026-12-20.md) | Image and junk chunk review D1-D3 and T6: 240.22 MB removed over two passes, 27.31 MB left. |
| [`CODE_REVIEW_R5_SCREENS_2026-12-20.md`](./findings/CODE_REVIEW_R5_SCREENS_2026-12-20.md) | Code review R5 screens chunk: 117 component files measured, optimization table, duplicate groups and cuts; report-only. |
| [`CODE_REVIEW_R1_DOMAIN_2026-12-20.md`](./findings/CODE_REVIEW_R1_DOMAIN_2026-12-20.md) | Code review R1 domain chunk: 442 files, duplicate groups, test-only files, low-value tests and token cost; report-only. |
| [`CODE_REVIEW_R2_STORAGE_2026-12-20.md`](./findings/CODE_REVIEW_R2_STORAGE_2026-12-20.md) | Storage chunk review on fresh `origin/main` `550bdd881`: duplicate groups, unused files, 53 test deletion candidates and long files; deletion round done: 53 tests deleted, 3 files deleted whole, 30 test protections moved into staying tests and 23 already covered; done table added. |
| [`CODE_REVIEW_R3_HOOKS_2026-12-20.md`](./findings/CODE_REVIEW_R3_HOOKS_2026-12-20.md) | Read-only R3 hooks test review: 188 files, 113 test files, 1,369 tests; files ranked by value; no fixes. |
| [`CODE_REVIEW_R4_SCREEN_TESTS_2026-12-20.md`](./findings/CODE_REVIEW_R4_SCREEN_TESTS_2026-12-20.md) | R4 screen-tests review: 251 test files; 23 dead files deleted, five assertions moved, done table on page. |
| [`CODE_REVIEW_R6_FEATURES_2026-12-20.md`](./findings/CODE_REVIEW_R6_FEATURES_2026-12-20.md) | Code review R6 feature folders: 234 files, duplicate groups, test-only candidates and stale doc statements; report-only. |
| [`CODE_REVIEW_R7_APP_SHELL_2026-12-20.md`](./findings/CODE_REVIEW_R7_APP_SHELL_2026-12-20.md) | Code review R7 app and shell chunk: 121 files, duplicate groups, weak tests, stale statements and broken links; report-only. |
| [`CODE_REVIEW_R8_ENGINE_UTILS_NATIVE_2026-12-20.md`](./findings/CODE_REVIEW_R8_ENGINE_UTILS_NATIVE_2026-12-20.md) | Code review R8 engine, support, utils and native chunk: 164 files, duplicate groups, tests and doc statements; report-only. |
| [`CODE_REVIEW_T1_SCRIPTS_2026-12-20.md`](./findings/CODE_REVIEW_T1_SCRIPTS_2026-12-20.md) | Code review T1 root scripts chunk: 149 files, duplicate groups, unread scripts, stale references and token cost; report-only. |
| [`CODE_REVIEW_T2_SCRIPTS_LIB_2026-12-20.md`](./findings/CODE_REVIEW_T2_SCRIPTS_LIB_2026-12-20.md) | Code review T2 scripts lib and fixtures chunk: 29 files, duplicate bodies, unused exports and unread fixtures; report-only. |
| [`CODE_REVIEW_D4_AGENT_TEXT_2026-12-20.md`](./findings/CODE_REVIEW_D4_AGENT_TEXT_2026-12-20.md) | Code review D4 agent text chunk: 118 pages, boot cost, repetition, stale pages, dead claims and proposed cuts; report-only. |
| [`STANDING_CHECKS_2026-12-20.md`](./findings/STANDING_CHECKS_2026-12-20.md) | Standing checks audit: 108 checks compared for proof, cost and break caught, with three keep or remove calls. |
| [`IDLE_SHAPE_READ_1_2026-12-20.md`](./findings/IDLE_SHAPE_READ_1_2026-12-20.md) | Read-only check of open staging plan rows against A3-5 and staging: 92 rows, 19 with a stale path or command. |
| [`MESSY_IMPORTS_2026-12-21.md`](./findings/MESSY_IMPORTS_2026-12-21.md) | Shape 9 messy import run: 8 purpose-wrong input files through the real readers; 8 defects MESSY-IMPORT-1..8 with input files; no code changed. |
| [`SCREEN_READER_FLOW_2026-12-21.md`](./findings/SCREEN_READER_FLOW_2026-12-21.md) | Shape 20 screen-reader one-flow walk at 390 wide on build `00c570de65`: onboarding, first animal, first weight; 126 app controls recorded; 0 bad controls. |
| [`OFFLINE_SIGNAL_LOSS_KEEPER_WALK_2026-12-21.md`](./findings/OFFLINE_SIGNAL_LOSS_KEEPER_WALK_2026-12-21.md) | Keeper loses the signal at 390 wide on build `294cea41c`: online animal save, offline weight + care entry, offline reload, restore and save again; four-step table; no work dropped; no banner when requests fail but `navigator.onLine` stays true; toasts do not distinguish saved here from sent. |
| [`NEW_BUILD_UPDATE_KEEPER_WALK_2026-12-21.md`](./findings/NEW_BUILD_UPDATE_KEEPER_WALK_2026-12-21.md) | New build publishes at 390 wide on fresh `main` `d8ce325ca`: build A `d8ce325c` (`index-Dd-30VPg.js`) to build B `e4f9d2ea` (`index-DJ74iEWQ.js`) on focus; 1.5 s `Applying Update...` card then self-reload; half-filled form kept while deferred; same schema both builds; narrow old-code-to-newer-database path recorded, no code changed. |
| [`TEST_DATA_SHELF_2026-12-21.md`](./findings/TEST_DATA_SHELF_2026-12-21.md) | Row D1 exportable test-data shelf: 4 rabbits + 1 task exported and re-imported into an empty workspace cleanly; set and probe deleted; proposal only. |
| [`ONE_THING_TWO_NAMES_2026-12-21.md`](./findings/ONE_THING_TWO_NAMES_2026-12-21.md) | Shape 23 one thing, two names at 390 × 844 plus print sheets on keeper build `assets/index-CdSIVfuw.js`: 10 keeper wording pairs, screens, which reads better, source lines and 33 screenshots; no code or copy changed. |
| [`TERMS-TWO-NAMES-2026-12-21.md`](./findings/TERMS-TWO-NAMES-2026-12-21.md) | `TERMS-TWO-NAMES-1` report at 390 × 844 and 1280 × 900 on keeper build `assets/index-nrBL5N5M.js` (`12f3e06bf`): 15 exact keeper pairs with routes, keep calls, wrong-control/file risk and source lines; 4 matter, 11 tidy-up; no app code or copy changed. |
| [`OFFLOAD_BACKUP_ROUND_TRIP_2026-12-21.md`](./findings/OFFLOAD_BACKUP_ROUND_TRIP_2026-12-21.md) | Rich rabbit offload → restore and Admin backup export → wipe → restore at 390 × 844 on fresh `origin/main` `feed7bde2`: ARBA number, GC number, shows, care logs, weights, wool and photo bytes survived; only status (Sold → Active), `updatedAt` and a 1-byte `storedBytes` correction moved; no code changed. |
| [`V3_TAG_PAGE_CHECK_2026-12-19.md`](./findings/V3_TAG_PAGE_CHECK_2026-12-19.md) | Fresh-eyes check of `V3_TAG.md` against rulings and today's pages: claim table, fixes and two related pages fixed. |
| [`docs-no-reader-2026-12-19.md`](./findings/docs-no-reader-2026-12-19.md) | Docs-with-no-reader audit: 698 pages counted, 116 have a reader and 582 have none; full table, nothing moved. |
| [`HERD_KEEPER_WALK_2026-12-19.md`](./findings/HERD_KEEPER_WALK_2026-12-19.md) | One rabbit keeper walk of Herd on the public preview at 390 and 1280: 27 screenshots and 16 findings. |
| [`KEEPER_SCALE_LISTS_2026-12-21.md`](./findings/KEEPER_SCALE_LISTS_2026-12-21.md) | Keeper-scale list walk at 390 wide on fresh main `41205d42` with 80 animals across Rabbit and Sheep: Herd, Archived, Bench, Tasks, care history and species dashboard; 11 screenshots; all last rows reachable and counts match; no code changed. |
| [`PEDIGREE_KEEPER_WALK_2026-12-19.md`](./findings/PEDIGREE_KEEPER_WALK_2026-12-19.md) | One rabbit keeper walk of Pedigree on the public preview: render, print, exports and 10 findings. |
| [`TASKS_CARE_BREEDING_KEEPER_WALK_2026-12-19.md`](./findings/TASKS_CARE_BREEDING_KEEPER_WALK_2026-12-19.md) | One rabbit keeper walk of Tasks, Care Journal and Breeding on the public preview: 21 screenshots and 10 findings. |
| [`HEALTH_REFERENCE_SPECIES_WALK_2026-12-20.md`](./findings/HEALTH_REFERENCE_SPECIES_WALK_2026-12-20.md) | Keeper walk of Health Reference for 11 species at 390 and 1280: one proven species-match defect; no source change. |
| [`BOOT_NAMES_SWEEP_2026-12-20.md`](./findings/BOOT_NAMES_SWEEP_2026-12-20.md) | Boot-read files swept for retired commands and moved pages: three stale names fixed, plans wording listed. |
| [`MERGE_TRAIN_STALL_2026-12-20.md`](./findings/MERGE_TRAIN_STALL_2026-12-20.md) | Merge Train stall diagnosis: failed refs and budget exits; fixed in `scripts/merge-train.ts` only. |
| [`MEMORY_MAP_PAGE_CHECK_2026-12-20.md`](./findings/MEMORY_MAP_PAGE_CHECK_2026-12-20.md) | Fresh-eyes read of `MEMORY_MAP.md`: five-check table and remaining breaks; page untouched. |
| [`FOCUS-TAB-ORDER-2026-12-21.md`](./findings/FOCUS-TAB-ORDER-2026-12-21.md) | `FOCUS-TAB-ORDER-1`: keyboard-only walk of Add Rabbit (33 stops) at 390×844 and 1280×900; 4 focus findings worst first plus one accepted pointer-only chevron; trap, focus restore and reading order pass; no app code changed. |
| [`ZOOM-CONTROL-WALK-2026-12-21.md`](./findings/ZOOM-CONTROL-WALK-2026-12-21.md) | Per-control zoom walk at 200% and 400% on 390 and 1280: 195 controls, 690 checks, 81 clipped across 55 controls; preview panel hidden overflow clips its controls; no app code changed. |
| [`REPORTS_MODULE_OFF_BY_DEFAULT_2026-12-21.md`](./findings/REPORTS_MODULE_OFF_BY_DEFAULT_2026-12-21.md) | Reports is off by default in the keeper build: `MODULE_STATUS.reports` is `HIDDEN`; only `admin` flips in the dev preview; no keeper switch, stored setting or sample cause; `/reports/` says “Reports is not switched on in this build”; off on purpose since `d8a2db74b`, `CHANGELOG.md:38`; evidence from code and the running keeper build; no app code changed. |

### reports/ — dated, one-off evidence

| Page | What it holds |
| --- | --- |
| [`FRONT_END_CRAWL.md`](./reports/FRONT_END_CRAWL.md) | The 2026-12-13 crawl of the built site with Chromium: every page's headings, canonical, title, JSON-LD and no-JS copy, the sitemap, robots and 404 the build really emitted, the offline cold open, and the four breaks it found — three dead allowlisted deep links, a two-heading no-JS document, and a bare redirect stub. |
| [`WALK_FINDINGS.md`](./reports/WALK_FINDINGS.md) | the merged walk record: six walk pages (first run, first ten minutes, first-time keeper, the keeper walk, heavy use, edge cases) in one page, every finding with its screen, its steps, its severity and its date, the open ones first, and the fixed ones with the check that proved each. |

### Per-platform deltas (`platforms/`)

| Page | What it holds |
| --- | --- |
| [`platforms/freebuff.md`](./platforms/freebuff.md) | Freebuff-only delta: one-line verdict, five-minute shell, sandbox reset, single Cloud browser, `cloud_git`. |
| [`platforms/gemini.md`](./platforms/gemini.md) | Gemini / AI Studio / Antigravity delta: the work-order-protocol pointer, live-hosting pointer, yield-turn and closing-line notes. |
| [`platforms/claude.md`](./platforms/claude.md) | Claude Code delta, embedded after the engine digest in `CLAUDE.md`. |
| [`platforms/copilot.md`](./platforms/copilot.md) | GitHub Copilot delta, embedded after the engine digest in `.github/copilot-instructions.md`. |
| [`platforms/cursor.md`](./platforms/cursor.md) | Cursor delta, the body of `.cursor/rules/project.mdc`. |
| [`platforms/windsurf.md`](./platforms/windsurf.md) | Windsurf delta, embedded after the engine digest in `.windsurfrules`. |
| [`platforms/cline.md`](./platforms/cline.md) | Cline delta, embedded after the engine digest in `.clinerules`. |
| [`platforms/roo.md`](./platforms/roo.md) | Roo Code delta, embedded after the engine digest in `.roorules` and its byte-identical twin `.roo/rules/project.md`. |

The generated primers (`GEMINI.md`, `FREEBUFF.md`, `CLAUDE.md`, Copilot, Cursor, Windsurf, Cline, Roo)
are rendered from these pages by `npm run regen:agent-config`; edit the page, never the primer.

### The team folder, and the two data files

[`team/`](./team/) holds the wire, the ask line, the ownership and the landed log — the shared system
between chats. [`team/README.md`](./team/README.md) is its front door.

[`known-red-tests.json`](./known-red-tests.json) is the list `npm run verify:test-baseline` reads, and
[`FRESH_EYES_EDGE_CASES.yaml`](./FRESH_EYES_EDGE_CASES.yaml) is the edge-case script a fresh reader
runs. Neither is a rule page; both are read by a gate or a script.
