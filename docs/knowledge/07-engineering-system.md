## 07 — The engineering system

This repository treats its own correctness as a product. Almost every rule has a script that fails when
the rule is broken, and almost every generated document has a gate that fails when the document drifts.
The result is a codebase that is unusually safe to change — once you know which check answers which
question.

### PART 1 — FOR HUMANS

**Why there are so many checks.** The app holds someone's breeding records. A silent data loss, a
half-applied restore or a cached old version is much worse than a failed build. So the project encodes
each past accident as a small automatic test: "this error must never be swallowed silently", "this file
must never be edited without re-locking it", "a hidden feature must actually be absent from the
download". The checks are fast enough to run on every change, and CI runs the same list.

**What a change looks like.** Install once, make the change, run the checks, run the build, and commit.
If the change adds a dependency, a screen, a database table or a script, the knowledge base and the
generated indexes must be regenerated in the same commit; a gate tells you if you forgot.

**Where to look when something fails.** The failure message names the file and the rule. `scripts/README.md`
explains every gate in one table. This chapter explains how the pieces fit and which checks need a build.

### PART 2 — FOR AI / DEVELOPERS

**Install and run.** `npm ci` (lockfile is the contract), `npm run prepare` (git hooks), `npm run dev`
(`0.0.0.0:3000`). Node 22 is the supported runtime. Verification is two-tier: the local inner loop
runs `npm run verify:fast` (`tsc --noEmit`, `vitest run --changed --passWithNoTests`, and
`verify:gates`, ~20 s), while the outer `verify:coverage` gate (whole suite + coverage floors,
measured 109–265 s on Freebuff / ~200 s on CI) runs in GitHub Actions (`.github/workflows/ci.yml` on
`push`, `pull_request`, and `workflow_dispatch`) and locally only at explicit milestone sign-off.
`npm run verify` still chains `verify:gates` + `verify:coverage` for full local runs.
`npm run build`, `verify:chunks`, `verify:hidden-omission`, `verify:reflow-browser` and
`verify:indexability` need `dist/` and sit outside `verify` deliberately.

**The gate chain (generated).**

<!-- KB:GENERATED:GATES -->

`npm run verify` is two halves so each fits a five-minute shell: `verify:gates` (fast, no build output) and `verify:coverage` (the whole suite under the coverage floors). Neither half alone is a full pass. `verify:gates` currently runs 38 commands:

- `npm run lint`
- `npm run lint:code`
- `npm run verify:naming`
- `npm run verify:modules`
- `npm run verify:module-hidability`
- `npm run verify:keep-off`
- `npm run verify:fixtures`
- `npm run verify:active-adapter`
- `npm run verify:docs`
- `npm run verify:notices`
- `npm run verify:knowledge-base`
- `npm run verify:agent-config`
- `npm run verify:layers`
- `npm run verify:engine`
- `npm run verify:boot-shims`
- `npm run verify:framework-manifest`
- `npm run verify:extraction`
- `npm run verify:android`
- `npm run verify:windows-installer`
- `npm run verify:versions`
- `npm run verify:static`
- `npm run verify:a11y-keyboard`
- `npm run verify:a11y-targets`
- `npm run verify:browser-floor`
- `npm run verify:syntax-floor`
- `npm run verify:reflow`
- `npm run verify:human-register`
- `npm run verify:silent-catches`
- `npm run verify:landing-merge`
- `npm run verify:memory`
- `npm run verify:team-copy-drift`
- `npm run verify:landing-tree`
- `npm run verify:locale-formatter`
- `npm run verify:secret-scan`
- `npm run verify:pages-publication`
- `npm run verify:decisions`
- `npm run verify:gate-map`
- `npm run verify:audit-budget`

Build-dependent gates deliberately sit outside that chain because they read `dist/`: `npm run build`, `verify:chunks`, `verify:hidden-omission`, `verify:reflow-browser`, `verify:indexability` and the subpath `verify:site-identity` run. CI runs the same list as separate steps; `verify:sweep-parity` fails when the local chain, CI and the full-sweep table disagree.

<!-- /KB:GENERATED:GATES -->

**All npm scripts (generated).**

<!-- KB:GENERATED:SCRIPTS -->

114 npm scripts are declared. `scripts/README.md` explains what each gate fails on; this table exists so a reader can see the shape without opening the package file.



**Verification gates (58)**

| Script | Command |
| --- | --- |
| `npm run verify:engine` | `tsx scripts/verify-engine.ts` |
| `npm run verify:boot-shims` | `tsx scripts/verify-boot-shims.ts` |
| `npm run verify:framework-manifest` | `tsx scripts/verify-framework-manifest.ts` |
| `npm run verify:knowledge-base` | `tsx scripts/knowledge-base.ts --check` |
| `npm run verify:modules` | `tsx scripts/list-modules.ts --check` |
| `npm run verify:module-hidability` | `tsx scripts/verify-module-hidability.ts` |
| `npm run verify:keep-off` | `tsx scripts/verify-keep-off-modules.ts` |
| `npm run verify:fixtures` | `tsx scripts/verify-fixtures.ts` |
| `npm run verify:active-adapter` | `tsx scripts/verify-active-adapter-imports.ts` |
| `npm run verify:docs` | `tsx scripts/verify-structure.ts && tsx scripts/verify-licence.ts && tsx scripts/verify-rule-duplication.ts && tsx scripts/agent-rules.ts --check` |
| `npm run verify:notices` | `tsx scripts/verify-notices.ts` |
| `npm run verify:agent-config` | `tsx scripts/verify-agent-config.ts` |
| `npm run verify:team-copy-drift` | `tsx scripts/verify-team-copy-drift.ts` |
| `npm run audit:docs` | `tsx scripts/audit-docs.ts` |
| `npm run audit:rabbit-isms` | `tsx scripts/check-rabbit-isms.ts` |
| `npm run verify:layers` | `tsx scripts/audit-layers.ts` |
| `npm run verify:extraction` | `tsx scripts/rehearse-engine-extraction.ts` |
| `npm run verify:android` | `tsx scripts/verify-android.ts` |
| `npm run verify:windows-installer` | `tsx scripts/verify-windows-installer.ts` |
| `npm run verify:versions` | `tsx scripts/verify-versions.ts` |
| `npm run verify:naming` | `tsx scripts/verify-naming.ts && tsx scripts/verify-cold-store.ts && tsx scripts/verify-engine-name.ts` |
| `npm run audit:long-functions` | `tsx scripts/count-long-functions.ts` |
| `npm run verify:gates` | `tsx scripts/run-gates.ts` |
| `npm run verify:test-baseline` | `tsx scripts/verify-test-baseline.ts` |
| `npm run verify:fast` | `tsc --noEmit && vitest run --changed --passWithNoTests && npm run verify:gates` |
| `npm run verify:chunks` | `tsx scripts/verify-chunk-graph.ts` |
| `npm run verify:bundle-budget` | `tsx scripts/verify-bundle-budget.ts` |
| `npm run verify:hidden-omission` | `tsx scripts/verify-hidden-omission.ts` |
| `npm run verify:build` | `npm run build && npm run verify:chunks && npm run verify:hidden-omission && npm run verify:reflow-browser` |
| `npm run verify:hidden-builds` | `tsx scripts/verify-hidden-builds.ts` |
| `npm run verify:decisions` | `tsx scripts/verify-decisions.ts` |
| `npm run verify:gate-map` | `tsx scripts/verify-gate-map.ts` |
| `npm run verify:a11y-keyboard` | `tsx scripts/verify-a11y-keyboard.ts` |
| `npm run verify:a11y-targets` | `tsx scripts/verify-a11y-targets.ts` |
| `npm run verify:static` | `tsx scripts/verify-contrast.ts && tsx scripts/verify-facades.ts` |
| `npm run verify:browser-floor` | `tsx scripts/verify-browser-floor.ts` |
| `npm run verify:syntax-floor` | `tsx scripts/verify-syntax-floor.ts` |
| `npm run verify:reflow` | `tsx scripts/verify-reflow.ts` |
| `npm run verify:reflow-browser` | `tsx scripts/verify-reflow-browser.ts` |
| `npm run verify:print-pages` | `tsx scripts/verify-blank-print-pages.ts && tsx scripts/verify-task-list-print-pages.ts` |
| `npm run verify:click-through` | `tsx scripts/click-through-browser.ts` |
| `npm run verify:pages-publication` | `tsx scripts/verify-pages-publication.ts` |
| `npm run verify:dev-preview-admin` | `tsx scripts/verify-dev-preview-admin.ts` |
| `npm run verify:silent-catches` | `tsx scripts/verify-silent-catches.ts` |
| `npm run verify:memory` | `tsx scripts/verify-memory-budget.ts` |
| `npm run verify:landing-tree` | `tsx scripts/verify-landing-tree.ts` |
| `npm run verify:secret-scan` | `tsx scripts/verify-secret-scan.ts` |
| `npm run verify:locale-formatter` | `tsx scripts/verify-locale-formatter.ts` |
| `npm run verify:coverage` | `tsx scripts/coverage-scope.ts` |
| `npm run verify:site-identity` | `tsx scripts/verify-site-identity.ts` |
| `npm run verify:indexability` | `tsx scripts/verify-indexability.ts` |
| `npm run verify:human-register` | `tsx scripts/verify-human-register.ts` |
| `npm run verify:live-docs` | `tsx scripts/verify-live-docs.ts` |
| `npm run verify:merge-integrity` | `tsx scripts/verify-merge-integrity.ts` |
| `npm run verify:landing-merge` | `tsx scripts/verify-landing-merge.ts` |
| `npm run verify:audit-budget` | `tsx scripts/verify-audit-budget.ts` |
| `npm run verify:hidden-boot` | `tsx scripts/verify-hidden-boot.ts` |
| `npm run verify:plugin-packages` | `tsx scripts/verify-plugin-packages.ts` |

**Generators and registries (5)**

| Script | Command |
| --- | --- |
| `npm run sites:stage` | `node scripts/sites-stage.mjs` |
| `npm run relock:boot` | `tsx scripts/relock-boot.ts` |
| `npm run list:modules` | `tsx scripts/list-modules.ts` |
| `npm run knowledge:write` | `tsx scripts/knowledge-base.ts --write` |
| `npm run regen:agent-config` | `tsx scripts/regen-agent-config.ts --write` |

**Plans, handoffs and release context (6)**

| Script | Command |
| --- | --- |
| `npm run preflight` | `node prompts/preflight/uni/scripts/preflight-run-context.mjs` |
| `npm run preflight:gen` | `node prompts/preflight/uni/scripts/gen-preflight.mjs` |
| `npm run preflight:lint` | `node prompts/preflight/uni/scripts/preflight-lint.mjs` |
| `npm run preflight:report` | `node prompts/preflight/uni/scripts/preflight-final-report.mjs` |
| `npm run rules:load` | `tsx scripts/agent-rules.ts --load` |
| `npm run pre-merge:check` | `tsx scripts/pre-merge-check.ts` |

**App lifecycle (9)**

| Script | Command |
| --- | --- |
| `npm run dev` | `vite` |
| `npm run build` | `vite build` |
| `npm run preview` | `vite preview` |
| `npm run prepare` | `node scripts/install-git-hooks.mjs` |
| `npm run clean` | `rm -rf dist server.js` |
| `npm run lint` | `tsc --noEmit` |
| `npm run test` | `vitest run` |
| `npm run indexnow` | `node scripts/indexnow.mjs` |
| `npm run owner:queue` | `tsx scripts/print-owner-queue.ts` |

**Coverage shards (8)**

| Script | Command |
| --- | --- |
| `npm run coverage:area` | `node scripts/coverage-area.mjs` |
| `npm run coverage:domain` | `COVERAGE_AREA=domain vitest run src/domain --coverage && node -e "console.log('[coverage:domain] the domain shard is green: its tests pass and its coverage is in coverage/shards/domain/ — reported, not enforced, because ` |
| `npm run coverage:components` | `COVERAGE_AREA=components vitest run src/components --coverage && node -e "console.log('[coverage:components] the components shard is green: its tests pass and its coverage is in coverage/shards/components/ — reported, no` |
| `npm run coverage:storage` | `COVERAGE_AREA=storage vitest run src/storage --coverage && node -e "console.log('[coverage:storage] the storage shard is green: its tests pass and its coverage is in coverage/shards/storage/ — reported, not enforced, bec` |
| `npm run coverage:hooks` | `COVERAGE_AREA=hooks vitest run src/hooks --coverage && node -e "console.log('[coverage:hooks] the hooks shard is green: its tests pass and its coverage is in coverage/shards/hooks/ — reported, not enforced, because verif` |
| `npm run coverage:engine` | `COVERAGE_AREA=engine vitest run src/engine --coverage && node -e "console.log('[coverage:engine] the engine shard is green: its tests pass and its coverage is in coverage/shards/engine/ — reported, not enforced, because ` |
| `npm run coverage:native` | `COVERAGE_AREA=native vitest run src/native --coverage && node -e "console.log('[coverage:native] the native app shard is green: its tests pass and its coverage — the bridge and the native release checks — is in coverage/` |
| `npm run coverage:scripts` | `COVERAGE_AREA=scripts vitest run src/domain/__tests__ scripts --coverage && node -e "console.log('[coverage:scripts] the scripts shard is green: its tests pass and its coverage is in coverage/shards/scripts/ under its ow` |

**Other (28)**

| Script | Command |
| --- | --- |
| `npm run build:audit` | `tsx scripts/build-audit.ts` |
| `npm run preview:restart` | `tsx scripts/preview-restart.ts` |
| `npm run pedigree:from-backup` | `node --import tsx scripts/pedigree-from-backup.mjs` |
| `npm run test:changed` | `vitest related --run` |
| `npm run workflows:write` | `tsx scripts/workflow-catalog.ts --write` |
| `npm run payloads:write` | `tsx scripts/hidden-payload-manifest.ts --write` |
| `npm run changelog:modules` | `tsx scripts/changelog-modules.ts --write` |
| `npm run lint:code` | `oxlint --config .oxlintrc.json src scripts checks` |
| `npm run scan:duplicate-helpers` | `tsx scripts/scan-duplicate-helpers.ts` |
| `npm run verify` | `npm run verify:gates && npm run verify:coverage && npm run verify:test-baseline -- --results coverage/vitest-report.json` |
| `npm run measure` | `tsx scripts/measure.ts` |
| `npm run guard` | `node scripts/repo-guard.mjs` |
| `npm run land` | `tsx scripts/land.ts` |
| `npm run land:batch` | `tsx scripts/land.ts --batch` |
| `npm run start:here` | `tsx scripts/start-here.ts` |
| `npm run proof:factory-reset` | `tsx scripts/proof-factory-reset-browser.ts` |
| `npm run check:offline-deep-links` | `tsx scripts/verify-offline-deep-links.ts` |
| `npm run check:captive-portal-deep-link` | `tsx scripts/check-captive-portal-deep-link.ts` |
| `npm run check:generated-files` | `tsx scripts/check-generated-files.ts` |
| `npm run check:worker-update` | `tsx scripts/check-worker-update.ts` |
| `npm run check:clock-skew-offline` | `vitest run --config checks/clock-skew-offline/vitest.config.ts` |
| `npm run check:schema-change-bump` | `vitest run --config checks/schema-change-bump/vitest.config.ts` |
| `npm run check:boot-entry-lock` | `vitest run --config checks/boot-entry-lock/vitest.config.ts` |
| `npm run ask:index` | `tsx scripts/ask-index.ts` |
| `npm run ask:append` | `tsx scripts/ask-append.ts` |
| `npm run wire:index` | `tsx scripts/wire-index.ts` |
| `npm run wire:append` | `tsx scripts/wire-append.ts` |
| `npm run screens:walk` | `node scripts/screens-walk.mjs` |

<!-- /KB:GENERATED:SCRIPTS -->

**Dependencies (generated).**

<!-- KB:GENERATED:DEPENDENCIES -->

Every package in `package.json` is listed below with the reason it is there and the number of source files that name it. The install is `npm ci` from the committed lockfile; `.npmrc` sets `legacy-peer-deps=true`, `audit=false` and `fund=false`. The `workbox-build` override pins its `glob` dependency.

### Runtime dependencies (47)

| Package | Declared | Files naming it | Why it is here |
| --- | --- | --- | --- |
| `@askkim/binder` | `0.1.0-alpha.4` | 5 | Extracted route-less `binder` plugin package (printable binder options, divider tabs, ink-saver controls), pinned exact on npm. |
| `@askkim/cages` | `0.1.0-alpha.7` | 13 | Extracted route-less `cages` plugin package (facility pen board, occupant chips, new-cage form, cage editor field), pinned exact on npm. |
| `@askkim/care-log` | `0.1.0-alpha.9` | 6 | Extracted Care Log plugin package (Care Log entry/view logic, Withdrawal Hold Poster, and Veterinary Visit Packet), pinned exact on npm. |
| `@askkim/health-reference` | `0.1.0-alpha.5` | 7 | Extracted route-less `healthReference` plugin package (vet PDF folder pointer, health wikis, backup reminder), pinned exact on npm. |
| `@askkim/offline-pwa-engine` | `0.1.0-alpha.5` | 3 | Standalone React-free offline PWA engine (`@engine/*`, `@features/*`, and optional `./react/*` hooks) published on npm. |
| `@askkim/pedigree-admin` | `0.1.0-alpha.5` | 8 | Extracted `admin` cluster plugin package (`AdminScreen`, Prompts, Suggestions, Hide Module Helper, Workflows, Storage Stress), pinned exact on npm. |
| `@askkim/pedigree-bench` | `0.1.0-alpha.3` | 3 | Extracted `bench` plugin package (working bench route, queue cards, quick-add modal, treatment preset chips, session helpers), pinned exact on npm. |
| `@askkim/pedigree-cage-cards` | `0.1.0-alpha.4` | 5 | Extracted `cage-cards` plugin package (4x2 thermal cage/hutch/pen cards, label presets, 8-up batch print sheets), pinned exact on npm. |
| `@askkim/pedigree-calendar` | `0.1.0-alpha.5` | 22 | Extracted `calendar` plugin package (calendar month grid, day panel, multi-species agenda, calendar export builders), pinned exact on npm. |
| `@askkim/pedigree-cards` | `0.1.0-alpha.3` | 3 | Extracted `pedigree-cards` plugin package (shareable pedigree cards, breeder showcase/for-sale catalog, photo watermarking), pinned exact on npm. |
| `@askkim/pedigree-charts` | `0.1.0-alpha.4` | 5 | Extracted Pedigree Charts plugin package (`linebreeding-map` overlay and `descendants` poster), pinned exact on npm. |
| `@askkim/pedigree-crm` | `0.1.0-alpha.6` | 10 | Extracted `crm` plugin package (Client CRM, waitlist, reservations, sales ledger, breeder contacts), pinned exact on npm. |
| `@askkim/pedigree-docs` | `0.1.0-alpha.2` | 3 | Extracted `documentation` content pack (pedigree/species guide catalog and drafted placeholder docs for `@askkim/pwa-docs`), pinned exact on npm. |
| `@askkim/pedigree-economics` | `0.1.0-alpha.5` | 10 | Extracted `economics` plugin package (economics ledger, P&L summaries, feed cost rollups, margin analysis), pinned exact on npm. |
| `@askkim/pedigree-elegs` | `0.1.0-alpha.3` | 6 | Extracted `e-legs` plugin package (Earned Legs screen, Herd Leg Entry button, filter helpers), pinned exact on npm. |
| `@askkim/pedigree-evans` | `0.1.0-alpha.2` | 4 | Extracted `evans` plugin package (Evans ExportedData XML reader, preview, importer, and writer; stays hidden on MODULE_KEEP_OFF), pinned exact on npm. |
| `@askkim/pedigree-feed` | `0.1.0-alpha.6` | 14 | Extracted `feed` plugin package (feed inventory, allocations, biosecurity, recall exposure, manufacturer directory), pinned exact on npm. |
| `@askkim/pedigree-genetics` | `0.1.0-alpha.3` | 5 | Extracted `genetics` plugin package (Genetics Lab, Coat Explorer, Pairing Matrix, carrier filters, mounted genetics panels), pinned exact on npm. |
| `@askkim/pedigree-growth` | `0.1.0-alpha.5` | 7 | Extracted `growth` plugin package (Growth & Survival Lab, target curve charts, survival analytics), pinned exact on npm. |
| `@askkim/pedigree-herdboss` | `0.1.0-alpha.1` | 3 | Extracted `herdboss` plugin package (HerdBoss table reader, normalizer, secondary/photo importer, and run state; stays hidden on MODULE_KEEP_OFF), pinned exact on npm. |
| `@askkim/pedigree-host` | `0.1.0-alpha.13` | 8 | Shared host domain models, sanitization, alerts, genetics helpers, `DialogShell`, and web file actions for the 24 extracted `@askkim/*` plugin packages, pinned exact on npm. |
| `@askkim/pedigree-journal` | `0.1.0-alpha.4` | 9 | Extracted `journal` plugin package (dated Personal Journal entries per species, distinct from `@askkim/care-log`), pinned exact on npm. |
| `@askkim/pedigree-judge` | `0.1.0-alpha.5` | 11 | Extracted `judge` plugin package (self-contained Judge Notebook: assignments, bids, contracts, clubs, expenses, mileage), pinned exact on npm. |
| `@askkim/pedigree-memo` | `0.1.0-alpha.6` | 4 | Extracted `memo` plugin package (species memo pad route, pinned dashboard card, memo templates, store actions), pinned exact on npm. |
| `@askkim/pedigree-ownership` | `0.1.0-alpha.3` | 3 | Extracted `ownership` plugin package (sole, co-owned, leased, and stud-service attribution logic and editor section), pinned exact on npm. |
| `@askkim/pedigree-reports` | `0.1.0-alpha.4` | 16 | Extracted `reports` plugin package (reports directory, preview tables, report catalog, report generators), pinned exact on npm. |
| `@askkim/pedigree-sample-data` | `0.1.0-alpha.3` | 7 | Extracted `sample-data` plugin package (sample herd datasets, inline placeholder photo, UI notices, test fixture builders), pinned exact on npm. |
| `@askkim/pedigree-shows` | `0.1.0-alpha.4` | 46 | Extracted `shows` plugin package (shows management, show results editor, show documents, transfer card), pinned exact on npm. |
| `@askkim/pedigree-tasks` | `0.1.0-alpha.4` | 6 | Extracted `tasks` plugin package (species task list route, hub task block, print helpers, CSV import, snooze/zone filters, seasonal task packs), pinned exact on npm. |
| `@askkim/pwa-cloud-sync` | `0.1.0-alpha.2` | 3 | Generic `cloud-sync` PWA plugin package (Drive AppFolder / OneDrive AppRoot sync, delta chunking, rolling backups, quota circuit breaker), pinned exact on npm. |
| `@askkim/pwa-diagnostics` | `0.1.0-alpha.6` | 8 | Extracted generic PWA diagnostics, recovery, storage forecast, scoped cache reset, rescue bundle, safe mode, capability matrix, and photo pruner plugin package, pinned exact on npm. |
| `@askkim/pwa-docs` | `0.1.0-alpha.2` | 3 | Generic `pwa-docs` PWA plugin package (reusable in-app help documentation modal viewer shell), pinned exact on npm. |
| `@askkim/pwa-import-export` | `0.1.0-alpha.3` | 4 | Extracted generic React import/export hub hooks, backup/restore action types, directory sync hooks, and reusable hub sections plugin package, pinned exact on npm. |
| `@askkim/pwa-p2p-sync` | `0.1.0-alpha.3` | 3 | Generic `p2p-sync` PWA plugin package (zero-server WebRTC DataChannel and local LAN delta-exchange sync protocol and UI), pinned exact on npm. |
| `@askkim/qr-codes` | `0.1.0-alpha.5` | 11 | Extracted route-less `qr-codes` plugin package (QR scanner modal, deep-link parser, thermal barn card), pinned exact on npm. |
| `@askkim/wool` | `0.1.0-alpha.7` | 13 | Extracted route-less `wool` plugin package (wool/fiber harvest panel and IAGARB scorecard), pinned exact on npm. |
| `@askkim/youth-4h-books` | `0.1.0-alpha.1` | 3 | Extracted route-less `youth-4h-books` plugin package (4-H youth project book contract and helpers), pinned exact on npm. |
| `@askkim/youth-ffa-books` | `0.1.0-alpha.1` | 3 | Extracted route-less `youth-ffa-books` plugin package (FFA youth project book contract and helpers), pinned exact on npm. |
| `@sqlite.org/sqlite-wasm` | `3.55.0-build1` | 2 | SQLite compiled to WebAssembly with the OPFS SAH-pool VFS: the S1 pool driver, loaded only through `await import()` inside its capability-probe branch; the wasm binary is served from `public/sqlite-wasm/`, never a CDN. |
| `fflate` | `0.8.4` | 16 | ZIP compression and extraction in the browser: backup archives, external import bundles and the support bundle (also inside the archive worker). |
| `lucide-react` | `1.96.0` | 280 | The icon set used by the shell and every screen; dev builds rewrite barrel imports to per-icon ESM to keep the preview light. |
| `react` | `19.3.1` | 514 | The UI runtime. The web app is React and must stay React (AGENTS.md §2). |
| `react-dom` | `19.3.1` | 6 | React rendering into the DOM, imported as `react-dom/client` at the boot entry. |
| `sql.js` | `1.17.0` | 15 | SQLite compiled to WebAssembly: the live relational store, executed in the page and persisted as raw `.sqlite` bytes. |
| `tesseract.js` | `7.0.0` | 4 | The OCR engine for paper pedigrees and feed tags. It is loaded lazily from same-origin files in `public/ocr/`, never from a CDN (IMP-387). |
| `workbox-precaching` | `7.4.1` | 2 | Precache of the built shell from `self.__WB_MANIFEST`, plus outdated-cache cleanup. |
| `workbox-routing` | `7.4.1` | 2 | Runtime route registration for the navigation fallback and the two cache-first routes. |

### Development dependencies (20)

| Package | Declared | Files naming it | Why it is here |
| --- | --- | --- | --- |
| `@tailwindcss/vite` | `^4.3.5` | 2 | Tailwind CSS v4 as a Vite plugin: the utility classes every screen uses, with no PostCSS config to maintain. |
| `@testing-library/dom` | `^10.4.2` | 1 | DOM queries for the component test suite. |
| `@testing-library/react` | `^16.3.3` | 2 | Renders real components under Vitest/jsdom. |
| `@types/node` | `^22.20.8` | 1 | Node types for the build config and the `scripts/` gates. |
| `@types/react` | `^19.3.4` | 1 | React type definitions. |
| `@types/react-dom` | `^19.3.0` | 1 | React DOM type definitions. |
| `@types/sql.js` | `^1.16.1` | 1 | Type definitions for the `sql.js` WASM API. |
| `@vitejs/plugin-react` | `^6.4.0` | 2 | JSX transform and the React refresh runtime for `npm run dev`; production builds use the same transform. |
| `@vitest/coverage-v8` | `^5.1.2` | 1 | V8 coverage provider behind `verify:coverage` and the coverage floors. |
| `es-check` | `^9.9.2` | 2 | Checks built eager chunks against the ES2018 syntax floor (`npm run verify:syntax-floor`), so a dependency cannot slip modern syntax past the build target. |
| `fake-indexeddb` | `^6.2.8` | 1 | An in-memory IndexedDB implementation so adapter and restore tests run in Node. |
| `jsdom` | `^31.0.1` | 1 | The DOM environment the component and hook suites run in. |
| `oxlint` | `^1.99.0` | 0 | Fast JS/TS/React linter (`npm run lint:code`, `.oxlintrc.json`) compatible with TypeScript 7.0.2 without requiring the TS compiler JS parser API. |
| `playwright` | `^1.66.1` | 14 | Headless Chromium for `verify:reflow-browser`, the build-only layout sweep. |
| `tailwindcss` | `^4.3.3` | 1 | The Tailwind v4 engine loaded by the Vite plugin; not imported by app code. |
| `tsx` | `^4.23.16` | 6 | Runs the TypeScript gates and generators under `scripts/` without a separate build step. |
| `typescript` | `^7.1.2` | 2 | The typechecker behind `npm run lint`, `verify:engine` and the isolated extraction rehearsal. |
| `vite` | `^8.4.6` | 19 | Dev server and production bundler (Rolldown-backed in Vite 8), with the custom plugins in `vite.config.ts`. |
| `vite-plugin-pwa` | `^2.0.0` | 2 | PWA manifest, service-worker packaging (`injectManifest`) and precache injection. |
| `vitest` | `^5.1.0` | 13 | The test runner for the suite under `src/**/__tests__`. |

`tesseract.js` shows a low file count because the app does not import its bundle directly: the engine is served from `public/ocr/` and reached through `src/storage/ocrEngineAssets.ts`, while the package remains the source of those files and the type surface for the parser.

### Vendored payloads owned by a hidden module (3)

`MODULE_BUILD_PAYLOADS` names the `public/` folder each hidden module owns; the build deletes that folder from `dist/` while the module is off, so it never enters the bundle or npm's dependency review. The bytes and their origin are still reviewable: `scripts/hidden-payload-manifest.json` records each file's owner, upstream package and version, size and SHA-256, and `verify:module-hidability` fails when the tree, the manifest, the `PAYLOAD_UPSTREAM` table or `THIRD_PARTY_NOTICES.md` disagree.

| File | Upstream | Owner module | Bytes | SHA-256 |
| --- | --- | --- | --- | --- |
| `public/ocr/eng.traineddata.gz` | @tesseract.js-data/eng 4.0.0_best_int | `ocr-parser` | 2952873 | `45b4cb346724ac17…` |
| `public/ocr/tesseract-core-simd-lstm.wasm.js` | tesseract.js-core 7.0.0 | `ocr-parser` | 3899472 | `c58b46a4c796c0b8…` |
| `public/ocr/worker.min.js` | tesseract.js 7.0.0 | `ocr-parser` | 111307 | `576b7df7e3393e13…` |

<!-- /KB:GENERATED:DEPENDENCIES -->

**Tests.** Test files live beside their subject in `__tests__/` folders (the live count is generated in chapter 01) and run under Vitest. Suites default to the `node` environment, and a file that needs a DOM opts in per file with an `@vitest-environment jsdom` pragma; `fake-indexeddb` supplies storage to those. Coverage is enforced by `verify:coverage` with per-area floors and collected by the `v8` provider, never `istanbul`; the shard
commands (`coverage:domain|components|storage|hooks|engine|native`) measure one area and enforce no floor, so
they are a diagnostic, never a substitute.

**Test-file speed: trim imports first, and measure a split before landing it (2027-01-02).** A test file pays for its import graph as well as for its test bodies: transform and import can be a third of a standalone run. Replacing heavy modules with light mocks of the same contract (the same prop types, the same hook tuple and state shape, the same loader and named-export contract, with the real helpers kept wherever an assertion depends on them) cut `herdOverlays.render.test.tsx` from 223 modules / 1.87 MB to 52 modules / 491 KB, and moved its interleaved paired median from 4,482 to 3,581 ms (−20.1%). The same kind of cut won in `herdScreenBulkAndFilters` (−13.9%, 3,708 → 3,193 ms), `animalProfileView` (−8.3%, 2,697 → 2,472 ms), `cloudAppFolderSync` (Vitest duration 302 → 247 ms) and `collectionActions` (Vitest duration 830 → 685 ms), with test counts and names unchanged. Mocks big enough to grow the test file go in a support file in the `__tests__/support/` folder beside it, so the test file itself does not grow. A split into two jsdom files is the other move, and on these fixed-size render files it did not pay: each extra jsdom file adds its own environment and module graph, and that cost more than the parallel test time saved. Two measured splits were slower on the paired median and were reverted the same day: `homeSpeciesScreenFlows` 4,468 → 5,034 ms (+12.7%) and `importExportHubRestore` 3,254 → 3,710 ms (+14%). So a test-speed change lands only when an interleaved paired control on the same host shows the paired median improved or did not regress, with the Vitest duration median reported beside the wall median; otherwise the change is reverted.

**The floor measured on main (2026-12-11).** A full `verify:coverage` on `main` at `2d1b046c` took **256 s** over **577 files** and passed: global **93.76% statements / 82.51% branches / 90.97% functions / 95.21% lines** against floors of 87/75/82/89, every per-area floor held with 3 to 9 points to spare (domain 95.55/82.48/96.46/97.28 of 92/78/93/94, components 91.97/83.27/87.10/93.20 of 84/75/77/84, storage 92.87/78.68/92.08/94.62 of 90/76/90/91, hooks 98.40/87.44/97.32/98.93 of 89/76/84/89, engine 93.41/84.91/94.47/95.41 of 85/75/90/88), and `verify:zero-coverage` found no `src/` file of 50 or more statements at 0%. CI still owns the schedule, not a different check: `npm run verify:coverage` is the same command with the same `vitest.config.ts` floors, and since 2026-12-13 CI runs it once in the required job as a report-only step (see below). The global floors now sit about 7 points under main, but their replacement belongs to P4 of `AskKim/staging/plans/handoff-v4-package-shell-and-gate-split.yaml`, which is post-release and still `[TODO]`; the raise this file's own rule implies (floor = measured − 1) is 92/81/89/94.

**Coverage is measured, not gating (owner's decision, 2026-12-11).** The full run takes more than eight minutes even on the largest machine the owner has. It was moved to CI to get it off the merge bottleneck, and then no one watched it there. While agents land in parallel it also fails for reasons that have nothing to do with the change under test. So the required `Test, Typecheck & Build` job runs it once, in a `continue-on-error` step: the step reports a coverage pass or fail and cannot fail the check, so the floor can never block a push or a pull request. That same run writes `coverage/vitest-report.json`, and the next step blocks only on a red test that is not on `docs/agent/known-red-tests.json`. The command and the `vitest.config.ts` floors are unchanged; no check was deleted and nothing moved out of the repo. The twice-daily agent run is still the real watch, and a manual run is one click on `ci.yml` in the Actions tab.

**Measured baseline (2026-12-08).** A full `verify:coverage` run took **275.0 s wall clock** while its
per-file durations summed to **259.0 s** across **491 files** and **4,653 tests** — an effective
parallelism of about **0.94**, so the run is near-serial and the wall time is set by the slowest
worker, not by the suite size (subsequent 2026-12-08/09 runs with `maxWorkers` floor 4 and fake-timer isolation removed measured 109–236 s on Freebuff and 365.56 s on a loaded 2-core VM across 503 files / 4,766 tests). Git hooks (`.githooks/pre-commit`, `.githooks/pre-push`) and the Merge Train (`.github/workflows/land-queue.yml`) intentionally skip `verify:coverage`, while post-merge `.github/workflows/ci.yml` and release workflows run it on 4-core runners. Remaining pre-V3 runtime hotspots uncovered by the 2026-12-08 audit are: uncached `initSqlJs(config)` WASM compilation on every adapter open in `src/storage/webSqliteRuntime.ts` (`createSqlJsStatic`) and `packages/engine/src/engine/storage/sqliteWasmStorageAdapter.ts` (`initialize`); unnecessary `@vitest-environment jsdom` pragmas on 6 zero-DOM worker/props suites and 6 `localStorage`-only storage suites; 16 child Node process spawns (`spawnSync`) in `sweepParity.test.ts` and `mergeTrain.test.ts`; 100k-iteration PBKDF2 fixtures in UI backup/restore and clock-skew suites; and unstubbed `window.scrollTo` stderr stack allocation in `vitest.setup.jsdom.ts`. That baseline is what a pool, worker-count or isolation-heuristic
change is measured against, before and after; it is a measurement, not a target. A change to the SQLite split, a restore path, the store
contract or an engine should add or update a test in the matching folder; the component suites render
real components with only ports mocked. For the V4 framework split, note five gate couplings: (1)
`tsconfig.engine.json` currently inherits `"types": ["vite/client", "vite-plugin-pwa/client"]` and
`"jsx": "react-jsx"` from `tsconfig.json` while `rehearse-engine-extraction.ts` symlinks root
`node_modules` and skips `__tests__`, so standalone `@engine/*` + `@features/*` compilation must tighten
to `"types": []`; (2) the pure framework tests that sat in content folders moved in V4 B7 to
`packages/engine/src/engine/__tests__/binaryEncoding.test.ts` and
`packages/engine/src/features/document-export/__tests__/printPreviewHelpers.test.ts`, so the standalone suite runs
them directly alongside `packages/engine/src/engine` and `packages/engine/src/features`; (3) `vitest.config.ts` pairs per-layer globs with a repo-wide global average floor (`87/75/82/89`) that only passes because `engine`/`domain`/`storage` (`90–93%` functions) pull up `src/components/**` (`41.6%` of repo lines, `84.0%` statements / `77.1%` functions / `85.7%` lines), so `M4` must replace the repo-wide global average with explicit targeted per-layer thresholds (`domain`, `storage`, `hooks`, `app`, `components`, plus standalone `vitest.engine.config.ts` thresholds for `engine` and `features`) before `M5` extracts framework folders; (4) thirteen scripts plus `decisions.json`
`invariants[].filePath` hardcode `src/{engine,features,utils}` paths (`audit-layers.ts`,
`rehearse-engine-extraction.ts`, `list-modules.ts`, `verify-inventory.ts`, `verify-readmes.ts`,
`verify-contrast.ts`, `verify-memory-budget.ts`, `verify-browser-floor.ts` — which regex-reads warning
floors directly out of `deviceCapabilityProfile.ts` — `verify-android.ts`, `lib/module-cycles.ts`,
`verify-a11y-targets.ts`, `verify-reflow.ts` and `knowledge-base.ts`); and (5) `verify:knowledge-base`
and `verify:licence` run on every slice, so any commit adding a package (such as
`@sqlite.org/sqlite-wasm` or `es-check`) must update `DEPENDENCY_PURPOSE`, `THIRD_PARTY_NOTICES.md` and
`npm run knowledge:write` in that same commit.

**The conventions that are gated.**

| Convention | Enforced by |
| --- | --- |
| Layer direction, no sibling-feature imports, no DOM in pure code | `verify:layers`, `modularLayerArchitecture.test.ts` |
| Engine/features/utils compile with no app layers present | `verify:engine`, `verify:extraction` |
| Every `src/**` and `scripts/*.ts` module has a `PART 1 — FOR HUMANS` / `PART 2 — FOR AI / DEVELOPERS` header, Part 1 first | `verify:dual-audience` (ratchet allowlist may only shrink) |
| Every internal doc page has both audience halves and is indexed in `docs/README.md`; every gate is listed in `scripts/README.md` | `npm run audit:docs -- --check` (manual; not in `verify:gates`) |
| Every folder README names its modules; no stale file citation | `verify:readmes` |
| Boot files (`src/main.tsx`, `src/App.tsx`, `index.html`) are SHA-256 locked | `npm run verify:decisions` (`BOOT_ENTRY_LOCK_CHECKSUMS`) |
| No `as any`, `@ts-ignore`, `@ts-expect-error`; root-cause typing only | review + `verify:agent-config` (rule text) |
| A silent `catch` must report or carry a written reason; the baseline may only shrink | `verify:silent-catches` |
| The store's 207-key surface cannot change without a changelog line | `verify:contract` |
| Components use facades, never the store internals | `verify:static` |
| A registered module must be hidable by route, payload, stub or shared-code reason | `verify:module-hidability` |
| Hidden modules must be absent from the bundle, precache, prerender and sitemap | `verify:hidden-omission` + `build` |
| Boot chunk count, largest chunk, precache size, data chunk ceilings | `verify:chunks` + `scripts/chunk-budget.json` |
| Memory budgets (photo caches, mirrors, snapshot thumbnails, startup payload) | `verify:memory` |
| 24px touch targets, accessible names, forced-colors/containment CSS | `verify:a11y-targets` |
| No horizontal overflow at 320/640 px on every deep-linkable route | `verify:reflow`, `verify:reflow-browser` |
| Version strings agree across four files + Gradle + Fastlane | `verify:versions` |
| Local chain, CI, the sweep table and the shipping workflows run the same gates | `verify:sweep-parity` |
| Decision-ledger invariants hold and generated renders agree | `verify:decisions` |
| The module catalogue and MODULES.md agree | `verify:modules` |
| **The knowledge base agrees with the code** | `verify:knowledge-base` |

**Large files and how to read them (generated).**

<!-- KB:GENERATED:LARGE_FILES -->

These files are large or generated. Read the smallest part you need, with the command beside it, instead of opening the whole file.

| File | Bytes | Ask it this way instead |
| --- | --- | --- |
| `EXTRACTION_INVENTORY.md` | 144,449 | grep the file path you care about |
| `MODULES.md` | 186,470 | `npm run list:modules` |
| `KNOWLEDGE_BASE.md` | — | open the chapter you need from the link tree; the prose lives in `docs/knowledge/01-system-overview.md` onward |
| `docs/decisions/decisions.json` | 149,627 | grep the decision id you need; `docs/decisions/INDEX.md` lists the ids — measure it, never open the whole file |
| `HUMAN_QUEUE.md` | 123,872 | `npm run owner:queue` |
| `docs/agent/team/wire/chats.md` | 1,099,546 | read the newest lines only (`tail -n 40 docs/agent/team/wire/chats.md`), never the whole file |
| `docs/agent/team/wire/bea.md` | 59,959 | read the newest lines only (`tail -n 40 docs/agent/team/wire/bea.md`), never the whole author file |
| `docs/agent/team/wire/bo.md` | 460,571 | read the newest lines only (`tail -n 40 docs/agent/team/wire/bo.md`), never the whole author file |
| `docs/agent/team/wire/casey.md` | 59,196 | read the newest lines only (`tail -n 40 docs/agent/team/wire/casey.md`), never the whole author file |
| `docs/agent/team/wire/dana.md` | 297,150 | read the newest lines only (`tail -n 40 docs/agent/team/wire/dana.md`), never the whole author file |
| `docs/agent/team/wire/frank.md` | 932 | read the newest lines only (`tail -n 40 docs/agent/team/wire/frank.md`), never the whole author file |
| `docs/agent/team/wire/jamie.md` | 710 | read the newest lines only (`tail -n 40 docs/agent/team/wire/jamie.md`), never the whole author file |
| `docs/agent/team/wire/nora.md` | 10,768 | read the newest lines only (`tail -n 40 docs/agent/team/wire/nora.md`), never the whole author file |
| `docs/agent/team/wire/terry.md` | 710 | read the newest lines only (`tail -n 40 docs/agent/team/wire/terry.md`), never the whole author file |
| `docs/agent/rules/COVERAGE.md` | 178,871 | `rg` it for one test or area — never read the whole page |
| `docs/agent/rules/SWEEP_RULED_OUT_AND_PHASES.md` | 94,635 | `rg` it for the finding or surface you care about |
| `docs/agent/rules/PLATFORM_RULES_FINDINGS.md` | 30,361 | `rg` it for one platform or finding |
| `src/components/README.md` | 131,992 | `rg` it for the component name |
| `src/domain/README.md` | 53,945 | `rg` it for the module name |
| `scripts/README.md` | 53,370 | `rg` it for the script or npm name |
| `scripts/SCRIPT_GATE_MAP.md` | 37,371 | `rg` it for the gate name |
| `src/app/adminDocs/team/LANDED.md` | 203,362 | `rg` it for the landing or topic you need |

<!-- /KB:GENERATED:LARGE_FILES -->

**File sizes (generated).**

<!-- KB:GENERATED:FILE_SIZES -->

These are the live byte sizes of every knowledge chapter and every rule file in `docs/agent/rules/`, read from the tree.

| File | Bytes |
| --- | --- |
| `docs/knowledge/01-system-overview.md` | 10,892 |
| `docs/knowledge/02-frontend.md` | 18,061 |
| `docs/knowledge/03-data-and-storage.md` | 11,277 |
| `docs/knowledge/04-domain-engines.md` | 13,864 |
| `docs/knowledge/05-engine-features-app.md` | 15,640 |
| `docs/knowledge/06-platform-build-release.md` | 16,022 |
| `docs/knowledge/07-engineering-system.md` | 47,426 |
| `docs/knowledge/08-history-and-hard-lessons.md` | 14,335 |
| `docs/knowledge/09-evaluation-and-review.md` | 13,282 |
| `docs/knowledge/10-live-and-dev-repositories.md` | 3,394 |
| `docs/agent/rules/AGENT_READING_MAP.md` | 6,594 |
| `docs/agent/rules/AI_STUDIO_FAST_BOOT.md` | 3,969 |
| `docs/agent/rules/ALPHA_3_RELEASE_READINESS.md` | 7,455 |
| `docs/agent/rules/ARCHITECTURE_PASS.md` | 33,554 |
| `docs/agent/rules/ASSISTANT_ROUND.md` | 3,953 |
| `docs/agent/rules/BROWSER_EVIDENCE.md` | 25,419 |
| `docs/agent/rules/COVERAGE.md` | 178,871 |
| `docs/agent/rules/DOC_CLAIMS.md` | 6,510 |
| `docs/agent/rules/DOC_INDEX_ROWS.md` | 4,174 |
| `docs/agent/rules/ENGINE_DIGEST.md` | 1,971 |
| `docs/agent/rules/ENGINE_REPO_SETUP.md` | 6,646 |
| `docs/agent/rules/FRIEND_TEST_KIT.md` | 13,477 |
| `docs/agent/rules/GUARDRAILS.md` | 3,872 |
| `docs/agent/rules/HIDE_MODULE.md` | 6,879 |
| `docs/agent/rules/IOS_STORAGE_ROUTING.md` | 3,110 |
| `docs/agent/rules/LIVE_HOSTING_AND_TOPOLOGY.md` | 11,182 |
| `docs/agent/rules/MEASURING.md` | 23,314 |
| `docs/agent/rules/MODULES_AND_OVERLAPS.md` | 14,857 |
| `docs/agent/rules/MODULE_FIELD_HOMES.md` | 6,555 |
| `docs/agent/rules/NIGHTLY_UPKEEP.md` | 3,016 |
| `docs/agent/rules/OFFLINE_DEEP_LINKS.md` | 3,692 |
| `docs/agent/rules/OLD_DEVICE_AND_BROWSER_FLOOR.md` | 16,909 |
| `docs/agent/rules/ORPHAN_DOCS_AND_RETIRED_WAKE_CARDS.md` | 3,560 |
| `docs/agent/rules/OWNER_QUEUE_DIGEST.md` | 3,943 |
| `docs/agent/rules/PEDIGREE_EXPRESS_PLAN.md` | 3,068 |
| `docs/agent/rules/PEDIGREE_FROM_BACKUP.md` | 2,893 |
| `docs/agent/rules/PLATFORM_RULES_FINDINGS.md` | 30,361 |
| `docs/agent/rules/PLATFORM_SHELLS.md` | 3,513 |
| `docs/agent/rules/POLL_LIST.md` | 1,935 |
| `docs/agent/rules/READING_CYCLE.md` | 6,970 |
| `docs/agent/rules/RULE_DETAILS.md` | 11,542 |
| `docs/agent/rules/SHAPES_AND_WORDS.md` | 5,976 |
| `docs/agent/rules/SILENT_CATCH_REASONS.md` | 11,405 |
| `docs/agent/rules/SWEEP_RULED_OUT_AND_PHASES.md` | 94,635 |
| `docs/agent/rules/WEEKLY_DOC_SWEEP.md` | 2,817 |
| `docs/agent/rules/WORKER_UPDATE.md` | 4,163 |

<!-- /KB:GENERATED:FILE_SIZES -->

**Generated files — never hand-edit.** `MODULES.md` (`npx tsx scripts/list-modules.ts --write`),
`dist/*` (`npm run build`), and the `KNOWLEDGE_BASE.md` link tree plus the generated blocks inside
`docs/knowledge/*.md` (`npm run knowledge:write`). The human queue is the opposite: `src/domain/humanAttentionRegister.ts`
is hand-authored, tiered and gated by `verify:human-register`. Prompt guardrails are `gated` rows in that same ledger. The decision ledger is the one
hand-written record: `docs/decisions/decisions.json`, checked by `npm run verify:decisions`.

**Rule load receipts.** A chat runs `npm run rules:load` for the five startup rule files and gets a startup receipt outside the tree. Only a chat about to land runs `npm run rules:load -- --landing` for `docs/user-terms/LANDING.md`, which writes a separate landing receipt. `npm run land` requires both receipts fresh. Reporting rules live in the Freebuff platform page, rendered into `FREEBUFF.md`.

**Plans, claims and landing.** Work that spans runs is a `workorder-<topic>.yaml` (or legacy
`handoff-<topic>.yaml`) in `AskKim/staging` `plans/` with a `status:` checklist. A3-5 reads that
folder read-only, and a chat claims a plan on the wire before its first edit. No plan command runs in
A3-5: the plan queue was removed on 2026-12-19. A finished plan file is deleted in the run that finishes it
(ask an assistant on the wire to delete it from staging). The owner's standing policy (2026-12-01)
lets any agent commit, push and merge to `main` itself **after** the gates pass; `release`, the Pages
workflow, tags and the live hosting path are out of scope without an explicit request.

**Writing discipline.** Diff-first edits (`str_replace`, never whole-file rewrites), read the window not
the file, batch tool calls, put scratch in `/tmp`, keep `AGENTS.md` under its 40,960-byte budget by
moving detail to a `docs/` page. Report a finished turn as one line: `Verified: PASS` or
`Verified: FAIL — <the check>`, never a command list. Pushback is expected when a premise is wrong or a
gate is being loosened.

**How to add each kind of thing.**

| Adding… | Files to touch | Gates that will tell you |
| --- | --- | --- |
| A module | the file with a dual-audience header, its folder README row, a test if it branches | `npm run audit:docs -- --check` (manual) |
| A screen/route | `src/components/routes/<id>.tsx` + the three records in `routes/index.tsx`; prerender only if deep-linkable | `verify:module-hidability`, `verify:reflow`, `build`+`verify:indexability` |
| A dependency | `package.json` + the `DEPENDENCY_PURPOSE` map in `scripts/knowledge-base.ts` + this document | `verify:knowledge-base` |
| A SQLite table | `sqliteSchema.ts` migration + row mappers/writers/readers + the `TABLE_PURPOSE` map | `verify:knowledge-base`, storage tests, native schema guard |
| A file format | an importer/exporter module, its registry row, a module id, the app CSV schema | `verify:module-hidability`, `verify:layers` |
| A storage backend | an `IStorageAdapter` implementation in `@engine/storage` + the composition-root choice | `verify:engine`, `verify:extraction`, storage tests |
| A gate | `scripts/verify-*.ts` with the dual header, the npm script, `verify:gates` **and** a `ci.yml` step, `scripts/README.md` | `npm run audit:docs -- --check` (manual) |
| A settled decision | a `soft`/`rule`/`gated` row in `docs/decisions/decisions.json`, with `where`, `gate` and `invariants` on a gated row | `verify:decisions` |

**The self-updating knowledge base.** `KNOWLEDGE_BASE.md` is a short link tree into the chapters in
`docs/knowledge/*.md`; each chapter carries its own generated blocks from live facts. The loop is:
change code → `npm run knowledge:write` → commit the regenerated index and chapters with the change.
`verify:knowledge-base` runs inside `verify:gates`, so a forgotten regeneration fails the same way a
broken layer rule does. Facts regenerate themselves; the prose is curated, and the gate refuses a
dependency or table with no written purpose.
