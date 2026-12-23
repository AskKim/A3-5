SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Decision index

## PART 1 — FOR HUMANS

Hand-kept index of docs/decisions/decisions.json for reading.
decisions.json is the record. A new row is not finished until its line is added here.

## PART 2 — FOR AI / DEVELOPERS

One line per row of docs/decisions/decisions.json, grouped by year.

## 2026

- 2026-11-27-single-restore-orchestrator : Every destructive restore runs through src/hooks/workspaceStore/restoreOrchestrator.ts in one step order.
- 2026-12-10-workorder-plan-file-prefix : New plans use docs/plans/workorder-<topic>.yaml; handoff-*.yaml and plan-*.yaml stay valid.
- 2026-11-28-every-platform-guarantee-has-a-gate : Each guarantee gets a named gate; ceilings move only with --write-budget.
- 2026-11-29-retire-pre-rename-storage-names : Pre-rename brand names are retired with no readers or aliases.
- 2026-11-30-defer-history-rewrite : The historical naming scrub is deferred; old commits keep the accepted risk.
- 2026-12-04-react-vite-typescript-pwa-boundary : The app stays React, Vite and TypeScript; android-wrapper/ is only a shell.
- 2026-12-04-three-layer-engine-feature-domain-boundary : Code sits in @engine, @features, @domain or @app; only @app wires them.
- 2026-12-04-boot-entry-sha256-lock : src/main.tsx, src/App.tsx and index.html are SHA-256 locked in src/domain/bootEntryLocks.ts.
- 2026-12-04-ios-wkwebview-native-sqlite-routing : WKWebView persistence uses the native bridge to SQLite, not IndexedDB or localStorage.
- 2026-12-04-manual-bun-only-pages-deploy-on-release : deploy-pages.yml publishes live by hand; dev publishes once per Merge Train drain.
- 2026-12-04-single-writer-merge-train-quarantine-never-force : Landing uses one merge train on queue-* branches; failures are quarantined.
- 2026-12-04-main-ruleset-no-direct-push : The Main ruleset refuses direct pushes; every landing is a green branch.
- 2026-12-04-import-folder-read-only-isolation : import/ may be read but never executed, served, bundled or type-checked.
- 2026-12-04-agents-md-cap-and-generated-carriers : AGENTS.md is capped at 24,000 B; platform files come from regen:agent-config.
- 2026-12-04-offline-first-no-accounts : The app runs offline-first with no account; records stay on the device.
- 2026-12-04-sqlite-first-with-one-shared-schema : Records live in SQLite through sql.js with one schema and .sqlite export.
- 2026-12-04-strict-per-species-isolation : Every animal, breeding, task, cage, care log and show carries a species.
- 2026-12-04-generated-ledgers-never-hand-edited : MODULES.md, EXTRACTION_INVENTORY.md and KNOWLEDGE_BASE.md are renders, never hand-edited.
- 2026-12-04-plan-claim-before-start : A chat claims its handoff before starting and releases it when finished.
- 2026-12-04-improvement-id-claim-before-entry : A new improvement reserved its id with npm run improvements:id -- claim.
- 2026-12-04-improvement-ledger-retired-into-decision-ledger : IMPROVEMENTS.md, promptRegistry.ts and PROMPT_CHANGES.md are retired into docs/decisions/decisions.json.
- 2026-12-04-strict-types-no-escapes : TypeScript errors are fixed at the root; as any is never used.
- 2026-12-04-module-hiding-leaves-hidden-builds-out : A hidden module leaves the release build but keeps its source.
- 2026-12-04-verdict-line-and-required-pushback : A finished run gives one verdict line; agents push back in sentences.
- 2026-12-04-decisions-json-build-excluded-ledger : Settled choices live in docs/decisions/decisions.json, checked by npm run verify:decisions.
- 2026-12-04-sync-by-merge-never-force-push : A rejected push merges origin/main and re-runs gates, never force-pushing.
- 2026-12-04-master-prompt-core-directives : The protected core prompt keeps its flag, pushback, releases and ledger pointer.
- 2026-12-04-archived-master-prompts-stay-marked : Superseded master prompt copies keep their do-not-remove flag and archive banner.
- 2026-12-04-operational-prompts-and-mission-goals-pins : Start, resume and error-log prompts keep their flag and ledger pointer.
- 2026-12-04-preflight-launcher-and-release-wart-gate : The PreFlight launcher keeps markers; releases stop while a wart is open.
- 2026-12-04-preflight-audit-prompts-and-reports : PreFlight audit prompts keep headings, verdict words, Unresolved, severity and attribution.
- 2026-12-04-agent-protocol-doc-pins : Protocol carriers keep pushback, owner-only releases and the sync-by-merge wording.
- 2026-12-05-merge-train-authoritative-gates : The Merge Train owns verify:gates; queue-* branches skip duplicate push CI.
- 2026-12-05-node-22-major-only-pin : Node 22 is major-only in .nvmrc and package.json, with @types/node ^22.
- 2026-12-05-product-charter-and-data-ownership : PRODUCT_CHARTER.md is canonical: offline-first, no telemetry, lossless imports, plain English.
- 2026-12-06-workflow-hardening-and-dev-promotion : Workflows carry PART 1/PART 2 headers, timeouts, GIT_ASKPASS and actionlint.
- 2026-12-07-dev-server-file-watching-stays-enabled : The Vite dev server keeps hmr off and watch always on.
- 2026-12-07-hide-module-helper-owns-both-halves : Admin's one module door opens Hide Module Helper, holding both halves.
- 2026-12-07-opfs-sahpool-upgrade-path-not-floor : opfs-sahpool is an upgrade path; sql.js writer and ES2018 floor stay.
- 2026-12-07-split-by-protocol-not-by-read-write : Code splits by protocol, not read versus write; meaning stays in Pedigree.
- 2026-12-07-owner-context-lives-in-agents-md : The owner's context is one bullet in AGENTS.md; homophones are speech.
- 2026-12-07-exporter-launchers-follow-the-module-switch : Exporter launchers follow MODULE_STATUS; pedigree-cards stays on while its code is shared.
- 2026-12-08-qr-sheet-layout-belongs-to-qr-codes : The qr_cards layout belongs to qr-codes; plain sheets stay cage_cards.
- 2026-12-08-pen-board-prints-plain-cards-too : The pen board prints plain cards behind cage-cards and QR behind qr-codes.
- 2026-12-08-cage-cards-hidden : cage-cards is hidden; card builders stay for QR cards under qr-codes.
- 2026-12-08-qr-cards-follow-the-qr-module : QR surfaces follow qr-codes; cage-cards owns the plain card and tag.
- 2026-12-08-pedigree-cards-hidden-standard-pedigree-stays : pedigree-cards is hidden; standard pedigree stays through pedigree-print, never that id.
- 2026-12-08-agents-md-headroom-gate : AGENTS.md is held 1,000 B under its 24,000 B cap.
- 2026-12-08-windowed-scrollers-keyboard-reachable : Every scroll container is focusable and labelled; windowed tables state aria-rowcount.
- 2026-12-08-freebuff-md-headroom-gate : FREEBUFF.md is held at 30,720 B under its 32 KiB cap.
- 2026-12-08-digest-primer-reserve : Digest primers are held at 4,976 B under Windsurf's 6,000 B cap.
- 2026-12-08-core-digest-reserve : docs/agent/rules/ENGINE_DIGEST.md is held at 2,300 B under its 2,500 B budget.
- 2026-12-08-reading-map-skip-table-render : regen:agent-config re-measures skip-table byte figures; verify:agent-config fails stale ones.
- 2026-12-08-findings-page-sizes-rendered : regen:agent-config re-measures current file sizes on PLATFORM_RULES_FINDINGS.md.
- 2026-12-09-coverage-worker-floor-and-isolation-regex-kept : vitest.config.ts keeps its worker floor and isolation triggers; no quick win.
- 2026-12-09-agents-headroom-bytes : verify:agent-config enforces 1,000 B headroom below the 24,000 B AGENTS.md cap.
- 2026-12-09-rotating-dev-repos-no-hardened-protections : Rotating repos like AskKim/A3-5 keep only deletion and force-push protection.
- 2026-12-09-action-pinning-third-party-only : Only third-party actions get a 40-character SHA check in the health digest.
- 2026-12-09-no-action-sha-pinning : No action is pinned to a 40-character commit SHA.
- 2026-12-10-merge-hook-reloads-binding-rules : scripts/post-git-merge.sh reloads rules last; verify:agent-config fails if removed.
- 2026-12-10-quiet-parent-reported-not-failed : A quiet parent with a live child is reported, not failed.
- 2026-12-11-crossbreed-three-generation-window : A crossbreed's outcross ancestor counts only inside the three-generation, 1/8 window.
- 2026-12-11-ear-number-uniqueness-by-sex : Ear-number uniqueness defaults to Sex; a collision opens Add anyway, not refusal.
- 2026-12-12-wool-panel-stays-global-until-its-own-module : Wool/Fiber and IAGARB panels stay global until wool has a module.
- 2026-12-12-only-deep-linkable-routes-get-a-page : Only DEEP_LINKABLE_ROUTE_NAMES routes get a prerendered page of their own.
- 2026-12-11-pedigree-and-certificate-pdfs-are-core-mvp : Pedigree and certificate PDF output is core MVP and never parked.
- 2026-12-11-live-deploy-manual-dev-deploy-cannot-reach-live : Live deploy is pressed by hand; dev deploy can never reach AskKim/Pedigree.
- 2026-12-12-memory-and-bundle-budgets-are-mission-critical : Memory and bundle budgets never rise quietly; each raise names its reason.
- 2026-12-12-source-ladder-and-no-house-rabbit-society : Sources follow one ladder, and the House Rabbit Society is never used.
- 2026-12-12-sample-breed-names-extend-the-presets : Keep Standard Chinchilla and Domestic Ferret sample names in breed presets.
- 2026-12-11-a-plan-closes-on-its-goal-in-the-app : A plan closes only after its goal is checked in the app.
- 2026-12-11-architecture-passes-run-from-one-template : Architecture passes follow docs/agent/rules/ARCHITECTURE_PASS.md: one layer per round, four-part proof.
- 2026-12-12-five-hidden-modules-stay-off-as-a-group : Feed, Client CRM, Judge's Notebook, Genetics Lab and Calendar stay hidden.
- 2026-12-12-sample-tools-chunk-not-a-budget-raise : sample-tools builds its own chunk; the boot ceiling stays at 1272 KiB.
- 2026-12-12-sample-feed-follows-the-module-switch : Sample data seeds feed only while feed is on; purge clears it.
- 2026-12-12-sample-legs-predate-the-show-record : Archived foundation animals keep their legsCount with no invented shows.
- 2026-12-12-hidden-modules-stay-empty-with-a-note : A hidden module stays empty of sample rows and says so.
- 2026-12-12-opfs-sahpool-hardening-waits-for-alpha-3 : handoff-opfs-sahpool-hardening waits for the alpha.3 tag; nobody works it early.
- 2026-12-13-photo-tiers-protect-memory-not-browsers : Photos follow device tier, never browser, so weak phones stay usable.
- 2026-12-13-dev-preview-two-build-split : admin compiles ON for dev preview and OFF for keeper builds.
- 2026-12-13-dev-preview-precache-covers-the-cold-store-migrator : dev preview precacheKiB rises 4438 to 4439 for src/storage/coldStoreMigration.ts.
- 2026-12-13-database-one-owner-opfs-db-lane : src/storage/databaseStore.ts is the one database owner; saves verify byte for byte.
- 2026-12-14-v3-gate-csv-in-and-out-imports-after-v3 : V3 gate: whole CSV in and out; Evans and Everbreed wait.
- 2026-12-14-five-hidden-modules-are-not-a-bundle : Feed, CRM, Judge's Notebook, Genetics Lab and Calendar are not a bundle.
- 2026-12-14-module-owns-its-doors-and-their-words : A module owns its buttons, doors and words, except shared doors.
- 2026-12-14-spreadsheet-weight-stays-on-the-animal : Imported spreadsheet weight stays on the animal, not as a dated entry.
- 2026-12-14-arba-reg-badge-names-the-thing : The pedigree badge reads 15 things to fix in the 3-gen tree.
- 2026-12-14-import-merge-button-prints-no-zero : The merge button prints no zero and no unhonoured total.
- 2026-12-14-breed-alias-warns-on-the-form-first : The Add form warns about a breed alias instead of merging breeds.
- 2026-12-14-herd-chips-are-filters-not-a-breakdown : Herd chips are filters, not a breakdown; counts and overlap stay.
- 2026-12-15-tauri-v2-windows-shell-option-a-storage-loopback-oauth : Tauri v2 shell in desktop-wrapper/ keeps Option A storage and loopback OAuth.
- 2026-12-16-show-legs-and-gc-display-owner : SEAM-11-1 and SEAM-11-2 own show legs through showResults.ts and grandChampionLabel.ts.
- 2026-12-15-hide-crossbreed-1 : HIDE-CROSSBREED-1 hides crossbreeding screens; stored crossbreed fields still parse and export.
- 2026-12-15-wool-panel-moves-into-wool-module : Wool & Fiber and IAGARB moved into the hidden wool module.
- 2026-12-15-herd-compact-selects-replace-chips : Compact selects replaced the herd chips in adc939376, superseding that row.
- 2026-12-16-counts-name-what-they-leave-out : A count must name what it leaves out; Active hides N retired.
- 2026-12-16-seam-11-1-legs-owner-herd : SEAM-11-1: herd owns legs through Animal.legsCount, one count rule.
- 2026-12-16-seam-11-2-grand-champion-owner-herd : SEAM-11-2: herd owns Grand Champion numbers through Animal.grandChampionNumber, one helper.
- 2026-12-16-orphan-crossbreed-owned-by-shell : SpeciesProfile.crossbreed belongs to shell, the species_profiles owner, kept as a removal candidate.
- 2026-12-16-orphan-crossbreed-naming-owned-by-shell : SpeciesProfile.crossbreed.naming belongs to shell, the species_profiles owner, as a removal candidate.
- 2026-12-16-orphan-crossbreed-mutt-breed-owned-by-shell : SpeciesProfile.crossbreed.muttBreed belongs to shell, the species_profiles owner, as a removal candidate.
- 2026-12-16-orphan-crossbreed-auto-promote-owned-by-shell : SpeciesProfile.crossbreed.autoPromote belongs to shell, the species_profiles owner, as a removal candidate.
- 2026-12-16-orphan-crossbreed-pedigree-depth-owned-by-shell : SpeciesProfile.crossbreed.pedigreeDepth belongs to shell, the species_profiles owner, as a removal candidate.
- 2026-12-16-orphan-animal-weaned-date-owned-by-herd : Animal.weanedDateIso belongs to herd, the animals owner, kept as a removal candidate.
- 2026-12-16-orphan-litter-milestone-notes-owned-by-breeding : LitterWeightMilestone.notes belongs to breeding, the breedings owner, kept as a removal candidate.
- 2026-12-16-dev-repo-keeps-only-what-the-build-check-or-poll-reads : AskKim/A3-5 keeps only files its build, check or poll reads.
- 2026-12-16-team-prose-in-buffy-wire-and-ask-move-later : Team prose and audits live in AskKim/buffy; wire files move there later.
- 2026-12-16-live-repo-fetches-recent-assistant-files : Live-repo assistants fetch recent files from AskKim/A3-5 and AskKim/buffy.
- 2026-12-16-recovery-keys-are-core-identity : ARBA registration and Grand Champion numbers are core identity and never hideable.
- 2026-12-17-merge-train-per-drain-build-batching : Merge Train batches build-heavy gates once per drain, skipping only non-bundle paths.
- 2026-12-17-admin-and-developer-stay-reachable-offline-and-after-update : Admin and Developer stay reachable offline, with six rescue chunks precached.
- 2026-12-18-merge-train-batch-renders-fast-gates-and-wire-union : Merge Train batches renders and builds once per drain, auto-resolving wire files.
- 2026-12-19-only-what-an-ai-platform-needs-stays : AskKim/A3-5 keeps only files AI platforms, the build, checks or polls need.
- 2026-12-19-plans-leave-a3-5 : Plans left AskKim/A3-5 for AskKim/staging; the suggestions backlog stays.
- 2026-12-19-app-read-documents-live-under-docs-app : App-read documents live under docs/app/; admin ones sit under docs/app/admin/.
- 2026-12-20-v4-engine-public-surfaces : The engine exposes IDiagnosticSink, IEngineEventBus, ISchemaMigrator, import/export contracts and AppRouteDescriptor.
- 2026-12-21-multi-window-print-preview-single-owner : No second app window; print preview shares one database owner.
- 2026-12-21-windows-lan-discovery-measurement : Windows shell LAN discovery uses UDP port 45872 through bridge_lan_discover_peers, unwired.
- 2026-12-21-windows-usb-backup-drive-measurement : Windows shell exposes removable drives through bridge_usb_drives_list, not yet in backup UI.
- 2026-12-21-windows-nsis-local-sync-firewall-rule : NSIS adds one firewall rule for pedigree-desktop.exe on private and domain networks.
- 2026-12-21-growth-chart-decision : The weight trend chart belongs to growth; hidden growth draws no chart.
- 2026-12-21-csv-dot-date-reading : Dot dates with both parts 12 or under stay blank, never guessed.
- 2026-12-21-messy-import-weight-name-reader : One weight and name reader serves all imports; bad weights become 0.
- 2026-12-22-messy-import-duplicate-ear-tag-warning : A dropped duplicate row warning names the ear tag, as BR-1.
- 2026-12-22-v4-engine-extraction-architecture : Engine lives in AskKim/offline-pwa-engine under packages/engine; boot entries stay untouched through shims.
- 2026-12-22-v4-engine-licence-dual-grant : Engine and starter repos keep AGPL-3.0-or-later with Apache-2.0 dual grant.
- 2026-12-22-agents-md-freebuff-file-calls-only-freebuff-md : AGENTS.md names only FREEBUFF.md for Freebuff; other pages come through it.
- 2026-12-22-no-looping-file-calls-in-work-chat-reading-path : Reading paths never loop; GEMINI.md stays the one possible exception.
- 2026-12-22-no-duplicate-file-calls-in-work-chat-reading-lists : A reading list names each file once unless a platform requires repeats.
- 2026-12-22-no-buffy-terms-in-work-chat-reading-path : Work-chat reading paths carry no Buffy terms; FREEBUFF.md keeps platform terms.
- 2026-12-22-read-chain-row-1 : AGENTS.md keeps 1,000 B reserve; lists avoid loops, repeats and Buffy terms.
- 2026-12-22-master-prompt-opens-only-own-platform-file : The master prompt reads AGENTS.md and only its one platform file.
- 2026-12-22-precache-ceilings-raised-12-kib-for-working-room : Both precache ceilings rise 12 KiB: keeper 4655 and dev preview 4973.
- 2026-12-22-line-moving-edits-check-inbound-pointers : Line-moving edits must check inbound pointers; AGENTS.md edits ask the owner.
