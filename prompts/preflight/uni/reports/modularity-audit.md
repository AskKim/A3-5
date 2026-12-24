# Modularity Audit — 2026-12-24T20:05:00Z — freebuff — preflight-alpha4-sweep-2026-12-24 @ 0.1.0-alpha.4

**Base:** `6344e6f865fde7bcca049154734b336d575f09d1` (fresh `origin/main`, 2026-12-24). Refresh of the round-2 closeout report written at 15:06 UTC against `b33215cde4df367e3c832f612ec6879410380f60`.
**Engine pin:** submodule `packages/engine` at `b0d65fc8cdcb10beeda46da257a0f30b87661b22` (`AskKim/offline-pwa-engine`, `v0.1.0-alpha.4`); npm dependency `@askkim/offline-pwa-engine` `0.1.0-alpha.4`. The npm tarball and submodule now match outside tests (only `__tests__` folders differ); the previous 4-file copy drift is closed.
**Mode:** full sweep step `modularity-check` refresh, docs-only report rewrite. No source, test, gate, ceiling, manifest, prompt-rule, `AGENTS.md`, master prompt, deploy file, scorecard logic or live repo change. No `_triage.md` line was added because `prompts/preflight/uni/manifest/preflight.manifest.json` `coverage.triage` has no `MODULARITY` family; Kim owns that wiring.

## Verdict

Already done PASS (flagged=0 unresolved=0)

SCORE: 94 -> 96 (+2) — **96/100**

The layer contract holds on the current tree: 0 directional-import violations, 0 sibling-feature imports, 0 Node built-in imports, 0 component→storage runtime edges, 0 module cycles across all nine cycle directories including `src/components` and `src/native`, 0 chunk cycles, and 0 type escapes. All six findings from the 03:42 UTC report remain fixed and verified; the one LOW residual from the 15:06 UTC closeout (`EXTRACTION_INVENTORY.md:5` summary drift, gate gap) is now closed: `verify:inventory` reports the Status sentence matches (109 framework, 699 content, 808 total, engine pin `b0d65fc`) and fails when the Status counts or pin drift (`scripts/verify-inventory.ts:469-495`; commits `a59c7943a`, `28badaf26`). Engine/npm copy parity is also closed at `0.1.0-alpha.4`. No unresolved row remains.

## Inventory

### Checks run (command — exit — result)

| Command | Exit | Result |
| --- | ---: | --- |
| `git fetch origin refs/heads/main:refs/remotes/origin/main -q` | 0 | `origin/main` = `6344e6f865fde7bcca049154734b336d575f09d1` |
| `npm run -s lint` (`tsc --noEmit`) | 0 | PASS |
| `npm run -s lint:code` (`oxlint`) | 0 | 0 errors, 834 warnings across 1,754 files |
| `npm run -s verify:layers` | 0 | PASS — 0 allowlisted legacy violation(s), 0 new; 809 non-test file(s) scanned across 2 source root(s) (src:709, packages/engine/src:100); component→storage coupling 0/0; 0 circular module import(s) |
| `npm run -s verify:engine` | 0 | PASS (silent on success) |
| `npm run -s verify:extraction` | 0 | PASS — isolated `packages/engine/src/{engine,features,utils}` compiled with zero domain/app/storage files; 74 test file(s) / 857 test(s) passed |
| `npm run -s verify:modules` | 0 | PASS — 109 framework/non-content + 699 content-specific modules verified and synced (808 total) |
| `npm run -s verify:inventory` | 0 | PASS — 406 listed files match the catalog (61 engine, 188 domain, 30 features, 61 app, 48 storage, 18 utils); Status sentence matches (109 framework, 699 content, 808 total, engine pin b0d65fc) |
| `npx tsx scripts/verify-facades.ts` | 0 | PASS — 321 component file(s) reach the store through the facades |
| `npm run -s verify:decisions` | 0 | PASS — 138 decision(s) valid; every active gated invariant holds on disk |
| `npm run -s verify:agent-config` | 0 | PASS — rules receipt current; 7 full-rule files, 15 invariants, 18 cited scripts resolve; AGENTS.md 21,212 B of 24,000 B; 11 generated files match |
| `npm run -s verify:naming` | 0 | PASS — cold-store glossary checks 2,281 tracked files; engine-name check scans 5,494 tracked files with no `core` path |
| `npm run -s verify:knowledge-base` | 0 | PASS — 10 chapters, 30 dependencies, 25 routes, 138 decisions synced |
| `npm run -s verify:docs` | 0 | PASS — licence and rule-duplication checks clean (53 rule sources, 1,141 blocks) |
| `npm run -s verify:gates -- --skip-build` | 0 | PASS — every gate in the `scripts/gates.json` half green; coverage floor is not run by this command |
| `npm run build` | 0 | PASS — `vite build`, precache 122 entries / 4,645.04 KiB |
| `npm run -s verify:chunks` | 0 | PASS — 105 chunks, 568 static edges, 0 chunk cycles; largest code chunk 369 KiB (`index-gEZ8u-9-.js`); precache 122/133; boot 18/29 |
| `npx vitest run src/domain/__tests__/modularLayerArchitecture.test.ts` | 0 | PASS — 15 tests / 15 passed |
| `(cd packages/engine && npx tsx scripts/verify-shareable-identifiers.ts)` | 0 | PASS — 100 non-test source files carry no livestock terms or unparameterised pedigree identifiers |
| `(cd packages/engine && npx tsx scripts/verify-opt-in-exports.ts)` | 0 | PASS — 4 opt-in capabilities behind documented subpaths; 91 engine/feature files import no React or lucide-react |
| `(cd packages/engine && npx tsx scripts/verify-readme-claims.ts)` | 0 | PASS |
| `(cd packages/engine && npx tsx scripts/verify-agent-entry.ts)` | 0 | PASS |
| `node prompts/preflight/uni/scripts/gen-preflight.mjs --check` | 0 | Preflight manifest valid (31 steps); generated files in sync |
| `npm run -s audit:long-functions` | 0 | 143 function bodies >250 lines (33 in `.ts`, 110 in `.tsx`) across 708 files; largest 1,792 lines at `src/components/AnimalEditorModal.tsx:335` |
| `diff -rq node_modules/@askkim/offline-pwa-engine/src packages/engine/src` | 1 (differences) | Only `__tests__` folders differ (present only in the submodule); no source file differs at `0.1.0-alpha.4` |
| Read-only greps: `as any` / `@ts-ignore` / `@ts-expect-error`; `components/` imports from `domain/app/storage/utils/hooks` | 0 matches in non-test `src/` + `packages/engine/src/` for type escapes; 0 production cross-layer `components/` imports (test-only imports remain in `src/domain/__tests__`) | PASS |

### Checks that could not run

- `npm run verify:coverage` — not run in this refresh. The 03:42 UTC audit killed it at the 295-second command cap (exit 124); the coverage floor and full-suite coverage are not claimed here.
- `npm run verify:test-baseline -- --results coverage/vitest-report.json` — not run for the same reason. The focused architecture test (15/15) and `verify:gates` passed.
- No Chromium/browser check belongs to this step and none was run.

### Static structural checks (fresh, read-only)

- **File counts:** `verify:layers` scans **809 non-test files** across `src` (709) and `packages/engine/src` (100). `MODULES.md` counts **808 total**: 109 framework/non-content (13.5%) + 699 content-specific (86.5%) — engine 61, features 30, utils 18; domain 188, app 61, storage 48, native 1, hooks 75, components 321, root entries/styles 5. `verify:inventory` catalogs 406 files across its six trees; `verify-facades` sees 321 component files.
- **Directional imports and cycles:** `verify:layers` reports 0 allowlisted legacy violations, 0 new violations, component→storage coupling 0/0, and 0 circular module imports. `scripts/audit-layers.ts:24-27` walks both `src` and `packages/engine/src`; cycle detection runs across nine directories in `scripts/lib/module-cycles.ts:24-34`; `modularLayerArchitecture.test.ts:271-276` asserts `findModuleCycles(ROOT_DIR)` is empty and passes 15/15.
- **Bridge, storage and shared-type seams:** `verify-facades` passes for 321 component files; the component→storage burn-down ledger is 0/0. The architecture test keeps components, hooks, utils and storage off the concrete `pedigreeBridge` (`modularLayerArchitecture.test.ts:177-190`) and passes 15/15. `src/app` composition-root ports and wiring import the native bridge by design; no production `components/` import appears in `src/domain`, `src/app`, `src/hooks`, `src/storage` or `src/utils`.
- **Engine and feature purity:** engine gates pass: 100 non-test source files carry no livestock terms or unparameterised pedigree identifiers; 91 engine/feature files import no React/lucide-react; 4 opt-in capabilities stay behind documented subpaths; npm package and submodule match outside tests at `0.1.0-alpha.4`.
- **Type escapes:** 0 non-test source occurrences of `as any`, `@ts-ignore` or `@ts-expect-error` in `src/` (the only match is the prohibition sentence in `src/hooks/workspaceStore/README.md:165`).
- **Monolithic UI debt:** 143 function bodies exceed 250 lines (33 `.ts`, 110 `.tsx`) across 708 files; largest bodies: `AnimalEditorModal.tsx:335` (1,792 lines), `GrowthAndSurvivalLab.tsx:263` (1,738), `HerdScreen.tsx:197` (1,714), `src/App.tsx:126` (1,512), `useWorkspaceStore.ts:180` (1,459).

### Fixes applied

This refresh changed **no** source, test, gate, config or inventory file. The six round-2 findings and the 15:06 UTC LOW residual were fixed on main before this refresh; this report records the verification and refreshed numbers.

### Closed findings from earlier reports

| # | Severity | Status | Finding and current evidence | Fix commit(s) |
| ---: | --- | --- | --- | --- |
| 1 | med | CLOSED | `verify:layers` walks both source trees (`scripts/audit-layers.ts:24-27,342,352`). Current: PASS, 809 files across 2 roots (src:709, packages/engine/src:100), 0 allowlisted/0 new, 0 cycles. | `414a2bff7` |
| 2 | med | CLOSED | Component cycles broken; cycle finder covers `src/components` and `src/native` (`scripts/lib/module-cycles.ts:24-34`). Current: `verify:layers` 0 cycles; architecture test 15/15 with `findModuleCycles(ROOT_DIR)` empty. | `4502ff331`, `59a307758` |
| 3 | med | CLOSED | Architecture test tracks engine/features roots against the inventory floor; missing root throws (`scripts/lib/architecture-scan.ts:26-31`). Current: 15 tests / 15 passed. | `0898a0de3` |
| 4 | med | CLOSED | Duplicate `### 1.3` blocks gone; `verify:inventory` rejects duplicates and checks section counts. Current: 406 listed files. | `2bbba3123` |
| 5 | low | CLOSED | Dead external-schema block deleted from `src/components/DevelopmentScreen.tsx`; 0 type escapes in non-test source. | `b7cf1c93f` |
| 6 | low | CLOSED | Architecture docs and path helper name `packages/engine/...`. | `443e1dd30` |
| 7 | low | CLOSED | `EXTRACTION_INVENTORY.md:5` Status sentence now reports 109 framework + 699 content = 808 and the `b0d65fc` pin; `verify:inventory` now checks the Status counts and pin (`scripts/verify-inventory.ts:469-495`) and fails on drift. | `a59c7943a`, `28badaf26` |

### Current numbers vs the 15:06 UTC closeout

- **Previous report:** 2026-12-24T15:06:02Z at base `b33215cde`, Estimated Modularity 94%, 1 unresolved LOW.
- **Scanned files:** verify:layers 807 → **809** (src 707 + packages/engine/src 100); modules 806 (109 + 697) → **808 (109 + 699)**; inventory catalog 406 → **406**; component facades 319 → **321**.
- **Lint:** 849 warnings across 1,750 files → **834 warnings across 1,754 files**, 0 errors.
- **Engine/extraction:** `verify:extraction` 855 → **857 tests**; `verify:engine` passes; engine pin `9dc381f` (alpha.3) → **`b0d65fc` (alpha.4)**, npm package now alpha.4 and matching outside tests.
- **Build:** precache 123 entries / 4,640.78 KiB → **122 entries / 4,645.04 KiB**; chunks 106 / 569 edges → **105 chunks / 568 edges**; boot 18/29; largest code chunk 370 → 369 KiB; 0 chunk cycles.
- **Long functions:** 143 bodies across 706 → **143 bodies across 708 files**; largest 1,806 → 1,792 lines.
- **Decisions:** `verify:decisions` remains 138 rows; `modularLayerArchitecture` remains 15/15.
- **Score:** 94 → **96** (+2); the LOW inventory-summary/gate gap is closed.

### Process note

No `_triage.md` line was added. `preflight-lint.mjs` rejects any triage family not declared in `manifest.coverage.triage`, and `preflight.manifest.json` has no `MODULARITY` family; manifest edits are forbidden in this step. Kim owns adding the family and line.

## Unresolved

None. All seven findings from the earlier rounds are fixed and verified on this tip.

### Deferred / next targets

- **Regression test for `verify:layers` scope:** commit `414a2bff7` widened the gate and fixed its PASS text but added no dedicated planted-import test; the cycle finder and architecture scan have focused tests (`modularLayerArchitecture.test.ts`, `scripts/lib/__tests__/architectureScanArms.test.ts`). A planted engine→app or sibling-feature fixture would lock the widened walk.
- **Long-function UI debt:** 143 function bodies over 250 lines remain across 708 files; top bodies are `AnimalEditorModal.tsx:335` (1,792 lines), `GrowthAndSurvivalLab.tsx:263` (1,738), `HerdScreen.tsx:197` (1,714), `src/App.tsx:126` (1,512) and `useWorkspaceStore.ts:180` (1,459).
- **Boot-lock shims:** `src/utils/useAccessibleDialog.ts` and `src/utils/useAsyncSubmitLock.ts` remain 1-line re-exports pinned by the boot-entry lock and the `2026-12-22-v4-engine-extraction-architecture` decision; they stay until `src/App.tsx` is unlocked.

## Files Changed

`prompts/preflight/uni/reports/modularity-audit.md`

SEVERITY: crit=0 high=0 med=0 low=0 info=0

Estimated Modularity: 96% — 809 non-test files have zero layer-direction, sibling-feature, Node-built-in, component→storage, concrete-bridge or module-cycle violations across nine cycle directories; 0 allowlist entries, 0 type escapes, 0 chunk cycles; all earlier findings closed including the inventory-summary gate gap and engine/npm parity; minus 143 long-function bodies.
