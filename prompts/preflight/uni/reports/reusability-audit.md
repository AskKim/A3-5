# Reusability Audit | 2026-12-24T04:06:56Z | freebuff | freebuff/2cd3e7faa97e48a1c9ce1052 @ a93c4d79

## Verdict
FLAG (flagged=7 unresolved=7)

## Inventory
Ran on `main` commit `a93c4d79de08d351012ac98c54b24f51f16b3ff0` (fresh `origin/main`) on branch `freebuff/2cd3e7faa97e48a1c9ce1052`. Report-only full-sweep step: no source, test, gate, ceiling, manifest, prompt-rule, `AGENTS.md`, master prompt, deploy-file or live-repo change.

Checks run (all exit 0):
- `npm run lint` (`tsc --noEmit`) — exit 0.
- `npm run verify:engine` — exit 0.
- `npm run verify:layers` — exit 0: 0 allowlisted legacy violations, 0 new, 800 non-test files scanned across 2 source roots (`src`: 701, `packages/engine/src`: 99); 0 circular module imports.
- `npm run verify:extraction` — exit 0: isolated `packages/engine/src/engine` + `packages/engine/src/features` + `packages/engine/src/utils` compiled with zero domain/app/storage files; 74 test files / 855 tests passed.
- `npm run verify:static` (`verify:contrast` + `verify:facades`) — exit 0: contrast 72 pairs, lowest 3.11:1; 317 component files reach the store through the facades.
- `npm run scan:duplicate-helpers` — exit 0: 63 helper-name groups declared in 2+ `src/` production files with different bodies (app `src/` only; the scanner does not walk `packages/engine`).

Static measurements:
- Shared surfaces inspected: `packages/engine/src/engine` (112 files), `packages/engine/src/features` (45 files), `packages/engine/src/utils` (22 files), `src/utils` (20 files). Non-test production files: 99 in `packages/engine/src` (engine/features/utils), 9 in `src/utils`.
- Domain-word scan (`breed|animal|pedigree|herd|litter|sire|dam|ear ?tag|barn`, case-insensitive) over the shared dirs: 30 files. 26 are `__tests__` / `.test.` / `README.md`. Of the 4 non-test files, 3 are false positives on "damaged"/"damage" (`packages/engine/src/engine/primitives/crypto.ts:211,450,456,485`, `packages/engine/src/engine/render/pdfWriter.ts:140`, `packages/engine/src/engine/storage/sqliteWasmStorageAdapter.ts:137,143`); 1 is a real brand leak (`src/utils/freshShellReload.ts:24,30,33`, below). No portable engine source file carries a livestock/pedigree term.
- Host globals in shared source: only guarded capability-probing or lifecycle uses in `packages/engine/src/engine/storage/browserProbes.ts`, `crossTabSync.ts` and `lifecycleCoordinator.ts`; no unguarded `window` / `document` / `localStorage` in a shared primitive.
- Cross-package same-name scan (engine declarations vs app `src/` declarations): 21 names. 14 are deliberate facades (`src/storage/storageProbes.ts` 7, `src/storage/opfsTempStream.ts` 5, `src/storage/p2pLanChannel.ts` 1, `src/storage/localSyncFolderHandles.ts` 1); 1 is a thin adapter (`src/domain/imageOptimizationSpec.ts:96` delegating to `packages/engine/src/engine/primitives/canvasAreaClamp.ts:20`); 1 is unrelated (`publish`: `storageWatch.ts` vs `src/app/simulatedFaults.ts`); 5 are duplicated copies (findings below).
- Duplicated line count removed this run: 0 (report-only step; fixes are owner work).
- No `docs/decisions/decisions.json` row: no structural, storage or lifecycle choice changed this run.

What changed since 2026-12-03 (run `114da462`):
- The engine moved out of the app to the submodule `packages/engine` (`AskKim/offline-pwa-engine`, `v0.1.0-alpha.3`) and is consumed as `@askkim/offline-pwa-engine`. `src/engine` and `src/features` no longer exist in this repo; `packages/engine/src/engine`, `packages/engine/src/features` and `packages/engine/src/utils` hold the shared package code, and only app-side `src/utils` remains. `tsconfig.engine.json` and `verify:engine` now point at `packages/engine/src`; `verify:layers` scans `packages/engine/src` beside `src`.
- Prior findings closed: `escapeHtml` ×4 now has one canonical `escapeSafeHtml` at `packages/engine/src/engine/primitives/sanitization.ts:270`; the four app callers alias it (`src/domain/batchPrint.ts:28`, `src/domain/binderSections.ts:52-53`, `src/domain/syncExportBuilders.ts:15`, `src/domain/syncAndExports/thermalCageCard.ts:38`). `toUint8Array` ×3 is now one function at `packages/engine/src/engine/binaryEncoding.ts:18`. `sha256HexPure` is one function at `packages/engine/src/engine/primitives/crypto.ts:178`, imported by the app. `isValidYmdIso` is one function at `src/domain/models/helpers.ts:1610`, re-exported by `src/domain/breedingCalendar.ts:29`. `diffCalendarDaysIso` is now a thin adapter at `src/domain/alerts.ts:64` over the canonical `src/domain/models/helpers.ts:303` (pinned by `src/domain/__tests__/duplicateCodeSingletons.test.ts`), not a second implementation.
- Prior finding still open: the species backup/migration actions are still written twice (finding 1 below).
- Meaning of the move for duplication across app and engine: the old in-repo layer boundary is now a package boundary. Engine-exported helpers are import candidates for app copies (`escapeIcsText`, `escapeRegExp`), while three engine counterparts are module-internal (`formatUtcStamp`, `toBase64Url`, `sliceUtf16Safe`), which is why an app copy exists without an import seam. The 14 same-name storage/probe wrappers are deliberate app-key facades, not duplication. The extraction gate proves the engine package stays domain-free and compilable with zero app files.

Estimated Reusability: 90% — the engine package (99 non-test files, 855 tests) compiles standalone with zero domain/app/storage imports and zero livestock terms in portable source; the app holds 14 deliberate facades with no open leak into the engine; remaining gaps are 2 MED + 5 LOW open duplications/leaks and the app-only `src/` scan's 63 same-named helper groups, mostly domain/UI internals.

## Unresolved
Every open gap, with its tier and owner action:

1. **[MED]** Species backup and migration actions are implemented twice:
   - `exportTimestampedSpeciesBackupAction` at `src/hooks/workspaceStore/useSpeciesBackupAndMigration.ts:73` and `src/hooks/workspaceStore/useSpeciesDataActions.ts:105`.
   - `migrateAnimalsSpeciesAction` at `src/hooks/workspaceStore/useSpeciesBackupAndMigration.ts:107` and `src/hooks/workspaceStore/useSpeciesDataActions.ts:141`.
   Both sub-hooks are wired at `src/hooks/useWorkspaceStore.ts:949,973`. Owner action: keep one owner module and re-export from the other (or fold both into one sub-hook). Carried over from 2026-12-03.
2. **[MED]** App brand keys baked into a shared utility: `src/utils/freshShellReload.ts:24` (`pedigree_fresh_reload_ts`), `:30` (`PEDIGREE_REFRESH_PRECACHE`), `:33` (`PEDIGREE_REFRESH_PRECACHE_DONE`). Owner action: pass the key/message prefix in from the app layer or move the constants to an app module.
3. **[LOW]** `escapeIcsText` copy: `src/domain/calendarImportSample.ts:66` duplicates the exported `packages/engine/src/engine/codecs/textFormats.ts:27`. Owner action: import from `@engine/codecs/textFormats`.
4. **[LOW]** `escapeRegExp` copies: `src/domain/healthReference.ts:814` and `src/domain/supportBundleText.ts:186` duplicate the exported `packages/engine/src/engine/primitives/sanitization.ts:356`. Owner action: import from `@engine/primitives/sanitization`, as `src/domain/calendarExport.ts:21` already does.
5. **[LOW]** `formatUtcStamp` copy: `src/domain/calendarExport.ts:104` duplicates the internal `packages/engine/src/features/ics-calendar/icsBuilder.ts:58` (not exported). Owner action: export the engine helper or keep one owner.
6. **[LOW]** `toBase64Url` copy: `src/storage/cloudAppFolderSync.ts:626` duplicates the internal `packages/engine/src/features/google-calendar/googleCalendarTransport.ts:150` (not exported). Owner action: export the engine helper or keep one owner.
7. **[LOW]** `sliceUtf16Safe` copy: `src/domain/backupArchive.ts:598` duplicates the internal `packages/engine/src/engine/storage/opfsStream.ts:472` (not exported). Owner action: export the engine helper or keep one owner.

Triage family: `REUSABILITY` is **not declared** in `prompts/preflight/uni/manifest/preflight.manifest.json` under `coverage.triage`, so `prompts/preflight/uni/reports/_triage.md` was left untouched. Exact line for the owner to add (or log):

`REUSABILITY: FLAG (0 CRIT, 0 HIGH, 2 MED, 5 LOW, score 90) — 2026-12-24 -> prompts/preflight/uni/reports/reusability-audit.md`

Checks that could not run here (not presented as passes): full `npm run verify` (the whole-suite `verify:coverage` plus `verify:test-baseline`), `npm run build` and the build-only/browser gates (`verify:chunks`, `verify:hidden-omission`, `verify:bundle-budget`, `verify:reflow-browser`, `verify:click-through`). This is a static duplication/parameterisation/portability audit and a report-only sweep step; the landing/CI gates own those suites. A shell was available for the static gates above, so no `deferred_gates` entry was recorded.

## Files Changed
`prompts/preflight/uni/reports/reusability-audit.md`

SEVERITY: crit=0 high=0 med=2 low=5 info=0
