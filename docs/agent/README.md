SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Agent pages

## PART 1 — FOR HUMANS

This folder holds what an assistant reads, and what you can read when you want the reason behind a rule.

`state/` is what is true right now: what is left to do, what is red, what may not come back.

`rules/` is the long explanation behind a one-line rule in `AGENTS.md`. Deleting one of these pages
deletes a rule's explanation.


## PART 2 — FOR AI / DEVELOPERS

Binding detail behind the one-line rules in `AGENTS.md`, `GEMINI.md` and
`prompts/master_system_prompt.md`. The always-loaded files keep the rules that must bite in the first
few tool calls; these pages hold the tables, edge cases and mechanics those rules point at. Read the
map first: [`rules/AGENT_READING_MAP.md`](./rules/AGENT_READING_MAP.md).

A page under `rules/` is not scratch: remove it only together with the pointer to it in the
always-loaded file. `state/` pages are rewritten as the work moves.

### state/ — what is true at the start of a run

Only the standing state pages remain, each listed with its reason in [`docs/README.md`](../README.md):

- [`OWNER-CALLS-2026-12-23.md`](./state/OWNER-CALLS-2026-12-23.md)
- [`ERROR-WORDS-2026-12-21.md`](./state/ERROR-WORDS-2026-12-21.md)
- [`windows-shell-phase2-2026-12-21.md`](./state/windows-shell-phase2-2026-12-21.md)
- [`ARCHIVE.md`](./state/ARCHIVE.md)
- [`MEMORY_MAP.md`](./state/MEMORY_MAP.md)
- [`SITE_FIELD_GUIDE.md`](./state/SITE_FIELD_GUIDE.md)
- [`MODULE_KEEP_OFF.md`](./state/MODULE_KEEP_OFF.md)
- [`REMAINING_WORK.md`](./state/REMAINING_WORK.md)
- [`repeat-questions-2026-12-16.md`](./state/repeat-questions-2026-12-16.md)

- [`KEEPER_WALK_HOME_AND_LITTERS_2026-12-26.md`](./state/KEEPER_WALK_HOME_AND_LITTERS_2026-12-26.md)
- [`KEEPER_WALK_SPECIES_DASHBOARD_2026-12-26.md`](./state/KEEPER_WALK_SPECIES_DASHBOARD_2026-12-26.md)
- [`KEEPER_WALK_SMALL_DIALOGS_2026-12-26.md`](./state/KEEPER_WALK_SMALL_DIALOGS_2026-12-26.md)

### findings/ — dated findings pages

| Page | What it holds |
| --- | --- |
| [`KEEPER_WALK_SPECIES_DASHBOARD_2026-12-26.md`](./findings/KEEPER_WALK_SPECIES_DASHBOARD_2026-12-26.md) | Keeper walk of the Species Dashboard at 390 × 844 touch and 1280 × 800 on fresh `origin/main` `0bb474ab2`: 16 numbered rows — 3 fixed (`e37a1bed5` Gantt toggle title drops hidden LAN P2P Sync words, `c4603e511` long Tasks heading wraps, `c32150b66` singular nouns in the Migrate dialog), 8 open design/data-model/existing-call rows, 5 pass rows including no-weights species, doors, 44 px controls, empty states, numbers and 0 silent failures — 42 screenshots under `state/keeper-walk-species-dashboard-2026-12-26/`; `tsc`, focused tests, `build` and `verify:gates` pass. |
| [`KEEPER_WALK_HOME_AND_LITTERS_2026-12-26.md`](./findings/KEEPER_WALK_HOME_AND_LITTERS_2026-12-26.md) | Retry keeper walk of Home and the litters list on `AskKim/A3-5` fresh `origin/main` `7dd878249` at 390 × 844 (touch on) and 1280 × 800, with an empty workspace, a small own herd (3 rabbits, 1 pairing) and the large sample herd: 14 numbered findings with screenshots — 7 fixed copy/reachability rows each committed alone (`aecf12069`, `54ddda121`, `4e78d0bbe`, `3592397dd`, `6c2e10eef`, `9952e6538`, `f221f636b`) and 7 open design/behaviour rows — every card, row and button opened including empty-state actions, what passed, 0 silent failures, 71 screenshots under `docs/agent/state/keeper-walk-home-litters-2026-12-26/`, and `tsc`, focused tests, `build` and `verify:gates` pass. |
| [`KEEPER_WALK_GROWTH_2026-12-26.md`](./findings/KEEPER_WALK_GROWTH_2026-12-26.md) | Keeper walk of the Growth & Survival Lab on `AskKim/A3-5` `441d32e5c` at 390 × 844 and 1280 × 900: empty workspace and small herd, doors checked, 12 rows with screenshots, 7 fixed rows (`f3dd68e62`, `b85e1ae12`, `21f2e8a76`, `3d57b0bb4`, `25109c13a`, `836df9ab0`, `28f505371`) and 5 open design/wiring rows. |
| [`KEEPER_WALK_SMALL_DIALOGS_2026-12-26.md`](./findings/KEEPER_WALK_SMALL_DIALOGS_2026-12-26.md) | Keeper walk of three small surfaces at 390 × 844 touch and 1280 × 800: 8 numbered rows with surface, width, what was seen and screenshot — shortcuts copy fixed (`5fc2f5927`: 3–8 generations, no hidden Punnett/sync/calendar words), focus returned to Delete Animal after Keep it (`87965fb93`), open rows for the missing 390 shortcuts door, pointer-fine controls under 44 px and Escape on the delete confirm, plus clean restore inspector and focus checks; 11 screenshots under `state/keeper-walk-small-dialogs-2026-12-26/`. |
| [`KEEPER_WALK_PHOTO_VIEWER_2026-12-26.md`](./findings/KEEPER_WALK_PHOTO_VIEWER_2026-12-26.md) | Keeper walk of the animal photo viewer on `AskKim/A3-5` `e12ed6e44` at 390 × 844 and 1280 × 800 (keeper build `assets/index-DLbSF0yO.js`): 5 numbered rows — 3 fixed red-first (primary-prompt copy names thumbnail preview and Set Primary, gallery/viewer controls raised to 44 px at 1280, full-size read failure shown inside the open viewer) and 2 open (viewer header clips a long caption and hides position/size at 390; Cover vs Primary terms); focus, Escape, arrow keys, backdrop, caption, delete and add-photo pass, 42 screenshots under `docs/agent/state/photo-viewer-2026-12-26/`. |
| [`DEAD_STYLE_SWEEP_2026-12-26.md`](./findings/DEAD_STYLE_SWEEP_2026-12-26.md) | Dead style sweep on `AskKim/A3-5` `2cc7a80dd`: 304 CSS selector rules checked across `src/index.css` and `public/boot/first-paint.css`; 4 dead selector rules/arms deleted (212 bytes), 303 kept with reasons, `ass` left as a run-time built class, Home/Herd/Settings looked at at 390 px and 1280 px, `tsc`, 20 CSS-reading test files (519 tests), `verify:chunks`, `verify:gates` and `build` pass. |
| [`2026-12-26-removed-docs-commands.md`](./findings/2026-12-26-removed-docs-commands.md) | Every `verify:live-docs` and `audit:docs` mention with its decision, the restored manual checks and their green run, and why 8 of 31 gates are red on a clean clone with an empty `packages/engine`. |
| [`SHAPE-21-TAP-TARGETS-CONTRAST-2026-12-26.md`](./findings/SHAPE-21-TAP-TARGETS-CONTRAST-2026-12-26.md) | Idle shape 21 tap-target and contrast walk at 390 × 844 on keeper build `assets/index-Cy8mPDX5.js` (`builtAt` `2026-12-26T09:22:00.498Z`, `commit` `e5bb1d61`): 240 control appearances across 8 screens, 0 under 44 × 44 px, 21 spacing pairs under 8 px, 0 contrast pairs under the line (815 runs, lowest 4.56:1). |

### rules/ — the detail behind a one-line rule

| Page | What it holds |
| --- | --- |
| [`ORPHAN_DOCS_AND_RETIRED_WAKE_CARDS.md`](./rules/ORPHAN_DOCS_AND_RETIRED_WAKE_CARDS.md) | The orphan docs and retired wake cards rule: the weekly scheduled report, how orphans and live chat labels are derived, its one rolling issue and that it only reports. |
| [`DOC_INDEX_ROWS.md`](./rules/DOC_INDEX_ROWS.md) | The daily doc index row check: what it checks, its rolling `doc-index-check` issue, its schedule and permissions, how to run it by hand, and what to do when a report arrives. |
| [`OWNER_QUEUE_DIGEST.md`](./rules/OWNER_QUEUE_DIGEST.md) | The daily human queue liveness digest: runs `verify:human-register` and `owner:queue`, lists open hard and soft rows with one-line asks, flags moved evidence anchors or closed tracked plans, updates one rolling issue and never edits `HUMAN_QUEUE.md` or any file. |
| [`WEEKLY_DOC_SWEEP.md`](./rules/WEEKLY_DOC_SWEEP.md) | The weekly doc sweep rule: the scheduled full `check:doc-claims`, `verify:agent-doc-links` and `audit:docs -- --check` run, its one rolling issue and that it only reports. |
| [`AGENT_READING_MAP.md`](./rules/AGENT_READING_MAP.md) | What an assistant should read on a coding task, in what order, what to skip, and where each rule lives. |
| [`AI_STUDIO_FAST_BOOT.md`](./rules/AI_STUDIO_FAST_BOOT.md) | the AI Studio import fast-boot facts and the three-line boot reply, moved out of `AGENTS.md` §0. |
| [`ALPHA_3_RELEASE_READINESS.md`](./rules/ALPHA_3_RELEASE_READINESS.md) | what `main` says about alpha.3, what the release gate still refuses, the dispatch commands and the after-checks. |
| [`ARCHITECTURE_PASS.md`](./rules/ARCHITECTURE_PASS.md) | the merged architecture-pass page: the routine (layer order, finding bar, record and proof shape) and pass 1 as its first dated record. |
| [`BROWSER_EVIDENCE.md`](./rules/BROWSER_EVIDENCE.md) | the merged browser page: the rootless browser-library recipe, how to drive a real screen in the chat browser, and the observed click-through run. |
| [`COVERAGE.md`](./rules/COVERAGE.md) | the merged coverage page: the dark lines closed by tests and the ones unreachable by design, plus the measured 2026-12-10 post-split baseline on both sides of the engine split. |
| [`DOC_CLAIMS.md`](./rules/DOC_CLAIMS.md) | `npm run check:doc-claims`: reads the docs and the checks' own pass lines and lists every path, `npm run` name, `?route=` value or page they promise that the tree does not have. Not in the gates, and why. |
| [`ENGINE_DIGEST.md`](./rules/ENGINE_DIGEST.md) | the 2,500 B digest of non-negotiables that every generated primer for a platform without `AGENTS.md` auto-load embeds. |
| [`ENGINE_REPO_SETUP.md`](./rules/ENGINE_REPO_SETUP.md) | the existing `engine` and `starter` repositories, how to change them, the settings that matter and the command that proves the switch. |
| [`FRIEND_TEST_KIT.md`](./rules/FRIEND_TEST_KIT.md) | The Alpha 3 keeper test for someone who does not use the repo: one page a friend follows on a phone in about fifteen minutes — two animals, a weight, a breeding, a pedigree, a backup out and that backup back in — what to see at each step, what to write when it fails, five questions in words, no account or telemetry, and the three things it cannot cover. |
| [`FULL_SWEEP_RUNBOOK.md`](../user-terms/FULL_SWEEP_RUNBOOK.md) | The full-sweep routine moved out of `AGENTS.md`: Phase 1 gate table, guardrails, launcher steps, report contract and the live-hosting hard stop. |
| [`HIDE_MODULE.md`](./rules/HIDE_MODULE.md) | The 4-part `hide-module` system (runtime filter, Vite screen/panel stubber, payload pruner, changelog sync) vs `hider-helper`. |
| Buffy team pages (Batch 4, 2026-12-18) | Moved out of A3-5 to `AskKim/buffy`: `agent/START_AS_A_NEW_ASSISTANT.md`, `agent/START_FAST.md`, `agent/WORKING_TOGETHER.md`, `agent/RECAP.md`, `agent/MEMORY_AND_JUDGEMENT.md`, `agent/WHAT_AN_ASSISTANT_CAN_DO.md`, [`agent/team/CHANNEL.md`](https://github.com/AskKim/buffy/blob/main/agent/team/CHANNEL.md), `agent/team/STATE_OF_PLAY.md`, `agent/team/RULINGS_2026-12-13.md`, `agent/team/OWNERSHIP.md`, `agent/team/LANDED.md`, [`agent/team/MISC_BRIDGE.md`](https://github.com/AskKim/buffy/blob/main/agent/team/MISC_BRIDGE.md), `agent/team/WIRE_HOWTO.md`; `agent/HOUSEKEEPING.md` now lives at [`docs/user-terms/HOUSEKEEPING.md`](../user-terms/HOUSEKEEPING.md); see [`AskKim/buffy` `agent/MOVED_FROM_A3_5.md`](https://github.com/AskKim/buffy/blob/main/agent/MOVED_FROM_A3_5.md). |
| [`IOS_STORAGE_ROUTING.md`](./rules/IOS_STORAGE_ROUTING.md) | WebKit eviction, the native-SQLite bridge route and desktop parity. |
| [`LANDING.md`](../user-terms/LANDING.md) | the merged landing page: `npm run land`, the `queue-*` branch, the single-writer Merge Train and its four checks, quarantine, the merge-integrity drop defect and the five legs of its guard. |
| [`LIVE_HOSTING_AND_TOPOLOGY.md`](./rules/LIVE_HOSTING_AND_TOPOLOGY.md) | Branch topology, the live-hosting lock and how to report a blocked check. |
| [`MEASURING.md`](./rules/MEASURING.md) | One command per quoted number, with the base, the direction and the file it lands in. |
| [`MODULES_AND_OVERLAPS.md`](./rules/MODULES_AND_OVERLAPS.md) | The module plan and where modules meet, the companion to `SHAPES_AND_WORDS.md`: which module holds each thing, which module owns it, the calendar versus the breeding calendar, the three Admin charts, and the corrections that cross-check made. |
| [`MODULE_FIELD_HOMES.md`](./rules/MODULE_FIELD_HOMES.md) | The rule that a field or a button belongs to the module that displays it, its three homes, and the audit of what is still floating. |
| [`OFFLINE_DEEP_LINKS.md`](./rules/OFFLINE_DEEP_LINKS.md) | `npm run check:offline-deep-links`: from a real build, opens every deep-linkable route with the network cut and checks the page rendered, the title, the `page-title` heading and that nothing reached the network. Not in the gates, and why. |
| [`OLD_DEVICE_AND_BROWSER_FLOOR.md`](./rules/OLD_DEVICE_AND_BROWSER_FLOOR.md) | The three browser floors, why they disagree, the five things we overlook for old devices and browsers with a severity for each, and the API-floor gate that keeps the newest one from returning. |
| [`PEDIGREE_EXPRESS_PLAN.md`](./rules/PEDIGREE_EXPRESS_PLAN.md) | Kim's plan for the core copy, the second and much lighter app: its five preconditions, the fork-and-strip start, the V5–V6 window, the go/no-go that bins it, and the line that "lean" is the AI Studio workaround and not this product. |
| [`PEDIGREE_FROM_BACKUP.md`](./rules/PEDIGREE_FROM_BACKUP.md) | The engine-with-no-browser proof: `npm run pedigree:from-backup` prints a four-generation tree from a backup file, and what that does and does not prove. |
| [`PLAN_LIFECYCLE.md`](./rules/PLAN_LIFECYCLE.md) | Short retired notice: plans live in `AskKim/staging` `plans/`; current rule in `WORK_ORDER_PROTOCOL.md`. |
| [`POLL_LIST.md`](./rules/POLL_LIST.md) | The poll read list from lesson 11 and the `npm run verify:poll-list` check that holds it; a seat reads its own wake file in `AskKim/buffy` `agent/team/wake/<your seat>.md` on every poll. |
| [`PLATFORM_RULES_FINDINGS.md`](./rules/PLATFORM_RULES_FINDINGS.md) | what each assistant platform loads and the cap it enforces, the ten rule primers and their sizes, the Freebuff mechanics, and what is left to fix. |
| [`PLATFORM_SHELLS.md`](./rules/PLATFORM_SHELLS.md) | the browser, Android WebView, Apple and desktop shells and the `@engine/bridge/*` contract each one implements. |
| [`RULE_DETAILS.md`](./rules/RULE_DETAILS.md) | late-biting rule detail moved out of `AGENTS.md`: coverage timing, baseline builds, budget re-records, skill publishing, landing follow-through. |
| [`SHAPES_AND_WORDS.md`](./rules/SHAPES_AND_WORDS.md) | The app's shapes and words, for anyone designing a module or the engine: the ten groupings, the two shapes the engine is missing, item versus event, the two kinds of file, and Kim's cull vocabulary. |
| [`SILENT_CATCH_REASONS.md`](./rules/SILENT_CATCH_REASONS.md) | the durable classification of silent `catch` clauses. |
| [`SWEEP_RULED_OUT_AND_PHASES.md`](./rules/SWEEP_RULED_OUT_AND_PHASES.md) | the merged sweep page: every landed fix and ruled-out surface with its evidence, plus the Phase 2 repo-inventory and Phase 3 live-environment tables. |
| [`USER_TERMS.md`](../user-terms/USER_TERMS.md) | The owner's words for how work runs here: Work order, Full sweep, Merge Train and Housekeeping, each with one plain sentence and a link to the page that owns the detail. |
| [`HOUSEKEEPING.md`](../user-terms/HOUSEKEEPING.md) | What an assistant keeps clean during the work and after it: during-work tree rules, handoff cleanup, quarantined `failed-*` branches and the unmerged report. |
| Shared timings | The shared timings page now lives in [`AskKim/buffy` `agent/TIMINGS.md`](https://github.com/AskKim/buffy/blob/main/agent/TIMINGS.md). |
| [`WORKER_UPDATE.md`](./rules/WORKER_UPDATE.md) | `npm run check:worker-update`: builds two versions, serves the first, then the second at the same address, and says whether a reload picks the new build up, whether the old one stays in the cache, which build opens the deep links offline, and what a first visit does when the worker cannot install. Not in the gates, and why. |
| [`WORK_ORDER_PROTOCOL.md`](../user-terms/WORK_ORDER_PROTOCOL.md) | The startup `PLANS:` check, handoff YAML schema, decision-ledger milestone, resume and clear rules. |
| [`ASSISTANT_ROUND.md`](./rules/ASSISTANT_ROUND.md) | The brief rule that briefs vary what shape of work they ask for, then the `AR:` and `WO:` assistant-round reply shapes: when the owner-facing block is dropped and how a `WO:` round replies. |

### findings/ — dated findings pages

| Page | What it holds |
| --- | --- |
| [`UNUSED_IMPORTS_LEAN_OUT_2026-12-26.md`](./findings/UNUSED_IMPORTS_LEAN_OUT_2026-12-26.md) | Unused imports lean-out on `main` `2cc7a80dd`: 131 unused import bindings removed from 29 files under `src/`, with the per-file counts, the import-only rule and the `tsc`, gate, chunk, build and test proof. |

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
