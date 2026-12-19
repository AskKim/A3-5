SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — docs move batch 2, 2026-12-17

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

**What this job is.** The second move batch of the docs move Kim asked for: move the rest of the
old walk and audit reports out of `AskKim/A3-5` into `AskKim/buffy` under `WORKING_TOGETHER.md`
rule 8, and point every A3-5 reference at the new home.

**What is done.** Fifteen files left `AskKim/A3-5`. Fourteen went into `AskKim/buffy` under
`audits/`; `AskKim/buffy` `audits/legacy/code-spaghetti-audit.md` from the docs root went under `audits/legacy/`. The buffy copy of
`agent/MOVED_FROM_A3_5.md` lists all fifteen old paths and new paths. In A3-5 the copies are
deleted, their `docs/README.md` and `docs/agent/README.md` rows are gone, and the pointers in
`TAG_READINESS_2026-12-14.md`, findings, state pages, `LANDED.md`, `decisions.json` and
`docs/plans/workorder-unreachable-screens.yaml` name the buffy paths. The state page is listed in
both READMEs.

**What landed.** The A3-5 branch landed through the Merge Train as merge `c794326ff` from queue
branch `queue-1797506086626-7fae507` (branch commit `7fae507f5`). The five checks passed on the
merged tree, and the buffy commit `a9512f13c` is already on `AskKim/buffy` `main`.

**What waits on whom.** Nobody for this batch. Batch 1's three files belong to the batch 1 chat;
batch 3 and the unclear entries wait for a separate call.

**Next exact step.** None; batch 2 is landed. This state-page update records the landing merge.

## PART 2 — FOR AI / DEVELOPERS

| Item | Value |
| --- | --- |
| Chat and plan | Chat `freebuff/7b1ba635dac3b4e1313f09cf`, branch `docs/docs-move-batch-2-2026-12-17`, no plan file; job is docs move batch 2 of the inventory `docs/agent/findings/DOCS_MOVE_INVENTORY_2026-12-17.md` under `WORKING_TOGETHER.md` rule 8. |
| Done | Moved 15 files from `AskKim/A3-5` to `AskKim/buffy`: `audits/AUDIT_SWEEP_2026-12-14.md`, `audits/DELETE_RESTORE_COUNTS_2026-12-14.md`, `audits/EMPTY_STATES_2026-12-14.md`, `audits/FIRST_TEN_MINUTES_2026-12-14.md`, `audits/KEEPER_ERROR_MESSAGES_2026-12-14.md`, `audits/OFFLINE_READINESS_2026-12-14.md`, `audits/REGRESSION_WALK_2026-12-14.md`, `audits/REGRESSION_WALK_DESKTOP_2026-12-14.md`, `audits/RELEASE_WALK_2026-12-14.md`, `audits/SAMPLE_ROW_COUNTS_2026-12-14.md`, `audits/TAB_ORDER_ADD_ANIMAL_2026-12-14.md`, `audits/TAG_WALK_2026-12-14.md`, `audits/V3_BAR_RECHECK_2026-12-14.md`, `audits/AUDIT_BUILD_SCREENS.md` and `audits/legacy/code-spaghetti-audit.md`; added all 15 rows to buffy `agent/MOVED_FROM_A3_5.md` and a README line in buffy commit `a9512f13c` (author `Bo (Buffy B) <AskKim@users.noreply.github.com>`). Deleted the 15 files in A3-5, removed their rows from `docs/README.md` and `docs/agent/README.md`, and rewired pointers in `docs/README.md`, `docs/agent/README.md`, `docs/agent/TAG_READINESS_2026-12-14.md`, `docs/agent/team/LANDED.md`, `docs/decisions/decisions.json`, `docs/plans/workorder-unreachable-screens.yaml`, the findings and state pages that named them, and this page; added a `bo` wire entry. |
| Landed | A3-5 branch `docs/docs-move-batch-2-2026-12-17` commit `7fae507f5` landed on `origin/main` as merge `c794326ff` from queue branch `queue-1797506086626-7fae507`; the five checks passed on the merged tree. |
| Waits on whom | Nothing for this batch. Batch 1's three files (`CROSS_TALK_FINDINGS.md`, `RECAP_TEMPLATE.md`, `HELP_DOC_MEANINGS.md`) are not touched here; `DOCS_MOVE_INVENTORY_2026-12-17.md` and historical `docs/agent/team/wire/bo.md` entries keep their dated old-path text; `AskKim/buffy` `agent/PHONE_TEST_LIST.md` and `scripts/README.md` had no old path on fresh `origin/main`. |
| Files touched | Deleted 15 moved files; rewired `docs/README.md`, `docs/agent/README.md`, `docs/agent/TAG_READINESS_2026-12-14.md`, `docs/agent/team/LANDED.md`, `docs/decisions/decisions.json`, `docs/plans/workorder-unreachable-screens.yaml`, `docs/agent/findings/DONE_WITHOUT_CHECK_2026-12-16.md`, `docs/agent/findings/ERROR_MESSAGES_2026-12-15.md`, `docs/agent/findings/JOB_10_DELETE_RESTORE_COUNTS_2026-12-16.md`, `docs/agent/findings/KEEPER_WALK_ANIMAL_RECORD_2026-12-15.md`, `docs/agent/findings/MESSY_DATA_2026-12-16.md` and 34 state pages; added this page, `docs/agent/team/wire/bo.md` entry and `docs/agent/team/wire/INDEX.md` rebuild. |
| Next exact step | None; batch 2 is landed. Report the buffy commit `a9512f13c` and the landing merge `c794326ff`. |
