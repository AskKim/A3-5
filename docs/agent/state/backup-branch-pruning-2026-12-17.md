SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — backup branch pruning in the two push workflows (2026-12-17)

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

- **Chat and branch.** Work is on branch `freebuff/360276f78ed48d84e3cca0f4`, based on fresh
  `origin/main` `33d4b5b29`. The first commit is `f636063a2`; merge commits `d17f46b8b`,
  `37ff24c56` and `9e0edcc99` brought in fresh `origin/main` through `44627bae4`.
- **Kim's rule.** Each push workflow keeps at most two backup branches with its own prefix. When a
  new backup is made, it deletes the older ones with that prefix. Kim also said: hands off
  `AskKim/Pedigree`'s existing old backups for now; that is her call after the tag.
- **What changed in `promote-to-pedigree.yml`.** The promote step now records each repo where a
  backup was created (source always when `create_backups` is on; target when it exists) and writes
  `pushed=true` plus that repo list as step outputs only after the push succeeds. A new
  `Prune old backup branches` step runs only when the run succeeded, is not a dry run, and the push
  output is present. It lists branches on each recorded repo by REST API, keeps only names that
  start with `backup/pre-promote` and end in the workflow's timestamp shape
  (`-YYYYMMDD-HHMMSSZ`), sorts them oldest to newest by stamp, keeps the two newest, and deletes the
  rest by REST API with the same token and `gh api` helper the workflow uses to create the backup
  ref. `main`, `release`, `gh-pages`, `live`, `queue-*`, `failed-*`,
  `backup/nightly-upkeep-state`, branches from the other workflow's prefix and hand-named backups
  without a stamp never match and are never deleted. If listing fails, that repo is skipped with a
  warning and a line in the step summary; a failed delete is reported and does not stop the run.
  One summary line names the backups kept and deleted.
- **What changed in `push-to-dev-repo.yml`.** The same rule with prefix `backup/pre-dev-sync` for
  the dev repo when a backup was created before the push. The prune step runs only after the push
  succeeded and the push output is present, and it has the same skip, delete and summary behavior.
- **What did not change.** What is backed up, when, and the push itself are unchanged. Neither
  workflow was run by this job, and no branch was deleted by hand. No `AskKim/Pedigree` file, no
  prompt, scorecard, deploy file, budget, ceiling, keep-off list, `export/`, `import/`, `upload/` or
  `old/` path changed.
- **Docs and generated catalog.** The workflow headers and input descriptions, `.github/README.md`,
  `.github/WORKFLOWS_GUIDE.md`, `AskKim/buffy` `WORKFLOW_DEPLOYMENT.md` and the generated
  `src/app/adminWorkflows.ts` now say two backups are kept and older ones are pruned after a
  successful push.
- **Landed status.** On 2026-12-17, the branch merged fresh `origin/main` `d02029ba61` at
  `ffc8a2750`, keeping both sides of the additive README rows. It passed `npx tsc --noEmit`, the
  17 focused tests, `npm run verify:gates`, `preflight:lint`, `gen-preflight`,
  `verify:bundle-budget` and `verify:landing-tree`, then entered the Merge Train as
  `queue-1797505799190-ffc8a27`. The train landed it on `main` as `3dabaef49`; its status says
  `Landed on main as 3dabaef`. Existing `AskKim/Pedigree` backups stay untouched until Kim decides
  after the tag.

## PART 2 — FOR AI / DEVELOPERS

**Branch.** `freebuff/360276f78ed48d84e3cca0f4`; feature commit `f636063a2` on base
`origin/main` `33d4b5b29`, merged with fresh `origin/main` in `d17f46b8b`, `37ff24c56`,
`9e0edcc99` (through `44627bae4`), `3e9c7788b` (over `4a65708fb`), `511433bfe` and
`ffc8a2750` (over `d02029ba61`). Commit `ffc8a2750` was queued as
`queue-1797505799190-ffc8a27` and landed on `main` as merge `3dabaef49` on 2026-12-17.

**Workflow mechanics.**

- `promote-to-pedigree.yml`: `id: promote` on the fetch/diff/push step; `BACKUP_REPOS` collects each
  repo where a backup ref was created; outputs are written only after the `replace-history` or
  `replace-tree` push succeeds. The prune step condition is
  `success() && !inputs.dry_run && steps.promote.outputs.pushed == 'true'` and it sets
  `continue-on-error: true`.
- `push-to-dev-repo.yml`: `id: push` on the preview/push step; `BACKUP_REPOS` collects the dev repo
  when a backup ref was created; outputs are written only after the force-push succeeds. The prune
  step condition is `success() && !inputs.dry_run && steps.push.outputs.pushed == 'true'` and it
  sets `continue-on-error: true`.
- Prune logic in both files: `gh api --paginate --jq '.[].name'
  "repos/<repo>/branches?per_page=100"`; filter `^<own prefix>-.+-[0-9]{8}-[0-9]{6}Z$`; sort by the
  trailing stamp with `LC_ALL=C sort`; keep the last two; delete older entries with
  `GH_TOKEN=... gh api -X DELETE "repos/<repo>/git/refs/heads/<branch>"`. List failure prints a
  warning and adds `<repo>: skipped (could not list branches)` to the summary; delete failure prints
  a warning and adds `failed to delete: ...`; the step appends one `Backup prune: ...` line with kept
  and deleted names to `GITHUB_STEP_SUMMARY`. Protective prefixes and un-stamped hand-named backups
  are excluded by the anchored regex.

**Docs and catalog.** Workflow PART 1/PART 2 headers and `create_backups` / `create_backup`
descriptions updated; `.github/README.md`, `.github/WORKFLOWS_GUIDE.md`,
`AskKim/buffy` `WORKFLOW_DEPLOYMENT.md` updated; `npm run workflows:write` regenerated
`src/app/adminWorkflows.ts`; `docs/README.md` and `docs/agent/README.md` have rows for this page;
the `bo` wire entry records the work.

**Tests and checks.**

- No existing test in `scripts/` or `src/domain/__tests__` covers these two workflows or their
  inline backup helper; the closest workflow test is `src/app/__tests__/adminWorkflowsCatalog.test.ts`
  (header/name catalog), which was regenerated and passes.
- Local check of the prune block with a mock `gh` confirmed: two newest stamped backups kept, older
  ones deleted, `main`, `release`, `gh-pages`, `live`, `queue-*`, `failed-*`,
  `backup/nightly-upkeep-state`, the other prefix and `backup/pre-*-manual` ignored, duplicate repo
  listed once, and a listing failure recorded as skipped without deleting.
- Checks on this branch: `actionlint 1.7.12` with `shellcheck 0.10.0 --severity=warning` PASS on
  both workflow files; `npx tsc --noEmit` PASS; `adminWorkflowsCatalog`, `verifyDecisions`,
  `verifyStructure` 17 tests PASS; `npm run verify:gates` PASS; `npm run build` PASS;
  `npm run verify:bundle-budget` PASS both directions; `npm run verify:wire-index` PASS after the
  `bo` entry.

**Files touched.** `.github/workflows/promote-to-pedigree.yml`,
`.github/workflows/push-to-dev-repo.yml`, `.github/README.md`, `.github/WORKFLOWS_GUIDE.md`,
`AskKim/buffy` `WORKFLOW_DEPLOYMENT.md`, `docs/README.md`, `docs/agent/README.md`, this page,
`docs/agent/team/wire/bo.md`, `docs/agent/team/wire/INDEX.md`, `src/app/adminWorkflows.ts`.
