# Workflow Deployment

Created: November 22, 2026 (10:15 PM CST) | Last Edited: December 10, 2026 (owner decisions through November 30, 2026, the dependency deferral list, and the workflow counts and measured figures refreshed against the tree)

Saved to `docs/WORKFLOW_DEPLOYMENT.md` on 2026-11-28 and updated the same day to the owner's rollout decisions. The authoritative source for these workflows is `.github/workflows/reusable-*.yml` in this repository. Both plan files that specified them (`plan-primary-workflows.md`, `plan-secondary-workflows.md`) were folded into this guide and deleted on 2026-11-28, once every workflow they listed had shipped; the per-workflow record below replaces them.

> **Owner decisions applied 2026-11-28**
> - **Local reusable library.** Workflows live in `.github/workflows/reusable-*.yml` and callers use `./.github/workflows/reusable-<name>.yml`. A tag-pinned central repository is a later option, not the current source.
> - **Resource caps:** Node `--max-old-space-size=1536` and Gradle `-Xmx1536m`. The earlier `4096` / `-Xmx3072m` values were stale and are replaced below.
> - **Consolidated maintenance runs Sunday 02:00 UTC** (`0 2 * * 0`). `security-audit.yml` keeps its Monday `0 6 * * 1`, and `codeql.yml` (added 2026-12-08) takes Monday `0 5 * * 1`, so an hour separates those two and no job shares a slot.
> - **Nothing that touches `release` is wired.** Pages already serves `release`; `deploy-pages.yml`, `release.yml` and `build-android-apk.yml` stay exactly as they are.
> - **Node comes from `.nvmrc` (2026-11-29).** The runtime major is declared once, in `.nvmrc` (`22`, matching `@types/node` ^22), with `engines.node: ">=22"` in `package.json`. Every `actions/setup-node` step reads `node-version-file: .nvmrc`, and the reusable workflows take a `node-version-file` input defaulting to `.nvmrc` instead of a `node-version` string, so a future bump edits one file. The 25 hardcoded `"22"` literals are gone; `npm run verify:sweep-hygiene` now fails when `.nvmrc` and `engines.node` name different majors, or when `.nvmrc` stops being a bare major. The file deliberately holds the **major**, never a patch: `setup-node` resolves the newest 22.x LTS on every run, so a runner patch release needs no commit, and the same job's `npm test` and `npm run lint` catch any drift it brings — `22` is two majors ahead of the Node 20 AI Studio still writes, and keeping `.nvmrc`/`engines.node` major-only with no `engine-strict=true` keeps platforms on slightly different 22.x minors installing, which is why a pinned patch was rejected (owner decision, 2026-11-29; the major moved from 26 to 24 on 2026-12-04 and from 24 to 22 on 2026-12-05). AI Studio's own runtime does not read `.nvmrc`, so an AI Studio boot can still be on 20; CI is the authority on what ships.
> - **`deploy-pages.yml` is manual only in this repository (owner decision, 2026-11-30).** This copy has no `push` trigger at all: AI Studio can only write to `main`, this copy becomes the `release` branch, and `release` is deliberately kept a version and a half behind while testing. Every publish here is a `workflow_dispatch` press, the `guard` job still skips cleanly in a repository with no Pages site or with a branch Pages source, and the Merge Train adds one `workflow_call` per drain. `verify:pages-publication` fails if a `push` trigger returns here. The same file name also sits in the live repo, where the `release` copy starts on a push — [what publishes what](./DEPLOY_WHAT_PUBLISHES_WHAT.md).
> - Paste corruption from the original export was repaired on save: Google Docs header removed, private-use block markers stripped, flow diagrams re-aligned, and the broken `... ]; principle` guard line restored to `... ]; then`.

## PART 1 — FOR HUMANS

This is the reference for every automated job in the repository: what starts each one, what it
checks, and which local command mirrors it. It records the owner's rollout decisions, including the
manual-only Pages publish and the single `.nvmrc` Node version every job reads.

## PART 2 — FOR AI / DEVELOPERS

## Overview & Purpose

This operational guide details the end-to-end lifecycle for developing, testing, staging, and deploying reusable GitHub Actions workflows across The Free Pedigree Project and future satellite pedigree sites.

While the reusable workflows under `.github/workflows/reusable-*.yml` carry the individual job parameters and step logic, this document establishes the deployment patterns, execution guards, resource caps, and branch flow strategies required to roll them out reliably without risking service disruptions or repository corruptions.

## Canonical Workflow Sourcing & Repository Layout

To prevent workflow sprawl and drift across multiple repositories, all standard CI/CD operations adhere to a clear inheritance topology.

### Organization Topology vs. Dedicated Branch Sourcing

- **Local Reusable Library (current):** Reusable definitions live in this repository at `.github/workflows/reusable-*.yml`, and callers invoke them as `uses: ./.github/workflows/reusable-build.yml`. The library travels with the tree, which is what makes the eventual fork-and-reuse extraction possible without rewriting every `uses:` line.
- **Central Template Repository (future option):** Once a second repository consumes these files, the same definitions can be published as `pedigree-org/github-workflows` and called with a tag-pinned reference (e.g., `uses: pedigree-org/github-workflows/.github/workflows/reusable-build.yml@v1`). That move is additive: the files are identical, only the reference changes.
- **Thin Caller Pattern:** Target repositories maintain minimal caller workflows under `.github/workflows/ci.yml` or `.github/workflows/deploy.yml`. Callers define trigger events, environment bindings, and explicit inputs, delegating all structural steps to the reusable templates.

### Non-Breaking Input Contracts

Reusable workflows must maintain backward compatibility across all invocation targets by adhering to strict input conventions:

- **Explicit Defaults:** Every optional input must define a safe fallback value (e.g., `dry-run: true`, `fail-on-error: false`).
- **Additive Changes Only:** New operational flags must be optional. Removing inputs or altering existing parameter semantics requires a major version tag bump (`v1` to `v2`).
- **Strict Type Safety:** Inputs are strictly typed as `boolean`, `string`, or `choice` within the workflow interface to prevent command injection or execution failures downstream.

| Parameter Type | Interface Rule | Default Standard | Risk Mitigation |
| --- | --- | --- | --- |
| Action Flags | `boolean` | `true` for dry runs | Prevents unintended mutation on initial run |
| Path References | `string` | `"./"` | Normalizes build root directories |
| Execution Modes | `choice` | First option is non-destructive | Enforces passive evaluation by default |

## Shipped Library (2026-11-28)

Twenty-four reusable workflows and twenty-one top-level workflows exist. Fifteen of the reusable files are called today; the other nine are deliberate templates: they work, nothing calls them, and each one either writes to a repository or needs a credential this repository does not have.

### Callers & Top-Level Helpers

| Workflow | Triggers | Purpose |
| --- | --- | --- |
| `orphan-docs-retired-cards.yml` | `workflow_dispatch`, weekly `41 2 * * 0` (Sunday 02:41 UTC) | Lists tracked `docs/**/*.md` pages with no inbound link and no index mention, and wake cards whose chat label is retired, on fresh `main`; reports paths and reasons in one rolling issue labelled `orphan-docs-retired-cards` (short clean result when empty); read-only, never pushes `main` or opens a PR |
| `weekly-doc-sweep.yml` | `workflow_dispatch`, weekly `23 2 * * 0` (Sunday 02:23 UTC) | Runs the full `check:doc-claims`, `verify:agent-doc-links` and `audit:docs -- --check` sweep on fresh `main`, lists findings with file paths in one rolling issue labelled `weekly-doc-sweep` (short clean result when all pass); read-only, never pushes `main` or opens a PR |
| `ci.yml` | `push` (ignores `queue-*`, `failed-*`, `backup/*`), `pull_request` | Full suite (`verify:coverage`), all `scripts/gates.json` gates, builds, mobile reflow, `schema-guard` |
| `ci-reusable.yml` | `pull_request` → `main`, `workflow_dispatch` | Reusable trial: changes, lint-workflows, guard, build, pwa-audit, android-apk, roundtrip, license-check, smoke |
| `land-queue.yml` | `push` (`queue-*`), `*/30` cron, `workflow_dispatch` | Single-writer Merge Train (`scripts/merge-train.ts`); skips polls cleanly when secrets or queue are empty |
| `guardrails.yml` | `push` (ignores transient/backup), `pull_request`, `workflow_dispatch` | Parallel `reusable-actionlint.yml` + YAML/protected-folder/React-entrypoint checks |
| `preflight.yml` | `push` (ignores transient/backup), `pull_request`, `workflow_dispatch` | Zero-install PreFlight manifest & context validation |
| `repo-ops.yml` | `workflow_dispatch`, weekly `0 2 * * 0` (Sunday 02:00) | health (`auto` Pages probe / `workflow` mode), hygiene, web-extras, security-data |
| `promote-to-pedigree.yml` | `workflow_dispatch` | Cross-repo `main` promotion (`dry_run: true`, timestamped source/target backup branches, keeps the two newest per repo after a successful push and prunes older `backup/pre-promote-*` backups; `PEDIGREE_PROMOTE_TOKEN` or `DEV_REPO_PUSH_TOKEN`) |
| `push-to-dev-repo.yml` | `workflow_dispatch`, `workflow_call` | Reusable dev-repo launcher: resolves or auto-creates a dev repo and pushes `main` to it (`dry_run: true` default); keeps the two newest backups on the dev repo after a successful push and prunes older `backup/pre-dev-sync-*` backups |
| `ai-studio-1-launch-dev-repo.yml` / `ai-studio-2-sync-back-pr.yml` | `workflow_dispatch` | Lean (<1,000 file) AI Studio snapshot push (`dry_run: true` default) and PR sync-back (`anchor: snapshot` default roots the PR branch at the original `main` snapshot commit; `anchor: latest` uses the current `main` tip) |
| `doc-index-check.yml` | `workflow_dispatch`, `53 9 * * *` (daily 09:53 UTC) | Checks on fresh `main` that every `docs/agent/state/*.md` and `docs/agent/findings/*.md` page has its row in the `docs/agent/README.md` tables and its entry in `docs/README.md` (via `npm run audit:docs`), that no README entry links a missing state or findings page, and that every page named by a rule in `docs/agent/rules/` exists; updates one rolling issue labelled `doc-index-check` (including a clean report); read-only, no branch or file write |
| `owner-register-digest.yml` | `workflow_dispatch`, `27 9 * * *` (daily 09:27 UTC) | Runs `npm run verify:human-register` and `npm run owner:queue` on fresh `main`, lists open rows split into hard and soft with one-line asks, flags moved evidence anchors or closed tracked plans, and updates one rolling issue labelled `owner-register-digest` (including a clean report); report-only, never edits the register or any file |
| `cleanup-failed-branches.yml` | `workflow_dispatch` (`dry_run: true`, `min_age_hours: 24`), `17 */6 * * *` (every 6 hours, real cleanup) | Fetches fresh `origin/main` and deletes `failed-*` branches older than the grace period when all their changes are already on current main (`git cherry` has no `+` lines, including patch-equivalent and merge-only branches); keeps any branch with a `+` line or fetch/ref error, the two named branches and every other prefix, and updates one rolling issue with the kept-unmerged list |
| `report-failed-branches.yml` | `workflow_dispatch`, `47 8 * * *` (daily 08:47 UTC) | Report-only refresh of `failed-*` branches still unmerged with fresh `origin/main` and origin heads using the cleanup script's dry-run `git cherry` check; lists age and the failed gate when known, notes the three needs-a-call branches, comments only on the existing `failed-branch-cleanup` rolling issue, and never deletes a branch or opens a new issue |
| `export_repo_to_md.yml` / `unzip.yml` | `workflow_dispatch` | Thin caller for `scripts/export-repo-to-md.py` (`commit_to_repo: false` default) and zip-slip-guarded unpacker (`dry_run: true` default) |

### Wired library

| Workflow | Notes |
| --- | --- |
| `reusable-paths-filter.yml` | Diffs `origin/$GITHUB_BASE_REF…HEAD` via `execFileSync` (guards single-commit checkouts) |
| `reusable-build.yml` | `typecheck-command: npm run lint`; commands pass via `env:`; heap capped at 1536 MB |
| `reusable-pwa-audit.yml` | `require-local-only: false` (legitimate external links); gzip budget 2,900 KB, advisory; reads `.nvmrc` |
| `reusable-repo-guard.yml` | PR-only (`execFileSync`). Protected paths (`allow-infra-edit` override) and `*-wrapper` confinement |
| `reusable-android-apk.yml` | Stages `dist/` into `app/src/main/assets/www/` before Gradle; env-routed `gradle-task` |
| `reusable-dco.yml` | `Signed-off-by:` check on every non-merge PR commit (DCO 1.1); bot commits skipped and push events deliberately unchecked. Called by `ci-reusable.yml` |
| `reusable-actionlint.yml` | Pinned to actionlint 1.7.12 with `shellcheck --severity=warning`; wired in `guardrails.yml` & `ci-reusable.yml` |
| `reusable-roundtrip-test.yml` | Scoped to the five backup/import/export suites |
| `reusable-schema-guard.yml` | Blocking, called from `ci.yml` on push and pull_request via `execFileSync` |
| `reusable-license-check.yml` | AGPL-3.0 substring check; SPDX headers off by default |
| `reusable-smoke-test.yml` | `workflow_dispatch` only; auto-detects Pages or `package.json#homepage` when `site-url` is blank; Playwright `1.65.1`; waits for `navigator.serviceWorker.ready` before cutting network |
| `reusable-repo-health.yml` | Six checks using `RUNNER_TEMP` & `execFileSync`; handles `auto` live URL and `workflow` Pages builds without false alerts |
| `reusable-build-hygiene.yml` | Cache warm, bundle delta, expired artifacts (`RUNNER_TEMP`), branch pruning (`dry-run: true` default) |
| `reusable-web-extras.yml` | Determinism (`RUNNER_TEMP`) and media sizes; Lighthouse and sitemap off |
| `reusable-security-data.yml` | Secret scan, advisory audit, pinned `license-checker@25.0.1` check, JSON validation |

**Dependency deferrals live in `.github/repo-health.json`.** The weekly digest in `reusable-repo-health.yml` reads that file: a package in `deferredMajor` prints as a held-back major bump, not a finding. An entry applies only while the package's newest major is above the `.nvmrc` major. When `.nvmrc` reaches that major, the digest says the entry is stale and asks for its removal, so no deferral is permanent. Add or remove a deferral in that one file, never in the workflow.

### Templates (shipped, deliberately unwired)

| Workflow | Why unwired |
| --- | --- |
| `reusable-release.yml` | `release.yml` is the live tag pipeline |
| `reusable-branch-promote.yml` | Writes to `release`; refuses live branches unless explicitly overridden; `dry-run: true` default |
| `reusable-archive-snapshot.yml` | Creates and deletes tags; `dry-run: true` default prints the plan |
| `reusable-pii-scrub.yml` | No fixture directories in this repository |
| `reusable-triage-engine.yml` | Both modes write, and it needs an issue-context caller |
| `reusable-docs-sync.yml` | Commits documentation; `commit-changes: false` is the safe mode |
| `reusable-doc-generators.yml` | Writes references or uploads screenshots (`playwright-version: 1.65.1`); `commit-changes: false` |
| `reusable-repo-transfer.yml` | Uses `secrets.token`, `GIT_ASKPASS`, zip-slip checks, and `protect-branches` guard on `mirror-push` |
| `reusable-community-ops.yml` | Comments on and closes issues; `stale-needs-info` job condition fixed for scheduled callers |

### Input overrides this repository needs

| Input | Plan default | Here | Why |
| --- | --- | --- | --- |
| `typecheck-command` (§2.1) | `npx tsc --noEmit` | `npm run lint` | `lint` *is* `tsc --noEmit` |
| `test-command` (§2.6) | `npm test -- --run` | `npm test -- <five suites>` | `test` is already `vitest run`; the filter keeps the job on round-trip suites |
| `max-gzip-kb` (§1.3) | `500` | `2900`, advisory | Measured 2,334 KB gzip total on 2026-12-10, so 2,900 leaves about 24% headroom |
| `site-urls` (§1.1) | `[]` | `vars.LIVE_SITE_URLS \|\| 'auto'` | Auto-probes the active repository's GitHub Pages URL when configured (or skips cleanly without filing a false issue) |
| `docs-globs` (§1.1) | `README.md,CONTRIBUTING.md,docs` | add `ARCHITECTURE.md`, `ROADMAP.md` | Both carry external links |
| `source-dirs` (§1.2) | `src,android-wrapper` | `scripts,android-wrapper` | `MODULES.md` is generated from `src` and gated by `verify:modules` |
| `architecture-doc` (§1.2) | `docs/ARCHITECTURE.md` | `ARCHITECTURE.md` | Kept at the root here |
| `manifest-path` (§1.2) | `public/manifest.webmanifest` | `dist/manifest.webmanifest` | Generated by vite-plugin-pwa |
| `asset-dirs` (§2.2) | `src/assets` | `public` | No `src/assets` in this repository |
| `types-glob` (§3.3) | `src/types` | `src/domain` | No `src/types` |
| `protect-branches` (§2.1) | `main,release,gh-pages` | `main,release` | Pages publishes through Actions from `release`; no `gh-pages` branch is used |

### How a workflow change is verified

`npm run verify` does not lint workflow YAML; `guardrails.yml` and `ci-reusable.yml` run `reusable-actionlint.yml` (`actionlint` + `shellcheck --severity=warning`) on every push and PR, and any PR touching `.github/workflows/**` needs the `allow-infra-edit` label.

### Local execution trial (2026-11-28)

Every `run:` block in the eight secondary workflows was executed against this tree with the caller's real inputs, a stubbed `gh`, and substituted `${{ }}` values. Running them found five defects that parsing could not:

| Where | Defect | Fix |
| --- | --- | --- |
| `repo-health` | A `'` inside a regex character class closed the shell quoting around `node -e`, so the step died on a syntax error before doing anything | Regex is now a URL-character whitelist with no quotes or backticks |
| `repo-health` | The URL extractor swallowed markdown syntax: `[![badge](x.svg)](https://y)` produced `x.svg)](https://y` and two false 404s | Brackets and parentheses dropped from the allowlist, trailing punctuation trimmed |
| `repo-health` | Root-absolute links (`/Pedigree/`) were resolved as filesystem paths, flagging `dist/404.html` | Site paths resolve under `dist/`, and under `dist/` with the first segment dropped |
| `repo-health` | 88 separate pinning lines turned the digest into a wall of text | One summary line: `N of M uses: entries pin a moving tag`, first six named |
| `docs-sync` | Archived AI Studio exports hold broken relative links and regex fragments that look like links | New `exclude-globs` (default `docs/archive,node_modules`) and a brace filter |
| `doc-generators` | The write step staged all of `docs/` and committed regardless of which file the mode produced | Stages only the mode's own output path, and skips paths outside the workspace |

Two findings about the repository rather than the workflows:

- **The build embeds timestamps in two manifests.** `dist/assets/prompts-manifest.json` (`scannedAtIso`) and `dist/build.json` (`builtAt`) differ between two builds of the same commit by design (`vite.config.ts`). `repo-ops.yml` passes `determinism-ignore: prompts-manifest.json,build.json`, which logs them as timestamped-by-design instead of failing.
- **Every `uses:` entry pins a major tag** (`actions/checkout@v7` and friends) rather than a commit SHA. The digest reports this every week by design; pinning is a supply-chain decision, not something a workflow should silently rewrite.

## Phased Development & Rollout Sequence

Workflows must be deployed incrementally across target repositories to ensure system stability and validate resource usage.

```text
Phase 1: Core CI Pipeline
(reusable-repo-guard, reusable-build, reusable-pwa-audit)
       │
       ▼
Phase 2: Distribution & Syncing
(APK releases, split-repo syncs)
       │
       ▼
Phase 3: Extended Operations
(Nightly link checks, dependency updates, backup verification)
```

### Rollout Timeline

**Phase 1: Core Quality & Verification (Initial 2–3 High-Impact Callers)**

- Deploy `reusable-repo-guard.yml`, `reusable-build.yml`, and `reusable-pwa-audit.yml`.
- Focus on non-destructive validation: file integrity checks, bundle compilation, and offline manifest verification.
- Execute exclusively on `pull_request` triggers and manual `workflow_dispatch`.

**Phase 2: Binary Artifacts & Repository Synchronization**

- Roll out APK build pipelines, platform bundlers, and split-repository synchronization routines.
- Enable artifact upload steps with defined retention windows.
- Deploy split-sync routines with advisory dry-run flags enabled to log pending changes without executing commits.

**Phase 3: Secondary Operations & Maintenance**

- Activate scheduled maintenance tasks, including automated dependency checks, deep link audits, and offline dataset validation.
- Schedule execution off-peak to conserve GitHub Actions runner concurrency limits.

## Testing & Verification Lifecycle

Before enforcing any workflow as a required status check in GitHub protected branches, it must complete a three-tiered validation process:

1. **Feature Branch Sandbox:** Test new workflow features inside an isolated feature branch (`feature/ci-updates`). Trigger via `workflow_dispatch` or `push` events targeting the feature branch.
2. **Advisory Staging Run:** Deploy the caller to the `staging` or `main` branch with `fail-on-error: false` or advisory logging. Verify runner times, memory consumption, and output correctness.
3. **Protected Status Enforcement:** Once verified over a minimum of 5 successful runs, promote the check to required status in the repository's branch protection rules.

### Branch Protection: Current State

Recorded 2026-11-28 from the repository settings. Before this date nothing was protected: the classic "Branch protection rules" page was empty and no ruleset existed, so `main` and `release` both accepted direct pushes, force-pushes and deletion.

| Branch | Ruleset | In force | Not in force |
| --- | --- | --- | --- |
| `main` | `Main` (Active) | Restrict deletions, Block force pushes | Require a pull request, required status checks, required deployments, signed commits, code scanning |
| `release` | `Release` (Active) | Restrict deletions, Block force pushes | everything else — and it currently matches no branch (see below) |

- The `Main` ruleset targets `Default` (`main`) and restricts direct landings so **`askkim-merge-train[bot]`** (`land-queue.yml` via `npm run land`) is the single writer of `main`; no force-push, no deletion.
- Pull requests into `main` run `reusable-repo-guard.yml` (and the `allow-infra-edit` override) on the review path, while `land-queue.yml` runs `verify:gates` on every merged commit before advancing `main`.
- Required status checks stay off until a PR has produced the check names; with an empty picker the rule would block every merge.
- The `Release` ruleset protects `release` (restrict deletions, block force-pushes) and matches no branch until a `release` branch exists in the repository; the live `release` branch lives on `AskKim/Pedigree`.

### Rotating Dev Repos: No Hardened Protections

A rotating development repository (for example `AskKim/A3-5`) is a copy that a chat replaces, so it keeps deletion and force-push protection only. The pull-request rule, required status checks and the strict `Main` ruleset belong to the permanent home repo `AskKim/Pedigree` alone. Decision record: `2026-12-09-rotating-dev-repos-no-hardened-protections`.

## Branch Promotion & GitHub Pages Deployment Flow

Deployment to public production environments follows a strict promotion strategy anchored on the `main` and `release` branches.

```text
Feature Branch ──[PR]──> main (Build & Validate) ──[Promotion]──> release (Deploy to Pages)
                                                                       │
                                                                       └──[Tag v*]──> GitHub Release (APK / Web Bundle)
```

### Branch Progression Standards

**`main` Branch (Build & Verification Target):**

- Serves as the primary integration branch for development.
- Every pull request to `main` executes `reusable-repo-guard.yml`, `reusable-build.yml`, and `reusable-pwa-audit.yml`.
- Merges to `main` trigger automated validation runs but do not deploy to live GitHub Pages hosting.

**`release` Branch (Production Hosting Target):**

- Serves as the live production deployment branch for GitHub Pages.
- Only fully verified commits from `main` are promoted to `release`.
- In this repository's copy, pushing or merging to `release` publishes nothing by itself: promotion is step one, and a manual **Actions → Deploy to GitHub Pages → Run workflow** press (`deploy-pages.yml`) is step two. That press builds production-optimized bundles, renders PWA assets, and publishes to the GitHub Pages environment. The live repo's `release` copy is the exception: a push to `main` or `release` there starts the publish with no press — [what publishes what](./DEPLOY_WHAT_PUBLISHES_WHAT.md).

**Release Distribution (`release.yml`, manual dispatch only):**

- Every release is a manual **Actions → Release PWA & Android Bundle → Run workflow** press; the run builds the standalone web cold-store bundles, compiles the Android WebView Kotlin wrapper for downloadable APK artifacts, and creates the tag and GitHub Release only when **Also create an official GitHub Release & tag** is ticked.
- `release.yml` still lists `push: tags: v*.*.*`, so a pushed semantic version tag (e.g. `v1.2.0`) would start that same run with no inputs and no press. Never push a release tag; the dispatch creates it.
- Generates standalone web cold-store bundles and invokes the Android WebView Kotlin wrapper compilation to yield downloadable APK artifacts.

## Memory, Runner & Storage Management During Rollout

To maintain optimal runner efficiency and prevent pipeline bottlenecks, workflows must observe resource boundaries.

### Resource & Execution Limits

| Management Vector | Configuration / Flag | Operational Value | Purpose |
| --- | --- | --- | --- |
| Node Engine Limits | `NODE_OPTIONS` | `--max-old-space-size=1536` | Caps the V8 heap so a build cannot exhaust a standard 2-vCPU runner |
| Android Build Heap | `GRADLE_OPTS` | `-Dorg.gradle.daemon=false -Xmx1536m -XX:MaxMetaspaceSize=512m` | Caps JVM memory and metaspace, and leaves no daemon holding runner RAM |
| Repository Fetching | `fetch-depth` | `1` | Forces shallow clones to minimize network transfer time |
| Artifact Storage | `retention-days` | `14` | `reusable-build-hygiene.yml` deletes only artifacts GitHub has already expired, so the window bounds reporting rather than deletion |
| Run Concurrency | `concurrency` | `group: ${{ github.workflow }}-${{ github.ref }}`, `cancel-in-progress: true` | Terminate redundant intermediate build runs |

### Consolidated Schedule Execution

Batch non-critical weekly operations into single scheduled events rather than spawning separate workflow instances.

```yaml
on:
  schedule:
    # Run consolidated maintenance every Sunday at 02:00 UTC
    - cron: '0 2 * * 0'
```

## Rollout Precautions & Operational Safeguards

Deploying automation across multiple pedigree repositories requires strict protection mechanisms to prevent data loss or repository corruption.

### Advisory and Dry-Run Default Modes

- All sync, deployment, and external mutation workflows must initialize with `dry-run: true` or `advisory-mode: true` by default.
- Production write execution must be explicitly enabled via caller inputs or environment-gated workflow parameters.

### Structure Protection Safeguards

Repositories containing custom application code alongside workflow definitions must protect sensitive subdirectories against accidental overwrite during imports or AI-assisted code exports:

- **Protected Subdirectories:** every native shell (`android-wrapper/`, `apple-wrapper/`, `ios-wrapper/`, `desktop-wrapper/`, and any future `*-wrapper/` placeholder) plus `.github/workflows/` must be explicitly listed in repository protection files and excluded from generic import/export scripts. Prefer the glob `*-wrapper/**` over an explicit list so a new shell is protected the day it is created.
- **Automated Guard Step:** Insert a structural sanity check at the start of any sync or update job to abort execution if critical infrastructure directories are modified or missing.

```yaml
- name: Verify Protected Directories
  run: |
    if [ ! -d ".github/workflows" ] || ! ls -d ./*-wrapper >/dev/null 2>&1; then
      echo "Error: Critical infrastructure directory missing or relocated."
      exit 1
    fi
```

### Job Permissions Scoping (Least Privilege Model)

Global permissions at the root of every workflow must be set to `read-all` or `contents: read`. Specific elevated permissions must be declared only within individual jobs requiring them.

```yaml
permissions:
  contents: read

jobs:
  deploy-pages:
    permissions:
      contents: read
      pages: write
      id-token: write
    steps:
      - name: Deploy to GitHub Pages
        # deployment logic
```

### External Network & Link-Check Fault Tolerance

Automated link-checking and external resource verification tasks are subject to third-party rate limits and intermittent network latency.

- **Soft Failure Handlers:** Wrap external network steps in standard retry loops or configure step execution to continue on failure (`continue-on-error: true`) during routine CI builds.
- **Non-Blocking Status:** External link failures must generate warning summaries rather than failing the core pull request integration pipeline unless explicitly flagged for production release audits.

## Adapting Workflows for a New Engine-Based App

Every workflow places repository-specific names and paths near the top of the file (`env:` or `with:`). Most repository slugs, subpaths, and Pages URLs now auto-detect from GitHub metadata (`github.repository`, Pages API, and `package.json#homepage`). When cloning or extracting `@engine/*` into a new app, update only what differs:

1. **App & site overrides (optional — auto-detected by default):**
   - `ci.yml` derives `SUBPATH` automatically from `github.repository` and owner (root `/` for `<owner>.github.io`).
   - `ci-reusable.yml` (`smoke.with.site-url` reads `inputs.site_url` / `vars.SITE_URL` or auto-detects; adjust `pwa-audit.with.max-gzip-kb`, `roundtrip.with.test-command`, `license-check.with.license-id`).
   - `repo-ops.yml` (`health.with.site-urls` auto-detects or reads `vars.LIVE_SITE_URLS`, `expected-pages-branch: workflow`, `health.with.docs-globs`, `web-extras.with.asset-dirs`, `web-extras.with.determinism-ignore`).
   - `promote-to-pedigree.yml` (pass `target_repo` or set `PROMOTE_TARGET_REPO` var/secret; blank target pulls `source_repo` into the current repo).
   - `push-to-dev-repo.yml` & `ai-studio-1-launch-dev-repo.yml` (`env.PROTECTED_REPOS` or `vars.PROTECTED_REPOS`).
2. **Android wrapper (optional):**
   - `build-android-apk.yml` (`env.APP_SLUG`, `env.WRAPPER_DIR`, `env.ASSETS_DIR`)
   - `security-audit.yml` (`env.ANDROID_GRADLE_FILES` — already skips cleanly if no wrapper exists)
   - `codeql.yml` (`env.JAVA_VERSION`, `env.WRAPPER_DIR`, `env.WRAPPER_SYNC_TASK`, `env.WRAPPER_BUILD_TASK`, `env.WEB_BUILD_COMMAND` — the `java-kotlin` job really builds the wrapper, so these tasks must stay in step with `android-wrapper/app/build.gradle.kts`)
3. **Storage & structure guards:**
   - `ci.yml` (`schema-guard.with.schema-globs`, `schema-guard.with.version-file`)
   - `guardrails.yml` (`env.PROTECTED_DIRS`, `env.MASTER_PROMPT`, `env.REQUIRED_ENTRYPOINTS`)
4. **Merge Train (`land-queue.yml`):**
   - `land-queue.yml` (`env.BOT_NAME`, `env.BOT_EMAIL`, or omit `MERGE_TRAIN_APP_ID`/`MERGE_TRAIN_APP_PRIVATE_KEY` secrets — scheduled polls skip cleanly when unconfigured).

