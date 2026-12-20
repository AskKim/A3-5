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
| [`w7-duplicate-helpers-2026-12-19.md`](./state/w7-duplicate-helpers-2026-12-19.md) | W7 cleanup job on fresh `origin/main` `83d64df86`, rebased onto `64518157d`: new `npm run scan:duplicate-helpers` (default non-test; `-- --with-tests` old scope) found 91 non-test names with different bodies (361 with tests); merged `parseDollarsToCents`, `isValidYmdIso`, `chartXAt` (was `xAt`), `sha256HexPure`/`rotr`, engine `toUint8Array` and `detectDelimiter` into existing homes, kept public exports, added focused tests (9 files / 115 tests) and proved `tsc` and both bundle-budget directions with no ceiling changed (dev preview base `/A3-5/` 114 chunks / 663 edges / 133 entries / 4953 KiB, boot 23 / 1217 KiB; keeper base `/` 106 / 617 / 126 / 4602 KiB, boot 23 / 1213 KiB); 85 non-test names left apart with grouped reasons, including `getTouchMetrics`; `readKeeperAction`, `escapeRegExp` and `openSaveFailureWarning` stay local for chunk/layer boundaries. Main moved the plan file to `AskKim/staging` before landing. |
| [`google-oauth-redirect-setup-2026-12-19.md`](./state/google-oauth-redirect-setup-2026-12-19.md) | 2026-12-19 09:01 CST Google OAuth redirect look/fix job finished on fresh `origin/main` `64518157d`: every redirect builder, build-time `VITE_GOOGLE_CALENDAR_OAUTH_CLIENT_ID` read and workflow passthrough, hardcoded-origin check and Android return proven; `OAUTH-REDIRECT-BASE-1` fixed on `main` as `75e8141e9` (browser redirects use `BASE_URL` for `/A3-5/` or `/Pedigree/`); copy-ready Google console JavaScript origin and redirect URIs including Android custom scheme and desktop loopback; red-first 3 failed then 6 focused files / 227 tests and `tsc` pass; `/Pedigree/` build proof; gates timed out locally; state page and README rows landed through Merge Train. |
| [`ARCHIVE.md`](./state/ARCHIVE.md) | Where old A3-5 pages went: `AskKim/buffy` holds the moved pages (map in `agent/MOVED_FROM_A3_5.md`), Tier 2 state and findings will go to `AskKim/buffy` `agent/archive/state/` and `agent/archive/findings/`, and staging lives in `AskKim/staging`. |
| [`AskKim/staging/plans/two-device-handoff-2026-12-19.md`](https://github.com/AskKim/staging/blob/main/plans/two-device-handoff-2026-12-19.md) | Moved to the staging plans home; work orders and handoffs live there. |
| [`starter-csv-template-2a-2026-12-19.md`](./state/starter-csv-template-2a-2026-12-19.md) | Keeper first-hour finding 1: shared `StarterCsvTemplateButton` and `downloadStarterCsvTemplateFile` put the starter CSV download in 2A beside Import Herd (.CSV) and keep it in 2B; unchanged file, notice and wording; new 2A render test, 8 focused files / 265 tests, tsc, build, chunks, gates, landing-tree, wire-index and 390 / 1280 browser looks with download recorded. |
| [`spaghetti-w2-unused-exports-2026-12-20.md`](./state/spaghetti-w2-unused-exports-2026-12-20.md) | W2 read-only unused-export look on fresh `origin/main` `e9fe87d2e`: 142 runtime exports read nowhere outside their own file (9 plain delete, 108 un-export only, 25 keep); AST scan method and 145→142 reconciliation, full per-symbol evidence and coverage before→after, area-floor and zero-coverage checks, and what Kim must choose; no code deleted. |
| [`MEMORY_MAP.md`](./state/MEMORY_MAP.md) | What the app holds while it is used: the heap after first paint and after seven more steps, measured on the keeper build (base `/`) at 390 and 1280 with a generated 427-animal herd, the top three consumers, the reductions that are safe or need a decision, and where a browser heap reading stops being a device reading. |
| [`SITE_FIELD_GUIDE.md`](./state/SITE_FIELD_GUIDE.md) | A dated snapshot of the shipped app for a team assistant: every route, what each screen reads and writes, the data layer and domain modules, the module switches, the gates, and the oddities seen in a real click-through. Re-check it against `main` before quoting it. |


| [`orphan-docs-retired-cards-2026-12-17.md`](./state/orphan-docs-retired-cards-2026-12-17.md) | State of the orphan docs and retired wake cards job: the `Orphan Docs and Retired Wake Cards` workflow (Sunday `41 2 * * 0` UTC and `workflow_dispatch`), the orphan-page and retired-card scan on fresh `main`, the rolling issue labelled `orphan-docs-retired-cards`, tests, proof, files touched and what stayed untouched. |
| [`doc-index-check-2026-12-17.md`](./state/doc-index-check-2026-12-17.md) | State page for the scheduled doc index row check: daily `53 9 * * *` UTC workflow `.github/workflows/doc-index-check.yml` and `scripts/check-doc-index.ts` check every state and findings page row in `docs/agent/README.md` and `docs/README.md`, stale rows and rule-named pages, report to one rolling `doc-index-check` issue and never edit repository files. |
| [`owner-register-digest-2026-12-17.md`](./state/owner-register-digest-2026-12-17.md) | State page for the scheduled owner register liveness digest: daily `27 9 * * *` UTC workflow `.github/workflows/owner-register-digest.yml` and `scripts/owner-register-digest.ts` run `verify:human-register` and `owner:queue`, list open hard and soft rows with one-line asks, flag moved evidence anchors or closed tracked plans, report to one rolling `owner-register-digest` issue and never edit the register or any repository file. |
| [`weekly-doc-sweep-2026-12-17.md`](./state/weekly-doc-sweep-2026-12-17.md) | State of the weekly doc sweep job: the `Weekly Doc Sweep` workflow (Sunday `23 2 * * 0` UTC and `workflow_dispatch`), the full `check:doc-claims`, `verify:agent-doc-links` and `audit:docs -- --check` run on fresh `main`, the rolling issue labelled `weekly-doc-sweep`, tests, proof, files touched and what stayed untouched. |



| [`MODULE_KEEP_OFF.md`](./state/MODULE_KEEP_OFF.md) | The keep-off list: the modules that may not quietly come back, the ruling or unproven claim behind each, and defect KOFF-1 with the check that proves it (`npm run verify:keep-off`, in the normal gates). |
| [`REMAINING_WORK.md`](./state/REMAINING_WORK.md) | signpost: plans, work orders and handoffs live in `AskKim/staging` `plans/`; an open plan is claimed on the wire. |
| [`repeat-questions-2026-12-16.md`](./state/repeat-questions-2026-12-16.md) | Repeat questions — idle-work job 17 (2026-12-16): ten real repeat questions from the ask files, wire, state and findings pages, each with its answering file and heading; nine needed only a link or pointer and one added a dated answer paragraph to `MEASURING.md`; `AGENTS.md` links the page and the standing answer files. |
| [`nightly-upkeep-2026-12-16.md`](./state/nightly-upkeep-2026-12-16.md) | State of the nightly upkeep job: the `Nightly Upkeep` workflow, its daily `17 9 * * *` schedule, the nightly knowledge refresh pull request, the 28-day rule and state docs slice with `check:doc-claims` and `verify:agent-doc-links`, the screenshot drop rules, the single `nightly-upkeep` issue, the `--dry-run` command and the one-time cleanup record. |
| [`V3_TAG.md`](./V3_TAG.md) | What the V3 tag means now: Kim's 2026-12-14 gate (a friend imports their own herd through CSV, uses the app a day without a dead end, gets data out and in whole; CSV in and out fully at V3), the Evans and Everbreed importers after V3 and before V4, Admin/Developer durability and Back Up Now, the device bar and the 2026-12-19 firm offline-fix tag block with Kim's one phone check not yet done, the testing to the end, and what is already proved and what is not. |
| [`AskKim/staging/plans/job-13-qr-handoff-2026-12-16.md`](https://github.com/AskKim/staging/blob/main/plans/job-13-qr-handoff-2026-12-16.md) | Moved to the staging plans home; work orders and handoffs live there. QR images stay in A3-5. |

| [`READING_CYCLE.md`](./rules/READING_CYCLE.md) | The reading cycle: eight warm-read groups over four days with each page's current path, the on-demand list, the daily awareness check, and the queue rule with the two Central slot times. |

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
| [`PLAN_LIFECYCLE.md`](./rules/PLAN_LIFECYCLE.md) | Plan-claim lifetimes, parent/child claims, labels and reconcile. |
| [`POLL_LIST.md`](./rules/POLL_LIST.md) | The poll read list from lesson 11: the pages read at every poll or wake, and the `npm run verify:poll-list` check that holds the list and its A3-5 paths. |
| [`PLATFORM_RULES_FINDINGS.md`](./rules/PLATFORM_RULES_FINDINGS.md) | what each assistant platform loads and the cap it enforces, the ten rule primers and their sizes, the Freebuff mechanics, and what is left to fix. |
| [`PLATFORM_SHELLS.md`](./rules/PLATFORM_SHELLS.md) | the browser, Android WebView, Apple and desktop shells and the `@engine/bridge/*` contract each one implements. |
| [`REFACTOR_PLAN_WORKSPACE_STORE.md`](./rules/REFACTOR_PLAN_WORKSPACE_STORE.md) | plan only: the store's seams in order, what each cut buys, what could break, and why the 13-file list is stale. |
| [`RULE_DETAILS.md`](./rules/RULE_DETAILS.md) | late-biting rule detail moved out of `AGENTS.md`: coverage timing, baseline builds, budget re-records, skill publishing, landing follow-through. |
| [`SHAPES_AND_WORDS.md`](./rules/SHAPES_AND_WORDS.md) | The app's shapes and words, for anyone designing a module or the engine: the ten groupings, the two shapes the engine is missing, item versus event, the two kinds of file, and Kim's cull vocabulary. |
| [`SILENT_CATCH_REASONS.md`](./rules/SILENT_CATCH_REASONS.md) | the durable classification of silent `catch` clauses. |
| [`START_HERE.md`](./rules/START_HERE.md) | **Start here.** `npm run start:here` prints this checkout's state — `main`, the tree, the queue, owner rows, gates, coverage and the install ceilings — then the reading order and the one file to read first. |
| [`SWEEP_RULED_OUT_AND_PHASES.md`](./rules/SWEEP_RULED_OUT_AND_PHASES.md) | the merged sweep page: every landed fix and ruled-out surface with its evidence, plus the Phase 2 repo-inventory and Phase 3 live-environment tables. |
| Shared timings | The shared timings page now lives in [`AskKim/buffy` `agent/TIMINGS.md`](https://github.com/AskKim/buffy/blob/main/agent/TIMINGS.md). |
| [`WORKER_UPDATE.md`](./rules/WORKER_UPDATE.md) | `npm run check:worker-update`: builds two versions, serves the first, then the second at the same address, and says whether a reload picks the new build up, whether the old one stays in the cache, which build opens the deep links offline, and what a first visit does when the worker cannot install. Not in the gates, and why. |
| [`WORK_ORDER_PROTOCOL.md`](./rules/WORK_ORDER_PROTOCOL.md) | The startup `PLANS:` check, handoff YAML schema, decision-ledger milestone, resume and clear rules. |
| [`ASSISTANT_ROUND.md`](./rules/ASSISTANT_ROUND.md) | The brief rule that briefs vary what shape of work they ask for, then the `AR:` and `WO:` assistant-round reply shapes: when the owner-facing block is dropped and how a `WO:` round replies. |

### findings/ — one page per area, proved and kept

| Page | What it holds |
| --- | --- |
| [`OFFLINE-SWITCH-NETWORK-WALK_2026-12-20.md`](./findings/OFFLINE-SWITCH-NETWORK-WALK_2026-12-20.md) | Read-only offline-switch network walk on fresh `origin/main` `f984f5928`: every outbound request listed with sender file and function, trigger, switch check and no-network result; 9 named defects, 4 reachable in keeper V3 (`OFFLINE-SW-BROWSER-UPDATE-1` browser service-worker update fetch, `OFFLINE-GCAL-READ-1` Google Calendar read buttons, `OFFLINE-GCAL-TOKEN-1` Google Calendar token exchange, `OFFLINE-EXTERNAL-LINKS-1` user-clicked outside links) and 5 in dev/Admin/audit-only code (`OFFLINE-CLOUD-TOKEN-1`, `OFFLINE-DEV-BUILD-BANNER-1`, `OFFLINE-PROMPTS-REFRESH-1`, `OFFLINE-LOST-FOUND-1`, `OFFLINE-OCR-1`); weather, cloud folder sync, installer builds and app-driven update checks are held; no app code changed. |
| [`DEFECT_DONE_WITHOUT_CHECK_SWEEP_FRESH_EYES_2026-12-20.md`](./findings/DEFECT_DONE_WITHOUT_CHECK_SWEEP_FRESH_EYES_2026-12-20.md) | Shape 19 done-without-check sweep on fresh `origin/main` `25d07ca12` and `AskKim/staging` `main` `daef977`: 137 `[DONE]` rows in 14 staging plan files checked (0 in `docs/agent/state/`); 5 rows have no check (OPFS S1/S2/S4: adapter, probe, lease and tests absent; B1/B2: plan freshness gate and scripts retired); keeper risk none today for those 5; Android runtime and real Windows runs remain open elsewhere; report-only. |
| [`CODE_REVIEW_IMAGES_2026-12-20.md`](./findings/CODE_REVIEW_IMAGES_2026-12-20.md) | Image/junk chunks D1-D3 and T6 review and 2026-12-20 two-pass action: removed 240.22 MB total; second pass cleared the 25.93 MB decision block (D1 2.17, D2 21.07, D3 2.44, T6 0.25 MB); left 27.31 MB (live D2 15.10, D3 findings text 0.29, D3 24-hour hold 3.88, `public/` 8.04); 163 buffy pages listed. |
| [`CODE_REVIEW_R1_DOMAIN_2026-12-20.md`](./findings/CODE_REVIEW_R1_DOMAIN_2026-12-20.md) | Code review R1 domain chunk on fresh `origin/main` `ac46a1d01`: 442 files (437 code, 262 tests, 5.33 MB); 18 duplicate groups, 3 test-only files (2 remove), 16 low-value tests, 12 broken path occurrences over 8 targets, 17 token-cost items; report-only. |
| [`CODE_REVIEW_R6_FEATURES_2026-12-20.md`](./findings/CODE_REVIEW_R6_FEATURES_2026-12-20.md) | Code review R6 feature folders on fresh `origin/main` `feff9585d`: `src/features/` (32 files) plus 23 feature folders under `src/components/` (202 files) = 234 files (219 production, 14 tests, 1 README, 2.46 MB); 21 duplicate groups, 0 files that could go whole, 16 low-value tests, 6 doc statements; report-only. |
| [`CODE_REVIEW_R8_ENGINE_UTILS_NATIVE_2026-12-20.md`](./findings/CODE_REVIEW_R8_ENGINE_UTILS_NATIVE_2026-12-20.md) | Code review R8 engine, features support, utils and native chunk on fresh `origin/main` `2432b5342`: 164 files (88 production, 71 tests, 4 READMEs, 1 JSON, 45,763 lines, 1,627,235 bytes); 29 duplicate groups, 0 files that could go whole, 53 low-value tests, 23 doc statements; report-only. |
| [`STANDING_CHECKS_2026-12-20.md`](./findings/STANDING_CHECKS_2026-12-20.md) | Shape 15 standing checks audit on fresh `origin/main` `0887baa05`: 108 checks sorted from `scripts/gates.json` (56), package `verify:*` and `check:*` outside gates (25, including the deep `verify:merge-integrity`), and `.github/workflows/` checks not listed there (27); each row gives what it asserts, the break it catches, cost and one of three proof classes; update: `verify:landing-merge` now runs on every landing (3.8s) and proves the landing merge kept every file and newer copy its parents had, beside the old deep 179.2s audit; three least proof for cost were `verify:merge-integrity` replace with a cheaper fact check, repo-ops build-hygiene remove, repo-ops repo-health keep; `check:doc-claims` reports 18 stale claims on base. |
| [`IDLE_SHAPE_READ_1_2026-12-20.md`](./findings/IDLE_SHAPE_READ_1_2026-12-20.md) | Read-only check of every open row in `AskKim/staging` `plans/` against `AskKim/A3-5` and `AskKim/staging` `origin/main`: 92 open rows checked, 19 with a stale path or retired command; one line per bad row. |
| [`V3_TAG_PAGE_CHECK_2026-12-19.md`](./findings/V3_TAG_PAGE_CHECK_2026-12-19.md) | Fresh-eyes check of `V3_TAG.md` against fresh `origin/main` `AskKim/buffy` `RULINGS_2026-12-19.md`, today's pages and `PHONE_TEST_LIST.md`: claim / repo now / keep or fix table, fixed scope, ceilings, stale pointer, wording and today's offline-fix phone-check block, with two related pages fixed and one stale pointer outside this landing noted. |
| [`docs-no-reader-2026-12-19.md`](./findings/docs-no-reader-2026-12-19.md) | Docs with no reader audit on fresh `origin/main` `f8ad84cae`: 698 tracked Markdown pages under `docs/`, 116 have a reader and 582 have none (434 state, 96 findings, 45 move to `AskKim/buffy`, 7 other keeps); full table grouped by folder, one line each; no page moved, deleted or rewired. |
| [`HERD_KEEPER_WALK_2026-12-19.md`](./findings/HERD_KEEPER_WALK_2026-12-19.md) | One rabbit keeper walk of the Herd screen on the public preview `https://askkim.github.io/A3-5/`, build `HM1EDT_P` (`f5b4aff8`, built 2026-12-19 20:11), at 390 × 844 touch emulation and 1280 × 900, with the built-in sample herd (293 animals): search, filters, sort/group, Ivy's card checked against Edit, Pedigree and Birth Cert, add/edit/delete; 27 screenshots; 16 findings worst first (Age filter has no `All` and hides 4 Juniors while Sex/Age/Breed counts disagree with rows, card `14/14 3-gen (100%)` vs Pedigree not eligible and 8 missing ARBA fields, `Restore to Active` no-op on Active, bulk delete confirm has no warning, no for-sale control, phone sort/view controls below the list), and the 2026-12-15 findings now fixed. |
| [`PEDIGREE_KEEPER_WALK_2026-12-19.md`](./findings/PEDIGREE_KEEPER_WALK_2026-12-19.md) | One rabbit keeper walk of Pedigree on the public preview `https://askkim.github.io/A3-5/`, build `A4-C-75_` (last successful Pages deploy `2ccd948dc`), at 390 × 844 touch emulation and 1280 × 900, with 15 typed rabbits and a 12.5% inbred Juniper family: click counts, depth 3/4/8 Gen screen versus print, four export doors plus `Blank Template` tested, 14 screenshots; 10 findings worst first (Print calls `window.print()` on the app page, `8 Gen` draws 15/511 cards, phone tree clipped and card text overlapping, no generation or sire/dam labels on the tree, export words and desktop toolbar clipping, 3 Gen certificate below the 4-generation document floor, default Alder subject, Home helper missing, COI/ARBA jargon). |
| [`TASKS_CARE_BREEDING_KEEPER_WALK_2026-12-19.md`](./findings/TASKS_CARE_BREEDING_KEEPER_WALK_2026-12-19.md) | One rabbit keeper walk of Tasks, Care Journal and Breeding on the public preview `https://askkim.github.io/A3-5/`, build `CwfEQK05` · commit `55d313d6` (same as fresh `origin/main`), at 390 × 844 touch emulation and 1280 × 900 with two typed rabbits (Bramble CP-001, Clover CP-002): Tasks add/tick/undo/delete/reload, long title and future due date, `Breeding Tick Sheet`; Care Journal empty, Journal Note with long summary/notes, future date tooltip, weight format, delete; Breeding pairing and kindling (6 live / 1 stillborn / 5 weaned → 5 kits), cascade tasks, certificate; 21 screenshots; 10 findings worst first (no untied Care Journal entry/no own screen, kindling creates 5 kits for 6 live, no task edit, no care entry edit, Herd default Adults hides new kits, Tasks has no task print, stale kindling chores stay open, pair order and COI jargon, weight format rejected after Save, no visible form labels). |
| [`HEALTH_REFERENCE_SPECIES_WALK_2026-12-20.md`](./findings/HEALTH_REFERENCE_SPECIES_WALK_2026-12-20.md) | One keeper walk of the Health Reference panel on the built audit app (`ac46a1d0`) at 390 × 844 and 1280 × 900 with the sample herd for all 11 offered species: each species picker value, panel heading and species-matched manuals, 22 screenshots; one defect proved (`doesReferenceMatchSpecies` matches by substring), so Cat gets the Cattle manual, Cattle gets the Feline manual, Guinea Pig gets the Swine / Pig manual, Horse is not selectable; no source change. |
| [`BOOT_NAMES_SWEEP_2026-12-20.md`](./findings/BOOT_NAMES_SWEEP_2026-12-20.md) | Boot-read files swept for retired commands and moved pages: three stale names fixed (`AGENTS.md` land-cleanup link, the deleted `adminPlanRunSummary` row in `docs/README.md`, and the deleted-file example in `LANDING.md`); plans-queue wording in `LANDING.md` left alone and listed. |
| [`MERGE_TRAIN_STALL_2026-12-20.md`](./findings/MERGE_TRAIN_STALL_2026-12-20.md) | Merge Train stall diagnosed on `origin/main` `ac46a1d01`: `push` runs 70 success / 48 failure / 175 pending-cancelled and only 5 `schedule` runs in about 20 hours; drains froze `main` with FATAL on a 256-byte `failed-*` ref (run 50600202934, GH005), FATAL on a vanished queue branch (run 50602144101), and a 15-minute budget exit with 1 landed and 12 deferred (run 50598500759); fixed `scripts/merge-train.ts` only (shortest-name primary, safe too-long quarantine, skip vanished branch); no workflow, gate or budget changed. |
| [`MEMORY_MAP_PAGE_CHECK_2026-12-20.md`](./findings/MEMORY_MAP_PAGE_CHECK_2026-12-20.md) | Fresh-eyes read of `docs/agent/state/MEMORY_MAP.md` on fresh `origin/main` `0887baa05` (initial read `d403a01f2`; concurrent `10ea1c524` fixed the floor, `npm run build`, CSV count, settle/CDP range, seed size and timestamp while the read was open): five-check table (no dead paths; all named local and buffy paths exist; MEASURING.md still names the page), remaining breaks worst first (after-first-pass numbers lack a named script/seed/raw output; wrong commit/base pair; "two reductions" lists three; clean-checkout claim omits Playwright browser setup; missing SPDX; page-update rule and LIVE_DOCS reason unenforced); page untouched. |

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
