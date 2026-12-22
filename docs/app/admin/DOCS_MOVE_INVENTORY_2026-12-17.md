SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Docs move inventory — 2026-12-17

**Last-Edited Timestamp:** 2026-12-17
**Job:** DOCS-MOVE-INVENTORY-2026-12-17
**Branch:** `freebuff/7f8938aa5da4c86af0f14068`
**Base:** fresh `origin/main` `ba86a12ef` (2026-12-17)
**State:** inventory only. No file was moved, deleted or rewired.

## PART 1 — FOR HUMANS

### The rule this inventory uses

`AskKim/buffy` `agent/WORKING_TOGETHER.md` rule 8 says: "A file stays on dev only if the app's build, a
check, or a poll needs it there. Everything else that is team material — living docs, ideas, audits
and prose — belongs in `AskKim/buffy`." `docs/agent/MEMORY_JOGGER.md` (since moved to `AskKim/buffy`) repeats it for every poll.

The decision ledger holds three 2026-12-16 rows:

- `2026-12-16-dev-repo-keeps-only-what-the-build-check-or-poll-reads`
- `2026-12-16-team-prose-in-buffy-wire-and-ask-move-later`
- `2026-12-16-live-repo-fetches-recent-assistant-files`

The second row says rules, findings, decisions, state pages, the wire and ask files, the memory
jogger and the start page stay in `AskKim/A3-5`. It also says the wire and ask move to buffy later,
after the current rebuild settles. That later move is not part of this list.

`AskKim/buffy` `agent/team/MISC_BRIDGE.md` says `AskKim/buffy` is the public home for living,
non-load-bearing docs, ideas, agent working docs and audit reports.

**Not candidates (stay by rule):** `docs/agent/rules/`, `docs/agent/findings/` (including the
`KEEPER_WALK_*` and `JOB_*` walk findings), `docs/agent/state/`, `docs/decisions/`, the wire and ask
folders and wake cards, `docs/agent/MEMORY_JOGGER.md` (since moved to `AskKim/buffy`), and the start pages
`AskKim/buffy` `agent/START_FAST.md` and `AskKim/buffy` `agent/START_AS_A_NEW_ASSISTANT.md`.

**Check-read docs outside this list stay:** `docs/knowledge/` (`verify:knowledge-base`),
`docs/agent/platforms/` (`regen-agent-config`, `verify-agent-config`),
`docs/contracts/store-contract.md` (`verify:contract-changelog`),
`docs/agent/known-red-tests.json` (CI and `verify:test-baseline`),
`docs/preflight-state.json` (release workflow and preflight), and `docs/plans/*.yaml`
(`verify:plans`, `verify-plan-freshness`, `remaining-work`). Product docs under `docs/specs/` and the
docs root are not team prose or walk/audit reports; no check reads the specs, and I left them for a
separate call if Kim wants them in a later batch.

Every `docs/` page is also named in `docs/README.md`, which `audit:docs -- --check` requires for a
page in the tree. Any move removes that row and rewires the pointers named below.

### Calls at a glance

Each row gives the path, what the file is, what names it, and the call. For Misc rows, STAY would
mean leave the file in `AskKim/Misc`; the staging shelf is not dev.

#### Batch 1 — Team prose worth moving

| Path | What it is | Named by | Call |
| --- | --- | --- | --- |
| `docs/agent/team/CROSS_TALK_FINDINGS.md` | Defect list for the shared team system (not the app). | `team/README.md`, `START_AS_A_NEW_ASSISTANT.md`, `docs/README.md`; no check reads it. | MOVE |
| `docs/agent/team/RECAP_TEMPLATE.md` | The Recap shape and nine-section template. | `rules/RECAP.md`, `START_FAST.md`, `START_AS_A_NEW_ASSISTANT.md`, `team/README.md`, `docs/README.md`. Rule 8 says the shared copy lives in `AskKim/buffy` at `agent/RECAP_TEMPLATE.md`; the fresh-eyes read of `WORKING_TOGETHER.md` also names the copy still here as a mismatch. | MOVE (rewire to the buffy copy) |
| `docs/agent/HELP_DOC_MEANINGS.md` | Kim's 2026-12-15 meanings for help and copy words (Archive, Retired, marks, Sold, cold store). | `findings/LOW_END_ONBOARDING_2026-12-15.md`, `findings/MODULE_SEAMS_2026-12-16.md`, `findings/NEW_KEEPER_FIRST_TEN_MINUTES_2026-12-17.md`, `docs/README.md`; no check reads it. | MOVE |

#### Batch 2 — Old walk and audit reports (moved to `AskKim/buffy` `audits/`)

| Path | What it is | Named by | Call |
| --- | --- | --- | --- |
| `AskKim/buffy` `audits/AUDIT_SWEEP_2026-12-14.md` | 2026-12-14 audit sweep of every open row. | `docs/README.md`, `docs/agent/README.md`, `TAG_READINESS_2026-12-14.md`, state pages. | MOVED |
| `AskKim/buffy` `audits/DELETE_RESTORE_COUNTS_2026-12-14.md` | 2026-12-14 delete/restore count walk. | `docs/README.md`, `RELEASE_WALK_2026-12-14.md`, `findings/JOB_10_DELETE_RESTORE_COUNTS_2026-12-16.md`, state pages. | MOVED |
| `AskKim/buffy` `audits/EMPTY_STATES_2026-12-14.md` | 2026-12-14 list of every keeper-reachable empty state. | `docs/README.md`, `findings/ERROR_MESSAGES_2026-12-15.md`, state pages. | MOVED |
| `AskKim/buffy` `audits/FIRST_TEN_MINUTES_2026-12-14.md` | 2026-12-14 new-keeper first-ten-minutes walk. | `docs/README.md`, `AUDIT_SWEEP_2026-12-14.md`, state pages. | MOVED |
| `AskKim/buffy` `audits/KEEPER_ERROR_MESSAGES_2026-12-14.md` | 2026-12-14 list of every keeper-reachable error message. | `docs/README.md`, state pages. | MOVED |
| `AskKim/buffy` `audits/OFFLINE_READINESS_2026-12-14.md` | 2026-12-14 offline readiness report. | `docs/README.md`, `findings/DONE_WITHOUT_CHECK_2026-12-16.md`, state pages, wire entry. | MOVED |
| `AskKim/buffy` `audits/REGRESSION_WALK_2026-12-14.md` | 2026-12-14 regression walk. | `docs/README.md`, `docs/agent/README.md`, `REGRESSION_WALK_DESKTOP_2026-12-14.md`, state pages. | MOVED |
| `AskKim/buffy` `audits/REGRESSION_WALK_DESKTOP_2026-12-14.md` | 2026-12-14 desktop regression walk. | `docs/README.md`, `TAG_READINESS_2026-12-14.md`, `LANDED.md`. | MOVED |
| `AskKim/buffy` `audits/RELEASE_WALK_2026-12-14.md` | 2026-12-14 seven-step release walk report. | `docs/README.md`, `TAG_READINESS_2026-12-14.md`, `state/FRIEND_READY_FLOOR.md`, `state/release-walk-2026-12-14.md`. | MOVED |
| `AskKim/buffy` `audits/SAMPLE_ROW_COUNTS_2026-12-14.md` | 2026-12-14 check of sample-data row counts. | `docs/README.md`, `state/sample-row-counts.md`. | MOVED |
| `AskKim/buffy` `audits/TAB_ORDER_ADD_ANIMAL_2026-12-14.md` | 2026-12-14 tab-order and focus walk of the add-animal form. | `docs/README.md`, `state/idle-a6.md`. | MOVED |
| `AskKim/buffy` `audits/TAG_WALK_2026-12-14.md` | 2026-12-14 tag walk report. | `docs/README.md`, state pages. | MOVED |
| `AskKim/buffy` `audits/V3_BAR_RECHECK_2026-12-14.md` | 2026-12-14 V3 bar recheck. | `docs/README.md`, `docs/agent/README.md`. | MOVED |
| `AskKim/buffy` `audits/AUDIT_BUILD_SCREENS.md` | 2026-12-13 look at audit-build-only screens. | `docs/README.md`, `docs/agent/README.md`, `PHONE_TEST_LIST.md`. | MOVED |
| `AskKim/buffy` `audits/legacy/code-spaghetti-audit.md` | Old working findings log from the code spaghetti audit. | `docs/README.md`; no check reads it. | MOVED |

#### Batch 3 — Archive reports and old proof

Move the archive as one batch, with `docs/archive/README.md` as its map. Most entries are already
described as superseded copies of a current rule or report; moving them rewires the rule-page
pointers named in the map.

| Path | What it is | Named by | Call |
| --- | --- | --- | --- |
| `docs/archive/README.md` | Map of the archived pages. | `docs/README.md`. | MOVE (with the archive batch) |
| `docs/archive/agent/ARCHITECTURE_PASS_1.md` | Old architecture pass record. | `archive/README.md`, `rules/ARCHITECTURE_PASS.md`. | MOVE |
| `docs/archive/agent/ARCHITECTURE_PASS_TEMPLATE.md` | Old architecture pass template. | `archive/README.md`, `rules/ARCHITECTURE_PASS.md`. | MOVE |
| `docs/archive/agent/BROWSER_GATES_ROOTLESS.md` | Old rootless browser-library recipe. | `archive/README.md`, `rules/BROWSER_EVIDENCE.md`. | MOVE |
| `docs/archive/agent/BROWSER_SCREEN_CHECKS.md` | Old notes on driving a screen in the chat browser. | `archive/README.md`, `rules/BROWSER_EVIDENCE.md`. | MOVE |
| `docs/archive/agent/CLICK_THROUGH_EVIDENCE.md` | Observed click-through run record. | `archive/README.md`, `rules/BROWSER_EVIDENCE.md`. | MOVE |
| `docs/archive/agent/COVERAGE_DARK_LINES.md` | Old coverage dark-lines record. | `archive/README.md`, `rules/COVERAGE.md`; two test comments cite its name. | MOVE |
| `docs/archive/agent/COVERAGE_POST_SPLIT_BASELINE.md` | Old post-split coverage baseline. | `archive/README.md`, `rules/COVERAGE.md`. | MOVE |
| `docs/archive/agent/EDGE_CASE_SWEEP.md` | Old edge-case sweep. | `archive/README.md`, `reports/WALK_FINDINGS.md`. | MOVE |
| `docs/archive/agent/FIRST_RUN_WALK.md` | Old first-run walk. | `archive/README.md`, `reports/WALK_FINDINGS.md`. | MOVE |
| `docs/archive/agent/FIRST_TEN_MINUTES_WALK.md` | Old first-ten-minutes walk. | `archive/README.md`, `reports/WALK_FINDINGS.md`. | MOVE |
| `docs/archive/agent/FULL_SWEEP_PHASES.md` | Old full-sweep phase tables. | `archive/README.md`, `rules/FULL_SWEEP_RUNBOOK.md`, `rules/SWEEP_RULED_OUT_AND_PHASES.md`. | MOVE |
| `docs/archive/agent/HEAVY_USE_EDGES.md` | Old heavy-use edge walk. | `archive/README.md`, `reports/WALK_FINDINGS.md`. | MOVE |
| `docs/archive/agent/KEEPER_WALK_2026-12-13.md` | Old keeper walk findings. | `archive/README.md`, `reports/WALK_FINDINGS.md`, `state/FRIEND_READY_FLOOR.md`. | MOVE |
| `docs/archive/agent/LANDING_WINDOW.md` | Old landing-window page. | `archive/README.md`, `rules/LANDING.md`. | MOVE |
| `docs/archive/agent/MERGE_INTEGRITY.md` | Old landing-drop record and guard. | `archive/README.md`, `rules/LANDING.md`; `skipTable.test.ts` uses its path as a string example. | MOVE |
| `docs/archive/agent/MERGE_TRAIN_FACTS.md` | Old merge-train facts. | `archive/README.md`, `rules/LANDING.md`. | MOVE |
| `docs/archive/agent/NIGHT_RUN_2026-12-13.md` | Dated night-run record. | `archive/README.md`, `docs/README.md`. | MOVE |
| `docs/archive/agent/QUEUE_SURVEY.md` | Dated queue survey. | `archive/README.md`, `state/REMAINING_WORK.md`. | MOVE |
| `docs/archive/agent/SWEEP_ALREADY_RULED_OUT.md` | Old sweep handoff and ledger. | `archive/README.md`, `rules/SWEEP_RULED_OUT_AND_PHASES.md`, `rules/ARCHITECTURE_PASS.md`. | MOVE |
| `docs/archive/agent/TEAMMATE_DAY_REPORT.md` | 2026-12-12 dogfooding day report. | `archive/README.md`, `rules/FRIEND_TEST_KIT.md`, state pages. | MOVE |
| `docs/archive/agent/WALK_FIRST_TIME_KEEPER.md` | Old first-time keeper walk. | `archive/README.md`, `reports/WALK_FINDINGS.md`, `scripts/README.md`. | MOVE |
| `docs/archive/sweep-ledger-2026-12-04.md` | Old storage sweep ledger. | `coldStoreGlossary.test.ts` uses its path as an example; no check reads it. | MOVE |
| `docs/archive/aistudio-exports/README.md` | Readme for archived AI Studio exports. | `archive/README.md`. | MOVE (with the folder) |

#### Misc staging folders in `AskKim/Misc` (all UNCLEAR: staging shelf rule does not cover it)

`AskKim/Misc` is the staging shelf, not dev. Its `README.md` says staging stays in `Misc`, and
`staging/README.md` says living docs go directly to `AskKim/buffy` instead. Four of these five job
folders are already landed or superseded by a copy on dev; the staged copy is stale, but moving a
staging job to buffy is not what rule 8 decides. My recommendation is to MOVE these stale copies to
an archive in `AskKim/buffy`, or delete them from `Misc` with Kim's yes.

| Path | What it is | Named by | Call |
| --- | --- | --- | --- |
| `AskKim/Misc/staging/after-tag-tidy-2026-12-15/MANIFEST.md` | Manifest for the after-tag tidy work order. | Names destination `docs/plans/workorder-after-tag-tidy.yaml`; `resume-briefs-2026-12-16/RESUME.md` names the staged file; no A3-5 check reads the Misc copy. | UNCLEAR: staging stays in Misc; job already landed (`66e40cea5`) and the plan has changed since. |
| `AskKim/Misc/staging/after-tag-tidy-2026-12-15/workorder-after-tag-tidy.yaml` | Staged copy of the after-tag tidy work order. | `verify:plans` reads the dev copy `docs/plans/workorder-after-tag-tidy.yaml`, not this copy; the two differ. | UNCLEAR: stale staged copy, not read by any check. |
| `AskKim/Misc/staging/cold-start-page-2026-12-15/MANIFEST.md` | Manifest for the short cold-start page. | Names destination `docs/agent/rules/START_FAST.md`; no check reads the Misc copy. | UNCLEAR: staging stays in Misc; page already landed and changed since. |
| `AskKim/Misc/staging/cold-start-page-2026-12-15/START_FAST.md` | Old staged cold-start page. | Dev copy `docs/agent/rules/START_FAST.md` is load-bearing and differs; no check reads this copy. | UNCLEAR: stale copy of a load-bearing start page. |
| `AskKim/Misc/staging/jogger-lines-2026-12-15/MANIFEST.md` | Manifest for two memory-jogger line edits. | Names destination `docs/agent/MEMORY_JOGGER.md`; no check reads the Misc copy. | UNCLEAR: staging stays in Misc; edits already landed and jogger changed since. |
| `AskKim/Misc/staging/jogger-lines-2026-12-15/MEMORY_JOGGER.md` | Old staged memory jogger. | Dev copy `docs/agent/MEMORY_JOGGER.md` is read by `verify:brief-variety` and `verify:wake-cards` and differs; no check reads this copy. | UNCLEAR: stale copy of a load-bearing poll page. |
| `AskKim/Misc/staging/windows-workorder-rebuild-2026-12-15/MANIFEST.md` | Manifest for the Windows work-order rebuild bundle. | Names destinations `docs/plans/workorder-windows-installer.yaml` and `docs/agent/findings/WINDOWS_SHELL_FRESH_EYES_2026-12-15.md`; `LANDED.md` records landing `8d08b65bd`; no check reads the Misc copy. | UNCLEAR: staging stays in Misc; job already landed. |
| `AskKim/Misc/staging/windows-workorder-rebuild-2026-12-15/workorder-windows-installer.yaml` | Staged copy of the Windows installer work order. | Dev copy is read by `verify:plans` and `verify:human-register` and differs after later edits; no check reads this copy. | UNCLEAR: stale staged copy. |
| `AskKim/Misc/staging/windows-workorder-rebuild-2026-12-15/WINDOWS_SHELL_FRESH_EYES_2026-12-15.md` | Staged copy of the Windows fresh-eyes finding. | Same file exists at `docs/agent/findings/WINDOWS_SHELL_FRESH_EYES_2026-12-15.md` and is identical; no check reads the Misc copy. | UNCLEAR: duplicate staged copy. |
| `AskKim/Misc/staging/resume-briefs-2026-12-16/RESUME.md` | Five 2026-12-16 morning chat briefs. | `findings/MISC_BRIDGE_FRESH_EYES_2026-12-17.md` names the folder because it has no `MANIFEST.md`; no check reads it. | UNCLEAR: one-off brief list; no manifest; move to buffy archive or leave/delete on Misc. |

#### STAY on dev

| Path | What it is | Named by | Call |
| --- | --- | --- | --- |
| `docs/agent/team/DECISIONS.md` | Team rulings already made, with reasons. | `START_FAST.md`, `START_AS_A_NEW_ASSISTANT.md`, `MEMORY_JOGGER.md`, code comments; decision record. | STAY |
| `docs/agent/team/STATE_OF_PLAY.md` | Where the code is and what lands next. | Poll page: `WORKING_TOGETHER.md` rule 6 and Part 2, `START_AS_A_NEW_ASSISTANT.md`, `AGENT_READING_MAP.md`, `MEMORY_JOGGER.md`. | STAY |
| `docs/agent/team/RULINGS_2026-12-13.md` | The newest daily rulings page. | Poll page: `WORKING_TOGETHER.md`, `START_AS_A_NEW_ASSISTANT.md`; `MEASURING.md` cites a ruling. | STAY |
| `AskKim/buffy` `agent/team/WIRE.md` | Signpost to `team/wire/`. | `START_AS_A_NEW_ASSISTANT.md`; `scripts/lib/teamWire.ts` and `teamAsk.ts` comments; wire files stay. | STAY |
| `docs/agent/team/WIRE_HOWTO.md` | The wire in plain words. | `AGENTS.md` §1, `START_FAST.md`, `START_AS_A_NEW_ASSISTANT.md`, `WORKING_TOGETHER.md`. | STAY |
| `docs/agent/team/CHANNEL.md` | Wire, wake, mail and cursor rules. | `WORKING_TOGETHER.md`, `MEMORY_JOGGER.md`, `START_FAST.md`, `docs/README.md`. | STAY |
| `docs/agent/team/ASK.md` | Signpost to `team/ask/`. | `START_AS_A_NEW_ASSISTANT.md`, `scripts/lib/teamAsk.ts`; ask files stay. | STAY |
| `docs/agent/team/MISC_BRIDGE.md` | Staging bridge rules and folder map. | `WORKING_TOGETHER.md`, `MEMORY_JOGGER.md`, `START_FAST.md`, `START_AS_A_NEW_ASSISTANT.md`, `docs/README.md`. | STAY |
| `docs/agent/reports/FRONT_END_CRAWL.md` | 2026-12-13 front-end crawl report. | `verify:human-register` reads it through `src/domain/humanAttentionRegister.ts` (anchor `One gate line moved`); `docs/README.md`. | STAY |
| `docs/agent/reports/WALK_FINDINGS.md` | Merged record of six keeper and first-run walks. | `verify:human-register` reads it through `humanAttentionRegister.ts` (anchor `JS heap limit`); `START_AS_A_NEW_ASSISTANT.md` names it as the findings home; `scripts/edge-case-probe*.ts` comments. | STAY |
| `docs/archive/agent/PR_REVIEW_27_AND_31.md` | Review of pull requests #27 and #31. | `verify:human-register` reads it through `humanAttentionRegister.ts` (anchors `trial gate is met` and `The lean build is not in scope`). | STAY |
| `AskKim/buffy` `agent/STATE_PAGES.md` | The standing state-page rule. | `docs/README.md`, `docs/agent/README.md`, work orders; rule page. | STAY |
| `docs/agent/V3_TAG.md` | What the V3 tag means now. | `docs/README.md`, `TAG_READINESS_2026-12-14.md`, many state pages; scope decision record. | STAY |
| `docs/agent/TAG_READINESS_2026-12-14.md` | Current tag-readiness state page. | `docs/README.md`, state and findings pages; test comment in `twoTabsLeftovers.test.tsx`. | STAY |

#### UNCLEAR on dev (need Kim's call)

| Path | What it is | Named by | Call and what makes it unclear |
| --- | --- | --- | --- |
| `docs/agent/team/README.md` | Front door of the team folder, plus team rules (ladder, pushback, taste call, chat hygiene). | `START_FAST.md`, `START_AS_A_NEW_ASSISTANT.md` (required read 3), `docs/README.md`. | UNCLEAR: it is team prose, but it also holds rules and is the index of a folder that keeps wire, ask and poll pages. Move the prose and leave a pointer, or keep it on dev? |
| `docs/agent/team/OWNERSHIP.md` | Who decides what and what an agent may do without asking. | `START_AS_A_NEW_ASSISTANT.md` (required read 5), `docs/README.md`. | UNCLEAR: it reads like a rule page and is required reading at start; does it count as a rule that stays? |
| `docs/agent/team/LANDED.md` | Landing log by date and commit (about 138 KB). | `START_FAST.md` says grep it; `START_AS_A_NEW_ASSISTANT.md` says every landing puts its wire entry and `LANDED.md` line in the merge commit; `MEMORY_JOGGER.md` cites it. | UNCLEAR: it is team prose, but every landing writes a line there and the start page tells chats to grep it. Moving changes the landing habit. |
| `AskKim/buffy` `agent/PHONE_TEST_LIST.md` | Phone Storage Stress test list for a person holding a phone. | `TAG_READINESS_2026-12-14.md`, `V3_TAG.md`, state pages; no check reads it. | UNCLEAR: it is an owner test procedure, not a report; move now, or keep while device testing is open? |
| `docs/agent/FRESH_EYES_EDGE_CASES.yaml` | Edge-case script a fresh reader runs. | `docs/agent/README.md` says a gate or script reads it; no script, workflow or test names it on this tip. | UNCLEAR: the index claims a reader; no reader was found. Check before moving. |
| `docs/archive/agent/LESSONS_BUFFY_B_2026-12-13.md` | Lessons log from the previous seat. | `MEMORY_JOGGER.md` (read on every poll), `START_FAST.md`, `START_AS_A_NEW_ASSISTANT.md`, `WORKING_TOGETHER.md`; `docClaims.test.ts` uses its path as the archive example. | UNCLEAR: it is old prose, but load-bearing pages name it and the poll reads it; move it and rewire those pages to buffy, or keep it? |
| `docs/archive/ai-studio-qa-run-a.md` | AI Studio Run A platform Q&A. | `prompts/preflight/uni/run/agent-optimization-audit.md`, `rules/PLATFORM_RULES_FINDINGS.md`, `archive/README.md`. | UNCLEAR: a protected prompt names it, and prompts are not touched in this move. |
| `docs/archive/antigravity-qa-run-a.md` | Antigravity Run A platform Q&A. | `prompts/preflight/uni/run/agent-optimization-audit.md`, `rules/PLATFORM_RULES_FINDINGS.md`, `archive/README.md`. | UNCLEAR: same protected-prompt pointer. |
| `AskKim/buffy` `archive/proof/2026-12-12-gc-honour/note.md` and its 3 PNGs; `docs/agent/proof/2026-12-14-printable-reports-door/hub-1280.png` and `hub-390.png` | Old proof notes and screenshots. | `docs/README.md`; the two 2026-12-14 images are cited by `REGRESSION_WALK_DESKTOP_2026-12-14.md`, `findings/KEEPER_WALK_SHOWS_AWARDS_AND_LEGS_2026-12-15.md` and several state pages; no check reads them. | UNCLEAR: images are cited by load-bearing findings/state pages; moving them means rewiring those image links or leaving proof with its evidence. |

## PART 2 — FOR AI / DEVELOPERS

- **Rule sources read:** `docs/agent/rules/WORKING_TOGETHER.md` rule 8; `docs/decisions/decisions.json`
  ids `2026-12-16-dev-repo-keeps-only-what-the-build-check-or-poll-reads`,
  `2026-12-16-team-prose-in-buffy-wire-and-ask-move-later` and
  `2026-12-16-live-repo-fetches-recent-assistant-files`; `docs/agent/team/MISC_BRIDGE.md`;
  `AskKim/Misc` `README.md` and `staging/README.md`; `AskKim/buffy` tree at `main` (`README.md`,
  `agent/RECAP_TEMPLATE.md`, `agent/TOKEN_FREE_WORK.md`, `agent/IDLE_WORK_SHAPES.md`, `audits/`,
  `ideas/`).
- **Check readers found by exact path/name:** `verify:human-register` (via
  `src/domain/humanAttentionRegister.ts` evidence paths) reads
  `docs/agent/reports/FRONT_END_CRAWL.md`, `docs/agent/reports/WALK_FINDINGS.md`,
  `docs/archive/agent/PR_REVIEW_27_AND_31.md` and `docs/THREAT_MODEL.md`;
  `verify:knowledge-base` reads `docs/knowledge/*.md`; `verify-agent-config` / `regen-agent-config`
  read `docs/agent/platforms/*.md`; `verify:brief-variety` and `verify:wake-cards` read
  `docs/agent/MEMORY_JOGGER.md` and `docs/agent/team/wake/*`; `verify:plans`, `verify-plan-freshness`
  and `remaining-work` read `docs/plans/*.yaml`; `verify:contract-changelog` reads
  `docs/contracts/store-contract.md`; `verify:test-baseline` reads `docs/agent/known-red-tests.json`;
  `.github/workflows/ci.yml` names `docs/agent/known-red-tests.json` and `.github/workflows/release.yml`
  names `docs/preflight-state.json`.
- **Misc state checked on 2026-12-17:** all five `AskKim/Misc` staging folders listed in the task were
  read from the GitHub tree. `after-tag-tidy-2026-12-15`, `cold-start-page-2026-12-15`,
  `jogger-lines-2026-12-15` and `windows-workorder-rebuild-2026-12-15` hold a `MANIFEST.md` and the
  staged files named above; `resume-briefs-2026-12-16` holds only `RESUME.md`. The staged Windows
  finding is byte-identical to the dev copy; the staged work orders and pages differ from their dev
  copies because those landed and moved on (`66e40cea5` after-tag plan; `8d08b65bd` Windows bundle).
- **Not changed:** no move, delete or pointer edit; no code, test, gate, workflow, prompt, scorecard,
  deploy file, budget, ceiling, keep-off file or `AskKim/Pedigree` change; no `AskKim/Misc` write.
- **Checks run for this docs-only page:** `npm run audit:docs -- --check`,
  `npm run verify:agent-doc-links`, `npm run verify:wire-index` (after one `bo` wire entry via
  `npm run wire:append`); landing status follows in the job report.
