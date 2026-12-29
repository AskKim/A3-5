# Script and gate map

Every file under `scripts/` appears once below: in the table when something calls it, or in the
nothing-calls-this list when nothing does. The map is built from `package.json` scripts,
`scripts/gates.json`, imports and spawns in other scripts and app code, `.github/workflows/`, and
the app's own shell calls. Data files and fixtures without a header comment show "no stated purpose".

| Script | Called by | Purpose |
| --- | --- | --- |
| `scripts/agent-rules.ts` | `npm run rules:load` | Loads the binding rule files for a session |
| `scripts/ask-append.ts` | `npm run ask:append` | The one command an author runs to ask or to answer |
| `scripts/ask-index.ts` | `npm run ask:index`, `scripts/check-generated-files.ts`, `scripts/lib/teamAsk.ts`, `scripts/verify-ask-index.ts`, `scripts/verify-live-docs.ts`, app `src/domain/__tests__/generatedFilesCheck.test.ts`, workflow `ci.yml` | Rebuilds the ask index page from the author files |
| `scripts/assert-dev-pages-repo.ts` | `scripts/siteIdentity.ts`, `scripts/verify-dev-preview-admin.ts`, `scripts/verify-pages-publication.ts`, app `src/domain/__tests__/devPagesRepoGuard.test.ts`, workflow `ai-studio-1-launch-dev-repo.yml`, workflow `deploy-pages.yml` | Stops the dev GitHub Pages workflow from publishing anywhere except the dev repository |
| `scripts/audit-docs.ts` | `npm run audit:docs`, `scripts/nightly-upkeep.ts`, `scripts/weekly-doc-sweep.ts` | Documentation drift check; restored 2026-12-26, manual and not in `gates.json`. |
| `scripts/audit-layers.ts` | `gates.json` (`verify:layers`), `npm run verify:layers` | Checks that each part of the code only uses the parts it… |
| `scripts/browser-harness.ts` | `scripts/check-worker-update.ts`, `scripts/click-through-browser.ts`, `scripts/proof-factory-reset-browser.ts`, `scripts/reachability.ts`, `scripts/reflow-app-routes.ts`, `scripts/verify-offline-deep-links.ts`, `scripts/verify-reflow-browser.ts` | The shared setup the two browser gates use |
| `scripts/build-audit.ts` | `npm run build:audit`, app `src/domain/__tests__/windowsGates.test.ts` | Builds the all-modules audit bundle (npm run build:audit) on any OS |
| `scripts/buildIdentity.ts` | `vite.config.ts`, app `src/__tests__/buildIdentity.test.ts`, workflow `ai-studio-1-launch-dev-repo.yml` | The one place that says which commit a build came from |
| `scripts/buildTargets.ts` | `scripts/verify-browser-floor.ts`, `scripts/verify-syntax-floor.ts`, `vite.config.ts`, app `src/domain/__tests__/modularLayerArchitecture.test.ts`, workflow `ai-studio-1-launch-dev-repo.yml` | The browser versions the app's code is compiled for |
| `scripts/changelog-modules.ts` | `gates.json` (`verify:changelog-modules`), `npm run changelog:modules`, `npm run verify:changelog-modules`, `scripts/check-generated-files.ts`, app `src/app/adminModuleReference.ts`, app `src/domain/__tests__/generatedFilesCheck.test.ts`, workflow `ci.yml` | Refuses a release note that offers a feature this build switches off |
| `scripts/check-doc-claims.ts` | `npm run check:doc-claims`, app `src/app/__tests__/docClaims.test.ts` | Finds a sentence in the docs, or in a check's own pass line |
| `scripts/check-doc-index.ts` | `gates.json` (`verify:agent-index`), `npm run check:doc-index`, `npm run verify:agent-index`, app `src/domain/__tests__/docIndexCheck.test.ts`, workflow `doc-index-check.yml` | Checks that every page under docs/agent/state/ and docs/agent/findings/ has its row in… |
| `scripts/check-generated-files.ts` | `npm run check:generated-files`, `scripts/move-no-reader-docs.ts`, `scripts/verify-live-docs.ts`, app `src/domain/__tests__/generatedFilesCheck.test.ts`, workflow `generated-files-check.yml` | The daily check that generated files match fresh main |
| `scripts/check-worker-update.ts` | `npm run check:worker-update` | Tests what a keeper's copy does when a new build ships |
| `scripts/chunk-budget.json` | `.gitattributes`, `scripts/lib/chunk-budget-dev-preview.ts`, `scripts/lib/start-here.ts`, `scripts/measure.ts`, `scripts/start-here.ts`, `scripts/verify-audit-budget.ts`, `scripts/verify-chunk-graph.ts`, `scripts/verify-dev-preview-admin.ts`, `scripts/verify-hidden-omission.ts`, `scripts/verify-memory-budget.ts`, app `src/app/__tests__/rescuePrecache.test.ts`, … | no stated purpose |
| `scripts/chunk-cycle-allowlist.json` | `scripts/verify-chunk-graph.ts`, app `src/domain/milestones.ts` | no stated purpose |
| `scripts/chunk-cycle-rules.ts` | `scripts/verify-chunk-graph.ts`, app `src/app/__tests__/chunkCycleRules.test.ts` | The rule that says which chunk cycles stop a build |
| `scripts/cleanup-failed-branches.ts` | `scripts/report-failed-branches.ts`, app `src/app/adminWorkflows.ts`, app `src/domain/__tests__/cleanupFailedBranches.test.ts`, workflow `cleanup-failed-branches.yml`, workflow `generated-files-check.yml` | Cleans up Merge Train failed-* quarantine branches when all of their changes… |
| `scripts/click-through-browser.ts` | `npm run verify:click-through` | Opens the built app in a headless browser and does what a… |
| `scripts/count-long-functions.ts` | `npm run audit:long-functions`, app `src/domain/__tests__/countLongFunctions.test.ts` | Counts and lists functions in src/ whose body exceeds 250 lines |
| `scripts/coverage-area.mjs` | `npm run coverage:area` | Runs coverage for one named area and reports it. It enforces no floor. |
| `scripts/coverage-scope.ts` | `npm run verify:coverage`, `vitest.config.ts`, app `src/domain/__tests__/coverageScope.test.ts` | Runs the whole unit suite and measures coverage only for the source… |
| `scripts/done-plan-paths-allowlist.json` | `scripts/verify-done-plan-paths.ts` | no stated purpose |
| `scripts/dual-audience-allowlist.json` | `scripts/verify-dual-audience.ts` | no stated purpose |
| `scripts/export-repo-to-md.py` | workflow `export_repo_to_md.yml` | Packs all readable repository files into small (<= 100 KB) Markdown parts… |
| `scripts/fixtures/hidden-boot-eager/boot-map.json` | `scripts/verify-hidden-boot.ts`, `scripts/vite-plugin-boot-map.ts`, app `src/domain/__tests__/verifyHiddenBoot.test.ts` | no stated purpose |
| `scripts/fixtures/hidden-boot-eager/hidden-boot-allowlist.json` | `scripts/verify-hidden-boot.ts` | no stated purpose |
| `scripts/fixtures/reflow-seed.json` | `scripts/reflow-app-routes.ts`, `scripts/verify-reflow-browser.ts`, app `src/domain/__tests__/reflowSeedFixture.test.ts`, app `src/domain/__tests__/sampleDataRealUseBoundary.test.ts` | no stated purpose |
| `scripts/fixtures/sample-herd.pedigree.json` | `scripts/pedigree-from-backup.mjs` | no stated purpose |
| `scripts/gates.json` | `prompts/preflight/uni/scripts/preflight-lint.mjs`, `scripts/knowledge-base.ts`, `scripts/lib/start-here.ts`, `scripts/pre-merge-check.ts`, `scripts/run-gates.ts`, `scripts/start-here.ts`, `scripts/verify-audit-budget.ts`, `scripts/verify-sweep-parity.ts`, app `src/domain/__tests__/sweepParity.test.ts`, workflow `ci.yml` | no stated purpose |
| `scripts/generate-mock-herds.ts` | app `src/domain/__tests__/mockHerdsFixtures.test.ts` | Builds three invented rabbitry backups, one small, one big-herd and one large |
| `scripts/hidden-boot-closure.ts` | `scripts/verify-hidden-boot.ts`, `scripts/verify-syntax-floor.ts`, app `src/domain/__tests__/verifyHiddenBoot.test.ts` | The rules that decide whether a switched-off module still costs the first paint |
| `scripts/hidden-build-flip.ts` | `scripts/verify-hidden-builds.ts`, app `src/domain/__tests__/verifyHiddenBuilds.test.ts` | The one source edit npm run verify:hidden-builds makes |
| `scripts/hidden-omission-pages.ts` | `scripts/verify-hidden-omission.ts`, app `src/app/__tests__/hiddenOmissionPages.test.ts` | decides the offline story for the app's own pages from the build itself |
| `scripts/hidden-omission-plan.ts` | `scripts/check-worker-update.ts`, `scripts/prerender.ts`, `scripts/siteIdentity.ts`, `scripts/verify-hidden-boot.ts`, `scripts/verify-hidden-omission.ts`, `scripts/verify-indexability.ts`, `scripts/verify-module-hidability.ts`, `scripts/verify-offline-deep-links.ts`, `scripts/verify-reflow-browser.ts`, `scripts/vite-plugin-omit-hidden-screens.ts`, … | Reads the route modules and works out which screen belongs to each route |
| `scripts/hidden-payload-manifest.json` | `scripts/hidden-payload-manifest.ts`, `scripts/knowledge-base.ts` | no stated purpose |
| `scripts/hidden-payload-manifest.ts` | `npm run payloads:write`, `scripts/knowledge-base.ts`, `scripts/verify-module-hidability.ts`, app `src/app/__tests__/hiddenPayloadManifest.test.ts` | The audit trail for files a switched-off module owns under public/ |
| `scripts/indexnow.mjs` | `npm run indexnow`, `prompts/preflight/uni/scripts/preflight-lint.mjs`, `scripts/knowledge-base.ts` | Tells IndexNow which pages just changed, so Bing and its partners re-crawl them |
| `scripts/install-git-hooks.mjs` | `npm run prepare`, hook `.githooks/pre-push`, workflow `ai-studio-1-launch-dev-repo.yml` | Installs the repo-local Git hooks |
| `scripts/knowledge-base.ts` | `gates.json` (`verify:knowledge-base`), `npm run knowledge:write`, `npm run verify:knowledge-base`, `scripts/check-generated-files.ts`, `scripts/nightly-upkeep.ts`, `scripts/verify-live-docs.ts`, app `src/domain/__tests__/generatedFilesCheck.test.ts`, app `src/domain/__tests__/postGitMergeHook.test.ts`, workflow `ci.yml` | Builds the one written map of this whole project |
| `scripts/land.ts` | `npm run land:batch`, `npm run land`, `scripts/agent-rules.ts`, `scripts/check-generated-files.ts`, `scripts/lib/__tests__/landingMerge.test.ts`, `scripts/lib/__tests__/mergeIntegrityLegs.test.ts`, `scripts/merge-train.ts`, `scripts/pre-merge-check.ts`, app `src/app/adminWorkflows.ts`, app `src/domain/__tests__/landBatch.test.ts`, … | Lands this chat's commit on main through the single-writer Merge Train |
| `scripts/layer-allowlist.json` | `scripts/audit-layers.ts`, workflow `guardrails.yml` | no stated purpose |
| `scripts/lib/__tests__/architectureScanArms.test.ts` | `npm test` (vitest) | These tests prove the architecture file walker answers correctly when a directory… |
| `scripts/lib/__tests__/architectureTables.test.ts` | `npm test` (vitest) | These tests prove the two shared architecture helpers on the cases a… |
| `scripts/lib/__tests__/chunkBudgetDevPreview.test.ts` | `npm test` (vitest) | Proves the dev preview budget arithmetic in scripts/lib/chunk-budget-dev-preview.ts |
| `scripts/lib/__tests__/frameworkPaths.test.ts` | `npm test` (vitest) | These tests prove that the one place naming the framework's three folders… |
| `scripts/lib/__tests__/landingMerge.test.ts` | `npm test` (vitest) | These tests build real throwaway git repositories and prove the fast landing-merge… |
| `scripts/lib/__tests__/mergeIntegrityLegs.test.ts` | `npm test` (vitest) | These tests build real throwaway git repositories and prove each leg of… |
| `scripts/lib/__tests__/stagingClaims.test.ts` | `npm test` (vitest) | These tests prove the staging claim reader |
| `scripts/lib/architecture-scan.ts` | `scripts/lib/__tests__/architectureScanArms.test.ts`, app `src/domain/__tests__/modularLayerArchitecture.test.ts` | src/domain/__tests__/modularLayerArchitecture.test.ts walks the app tree with this helper |
| `scripts/lib/buildAudit.ts` | `scripts/build-audit.ts`, app `src/domain/__tests__/windowsGates.test.ts` | Builds every hidden module on purpose for the audit bundle |
| `scripts/lib/chunk-budget-dev-preview.ts` | `scripts/lib/__tests__/chunkBudgetDevPreview.test.ts`, `scripts/verify-chunk-graph.ts`, app `src/app/__tests__/chunkBudgetDevPreview.test.ts` | The arithmetic behind the two builds' budgets, in one place a test can reach |
| `scripts/lib/doc-claims.ts` | `scripts/check-doc-claims.ts`, `scripts/nightly-upkeep.ts`, `scripts/weekly-doc-sweep.ts`, app `src/app/__tests__/docClaims.test.ts`, app `src/app/adminWorkflows.ts`, app `src/domain/__tests__/weeklyDocSweep.test.ts`, workflow `weekly-doc-sweep.yml` | The rules that catch a document promising something the tree does not have |
| `scripts/lib/extraction-packages.ts` | `scripts/rehearse-engine-extraction.ts`, app `src/app/__tests__/engineExtractionReport.test.ts`, app `src/domain/__tests__/mergeTrain.test.ts`, app `src/domain/__tests__/scriptsExtractionPackages.test.ts`, app `src/domain/__tests__/windowsGates.test.ts` | One answer to "what leaves with the engine?" — the two aliased… |
| `scripts/lib/extractionRehearsal.ts` | `scripts/rehearse-engine-extraction.ts`, app `src/domain/__tests__/mergeTrain.test.ts`, app `src/domain/__tests__/windowsGates.test.ts` | Shared pieces of the engine-extraction rehearsal |
| `scripts/lib/framework-paths.ts` | `scripts/audit-layers.ts`, `scripts/knowledge-base.ts`, `scripts/lib/__tests__/frameworkPaths.test.ts`, `scripts/lib/extraction-packages.ts`, `scripts/lib/module-cycles.ts`, `scripts/list-modules.ts`, `scripts/merge-train.ts`, `scripts/rehearse-engine-extraction.ts`, `scripts/verify-a11y-targets.ts`, `scripts/verify-android.ts`, `scripts/verify-framework-manifest.ts`, … | The one place naming the framework's three source folders |
| `scripts/lib/merge-integrity-landing.ts` | `scripts/lib/__tests__/landingMerge.test.ts`, `scripts/verify-landing-merge.ts` | Fast check of one landing merge for dropped or reverted files |
| `scripts/lib/merge-integrity.ts` | `scripts/lib/__tests__/mergeIntegrityLegs.test.ts`, `scripts/merge-train.ts`, `scripts/verify-landing-merge.ts`, `scripts/verify-merge-integrity.ts`, app `src/domain/__tests__/mergeIntegrityAudit.test.ts`, app `src/domain/__tests__/mergeTrain.test.ts`, workflow `land-queue.yml` | Scans merged history for landings that dropped or reverted files |
| `scripts/lib/module-cycles.ts` | `scripts/audit-layers.ts`, `scripts/lib/__tests__/architectureTables.test.ts`, app `src/domain/__tests__/modularLayerArchitecture.test.ts` | Finds source files that import each other in a loop |
| `scripts/lib/offline-deep-links.ts` | `scripts/verify-offline-deep-links.ts`, app `src/app/__tests__/docClaims.test.ts`, app `src/app/__tests__/offlineDeepLinks.test.ts` | The reading half of npm run check:offline-deep-links |
| `scripts/lib/path-scoped-table.ts` | `scripts/verify-agent-config.ts`, app `src/domain/__tests__/pathScopedTable.test.ts` | Parses the survey table of directory-scoped rule files |
| `scripts/lib/processCommand.ts` | `scripts/check-doc-index.ts`, `scripts/coverage-scope.ts`, `scripts/lib/buildAudit.ts`, `scripts/rehearse-engine-extraction.ts`, `scripts/run-gates.ts`, `scripts/verify-audit-budget.ts`, `scripts/verify-memory-budget.ts`, `scripts/verify-syntax-floor.ts`, app `src/domain/__tests__/windowsGates.test.ts` | One place that knows how to start npm and a package's own… |
| `scripts/lib/pushGuard.ts` | `scripts/cleanup-failed-branches.ts`, `scripts/land.ts`, `scripts/merge-train.ts`, app `src/domain/__tests__/landBranchGuard.test.ts` | Keeps Merge Train branches to one shape and keeps tests and probes… |
| `scripts/lib/skip-table.ts` | `scripts/lib/__tests__/architectureTables.test.ts`, `scripts/regen-agent-config.ts`, app `src/domain/__tests__/regenAgentConfig.test.ts`, app `src/domain/__tests__/skipTable.test.ts` | The reading map's skip table budgets a few large files by their… |
| `scripts/lib/stagingClaims.ts` | `scripts/lib/__tests__/stagingClaims.test.ts`, `scripts/verify-claims.ts` | This module reads the claim files in AskKim/staging claims/ |
| `scripts/lib/start-here.ts` | `scripts/start-here.ts`, app `src/app/__tests__/startHere.test.ts` | The reading half of npm run start:here |
| `scripts/lib/teamAsk.ts` | `scripts/ask-append.ts`, `scripts/ask-index.ts`, `scripts/lib/teamWake.ts`, `scripts/verify-ask-index.ts`, `scripts/verify-ask.ts`, app `src/domain/__tests__/teamAskPerAuthor.test.ts`, app `src/domain/__tests__/windowsGates.test.ts` | Each assistant keeps its own ask file |
| `scripts/lib/teamWake.ts` | `scripts/verify-wake-cards.ts`, app `src/domain/__tests__/verifyWakeCards.test.ts` | A wake card is the small per-chat file a polling assistant reads |
| `scripts/lib/teamWire.ts` | `scripts/lib/teamAsk.ts`, `scripts/lib/teamWake.ts`, `scripts/verify-wire-index.ts`, `scripts/verify-wire.ts`, `scripts/wire-append.ts`, `scripts/wire-index.ts`, app `src/domain/__tests__/agentWirePlainTextProof.test.ts`, app `src/domain/__tests__/teamWirePerAuthor.test.ts`, app `src/domain/__tests__/verifyWireSizeClaims.test.ts`, app `src/domain/__tests__/windowsGates.test.ts` | Each assistant on this repository writes in its own wire file |
| `scripts/lib/worker-update.ts` | `scripts/check-worker-update.ts`, app `src/app/__tests__/workerUpdate.test.ts` | The rules behind "does a keeper's copy pick up a new build?" |
| `scripts/lib/workflow-names.ts` | `scripts/verify-human-register.ts`, app `src/domain/__tests__/workflowNames.test.ts` | A register row once told the owner to set ANDROID_KEYSTORE_PATH |
| `scripts/lib/workflowCatalog.ts` | `scripts/workflow-catalog.ts`, app `src/app/__tests__/adminWorkflowsCatalog.test.ts` | The shared reading and rendering for the Admin Workflows page (src/app/adminWorkflows.ts) |
| `scripts/list-modules.ts` | `gates.json` (`verify:modules`), `npm run list:modules`, `npm run verify:modules`, `scripts/pre-merge-check.ts`, app `src/domain/__tests__/mergeHookGuard.test.ts`, app `src/domain/moduleCatalog.ts`, hook `scripts/post-git-merge.sh` | Lists every source file and says whether it is generic or livestock-specific |
| `scripts/measure.ts` | `npm run measure`, `scripts/knowledge-base.ts`, `scripts/lib/skip-table.ts`, `scripts/lib/start-here.ts`, `scripts/move-no-reader-docs.ts`, `scripts/reachability.ts`, `scripts/verify-audit-budget.ts`, `scripts/verify-hidden-omission.ts`, `scripts/verify-live-docs.ts`, `scripts/verify-reflow-browser.ts`, `scripts/verify-reflow.ts`, `scripts/verify-silent-catches.ts`, … | prints the one command that produces a number the team quotes |
| `scripts/merge-chunk-budget.mjs` | `scripts/install-git-hooks.mjs` | Resolves a conflicted scripts/chunk-budget.json by keeping the larger measurement for every budget |
| `scripts/merge-hook-guard.ts` | `scripts/verify-agent-config.ts`, app `src/domain/__tests__/mergeHookGuard.test.ts` | After main moves, scripts/post-git-merge.sh is the only thing that rebuilds the ledgers… |
| `scripts/merge-integrity.json` | `scripts/lib/merge-integrity-landing.ts`, `scripts/lib/merge-integrity.ts`, `scripts/merge-train.ts`, `scripts/verify-landing-merge.ts`, `scripts/verify-merge-integrity.ts`, app `src/domain/__tests__/mergeIntegrityAudit.test.ts`, app `src/domain/__tests__/mergeTrain.test.ts` | no stated purpose |
| `scripts/merge-train.ts` | `scripts/land.ts`, `scripts/report-failed-branches.ts`, `scripts/verify-pages-publication.ts`, app `src/domain/__tests__/mergeTrain.test.ts`, app `src/domain/__tests__/reportFailedBranches.test.ts`, hook `.githooks/pre-push`, workflow `deploy-pages.yml`, workflow `land-queue.yml`, workflow `queue-preflight.yml`, workflow `report-failed-branches.yml` | Drains all queue-* branches onto main one at a time in FIFO… |
| `scripts/module-hidability.ts` | `scripts/knowledge-base.ts`, `scripts/verify-module-hidability.ts`, app `src/app/__tests__/moduleHidability.test.ts`, workflow `ci.yml` | Every module must be able to leave the build |
| `scripts/move-no-reader-docs.ts` | app `src/domain/__tests__/moveNoReaderDocs.test.ts` | Moves one batch of old no-reader state or findings pages from AskKim/A3-5… |
| `scripts/nightly-upkeep.ts` | app `src/app/adminWorkflows.ts`, app `src/domain/humanAttentionRegister.ts`, workflow `nightly-upkeep.yml` | The work .github/workflows/nightly-upkeep.yml does each night on the newest main |
| `scripts/orphan-docs-retired-cards.ts` | app `src/app/adminWorkflows.ts`, app `src/domain/__tests__/orphanDocsRetiredCards.test.ts`, workflow `orphan-docs-retired-cards.yml` | The work .github/workflows/orphan-docs-retired-cards.yml does each Sunday on fresh main |
| `scripts/owner-register-digest.ts` | app `src/app/adminWorkflows.ts`, app `src/domain/__tests__/ownerRegisterDigest.test.ts`, workflow `owner-register-digest.yml` | The work .github/workflows/owner-register-digest.yml does each day on fresh main |
| `scripts/pedigree-from-backup.mjs` | `npm run pedigree:from-backup` | Prints one animal's four-generation pedigree in the terminal, read from a backup… |
| `scripts/post-git-merge.sh` | `scripts/merge-train.ts`, `scripts/report-failed-branches.ts`, `scripts/verify-agent-config.ts`, app `src/domain/__tests__/postGitMergeHook.test.ts`, hook `.githooks/post-merge`, hook `.githooks/post-rewrite`, hook `.githooks/pre-commit`, workflow `queue-preflight.yml` | After a merge, rebuilds the generated files from the merged registries |
| `scripts/pre-merge-check.ts` | `npm run pre-merge:check` | Run npm run pre-merge:check when origin/main is ahead |
| `scripts/prerender.ts` | `scripts/hidden-omission-pages.ts`, `scripts/verify-indexability.ts`, `vite.config.ts`, app `src/app/__tests__/routeHeadMetadata.test.ts`, app `src/domain/__tests__/prerenderCanonical.test.ts`, workflow `ai-studio-1-launch-dev-repo.yml` | Writes the real page a search engine can read for each screen… |
| `scripts/preview-restart.ts` | `npm run preview:restart` | Brings the local preview back from the dead in one command |
| `scripts/print-owner-queue.ts` | `npm run owner:queue` | Prints the owner's open rows when a release runs, split into hard and soft |
| `scripts/proof-factory-reset-browser.ts` | `npm run proof:factory-reset` | Browser proof that factory reset erases all stored data |
| `scripts/reachability.ts` | app `src/components/__tests__/developmentScreen.deep.render.test.tsx`, app `src/components/development/RuntimeSyncWorkspace.tsx` | Reports whether a keeper can reach a control without opening anything |
| `scripts/reflow-app-routes.ts` | `scripts/verify-reflow-browser.ts` | Measures twelve screens that cannot be opened from a link |
| `scripts/reflow-browser-sample.ts` | `scripts/reflow-app-routes.ts`, `scripts/verify-reflow-browser.ts`, app `src/domain/__tests__/reflowBrowserSample.test.ts` | A screen that renders nothing counts as a broken screen, not a… |
| `scripts/regen-agent-config.ts` | `npm run regen:agent-config`, `scripts/verify-agent-config.ts`, `scripts/verify-agent-doc-links.ts`, app `src/domain/__tests__/agentDocLinks.test.ts`, app `src/domain/__tests__/mergeHookGuard.test.ts`, app `src/domain/__tests__/regenAgentConfig.test.ts` | Ten rule files used to repeat the same rules by hand |
| `scripts/rehearse-engine-extraction.ts` | `gates.json` (`verify:extraction`), `npm run verify:extraction`, `scripts/merge-train.ts`, app `src/domain/__tests__/mergeTrain.test.ts`, app `src/domain/__tests__/windowsGates.test.ts`, workflow `queue-preflight.yml` | Rehearses splitting the generic engine out of this app |
| `scripts/relock-boot.ts` | `npm run relock:boot` | Run npm run relock:boot after a sanctioned edit to src/main.tsx, src/App.tsx or index.html |
| `scripts/repo-guard.mjs` | `npm run guard`, workflow `reusable-repo-guard.yml` | The pull-request guard |
| `scripts/report-failed-branches.test.ts` | `npm test` (vitest) | Checks that a failed landing reports the gate that actually failed |
| `scripts/report-failed-branches.ts` | `scripts/report-failed-branches.test.ts`, app `src/app/adminWorkflows.ts`, app `src/domain/__tests__/reportFailedBranches.test.ts`, workflow `report-failed-branches.yml` | Re-checks the Merge Train failed-* branches still kept off main and refreshes… |
| `scripts/run-gates.ts` | `npm run verify:gates`, `prompts/preflight/uni/scripts/preflight-lint.mjs`, `scripts/verify-sweep-parity.ts`, app `src/domain/__tests__/runGatesSpawn.test.ts`, app `src/domain/__tests__/sweepParity.test.ts` | npm run verify:gates runs every static gate from one list, in parallel |
| `scripts/scan-duplicate-helpers.ts` | `npm run scan:duplicate-helpers` | Lists helper names that two or more files define with different bodies |
| `scripts/screens-walk.mjs` | `npm run screens:walk` | One command that drives the app in a real browser and prints… |
| `scripts/secret-scan-allowlist.json` | `scripts/verify-secret-scan.ts` | Exact-path allowlist of harmless example secret strings with a one-line reason each |
| `scripts/silent-catch-baseline.json` | `scripts/verify-silent-catches.ts` | no stated purpose |
| `scripts/siteIdentity.ts` | `index.html`, `scripts/prerender.ts`, `scripts/verify-chunk-graph.ts`, `scripts/verify-dev-preview-admin.ts`, `scripts/verify-hidden-boot.ts`, `scripts/verify-indexability.ts`, `scripts/verify-offline-deep-links.ts`, `scripts/verify-reflow-browser.ts`, `scripts/verify-site-identity.ts`, `scripts/vite-plugin-llms-alternate.ts`, `vite.config.ts`, app `src/domain/__tests__/builtSiteBase.test.ts`, … | Resolves the site's public address once |
| `scripts/sites-stage.mjs` | `npm run sites:stage` | Copies the built app into the folder Freebuff Sites uploads, leaving out… |
| `scripts/start-here.ts` | `npm run start:here`, app `src/app/__tests__/startHere.test.ts` | npm run start:here is the first command a new teammate runs |
| `scripts/ui-storage-coupling-budget.json` | `scripts/audit-layers.ts` | no stated purpose |
| `scripts/verify-a11y-keyboard.ts` | `gates.json` (`verify:a11y-keyboard`), `npm run verify:a11y-keyboard`, app `src/domain/__tests__/verifyA11yKeyboard.test.ts`, app `src/domain/__tests__/verifyA11yOverflowContainers.test.ts` | Checks scroll containers are reachable and named for keyboard users |
| `scripts/verify-a11y-targets.ts` | `gates.json` (`verify:a11y-targets`), `npm run verify:a11y-targets` | Stops a control from shipping with a tap target smaller than 24x24 px |
| `scripts/verify-active-adapter-imports.ts` | `gates.json` (`verify:active-adapter`), `npm run verify:active-adapter` | Checks the open adapter handle has only two allowed callers |
| `scripts/verify-agent-config.ts` | `gates.json` (`verify:agent-config`), `npm run verify:agent-config` | Checks rule files match their render, claim protocol, cited commands, Aider read budget, merge hook and scoped rows |
| `scripts/verify-agent-doc-links.ts` | `gates.json` (`verify:agent-doc-links`), `npm run verify:agent-doc-links`, app `src/domain/__tests__/agentDocLinks.test.ts` | Checks Markdown links in docs resolve to real targets |
| `scripts/verify-android.ts` | `gates.json` (`verify:android`), `npm run verify:android`, `scripts/verify-bridge-contract.ts` | Checks everything about the Android wrapper that can be checked without building an APK |
| `scripts/verify-ask-index.ts` | `gates.json` (`verify:ask-index`), `npm run verify:ask-index` | Checks the generated ask index matches the author files |
| `scripts/verify-ask.ts` | `gates.json` (`verify:ask`), `npm run verify:ask` | Checks per-author ask files and their entries |
| `scripts/verify-audit-budget.ts` | `gates.json` (`verify:audit-budget -- --build`), `npm run verify:audit-budget`, `scripts/measure.ts`, app `src/domain/__tests__/windowsGates.test.ts` | Checks the all-modules build against its own size ceilings |
| `scripts/verify-blank-print-pages.ts` | `npm run verify:print-pages` | Prints the blank pedigree template at 3, 4, 5 and 6 generations… |
| `scripts/verify-boot-shims.ts` | `gates.json` (`verify:boot-shims`), `npm run verify:boot-shims` | Checks boot-locked imports still resolve to real exports |
| `scripts/verify-browser-floor.ts` | `gates.json` (`verify:browser-floor`), `npm run verify:browser-floor`, `scripts/verify-syntax-floor.ts` | Fails when the browser versions the app builds for, warns about and… |
| `scripts/verify-bundle-budget.ts` | `npm run verify:bundle-budget`, `scripts/merge-train.ts`, `scripts/verify-chunk-graph.ts`, app `src/domain/__tests__/bundleBudgetGate.test.ts` | Stops a landing that would push main over a bundle ceiling, in… |
| `scripts/verify-chunk-graph.ts` | `npm run verify:chunks`, `scripts/merge-chunk-budget.mjs`, `scripts/verify-bundle-budget.ts`, `scripts/verify-hidden-omission.ts` | Catches two built code chunks that import each other |
| `scripts/verify-claims.ts` | `npm run verify:claims` | Reads the per-chat claim files in AskKim/staging claims/ and fails when two… |
| `scripts/verify-cold-store.ts` | `gates.json` (`verify:naming`), `npm run verify:naming`, app `src/domain/__tests__/coldStoreGlossary.test.ts` | Fails when the storage place is called an archive again in source or docs |
| `scripts/verify-contract-changelog.ts` | `gates.json` (`verify:contract`), `npm run verify:contract`, app `src/domain/__tests__/gateScriptsFailClosed.test.ts` | Requires a written reason whenever the saved workspace's public key set changes |
| `scripts/verify-contrast.ts` | `gates.json` (`verify:static`), `npm run verify:static` | Fails when a text or border colour in the theme stops being readable enough |
| `scripts/verify-decisions.ts` | `gates.json` (`verify:decisions`), `npm run verify:decisions`, app `src/domain/__tests__/verifyDecisions.test.ts` | Checks the decision ledger — every entry complete, every date real, every… |
| `scripts/verify-dev-preview-admin.ts` | `npm run verify:dev-preview-admin` | A check that the owner's dev build keeps Admin on |
| `scripts/verify-done-plan-paths.ts` | `npm run verify:done-plan-paths` | A plan row marked [DONE] says the work is in the tree |
| `scripts/verify-dual-audience.ts` | `gates.json` (`verify:dual-audience`), `npm run verify:dual-audience` | Checks every source module's header has a plain-English half and a technical half |
| `scripts/verify-engine-name.ts` | `gates.json` (`verify:naming`), `npm run verify:naming` | Blocks the word "core" from our file names |
| `scripts/verify-facades.ts` | `gates.json` (`verify:static`), `npm run verify:static`, app `src/domain/__tests__/gateScriptsFailClosed.test.ts` | The screens may only talk to the workspace through the typed facades |
| `scripts/verify-field-owners.ts` | `gates.json` (`verify:field-owners`), `npm run verify:field-owners` | A field the animal editor collects must be read by a screen… |
| `scripts/verify-fixtures.ts` | `gates.json` (`verify:fixtures`), `npm run verify:fixtures` | Our import samples were written here by hand, yet one of them… |
| `scripts/verify-framework-manifest.ts` | `gates.json` (`verify:framework-manifest`), `npm run verify:framework-manifest` | The sharing plan says the framework will become a package of its own |
| `scripts/verify-hidden-boot.ts` | `npm run verify:hidden-boot` | Fails the build when a module marked hidden still sends code to… |
| `scripts/verify-hidden-builds.ts` | `npm run verify:hidden-builds` | Builds the app with modules hidden, four ways |
| `scripts/verify-hidden-omission.ts` | `npm run verify:hidden-omission` | A check that a switched-off screen is really gone from the built… |
| `scripts/verify-human-register.ts` | `gates.json` (`verify:human-register`), `npm run verify:human-register` | Stops the owner's to-do page from going stale — if a plan… |
| `scripts/verify-indexability.ts` | `npm run verify:indexability`, app `src/domain/__tests__/verifyIndexability.test.ts`, app `src/domain/humanAttentionRegister.ts` | Proves the built site is indexable before the owner spends a sitting… |
| `scripts/verify-inventory.ts` | `gates.json` (`verify:inventory`), `npm run verify:inventory`, `scripts/pre-merge-check.ts`, app `src/domain/__tests__/mergeHookGuard.test.ts`, hook `scripts/post-git-merge.sh` | EXTRACTION_INVENTORY.md states how many files each section covers |
| `scripts/verify-keep-off-modules.ts` | `gates.json` (`verify:keep-off`), `npm run verify:keep-off` | Some modules are switched off for a reason |
| `scripts/verify-landing-merge.ts` | `gates.json` (`verify:landing-merge`), `npm run verify:landing-merge` | The fast landing-merge check reads only the landing merge commit and its two parents |
| `scripts/verify-landing-tree.ts` | `gates.json` (`verify:landing-tree`), `npm run verify:landing-tree`, `scripts/land.ts`, `scripts/move-no-reader-docs.ts`, `scripts/verify-live-docs.ts` | A landing must not carry a file that a test or a… |
| `scripts/verify-licence.ts` | `gates.json` (`verify:docs`), `npm run verify:docs` | Checks the repository still carries both halves of its licence — the AGPL-3.0-or-later LICENSE |
| `scripts/verify-live-docs.ts` | `npm run verify:live-docs` | A3-5 keeps only docs pages another platform AI needs or something in the repo reads; restored 2026-12-26, manual and not in `gates.json`. |
| `scripts/verify-memory-budget.ts` | `gates.json` (`verify:memory`), `npm run verify:memory`, app `src/domain/__tests__/windowsGates.test.ts` | Checks the memory-saving promises this app makes to cheap phones |
| `scripts/verify-merge-integrity.ts` | `npm run verify:merge-integrity` | A landing can record that it merged main and still keep its own tree |
| `scripts/verify-module-hidability.ts` | `gates.json` (`verify:module-hidability`), `npm run verify:module-hidability` | A check that every module can actually leave the build |
| `scripts/verify-naming.ts` | `gates.json` (`verify:naming`), `npm run verify:naming`, app `src/domain/__tests__/runGatesSpawn.test.ts` | Blocks the app's retired old name from creeping back into files |
| `scripts/verify-offline-deep-links.ts` | `npm run check:offline-deep-links` | npm run check:offline-deep-links answers "does a deep link still open with the… |
| `scripts/verify-pages-publication.ts` | `gates.json` (`verify:pages-publication`), `npm run verify:pages-publication` | Protects the live GitHub Pages publish path from being simplified or switched off |
| `scripts/verify-readmes.ts` | `gates.json` (`verify:readmes`), `npm run verify:readmes` | Checks every layer folder has a README and that it names the… |
| `scripts/verify-reflow-browser.ts` | `npm run verify:reflow-browser` | Opens the built app at 400% and 200% zoom and fails if… |
| `scripts/verify-reflow.ts` | `gates.json` (`verify:reflow`), `npm run verify:reflow` | Stops a form control from pushing its neighbour off screen at 400% zoom |
| `scripts/verify-rule-duplication.ts` | `gates.json` (`verify:docs`), `npm run verify:docs`, app `src/domain/__tests__/ruleDuplication.test.ts` | The rules an assistant reads live in AGENTS.md, the pages under docs/agent/… |
| `scripts/verify-secret-scan.ts` | `gates.json` (`verify:secret-scan`), `npm run verify:secret-scan` | Scans tracked text files for high-confidence committed secrets without printing the value |
| `scripts/verify-silent-catches.ts` | `gates.json` (`verify:silent-catches`), `npm run verify:silent-catches`, `scripts/count-long-functions.ts`, app `src/domain/__tests__/verifySilentCatches.test.ts` | Stops a new catch from swallowing an error without saying why |
| `scripts/verify-site-identity.ts` | `npm run verify:site-identity`, `scripts/verify-pages-publication.ts`, workflow `deploy-pages.yml` | Checks a finished build's canonical links, sitemap and 404 redirect all agree… |
| `scripts/verify-structure.ts` | `gates.json` (`verify:docs`), `npm run verify:docs`, app `src/domain/__tests__/verifyStructure.test.ts` | Fails when .github/structure.txt and the real tree disagree |
| `scripts/verify-sweep-hygiene.ts` | `gates.json` (`verify:sweep-hygiene`), `npm run verify:sweep-hygiene`, app `src/domain/__tests__/sweepHygiene.test.ts` | Five small hygiene checks that each cost a sweep a real result once |
| `scripts/verify-sweep-parity.ts` | `gates.json` (`verify:sweep-parity`), `npm run verify:sweep-parity`, app `src/domain/__tests__/sweepParity.test.ts` | Makes sure the tests you run locally and the tests CI runs… |
| `scripts/verify-syntax-floor.ts` | `gates.json` (`verify:syntax-floor`), `npm run verify:syntax-floor` | Keeps the code the app loads at startup inside the oldest JavaScript… |
| `scripts/verify-task-list-print-pages.ts` | `npm run verify:print-pages` | Prints the species task list in headless Chromium twice — a short… |
| `scripts/verify-team-copy-drift.ts` | `gates.json` (`verify:team-copy-drift`), `npm run verify:team-copy-drift` | Checks copied team files match the pinned buffy source |
| `scripts/verify-test-baseline.ts` | `npm run verify:test-baseline`, `scripts/coverage-scope.ts`, app `src/domain/__tests__/testBaseline.test.ts` | Runs the whole unit suite and fails only when a test that… |
| `scripts/verify-versions.ts` | `gates.json` (`verify:versions`), `npm run verify:versions` | Checks that every place the app records its own version agrees |
| `scripts/verify-wake-cards.ts` | `gates.json` (`verify:wake-cards`), `npm run verify:wake-cards` | Checks per-chat wake cards have only their three fields |
| `scripts/verify-windows-installer.ts` | `gates.json` (`verify:windows-installer`), `npm run verify:windows-installer`, app `src/domain/__tests__/windowsInstallerWorkflows.test.ts` | Guards the Windows installer workflows |
| `scripts/verify-wire-index.ts` | `gates.json` (`verify:wire-index`), `npm run verify:wire-index` | Checks the generated wire index matches the author files |
| `scripts/verify-wire.ts` | `gates.json` (`verify:wire`), `npm run verify:wire` | Checks per-author wire files and their required entry fields |
| `scripts/verify-zero-coverage.ts` | `scripts/coverage-scope.ts`, app `src/domain/__tests__/verifyZeroCoverage.test.ts` | Stops a whole source file from sitting completely untested while the overall… |
| `scripts/vite-plugin-boot-map.ts` | `scripts/verify-hidden-boot.ts`, `scripts/verify-syntax-floor.ts`, `vite.config.ts`, workflow `ai-studio-1-launch-dev-repo.yml` | Records which source files ended up inside each built chunk |
| `scripts/vite-plugin-csp.ts` | `vite.config.ts`, app `src/app/__tests__/installerBuilds.test.ts`, workflow `ai-studio-1-launch-dev-repo.yml` | Adds the Content-Security-Policy to the built page, and only to the built page |
| `scripts/vite-plugin-llms-alternate.ts` | `vite.config.ts`, workflow `ai-studio-1-launch-dev-repo.yml` | Points machines at the plain-text guide for language models |
| `scripts/vite-plugin-minify-boot-assets.ts` | `vite.config.ts`, workflow `ai-studio-1-launch-dev-repo.yml` | Minifies the two files that paint the first screen |
| `scripts/vite-plugin-omit-hidden-payloads.ts` | `vite.config.ts`, app `src/app/adminModuleReference.ts`, workflow `ai-studio-1-launch-dev-repo.yml` | Switching a module off now takes its files with it |
| `scripts/vite-plugin-omit-hidden-screens.ts` | `scripts/vite-plugin-omit-hidden-payloads.ts`, `vite.config.ts`, app `src/app/adminModuleReference.ts`, workflow `ai-studio-1-launch-dev-repo.yml` | Omits hidden module screens from the build |
| `scripts/vite-plugin-prompts-prose.ts` | `vite.config.ts`, `vitest.config.ts`, workflow `ai-studio-1-launch-dev-repo.yml` | Adds the prompts markdown corpus as one virtual data chunk |
| `scripts/vite-plugin-teamwork-docs.ts` | `vite.config.ts`, workflow `ai-studio-1-launch-dev-repo.yml` | Serves the repo's team copies to the Teamwork viewer |
| `scripts/weekly-doc-sweep.ts` | app `src/app/adminWorkflows.ts`, app `src/domain/__tests__/weeklyDocSweep.test.ts`, workflow `weekly-doc-sweep.yml` | The work .github/workflows/weekly-doc-sweep.yml does each Sunday on fresh main |
| `scripts/wire-append.ts` | `npm run wire:append` | The one command an author runs to write on the wire |
| `scripts/wire-index.ts` | `npm run wire:index`, `scripts/check-generated-files.ts`, `scripts/lib/teamWire.ts`, `scripts/verify-live-docs.ts`, `scripts/verify-wire-index.ts`, app `src/domain/__tests__/generatedFilesCheck.test.ts`, workflow `ci.yml` | Rebuilds the wire index page from the author files |
| `scripts/workflow-catalog.ts` | `gates.json` (`verify:workflows-catalog`), `npm run verify:workflows-catalog`, `npm run workflows:write` | Rebuilds the list the Admin Workflows page shows from the real workflow files |

## Nothing calls this

- `scripts/README.md` — Verification gates and tooling in this folder.
- `scripts/SCRIPT_GATE_MAP.md` — Script and gate map: what calls each script here, and what nothing calls.
- `scripts/android-build-remote.mjs` — Asks GitHub to build the Android app and reports how it went….
- `scripts/check-bundle-hash.mjs` — Prints the entry script a build really has, so a screen check….
- `scripts/edge-case-probe-3.ts` — Walks the built app on a phone-sized screen, from opening it to….
- `scripts/edge-case-probe.ts` — Cuts the internet while the app is open and checks what a….
- `scripts/fixtures/hidden-boot-eager/README.md` — Fixture description for a hidden module in the boot closure.
- `scripts/generate-tier-sample-sets.ts` — Builds four invented sample herds, one at the top boundary of each….
- `scripts/setup-browser-libs.sh` — Gives this machine the system libraries the layout check's browser needs, without….
- `scripts/verify-bridge-contract.ts` — Checks that the Android wrapper bridge contract page and both sides of….
- `scripts/verify-wrapper-config.ts` — Checks that every build-time choice for the Android wrapper lives in android-wrapper/wrapper.properties….
