# Reusability Audit | 2026-12-24T20:06:17Z | freebuff | preflight-alpha4-sweep-2026-12-24 @ 6344e6f8

## Verdict
PASS (flagged=0 unresolved=0)

## Inventory
Re-run on `main` commit `6344e6f865fde7bcca049154734b336d575f09d1` (fresh `origin/main`, 2026-12-24) on branch `preflight-alpha4-sweep-2026-12-24`. Report-only full-sweep step: no source, test, gate, ceiling, manifest, prompt-rule, `AGENTS.md`, master prompt, deploy-file or live-repo change.

Checks run (all exit 0):
- `npm run lint` (`tsc --noEmit`) — exit 0.
- `npm run verify:engine` — exit 0.
- `npm run verify:layers` — exit 0: 0 allowlisted legacy violations, 0 new, 809 non-test files scanned across 2 source roots (`src`: 709, `packages/engine/src`: 100); 0 circular module imports.
- `npm run verify:extraction` — exit 0: isolated `packages/engine/src/engine` + `packages/engine/src/features` + `packages/engine/src/utils` compiled with zero domain/app/storage files; 74 test files / 857 tests passed.
- `npm run verify:static` (`verify:contrast` + `verify:facades`) — exit 0: contrast 72 pairs, lowest 3.11:1; 321 component files reach the store through the facades.
- `npm run scan:duplicate-helpers` — exit 0: 62 helper-name groups declared in 2+ `src/` production files with different bodies (app `src/` only; the scanner does not walk `packages/engine`).

Static measurements:
- Shared surfaces inspected: `packages/engine/src/engine` (111 files, 61 non-test), `packages/engine/src/features` (44 files, 30 non-test), `packages/engine/src/utils` (21 files, 9 non-test), `src/utils` (22 files, 11 non-test). Non-test production files: 100 in `packages/engine/src`, 11 in `src/utils`.
- Domain-word scan (`breed|animal|pedigree|herd|litter|sire|dam|ear ?tag|barn`, case-insensitive) over the shared dirs: 4 non-test files, all false positives on "damaged"/"damage" (`packages/engine/src/engine/primitives/crypto.ts`, `sanitization.ts`, `render/pdfWriter.ts`, `storage/sqliteWasmStorageAdapter.ts`). `src/utils/freshShellReload.ts` is now app-neutral: the `pedigree_*` constants moved to `src/domain/freshShellReloadKeys.ts`. No portable shared source file carries a livestock/pedigree term.
- Host globals in shared source: only guarded capability-probing or lifecycle uses in `packages/engine/src/engine/storage/browserProbes.ts`, `crossTabSync.ts` and `lifecycleCoordinator.ts`; no unguarded `window` / `document` / `localStorage` in a shared primitive.
- Cross-package same-name scan (engine declarations vs app `src/` declarations): deliberate facades and thin adapters remain; the 2 duplicated copies recorded below are now closed (both import the engine export).
- Duplicated line count removed this run: the 2 open copies (`formatUtcStamp`, `sliceUtf16Safe`) replaced by imports from `@engine/*`.
- No `docs/decisions/decisions.json` row: no structural, storage or lifecycle choice changed this run.

What changed since the 2026-12-24T04:06Z report (`a93c4d79`):
- Engine pin: submodule `packages/engine` at `b0d65fc8cdcb10beeda46da257a0f30b87661b22` (`v0.1.0-alpha.4`); npm `@askkim/offline-pwa-engine` `0.1.0-alpha.4` (was `v0.1.0-alpha.3` / `9dc381f` / npm alpha.3).
- Prior findings closed on main: species backup/migration actions now have one owner (`src/hooks/workspaceStore/useSpeciesBackupAndMigration.ts`; `useSpeciesDataActions.ts:41-42,110` re-exports them); `escapeIcsText` now imports `@engine/codecs/textFormats` (`src/domain/calendarImportSample.ts:23`); `escapeRegExp` now imports `@engine/primitives/sanitization` (`src/domain/healthReference.ts:15`, `src/domain/supportBundleText.ts:13`); `toBase64Url` now imports `@engine/binaryEncoding` (`src/storage/cloudAppFolderSync.ts:45`); app brand keys moved out of `src/utils/freshShellReload.ts` (`src/domain/freshShellReloadKeys.ts`).
- Still open / found on this tip: none — both prior copies are closed on this tip (`formatUtcStamp` imports `@engine/codecs/icsStamp`, `sliceUtf16Safe` imports `@engine/storage/opfsStream`).

Estimated Reusability: 100% — the engine package (100 non-test files, 857 tests) compiles standalone with zero domain/app/storage imports and zero livestock terms in portable source; the app holds deliberate facades with no open leak into the engine; no open duplicated copies remain.

## Unresolved

(none — both prior findings are fixed on this tip; the table is empty)

Triage family: `REUSABILITY` is **not declared** in `prompts/preflight/uni/manifest/preflight.manifest.json` under `coverage.triage`, so `prompts/preflight/uni/reports/_triage.md` was left untouched. Exact line for the owner to add (or log):

`REUSABILITY: PASS (0 CRIT, 0 HIGH, 0 MED, 0 LOW, score 100) — 2026-12-24 -> prompts/preflight/uni/reports/reusability-audit.md`

Checks that could not run here (not presented as passes): full `npm run verify` (the whole-suite `verify:coverage` plus `verify:test-baseline`), and the build-only/browser gates (`verify:chunks`, `verify:hidden-omission`, `verify:bundle-budget`, `verify:reflow-browser`, `verify:click-through`). This is a static duplication/parameterisation/portability audit and a report-only sweep step; the landing/CI gates own those suites. A shell was available for the static gates above, so no `deferred_gates` entry was recorded.

## Files Changed
`prompts/preflight/uni/reports/reusability-audit.md`

SEVERITY: crit=0 high=0 med=0 low=0 info=0
