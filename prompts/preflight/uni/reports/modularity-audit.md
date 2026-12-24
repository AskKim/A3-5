# Modularity Audit — 2026-12-24T15:06:02Z — freebuff — dana-modularity-closeout-2026-12-24 @ 0.1.0-alpha.4

**Base:** `b33215cde4df367e3c832f612ec6879410380f60` (fresh `origin/main`, 2026-12-24T15:06:02Z). Closeout of the round-2 report written at 03:42 UTC against `e773b63a90fa54a2fad4030547984d52b0a8ca6b`.
**Engine pin:** submodule `packages/engine` at `9dc381f4097b8e0c9c87b8b1193c84784a83f319` (`AskKim/offline-pwa-engine`); npm dependency `@askkim/offline-pwa-engine` `0.1.0-alpha.3`. The npm tarball and submodule are no longer source-identical: four non-test files differ and `packages/engine/src/engine/codecs/icsStamp.ts` exists only in the submodule (details under Deferred / next targets).
**Mode:** full sweep step `modularity-check` closeout, docs-only report rewrite. No source, test, gate, ceiling, manifest, prompt-rule, `AGENTS.md`, master prompt, deploy file, scorecard logic or live repo change. No `_triage.md` line was added because `prompts/preflight/uni/manifest/preflight.manifest.json` `coverage.triage` has no `MODULARITY` family; Kim owns that wiring.

## Verdict

Already done FLAG (flagged=1 unresolved=1)

SCORE: 86 -> 94 (+8) — **94/100**

The layer contract holds on the current tree: 0 directional-import violations, 0 sibling-feature imports, 0 Node built-in imports, 0 component→storage runtime edges, 0 module cycles across all nine cycle directories including `src/components` and `src/native`, 0 chunk cycles, and 0 type escapes. All 6 findings from the 03:42 UTC report are fixed and verified on `b33215cde`: commits `414a2bff7`, `4502ff331`, `59a307758`, `0898a0de3`, `2bbba3123`, `b7cf1c93f` and `443e1dd30`. One new LOW residual was found on fresh main: `EXTRACTION_INVENTORY.md:5` has drifted again to stale summary counts and an old engine pin, and `verify:inventory` still does not check that summary sentence. That one low item keeps the verdict at FLAG (1 unresolved) rather than PASS.

## Inventory

### Checks run (closeout — command, exit, result)

| Command | Exit | Result |
| --- | ---: | --- |
| `git fetch origin refs/heads/main:refs/remotes/origin/main -q` | 0 | `origin/main` = `b33215cde4df367e3c832f612ec6879410380f60` |
| `npm run -s rules:load` | 0 | Rules loaded; receipt written |
| `npm run -s lint` (`tsc --noEmit`) | 0 | PASS |
| `npm run -s lint:code` (`oxlint`) | 0 | 0 errors, 849 warnings across 1,750 files |
| `npm run -s verify:layers` | 0 | PASS — 0 allowlisted legacy violation(s), 0 new; 807 non-test file(s) scanned across 2 source root(s) (src:707, packages/engine/src:100); component→storage coupling 0/0; 0 circular module import(s) |
| `npm run -s verify:engine` | 0 | PASS (silent on success) |
| `npm run -s verify:extraction` | 0 | PASS — isolated `packages/engine/src/{engine,features,utils}` compiled with zero domain/app/storage files; 74 test file(s) / 855 test(s) passed |
| `npm run -s verify:modules` | 0 | PASS — 109 framework/non-content + 697 content-specific modules verified and synced (806 total) |
| `npm run -s verify:inventory` | 0 | PASS — 406 listed files match the catalog (61 engine, 188 domain, 30 features, 61 app, 48 storage, 18 utils) |
| `npx tsx scripts/verify-facades.ts` | 0 | PASS — 319 component file(s) reach the store through the facades |
| `npm run -s verify:decisions` | 0 | PASS — 138 decision(s) valid; every active gated invariant holds on disk |
| `npm run -s verify:agent-config` | 0 | PASS — rules receipt current; 7 full-rule files, 15 invariants, 18 cited scripts resolve; AGENTS.md 20,724 B of 24,000 B |
| `npm run -s verify:framework-manifest` | 0 | PASS — 55 specifiers across `src/`, 55 files mapped, 5 React entries behind `./react`, 1 runtime dependency |
| `npm run -s verify:active-adapter` | 0 | PASS — exactly two callers (`src/hooks/useWorkspaceStore.ts`, `src/app/ports/storageStress.ts`) |
| `npm run -s verify:naming` | 0 | PASS — cold-store glossary checks 2,273 tracked files; engine-name check scans 5,376 tracked files with no `core` path |
| `npm run -s verify:knowledge-base` | 0 | PASS — 10 chapters, 30 dependencies, 25 routes, 138 decisions synced |
| `npm run -s verify:docs` | 0 | PASS — structure (58 `.github` files), licence, and rule-duplication checks clean |
| `npm run -s verify:gates` | 0 | PASS — every gate in the `scripts/gates.json` half green; coverage floor is not run by this command |
| `npm run build` | 0 | PASS — `vite build`, precache 123 entries / 4,640.78 KiB |
| `npm run -s verify:chunks` | 0 | PASS — 106 chunks, 569 static edges, 0 chunk cycles; largest code chunk 370 KiB (`index-C2-n1eKN.js`); precache 123/133; boot 18/29 |
| `npx vitest run src/domain/__tests__/modularLayerArchitecture.test.ts` | 0 | PASS — 15 tests / 15 passed |
| `(cd packages/engine && npx tsx scripts/verify-shareable-identifiers.ts)` | 0 | PASS — 100 non-test source files carry no livestock terms or unparameterised pedigree identifiers |
| `(cd packages/engine && npx tsx scripts/verify-opt-in-exports.ts)` | 0 | PASS — 4 opt-in capabilities behind documented subpaths; 91 engine/feature files import no React or lucide-react |
| `(cd packages/engine && npx tsx scripts/verify-readme-claims.ts)` | 0 | PASS |
| `(cd packages/engine && npx tsx scripts/verify-agent-entry.ts)` | 0 | PASS |
| `node prompts/preflight/uni/scripts/preflight-lint.mjs` | 0 | `PREFLIGHT_LINT_OK` |
| `node prompts/preflight/uni/scripts/gen-preflight.mjs --check` | 0 | Preflight manifest valid (31 steps); generated files in sync |
| `npm run -s audit:long-functions` | 0 | 143 function bodies >250 lines (33 in `.ts`, 110 in `.tsx`) across 706 files; largest 1,806 lines at `src/components/AnimalEditorModal.tsx:334` |
| `diff -rq node_modules/@askkim/offline-pwa-engine/src packages/engine/src` | 1 (differences) | Four non-test files differ (`engine/binaryEncoding.ts`, `engine/storage/opfsStream.ts`, `features/google-calendar/googleCalendarTransport.ts`, `features/ics-calendar/icsBuilder.ts`); `engine/codecs/icsStamp.ts` exists only in the submodule; `__tests__` folders exist only in the submodule |
| Read-only greps: `as any` / `@ts-ignore` / `@ts-expect-error`; `components/` imports from `domain/app/storage/utils/hooks`; `native/pedigreeBridge` imports outside `src/app` and `src/native` | 0 matches in non-test `src/` + `packages/engine/src/` for type escapes; 0 cross-layer `components/` imports; 0 concrete bridge imports in components/hooks/utils/storage/domain | PASS |

### Checks that could not run

- `npm run verify:coverage` — not run in this docs-only closeout. The 03:42 UTC audit killed it at the 295-second command cap (exit 124); the coverage floor and full-suite coverage are not claimed here.
- `npm run verify:test-baseline -- --results coverage/vitest-report.json` — not run for the same reason. The focused architecture test (15/15) and `verify:gates` passed.
- `npm ci` — not re-run in this closeout; dependencies were already installed and no dependency file changed.
- No Chromium/browser check belongs to this step and none was run.

### Static structural checks (fresh, read-only)

- **File counts:** `verify:layers` scans **807 non-test files** across `src` (707) and `packages/engine/src` (100). `MODULES.md` counts **806 total**: 109 framework/non-content (13.5%) + 697 content-specific (86.5%) — engine 61, features 30, utils 18; domain 188, app 61, storage 48, native 1, hooks 75, components 319, root entries/styles 5. `verify:inventory` catalogs 406 files across its six trees; `verify-facades` sees 319 component files.
- **Directional imports and cycles:** `verify:layers` reports 0 allowlisted legacy violations, 0 new violations, component→storage coupling 0/0, and 0 circular module imports. `scripts/audit-layers.ts:24-27` walks both `src` and `packages/engine/src`; sibling-feature checks are at `:244-249`, Node built-in prevention at `:230-232`, cycle detection runs at `:342`, and the PASS line names both source roots at `:352`. `scripts/lib/module-cycles.ts:24-34` holds nine directories, including `src/components` and `src/native`; `modularLayerArchitecture.test.ts:271-276` asserts `findModuleCycles(ROOT_DIR)` is empty.
- **Bridge, storage and shared-type seams:** `verify-facades` passes for 319 component files; the component→storage burn-down ledger is 0/0. The architecture test keeps components, hooks, utils and storage off the concrete `pedigreeBridge` (`modularLayerArchitecture.test.ts:177-190`) and passes 15/15. `src/app` composition-root ports and wiring import the native bridge by design (`src/app/ports/incomingFile.tsx:41`, `src/app/pedigreeAppWiring.ts:59`). No `components/` import appears in `src/domain`, `src/app`, `src/hooks`, `src/storage` or `src/utils` (read-only grep, 0 matches).
- **Engine and feature purity:** engine gates pass: 100 non-test source files carry no livestock terms or unparameterised pedigree identifiers; 91 engine/feature files import no React/lucide-react; 4 opt-in capabilities stay behind documented subpaths.
- **Type escapes:** 0 non-test source occurrences of `as any`, `@ts-ignore` or `@ts-expect-error` in `src/` and `packages/engine/src/`; the only match is the prohibition sentence in `src/hooks/workspaceStore/README.md:165`.
- **Monolithic UI debt:** 143 function bodies exceed 250 lines (33 `.ts`, 110 `.tsx`) across 706 files; largest bodies: `AnimalEditorModal.tsx:334` (1,806 lines), `GrowthAndSurvivalLab.tsx:263` (1,738), `HerdScreen.tsx:197` (1,714), `src/App.tsx:126` (1,512), `useWorkspaceStore.ts:179` (1,454).

### Fixes applied

This closeout changed **no** source, test, gate, config or inventory file. The six findings were fixed on main before this closeout; this report only records the verification and refreshed numbers. One new low residual is listed under Unresolved.

### Closed findings from the 2026-12-24T03:42Z report

| # | Severity | Status | Finding and current evidence | Fix commit(s) |
| ---: | --- | --- | --- | --- |
| 1 | med | CLOSED | `verify:layers` now walks both source trees. `scripts/audit-layers.ts:24-27` defines `SOURCE_ROOTS` (`src` plus `${FRAMEWORK_ROOT_PREFIX}src`), `:342` runs `findModuleCycles(ROOT)`, and `:352` prints the real scope. Current run: PASS, 807 files across 2 roots (src:707, packages/engine/src:100), 0 allowlisted/0 new, 0 cycles. | `414a2bff7` |
| 2 | med | CLOSED | The three component cycles are broken and the cycle finder now includes `src/components` and `src/native` (`scripts/lib/module-cycles.ts:24-34`, nine directories). The widened gate also exposed and closed the breeding-helper cycle (`src/hooks/workspaceStore/breedingTypes.ts` extracted). Current run: `verify:layers` 0 cycles; architecture test 15/15 with `findModuleCycles(ROOT_DIR)` empty (`modularLayerArchitecture.test.ts:271-276`). | `4502ff331`, `59a307758` |
| 3 | med | CLOSED | The architecture test now tracks `packages/engine/src/engine` and `packages/engine/src/features` (`modularLayerArchitecture.test.ts:223-231`) against the inventory floor (`:232`); a missing scan root now throws at `scripts/lib/architecture-scan.ts:26-31` instead of returning an empty list. Current run: 15 tests / 15 passed. | `0898a0de3` |
| 4 | med | CLOSED (core), residual LOW below | Duplicate `### 1.3` blocks are gone: one heading remains at `EXTRACTION_INVENTORY.md:125`; `scripts/verify-inventory.ts:220-239` rejects duplicate headings, and `:309-387` checks each section heading count against the catalog. Current run: `verify:inventory` PASS with 406 listed files. The summary sentence at `EXTRACTION_INVENTORY.md:5` has drifted again; see Unresolved #7. | `2bbba3123` |
| 5 | low | CLOSED | The dead external-schema block in `src/components/DevelopmentScreen.tsx` (which held `([] as any[]).map(...)`) is deleted; the component file now ends at line 775 with no `as any`. Read-only grep finds 0 type escapes in non-test source under `src/` and `packages/engine/src/`. | `b7cf1c93f` |
| 6 | low | CLOSED | Architecture docs and the path helper now name the extracted engine: `ARCHITECTURE.md:24,28,54,63` use `packages/engine/src/...`; `scripts/lib/framework-paths.ts:1-14` names `packages/engine/` and `FRAMEWORK_ROOT`. Read-only grep finds no stale `src/engine/` or `src/features/` path in `ARCHITECTURE.md`. | `443e1dd30` |

### Current numbers vs the previous run

- **Previous report:** `2026-12-24T03:42:00Z` at base `e773b63a9`, Estimated Modularity 86%, 6 unresolved (4 med, 2 low).
- **Scanned files:** verify:layers 800 → **807** (src 707 + packages/engine/src 100); modules 799 (106 + 693) → **806 (109 + 697)**; inventory catalog 402 → **406**; component facades 317 → **319**.
- **Lint:** 877 warnings across 1,736 files → **849 warnings across 1,750 files**, 0 errors.
- **Engine/extraction:** `verify:extraction` remains 74 test files / 855 tests; `verify:engine` passes; engine pin moved from `d211728` to **`9dc381f`** while npm stays `0.1.0-alpha.3`.
- **Build:** precache 124 entries / 4,639.21 KiB → **123 entries / 4,640.78 KiB**; chunks 107 / 610 edges → **106 chunks / 569 edges**; boot 21/29 → **18/29**; largest code chunk 370 KiB both runs; 0 chunk cycles.
- **Long functions:** 145 bodies across 700 files → **143 bodies across 706 files**; largest 1,800 → **1,806 lines**.
- **Commit commits/decisions:** `verify:decisions` remains 138 rows; `modularLayerArchitecture` remains 15/15.
- **Score:** 86 → **94** (+8). The remaining deductions are the 143 long-function UI bodies and the one new LOW inventory summary/gate gap.

### Process note

No `_triage.md` line was added. `preflight-lint.mjs` rejects any triage family not declared in `manifest.coverage.triage`, and `preflight.manifest.json` has no `MODULARITY` family; manifest edits are forbidden in this closeout. Kim owns adding the family and line. `SEVERITY` below carries the one remaining open low item, not the six closed findings.

## Unresolved

| # | Severity | Finding | File and line | Owner action |
| ---: | --- | --- | --- | --- |
| 7 | low | `EXTRACTION_INVENTORY.md` summary line has drifted again: it says `106 framework/non-content modules and 693 content-specific ones (799 total)` and names the extracted engine at `d211728`, while `MODULES.md:10-15` reports **109 framework + 697 content = 806** and the submodule is at `9dc381f`. `verify:inventory` passes because its count slots (`scripts/verify-inventory.ts:309-387`) check section headings and duplicate headings (`:220-239`), not the Status prose sentence. | `EXTRACTION_INVENTORY.md:5`; `MODULES.md:10-15`; `scripts/verify-inventory.ts:220-239,309-387` | Update the Status sentence to 109/697/806 and the `9dc381f` pin, then extend `verify:inventory` to fail when the summary counts or pin drift (gate-script edit follows normal review). |

### Deferred / next targets

- **Engine copy parity:** the submodule (`packages/engine` `9dc381f`) and installed npm package (`@askkim/offline-pwa-engine` `0.1.0-alpha.3`) are no longer identical outside tests: `src/engine/binaryEncoding.ts`, `src/engine/storage/opfsStream.ts`, `src/features/google-calendar/googleCalendarTransport.ts` and `src/features/ics-calendar/icsBuilder.ts` differ, and `src/engine/codecs/icsStamp.ts` exists only in the submodule. `verify:extraction` and the four engine gates ran against the submodule; the app build consumes the npm package. Align the published package or record the pin in a dedicated change.
- **Regression test for `verify:layers` scope:** commit `414a2bff7` widened the gate and fixed its PASS text but added no dedicated planted-import test; the cycle finder and architecture scan have focused tests (`modularLayerArchitecture.test.ts`, `scripts/lib/__tests__/architectureScanArms.test.ts`). A planted engine→app or sibling-feature fixture would lock the widened walk.
- **Long-function UI debt:** 143 function bodies over 250 lines remain across 706 files; top bodies are `AnimalEditorModal.tsx:334` (1,806 lines), `GrowthAndSurvivalLab.tsx:263` (1,738), `HerdScreen.tsx:197` (1,714), `src/App.tsx:126` (1,512) and `useWorkspaceStore.ts:179` (1,454).
- **Boot-lock shims:** `src/utils/useAccessibleDialog.ts` and `src/utils/useAsyncSubmitLock.ts` remain 1-line re-exports pinned by the boot-entry lock and the `2026-12-22-v4-engine-extraction-architecture` decision; they stay until `src/App.tsx` is unlocked.

## Files Changed

`prompts/preflight/uni/reports/modularity-audit.md`

SEVERITY: crit=0 high=0 med=0 low=1 info=0

Estimated Modularity: 94% — 807 non-test files have zero layer-direction, sibling-feature, Node-built-in, component→storage, concrete-bridge or module-cycle violations across nine cycle directories; 0 allowlist entries, 0 type escapes, 0 chunk cycles; all six 03:42 UTC findings closed; minus 143 long-function bodies and one low inventory-summary/gate gap, with engine/npm copy parity recorded as a follow-up.
