SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Findings retirement landed — 2026-12-18

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

Casey's findings retirement sweep (`AskKim/staging`, `staging/findings-retirement-sweep-2026-12-18/REPORT.md`) and the three second-pass pages confirmed 160 findings files as done (RETIRE) or carried elsewhere (CARRIED). This landing removes 151 of them. The other 9 stay in place because `src/domain/humanAttentionRegister.ts` still cites each one as an evidence file, so removing one would break `verify:human-register`. The list of those 9 is below with the owner-register row that cites each one.

No deleted findings file was edited before deletion, no source or test file was changed, no screenshot was touched, and no third-party fact in a carrier was rewritten. The 7 REFERENCE findings files stay where they are for a separate move job. All KEEP, NEEDS and later unjudged findings files stay in place, but 5 of them were edited in place by the inbound-link sweep (3 KEEP, 1 NEEDS, 1 post-sweep), as was one skipped file; each edit replaces a link to a deleted file with plain text naming the carrier. For every deleted file, its row was removed from `docs/README.md` and `docs/agent/README.md`, and each inbound Markdown link was changed to plain text naming the carrier or the carrier page. The 9 skipped files keep their rows and links because they are still present.

| Count | Number |
| --- | ---: |
| Confirmed by the sweep and second pass | 160 |
| Sweep RETIRE and CARRIED (130 + 17) | 147 |
| Second-pass RETIRE and CARRIED (batch 1 = 3, batch 2 = 7, batch 3 = 3) | 13 |
| Deleted and their README rows removed | 151 |
| Confirmed files skipped and left in place (register evidence) | 9 |
| REFERENCE files left in place (separate move job) | 7 |
| Findings Markdown files left on main after this landing (`397263987`) | 58 |

The 58 are 49 judged-kept (28 KEEP + 5 NEEDS + 7 REFERENCE + 9 skipped) + 9 post-sweep, plus 75 screenshot PNGs in 3 folders. An earlier count of 59 came from `ls docs/agent/findings`, which counted the 3 screenshot folders as files. `HOME_CONTENT_ORDER_1_2026-12-18.md` landed later (`0abbd824b`, included in `0a8749e7d`), and the separate REFERENCE move (`cdffc3346`, follow-up `75f022e4f`) moved the 7 REFERENCE files to `docs/agent/state/`; fresh main had 52 findings Markdown files at `629ddbf38` (42 judged-kept + 10 post-sweep), and has 57 at this fix read on `02547f6cb` (42 judged-kept + 15 post-sweep).

### Checks on fresh `origin/main` `f54f1cbd9`

- Every one of the 160 confirmed files still existed on fresh main before deletion.
- Every fixed/landed commit hash named in the 151 deleted pages that is a fix commit is an ancestor of `origin/main`. The only non-ancestor hashes are recorded `failed-*` branch or pull-request tips inside 8 of the deleted pages, which the pages record as history.
- Every CARRIED carrier still exists on fresh main: the named state pages, plans (`workorder-network-gain-loss-1.yaml`, `workorder-after-tag-tidy.yaml`, `workorder-windows-installer.yaml`, `handoff-v4-engine-extraction.yaml`), `docs/decisions/decisions.json` rows and owner-register rows.
- `npm run audit:docs -- --check`, `npm run verify:agent-doc-links`, `npm run verify:gates` and `git diff --check` PASS on the final tree.

### Skipped and left in place because `humanAttentionRegister.ts` still cites them (9)

| Findings file | Register row(s) that cite it |
| --- | --- |
| `KEEPER_WALK_REPORTS_ECONOMICS_2026-12-15.md` | decision-reports-catalogue-hidden-modules, decision-reports-ledger-project-book-field, decision-reports-mileage-export-error-presentation, decision-reports-processed-harvest-scheduled-date, decision-reports-hub-card-hidden-module-naming, decision-reports-empty-copy, decision-reports-projects-tab-youth-wording (lines 656–784) |
| `KEEPER_WALK_SHOWS_AWARDS_AND_LEGS_2026-12-15.md` | decision-shows-delete-confirm, decision-shows-legs-count-rule, decision-shows-gc-eligibility-and-copy, decision-shows-elegs-door-and-certificate-entry, shows and decision-shows-identity-field-placement (lines 435–511) |
| `DOCS_MOVE_INVENTORY_2026-12-17.md` | decision-misc-staging-folders (lines 823, 827) |
| `IPHONE_UPDATE_PAGE_NOT_FOUND_2026-12-17.md` | decision-install-budget-room (line 342) |
| `QR_HANDOFF_2026-12-16.md` | decision-qr-module-scope (line 802) |
| `NETWORK_BACK_AFTER_QUEUE_CLOUD_WALK_2026-12-17.md` | decision-offline-outbox-drain-or-stop (lines 870, 874) |
| `OFFLINE_SWITCH_BUILD_UPDATE_2026-12-17.md` | decision-offline-switch-stops-updates (lines 891, 895) |
| `KEEPER_WALK_HERD_2026-12-15.md` | decision-herd-bulk-delete-honesty, decision-herd-archive-restore-controls, decision-herd-for-sale-control-owner, decision-herd-blank-sort-and-row-format, decision-herd-virtual-window-footer, decision-herd-search-copy and decision-herd-backup-alert-above-list (lines 543–639) |
| `CALENDAR_BRED_DUE_2026-12-17.md` | device-calendar-final-check (line 1146) |

### REFERENCE files left in place (7)

These are living reference pages, not findings reports. They were not deleted at this landing. The separate move job (`cdffc3346`, follow-up `75f022e4f`) has since moved all 7 to `docs/agent/state/`.

- `EVANS_XPEDX_FORMAT.md`
- `ONE_OWNER_STORE.md`
- `DEVICE_CLOCK_AND_ZONE.md`
- `DATA_DICTIONARY_2026-12-16.md`
- `MEMORY_MAP.md`
- `SITE_FIELD_GUIDE.md`
- `V4_ENGINE_SHAPE_SURVEY.md`

State page fields:

- **Chat and plan:** Freebuff `freebuff/5aef3b0d2bf27b75b94672dd`; no plan claimed.
- **Done:** 151 files deleted, 307 README rows removed, 98 inbound links changed to plain text naming the carrier, this page added.
- **In flight:** nothing.
- **Waits on:** nobody for this landing; the 9 skipped files wait on their owner-register rows and the 7 REFERENCE files wait on their separate move job.
- **Files touched:** this page, `docs/README.md`, `docs/agent/README.md`, 72 other Markdown pages whose inbound links pointed at a deleted file, `docs/plans/workorder-network-gain-loss-1.yaml`, `docs/decisions/decisions.json`, `docs/agent/team/wire/chats.md` (the landing wire entry), and the 151 deleted findings files. Five kept findings pages and one skipped findings page were among the 72 link-edited pages.
- **Next exact step:** move the 7 REFERENCE files in their separate job, or take the 28 KEEP files named on the second-pass pages when the owner picks a carrier.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Fresh `origin/main` `f54f1cbd9` on 2026-12-18. The confirmed list is the 130 RETIRE plus 17 CARRIED names in the sweep report plus 13 second-pass RETIRE/CARRIED names from `docs/agent/state/findings-second-pass-1-2026-12-18.md`, `findings-second-pass-2-2026-12-18.md` and `findings-second-pass-3-2026-12-18.md`. The 5 NEEDS files (`docs/agent/state/findings-needs-2026-12-18.md`), the 28 KEEP files and the 9 findings files added after the sweep were not judged by this job and were not deleted or moved. They were not untouched: the inbound-link sweep edited 5 of them in place — KEEP `KEEPER_WALK_ANIMAL_RECORD_2026-12-15.md`, `KEEPER_WALK_BACKUP_RESTORE_COLD_STORE_2026-12-15.md` and `KEEPER_WALK_IMPORT_EXPORT_FLOWS_2026-12-14.md`; NEEDS `ADMIN_QUICK_ADD_1_WALK_2026-12-18.md`; post-sweep `NETWORK_BACK_AFTER_QUEUE_CLOUD_WALK_FRESH_EYES_2026-12-18.md` — and the skipped `NETWORK_BACK_AFTER_QUEUE_CLOUD_WALK_2026-12-17.md` had the same fix. Each edit only replaced a link to a deleted findings file with plain text naming the carrier (see **README and links** below). At the landing there were 9 post-sweep files; the 10th, `HOME_CONTENT_ORDER_1_2026-12-18.md`, landed later in `0abbd824b`. The separate REFERENCE move (`cdffc3346`) moved the 7 REFERENCE files to `docs/agent/state/`, so fresh main had 52 findings Markdown files at `629ddbf38` and has 57 at this fix read on `02547f6cb`.

**Register guard.** The 9 skipped files each appear in an `evidence.path` in `src/domain/humanAttentionRegister.ts`. `verify:human-register` fails when an evidence path is gone, so those files stay. The register was not edited.

**README and links.** Removed 156 lines from `docs/README.md` (145 table rows and 11 findings bullet rows covering 150 files) and 151 table rows from `docs/agent/README.md`; one secondary link in `docs/README.md` was changed to plain text. Replaced 97 inbound Markdown links across 72 other Markdown pages (state pages, the three second-pass pages were not touched, remaining findings pages, `TAG_READINESS_2026-12-14.md`, `V3_TAG.md`, `team/LANDED.md` and `AskKim/buffy` `fixtures/import-samples/messy-2026-12-16/README.md`) with plain text naming the carrier or the carrier page. An automated scan found 0 Markdown links left pointing at a deleted findings file. Two gates then found stale carrier pointers to deleted pages: plan row 12 of `docs/plans/workorder-network-gain-loss-1.yaml` now names the carrier state page `docs/agent/state/network-gain-loss-1-2026-12-17.md`, and decision `2026-12-12-sample-legs-predate-the-show-record` now points `where` at `src/domain/sampleData.ts`; the `why` text of the breed-alias decision names the retired findings page and the carrier state page `docs/agent/state/fix-f10-4-breed-default.md`. No fact in those carriers was changed.

### Deleted files (151)

**2026-12-14 (1)**

`KEEPER_WALK_SETUP_AND_FIRST_ANIMAL_2026-12-14.md`

**2026-12-15 (14)**

`ABOUT_PANEL_PLAIN_WORDS_2026-12-15.md`, `ADD_ANIMAL_TAB_ORDER_2026-12-15.md`, `ANIMAL_FIELDS_WITH_NO_SCREEN_2026-12-15.md`, `EVANS_NAMING_2026-12-15.md`, `HIDDEN_MODULE_SURFACE_SWEEP_2026-12-15.md`, `INSTALL_HINT_WORDING_OPTIONS_2026-12-15.md`, `KEEPER_WALK_PEDIGREE_2026-12-15.md`, `KEEPER_WALK_TASKS_AND_REMINDERS_2026-12-15.md`, `NOTICE_HEADER_SWEEP_2026-12-15.md`, `PLAN_STALENESS_2026-12-15.md`, `STORAGE_STRESS_DETONATE_WHAT_IT_PROVES_2026-12-15.md`, `STORAGE_WRITTEN_VS_HELD_2026-12-15.md`, `WINDOWS_SHELL_FRESH_EYES_2026-12-15.md`, `empty-workspace-screens-2026-12-15.md`

**2026-12-16 (29)**

`ASK_FRESH_EYES_2026-12-16.md`, `ASSISTANT_ROUND_FRESH_EYES_2026-12-16.md`, `BROWSER_EVIDENCE_FRESH_EYES_2026-12-16.md`, `CHANNEL_FRESH_EYES_2026-12-16.md`, `COUNTS_AFTER_STRESS_2026-12-16.md`, `CSV_IMPORT_REVIEW_WORDING_2026-12-16.md`, `DAILY_MODEL_LIMIT_2026-12-16.md`, `DELETE_RESTORE_WHOLE_2026-12-16.md`, `DOC_IMAGE_REFS_2026-12-16.md`, `DONE_WITHOUT_CHECK_2026-12-16.md`, `FAILED_BRANCH_RESCUE_2026-12-16.md`, `HOUSEKEEPING_FRESH_EYES_2026-12-16.md`, `JOB_10_DELETE_RESTORE_COUNTS_2026-12-16.md`, `JOB_8_NETWORK_AND_FULL_STORAGE_2026-12-16.md`, `LANDING_FRESH_EYES_2026-12-16.md`, `MEASURING_FRESH_EYES_2026-12-16.md`, `MEMORY_AND_JUDGEMENT_FRESH_EYES_2026-12-16.md`, `MEMORY_JOGGER_TRUTH_2026-12-16.md`, `MESSY-5-WORDING-OPTIONS_2026-12-16.md`, `MESSY_DATA_2026-12-16.md`, `MODULE_SEAMS_2026-12-16.md`, `NIGHTLY_UPKEEP_FRESH_EYES_2026-12-16.md`, `ONE_ANIMAL_AMONG_2000_2026-12-16.md`, `PLAN_LIFECYCLE_FRESH_EYES_2026-12-16.md`, `QUARANTINE_BRANCH_PILE_2026-12-16.md`, `START_PAGE_FRESH_EYES_2026-12-16.md`, `TEAM_README_FRESH_EYES_2026-12-16.md`, `WIRE_HOWTO_FRESH_EYES_2026-12-16.md`, `WORKING_TOGETHER_FRESH_EYES_2026-12-16.md`

**2026-12-17 (88)**

`ADMIN_INSTALLER_BUILDS_FRESH_EYES_2026-12-17.md`, `AGENT_READING_MAP_FRESH_EYES_2026-12-17.md`, `AI_STUDIO_FAST_BOOT_FRESH_EYES_2026-12-17.md`, `ALPHA_3_RELEASE_READINESS_FRESH_EYES_2026-12-17.md`, `APP_OPEN_THREE_DAYS_MEMORY_2026-12-17.md`, `ARCHITECTURE_PASS_FRESH_EYES_2026-12-17.md`, `AT_REAL_SIZE_5000_ANIMALS_5000_PHOTOS_2026-12-17.md`, `BACKUP_DURING_STRESS_RUN_2026-12-17.md`, `BRIEF_VARIETY_FRESH_EYES_2026-12-17.md`, `BUDGET_DIRECTIONS_FRESH_EYES_2026-12-17.md`, `CALENDAR_IMPORT_SAMPLE_GUARD_FRESH_EYES_2026-12-17.md`, `COVERAGE_FLOORS_2026-12-17.md`, `COVERAGE_FRESH_EYES_2026-12-17.md`, `DATABASE_MIGRATION_KILL_2026-12-17.md`, `DEPLOY_CHUNKS_BUDGET_1_FRESH_EYES_2026-12-17.md`, `DOCS_MOVE_BATCH_3_FRESH_EYES_2026-12-17.md`, `DOC_CLAIMS_AFTER_DOCS_MOVE_FRESH_EYES_2026-12-17.md`, `DOC_CLAIMS_FRESH_EYES_2026-12-17.md`, `DOC_INDEX_CHECK_STATE_FRESH_EYES_2026-12-17.md`, `DOC_INDEX_ROWS_FRESH_EYES_2026-12-17.md`, `ENGINE_DIGEST_FRESH_EYES_2026-12-17.md`, `ENGINE_REPO_SETUP_FRESH_EYES_2026-12-17.md`, `FAILED_BRANCH_CLEANUP_FRESH_EYES_2026-12-17.md`, `FAILED_BRANCH_UNMERGED_REPORT_FRESH_EYES_2026-12-17.md`, `FIRE_DRILL_BACKUP_WIPE_RESTORE_2026-12-17.md`, `FIX_REMINDER_COPY_FRESH_EYES_2026-12-17.md`, `FIX_TASKS_STATUS_WORDS_FRESH_EYES_2026-12-17.md`, `FRIEND_READY_FLOOR_FRESH_EYES_2026-12-17.md`, `FRIEND_TEST_KIT_FRESH_EYES_2026-12-17.md`, `FULL_SWEEP_RUNBOOK_FRESH_EYES_2026-12-17.md`, `GOOGLE_CALENDAR_DOWNLOAD_FRESH_EYES_2026-12-17.md`, `HERD_WALK_FRESH_EYES_2026-12-17.md`, `HIDE_MODULE_FRESH_EYES_2026-12-17.md`, `IDLE_WORK_FRESH_EYES_2026-12-17.md`, `IMPORT_FILE_NAME_LIVE_FRESH_EYES_2026-12-17.md`, `IOS_STORAGE_ROUTING_FRESH_EYES_2026-12-17.md`, `KB_REFRESH_FRESH_EYES_2026-12-17.md`, `LEGACY_V4_BACKUP_FIXTURE_FRESH_EYES_2026-12-17.md`, `LIVE_HOSTING_AND_TOPOLOGY_FRESH_EYES_2026-12-17.md`, `MISC_BRIDGE_FRESH_EYES_2026-12-17.md`, `MODULES_AND_OVERLAPS_FRESH_EYES_2026-12-17.md`, `MODULE_FIELD_HOMES_FRESH_EYES_2026-12-17.md`, `MODULE_KEEP_OFF_FRESH_EYES_2026-12-17.md`, `NETWORK_BACK_AFTER_QUEUE_2026-12-17.md`, `NETWORK_CUT_MID_SAVE_2026-12-17.md`, `NETWORK_EDGE_CASES_2026-12-17.md`, `NETWORK_GAIN_LOSS_2026-12-17.md`, `OFFLINE_COLD_BOOT_2026-12-17.md`, `OFFLINE_DEEP_LINKS_FRESH_EYES_2026-12-17.md`, `OFFLINE_KEEPER_DAY_2026-12-17.md`, `OFFLINE_SWITCH_NETWORK_LOG_2026-12-17.md`, `OFFLINE_SWITCH_NETWORK_REQUESTS_2026-12-17.md`, `OFFLINE_SWITCH_UPDATE_2026-12-17.md`, `OFFLOAD_CANDIDATES_2026-12-17.md`, `OFF_HOURS_FRESH_EYES_2026-12-17.md`, `OLD_DEVICE_AND_BROWSER_FLOOR_FRESH_EYES_2026-12-17.md`, `OWNERSHIP_FRESH_EYES_2026-12-17.md`, `OWNER_REGISTER_DIGEST_FRESH_EYES_2026-12-17.md`, `PEDIGREE_EXPRESS_PLAN_FRESH_EYES_2026-12-17.md`, `PEDIGREE_FROM_BACKUP_FRESH_EYES_2026-12-17.md`, `PLATFORM_RULES_FINDINGS_FRESH_EYES_2026-12-17.md`, `PLATFORM_SHELLS_FRESH_EYES_2026-12-17.md`, `RECAP_FRESH_EYES_2026-12-17.md`, `RECAP_TEMPLATE_FRESH_EYES_2026-12-17.md`, `RED_TESTS_FRESH_EYES_2026-12-17.md`, `REFACTOR_PLAN_WORKSPACE_STORE_FRESH_EYES_2026-12-17.md`, `REMAINING_WORK_FRESH_EYES_2026-12-17.md`, `RULE_DETAILS_FRESH_EYES_2026-12-17.md`, `SCREENSHOT_CLEANUP_FRESH_EYES_2026-12-17.md`, `SETTINGS_STICKY_SAVE_AND_CALENDAR_WORDS_FRESH_EYES_2026-12-17.md`, `SHAPES_AND_WORDS_FRESH_EYES_2026-12-17.md`, `SILENT_CATCH_REASONS_FRESH_EYES_2026-12-17.md`, `START_AS_A_NEW_ASSISTANT_FRESH_EYES_2026-12-17.md`, `START_FAST_FRESH_EYES_2026-12-17.md`, `START_HERE_FRESH_EYES_2026-12-17.md`, `STATE_OF_PLAY_FRESH_EYES_2026-12-17.md`, `STATE_PAGES_FRESH_EYES_2026-12-17.md`, `STORAGE_STRESS_REAL_LITTER_SAFETY_2026-12-17.md`, `SWEEP_RULED_OUT_AND_PHASES_FRESH_EYES_2026-12-17.md`, `TEAM_DECISIONS_FRESH_EYES_2026-12-17.md`, `TWO_TABS_FIX_FRESH_EYES_2026-12-17.md`, `UNTESTED_AREA_BACKUP_WORKER_2026-12-17.md`, `UPDATE_A16_FOLLOWUP_2026-12-17.md`, `WAKE_CARDS_FRESH_EYES_2026-12-17.md`, `WEEKLY_DOC_SWEEP_FRESH_EYES_2026-12-17.md`, `WHAT_AN_ASSISTANT_CAN_DO_FRESH_EYES_2026-12-17.md`, `WORKER_UPDATE_FRESH_EYES_2026-12-17.md`, `WORK_ORDER_PROTOCOL_FRESH_EYES_2026-12-17.md`

**2026-12-18 (10)**

`ADMIN_QUICK_ADD_1_2026-12-18.md`, `HERD_NOBREED_FILTER_1_2026-12-18.md`, `HOME_BANNER_CALM_1_2026-12-18.md`, `INSTALLER_GITHUB_UNREACHABLE_MSG_1_2026-12-18.md`, `NETWORK_FRESH_EYES_2026-12-18.md`, `NEW_USER_ONBOARDING_TIDY_1_2026-12-18.md`, `SCANNER_PRETAG_1_2026-12-18.md`, `STRESS_MARKED_COUNT_MIXUP_1_2026-12-18.md`, `UNREACHABLE_U5_FRESH_EYES_2026-12-18.md`, `WEIGHT_UNITS_ENTRY_1_FINDING_2026-12-18.md`

**undated (9)**

`BREED_SPELLING_F10-4.md`, `CSV_IMPORT_EDGE_CASES.md`, `DURABILITY_KILL_POINTS.md`, `IMPORT_RECEIPT_WORDS.md`, `RESTORE_ONTO_A_WORKSPACE.md`, `SAMPLE_DATA_AUDIT.md`, `SAVE_FAILURE_VISIBILITY.md`, `STALE_RECORD_COUNT_PROMPT.md`, `STORAGE_CLEARED_DIALOG.md`
