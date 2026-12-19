SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Catalog freshness — 2026-12-19

**Last-Edited Timestamp:** 2026-12-19
**Job:** one audit job. Docs only. No source, workflow, script or gate changed.
**Base:** fresh `origin/main` `fca51e923b0ce5b195a76572a4345bc6fb261985` (`fca51e923`), fetched 2026-12-19 from `AskKim/A3-5`; the working tree also held the newer landing `b3ce3c899`.

## PART 1 — FOR HUMANS

The generated pages and catalogs are rebuilt after every Merge Train landing by
`scripts/post-git-merge.sh`, and most are also gated by `npm run verify:gates`. Three daily or weekly
scheduled jobs check some of them and write a GitHub issue. This page lists every check and generator
for the nine pages named in the job, says what runs it today and how often, and names the places where
a page can still go stale with nothing catching it before a person reads it.

The short answer: most pages are covered on every landing, because the train rebuilds them and
`verify:gates` checks them. Two pages are **not** covered on every landing:

1. **Admin Workflows page** (`src/app/adminWorkflows.ts`): not rebuilt by the train, and its drift
   test is not in `verify:gates`. It can stay stale until CI runs on `main` or the daily Generated
   Files Check issue names it. Fix: `npm run workflows:write`.
2. **The findings and state index** (`docs/agent/README.md`): no generator and no gate in
   `verify:gates`. A new findings or state page can land without its row until the daily Doc Index
   Check issue names it. Fix: add the row by hand; check with `npm run check:doc-index -- --dry-run`.

The scheduled jobs only report. They never edit a file and never go red, so a stale page stays on
`main` until someone reads the rolling issue.

## PART 2 — FOR AI / DEVELOPERS

### Sources read

`.github/workflows/` (all files, especially `land-queue.yml`, `nightly-upkeep.yml`,
`generated-files-check.yml`, `doc-index-check.yml`, `weekly-doc-sweep.yml`, `ci.yml`); `package.json`;
`scripts/merge-train.ts`; `scripts/post-git-merge.sh`; `.githooks/post-merge`, `post-rewrite`,
`pre-commit`; `scripts/check-generated-files.ts`; `scripts/nightly-upkeep.ts`; `scripts/gates.json`;
`scripts/run-gates.ts`; `scripts/land.ts`; `scripts/workflow-catalog.ts`; `scripts/check-doc-index.ts`;
`scripts/wire-append.ts`; `scripts/ask-index.ts`; `scripts/verify-wire-index.ts`;
`scripts/merge-integrity.json`; `docs/AGENT_RULES_GENERATED_FILES.md`; `docs/agent/rules/LANDING.md`;
`docs/agent/state/recurring-job-offload-design-2026-12-19.md`.

### What runs where

- **Merge Train post-merge hook:** `scripts/merge-train.ts` runs `sh scripts/post-git-merge.sh` on every
  accepted merged candidate before the fast gates; changed renders are committed as
  `chore(registry): auto-claim, renumber, and rebuild renders`. It runs `list-modules --write`,
  `verify-inventory --write`, `plan-run-summary --write`, `knowledge:write`, `plans:index --write`,
  `wire:index`, `ask:index`, `regen:agent-config`, `rules:load` and `plans:claim reconcile`. The local
  `.githooks/post-merge`, `post-rewrite` and `pre-commit --stage` call the same script.
- **Merge Train fast gates:** `npm run verify:gates -- --skip-build` reads `scripts/gates.json`
  (`lint`, `lint:code`, `verify:modules`, `verify:module-hidability`, `audit:docs -- --check`,
  `verify:inventory`, `verify:changelog-modules`, `verify:knowledge-base`, `verify:remaining-work`,
  `verify:agent-config`, `verify:wire`, `verify:wire-index`, `verify:ask`, `verify:ask-index`, and
  others), then `preflight:lint` and `gen-preflight.mjs`. It does **not** run vitest, so drift tests
  such as `adminWorkflowsCatalog.test.ts` and `adminPlanRunSummary.test.ts` are not in the train's
  fast gates.
- **CI** (`.github/workflows/ci.yml`, push to `main`, PR, manual): on a non-docs-only diff, the `verify`
  job runs `audit:docs -- --check`, `verify:knowledge-base`, `verify:remaining-work`,
  `verify:agent-config`, `verify:agent-doc-links`, `verify:wire`, `verify:wire-index`, `verify:ask`,
  `verify:ask-index`, `verify:changelog-modules`, `verify:modules`, `verify:inventory` and the full
  unit suite through `verify:coverage` (which runs the two drift tests). A docs-only diff skips the
  heavy jobs (`changes` job sets `docs_only=true`).
- **Generated Files Check** (`.github/workflows/generated-files-check.yml`, daily `37 10 * * *` UTC and
  manual, read-only, `contents: read` + `issues: write`): runs `scripts/check-generated-files.ts`,
  which runs `verify:wire-index`, `verify:ask-index`, `verify:knowledge-base`, `verify:modules`,
  `verify:inventory`, `verify:remaining-work`, `verify:agent-config`, `verify:changelog-modules`,
  `adminWorkflowsCatalog.test.ts` and `adminPlanRunSummary.test.ts`, and updates one rolling issue
  labelled `generated-files-check` with each stale file, fix command and tree SHA. It never writes a
  repository file, never pushes and never goes red.
- **Nightly Upkeep** (`.github/workflows/nightly-upkeep.yml`, daily `17 9 * * *` UTC and manual): runs
  `npm run knowledge:write`, opens or force-updates one PR on branch `nightly-upkeep/refresh` when
  generated files move (never a `queue-*` branch, so the train does not drain it), checks one rotating
  `docs/agent/rules` + `docs/agent/state` slice with `check:doc-claims` and `verify:agent-doc-links`,
  and drops unreferenced screenshots through the same PR. Branches pushed with `GITHUB_TOKEN` start
  no CI run.
- **Doc Index Check** (`.github/workflows/doc-index-check.yml`, daily `53 9 * * *` UTC and manual):
  runs `scripts/check-doc-index.ts`: every `docs/agent/state/*.md` and `docs/agent/findings/*.md`
  page has a row in the `docs/agent/README.md` `state/`/`findings/` tables and an entry in
  `docs/README.md` (via `audit:docs`), no stale rows, no missing rule-named page. Rolling issue
  `doc-index-check`; read-only.
- **Weekly Doc Sweep** and **Orphan Docs and Retired Wake Cards** (Sundays `23 2 * * 0` and
  `41 2 * * 0` UTC): `check:doc-claims`, `verify:agent-doc-links`, `audit:docs -- --check`; orphan-doc
  and retired wake-card listing. Report-only rolling issues; they do not touch the nine pages.

### Every check and generator for the nine pages

| Page / catalog | Check (fix command) | What runs it today | How often |
| --- | --- | --- | --- |
| `KNOWLEDGE_BASE.md` | `npm run verify:knowledge-base` (`npm run knowledge:write`) | Merge Train post-merge (`post-git-merge.sh`); Merge Train + CI `verify:gates`; Nightly Upkeep (`knowledge:write`, PR only); Generated Files Check (report) | Every landing; every non-docs CI run; daily 09:17 UTC and 10:37 UTC |
| `MODULES.md` | `npm run verify:modules` (`npx tsx scripts/list-modules.ts --write` or `npm run list:modules -- --write`) | Merge Train post-merge; Merge Train + CI `verify:gates`; Generated Files Check (report). Nightly Upkeep does not run it. | Every landing; every non-docs CI run; daily 10:37 UTC |
| `EXTRACTION_INVENTORY.md` | `npm run verify:inventory` (`npm run verify:inventory -- --write`) | Merge Train post-merge; Merge Train + CI `verify:gates`; Generated Files Check (report). Not Nightly Upkeep. | Every landing; every non-docs CI run; daily 10:37 UTC |
| `docs/agent/state/REMAINING_WORK.md` | `npm run verify:remaining-work` (`npm run plans:index -- --write`) | Merge Train post-merge when a plans folder is found at `PLANS_ROOT`, `../staging/plans` or `docs/plans`; Merge Train + CI `verify:gates`; Generated Files Check (report). Not Nightly Upkeep. | Every landing; every non-docs CI run; daily 10:37 UTC |
| `docs/agent/team/wire/INDEX.md` (wire index) | `npm run verify:wire-index` (`npm run wire:index`; `npm run wire:append` also rebuilds it) | Merge Train post-merge; Merge Train + CI `verify:gates`; Generated Files Check (report). No scheduled rebuild job. | Every landing; every non-docs CI run; daily 10:37 UTC |
| `docs/agent/team/ask/INDEX.md` (ask index) | `npm run verify:ask-index` (`npm run ask:index`; `npm run ask:append` also rebuilds it) | Merge Train post-merge; Merge Train + CI `verify:gates`; Generated Files Check (report). No scheduled rebuild job. | Every landing; every non-docs CI run; daily 10:37 UTC |
| `src/app/adminPlanRunSummary.ts` (Admin plan run summary) | drift test `src/app/__tests__/adminPlanRunSummary.test.ts` (`npm run plan-run-summary -- --write`) | Merge Train post-merge when a plans folder exists; CI full unit suite; Generated Files Check (report, vitest). **Not** in `scripts/gates.json`, so the train's fast gates do not run the test. | Every landing (post-merge rebuild); every non-docs CI run; daily 10:37 UTC |
| `docs/agent/rules/AGENT_READING_MAP.md` (reading map) | `npm run verify:agent-config` (`npm run regen:agent-config`) | Merge Train post-merge; Merge Train + CI `verify:gates`; Generated Files Check (report). Not Nightly Upkeep. | Every landing; every non-docs CI run; daily 10:37 UTC |
| Agent primers: `GEMINI.md`, `FREEBUFF.md`, `CLAUDE.md`, `.github/copilot-instructions.md`, `.cursor/rules/project.mdc`, `.windsurfrules`, `.clinerules`, `.roorules`, `.roo/rules/project.md`, plus `docs/agent/rules/PLATFORM_RULES_FINDINGS.md` | `npm run verify:agent-config` (`npm run regen:agent-config`) | Merge Train post-merge; Merge Train + CI `verify:gates`; Generated Files Check (report). Not Nightly Upkeep. | Every landing; every non-docs CI run; daily 10:37 UTC |

Adjacent generated files the same jobs cover, for completeness:

| Page / catalog | Check (fix command) | What runs it today | How often |
| --- | --- | --- | --- |
| `src/app/adminWorkflows.ts` (Admin Workflows page) | drift test `src/app/__tests__/adminWorkflowsCatalog.test.ts` (`npm run workflows:write`) | CI full unit suite (non-docs-only); Generated Files Check (report, vitest). **Not** post-merge; **not** in `scripts/gates.json`. | Every non-docs CI run; daily 10:37 UTC |
| `CHANGELOG.md` and newest fastlane changelog | `npm run verify:changelog-modules` (`npm run changelog:modules`) | Merge Train + CI `verify:gates`; Generated Files Check (report). Not post-merge. | Every landing (gate), every non-docs CI run; daily 10:37 UTC |
| `docs/agent/README.md` state/findings rows and `docs/README.md` entries | `npm run check:doc-index` (rows added by hand; `docs/README.md` entries also `npm run audit:docs -- --check`) | Merge Train + CI `verify:gates` runs `audit:docs -- --check` (catches a missing or stale `docs/README.md` entry only); Doc Index Check (report) covers both READMEs. | Every landing and non-docs CI run (`docs/README.md` only); daily 09:53 UTC |

### Gaps: where a page can go stale and nothing catches it before a person reads it

1. **Admin Workflows page (`src/app/adminWorkflows.ts`).** A landing that adds, renames or edits a
   workflow file (or its PART 1 paragraph) does not rebuild this file: `scripts/post-git-merge.sh`
   never calls `workflows:write`, and `scripts/gates.json` has no entry for
   `adminWorkflowsCatalog.test.ts`. The Merge Train fast gates do not run vitest, so the train lands
   the branch green with a stale page. Only a later CI run on `main` or the daily Generated Files Check
   issue (10:37 UTC) names it. Fix: `npm run workflows:write`.
2. **Findings and state index (`docs/agent/README.md`).** A new page under `docs/agent/findings/` or
   `docs/agent/state/` gets its `docs/README.md` entry gated by `audit:docs -- --check` in
   `verify:gates`, but its row in the `docs/agent/README.md` table has no generator and no gate in
   `verify:gates`. It can land without a row; the daily Doc Index Check issue (09:53 UTC) names it the
   next day. Fix: add the row by hand; `npm run check:doc-index -- --dry-run` prints the missing rows.
3. **Nightly Upkeep's knowledge refresh is a PR, not a landing.** `nightly-upkeep.ts` writes
   `KNOWLEDGE_BASE.md` on branch `nightly-upkeep/refresh`, which is not a `queue-*` branch, so the
   Merge Train never drains it, and the branch is pushed with `GITHUB_TOKEN` so no CI starts on it. On
   any tree where `post-git-merge.sh` did not rebuild the knowledge base, the refresh waits for a
   person to read the PR. The job also does not refresh `MODULES.md`, `EXTRACTION_INVENTORY.md`,
   `REMAINING_WORK.md`, the wire/ask indexes, the reading map, the primers, `adminPlanRunSummary.ts`
   or `adminWorkflows.ts`. Fix for the knowledge base: `npm run knowledge:write`.
4. **The scheduled checks only report.** Generated Files Check and Doc Index Check never write a fix,
   never push a branch and never fail. A stale catalog stays on `main` until a person opens the
   rolling issue (`generated-files-check` or `doc-index-check`), so the gap lasts from the landing to
   the next job run plus however long the issue goes unread. The fix command for each file is in the
   issue and in the table above.
5. **A merge or commit made without the installed hooks.** The rebuild runs from `.githooks/post-merge`,
   `post-rewrite` and `pre-commit`, installed by `npm run prepare` (`scripts/install-git-hooks.mjs`). A
   merge or commit created where the hooks are absent (a fresh clone before `prepare`, or any path
   that bypasses them) skips the rebuild. Pages with a `verify:gates` entry (`KNOWLEDGE_BASE.md`,
   `MODULES.md`, `EXTRACTION_INVENTORY.md`, `REMAINING_WORK.md`, both indexes, the reading map and the
   primers) are caught by the train's gates before landing; `adminPlanRunSummary.ts`, whose only check is
   the vitest drift test outside the train's fast gates, waits for CI or the daily Generated Files
   Check issue. Fix: run `scripts/post-git-merge.sh`, or the specific command (`npm run knowledge:write`,
   `npm run plan-run-summary -- --write`, `npm run regen:agent-config`, and so on).
6. **`REMAINING_WORK.md`, `adminPlanRunSummary.ts` and plan-claim reconcile skip when no plans folder
   is found.** `post-git-merge.sh` looks at `PLANS_ROOT`, `../staging/plans` and `docs/plans`; if none
   exists it prints `SKIP` and exits 0. In `AskKim/A3-5`, `docs/plans` exists, so this bites only a
   tree without it. Fix: set `PLANS_ROOT` or run `npm run plans:index -- --write` and
   `npm run plan-run-summary -- --write` by hand.

No new workflow, permission, gate or generator is proposed here. Each gap names the existing command
that fixes the page.
