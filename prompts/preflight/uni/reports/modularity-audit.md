# Modularity Audit — 2026-12-24T03:42:00Z — freebuff — freebuff/e7e1770682ef472fb1e8c1f7 @ 0.1.0-alpha.4

**Base:** `e773b63a90fa54a2fad4030547984d52b0a8ca6b` (fresh `origin/main`, 2026-12-24T02:05:46Z).
**Engine pin:** submodule `packages/engine` at `d2117287456cad7a8ace2ee4f03f9729ed36d325` (`AskKim/offline-pwa-engine`, version `0.1.0-alpha.3`); npm dependency `@askkim/offline-pwa-engine` `0.1.0-alpha.3`.
**Mode:** full sweep step `modularity-check`, report only. No source, test, gate, ceiling, manifest, prompt-rule, `AGENTS.md`, master prompt, deploy file, scorecard logic or live repo change.

## Verdict

Already done FLAG (flagged=6 unresolved=6)

The layer contract holds on the current tree: 0 directional-import violations, 0 sibling-feature imports, 0 Node built-in imports, 0 component→storage runtime edges, 0 concrete `pedigreeBridge` imports outside `src/native`, 0 allowlisted legacy violations, and 0 module cycles in the gate's seven scanned directories. All 6 findings below are gate-coverage, cycle-coverage, inventory and documentation drift found by the static audit outside the current gates; they are left open because this run is report-only.

## Inventory

### Checks run (command — exit — result)

| Command | Exit | Result |
| --- | ---: | --- |
| `git fetch origin main -q` | 0 | `origin/main` = `e773b63a90fa54a2fad4030547984d52b0a8ca6b` |
| `npm ci --no-audit --no-fund` | 0 | 461 packages installed |
| `git submodule update --init --depth 1 packages/engine` | 0 | `packages/engine` checked out at `d2117287456cad7a8ace2ee4f03f9729ed36d325` |
| `npm run rules:load` | 0 | Rules loaded, receipt written |
| `npm run lint` (`tsc --noEmit`) | 0 | PASS |
| `npm run lint:code` (`oxlint`) | 0 | 0 errors, 877 warnings across 1,736 files |
| `npm run verify:layers` | 0 | PASS — 0 allowlisted legacy violation(s), 0 new; component→storage coupling 0/0; 0 circular module import(s) |
| `npm run verify:engine` (`tsc -p tsconfig.engine.json --noEmit`) | 0 | PASS (silent on success) |
| `npm run verify:extraction` | 0 | PASS — `packages/engine/src/engine` + `features` + `utils` compiled with zero domain/app/storage files; 74 test file(s) / 855 test(s) passed |
| `npm run verify:modules` | 0 | PASS — 106 framework/non-content + 693 content-specific modules verified and synced (799 total) |
| `npm run verify:inventory` | 0 | PASS — 402 listed files match the catalog (60 engine, 186 domain, 30 features, 62 app, 48 storage, 16 utils) |
| `npx tsx scripts/verify-facades.ts` | 0 | PASS — 317 component file(s) reach the store through the facades |
| `npm run verify:decisions` | 0 | PASS — 138 decision(s) valid; every active gated invariant holds on disk |
| `npm run verify:agent-config` | 0 | PASS — rules receipt current; 7 full-rule files, 15 invariants, 18 cited scripts resolve |
| `npm run verify:framework-manifest` | 0 | PASS — 55 specifiers across `src/`, 55 files mapped, 5 React entries behind `./react`, 1 runtime dependency |
| `npm run verify:active-adapter` | 0 | PASS — exactly two callers of `activeWorkspaceAdapter` |
| `npm run verify:naming` | 0 | PASS — naming, cold-store glossary and engine-name (`core` path) checks clean |
| `npm run verify:knowledge-base` | 0 | PASS — 10 chapters, 30 dependencies, 25 routes, 138 decisions synced |
| `npm run verify:docs` | 0 | PASS — structure, licence and rule-duplication checks clean |
| `npm run verify:gates` | 0 | PASS — every gate in `scripts/gates.json` green, including `verify:static` and `verify:audit-budget -- --build` |
| `npm run build` | 0 | PASS — `vite build`, precache 124 entries / 4639.21 KiB |
| `npm run verify:chunks` | 0 | PASS — 107 chunks, 610 static edges, 0 chunk cycles; largest code chunk 370 KiB (`index-BkoZDe7t.js`); precache 124/133, boot 21/29 |
| `npx vitest run src/domain/__tests__/modularLayerArchitecture.test.ts` | 0 | PASS — 15 tests / 15 passed |
| `(cd packages/engine && npx tsx scripts/verify-shareable-identifiers.ts)` | 0 | PASS — 99 non-test source files carry no livestock terms or unparameterised pedigree identifiers |
| `(cd packages/engine && npx tsx scripts/verify-opt-in-exports.ts)` | 0 | PASS — 4 opt-in capabilities behind documented subpaths; 90 engine/feature files import no React/lucide-react |
| `(cd packages/engine && npx tsx scripts/verify-readme-claims.ts)` | 0 | PASS |
| `(cd packages/engine && npx tsx scripts/verify-agent-entry.ts)` | 0 | PASS |
| `node prompts/preflight/uni/scripts/preflight-lint.mjs` | 0 | PREFLIGHT_LINT_OK |
| `node prompts/preflight/uni/scripts/gen-preflight.mjs --check` | 0 | Preflight manifest valid (31 steps); generated files in sync |
| `npm run audit:long-functions` | 0 | 145 function bodies >250 lines (35 in `.ts`, 110 in `.tsx`) across 700 files; largest 1,800 lines at `src/components/AnimalEditorModal.tsx:334` |
| `npm run verify:coverage` | timed out (295 s tool limit, exit 124) | Not completed; killed at the 5-minute command cap. `verify:test-baseline -- --results coverage/vitest-report.json` not run. |
| `diff -rq node_modules/@askkim/offline-pwa-engine/src packages/engine/src` | 1 (differences) | Only `__tests__` directories are present in the submodule and omitted from the npm tarball; every non-test source file is identical. |

### Static structural audit (custom read-only scan, `/tmp`, not committed)

Parsed comments and string literals safely with path aliases resolved against `packages/engine/src/*` and `src/*`; scanned **800 non-test TS/TSX files** across `src/` and `packages/engine/src/`.

- Layer counts from the scan: engine 60, features 30, app 62, domain 186, storage 48, hooks 74, components 317, native 1, utils 18 files (9 engine-package utils + 9 root `src/utils`), root TS entries 4. `MODULES.md` counts 16 unique utils modules because the two same-name boot-lock shims are counted once, and adds `src/index.css` for **799 total = 106 framework (13.3%) + 693 content (86.7%)**.
- Directional imports: **0** violations across all scanned layers (engine → nothing upward; features → engine + same feature; domain → engine; utils → engine; storage/native/app/hooks/components within their allowed sets).
- Sibling-feature imports: **0**.
- `node:*` imports in browser source: **0**.
- Component→storage runtime imports: **0**.
- Concrete `src/native/pedigreeBridge` imports from components/hooks/storage/utils: **0**.
- Shared types imported from `src/components/` by domain/app/hooks/storage/utils: **0** (only root entries `src/App.tsx` and `src/main.tsx` import components, as expected for the composition entry).
- Domain terms in `packages/engine/src/{engine,features,utils}`: 0 livestock/pedigree terms by the engine's own scanner (a generic `workspace-page-orientation` meta string in `packages/engine/src/engine/render/htmlDocument.ts` is not a livestock term). React/lucide-free engine/feature trees: 90 files checked, 0 imports.
- DOM globals: pure engine core and domain are clean; `packages/engine/src/utils/*` are React/browser hooks by design, and `packages/engine/src/features/qr-scanner/qrScannerBrowser.ts` is an explicitly opt-in browser adapter exported at `@askkim/offline-pwa-engine/features/qr-scanner/browser` (`packages/engine/package.json:85-87`, `packages/engine/README.md:29`).
- Module cycles using the repository's own `findModuleCycles` over its default seven directories: **0**. Adding `src/components` and `src/native` to the same finder surfaces **4 cycle paths / 3 distinct cycles** (finding 2).
- Type escapes: **1** non-test source occurrence of `as any` (`src/components/DevelopmentScreen.tsx:776`, inside a dead `{false && …}` block); no `@ts-ignore` / `@ts-expect-error` in source.
- Legacy allowlist: `scripts/layer-allowlist.json` = `[]`, **0** entries. UI-storage coupling budget: **0/0**.
- Layers/files inspected: `src/domain`, `src/app`, `src/storage`, `src/native`, `src/hooks`, `src/components`, `src/utils`, root entries (`src/App.tsx`, `src/main.tsx`, `src/sw.ts`, `src/virtualModules.d.ts`), `packages/engine/src/engine`, `packages/engine/src/features`, `packages/engine/src/utils`; aliases in `tsconfig.json`, `tsconfig.engine.json`, `vite.config.ts`, `vitest.config.ts`; path helpers in `scripts/lib/framework-paths.ts`, `scripts/lib/extraction-packages.ts`, `scripts/lib/module-cycles.ts`.

### Current numbers vs the previous run

- **Previous modularity report:** `2026-12-03T13:20:00Z`, branch `freebuff/c6d4b256055330dd8245c665`, version `0.1.0-alpha.3`, recorded in `docs/preflight-state.json` at `head_sha` `114da462d9c7566e6c255aa8ebe6f17c5651dd3f`. It had **no score line** and **no `_triage.md` line**.
- **Newest 2026-12-23 triage line:** the last line in `prompts/preflight/uni/reports/_triage.md` is `A11Y: FLAG (regressed=1, known-open=2, score 72) — 2026-12-23`; there has never been a `MODULARITY:` line.
- **What changed since 2026-12-03:** the engine is now extracted to its own repository (`AskKim/offline-pwa-engine`), mounted as submodule `packages/engine` (`d211728`) and consumed by the app build from the npm package `@askkim/offline-pwa-engine@0.1.0-alpha.3`. `src/engine/` and `src/features/` no longer exist in A3-5. `tsconfig.json`, `vite.config.ts` and `vitest.config.ts` alias `@engine/*`/`@features/*` to `node_modules/@askkim/offline-pwa-engine/src/...` (the installed npm copy), while `tsconfig.engine.json`, `scripts/lib/framework-paths.ts` and `verify:extraction` read `packages/engine` (the submodule). Non-test source is identical between the two copies; only tests differ (present in the submodule, omitted from the npm tarball).
- **Module counts:** previous report said `verify:modules` "70 framework/non-content + content modules" without a content count. Current: **106 framework/non-content + 693 content-specific = 799** (`MODULES.md`), framework share **13.3%**. The 2026-12-22 M1 rebaseline recorded 796 = 106 + 690, so current content is +3 over that measurement.
- **Gate results:** `verify:layers` 0 allowlisted / 0 cycles both runs; `verify:engine` pass both; `verify:extraction` pass both (then in-repo `src` trees, now isolated `packages/engine` trees, 74 files / 855 tests vs no test count recorded before); facades pass both (now 317 component files); `verify:contract` still runs inside gates; the old `verify:improvements` check is retired (decision ledger `verify:decisions` now 138 rows); `verify:facades` is no longer a standalone package script (it runs through `verify:static` / `npx tsx scripts/verify-facades.ts`); `verify:inventory` now reports 402 listed files across six trees.
- **Boundary picture:** app-side direction, sibling isolation, purity and facade seams remain clean. The movement is that **engine-side checks now live outside `verify:layers`**: `scripts/audit-layers.ts` still walks only `src/`, so its feature-sibling and engine-direction rules no longer inspect any A3-5 file; those guarantees are carried by `verify:extraction`'s framework test run and the engine repository's own four gates (all run manually here and passing).

### Checks that could not run

- `npm run verify:coverage` — killed at the 295-second command cap in this environment (exit 124); full suite and coverage floor are not claimed as passed. The focused architecture test (`src/domain/__tests__/modularLayerArchitecture.test.ts`, 15 tests) passed, and `npm run verify:gates` passed.
- `npm run verify:test-baseline -- --results coverage/vitest-report.json` — not run because `verify:coverage` did not finish.
- No Chromium/browser check belongs to this step and none was run.

### Fixes applied

None. Report-only run; no source, test or gate file changed.

## Unresolved

| # | Severity | Finding | File and line | Owner action |
| --- | --- | --- | --- | --- |
| 1 | med | `verify:layers` walks only `src/`; after extraction `src/engine` and `src/features` are gone, so the gate inspects no engine/feature source, its sibling-feature branch matches no file, and its PASS text still implies engine/feature coverage. Engine-side rules are only covered indirectly by `verify:extraction`'s framework test and the engine repo's own gates. | `scripts/audit-layers.ts:21` (`const SRC`), `scripts/audit-layers.ts:184` (`for (const file of walk(SRC))`), feature check `scripts/audit-layers.ts:210-217`; stale header at `scripts/audit-layers.ts:10` | Widen the walk to the framework dirs (or run `verify:layers` with the framework root included) and say the real scope in its PASS line; add a regression test that a planted engine→app or sibling-feature import fails. |
| 2 | med | `findModuleCycles` default directories exclude `src/components` and `src/native`; the same finder over those dirs returns 4 cycle paths / 3 distinct cycles. Two component paths only go back through `import type`, which the finder counts by design, but the cycles are outside the gate. | Cycles: `src/components/SpeciesDashboardScreen.tsx:98` → `src/components/SpeciesHubBlocks.tsx:36`; `src/components/SpeciesDashboardScreen.tsx:100,103` → `src/components/speciesDashboard/SpeciesDashboardOverlays.tsx:30`; `src/components/pedigree/pedigreeTypes.ts:27` → `src/components/pedigree/usePedigreeScreenBindings.tsx:55-56`. Exclusions: `scripts/lib/module-cycles.ts:25-33` | Move shared prop types into a leaf types module to break each cycle, then add `src/components` to `MODULE_CYCLE_DIRS` (or gate component cycles separately). |
| 3 | med | The app-side architecture test still names `src/engine` and `src/features`; `walkNonTestTsFiles` returns `[]` for missing dirs, so its "100% non-test file coverage" test checks only domain/app/storage/utils (312 files against a >=140 floor) and silently skips all 90 engine+feature files. All 15 tests pass. | `src/domain/__tests__/modularLayerArchitecture.test.ts:223` (`trackedDirs`), silent empty return at `scripts/lib/architecture-scan.ts:29-30` | Point the inventory check at `packages/engine/src/engine` and `packages/engine/src/features` (or assert each directory exists) so a missing tree fails instead of passing. |
| 4 | med | `EXTRACTION_INVENTORY.md` is stale and duplicated while `verify:inventory` passes: the header says `67 framework/non-content modules and 1,108 content-specific ones` and says standalone engine creation is out of scope, and there are four `### 1.3` headings (the last three with stale counts 1103 / 1069 / 1053 files). Current catalog is 799 total; §1.3 is 165 files. The gate reads only the first matching heading/count slot, so duplicates and prose drift pass. | `EXTRACTION_INVENTORY.md:7`; duplicate headings at `EXTRACTION_INVENTORY.md:290`, `:456`, `:622` (true §1.3 at `:124`); `scripts/verify-inventory.ts:144-160` (findSection picks first match) | Remove the duplicate §1.3 blocks, update the header to the extraction state and current counts, and make `verify:inventory` fail on duplicate section headings and stale header counts. |
| 5 | low | One non-test `as any` remains in source, inside a dead `{false && …}` block. | `src/components/DevelopmentScreen.tsx:776` (`([] as any[]).map(...)`) | Delete the dead block or type the array properly. |
| 6 | low | Architecture docs and the framework-path helper still describe the pre-extraction layout (`src/engine/`, `src/features/`, `src/features/google-calendar`, `src/engine` README), while the live trees are under `packages/engine/src/...`. | `ARCHITECTURE.md:24`, `ARCHITECTURE.md:28`, `ARCHITECTURE.md:54`, `ARCHITECTURE.md:63`; `scripts/lib/framework-paths.ts:1-6` | Update the paths and wording to the extracted `packages/engine` layout. |

**Process blocker (not counted in SEVERITY):** no `_triage.md` line was added. `preflight-lint.mjs` rejects any triage family not declared in `manifest.coverage.triage` as an orphan line, and `preflight.manifest.json` has no `MODULARITY` family; adding `MODULARITY: …` would make `preflight:lint` fail, and manifest edits are forbidden in this run. Owner action: add `"MODULARITY": ["modularity-check"]` to `coverage.triage` in a separate manifest change, then append: `MODULARITY: SCORE 86/100 | FLAG (crit=0 high=0 med=4 low=2 unresolved=6) — 2026-12-24 -> prompts/preflight/uni/reports/modularity-audit.md`.

### Deferred / next targets

- Two boot-lock shims remain in `src/utils/`: `useAccessibleDialog.ts` (1-line re-export to `@engine/react/useAccessibleDialog`, `adopt a library` candidate) and `useAsyncSubmitLock.ts` (1-line re-export to `@engine/react/useAsyncSubmitLock`). Both are pinned by the boot-entry lock and the `2026-12-22-v4-engine-extraction-architecture` decision, so they stay until `src/App.tsx` is unlocked.
- Monolithic UI debt is the largest remaining score drag: 145 functions over 250 lines across 700 files; top bodies are `AnimalEditorModal.tsx:334` (1,800 lines), `GrowthAndSurvivalLab.tsx:262` (1,738), `HerdScreen.tsx:198` (1,713), `src/App.tsx:129` (1,503) and `src/hooks/useWorkspaceStore.ts:177` (1,453).

## Files Changed

`prompts/preflight/uni/reports/modularity-audit.md`

SEVERITY: crit=0 high=0 med=4 low=2 info=0

Estimated Modularity: 86% — 800 non-test files have zero layer-direction, sibling-feature, Node-built-in, component→storage or concrete-bridge violations; 0 allowlist entries; 0 module cycles in the gate's seven directories and 0 chunk cycles; minus 3 component cycles outside the finder, stale gate/test/inventory coverage after extraction, one `as any`, and 145 long-function bodies in the UI layer.
