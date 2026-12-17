SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Recurring chores to offload to repo schedules — 2026-12-17

**Last-Edited Timestamp:** 2026-12-17
**Job:** OFFLOAD-CANDIDATES-2026-12-17
**Branch:** `offload-candidates-2026-12-17`
**Base:** fresh `origin/main` `800b3ad0d` (2026-12-17)
**State:** findings only. No job was built and no workflow, rule, prompt, scorecard, deploy file or budget was changed.

## PART 1 — FOR HUMANS

Kim prefers recurring chores to run on scheduled GitHub jobs instead of agent hours. Here are eight
places to offload work. They are listed best first. Each one could run on a GitHub schedule, and each
one must never touch the live deploy path of `AskKim/Pedigree`, prompts, the scorecard, `export/`,
`import/`, `upload/` or `old/`.

Already on a schedule today: Nightly Upkeep (`17 9 * * *` UTC: knowledge base refresh, one 28-day
doc slice, unreferenced screenshots, one issue), Merge Train (`*/30 * * * *`), failed-branch cleanup
(`17 */6 * * *`), weekly code and security checks (`repo-ops.yml`, `security-audit.yml`, `codeql.yml`).
The candidates below are the chores that still fall to agents or Bo by hand.

### 1. Rebuild the wire and ask indexes

- **Chore:** run `npm run wire:index` and `npm run ask:index` after merges so both `INDEX.md` files match the author files.
- **Who now:** every agent, by hand after merging `main`; wire entries repeatedly say "rebuilt wire index".
- **How often:** several times a day, on each landing that touches a wire or ask file.
- **Trigger:** hourly or daily off-hour cron (`43 * * * *` or `43 8 * * *`) plus `workflow_dispatch`.
- **Reads:** `docs/agent/team/wire/*.md`, `docs/agent/team/ask/*.md` on fresh `main`.
- **Writes:** only the two generated `INDEX.md` files on one PR branch, opening or updating one PR. Never `main`.
- **Never touch:** author files, prompts, scorecard, `AskKim/Pedigree` live deploy path, `export/`, `import/`, `upload/`, `old/`, budgets.
- **Risk:** low. The output is generated and gated by `verify:wire-index` and `verify:ask-index`.
- **Call:** safe to build now.

### 2. Full doc-claims and dead-link sweep

- **Chore:** run `npm run check:doc-claims`, `npm run verify:agent-doc-links` and `npm run audit:docs -- --check` across all docs, not one slice.
- **Who now:** Nightly Upkeep checks only 1 of 28 slices per night, so a stale claim can wait up to 28 days; CI catches it only after a landing goes red.
- **How often:** daily it is partial; agents and Bo read fresh-eyes findings for the rest.
- **Trigger:** weekly Sunday off-hour cron (`23 2 * * 0`) plus `workflow_dispatch`.
- **Reads:** `docs/**`, `scripts/`, tracked source and state pages on fresh `main`.
- **Writes:** one GitHub issue (or one rolling issue) listing findings. No file edits.
- **Never touch:** prompts, scorecard, `AskKim/Pedigree` live deploy path, `export/`, `import/`, `upload/`, `old/`, budgets.
- **Risk:** low. Read-only checks; a failure is reported, never made red on `main`.
- **Call:** safe to build now.

### 3. Refresh generated catalogs and the queue page

- **Chore:** run `npm run workflows:write`, `npm run plans:index -- --write` and check `.github/structure.txt` after a new workflow or plan lands.
- **Who now:** landing agents run these by hand and add `.github/structure.txt` lines themselves.
- **How often:** on each landing that adds or renames a workflow or plan file.
- **Trigger:** daily off-hour cron (`37 9 * * *`) plus `workflow_dispatch`.
- **Reads:** `.github/workflows/`, `.github/`, `docs/plans/*.yaml`, `src/app/adminWorkflows.ts` on fresh `main`.
- **Writes:** `src/app/adminWorkflows.ts`, `docs/agent/state/REMAINING_WORK.md` and `.github/structure.txt` on one PR branch. Never `main`.
- **Never touch:** prompts, scorecard, `AskKim/Pedigree` live deploy path, `export/`, `import/`, `upload/`, `old/`, budgets or ceilings.
- **Risk:** medium. It edits a source file compiled into the app, so the PR must pass the normal gates before any merge.
- **Call:** safe to build now as a PR-only job.

### 4. Check state pages and findings are in the index

- **Chore:** check every `docs/agent/state/*.md` and `docs/agent/findings/*.md` has a row in the `docs/agent/README.md` tables and a `docs/README.md` row, and that rule-named pages exist.
- **Who now:** Bo and landing agents by hand; the 2026-12-17 fresh-eyes read found missing and stale state rows.
- **How often:** on each landing that adds a state or findings page.
- **Trigger:** daily off-hour cron (`53 9 * * *`) plus `workflow_dispatch`.
- **Reads:** `docs/agent/state/`, `docs/agent/findings/`, `docs/agent/README.md`, `docs/README.md` on fresh `main`.
- **Writes:** one GitHub issue listing missing or stale rows. No file edits.
- **Never touch:** prompts, scorecard, `AskKim/Pedigree` live deploy path, `export/`, `import/`, `upload/`, `old/`, budgets.
- **Risk:** low. Report-only; the README tables are edited by an agent or chat after the issue.
- **Call:** safe to build now.

### 5. Owner register liveness digest

- **Chore:** run `verify:human-register` and `owner:queue` on a schedule, list open rows, and flag an evidence anchor that drifted or a tracked plan that closed.
- **Who now:** CI runs the gate only on a landing; nobody sends a daily digest, and finished rows stay open until someone reads the register.
- **How often:** when a landing touches an evidence file or a register row.
- **Trigger:** daily after Nightly Upkeep (`27 9 * * *`) plus `workflow_dispatch`.
- **Reads:** `src/domain/humanAttentionRegister.ts`, its evidence files and tracked `docs/plans/`.
- **Writes:** one rolling GitHub issue (or a comment on the Nightly Upkeep issue) with open rows and drift. Never edits the register.
- **Never touch:** the register itself, prompts, scorecard, `AskKim/Pedigree` live deploy path, `export/`, `import/`, `upload/`, `old/`, budgets.
- **Risk:** low for a report. Closing or rewriting a row needs Kim's or Bo's call.
- **Call:** safe to build now as report-only; any register edit needs Kim's call.

### 6. Failed-branch unmerged report refresh

- **Chore:** re-check the `failed-*` branches kept off `main` with a fresh `git cherry` and refresh the kept-unmerged list, naming branches older than a few days.
- **Who now:** the cleanup workflow deletes merged branches and updates its rolling issue every 6 hours; agents and Bo re-check the unmerged list by hand (three branches still need a call).
- **How often:** every 6 hours the cleanup runs; the unmerged list is read only when someone looks.
- **Trigger:** daily off-hour cron (`47 8 * * *`) plus `workflow_dispatch`.
- **Reads:** `origin` heads, `origin/main`, the rolling `failed-branch-cleanup` issue.
- **Writes:** a comment or edit on that rolling issue naming branches still off `main` and their age. Never deletes a branch.
- **Never touch:** branches, prompts, scorecard, `AskKim/Pedigree` live deploy path, `export/`, `import/`, `upload/`, `old/`, budgets.
- **Risk:** low. Read-only branch report; deletion stays with the existing cleanup workflow and Kim's rule.
- **Call:** safe to build now as report-only.

### 7. Orphan docs and retired wake cards

- **Chore:** list `docs/` pages with no inbound link and no index mention, and wake cards whose chat label is retired (the only card names retired chat `c4912ab`).
- **Who now:** agents by hand; `DOC_REACHABILITY_2026-12-16` found 25 orphans and `WAKE_CARDS_FRESH_EYES_2026-12-17` found the stale card.
- **How often:** when docs move or a chat ends.
- **Trigger:** weekly Sunday off-hour cron (`41 2 * * 0`) plus `workflow_dispatch`.
- **Reads:** tracked `docs/**/*.md`, `docs/agent/MEMORY_JOGGER.md`, `docs/agent/team/wake/*.md`, wire/claims for live labels.
- **Writes:** one GitHub issue listing orphan pages and retired wake cards. No file edits.
- **Never touch:** prompts, scorecard, `AskKim/Pedigree` live deploy path, `export/`, `import/`, `upload/`, `old/`, budgets.
- **Risk:** low. Report-only; an index link or card deletion is a later chat job.
- **Call:** safe to build now.

### 8. AskKim/Pedigree old backup and staging branch listing

- **Chore:** list old `backup/pre-*` and stale `staging/*` or `experiment/*` branches on the home repo `AskKim/Pedigree`.
- **Who now:** Kim, by hand; backup pruning now covers only A3-5's push workflows, and the home repo's old backups and stale staging branches wait on Kim after the tag.
- **How often:** whenever someone remembers; the register row `settings-about-and-branches` tracks the staging branches.
- **Trigger:** weekly read-only cron (`29 2 * * 0`) plus `workflow_dispatch`.
- **Reads:** `AskKim/Pedigree` branch list through the GitHub API (read only).
- **Writes:** one report issue in A3-5 only. No write, push, PR, dispatch or setting change on `AskKim/Pedigree`.
- **Never touch:** the live deploy path of `AskKim/Pedigree` in any way, prompts, scorecard, `export/`, `import/`, `upload/`, `old/`, budgets.
- **Risk:** medium. A read is safe, but any deletion on the home repo is the owner's call.
- **Call:** needs Kim's call. Read-only listing is safe; deleting a branch on `AskKim/Pedigree` waits for her yes.

Already covered, not candidates: unreferenced screenshots and knowledge-base refresh (Nightly Upkeep),
failed-branch deletion (scheduled cleanup), code, dependency and secret checks (weekly repo-ops,
security-audit and CodeQL), and merge-train landings.

## PART 2 — FOR AI / DEVELOPERS

- **Sources read:** every scheduled workflow under `.github/workflows/` (`nightly-upkeep.yml`,
  `cleanup-failed-branches.yml`, `land-queue.yml`, `repo-ops.yml`, `security-audit.yml`,
  `codeql.yml`; the other 38 are event-driven or reusable callers), `scripts/nightly-upkeep.ts`,
  `docs/agent/rules/NIGHTLY_UPKEEP.md`, `HOUSEKEEPING.md`, `LANDING.md`, `WORKING_TOGETHER.md`,
  `docs/agent/team/MISC_BRIDGE.md`, state pages `nightly-upkeep-2026-12-16.md`,
  `failed-branch-cleanup-2026-12-16.md`, `quarantine-branch-pile-2026-12-16.md`,
  `backup-branch-pruning-2026-12-17.md`, `standing-check-costs-2026-12-16.md`,
  `docs-move-batch-3-2026-12-17.md`, `REMAINING_WORK.md`, the findings pages
  `DOCS_MOVE_INVENTORY_2026-12-17.md`, `DOC_REACHABILITY_2026-12-16.md`,
  `NIGHTLY_UPKEEP_FRESH_EYES_2026-12-16.md`, `QUARANTINE_BRANCH_PILE_2026-12-16.md`,
  `PLAN_STALENESS_2026-12-15.md`, `FAILED_BRANCH_RESCUE_2026-12-16.md`,
  `docs/plans/*.yaml`, `src/domain/humanAttentionRegister.ts`, and `package.json` scripts.
- **Common guardrail for every candidate:** no write to `main`, no change to prompts, the scorecard,
  deploy files, budgets or ceilings, the four working folders (`export/`, `import/`, `upload/`, `old/`),
  or any file in `AskKim/Pedigree`. Any candidate that edits files writes only to a PR branch and
  leaves the normal gates and the Merge Train to decide.
- **Not changed:** no workflow, script, test, rule page, prompt, scorecard, deploy file, budget,
  ceiling, keep-off file or `AskKim/Pedigree` path. Docs only: this page, its state page, README rows
  and one `bo` wire entry.
