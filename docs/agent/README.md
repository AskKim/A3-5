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
| [`ARCHIVE.md`](./state/ARCHIVE.md) | Where old A3-5 pages went: `AskKim/buffy` holds the moved pages (map in `agent/MOVED_FROM_A3_5.md`), Tier 2 state and findings will go to `AskKim/buffy` `agent/archive/state/` and `agent/archive/findings/`, and staging lives in `AskKim/staging`. |
| [`two-device-handoff-2026-12-19.md`](./state/two-device-handoff-2026-12-19.md) | Shape 13 two-device handoff walk on keeper build `assets/index-B-C7Xrgp.js` (`cb8253e9b`, main moved to `4deac5333`): sample Rabbit + Goat workspace (586 animals, 6 breedings/litters, 13 tasks, 2 photos, 16 weight-check care logs, 2 species profiles, 26 cages, 4 shows, 586 sample flags) exported as full `.JSON` backup plus Herd/Litter/Task/Registry CSVs and restored into a clean second browser context; all record collections and species profiles deep-equal, two device-local backup-history settings changed, warnings/choices and limits stated; no defects opened, docs only. |
| [`starter-csv-template-2a-2026-12-19.md`](./state/starter-csv-template-2a-2026-12-19.md) | Keeper first-hour finding 1: shared `StarterCsvTemplateButton` and `downloadStarterCsvTemplateFile` put the starter CSV download in 2A beside Import Herd (.CSV) and keep it in 2B; unchanged file, notice and wording; new 2A render test, 8 focused files / 265 tests, tsc, build, chunks, gates, landing-tree, wire-index and 390 / 1280 browser looks with download recorded. |
| [`delete-restore-counts-2026-12-19.md`](./state/delete-restore-counts-2026-12-19.md) | Shape 10 delete-and-restore count look job on fresh `origin/main` `a5fcd82a1` (keeper build `assets/index-Co1e5Cpl.js`, 390 × 844): scratch `Delete Restore Counts` workspace walked through animal archive/restore, photo delete/restore, `Journal Note` delete/restore, `Grooming & Hoof` log delete/restore, `Weight Check` delete/restore, and whole-record `Delete anyway` with direct row restore and baseline backup restore; every shown count matched true OPFS SQLite counts (14 snapshots read with `node:sqlite`), no defect opened, no app code changed. |
| [`MEMORY_MAP.md`](./state/MEMORY_MAP.md) | What the app holds while it is used: the heap after first paint and after seven more steps, measured on the keeper build (base `/`) at 390 and 1280 with a generated 427-animal herd, the top three consumers, the reductions that are safe or need a decision, and where a browser heap reading stops being a device reading. |
| [`SITE_FIELD_GUIDE.md`](./state/SITE_FIELD_GUIDE.md) | A dated snapshot of the shipped app for a team assistant: every route, what each screen reads and writes, the data layer and domain modules, the module switches, the gates, and the oddities seen in a real click-through. Re-check it against `main` before quoting it. |
| [`V4_ENGINE_SHAPE_SURVEY.md`](./state/V4_ENGINE_SHAPE_SURVEY.md) | Where the code already holds the V4 engine shape and where it drifts, measured 2026-12-12; the records the survey work order writes and the stale V4 counts it corrects. |
| [`windows-shell-updater-1-2026-12-18.md`](./state/windows-shell-updater-1-2026-12-18.md) | Windows shell updater (WIN-SHELL-UPDATER-1): signed update metadata via tauri-plugin-updater with embedded public key and `requireSignedVersion`, launch check, keeper-visible waiting line, idle gate blocking save/dialog/print/import, `bridge_update_check`/`bridge_update_busy`/`bridge_update_apply`, release signing doc `desktop-wrapper/UPDATER_RELEASE.md`, and the real-Windows proof still open; no plan claim was made; the Admin build stamp shows the checked-on-launch sentence set in `b160b10e8`. |

| [`orphan-docs-retired-cards-2026-12-17.md`](./state/orphan-docs-retired-cards-2026-12-17.md) | State of the orphan docs and retired wake cards job: the `Orphan Docs and Retired Wake Cards` workflow (Sunday `41 2 * * 0` UTC and `workflow_dispatch`), the orphan-page and retired-card scan on fresh `main`, the rolling issue labelled `orphan-docs-retired-cards`, tests, proof, files touched and what stayed untouched. |
| [`doc-index-check-2026-12-17.md`](./state/doc-index-check-2026-12-17.md) | State page for the scheduled doc index row check: daily `53 9 * * *` UTC workflow `.github/workflows/doc-index-check.yml` and `scripts/check-doc-index.ts` check every state and findings page row in `docs/agent/README.md` and `docs/README.md`, stale rows and rule-named pages, report to one rolling `doc-index-check` issue and never edit repository files. |
| [`owner-register-digest-2026-12-17.md`](./state/owner-register-digest-2026-12-17.md) | State page for the scheduled owner register liveness digest: daily `27 9 * * *` UTC workflow `.github/workflows/owner-register-digest.yml` and `scripts/owner-register-digest.ts` run `verify:human-register` and `owner:queue`, list open hard and soft rows with one-line asks, flag moved evidence anchors or closed tracked plans, report to one rolling `owner-register-digest` issue and never edit the register or any repository file. |
| [`weekly-doc-sweep-2026-12-17.md`](./state/weekly-doc-sweep-2026-12-17.md) | State of the weekly doc sweep job: the `Weekly Doc Sweep` workflow (Sunday `23 2 * * 0` UTC and `workflow_dispatch`), the full `check:doc-claims`, `verify:agent-doc-links` and `audit:docs -- --check` run on fresh `main`, the rolling issue labelled `weekly-doc-sweep`, tests, proof, files touched and what stayed untouched. |



| [`MODULE_KEEP_OFF.md`](./state/MODULE_KEEP_OFF.md) | The keep-off list: the modules that may not quietly come back, the ruling or unproven claim behind each, and defect KOFF-1 with the check that proves it (`npm run verify:keep-off`, in the normal gates). |
| [`REMAINING_WORK.md`](./state/REMAINING_WORK.md) | the plan-level queue index: every open plan and its state in one table, the ledger corrections, and a pointer to the owner queue in `src/domain/humanAttentionRegister.ts`. |
| [`repeat-questions-2026-12-16.md`](./state/repeat-questions-2026-12-16.md) | Repeat questions — idle-work job 17 (2026-12-16): ten real repeat questions from the ask files, wire, state and findings pages, each with its answering file and heading; nine needed only a link or pointer and one added a dated answer paragraph to `MEASURING.md`; `AGENTS.md` links the page and the standing answer files. |
| [`nightly-upkeep-2026-12-16.md`](./state/nightly-upkeep-2026-12-16.md) | State of the nightly upkeep job: the `Nightly Upkeep` workflow, its daily `17 9 * * *` schedule, the nightly knowledge refresh pull request, the 28-day rule and state docs slice with `check:doc-claims` and `verify:agent-doc-links`, the screenshot drop rules, the single `nightly-upkeep` issue, the `--dry-run` command and the one-time cleanup record. |
| [`V3_TAG.md`](./V3_TAG.md) | What the V3 tag means now: Kim's 2026-12-14 gate (a friend imports their own herd through CSV, uses the app a day without a dead end, gets data out and in whole; CSV in and out fully at V3), the Evans and Everbreed importers after V3 and before V4, Admin/Developer durability and Back Up Now, the device bar and the 2026-12-19 firm offline-fix tag block with Kim's one phone check not yet done, the testing to the end, and what is already proved and what is not. |
| [`calendar-import-bred-due-2026-12-17.md`](./state/calendar-import-bred-due-2026-12-17.md) | Kim’s real bunnies-calendar.ics (153,258 bytes, 469 events, 2020–2026) holds pairing titles in several shapes, not just RAB - bred Buck x Dam. |
| [`job-13-qr-handoff-2026-12-16.md`](./state/job-13-qr-handoff-2026-12-16.md) | Idle job 13, the QR handoff: proof of what a buyer receives and what the importing phone shows; look and record only, with no code, copy, gate, ceiling, count or budget changed. |
| [`screenshot-cleanup-2026-12-16.md`](./state/screenshot-cleanup-2026-12-16.md) | Kim asked for the unreferenced screenshots to be cleaned up, with a backup branch cut before any deletion. This page records the backup, the counts and the folders. |
| [`spaghetti-w6-coat-explorer-allele-options.md`](./state/spaghetti-w6-coat-explorer-allele-options.md) | The plan's next_action pointed at row W1 (the workspace store split), which needs Buffy's go-ahead and has none yet, so I did not take it. |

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
| [`V3_TAG_PAGE_CHECK_2026-12-19.md`](./findings/V3_TAG_PAGE_CHECK_2026-12-19.md) | Fresh-eyes check of `V3_TAG.md` against fresh `origin/main` `AskKim/buffy` `RULINGS_2026-12-19.md`, today's pages and `PHONE_TEST_LIST.md`: claim / repo now / keep or fix table, fixed scope, ceilings, stale pointer, wording and today's offline-fix phone-check block, with two related pages fixed and one stale pointer outside this landing noted. |
| [`STATE_SCREENSHOT_FOLDERS_2026-12-19.md`](./findings/STATE_SCREENSHOT_FOLDERS_2026-12-19.md) | Read-only inventory of the 82 leaf screenshot folders in `docs/agent/state/` on fresh `origin/main` `a4349f5e7`: 1,123 images, 125.47 MB; table first, totals under it, grouped no page (1), buffy only (30), A3-5 page links (51: 6 current and 45 history only), with the 24-hour screenshot cleanup rule and Kim's file ruling. |
| [`docs-no-reader-2026-12-19.md`](./findings/docs-no-reader-2026-12-19.md) | Docs with no reader audit on fresh `origin/main` `f8ad84cae`: 698 tracked Markdown pages under `docs/`, 116 have a reader and 582 have none (434 state, 96 findings, 45 move to `AskKim/buffy`, 7 other keeps); full table grouped by folder, one line each; no page moved, deleted or rewired. |
| [`OFFLINE_SWITCH_BUILD_UPDATE_2026-12-17.md`](./findings/OFFLINE_SWITCH_BUILD_UPDATE_2026-12-17.md) | Idle job 44's second walk on fresh `origin/main` `987e91267` in the Cloud browser (Chrome/158 UA, 1024 × 693), production keeper build A `assets/index-ZqIqeck9.js` (`builtAt` `2026-12-17T16:12:53.820Z`, `commit` `987e9126`, `dev: false`, base `/`, entry sha256 `6d17fcef06904b669e13f087249ab9d8c4f9f3f69268ac80aa84089e576a69ae`, 378,402 B, precache 128 entries / 4407.78 KiB) against same-origin marker builds B `assets/index-Br7Dmc7F.js` (`builtAt` `2026-12-17T16:13:00.326Z`), C `assets/index-B6xPLt8g.js` (`builtAt` `2026-12-17T16:19:16.387Z`) and D `assets/index-CvClg4PJ.js` (`builtAt` `2026-12-17T16:21:42.153Z`): Manual Offline Mode ON in Settings → Developer → Runtime & Sync (`Status: Manual App Offline Mode`, `Manual App Offline Mode active — network actions held locally.`, pill `Manual Offline — work saved here`, `pedigree_manual_offline_v1` `true`); with B deployed a reload at `/settings/` served build B from the origin, changed the entry A → B, showed `App Update Ready Offline` / `A newer cached version` / `Applying Update` and auto-reloaded, title `Settings (second build) — The Free Pedigree Project` (defect `OFFLINE-BUILD-UPDATE-ON-1`); switch-on focus made 0 requests; with C deployed a `GET /assets/DevelopmentRouteView-D78PPTo9.js 404` triggered the stale-shell `GET /settings/?fresh=1797524397232` reload to build C, title `Settings (third build) — The Free Pedigree Project` (defect `OFFLINE-STALE-FRESH-RELOAD-ON-1`); switch OFF (`Status: Online & Reachable`) and D deployed: focus fetched version/status/sw and updated C → D exactly once (`GET /settings/` at `16:22:29.164Z`, title `Settings (fourth build) — The Free Pedigree Project`), manual reload at `16:22:57.308Z` and later focus kept D with no loop; done condition NOT met on the reload path; limits: Cloud browser only, one tab, `/settings/` only, scratch builds with `commit: unknown`, no phone/PWA/real deploy, no code fixed. |
| [`NETWORK_BACK_AFTER_QUEUE_CLOUD_WALK_2026-12-17.md`](./findings/NETWORK_BACK_AFTER_QUEUE_CLOUD_WALK_2026-12-17.md) | Idle job 48 cloud-browser walk on fresh `origin/main` `cff50d4ea`, production keeper build `assets/index-DTwc90wU.js` (`builtAt` `2026-12-17T15:31:38.601Z`, `commit` `cff50d4e`, `dev: false`, base `/`, entry sha256 `12ba38300c3558247845aba016d74cc246c48f527c190157e83f4934a2af832d`, 378,402 B, precache 128 entries / 4407.78 KiB): cloud Chrome 158 at 1024 × 693, in-page offline emulation; queued 16 outbox ops across 8 items offline (`Job48 Queue Rabbit`→`Job48 Queue Edited`/`Q48-ADD`, `Job48 offline weight`, breeding + 6 chores, `Job48 offline chore`, `Job48 Queue Farm`, calendarSync settings, `Job48 calendar probe`), then network return + `Disable Manual Offline Mode` + online reload: **nothing arrived/written/shown twice**, all 16 ops stayed queued (`QUEUE-STUCK-1`–`QUEUE-STUCK-8`), plus `QUEUE-STALE-1` (`Outbox: 0` / `0 ops` until `Reload Sync Outbox State`), `QUEUE-STALE-2` (stale manual-offline notice after disable), `QUEUE-UI-3` (`Open Sync & Delta Channel UI` opens Hub with no Sync section); complementary to earlier headless walk `NETWORK_BACK_AFTER_QUEUE_2026-12-17.md`; no code fixed; limits: Cloud browser only, in-page offline emulation, 1024 × 693 only, folder picker aborted. |
| [`DOCS_MOVE_INVENTORY_2026-12-17.md`](./findings/DOCS_MOVE_INVENTORY_2026-12-17.md) | Inventory only for the move of non-load-bearing team docs from `AskKim/A3-5` to `AskKim/buffy`: team prose, old walk and audit reports, archive reports and proof, and the five `AskKim/staging` staging folders; each row gives the path, what it is, what names it, and a MOVE, STAY or UNCLEAR call. |
| [`IPHONE_UPDATE_PAGE_NOT_FOUND_2026-12-17.md`](./findings/IPHONE_UPDATE_PAGE_NOT_FOUND_2026-12-17.md) | Kim's 2026-12-17 09:17 CST iPhone stale-update report on fresh `origin/main` `e578e205b`: offline Admin/Developer stale route replaced the recovery notice with near-blank `Page not found` and showed `could not fetch .`; three defects fixed (`STALE-NOTICE-REPLACED-BY-404-1`, `STALE-CHUNK-BLANK-FILENAME-1`, `STALE-ADMIN-DEV-BOUNDARY-1`) with red-first tests (7 files / 77 tests), keeper base / boot closure trimmed to 1,242,095 B under the 1,213 KiB limit, same-origin A/B build reproduction at 390 × 844, fixed notice with `Reload to update` and plain network wording, screen-by-screen Settings/Import-Export/Developer/Admin evaluation, and the budget/online-only decision needed before precaching Admin or cold Developer. |
| [`CALENDAR_BRED_DUE_2026-12-17.md`](./findings/CALENDAR_BRED_DUE_2026-12-17.md) | Kim’s real 469-event calendar did not import most of its breedings. The review matched a pairing only when both animals were already in the herd with a species, and the parser read only a few title shapes. |
| [`DOC_REACHABILITY_2026-12-16.md`](./findings/DOC_REACHABILITY_2026-12-16.md) | This is a look job from the reusable idle work shapes: which Markdown pages under docs/ can a reader reach from another page or from an index? |
| [`HERD_KEEPER_WALK_2026-12-19.md`](./findings/HERD_KEEPER_WALK_2026-12-19.md) | One rabbit keeper walk of the Herd screen on the public preview `https://askkim.github.io/A3-5/`, build `HM1EDT_P` (`f5b4aff8`, built 2026-12-19 20:11), at 390 × 844 touch emulation and 1280 × 900, with the built-in sample herd (293 animals): search, filters, sort/group, Ivy's card checked against Edit, Pedigree and Birth Cert, add/edit/delete; 27 screenshots; 16 findings worst first (Age filter has no `All` and hides 4 Juniors while Sex/Age/Breed counts disagree with rows, card `14/14 3-gen (100%)` vs Pedigree not eligible and 8 missing ARBA fields, `Restore to Active` no-op on Active, bulk delete confirm has no warning, no for-sale control, phone sort/view controls below the list), and the 2026-12-15 findings now fixed. |
| [`PEDIGREE_KEEPER_WALK_2026-12-19.md`](./findings/PEDIGREE_KEEPER_WALK_2026-12-19.md) | One rabbit keeper walk of Pedigree on the public preview `https://askkim.github.io/A3-5/`, build `A4-C-75_` (last successful Pages deploy `2ccd948dc`), at 390 × 844 touch emulation and 1280 × 900, with 15 typed rabbits and a 12.5% inbred Juniper family: click counts, depth 3/4/8 Gen screen versus print, four export doors plus `Blank Template` tested, 14 screenshots; 10 findings worst first (Print calls `window.print()` on the app page, `8 Gen` draws 15/511 cards, phone tree clipped and card text overlapping, no generation or sire/dam labels on the tree, export words and desktop toolbar clipping, 3 Gen certificate below the 4-generation document floor, default Alder subject, Home helper missing, COI/ARBA jargon). |
| [`KEEPER_WALK_HERD_2026-12-15.md`](./findings/KEEPER_WALK_HERD_2026-12-15.md) | I walked the Herd screen itself as a keeper at phone width (390 × 844) and desktop width (1280 × 900), on a fresh production build served locally with the keeper module defaults (no dev banner, no Admin room, no Shows, no E-Legs, no Carrier Finder). |
| [`KEEPER_WALK_REPORTS_ECONOMICS_2026-12-15.md`](./findings/KEEPER_WALK_REPORTS_ECONOMICS_2026-12-15.md) | I walked Reports and then Economics as a keeper at phone width (390 × 844) and desktop width (1280 × 900), on a local production build with the hidden-audit routes shipped. |
| [`KEEPER_WALK_SHOWS_AWARDS_AND_LEGS_2026-12-15.md`](./findings/KEEPER_WALK_SHOWS_AWARDS_AND_LEGS_2026-12-15.md) | I walked Shows, awards and legs as a keeper, start to finish, at 390 × 844 and 1280 × 900. Setup, calendar, focus and import/export have been walked before; this is the first end-to-end walk of Shows and the leg data that lives on the animal. |
| [`QR_HANDOFF_2026-12-16.md`](./findings/QR_HANDOFF_2026-12-16.md) | The QR module (qr-codes) is not in the V3 tag, so nothing here blocks the tag or needs a decision today. The share card prints a QR that decodes to a local address and carries no pedigree data, so it opens nothing on a buyer’s phone: onboarding, a five-second not-found banner, or a browser error. |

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
