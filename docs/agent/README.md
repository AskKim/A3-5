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
| [`v3-bar-reproof-2026-12-15.md`](./state/v3-bar-reproof-2026-12-15.md) | V3 bar re-proof on fresh `main` `3ec5f52e9` local production build `assets/index-l11fCUVb.js` (live preview `0aa97198` was older; checked at 23:34Z): CSV import sample-herd mixed 4 read / 2 matched / 2 new / 1 skipped, empty 4 / 0 / 4 / 1, export 1,079 B 41-column 4-row CSV re-imported 4 / 0 / 4 / 0; `.ics` 5 entries 3 matched / 3 ready / 2 skipped with unknown/no-code dialog wording, Breeding Calendar December `Bred: 3` and January `Due: 3` identical before and after reload at 390×844 and 1280×900, 24 screenshots, no defect and no code change. |
| [`home-first-screen-2026-12-15.md`](./state/home-first-screen-2026-12-15.md) | C17 and C15 on Home: livestock cards before the marketing/pre-alpha/stats hero at both widths (desktop y 1172 to 843, phone unchanged), C15 confirmed already fixed on fresh main (`293b5d681`) with 0 dialogs from `Herd`/`r` during Getting Started, red-first test, browser proof under the same folder, entry unchanged at 379,477 B on the branch and 379,473 B on the merged tree (1,455 B room; branch adds 0 B). |
| [`unexplained-controls-2026-12-15.md`](./state/unexplained-controls-2026-12-15.md) | C10 and C19 copy: the show-leg button now says it saves the leg now as its own entry and leaving it alone adds no leg; the growth filter sentence now explains `All Sexes` beside the three presets; red-first tests, 390 × 844 and 1280 × 900 browser proof under the same folder, entry unchanged at 379,477 B, with both controls behind hidden `shows`/`growth` modules so the walk used the audit build plus module overrides. |
| [`import-receipt-wording-2026-12-15.md`](./state/import-receipt-wording-2026-12-15.md) | Import receipt wording and proof: the one-press Rabbit starter-herd import really did hold 293 rows, match 293 existing animals, add 0 new animals, skip 0 rows, and remove 34 of the app's own starter records; the receipt now states those in keeper order with skipped reason and a separate starter-removal line, walked at 390 × 844 and 1280 × 900 across mixed, empty and starter-present herds with 6 screenshots. |
| [`first-animal-doors-2026-12-15.md`](./state/first-animal-doors-2026-12-15.md) | C4 and C5 first-animal doors already fixed on fresh `origin/main`: empty herd has one `Register First Rabbit` door with no duplicate toolbar `Add Rabbit` (`689b7bbd1`), dashboard `Register First Rabbit` opens `Add Rabbit Record` on arrival (`d1378667a`); pre-fix and fixed walks at 390 × 844 and 1280 × 900, 30 before/after screenshots, new open-and-close test, entry unchanged at 379,718 B. |
| [`BUDGET_DIRECTIONS.md`](./state/BUDGET_DIRECTIONS.md) | Which build a bundle number came from: the train measures the dev preview (118 chunks, base `/A3-5/`, `devPreview.largestChunkKiB` 372) while a local build measures the keeper (112 chunks, base `/`, 371), why the same 372 KiB passes one and fails the other, and the hole that leaves. |
| [`precache-count-132-2026-12-15.md`](./state/precache-count-132-2026-12-15.md) | The dev preview precache is 132 entries, not the 134 `devPreview.precacheEntries` recorded, and not 133: `import-export/index.html` left the precache (`2a23169d9`) and one entry net left with the changed chunk set. The keeper build is 130. Both directions measured before and after the lowering. |
| [`dev-preview-chunk-count-and-boot-gap-2026-12-15.md`](./state/dev-preview-chunk-count-and-boot-gap-2026-12-15.md) | Which of the two slacked numbers was a record and which was a ceiling: `devPreview.chunkCount` moved 118 → 117 → 116 after five stable dev preview builds at each step (base `/A3-5/`, range 117–117 on 90eba1239, then 116–116 after merging main's one-chunk detector fix) with a reason line; `boot.maxChunks` 29 and the 29-name boot allowlist are a ceiling and stayed untouched, with the 3-chunk gap (26 measured, 27 modules hidden) recorded on the page. |
| [`FRIEND_READY_FLOOR.md`](./state/FRIEND_READY_FLOOR.md) | The short list of defects that would waste a dogfooder's time: 7 that must be true before the V3 tag and 21 that can wait, each with the screen, how bad, and the walk finding or unproven proof it comes from. |
| [`fix-herd-photo-door.md`](./state/fix-herd-photo-door.md) | The animal profile's photo control sat 1,142 px down a 390-wide screen, below the first screen: the header's new `View photo` door opens the same full-size viewer, with the before/after reachability numbers, the test that failed first, the 390 and 1280 look, and the gates. |
| [`IDLE_WORK.md`](./state/IDLE_WORK.md) | What an agent does when it has no standing order: Kim's seventy jobs, each with a done-when, sorted into tiers, with the rules that stop spaghetti and the jobs already proved. Take a Tier B job first, then Tier A, never Tier C without a recorded decision. |
| [`idle-a6.md`](./state/idle-a6.md) | The state page for Tier A job 6, the add-animal form's Tab order: which chat and branch it belongs to, what is measured and written, that the pushed branch waits on Kim's merge train and is not landed, the files touched, the next exact step, and the rootless-browser facts a fresh sandbox needs. |
| [`MODULE_KEEP_OFF.md`](./state/MODULE_KEEP_OFF.md) | The keep-off list: the modules that may not quietly come back, the ruling or unproven claim behind each, and defect KOFF-1 with the check that proves it (`npm run verify:keep-off`, in the normal gates). |
| [`android-sign-in-return-2026-12-15.md`](./state/android-sign-in-return-2026-12-15.md) | The state page of the Android sign-in return work order: the custom-scheme redirect, the wrapper state check and cold-start path, the one `OAUTH_RESULT` bridge message, native-result handling for Calendar and cloud sign-in with keeper sentences, the static/remote wrapper proof, and the two items that wait on Kim (the Google console redirect URI and the Galaxy A16 sign-in). |
| [`google-calendar-download.md`](./state/google-calendar-download.md) | The Google Calendar phone path: the deployed-preview client-ID fix, the full read-only calendar/event fetch with pagination and recurrence expansion, the local `.ics` builder, import into the existing review without a file, and the console/build steps only Kim can do. |
| [`fix-reminder-copy-2026-12-15.md`](./state/fix-reminder-copy-2026-12-15.md) | The state page of the 2026-12-15 Tasks and reminders walk finding 1: Settings, the alarm tick label and the save and export toasts now say the app makes a calendar event with an alarm and that the alarm rings only once the file is imported or Google Calendar is connected; failing-first tests, 98 focused tests, and the 390 px and 1280 px looks. |
| [`RED_TESTS.md`](./state/RED_TESTS.md) | Which tests were red on `main`, what caused each one, and which reds are a worktree artifact rather than the app. |
| [`red-main-rule-duplication-sweep-parity.md`](./state/red-main-rule-duplication-sweep-parity.md) | The 2026-12-14 fix for the two red test files that stopped the Pages deploy: the docs sort moved rule pages to `docs/agent/rules/`, the rule-duplication gate had stopped scanning that folder and the sweep-parity fixture created the wrong one; the reproduced failures, the commit that fixed both, and the gate results. |
| [`REMAINING_WORK.md`](./state/REMAINING_WORK.md) | the queue index: every open plan item grouped by claim state, with the next action, files, commands, acceptance and blocker for each, the ledger corrections, and the owner-only decisions. |
| [`landing-idle-docs.md`](./state/landing-idle-docs.md) | The state page of the 2026-12-14 job that lands three finished docs branches one at a time: which branch is landing, which one landed and as what, what failed, and what is left. |
| [`fix-offline-count-clean.md`](./state/fix-offline-count-clean.md) | The state page of the 2026-12-14 fix to the offline readiness page's counts: the sentence that said three things leave while its table listed five, now five, with the three other prose counts on that page put in line with the lists under them, and the landing that carried it. |
| [`audit-sweep-2026-12-14.md`](./state/audit-sweep-2026-12-14.md) | The state page of the 2026-12-14 audit sweep: the tip it judged (`1762f1b55`), what it could not do here (no browser in the sandbox), the branch and the two stale rows it found. |
| [`entry-chunk-room-2026-12-14.md`](./state/entry-chunk-room-2026-12-14.md) | Entry chunk room: the counting and the import receipt wording moved into the `domain-backups` chunk the platform import already loads, and one conflict card written once for both import doors, taking the entry chunk from 382,028 B to 380,777 B so 372 KiB holds again; the measured bytes at each step, the new count tests, and the one budget number left for the owner. |
| [`fix-f10-7-import-counts.md`](./state/fix-f10-7-import-counts.md) | F10-7: the import sentence said `0 logs` while the weights landed on the animals. The numbers measured before the fix with the code line each comes from, the failing test written first, the sentence that now counts what the herd gained, and what waits on the owner. |
| [`fix-import-counts-2026-12-14.md`](./state/fix-import-counts-2026-12-14.md) | The 2026-12-14 fix to three keeper-facing import counts: the preview card's `Weights & Care Logs 0` now counts the weights the preview holds, the merge button no longer prints `& 0 Records`, and the care-journal heading says what its bracket counts (`0 entries`); before and after words, the tests written red first, and the 390 px look. |
| [`fix-f10-6-doors-2026-12-14.md`](./state/fix-f10-6-doors-2026-12-14.md) | F10-6: the print preview's four doors now read `Share Web Page`, `Save Web Page`, `Save PDF` and `Print`; the code path behind each, the failing test written first, the browser look at both widths, and what is left. |
| [`fix-f10-2-share-htm.md`](./state/fix-f10-2-share-htm.md) | The state page of the 2026-12-14 fix to F10-2, the `Share .HTM` that never came back: the share attempt now ends within 20 seconds, the two downloads come back with it, and the keeper gets a plain sentence; the branch, the failing test written first, what is proved, and what is left. |
| [`landing-tonight-2026-12-14.md`](./state/landing-tonight-2026-12-14.md) | The state page of the 2026-12-14 job that lands four finished branches one at a time: the `Share .HTM` fix, the import counts, the Settings section names and the sample-row measurement page, each with the merge it became or the exact reason it stopped, the gate results on the landed tip, and what is left. |
| [`stock-sheet-12.md`](./state/stock-sheet-12.md) | The state page of the 12-animal tick sheet: the herd screen's new `Tick Sheet (12)` button, the one field list, the naming setting it reads, the browser proof of one page at twelve animals, and the landing that carries it. |
| [`breeding-tick-sheet.md`](./state/breeding-tick-sheet.md) | The state page of the breeding tick sheet: the Tasks screen's `Breeding Tick Sheet` button and its 35 / 60 day choice, one line per recent breeding with the pair and both dates, the one page-fill rule, the browser proof of one page at 12 and 20 rows and a short list left short, and the landing that carries it. |
| [`V3_TAG.md`](./V3_TAG.md) | What the V3 tag means now, by Kim's decision of 2026-12-14: the much narrower MVP, the Evans and Everbreed importers backed off for this release, the two things that must work (her own files moved to the next tag with the Evans work), the device bar with its untested patches, the testing to the end, and what is already proved and what is not. |
| [`TAG_READINESS_2026-12-14.md`](./TAG_READINESS_2026-12-14.md) | One honest page on what the tag rests on, read on `origin/main` `6a825bf74`: the proven claims with their proof, the still-open rows one line each with the cost and the blocks judgement, what is not proven, and what only the owner can decide. |
| [`V3_BAR_RECHECK_2026-12-14.md`](./V3_BAR_RECHECK_2026-12-14.md) | The report-only recheck of the narrow V3 bar on `origin/main` `5058efa402aacd6b6760f75420b340e292c046f8`: CSV import MET with 5 animals, 6 parent links, 5 weights and true counts at 390×844 and 1280×900; calendar read-back MET with December `Bred: 1` and January 2027 `Due: 1`; the `.ics` export's 6 chore events and missing Bred event; no real-phone pass. |

### rules/ — the detail behind a one-line rule

| Page | What it holds |
| --- | --- |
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
| [`IOS_STORAGE_ROUTING.md`](./rules/IOS_STORAGE_ROUTING.md) | WebKit eviction, the native-SQLite bridge route and desktop parity. |
| [`LANDING.md`](./rules/LANDING.md) | the merged landing page: `npm run land`, the `queue-*` branch, the single-writer Merge Train and its four checks, quarantine, the merge-integrity drop defect and the five legs of its guard. |
| [`LIVE_HOSTING_AND_TOPOLOGY.md`](./rules/LIVE_HOSTING_AND_TOPOLOGY.md) | Branch topology, the live-hosting lock and how to report a blocked check. |
| [`MEASURING.md`](./rules/MEASURING.md) | One command per quoted number, with the base, the direction and the file it lands in. |
| [`MEMORY_AND_JUDGEMENT.md`](./rules/MEMORY_AND_JUDGEMENT.md) | The judgement half of a note: four questions in order, what we keep, what we drop, how to write a page, and the one line to judge a page by. |
| [`MODULES_AND_OVERLAPS.md`](./rules/MODULES_AND_OVERLAPS.md) | The module plan and where modules meet, the companion to `SHAPES_AND_WORDS.md`: which module holds each thing, which module owns it, the calendar versus the breeding calendar, the three Admin charts, and the corrections that cross-check made. |
| [`MODULE_FIELD_HOMES.md`](./rules/MODULE_FIELD_HOMES.md) | The rule that a field or a button belongs to the module that displays it, its three homes, and the audit of what is still floating. |
| [`OFF_HOURS.md`](./rules/OFF_HOURS.md) | What an assistant can still do when the agent hours are gone: read the repo, read CI, measure locally, write decisions down, and talk in the shared chat box, which is an artifact and not a chat, so it costs no hours and still works when everything else has run out. |
| [`OFFLINE_DEEP_LINKS.md`](./rules/OFFLINE_DEEP_LINKS.md) | `npm run check:offline-deep-links`: from a real build, opens every deep-linkable route with the network cut and checks the page rendered, the title, the `page-title` heading and that nothing reached the network. Not in the gates, and why. |
| [`OLD_DEVICE_AND_BROWSER_FLOOR.md`](./rules/OLD_DEVICE_AND_BROWSER_FLOOR.md) | The three browser floors, why they disagree, the five things we overlook for old devices and browsers with a severity for each, and the API-floor gate that keeps the newest one from returning. |
| [`PEDIGREE_EXPRESS_PLAN.md`](./rules/PEDIGREE_EXPRESS_PLAN.md) | Kim's plan for the core copy, the second and much lighter app: its five preconditions, the fork-and-strip start, the V5–V6 window, the go/no-go that bins it, and the line that "lean" is the AI Studio workaround and not this product. |
| [`PEDIGREE_FROM_BACKUP.md`](./rules/PEDIGREE_FROM_BACKUP.md) | The engine-with-no-browser proof: `npm run pedigree:from-backup` prints a four-generation tree from a backup file, and what that does and does not prove. |
| [`PLAN_LIFECYCLE.md`](./rules/PLAN_LIFECYCLE.md) | Plan-claim lifetimes, parent/child claims, labels and reconcile. |
| [`PLATFORM_RULES_FINDINGS.md`](./rules/PLATFORM_RULES_FINDINGS.md) | what each assistant platform loads and the cap it enforces, the ten rule primers and their sizes, the Freebuff mechanics, and what is left to fix. |
| [`PLATFORM_SHELLS.md`](./rules/PLATFORM_SHELLS.md) | the browser, Android WebView, Apple and desktop shells and the `@engine/bridge/*` contract each one implements. |
| [`RECAP.md`](./rules/RECAP.md) | The Recap rule: who writes a Recap, when, its exact shape from `team/RECAP_TEMPLATE.md` (title line with no Queue, seven sections, no eighth), that it is written from the repo and the chats, saved as its own doc artifact before it is sent with the newest two kept newest first, and that a Recap is not a chat summary. |
| [`REFACTOR_PLAN_WORKSPACE_STORE.md`](./rules/REFACTOR_PLAN_WORKSPACE_STORE.md) | plan only: the store's seams in order, what each cut buys, what could break, and why the 13-file list is stale. |
| [`RULE_DETAILS.md`](./rules/RULE_DETAILS.md) | late-biting rule detail moved out of `AGENTS.md`: coverage timing, baseline builds, budget re-records, skill publishing, landing follow-through. |
| [`SHAPES_AND_WORDS.md`](./rules/SHAPES_AND_WORDS.md) | The app's shapes and words, for anyone designing a module or the engine: the ten groupings, the two shapes the engine is missing, item versus event, the two kinds of file, and Kim's cull vocabulary. |
| [`SILENT_CATCH_REASONS.md`](./rules/SILENT_CATCH_REASONS.md) | the durable classification of silent `catch` clauses. |
| [`START_AS_A_NEW_ASSISTANT.md`](./rules/START_AS_A_NEW_ASSISTANT.md) | The first page a new assistant reads: the twelve pages in reading order — the reading map, the assistant-round reply shapes, the team folder, the state of play, ownership, decisions, the wire index with its plain-words page, the ask line, the channel, the newest rulings, the cross-talk findings, the landed log — then the memory and restore block with the commands that produce its numbers, the hard rules that bite, and where the numbers live. |
| [`START_HERE.md`](./rules/START_HERE.md) | **Start here.** `npm run start:here` prints this checkout's state — `main`, the tree, the queue, owner rows, gates, coverage and the install ceilings — then the reading order and the one file to read first. |
| [`SWEEP_RULED_OUT_AND_PHASES.md`](./rules/SWEEP_RULED_OUT_AND_PHASES.md) | the merged sweep page: every landed fix and ruled-out surface with its evidence, plus the Phase 2 repo-inventory and Phase 3 live-environment tables. |
| [`WHAT_AN_ASSISTANT_CAN_DO.md`](./rules/WHAT_AN_ASSISTANT_CAN_DO.md) | What an assistant can do without spending agent hours: read the whole repo, commit files to a branch through the GitHub app, open the preview in a cloud browser and read or click it — with what none of the three buys (a write to `main`, the live deploy, the owner's answer). |
| [`WORKER_UPDATE.md`](./rules/WORKER_UPDATE.md) | `npm run check:worker-update`: builds two versions, serves the first, then the second at the same address, and says whether a reload picks the new build up, whether the old one stays in the cache, which build opens the deep links offline, and what a first visit does when the worker cannot install. Not in the gates, and why. |
| [`WORK_ORDER_PROTOCOL.md`](./rules/WORK_ORDER_PROTOCOL.md) | The startup `PLANS:` check, handoff YAML schema, decision-ledger milestone, resume and clear rules. |
| [`ASSISTANT_ROUND.md`](./rules/ASSISTANT_ROUND.md) | The brief rule that briefs vary what shape of work they ask for, then the `AR:` and `WO:` assistant-round reply shapes: when the owner-facing block is dropped and how a `WO:` round replies. |

### findings/ — one page per area, proved and kept

| Page | What it holds |
| --- | --- |
| [`CSV_IMPORT_EDGE_CASES.md`](./findings/CSV_IMPORT_EDGE_CASES.md) | The spreadsheet import path on real keeper files: the seventeen shapes that were put through both readers (byte-order mark, Windows line endings, semicolons, a quoted newline, an inch mark, headers in another case, no header, weights as text, dates in another order, duplicate tags, 10,000 rows, short rows, unknown and mixed species), what each did, the four defects left for Kim's word, and the three fixed — IMP-619, IMP-620 and IMP-621. |
| [`DEVICE_CLOCK_AND_ZONE.md`](./findings/DEVICE_CLOCK_AND_ZONE.md) | Every date that moves when a phone's date or time zone changes, and every date that stays put: the default day on a new record, the due date that follows it, the time stamps that follow the clock, the instant shown in the device zone, and the saved plain day that is pinned to UTC — measured in three zones with the checks that pin each rule. |
| [`DURABILITY_KILL_POINTS.md`](./findings/DURABILITY_KILL_POINTS.md) | The kill test at a save, an import and an export: what the reopened app showed, the checks, defects DUR-1 and DUR-2 with their fixes, and the build stamp. |
| [`EVANS_NAMING_2026-12-15.md`](./findings/EVANS_NAMING_2026-12-15.md) | The 2026-12-15 audit of "Evans" naming: 519 mentions in 110 files (9 real data path, 11 stale claims, 499 name only), the naming proposal, 9 stale claims corrected and 2 historical records left alone; full report in `AskKim/Misc` at `staging/evans-naming-audit-2026-12-15/REPORT.md` and not durable yet. |
| [`EVANS_XPEDX_FORMAT.md`](./findings/EVANS_XPEDX_FORMAT.md) | The shape of an Evans flat file, measured on 111 real exports on 2026-12-14: the 0x1D separator, the 0x1E record end, the three top lines, the Animals, Litters and Winnings sections, the Y / N / NY record letters, 47 fields per animal record with only field 25 tied to a meaning, the flattened four-generation tree and the `0100-01-01` no-date placeholder — with the unknown fields named as unknown. No reader is built, and the app's HTML chart reader is a different format. |
| [`IMPORT_RECEIPT_WORDS.md`](./findings/IMPORT_RECEIPT_WORDS.md) | After a spreadsheet import, does the keeper see a true account of what landed: every count on that path — the preview card, the merge button, the toast, the hub line and the animal journal — with the exact words and the expression each number comes from, the three counts that still name one thing and count another, and the two open decisions (name weights on the merge button; write a dated journal entry) with the smallest change each needs and a recommendation. |
| [`MEMORY_MAP.md`](./findings/MEMORY_MAP.md) | What the app holds while it is used: the heap after first paint and after seven more steps, measured on the keeper build (base `/`) at 390 and 1280 with a generated 427-animal herd, the top three consumers, the reductions that are safe or need a decision, and where a browser heap reading stops being a device reading. |
| [`ONE_OWNER_STORE.md`](./findings/ONE_OWNER_STORE.md) | The one-owner store at 20,000 rows: the four readings taken by hand on the preview build `0477536f` (base `/A3-5/`, a desktop browser) — 23,501 rows written in 9.0 s at heap 392 MB, a 26,973-row workspace opened in 1 second, a species switch in about 1.2 s and the herd list showing `17 of 20000` — with the freeze that came before the rebuild, what each figure is, and the plain statement that it is desktop-only. |
| [`RESTORE_ONTO_A_WORKSPACE.md`](./findings/RESTORE_ONTO_A_WORKSPACE.md) | What the app says before a restore writes anything when the phone already has a workspace: the merge mode with its new-and-matched counts, the replace mode that names the local animals not in the backup and promises a safety backup first, and the refusal sentence — with the check for each, the false "half a backup" sentence this job fixed, and the open gap that a refusal still names no reason. |
| [`SAMPLE_DATA_AUDIT.md`](./findings/SAMPLE_DATA_AUDIT.md) | What the built-in sample herd seeds for all 11 species, the validity checks it passes, the two defects fixed on 2026-12-12, and the gaps that wait on an owner decision. |
| [`SAVE_FAILURE_VISIBILITY.md`](./findings/SAVE_FAILURE_VISIBILITY.md) | Where a keeper can be when a save fails on each screen, the measured distance to the warning at phone width, the two worst screens, and one recommendation with Kim's three options. |
| [`SITE_FIELD_GUIDE.md`](./findings/SITE_FIELD_GUIDE.md) | A dated snapshot of the shipped app for a team assistant: every route, what each screen reads and writes, the data layer and domain modules, the module switches, the gates, and the oddities seen in a real click-through. Re-check it against `main` before quoting it. |
| [`STALE_RECORD_COUNT_PROMPT.md`](./findings/STALE_RECORD_COUNT_PROMPT.md) | The restore card that offers "(20000 prior records)" over an empty database: the four steps to see it (Detonate → clear site data → reload), where the count comes from (the prior-use marker in localStorage), the guard the app does have (no marker, no prompt), the guard it does not, and the owner row that settles the wording. |
| [`STORAGE_CLEARED_DIALOG.md`](./findings/STORAGE_CLEARED_DIALOG.md) | The "Browser Storage Cleared — Restore Your Herd?" dialog: every path that can empty app storage, the exact words and button actions, when a keeper can reach it, a browser proof that restoring five rabbits from an OPFS backup brings all five back, the silent first-run after a full browser clear, and the 2026-12-15 fix that holds Getting Started on every screen with one plain sentence saying records on this device are gone unless an exported backup exists. |
| [`STORAGE_STRESS_DETONATE_WHAT_IT_PROVES_2026-12-15.md`](./findings/STORAGE_STRESS_DETONATE_WHAT_IT_PROVES_2026-12-15.md) | What Detonate really writes and proves: 23,501 real rows and a 107.21 MiB OPFS SQLite image in desktop Chromium, but each of the 1,500 photos was a 4-character repeating base64 pattern (32 MiB compresses to 84 KiB in IndexedDB), the 189 MiB promise was a 1.7x-padded estimate, and Clear's 0 B (1.4 MB on the A16) is a whole-site estimate change because the database file keeps its size — with the four measurements, the four hypotheses answered, and the honest fixes. |
| [`TWO_TABS.md`](./findings/TWO_TABS.md) | The same workspace open in two tabs: what each tab shows after a save, why both tabs' new animals survive, the silent whole-record win when the same animal is edited in both, the four checks that pin it, and what it does not prove (real windows, the OPFS lane, an open editor form). |
| [`V4_ENGINE_SHAPE_SURVEY.md`](./findings/V4_ENGINE_SHAPE_SURVEY.md) | Where the code already holds the V4 engine shape and where it drifts, measured 2026-12-12; the records the survey work order writes and the stale V4 counts it corrects. |

### reports/ — dated, one-off evidence

| Page | What it holds |
| --- | --- |
| [`AUDIT_BUILD_SCREENS.md`](./reports/AUDIT_BUILD_SCREENS.md) | the 2026-12-13 look at screens only the audit build can open: the real switch, the Admin room at phone and desktop width, the five cut screens reached or not with the reason, and the Storage Stress page since landed and walked at 390 and 1280 on 2026-12-15 (U4). |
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
