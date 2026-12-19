SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — recurring-job offload design (2026-12-19)

**Last-Edited Timestamp:** 2026-12-19

## PART 1 — FOR HUMANS

- **Chat and plan.** One design-only docs job on branch `freebuff/faf796259a8e5bc0aab80be4`, cut
  from fresh `origin/main` `7055c9420` (the request named `bcb6c0c7a` as the tip when it was
  written). No plan file or claim owns this job.
- **What this page is.** A design for offloading two hand chores to repo schedules without pushing
  straight to `main`: (1) rebuilding the wire and ask indexes, and (2) refreshing the generated
  knowledge base and catalogs. This job changes docs only. No workflow, script, prompt, deploy file,
  budget, ceiling or `AskKim/Pedigree` path changed.
- **What already runs.** I read the scheduled jobs in `.github/workflows/`. The seven report-style
  jobs are:
  - **Nightly Upkeep** (`nightly-upkeep.yml`, `17 9 * * *`): runs `knowledge:write` and opens or
    updates a PR on `nightly-upkeep/refresh` when generated files move, checks one rotating doc
    slice, and can drop unreferenced screenshots through that PR. It also force-updates
    `backup/nightly-upkeep-state`. It never pushes to `main`. Permissions: job `contents: write`,
    `pull-requests: write`, `issues: write`; default `GITHUB_TOKEN`; no secrets.
  - **Doc Index Check** (`doc-index-check.yml`, `53 9 * * *`): checks state/findings rows in
    `docs/agent/README.md` and `docs/README.md` and stale rows on fresh `main`; one rolling issue
    labelled `doc-index-check`. `contents: read`, `issues: write`; default `GITHUB_TOKEN`.
  - **Owner Register Digest** (`owner-register-digest.yml`, `27 9 * * *`): runs
    `verify:human-register` and `owner:queue`; one rolling `owner-register-digest` issue.
    `contents: read`, `issues: write`; default `GITHUB_TOKEN`.
  - **Report Failed Branches** (`report-failed-branches.yml`, `47 8 * * *`): comments on the
    existing `failed-branch-cleanup` issue with unmerged `failed-*` branches.
    `contents: read`, `issues: write`, `statuses: read`; default `GITHUB_TOKEN`.
  - **Weekly Doc Sweep** (`weekly-doc-sweep.yml`, `23 2 * * 0`): runs `check:doc-claims`,
    `verify:agent-doc-links` and `audit:docs -- --check`; one rolling `weekly-doc-sweep` issue.
    `contents: read`, `issues: write`; default `GITHUB_TOKEN`.
  - **Orphan Docs and Retired Wake Cards** (`orphan-docs-retired-cards.yml`, `41 2 * * 0`): lists
    unlinked docs and retired wake cards in one rolling issue. `contents: read`, `issues: write`;
    default `GITHUB_TOKEN`.
  - **Repository Operations** (`repo-ops.yml`, `0 2 * * 0`): calls reusable health, hygiene,
    web-extras and security-data workflows; prunes artifacts with `actions: write`, with branch
    pruning still off. Default `GITHUB_TOKEN`; no secrets.
  - I also read `cleanup-failed-branches.yml` (`contents: write`, `issues: write`; it deletes
    proved-landed `failed-*` branches), `land-queue.yml` and `scripts/merge-train.ts`, and the
    other scheduled jobs (`codeql.yml`, `security-audit.yml`).
- **What chore 1 does today.** `npm run wire:index` rewrites `docs/agent/team/wire/INDEX.md` from
  the author files in `docs/agent/team/wire/`: six person files (`bea.md`, `bo.md`, `terry.md`,
  `jamie.md`, `frank.md`, `casey.md`) plus the shared chat file `chats.md`. `npm run ask:index`
  rewrites `docs/agent/team/ask/INDEX.md` from the six person ask files. `npm run wire:append` and
  `npm run ask:append` write to one author file and rebuild that index in the same command.
  `verify:wire`, `verify:wire-index`, `verify:ask` and `verify:ask-index` are the gates.
- **What chore 2 does today.** The generated files and catalogs are:
  - `npm run knowledge:write` writes `KNOWLEDGE_BASE.md` (`verify:knowledge-base`).
  - `npx tsx scripts/list-modules.ts --write` (or `npm run list:modules -- --write`) writes
    `MODULES.md` (`verify:modules`). Plain `npm run list:modules` only prints the split; it writes
    nothing.
  - `npm run changelog:modules` (the script is `changelog-modules.ts --write`) rewrites
    `CHANGELOG.md` and the newest file under `fastlane/metadata/android/en-US/changelogs/`
    (`verify:changelog-modules`).
  - `npm run workflows:write` writes `src/app/adminWorkflows.ts` (drift test
    `adminWorkflowsCatalog.test.ts`).
  - `npm run payloads:write` writes `scripts/hidden-payload-manifest.json`
    (`verify:module-hidability`).
  - `npm run verify:inventory -- --write` writes `EXTRACTION_INVENTORY.md` (`verify:inventory`).
  - `npm run plan-run-summary -- --write` writes `src/app/adminPlanRunSummary.ts`
    (`adminPlanRunSummary.test.ts`).
  - `npm run plans:index -- --write` writes `docs/agent/state/REMAINING_WORK.md`
    (`verify:remaining-work`).
  - `npm run regen:agent-config` writes nine platform primers (`GEMINI.md`, `FREEBUFF.md`,
    `CLAUDE.md`, `.github/copilot-instructions.md`, `.cursor/rules/project.mdc`, `.windsurfrules`,
    `.clinerules`, `.roorules`, `.roo/rules/project.md`), plus
    `docs/agent/rules/AGENT_READING_MAP.md` and `docs/agent/rules/PLATFORM_RULES_FINDINGS.md`
    (`verify:agent-config`).
  - The Merge Train already runs `scripts/post-git-merge.sh` on every merged candidate. That
    script rebuilds `MODULES.md`, `EXTRACTION_INVENTORY.md`, `adminPlanRunSummary.ts`,
    `KNOWLEDGE_BASE.md`, `REMAINING_WORK.md`, both team indexes, the agent primers and reading
    map, reloads the rules receipt, and reconciles plan claims, then the train auto-commits any
    changed renders as `chore(registry): auto-claim, renumber, and rebuild renders`. It does not
    run `workflows:write`, `payloads:write` or `changelog:modules`.
  - **A rebuild on an unchanged tree is a no-op.** I ran each generator above on fresh
    `origin/main` `7055c9420` and checked `git status --porcelain` after each. Every one left zero
    changed files. `wire:index` reported 7 author files; `ask:index` reported 6; `knowledge:write`
    wrote 1803 lines and 111 decisions; `list:modules --write` reported 752 modules;
    `changelog:modules` said the changelog matched; `workflows:write` reported 52 workflows;
    `verify:inventory --write` changed 0 count lines; `plan-run-summary --write` wrote the
    unchanged snapshot; `plans:index --write` matched; `regen:agent-config` wrote 0 of 11 files;
    `payloads:write` matched 3 vendored files.
- **The blocker.** `main` only takes landings from the Merge Train: `land-queue.yml` runs
  `scripts/merge-train.ts` every five minutes and on `queue-*` pushes, needs
  `MERGE_TRAIN_APP_ID` and `MERGE_TRAIN_APP_PRIVATE_KEY`, merges each `queue-*` branch, runs
  `post-git-merge.sh` and the gates, and fast-forwards `main`. A scheduled job cannot commit
  straight to `main`. It can push a `queue-*` branch and let the train land it. See
  [`LANDING.md`](../rules/LANDING.md) and
  [`AGENT_RULES_GENERATED_FILES.md`](../../AGENT_RULES_GENERATED_FILES.md).

### The three real options

1. **Scheduled job regenerates, pushes a `queue-*` branch, and lets the train land it.**
   - What it needs: a new scheduled workflow; a fresh checkout of `origin/main`; run the chosen
     generators; exit 0 without a branch when the tree is unchanged; otherwise commit the changed
     files and push to a unique `queue-<unix_ms>-<shortsha>` branch. A `concurrency` group stops
     two runs overlapping.
   - Permissions: `contents: write` on the job for the branch push. With the default
     `GITHUB_TOKEN`, a pushed branch does not start `on: push` workflows, so the 5-minute
     `land-queue.yml` cron picks it up; to start the train immediately, mint a token with
     `actions/create-github-app-token` from `MERGE_TRAIN_APP_ID` and
     `MERGE_TRAIN_APP_PRIVATE_KEY`. The train itself still owns `main`; the job never pushes
     `main`.
   - What I could not confirm: whether this repo's ruleset lets `GITHUB_TOKEN` with
     `contents: write` push to `queue-*`; whether repo/org secret policy allows a new workflow to
     read `MERGE_TRAIN_APP_ID` / `MERGE_TRAIN_APP_PRIVATE_KEY`; and whether a generated docs-only
     queue branch is always free of a conflict when another chat changes the same generated file
     (the train's `merge=ours` plus `post-git-merge.sh` rebuild is the mitigation, not a proof for
     every path).

2. **Scheduled check rebuilds in memory and files an issue when the committed file is stale.**
   - What it needs: a new scheduled workflow that runs the check modes, for example
     `verify:wire-index`, `verify:ask-index`, `verify:knowledge-base`, `verify:modules`,
     `verify:inventory`, `verify:remaining-work`, `verify:agent-config` and
     `verify:changelog-modules` (plus the two drift tests for `adminWorkflows.ts` and
     `adminPlanRunSummary.ts` if they are in scope). It updates one rolling GitHub issue with the
     stale file, the command that fixes it and the tree SHA. It writes no repository file, pushes
     no branch and opens no PR. A human or agent then runs the generator and lands the fix through
     the train.
   - Permissions: `contents: read` and `issues: write`; default `GITHUB_TOKEN`; no secrets. This
     is the same shape as Doc Index Check, Weekly Doc Sweep and the other report jobs.
   - What I could not confirm: the exact list and runtime of the check commands that can run
     together in one job; whether the existing `reusable-doc-generators.yml` caller is usable for
     this (it is still commented out in `repo-ops.yml` and has `commit-changes: false`); and
     whether a rolling issue gets read in time before a chat fixes the file by hand.

3. **Generate at build time instead of committing the generated files.**
   - What it needs: moving generation into the Vite/deploy build, removing or rewriting the
     `verify:*` gates that compare committed copies, retiring the `merge=ours` / `post-git-merge`
     plumbing and `scripts/merge-integrity.json` regenerated paths for the moved files, and
     changing tests and docs that import or link the committed files. `src/app/adminWorkflows.ts`
     and `src/app/adminPlanRunSummary.ts` are imported as committed TypeScript modules, and the
     wire/ask indexes and generated docs are read on GitHub by people and tools.
   - Permissions: likely no new secret for a docs-only build, but it needs code, config and
     workflow changes that this design job may not make.
   - What I could not confirm: whether every generator can run inside the deploy build within the
     build budget and timeout; how the app would get `adminWorkflows` and `adminPlanRunSummary`
     at runtime without committed modules; and how readers would browse `MODULES.md` or the team
     indexes if they are no longer tracked. I did not prototype this option.

### Failure modes I found while reading

- **Shared-docs race on the wire.** All agent chats write to one shared `docs/agent/team/wire/chats.md`
  (the six person files are separate). Several chats can append in the same minute. `.gitattributes`
  marks `wire/*.md` as `merge=union`, so both entries usually survive, while
  `docs/agent/team/wire/INDEX.md` is `merge=ours` and is rebuilt by `post-git-merge.sh`. A chat that
  regenerates its index before another chat's entry lands holds a stale index locally; if that
  index reaches a tree without the post-merge rebuild, the committed index names an older entry
  and can fail `verify:wire-index` or show a wrong row. On the train the rebuild corrects it; the
  risky path is any landing that skips the hook or the gate.
- **An index that names an entry whose author file changed in the same minute.** Entry clocks have
  minute resolution. A job can read an author file, generate an index row, and then another commit
  can change or add an entry in that file in the same minute. The merged index is rebuilt from the
  merged author files, so the train's rebuild picks the merged state, but a branch that lands the
  index without a rebuild can name an entry that is no longer newest, and a same-minute tie is
  decided by file order. The same race applies to `ask/INDEX.md`.
- **`queue-*` branch name collisions.** The train drains every `queue-*` branch. A fixed name such
  as `queue-recurring` collides with the next run, a retry, or another chat. A non-force push is
  rejected; a force push would overwrite another queued branch. `scripts/land.ts` uses
  `queue-<unix_ms>-<shortsha>` and no `/` (a slash would not match the workflow's `queue-*`
  trigger). A failed branch becomes `failed-<id>`, so a repeated name can also collide with an
  existing quarantine branch.
- **A refused or quarantined job landing.** If the job lacks `contents: write`, the push is
  refused; no branch exists and `main` is untouched. If the branch is pushed but the merge
  conflicts or a gate is red, the train quarantines it to `failed-<id>`, deletes the `queue-*`
  branch, posts a `merge-train` commit status with `failure` and a description naming the
  `failed-*` branch and the reason, and the `land-queue` run exits non-zero with
  `NOT GREEN: quarantined ...`. A job that runs `npm run land` sees that failure and exits 1; a
  scheduled job needs its own failure report (an issue or a red run) because nobody is polling it.
  If the train's App secrets are unset, a scheduled `land-queue` poll skips cleanly and the queue
  branch waits. A branch the train cannot prove on `main` ends `unverified`, stays queued, and the
  run is non-green.
- **Push event suppression.** A branch pushed with the default `GITHUB_TOKEN` does not trigger the
  `on: push` run of `land-queue.yml`; it waits for the 5-minute cron poll. That delay widens the
  staleness window for the wire and ask indexes.

### What only Kim can grant or decide

- **Option 1 with the default token:** the workflow's `contents: write` permission (and
  `issues: write` if it should file a failure report); repo or org Actions settings that allow a
  workflow to push branches; and any ruleset exception that would otherwise block `GITHUB_TOKEN`
  from pushing `queue-*`. Kim also decides whether to approve a new workflow file under
  `.github/workflows/`.
- **Option 1 with the Merge Train App token:** the App itself, its installation on this repo, and
  its three permissions set to read and write: **Contents** (`contents`), **Actions** (`actions`)
  and **Commit statuses** (`statuses`). The repo secrets are already named
  `MERGE_TRAIN_APP_ID` and `MERGE_TRAIN_APP_PRIVATE_KEY`; Kim decides whether a new workflow may
  read them.
- **Option 2:** no secret; `contents: read` and `issues: write` on the default `GITHUB_TOKEN`, and
  permission to create or update a rolling issue label if the repo restricts labels.
- **Option 3:** no new grant is obvious, but it needs edits to build config, scripts, gates,
  `.gitattributes` and workflows. Only Kim should choose to widen the change surface that far.

### Recommendation and smallest first step

**Recommendation: Option 1, limited first to the two team indexes and later to the safe
catalog refreshes.** It is the only option that actually removes the hand rebuild while keeping
`main` single-writer. The train already rebuilds both indexes from the merged author files after
every landing (and skips build checks on a docs-only diff), so a job that pushes only a fresh
`docs/agent/team/wire/INDEX.md` and `docs/agent/team/ask/INDEX.md` changes the same trusted path
that already protects the wire race. The existing report-only jobs stay useful as monitors, and
Option 2 remains the fallback if Kim prefers no new write permission at all.

**Smallest first step that proves it without risking `main`:** add a `workflow_dispatch`-only job
(not yet on a schedule) that checks out fresh `origin/main`, runs `npm run wire:index` and
`npm run ask:index`, exits 0 with no branch when `git status --porcelain` is empty, and otherwise
commits and pushes only those two files to a unique `queue-<unix_ms>-<shortsha>` branch using the
default `GITHUB_TOKEN` with `contents: write`. Run it by hand on a clean tip (expect no branch,
proving the no-op) and on a tip with one test index change (expect one branch to appear, the train
to land it, and no `main` push by the job). If the default token is refused, the job fails before
touching `main`; that result tells Kim exactly whether the App token route is needed. Only after
that is green should the same job move to a schedule and take on `knowledge:write` and the
catalogs.

## PART 2 — FOR AI / DEVELOPERS

**Branch.** `freebuff/faf796259a8e5bc0aab80be4` from fresh `origin/main` `7055c9420` (fetched
2026-12-19). The request's starting tip was `bcb6c0c7a`.

**Sources read.** All scheduled workflows in `.github/workflows/`, especially
`nightly-upkeep.yml`, `doc-index-check.yml`, `owner-register-digest.yml`,
`report-failed-branches.yml`, `weekly-doc-sweep.yml`, `orphan-docs-retired-cards.yml`,
`repo-ops.yml`, `cleanup-failed-branches.yml`, `land-queue.yml`, `ci.yml` and
`deploy-pages.yml`; `scripts/merge-train.ts`, `scripts/land.ts`, `scripts/post-git-merge.sh`,
`scripts/merge-integrity.json`, `scripts/run-gates.ts`, `scripts/gates.json`,
`scripts/lib/teamWire.ts`, `scripts/lib/teamAsk.ts`, `scripts/wire-index.ts`,
`scripts/ask-index.ts`, `scripts/wire-append.ts`, `scripts/ask-append.ts`,
`scripts/verify-wire.ts`, `scripts/verify-wire-index.ts`, `scripts/verify-ask.ts`,
`scripts/verify-ask-index.ts`, `scripts/knowledge-base.ts`, `scripts/list-modules.ts`,
`scripts/changelog-modules.ts`, `scripts/workflow-catalog.ts`, `scripts/hidden-payload-manifest.ts`,
`scripts/verify-inventory.ts`, `scripts/plan-run-summary.ts`, `scripts/remaining-work.ts`,
`scripts/regen-agent-config.ts`, `scripts/nightly-upkeep.ts`, `scripts/audit-docs.ts`,
`scripts/verify-agent-doc-links.ts`, `package.json`, `.gitattributes`,
`docs/AGENT_RULES_GENERATED_FILES.md`, `docs/agent/rules/LANDING.md` and the existing offload
state page.

**Confirmed generator behaviour on unchanged `origin/main` `7055c9420`.** Each command below was
run, then `git status --porcelain` was read and the tree restored to clean:

| Command | Output file(s) | Dirty files after run |
| --- | --- | --- |
| `npm run wire:index` | `docs/agent/team/wire/INDEX.md` | 0 |
| `npm run ask:index` | `docs/agent/team/ask/INDEX.md` | 0 |
| `npm run knowledge:write` | `KNOWLEDGE_BASE.md` | 0 |
| `npx tsx scripts/list-modules.ts --write` | `MODULES.md` | 0 |
| `npm run changelog:modules -- --write` | `CHANGELOG.md`, newest fastlane changelog | 0 |
| `npm run workflows:write` | `src/app/adminWorkflows.ts` | 0 |
| `npx tsx scripts/verify-inventory.ts --write` | `EXTRACTION_INVENTORY.md` | 0 |
| `npm run plan-run-summary -- --write` | `src/app/adminPlanRunSummary.ts` | 0 |
| `npm run plans:index -- --write` | `docs/agent/state/REMAINING_WORK.md` | 0 |
| `npm run regen:agent-config` | 9 primers, `AGENT_READING_MAP.md`, `PLATFORM_RULES_FINDINGS.md` | 0 |
| `npm run payloads:write` | `scripts/hidden-payload-manifest.json` | 0 |

`npm run verify:gates` has 56 entries in `scripts/gates.json`; the generated-file gates among them
are `verify:modules`, `verify:module-hidability`, `verify:inventory`, `verify:changelog-modules`,
`verify:knowledge-base`, `verify:remaining-work`, `verify:agent-config`, `verify:wire-index` and
`verify:ask-index`. `adminWorkflowsCatalog.test.ts` and `adminPlanRunSummary.test.ts` are suite
drift guards rather than `gates.json` entries.

**Train behaviour relevant to this design.**

- `land-queue.yml` triggers on `push` to `queue-*`, `schedule` `*/5 * * * *`, and
  `workflow_dispatch`; it skips a scheduled poll when `MERGE_TRAIN_APP_ID` or
  `MERGE_TRAIN_APP_PRIVATE_KEY` is unset, and skips when no `queue-*` branch exists.
- `merge-train.ts` merges `queue-*` branches in `listQueueBranches` order (`localeCompare`), runs
  `scripts/post-git-merge.sh`, commits any render changes with
  `chore(registry): auto-claim, renumber, and rebuild renders`, runs `verify:gates -- --skip-build`
  plus `preflight:lint` and `gen-preflight.mjs`, then runs `verify:audit-budget -- --build` and
  `verify:bundle-budget -- --reuse-keeper-dist` unless the diff is strictly non-bundled. A
  `docs/` only diff skips the build checks; a change to `src/app/adminWorkflows.ts` or
  `src/app/adminPlanRunSummary.ts` does not skip them.
- A conflict in a path listed in `scripts/merge-integrity.json#regeneratedPaths` is resolved with
  `git checkout --ours` and then the render is rebuilt; a conflict in any other path quarantines
  the branch to `failed-<id>` and deletes the `queue-*` branch.
- `post-git-merge.sh` calls `npm run wire:index` and `npm run ask:index` in that order after
  `knowledge:write` and `plans:index`, then `regen:agent-config`, `rules:load` and
  `plans:claim reconcile`. It does not call `workflows:write`, `payloads:write` or
  `changelog:modules`.
- `nightly-upkeep.ts` only runs `knowledge:write`; it force-pushes `nightly-upkeep/refresh` and
  `backup/nightly-upkeep-state`, opens or edits one PR, and never pushes `main`. Its PR is not a
  `queue-*` branch, so it is outside the automatic train drain.

**What was not done.** No change to `.github/workflows/`, `scripts/`, `prompts/`, deploy files,
`AskKim/Pedigree`, ceilings or budgets; no new workflow, script or test; no code or gate change.

**Checks run for this page.** Recorded in the `chats` wire entry: `npm run wire:index`,
`verify:wire`, `verify:wire-index`, `audit:docs -- --check` and `verify:agent-doc-links` on this
branch's tree, plus the doc-only changes in this page's README rows. `verify:gates` was not run in
full locally; the Merge Train run on the queue branch is the gate proof for this docs landing.
