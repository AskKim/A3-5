# `.github/` — CI, Guardrails, Reuse Library & Assistant Instructions

Everything GitHub runs or reads for this repository. For architecture, rollout rules, and adapting workflows to future engine-based apps, see `AskKim/buffy` `WORKFLOW_DEPLOYMENT.md`; for the beginner click-by-click walkthrough, see [`WORKFLOWS_GUIDE.md`](./WORKFLOWS_GUIDE.md).

## Convention (Low-Token Editing & Reuse)
- Every workflow (outside locked live hosting) opens with a compact `PART 1 — FOR HUMANS` / `PART 2 — FOR AI / DEVELOPERS` header and places repo/branch/path constants right at the top (`env:` or `inputs:`).
- Derived apps built on `@engine/*` only need to adjust those top-of-file constants (`env:` / `with:`).

## Top-Level Workflows (21)

| Workflow | Purpose |
| --- | --- |
| `workflows/orphan-docs-retired-cards.yml` | Weekly Sunday (`41 2 * * 0`) and manual report of tracked `docs/**/*.md` pages with no inbound link and no index mention, plus wake cards whose chat label is retired; updates one rolling issue labelled `orphan-docs-retired-cards`, clean or with findings; never edits files, pushes `main` or opens a PR. |
| `workflows/weekly-doc-sweep.yml` | Weekly Sunday (`23 2 * * 0`) and manual full doc sweep: `check:doc-claims`, `verify:agent-doc-links` and `audit:docs -- --check` on fresh `main`, reported with file paths in one rolling issue labelled `weekly-doc-sweep`; never edits files, pushes `main` or opens a PR. |
| `workflows/ci.yml` | Two independent jobs. `verify`: full test suite + coverage floor, all `scripts/gates.json` gates, the keeper build, mobile reflow, `schema-guard`. `build-size`: the keeper build, the chunk graph, hidden-module omission, the audit-build ceiling and both bundle directions — it has no `needs:` on `verify`, so a red gate cannot skip a size check. |
| `workflows/ci-reusable.yml` | Modular PR/dispatch trial calling `reusable-*` (paths filter, actionlint, repo guard, build, PWA audit, APK, round-trip, license, smoke). |
| `workflows/land-queue.yml` | Single-writer Merge Train (`queue-* -> main` via `scripts/merge-train.ts`); skips polls cleanly when unconfigured or idle. After a drain its script asks `deploy-pages.yml` to run once, which publishes the dev Pages site. |
| `workflows/doc-index-check.yml` | Every day at 09:53 UTC (`53 9 * * *`) and manual dispatch: checks every `docs/agent/state/*.md` and `docs/agent/findings/*.md` page has its row in the `docs/agent/README.md` tables and its entry in `docs/README.md` (via `audit:docs`), no README entry is stale, and every page a rule in `docs/agent/rules/` names exists; reports to one rolling issue labelled `doc-index-check` and never edits a repository file. |
| `workflows/owner-register-digest.yml` | Every day at 09:27 UTC (`27 9 * * *`) and manual dispatch: runs `verify:human-register` and `owner:queue` on fresh `main`, lists open rows split into hard and soft with one-line asks, flags moved evidence anchors or closed tracked plans, and updates one rolling issue labelled `owner-register-digest`; report-only, never edits the register or any repository file. |
| `workflows/plans-check.yml` | Every day at 07:37 UTC (`37 7 * * *`) and manual dispatch: checks out `main` and `AskKim/staging`, runs `verify:plans` and `verify:plan-freshness` read-only with the default token and `contents: read`; prints the failing plan file and its one-line fix, never edits files, pushes or opens a PR. |
| `workflows/cleanup-failed-branches.yml` | Every 6 hours (`17 */6 * * *`) real cleanup plus manual dispatch of `failed-*` Merge Train branches: deletes only a branch whose changes are all on current `origin/main` after a fresh fetch (`git cherry` shows no `+` lines, including patch-equivalent and merge-only branches), keeps any branch with a `+` line, a fetch or ref error, the two named branches and every other prefix, and updates one rolling issue with the kept-unmerged list. |
| `workflows/report-failed-branches.yml` | Daily (`47 8 * * *`) report-only refresh of `failed-*` Merge Train branches still off `main`: fresh fetch of `origin/main` and origin `failed-*` heads, reuses the cleanup script's dry-run `git cherry` check, lists unmerged branches with age, old-branch naming and the failed gate from the `merge-train` commit status when known, notes the three needs-a-call branches without marking anything for deletion, and comments only on the existing rolling issue labelled `failed-branch-cleanup` (never opens a new issue, never deletes a branch). |
| `workflows/codeql.yml` | Advanced CodeQL for `actions`, `javascript-typescript` and `java-kotlin`; the wrapper is really built with the PWA staged first, so `:app:verifyWebAssets` passes. |
| `workflows/guardrails.yml` | Fast YAML + `actionlint` + protected folder (`import/`, `export/`, `upload/`, `old/`) + React entrypoint checks. |
| `workflows/preflight.yml` | Zero-install PreFlight manifest & context validation. |
| `workflows/build-android-apk.yml` | Calls `reusable-platform-setup.yml` (`npm test` + `npm run verify:gates` + root PWA build), then packages debug/release Android APKs. |
| `workflows/build-windows-installer.yml` | Manual `workflow_dispatch` caller of `reusable-windows-installer.yml`; uploads `windows-installer-nsis`, `windows-installer-msi` and `windows-portable-zip`, never publishes. |
| `workflows/build-windows-admin-test.yml` | **TEST-ONLY:** manual `workflow_dispatch` caller of `reusable-windows-installer.yml` with the admin-test config and `dev-pages-repo: AskKim/A3-5` (Admin always active, noindex). Uploads `windows-admin-test-installer`, `windows-admin-test-msi` and `windows-admin-test-portable`; never publishes a release, tag or deploy. |
| `workflows/deploy-pages.yml` | **LIVE / OFF-LIMITS:** Manual-only (`workflow_dispatch`) Bun-only GitHub Pages publisher, plus `workflow_call` for the one dev publish step. |
| `workflows/release.yml` | **LIVE / OFF-LIMITS:** Manual/tag dual PWA + Android release bundler with PreFlight wart gate. |
| `workflows/promote-to-pedigree.yml` | Manual cross-repo `main` promotion (`dry_run: true` + `create_backups: true` defaults; uses `PEDIGREE_PROMOTE_TOKEN` or `DEV_REPO_PUSH_TOKEN`, optional `PROMOTE_TARGET_REPO`); after a successful push it keeps the two newest backups per repo and deletes older ones with the same prefix. |
| `workflows/push-to-dev-repo.yml` | Reusable (`workflow_call` + `workflow_dispatch`) dev-repo launcher: resolves or auto-creates a dev repo and pushes `main` to it (`dry_run: true` default); after a successful push it keeps the two newest backups on the dev repo and deletes older ones with the same prefix. |
| `workflows/ai-studio-1-launch-dev-repo.yml` | Manual lean (<1,000 files) snapshot push to a reusable AI Studio dev repo (`dry_run: true` default). |
| `workflows/ai-studio-2-sync-back-pr.yml` | Manual runtime-only sync PR back from an AI Studio dev repo; `anchor: snapshot` (default) roots the PR branch at the original `main` commit for a true 3-way merge (optional `source_sha` override), `anchor: latest` roots it at the current `main` tip. |
| `workflows/repo-ops.yml` | Weekly Sunday health (auto-detected Pages URL & workflow mode), build determinism (`prompts-manifest.json,build.json` ignored), and security-data sweep. |
| `workflows/security-audit.yml` | Weekly Monday & dependency-edit secret-file check, wrapper SDK policy, and `npm audit`. |
| `workflows/export_repo_to_md.yml` | Thin manual caller for `scripts/export-repo-to-md.py` (`commit_to_repo: false` artifact-only default). |
| `workflows/unzip.yml` | Manual zip-slip-guarded archive unpacker (`dry_run: true` default; opens PR on `main`). |

## Shared Reusable Library (`workflows/reusable-*.yml`, 26 modules: 17 wired, 9 templates)
- **Active callers use:** `reusable-actionlint.yml`, `reusable-android-apk.yml`, `reusable-build.yml`, `reusable-dco.yml`, `reusable-license-check.yml`, `reusable-paths-filter.yml`, `reusable-platform-setup.yml`, `reusable-pwa-audit.yml`, `reusable-repo-guard.yml`, `reusable-repo-health.yml`, `reusable-roundtrip-test.yml`, `reusable-schema-guard.yml`, `reusable-security-data.yml`, `reusable-smoke-test.yml`, `reusable-web-extras.yml`, `reusable-windows-installer.yml`.
- **Unwired templates for reuse/derived apps:** `reusable-archive-snapshot.yml`, `reusable-branch-promote.yml`, `reusable-community-ops.yml`, `reusable-doc-generators.yml`, `reusable-docs-sync.yml`, `reusable-pii-scrub.yml`, `reusable-release.yml`, `reusable-repo-transfer.yml`, `reusable-triage-engine.yml`.

## Rules
- **Backup branches keep two.** `promote-to-pedigree.yml` (prefix `backup/pre-promote`) and `push-to-dev-repo.yml` (prefix `backup/pre-dev-sync`) prune only after a successful push, keep the two newest timestamped backups per repo and delete older ones with their own prefix by REST API; a failed listing skips pruning and says so in the step summary.
- **Local equivalents first.** `npm run verify` is the single local command; CI runs the same scripts. A new gate is added to `scripts/gates.json` and wired into `ci.yml`.
- **Not every gate needs its own step.** The naming step calls the cold-store and engine-name checks (`scripts/verify-cold-store.ts`, `scripts/verify-engine-name.ts`) on purpose, so they need no step of their own.
- **Live plumbing is off-limits.** `deploy-pages.yml` and `release.yml` must not be modified without an explicit owner request; `npm run verify:pages-publication` guards `deploy-pages.yml` and the one dev publish call in `land-queue.yml`.
- **Workflows need all three keys.** Every `.github/workflows/*.yml` declares `name`, `on`, and `jobs`, passes `actionlint`, and sets `timeout-minutes` on every job.
