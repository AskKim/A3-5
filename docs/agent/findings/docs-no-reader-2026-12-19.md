SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Docs with no reader — 2026-12-19

**Last-Edited Timestamp:** 2026-12-19
**Job:** docs-no-reader audit, one audit job. No file was moved, deleted or rewired.
**Base:** fresh `origin/main` `f8ad84cae20d15bbd78aad43f378cf5eafb385b3` (`f8ad84cae`), fetched 2026-12-19 from `AskKim/A3-5`.

**State today (2026-12-20):** Still real as the live Tier 2 audit — `scripts/verify-live-docs.ts` reads this page as `TIER2_AUDIT`; its counts are dated (698 docs pages then, far fewer now).

## PART 1 — FOR HUMANS

The rule is simple: a docs file stays on A3-5 only if the app's build, a check or a poll reads it
there. Everything else belongs in `AskKim/buffy`. This page walks every Markdown page under `docs/`
on the base above and lists the pages that nothing on A3-5 reads.

**698** tracked Markdown pages were checked. **582** have nothing reading them. **116** have a
reader. The biggest folder is `docs/agent/state/` with **434** pages that nothing reads (442 pages
in the folder).

Of the 582 with no reader:

- **537 stay** because the 2026-12-16 decision keeps them on A3-5: **434** state pages, **96**
  findings pages, **4** decision records, **1** tag-readiness state page and **2** archive pages
  named by a protected preflight prompt.
- **45 should move** to `AskKim/buffy`: **15** spec pages, **9** product or reference pages in the
  `docs/` root, **9** work-order and plan pages, **4** fixture README pages, **3** top-level
  `docs/agent/` pages, **2** audit records, **2** memory-map pages, **1** proof note and **1** team
  signpost.

The proposed new path drops the `docs/` prefix; the existing `agent/`, `audits/` and `archive/`
folders keep their Batch 1–4 mapping. This job changes no file; a later move job decides and wire
its pointers.

### How this audit counts a reader

A page has a reader when one of these is true:

- **A check or script reads it.** It opens the file, reads a table or anchor from it, or lists it
  in a gate. The script and line are named in PART 2.
- **`gates.json`, CI or a workflow names it.**
- **A rule page tells an assistant to read it.** The page appears in a reading list, or a rule tells
  an assistant to read, use or re-check it. The rule page and section are named in PART 2.
- **A poll reads it** through `MEMORY_JOGGER.md`, `READING_CYCLE.md` or a page they send the
  assistant to read.

These do **not** count as a reader:

- an index row in `docs/README.md` or `docs/agent/README.md`;
- a link from another state or findings page, a news entry, a wire entry or a historical citation;
- a repository-wide scanner that opens every docs page for headers, links or index rows
  (`audit:docs`, `verify:agent-doc-links`, `check-doc-index`, `orphan-docs-retired-cards`);
- a filename in a code comment or test comment, or a path in a refine list that the script never
  opens (for example the `verify-landing-tree` exemption for `google-calendar-download.md`).

### What stays, and why

- `docs/agent/state/` pages (except the 8 with a reader) and `docs/agent/TAG_READINESS_2026-12-14.md`
  stay by the 2026-12-16 decision (`2026-12-16-team-prose-in-buffy-wire-and-ask-move-later`).
- `docs/agent/findings/` pages (except the 9 with a reader) stay by the same decision.
- `docs/decisions/0001`–`0004` stay by the same decision: decision records stay on A3-5.
- `docs/archive/ai-studio-qa-run-a.md` and `docs/archive/antigravity-qa-run-a.md` have no content
  reader, but the protected preflight prompt `prompts/preflight/uni/run/agent-optimization-audit.md`
  names them as the runs behind the platform facts. Prompts are not touched in this job, and Batch 3
  kept both for this pointer.

## PART 2 — FOR AI / DEVELOPERS

### Base and scope

- **Base:** `f8ad84cae20d15bbd78aad43f378cf5eafb385b3`.
- **Scope:** all `698` tracked `docs/**/*.md` pages; `prompts/`, the scorecard, deploy files,
  `AskKim/Pedigree`, budgets and ceilings were not touched. Only this findings page, one README row
  in each README and one `bo` wire entry are added.
- **Method:** every page was matched by exact full path and by basename against `scripts/`, `src/`,
  `.github/`, `prompts/`, `package.json`, `AGENTS.md`, `GEMINI.md`, `FREEBUFF.md`, the root rule
  carriers, every remaining rule page and `docs/agent/MEMORY_JOGGER.md`. Relative Markdown links and
  backticked relative names were resolved from each rule page. Each hit was then read to separate
  a real file read from a comment, an index row or a historical citation. Baseline `npm run
  audit:docs -- --check` and `npm run verify:agent-doc-links` pass on the base tree; they are
  structural scanners and are not counted as readers.

### Reader evidence (the 116 pages excluded from the tables)

**Checks and scripts (exact reader):**

- `scripts/knowledge-base.ts` `CHAPTERS` (lines 49–58) reads all 10 pages under `docs/knowledge/`.
- `scripts/regen-agent-config.ts` `AGENT_PRIMERS` reads all 8 pages under `docs/agent/platforms/`
  as the platform deltas; `scripts/verify-agent-config.ts` imports `renderAll` and compares each
  generated primer, including `docs/agent/rules/ENGINE_DIGEST.md` and
  `docs/agent/rules/AGENT_READING_MAP.md`.
- `scripts/verify-reading-cycle.ts` (default file line 31) reads `docs/agent/rules/READING_CYCLE.md`
  and checks every A3-5 path it names. That covers the other 38 `docs/agent/rules/*.md` pages,
  `docs/agent/MEMORY_JOGGER.md`, `docs/agent/team/DECISIONS.md`, `docs/agent/team/README.md`,
  `docs/agent/team/ASK.md`, `docs/agent/team/HANDS_OFF.md`, `docs/archive/agent/LESSONS_BUFFY_B_2026-12-13.md`,
  `docs/agent/state/REMAINING_WORK.md` and `AskKim/buffy` `agent/FRIEND_READY_FLOOR.md`.
- `scripts/verify-contract-changelog.ts:21` reads `docs/contracts/store-contract.md`.
- `scripts/audit-docs.ts:262–264` reads `docs/WIRING_GUIDE.md` for its section headings;
  `scripts/audit-docs.ts:170–189` reads `docs/README.md` and `docs/agent/README.md` as indexes.
- `scripts/verify-fixtures.ts:25,34` reads `docs/fixtures/import-samples/README.md` and requires
  its origin sentence and table rows.
- `scripts/verify-keep-off-modules.ts:27,44` reads `docs/agent/state/MODULE_KEEP_OFF.md`.
- `scripts/remaining-work.ts:37,302` and `scripts/verify-remaining-work` read
  `docs/agent/state/REMAINING_WORK.md`; `scripts/check-generated-files.ts:95` lists it as a
  generated render.
- `scripts/verify-hands-off.ts:36` reads `docs/agent/team/HANDS_OFF.md`.
- `scripts/verify-wire.ts:49,116` and `scripts/verify-wire-index.ts` read all `docs/agent/team/wire/*.md`
  pages and `INDEX.md`; `scripts/lib/teamWire.ts` defines the folder and roster.
- `scripts/verify-ask.ts:35,47,60` and `scripts/lib/teamAsk.ts` read all `docs/agent/team/ask/*.md`
  pages and `INDEX.md`.
- `scripts/verify-wake-cards.ts` and `scripts/lib/teamWake.ts:229–243` read
  `docs/agent/team/wake/README.md`, `TEMPLATE.md` and the card `c4912ab.md`.
- `scripts/orphan-docs-retired-cards.ts:61` reads `docs/agent/team/wire/chats.md` for live chat
  labels. It also scans docs for orphans, but that generic scan is not counted as a reader.
- `scripts/check-generated-files.ts:63` lists `docs/agent/team/ask/INDEX.md`;
  `scripts/post-git-merge.sh` and `scripts/check-generated-files.ts` cover both indexes.
- `scripts/audit-docs.ts:91–92` excludes `docs/FULL_SWEEP_SKILL.md` and `docs/RECEIPTS_SKILL.md`
  from the dual-audience rule and `AGENTS.md` points at them; `scripts/audit-docs.ts` also reads
  `docs/agent/README.md`, `docs/README.md` and `docs/agent/MEMORY_JOGGER.md` for index checks.
- `src/domain/humanAttentionRegister.ts` reads these findings anchors through
  `npm run verify:human-register`: `CALENDAR_BRED_DUE_2026-12-17.md`,
  `DOCS_MOVE_INVENTORY_2026-12-17.md`, `IPHONE_UPDATE_PAGE_NOT_FOUND_2026-12-17.md`,
  `KEEPER_WALK_HERD_2026-12-15.md`, `KEEPER_WALK_REPORTS_ECONOMICS_2026-12-15.md`,
  `KEEPER_WALK_SHOWS_AWARDS_AND_LEGS_2026-12-15.md`,
  `NETWORK_BACK_AFTER_QUEUE_CLOUD_WALK_2026-12-17.md`,
  `OFFLINE_SWITCH_BUILD_UPDATE_2026-12-17.md` and `QR_HANDOFF_2026-12-16.md`; and these state
  pages: `docs/app/admin/calendar-import-bred-due-2026-12-17.md` and
  `docs/app/admin/screenshot-cleanup-2026-12-16.md`.
- `src/domain/humanAttentionRegister.ts` also reads `docs/THREAT_MODEL.md`,
  `docs/HOW_TO_UPDATE_RELEASE_FROM_MAIN.md`, `docs/agent/reports/FRONT_END_CRAWL.md`,
  `docs/agent/reports/WALK_FINDINGS.md` and `docs/archive/agent/PR_REVIEW_27_AND_31.md`.
- `src/domain/__tests__/windowsShellUpdater.test.ts:412` reads
  `docs/agent/state/windows-shell-updater-1-2026-12-18.md`.
- `src/app/moduleHiderIds.ts` reads `docs/agent/state/MODULE_KEEP_OFF.md` through the same gate;
  `docs/agent/state/SITE_FIELD_GUIDE.md` is named by `docs/agent/rules/ARCHITECTURE_PASS.md`
  § *Read order for any coding task* (“re-check it”).
- `docs/plans/suggestions-backlog.md` is bundled by `import.meta.glob` in
  `src/components/SuggestionsBacklogScreen.tsx:49` and parsed by `src/domain/suggestionsBacklog.ts`;
  `src/domain/__tests__/suggestionsBacklog.test.ts` reads the repository file.
- `docs/archive/agent/LESSONS_BUFFY_B_2026-12-13.md`, `docs/archive/agent/PR_REVIEW_27_AND_31.md`,
  `docs/HOW_TO_UPDATE_RELEASE_FROM_MAIN.md` and `docs/THREAT_MODEL.md` are also named above.

**Rules and polls (section that tells the assistant):**

- `docs/agent/rules/READING_CYCLE.md`: the eight warm-read groups and the on-demand list name
  every rule page in the cycle, `docs/agent/MEMORY_JOGGER.md`, `docs/agent/team/README.md`,
  `docs/agent/team/DECISIONS.md`, `docs/agent/team/ASK.md`, `docs/agent/team/HANDS_OFF.md`,
  `docs/archive/agent/LESSONS_BUFFY_B_2026-12-13.md`, `AskKim/buffy` `agent/FRIEND_READY_FLOOR.md` and
  `docs/agent/state/REMAINING_WORK.md`; `verify:reading-cycle` checks every A3-5 path.
- `docs/agent/MEMORY_JOGGER.md`: the poll list tells an assistant to read the jogger, the wake card,
  the wire/ask indexes, `REMAINING_WORK.md`, `FRIEND_READY_FLOOR.md` (“When closing a row, read”)
  and the lessons page; `AGENTS.md` §1 names `repeat-questions-2026-12-16.md` and the wake README.
- `AGENTS.md` §6 *Generated files, ids and merges* and § *Full sweep* / `AGENT_READING_MAP.md` §4
  name `AGENT_RULES_GENERATED_FILES.md`, `FULL_SWEEP_SKILL.md`, `RECEIPTS_SKILL.md` and
  `DEPLOY_WHAT_PUBLISHES_WHAT.md` (§8 Landing Authority) as the place to read.
- `docs/agent/rules/ALPHA_3_RELEASE_READINESS.md` PART 1 points to `docs/agent/V3_TAG.md` (“See
  `V3_TAG.md`”), so it is counted as a reader; `TAG_READINESS_2026-12-14.md` is kept as a state
  page by the decision and has no direct reader.
- `prompts/master_system_prompt.md` §1 names `docs/MISSION_GOALS.md` as the paste-ready form; that
  is counted as a rule pointer and keeps the page.

### The 45 pages that should move

The path after the arrow is the proposed `AskKim/buffy` path. No move is made in this job.

**`docs/` root (9):** `ARCHITECTURE_GUIDE.md`, `CONTRIBUTING_VISION.md`, `GLOSSARY.md`,
`HOW_TO_CREATE_A_RELEASE.md`, `PRIVACY_AND_DATA_MAP.md`, `PRODUCT_CHARTER.md`,
`V3_SHIPPABLE_SURFACE.md`, `WORKFLOW_DEPLOYMENT.md`, `arba-breeds-and-varieties-2026.md`.

**`docs/agent/` top (3):** `PHONE_TEST_LIST.md`, `STATE_PAGES.md`,
`TAG_READINESS_2026-12-14.md` (the last one stays; see the table). `memory-map/README.md`,
`memory-map/RESTORE_RETAINERS.md`, `proof/2026-12-12-gc-honour/note.md` and `team/WIRE.md` are the
other four.

**`docs/audits/` (2):** both moved to `audits/` in buffy, as Batch 2 did.

**`docs/fixtures/` (4):** the four README pages with no script reader; the `import-samples/README.md`
stays because `npm run verify:fixtures` reads it.

**`docs/plans/` (9):** every Markdown plan page except `suggestions-backlog.md` (which the app
bundles). `verify:plans` scans `docs/plans/*.yaml` only.

**`docs/specs/` (15):** all 15 pages.

### Full table, grouped by folder

Each row is one page with no reader and one line on where it should go. The state and findings rows
are kept by the 2026-12-16 decision; the other keeps name the pointer that holds them.

#### `docs/` — 9 pages

| Page | Where it should go |
| --- | --- |
| `docs/ARCHITECTURE_GUIDE.md` | Move to `AskKim/buffy` `ARCHITECTURE_GUIDE.md`. |
| `docs/CONTRIBUTING_VISION.md` | Move to `AskKim/buffy` `CONTRIBUTING_VISION.md`. |
| `docs/GLOSSARY.md` | Move to `AskKim/buffy` `GLOSSARY.md`. |
| `docs/HOW_TO_CREATE_A_RELEASE.md` | Move to `AskKim/buffy` `HOW_TO_CREATE_A_RELEASE.md`. |
| `docs/PRIVACY_AND_DATA_MAP.md` | Move to `AskKim/buffy` `PRIVACY_AND_DATA_MAP.md`. |
| `docs/PRODUCT_CHARTER.md` | Move to `AskKim/buffy` `PRODUCT_CHARTER.md`. |
| `docs/V3_SHIPPABLE_SURFACE.md` | Move to `AskKim/buffy` `V3_SHIPPABLE_SURFACE.md`. |
| `docs/WORKFLOW_DEPLOYMENT.md` | Move to `AskKim/buffy` `WORKFLOW_DEPLOYMENT.md`. |
| `docs/arba-breeds-and-varieties-2026.md` | Move to `AskKim/buffy` `arba-breeds-and-varieties-2026.md`. |

#### `docs/agent/` — 3 pages

| Page | Where it should go |
| --- | --- |
| `docs/agent/PHONE_TEST_LIST.md` | Move to `AskKim/buffy` `agent/PHONE_TEST_LIST.md`. |
| `docs/agent/STATE_PAGES.md` | Move to `AskKim/buffy` `agent/STATE_PAGES.md`. |
| `docs/agent/TAG_READINESS_2026-12-14.md` | Keep — tag-readiness state page; stays on A3-5 by the 2026-12-16 decision. |

#### `docs/agent/memory-map/` — 2 pages

| Page | Where it should go |
| --- | --- |
| `docs/agent/memory-map/README.md` | Move to `AskKim/buffy` `agent/memory-map/README.md`. |
| `docs/agent/memory-map/RESTORE_RETAINERS.md` | Move to `AskKim/buffy` `agent/memory-map/RESTORE_RETAINERS.md`. |

#### `docs/agent/proof/` — 1 page

| Page | Where it should go |
| --- | --- |
| `docs/agent/proof/2026-12-12-gc-honour/note.md` | Move to `AskKim/buffy` `archive/proof/2026-12-12-gc-honour/note.md`. |

#### `docs/agent/team/` — 1 page

| Page | Where it should go |
| --- | --- |
| `docs/agent/team/WIRE.md` | Move to `AskKim/buffy` `agent/team/WIRE.md`. |

#### `docs/audits/` — 2 pages

| Page | Where it should go |
| --- | --- |
| `docs/audits/code-evaluation-2026-12-18.md` | Move to `AskKim/buffy` `audits/code-evaluation-2026-12-18.md`. |
| `docs/audits/windows-installer-build-2026-12-18.md` | Move to `AskKim/buffy` `audits/windows-installer-build-2026-12-18.md`. |

#### `docs/decisions/` — 4 pages

| Page | Where it should go |
| --- | --- |
| `docs/decisions/0001-destructive-restore.md` | Keep — decision record; the 2026-12-16 decision keeps decisions on A3-5. |
| `docs/decisions/0002-platform-depth-gates.md` | Keep — decision record; the 2026-12-16 decision keeps decisions on A3-5. |
| `docs/decisions/0003-retire-pre-rename-storage-names.md` | Keep — decision record; the 2026-12-16 decision keeps decisions on A3-5. |
| `docs/decisions/0004-defer-history-rewrite.md` | Keep — decision record; the 2026-12-16 decision keeps decisions on A3-5. |

#### `docs/fixtures/` — 4 pages

| Page | Where it should go |
| --- | --- |
| `docs/fixtures/edge-cases/README.md` | Move to `AskKim/buffy` `fixtures/edge-cases/README.md`. |
| `docs/fixtures/import-samples/messy-2026-12-16/README.md` | Move to `AskKim/buffy` `fixtures/import-samples/messy-2026-12-16/README.md`. |
| `docs/fixtures/mock-herds/README.md` | Move to `AskKim/buffy` `fixtures/mock-herds/README.md`. |
| `docs/fixtures/tier-sample-sets/README.md` | Move to `AskKim/buffy` `fixtures/tier-sample-sets/README.md`. |

#### `docs/plans/` — 9 pages

| Page | Where it should go |
| --- | --- |
| `docs/plans/ai-studio-secrets-setup-guide.md` | Move to `AskKim/buffy` `plans/ai-studio-secrets-setup-guide.md`. |
| `docs/plans/claims/README.md` | Move to `AskKim/buffy` `plans/claims/README.md`. |
| `docs/plans/v4-engine-prep-set-1-of-5-boundary-hooks.md` | Move to `AskKim/buffy` `plans/v4-engine-prep-set-1-of-5-boundary-hooks.md`. |
| `docs/plans/v4-engine-prep-set-2-of-5-diagnostic-sink-and-event-bus.md` | Move to `AskKim/buffy` `plans/v4-engine-prep-set-2-of-5-diagnostic-sink-and-event-bus.md`. |
| `docs/plans/v4-engine-prep-set-3-of-5-schema-migrator.md` | Move to `AskKim/buffy` `plans/v4-engine-prep-set-3-of-5-schema-migrator.md`. |
| `docs/plans/v4-engine-prep-set-4-of-5-content-importer-exporter.md` | Move to `AskKim/buffy` `plans/v4-engine-prep-set-4-of-5-content-importer-exporter.md`. |
| `docs/plans/v4-engine-prep-set-5-of-5-route-descriptors.md` | Move to `AskKim/buffy` `plans/v4-engine-prep-set-5-of-5-route-descriptors.md`. |
| `docs/plans/windows-installer-rebuild-2026-12-18.md` | Move to `AskKim/buffy` `plans/windows-installer-rebuild-2026-12-18.md`. |
| `docs/plans/workorder-scanner-posttag.md` | Move to `AskKim/buffy` `plans/workorder-scanner-posttag.md`. |

#### `docs/specs/` — 15 pages

| Page | Where it should go |
| --- | --- |
| `docs/specs/ALPHA_TO_BETA_SPEC.md` | Move to `AskKim/buffy` `specs/ALPHA_TO_BETA_SPEC.md`. |
| `docs/specs/BACKUP_RECOVERY_SPEC.md` | Move to `AskKim/buffy` `specs/BACKUP_RECOVERY_SPEC.md`. |
| `docs/specs/BARN_UX_SPEC.md` | Move to `AskKim/buffy` `specs/BARN_UX_SPEC.md`. |
| `docs/specs/LONG_WAY_OFF.md` | Move to `AskKim/buffy` `specs/LONG_WAY_OFF.md`. |
| `docs/specs/LOSSLESS_IMPORTS_SPEC.md` | Move to `AskKim/buffy` `specs/LOSSLESS_IMPORTS_SPEC.md`. |
| `docs/specs/SPECIES_AND_SHARING_SPEC.md` | Move to `AskKim/buffy` `specs/SPECIES_AND_SHARING_SPEC.md`. |
| `docs/specs/V4_CONCEPT_00_PROPOSED_RULES.md` | Move to `AskKim/buffy` `specs/V4_CONCEPT_00_PROPOSED_RULES.md`. |
| `docs/specs/V4_CONCEPT_01_REPO_IDENTITY_AND_OWNER_SETTINGS.md` | Move to `AskKim/buffy` `specs/V4_CONCEPT_01_REPO_IDENTITY_AND_OWNER_SETTINGS.md`. |
| `docs/specs/V4_CONCEPT_02_ZERO_DOMAIN_LEAKAGE.md` | Move to `AskKim/buffy` `specs/V4_CONCEPT_02_ZERO_DOMAIN_LEAKAGE.md`. |
| `docs/specs/V4_CONCEPT_03_OPT_IN_SUBPATH_EXPORTS.md` | Move to `AskKim/buffy` `specs/V4_CONCEPT_03_OPT_IN_SUBPATH_EXPORTS.md`. |
| `docs/specs/V4_CONCEPT_04_STANDALONE_ANDROID_BRIDGE.md` | Move to `AskKim/buffy` `specs/V4_CONCEPT_04_STANDALONE_ANDROID_BRIDGE.md`. |
| `docs/specs/V4_CONCEPT_05_FIVE_MINUTE_STARTER.md` | Move to `AskKim/buffy` `specs/V4_CONCEPT_05_FIVE_MINUTE_STARTER.md`. |
| `docs/specs/V4_CONCEPT_06_PUBLIC_FRONT_DOORS.md` | Move to `AskKim/buffy` `specs/V4_CONCEPT_06_PUBLIC_FRONT_DOORS.md`. |
| `docs/specs/V4_CONCEPT_07_AGENT_ENTRY_POINT.md` | Move to `AskKim/buffy` `specs/V4_CONCEPT_07_AGENT_ENTRY_POINT.md`. |
| `docs/specs/V4_CONCEPT_08_ISOLATED_PAGES_SITES.md` | Move to `AskKim/buffy` `specs/V4_CONCEPT_08_ISOLATED_PAGES_SITES.md`. |

#### `docs/archive/` — 2 pages

| Page | Where it should go |
| --- | --- |
| `docs/archive/ai-studio-qa-run-a.md` | Keep — the protected preflight prompt `prompts/preflight/uni/run/agent-optimization-audit.md` names this run as the basis of the platform facts; prompts are not touched and Batch 3 kept it for this pointer. |
| `docs/archive/antigravity-qa-run-a.md` | Keep — the protected preflight prompt `prompts/preflight/uni/run/agent-optimization-audit.md` names this run as the basis of the platform facts; prompts are not touched and Batch 3 kept it for this pointer. |

#### `docs/agent/findings/` — 96 pages

| Page | Where it should go |
| --- | --- |
| `docs/agent/findings/ADMIN_QUICK_ADD_1_WALK_2026-12-18.md` | Keep — findings page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/findings/APP_UPDATE_DURING_SAVE_2026-12-17.md` | Keep — findings page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/findings/BUFFY_TEAM_PAGES_MOVE_BATCH_4_FRESH_EYES_2026-12-18.md` | Keep — findings page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/findings/CALENDAR_EMPTY_STATE_1_FRESH_EYES_2026-12-18.md` | Keep — findings page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/findings/CI_DEPLOY_DEDUP_FRESH_EYES_2026-12-18.md` | Keep — findings page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/findings/COVERAGE_BACKLOG_ANIMALPHOTOGALLERY_FRESH_EYES_2026-12-18.md` | Keep — findings page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/findings/COVERAGE_WEAK_SPOTS_FRESH_EYES_2026-12-18.md` | Keep — findings page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/findings/CRASH_REPORT_WITHOUT_TERMINAL_FRESH_EYES_2026-12-19.md` | Keep — findings page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/findings/CSV_IMPORT_CLICKS_2026-12-16.md` | Keep — findings page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/findings/DEFECT_DONE_WITHOUT_CHECK_SWEEP_FRESH_EYES_2026-12-19.md` | Keep — findings page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/findings/DOC_REACHABILITY_2026-12-16.md` | Keep — findings page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/findings/DURABLE_BACKUP_NOW_1_FRESH_EYES_2026-12-18.md` | Keep — findings page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/findings/EMPTY_STATES_2026-12-15.md` | Keep — findings page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/findings/EMPTY_STATES_AND_ERRORS_FRESH_EYES_2026-12-18.md` | Keep — findings page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/findings/EMPTY_STATES_FRESH_EYES_2026-12-19.md` | Keep — findings page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/findings/ERROR_MESSAGES_2026-12-15.md` | Keep — findings page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/findings/EVERY_SCREEN_390_1280_2026-12-17.md` | Keep — findings page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/findings/FINDINGS_KEEP_HOMES_FRESH_EYES_2026-12-18.md` | Keep — findings page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/findings/FINDINGS_NEEDS_FRESH_EYES_2026-12-18.md` | Keep — findings page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/findings/FINDINGS_REFERENCE_MOVES_FRESH_EYES_2026-12-18.md` | Keep — findings page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/findings/FINDINGS_RETIREMENT_FRESH_EYES_2026-12-18.md` | Keep — findings page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/findings/FINDINGS_SECOND_PASS_1_FRESH_EYES_2026-12-18.md` | Keep — findings page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/findings/FINDINGS_SECOND_PASS_2_FRESH_EYES_2026-12-18.md` | Keep — findings page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/findings/FINDINGS_SECOND_PASS_3_FRESH_EYES_2026-12-18.md` | Keep — findings page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/findings/HELP_DOC_1_FRESH_EYES_2026-12-18.md` | Keep — findings page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/findings/HERD_BREED_MENU_NAV_OVERLAP_1_FRESH_EYES_2026-12-18.md` | Keep — findings page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/findings/HOME_BANNER_CALM_1_FRESH_EYES_2026-12-18.md` | Keep — findings page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/findings/HOME_CONTENT_ORDER_1_2026-12-18.md` | Keep — findings page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/findings/ICS_AUTO_ADD_CSV_ROUNDTRIP_2026-12-17.md` | Keep — findings page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/findings/KEEPER_CHUNK_BUDGET_REUSE_FRESH_EYES_2026-12-18.md` | Keep — findings page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/findings/KEEPER_WALK_ANIMAL_RECORD_2026-12-15.md` | Keep — findings page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/findings/KEEPER_WALK_BACKUP_RESTORE_COLD_STORE_2026-12-15.md` | Keep — findings page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/findings/KEEPER_WALK_BREEDING_AND_KINDLING_2026-12-15.md` | Keep — findings page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/findings/KEEPER_WALK_CALENDAR_AND_IMPORT_2026-12-14.md` | Keep — findings page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/findings/KEEPER_WALK_IMPORT_EXPORT_FLOWS_2026-12-14.md` | Keep — findings page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/findings/KEEPER_WALK_SETTINGS_AND_DEVICE_SETUP_2026-12-15.md` | Keep — findings page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/findings/KEYBOARD_AND_CONTROL_NAMES_2026-12-15.md` | Keep — findings page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/findings/LANDING_NEXT_THREE_FRESH_EYES_2026-12-18.md` | Keep — findings page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/findings/LANDING_TIMING_FRESH_EYES_2026-12-18.md` | Keep — findings page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/findings/LOW_END_ONBOARDING_2026-12-15.md` | Keep — findings page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/findings/MERGE_TRAIN_TIMING_FRESH_EYES_2026-12-18.md` | Keep — findings page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/findings/MISC_BRIDGE_FRESH_EYES_2026-12-19.md` | Keep — findings page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/findings/NETWORK_BACK_AFTER_QUEUE_CLOUD_WALK_FRESH_EYES_2026-12-18.md` | Keep — findings page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/findings/NETWORK_GAIN_LOSS_1_NX_FRESH_EYES_2026-12-18.md` | Keep — findings page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/findings/NETWORK_GAIN_LOSS_1_S_T_FRESH_EYES_2026-12-18.md` | Keep — findings page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/findings/NETWORK_GAIN_LOSS_1_U_V_FRESH_EYES_2026-12-18.md` | Keep — findings page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/findings/NETWORK_GAIN_LOSS_1_WY_FRESH_EYES_2026-12-18.md` | Keep — findings page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/findings/NEW_GUIDANCE_PAGES_WIRED_FRESH_EYES_2026-12-18.md` | Keep — findings page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/findings/NEW_KEEPER_FIRST_TEN_MINUTES_2026-12-15.md` | Keep — findings page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/findings/NEW_KEEPER_FIRST_TEN_MINUTES_2026-12-16.md` | Keep — findings page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/findings/NEW_KEEPER_FIRST_TEN_MINUTES_2026-12-17.md` | Keep — findings page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/findings/NEW_USER_ONBOARDING_TIDY_1_FRESH_EYES_2026-12-18.md` | Keep — findings page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/findings/OFFLINE_INVENTORY_2026-12-16.md` | Keep — findings page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/findings/ONE_THING_TWO_NAMES_2026-12-15.md` | Keep — findings page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/findings/ONE_THING_TWO_NAMES_2026-12-16.md` | Keep — findings page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/findings/ORPHAN_DOCS_AND_RETIRED_WAKE_CARDS_FRESH_EYES_2026-12-17.md` | Keep — findings page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/findings/PHONE_WIDTH_PEDIGREE_CERTIFICATE_PRINT_2026-12-15.md` | Keep — findings page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/findings/PHOTO_NON_IMAGE_AND_HUGE_2026-12-17.md` | Keep — findings page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/findings/REAL_SIZE_TIMINGS_FRESH_EYES_2026-12-19.md` | Keep — findings page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/findings/RED_MAIN_RULE_DUPLICATION_PARITY_FRESH_EYES_2026-12-19.md` | Keep — findings page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/findings/RED_MAIN_SERVICE_WORKER_GROWTH_FRESH_EYES_2026-12-19.md` | Keep — findings page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/findings/RED_MAIN_SEVEN_TESTS_FRESH_EYES_2026-12-19.md` | Keep — findings page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/findings/RED_MAIN_SHARE_AND_GROWTH_FRESH_EYES_2026-12-19.md` | Keep — findings page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/findings/RED_MAIN_UNIT_SUITE_FRESH_EYES_2026-12-18.md` | Keep — findings page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/findings/RED_MAIN_WIRE_PROOF_FRESH_EYES_2026-12-19.md` | Keep — findings page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/findings/REPEAT_QUESTIONS_AND_FILES_FRESH_EYES_2026-12-19.md` | Keep — findings page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/findings/S7C_CLOUD_APP_FOLDER_SYNC_REFUSALS_FRESH_EYES_2026-12-18.md` | Keep — findings page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/findings/S8B_VET_DOCS_FOLDER_INTERNALS_FRESH_EYES_2026-12-18.md` | Keep — findings page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/findings/SCANNER_PRETAG_1_FRESH_EYES_2026-12-18.md` | Keep — findings page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/findings/SCREEN_READER_FLOW_2026-12-16.md` | Keep — findings page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/findings/SCREEN_READER_ONE_FLOW_FRESH_EYES_2026-12-19.md` | Keep — findings page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/findings/SEARCH_ONE_RECORD_AMONG_THOUSANDS_FRESH_EYES_2026-12-19.md` | Keep — findings page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/findings/SETTINGS_ERASE_ALL_POSITION_1_FRESH_EYES_2026-12-18.md` | Keep — findings page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/findings/SIMULATE_ERRORS_1_FRESH_EYES_2026-12-19.md` | Keep — findings page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/findings/SLOW_SAVE_LOADED_STORE_2026-12-16.md` | Keep — findings page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/findings/SPECIES_AGE_BOUNDS_1_FRESH_EYES_2026-12-19.md` | Keep — findings page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/findings/STANDING_CHECK_COSTS_2026-12-16.md` | Keep — findings page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/findings/STRESS_MARKED_COUNT_MIXUP_1_FRESH_EYES_2026-12-18.md` | Keep — findings page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/findings/TAP_AND_CONTRAST_PHONE_FIX_2026-12-18.md` | Keep — findings page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/findings/TAP_AND_CONTRAST_PHONE_FRESH_EYES_2026-12-18.md` | Keep — findings page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/findings/TAP_TARGETS_AND_CONTRAST_2026-12-15.md` | Keep — findings page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/findings/TAP_TARGETS_AND_CONTRAST_PHONE_FRESH_EYES_2026-12-19.md` | Keep — findings page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/findings/TIMINGS_FRESH_EYES_2026-12-18.md` | Keep — findings page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/findings/TIMINGS_PAGE_1_FRESH_EYES_2026-12-18.md` | Keep — findings page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/findings/TIMINGS_RULE_FRESH_EYES_2026-12-18.md` | Keep — findings page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/findings/TWO_TABS.md` | Keep — findings page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/findings/USE_WORKSPACE_STORE_REFUSALS_FRESH_EYES_2026-12-18.md` | Keep — findings page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/findings/WEBKIT_SELECT_AND_VIEWPORT_2026-12-16.md` | Keep — findings page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/findings/WEIGHT_UNITS_ENTRY_1_FRESH_EYES_2026-12-18.md` | Keep — findings page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/findings/WINDOWS_INSTALLER_BUILD_AUDIT_FRESH_EYES_2026-12-18.md` | Keep — findings page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/findings/WINDOWS_INSTALLER_CODE_DEFECTS_FRESH_EYES_2026-12-18.md` | Keep — findings page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/findings/WINDOWS_INSTALLER_CODE_DEFECTS_RECHECK_FRESH_EYES_2026-12-19.md` | Keep — findings page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/findings/WINDOWS_INSTALLER_REBUILD_FRESH_EYES_2026-12-18.md` | Keep — findings page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/findings/WINDOWS_SHELL_UPDATER_1_FRESH_EYES_2026-12-18.md` | Keep — findings page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/findings/ZOOM_REFLOW_200_400_2026-12-17.md` | Keep — findings page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/findings/ZOOM_REFLOW_2026-12-15.md` | Keep — findings page; stays on A3-5 by the 2026-12-16 decision. |

#### `docs/agent/state/` — 434 pages

| Page | Where it should go |
| --- | --- |
| `docs/agent/state/BUDGET_DIRECTIONS.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/DATA_DICTIONARY_2026-12-16.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/DEVICE_CLOCK_AND_ZONE.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/EVANS_XPEDX_FORMAT.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/MEMORY_MAP.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/ONE_OWNER_STORE.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/RED_TESTS.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/TWO_TABS_FIX.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/app/admin/V4_ENGINE_SHAPE_SURVEY.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/a11y-names-2026-12-15.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/add-animal-focus-2026-12-17.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/admin-header-button-2026-12-15.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/admin-installer-builds-2026-12-17.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/admin-quick-add-1-2026-12-18.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/android-sign-in-return-2026-12-15.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/animal-record-walk-2026-12-15.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/audit-sweep-2026-12-14.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/audit-tail-2026-12-15.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/backup-banner-direction-2026-12-15.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/backup-binder-kinship-lookups.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/backup-branch-pruning-2026-12-17.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/backup-cold-store-export-2026-12-15.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/backup-destination-and-cold-store-2026-12-15.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/backup-restore-browser-walk-2026-12-19.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/bcs-old-scores-2026-12-15.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/bcs-schema-upgrade-2026-12-15.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/birth-date-select-all-2026-12-17.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/body-condition-two-scales-1-2026-12-15.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/breed-list-tab-order-2026-12-17.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/breed-variety-dash-blank-guide-2026-12-19.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/breeding-kindling-fixes-2026-12-15.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/breeding-tick-sheet.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/brief-variety-2026-12-15.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/browser-engines-firefox-webkit-2026-12-16.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/browser-libs-audit-size-and-c4-2026-12-15.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/buffy-team-pages-move-batch-4-2026-12-18.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/calendar-date-window-2026-12-15.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/calendar-empty-state-1-2026-12-18.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/calendar-import-apply.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/calendar-import-no-code.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/calendar-import-sample-guard.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/calendar-import-tasks.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/calendar-import-unprefixed.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/calendar-read-back.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/cheap-check-calendar-window-2026-12-16.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/ci-deploy-dedup-2026-12-18.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/ci-unit-test-baseline-backup-refusal-test-2026-12-15.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/ci-unit-test-baseline-hidden-boot-fixture-2026-12-15.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/clock-warning-words-2026-12-15.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/coverage-backlog-animalphotogallery-2026-12-18.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/coverage-backlog-backupstatus-2026-12-18.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/coverage-backlog-print-preview-modal-2026-12-18.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/coverage-backlog-speciesmigration-2026-12-18.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/coverage-backlog-sqliterowmappers-2026-12-18.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/coverage-backlog-sqliterowwriters-2026-12-18.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/coverage-backlog-syncandexports-2026-12-18.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/coverage-backlog-syncexportbuilders-2026-12-18.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/coverage-floors-2026-12-17.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/coverage-scoped-2026-12-18.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/coverage-sweep-3-m4-c1-2026-12-18.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/coverage-sweep-3-m4-c9-2026-12-18.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/coverage-sweep-3-m5-e1-2026-12-18.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/coverage-sweep-3-m5-e3-2026-12-18.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/coverage-sweep-3-m5-e4-2026-12-18.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/coverage-sweep-3-m5-e5-2026-12-18.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/coverage-sweep-3-m5-e6-2026-12-18.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/coverage-sweep-3-m6-f1-2026-12-18.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/coverage-sweep-3-m6-f2-2026-12-18.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/coverage-sweep-3-m6-f3-2026-12-18.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/coverage-sweep-3-m6-f4-2026-12-18.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/coverage-sweep-3-m6-f5-2026-12-18.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/coverage-sweep-3-m7-x1-2026-12-18.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/coverage-sweep-3-m7-x2-2026-12-18.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/coverage-sweep-3-m7-x3-2026-12-18.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/coverage-sweep-3-m7-x4-2026-12-18.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/coverage-sweep-3-m7-x5-2026-12-18.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/coverage-sweep-3-m8-a1-2026-12-18.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/coverage-sweep-3-m8-a2-2026-12-18.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/coverage-sweep-3-m8-a3-2026-12-18.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/coverage-sweep-3-m8-a4-2026-12-18.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/coverage-sweep-3-m8-a5-2026-12-18.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/coverage-sweep-3-m8-a6-2026-12-18.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/coverage-weak-spots-2026-12-17.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/crash-report-without-terminal-2026-12-18.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/crossbreed-hide-1.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/csv-date-window-2026-12-17.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/csv-review-one-button-2026-12-16.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/csv-review-one-button-fresh-eyes-2026-12-16.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/csv-review-one-button-live-2026-12-16.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/data-dictionary-2026-12-19.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/dd-restore-1-2026-12-16.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/decision-rows-close-open-2026-12-16.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/decision-rows-supersede-2026-12-15.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/delete-restore-fresh-eyes-2026-12-16.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/delete-words-tell-the-truth-2026-12-16.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/deploy-chunks-budget-1-2026-12-17.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/dev-preview-chunk-count-and-boot-gap-2026-12-15.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/device-capability-detector-one-chunk-2026-12-15.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/device-words-and-memo-2026-12-15.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/doc-claims-after-docs-move-2026-12-17.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/doc-index-check-2026-12-17.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/doc-index-rows-2026-12-17.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/docs-move-batch-1-2026-12-17.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/docs-move-batch-2-2026-12-17.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/docs-move-batch-3-2026-12-17.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/docs-only-ci-skip-2026-12-18.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/docs-stale-tag-pages-2026-12-15.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/docs-start-fast-2026-12-15.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/done-without-check-2026-12-16.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/durable-backup-now-1-2026-12-18.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/economics-tab-type-one-declaration-2026-12-15.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/empty-fails-2026-12-15.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/empty-states-and-errors-2026-12-18.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/entry-chunk-room-2026-12-14.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/explore-more-chooser-2026-12-15.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/exporter-filename-local-date.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/exporter-labels-match-files.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/f10-development-screen-write-port-signal-2026-12-17.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/f11-diagnostics-support-panel-port-signal-2026-12-17.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/f12-economics-ledger-save-port-signal-2026-12-17.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/f13-external-importer-parse-signal-2026-12-17.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/f14-external-importer-parse-signal-2026-12-17.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/f15-feed-ledger-write-port-signal-2026-12-17.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/f16-health-reference-port-signal-2026-12-17.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/f17-herd-registry-store-write-signal-2026-12-17.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/f19-prompts-manifest-port-signal-2026-12-17.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/f2-cloud-folder-sync-port-result-2026-12-17.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/f20-scheduler-gantt-save-port-signal-2026-12-17.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/f21-settings-sync-screen-write-port-signal-2026-12-18.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/f22-shows-screen-save-port-signal-2026-12-18.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/f23-species-dashboard-residuals-signal-2026-12-18.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/f24-species-dashboard-store-write-signal-2026-12-18.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/f25-suggestions-backlog-write-port-signal-2026-12-18.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/f26-suggestions-ideas-port-signal-2026-12-18.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/f3-animal-editor-save-port-signal-2026-12-17.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/f4-animal-photo-gallery-save-port-signal-2026-12-17.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/f5-breeding-screen-save-port-signal-2026-12-17.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/f6-components-screen-panels-port-signal-2026-12-17.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/f7-components-screen-residuals-port-signal-2026-12-17.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/f8-crash-boundary-state-signal-2026-12-17.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/f9-development-panels-quota-probe-signal-2026-12-17.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/factory-reset-everywhere.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/failed-branch-cleanup-2026-12-16.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/failed-branch-rescue-2026-12-16.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/failed-branch-unmerged-report-2026-12-17.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/findings-keep-homes-2026-12-18.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/findings-needs-2026-12-18.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/findings-reference-moves-2026-12-18.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/findings-retirement-landed-2026-12-18.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/findings-second-pass-1-2026-12-18.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/findings-second-pass-2-2026-12-18.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/findings-second-pass-3-2026-12-18.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/first-animal-doors-2026-12-15.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/first-run-holds-2026-12-15.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/first-screen-crowding-2026-12-15.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/fix-arba-reg-badge-wording-2026-12-16.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/fix-archived-animal-chores-2026-12-15.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/fix-archived-empty-2026-12-14.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/fix-backup-directions-2026-12-14.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/fix-csv-import-four-defects.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/fix-csv-roundtrip-1.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/fix-deploy-hidden-boot-fixture-2026-12-15.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/fix-empty-states-and-restore-door.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/fix-explore-more-2026-12-14.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/fix-f10-2-share-htm.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/fix-f10-3-settings-section-name.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/fix-f10-4-breed-default.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/fix-f10-5-pedigree-counts.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/fix-f10-6-doors-2026-12-14.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/fix-f10-7-import-counts.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/fix-finding-5-first-screens-2026-12-15.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/fix-first-animal-door-2026-12-15.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/fix-header-offline-1024-2026-12-15.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/fix-herd-photo-door.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/fix-hub-tabs-and-restore-focus.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/fix-ics-dialog-focus.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/fix-imp-622-2026-12-15.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/fix-import-counts-2026-12-14.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/fix-keeper-walk-settings-2026-12-15.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/fix-kindling-empty-and-backup-restored-status.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/fix-kit-double-count-2026-12-14.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/fix-offline-count-clean.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/fix-offline-net-1-2026-12-17.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/fix-offline-net-2-2026-12-17.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/fix-offline-net-3-2026-12-17.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/fix-offline-words-2026-12-14.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/fix-pedigree-order-2026-12-14.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/fix-pedigree-phone-fit-2026-12-14.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/fix-pedigree-walk-findings-2026-12-15.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/fix-reminder-copy-2026-12-15.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/fix-reports-roster-active-only-2026-12-16.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/fix-restore-prompt-marker-only-2026-12-15.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/fix-restore-prompt-stale-count.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/fix-sample-count-gap.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/fix-sample-data-affordance.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/fix-tasks-status-words-2026-12-15.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/fix-wire-append-ref-2026-12-14.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/fix-wizard-2026-12-14.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/flaky-2b-test-2026-12-16.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/getting-started-defaults-2026-12-15.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/google-calendar-download.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/h2-use-breeding-arms-2026-12-18.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/h5-species-data-actions-sample-purge-2026-12-18.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/help-doc-1-active-archived-retired-2026-12-18.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/help-doc-2-backups-restore-snapshots-2026-12-19.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/help-doc-3-weights-and-weigh-ins-2026-12-19.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/help-doc-4-breeding-and-kindling-2026-12-19.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/help-doc-5-litters-and-kits-2026-12-19.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/help-doc-6-tasks-and-master-task-list-2026-12-19.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/help-doc-7-care-journal-entries-2026-12-19.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/herd-add-above-list-2026-12-16.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/herd-age-filter-exclusive-2026-12-15.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/herd-breed-menu-nav-overlap-1-2026-12-18.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/herd-list-search-keystroke.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/herd-nobreed-filter-1-2026-12-18.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/herd-walk-2026-12-15.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/hidden-boot-eager-fixture.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/hide-cages-1.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/hide-growth-1.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/home-banner-calm-1-2026-12-18.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/home-content-order-1-2026-12-18.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/home-first-screen-2026-12-15.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/human-attention-register-rows-2026-12-17.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/idle-a10.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/idle-a6.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/idle-a7.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/import-file-name-cut-short-2026-12-15.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/import-file-name-live-2026-12-16.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/import-receipt-wording-2026-12-15.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/install-hint-android-fallback-2026-12-15.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/install-wording-2026-12-15.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/installed-app-names-free-pedigree-project-2026-12-18.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/installer-github-unreachable-msg-1-2026-12-18.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/job-10-delete-restore-counts-2026-12-16.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/job-12-counts-after-stress-2026-12-16.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/job-13-qr-handoff-2026-12-16.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/job-8-network-and-full-storage-2026-12-16.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/judge-notebook-default-door-2026-12-15.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/kb-refresh-2026-12-16.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/keeper-build-2026-12-14.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/keeper-chunk-budget-reuse-2026-12-18.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/keeper-walk-pedigree-2026-12-15.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/keyboard-lower-field-2026-12-17.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/keyboard-skip-and-escape-2026-12-15.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/landing-backlog-2026-12-14.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/landing-idle-docs.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/landing-next-three-2026-12-14.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/landing-timing-2026-12-18.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/landing-tonight-2026-12-14.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/legacy-v4-backup-fixture-2026-12-15.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/lesson-10-restored-2026-12-17.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/lesson8-and-jogger-kim-rules-2026-12-18.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/lessons-enforced-2026-12-16.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/m3-h3-startup-hydration-2026-12-18.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/m4-c2-lost-and-found-page-2026-12-18.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/m4-c4-judge-assignment-modal-2026-12-18.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/m4-c5-hub-imports-panel-2026-12-18.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/m4-c7-species-pulse-strip-2026-12-18.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/m4-c8-animal-editor-genetics-section-2026-12-18.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/m5-e2-browser-storage-adapters-2026-12-18.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/main-deploy-domain-scan-2026-12-18.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/manual-offline-five-network-paths.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/merge-train-additive-readme-rows-2026-12-17.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/merge-train-timing-2026-12-18.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/messy-1-4-6-fresh-eyes-2026-12-16.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/messy-1-6-followup-2026-12-16.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/messy-2-3-fresh-eyes-2026-12-16.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/messy-2-3-live-preview-2026-12-16.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/messy-3-calendar-entries-2026-12-16.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/messy-4-timed-calendar-entry-2026-12-16.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/messy-5-fresh-eyes-2026-12-16.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/messy-5-live-preview-2026-12-16.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/messy-5-sex-warning-2026-12-16.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/messy-6-impossible-calendar-date-2026-12-16.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/messy-data-1-4-6-2026-12-16.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/messy-fix-check-2026-12-16.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/messy-fixes-live-preview-2026-12-16.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/misc-bridge-2026-12-16.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/misc-bridge-doc-2026-12-15.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/mutt-breeds-top-1-2026-12-19.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/narrow-width-dense-screens-2026-12-19.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/nav-controls-audit-2026-12-15.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/network-back-after-queue-cloud-walk-2026-12-17.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/network-cut-mid-save-2026-12-17.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/network-gain-loss-1-2026-12-17.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/network-gain-loss-1-h-2026-12-18.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/network-gain-loss-1-i-2026-12-18.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/network-gain-loss-1-j-2026-12-18.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/network-gain-loss-1-k-2026-12-18.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/network-gain-loss-1-l-2026-12-18.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/network-gain-loss-1-m-2026-12-18.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/network-gain-loss-1-nx-2026-12-19.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/network-gain-loss-1-r-2026-12-18.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/network-gain-loss-1-s-t-2026-12-19.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/network-gain-loss-1-u-v-2026-12-19.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/network-gain-loss-1-wy-2026-12-19.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/new-guidance-pages-wired-2026-12-18.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/new-user-onboarding-tidy-1-2026-12-18.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/nightly-upkeep-2026-12-16.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/notice-header-2026-12-15.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/offline-cold-boot-2026-12-17.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/offline-net-4-2026-12-17.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/offline-outbox-drain-or-stop-decision-2026-12-17.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/offline-switch-build-update-2026-12-17.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/offline-switch-network-log-2026-12-17.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/offline-switch-stops-updates-decision-2026-12-17.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/offload-candidates-2026-12-17.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/old-backup-and-other-product-files-2026-12-18.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/one-animal-among-2000-2026-12-16.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/one-record-among-thousands-2026-12-18.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/one-record-end-to-end-2026-12-18.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/one-thing-two-names-2026-12-16.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/one-thing-two-names-2026-12-18.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/open-filter-and-calendar-picker-2026-12-16.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/orphan-docs-retired-cards-2026-12-17.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/owner-register-digest-2026-12-17.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/pedigree-htm-reader-remove-2026-12-15.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/per-assistant-memory-tasks-2026-12-17.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/plan-freshness-commands.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/plan-reconcile-after-tag-tidy-2026-12-19.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/plan-reconcile-network-windows-2026-12-19.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/plan-reconcile-v4-barrel-2026-12-19.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/plan-staleness-2026-12-15.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/pre-birth-date-doors-2026-12-19.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/precache-count-132-2026-12-15.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/proof-screenshots-audit-2026-12-16.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/prove-imp-622-2026-12-15.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/quarantine-branch-pile-2026-12-16.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/queue-retrigger-on-online-2026-12-17.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/queue-stuck-1-8-outcome-2026-12-17.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/readiness-base-audit-2026-12-15.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/readiness-consistency-2026-12-16.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/reading-cycle-built-2026-12-19.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/reading-cycle-decision-row-2026-12-19.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/reading-cycle-walkthrough-2026-12-19.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/recurring-job-offload-design-2026-12-19.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/recurring-job-offload-monitor-2026-12-19.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/red-deploy-suite-2026-12-15-b.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/red-main-animal-editor-tests-2026-12-19.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/red-main-release-readiness-2026-12-18.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/red-main-rule-duplication-sweep-parity.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/red-main-service-worker-growth-2026-12-15.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/red-main-seven-tests.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/red-main-share-and-growth-2026-12-15.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/red-main-unit-suite-2026-12-18.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/red-main-wire-proof-2026-12-15.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/reflow-red-2026-12-16.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/refuse-old-and-foreign-backups-2026-12-19.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/release-walk-2026-12-14.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/release-walk-at-tip-2026-12-15.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/release-walk-at-tip-2026-12-16.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/reports-economics-walk-2026-12-15.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/restore-drop-list-long-1-2026-12-19.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/restore-preview-shows-and-named-drops-2026-12-15.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/row-fix-2026-12-14.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/row-fix-b-2026-12-14.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/row-fix-c-2026-12-14.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/row-fix-d-2026-12-14.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/row-fix-e-2026-12-14.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/row-fix-f-2026-12-14.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/row-fix-g-2026-12-14.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/row-fix-h-2026-12-14.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/row-fix-i-2026-12-15.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/rule-named-pages-2026-12-17.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/s1b-web-sqlite-adapter-internals-2026-12-17.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/s2b-opfs-namespace-rescue-2026-12-17.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/s4b-sqlite-idb-persistence-dumps-2026-12-17.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/s5b-crash-log-store-internals-2026-12-17.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/s6b-local-sync-folder-handles-internals-2026-12-17.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/s7c-cloud-app-folder-sync-refusals-2026-12-18.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/s8b-vet-docs-folder-internals-2026-12-18.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/sample-parent-reminder-1-2026-12-19.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/sample-remove-proof-2026-12-15.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/sample-row-counts.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/sandbox-portable-exe-leak-1-2026-12-18.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/save-fix-2026-12-15.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/scanner-pretag-1-2026-12-18.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/scratch-todo-and-idle-pages-2026-12-16.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/settings-erase-all-position-1-2026-12-18.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/settings-sticky-save-and-calendar-words-2026-12-17.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/share-card-qr-words-2026-12-16.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/shared-page-gaps-2026-12-16.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/shared-working-rules-2026-12-16.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/shows-awards-legs-fixes-2026-12-15.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/simulate-errors-1-2026-12-19.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/spaghetti-w3-copied-prop-shapes.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/app/admin/spaghetti-w6-coat-explorer-allele-options.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/species-age-bounds-1-2026-12-19.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/staging-repo-rename-2026-12-17.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/stale-proof-flags-2026-12-16.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/standing-check-costs-2026-12-16.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/start-page-recheck-2026-12-17.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/stock-sheet-12.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/storage-stress-edge-cap.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/storage-stress-u4-walk-2026-12-15.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/stress-marked-count-mixup-1-2026-12-18.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/tab-close-mid-write-2026-12-19.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/tab-close-windows-web-half-2026-12-19.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/tag-at-a-glance-2026-12-16.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/tag-gates-at-tip-2026-12-16.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/tag-readiness-size-reading-2026-12-16.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/tag-readiness-tip-refresh-2026-12-16.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/tag-readiness-truth-2026-12-15.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/tap-and-contrast-phone-2026-12-18.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/timings-page-1-2026-12-18.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/two-device-handoff-2026-12-19.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/two-tab-2026-12-14.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/two-tab-photos-2026-12-14.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/two-tab-real-windows-2026-12-15.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/two-tabs-at-tip-2026-12-15.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/unexplained-controls-2026-12-15.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/unreachable-u5-2026-12-15.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/untrack-build-debris-2026-12-15.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/update-check-offline-words-2026-12-16.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/update-check-stale-2026-12-15.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/use-workspace-store-refusals-2026-12-18.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/v3-bar-reproof-2026-12-15.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/variety-list-keyboard-jump-2026-12-17.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/wake-card-2026-12-15.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/walk-rows-2-and-4-at-tip-2026-12-15.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/weekly-doc-sweep-2026-12-17.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/weight-units-entry-1-2026-12-18.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/welcome-back-2026-12-15.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/windows-installer-build-2026-12-15.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/windows-installer-code-defects-2026-12-18.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/windows-installer-empty-tauri-config-2026-12-19.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/windows-installer-icon-1-2026-12-19.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/windows-installer-phase-1-2026-12-15.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/windows-installer-rebuild-2026-12-18.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/windows-portable-double-zip-2026-12-18.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/windows-shell-phase-1-2026-12-17.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/wire-number-base-and-direction.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/wool-hide-1.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |
| `docs/agent/state/wording-two-jobs.md` | Keep — state page; stays on A3-5 by the 2026-12-16 decision. |


### Checks run

See the wire entry on `docs/agent/team/wire/bo.md` and the landing report for the final check
results on this page. The page changed only this page, one row in each README and the `bo` wire
entry; no page was moved, deleted or rewired.
