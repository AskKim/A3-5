# Hydrogen — Module Gating Wiring

**Scope:** make `isModuleEnabled(APP_CONFIG, id)` the single visibility source of truth for screens,
routes, shortcuts and dashboard cards.
**Targets:** browser PWA, Kotlin Android (`minSdk 26`), Apple `WKWebView` (native SQLite bridge), desktop.

## Constraints

- Boot/entry (`src/main.tsx`, `index.html`) and runtime/CI stay intact; only `src/App.tsx`'s visibility
  branches change, and its `BOOT_ENTRY_LOCK_CHECKSUMS` entry is re-pinned.
- The engine contract stays content-agnostic; the app-level gate lives in `@app/appConfig`.
- Scoped reads, surgical edits, one bounded phase. Revert partial edits if blocked.

## Steps

1. [DONE] Read `src/app/appConfig.ts`, `src/domain/deepLinkRoutes.ts`, `src/App.tsx` and
   `src/components/SpeciesDashboardScreen.tsx`, and settled the contract: a module id doubles as its
   workspace route id, and `@app/appConfig` exports `isAppRouteEnabled(routeId)` — module-backed
   screens defer to their registration, the shell screens (`home`, `settings`, `development`,
   `prompts`, `suggestions`) are always on. `src/domain/deepLinkRoutes.ts` gained an optional
   `isRouteEnabled` argument so `?route=` resolution is vetoed before the shell ever sees the name,
   and `src/hooks/useWorkspaceStore.ts` passes it.
2. [DONE] `src/App.tsx` gates route mounting (a hidden route renders as `home` before any screen is
   mounted, so its lazy chunk is never requested, and an effect reconciles the stored route),
   desktop and mobile navigation items, keyboard shortcut bindings, shortcut-help rows and the
   desktop footer hints.
3. [DONE] `src/components/SpeciesDashboardScreen.tsx` gates the empty-hub action cards, the active
   pulse-strip cards and the reorderable hub blocks (`breedings` → `breeding`, `feed` → `feed`,
   `shows` → `judge`; `tasks` and `cages` are core blocks) through `isModuleEnabled`.
   The wiki / local-library module (`healthReference`) also had doors outside the hub: the animal
   page launcher in `HerdScreen.tsx`, the two Settings entry points in `SettingsAndSyncScreen.tsx`,
   and the vet-PDF reminder banner plus lazy library modal in `src/App.tsx` — all four now read
   `isAppRouteEnabled('healthReference')`.
4. [DONE] Re-pinned the `src/App.tsx` SHA-256 in `BOOT_ENTRY_LOCK_CHECKSUMS`, logged IMP-283 in
   `src/domain/improvements/registry-part-05.ts`, regenerated the ledgers with `npm run regen:ledgers`,
   and deleted the finished `docs/plans/flash_module_scaffold.md`.
5. [DONE] Rechecked the whole system: `src/components/__tests__/moduleGating.render.test.tsx` flips
   `breeding` to hidden and asserts its nav item, shortcut key, help row, footer hint, quick-action
   card and hub block are gone while its neighbour `bench` still works and the route lands on All
   Species without mounting a screen (mutation-checked: the suite fails when the flip is removed).

## Registry simplification (same pass)

Reviewing the flash scaffold removed what nothing read: the three metadata getters, `getActiveModules`,
and the unused `label` / `config` fields on `AppModuleRegistration`. `AppMetadataConfig` and
`createDefaultAppMetadata` stay, because IMP-216/217 guard those defaults as the single source of the
app name and slug. `IAppConfiguration` is metadata plus `modules`; the app's own domain fields stay on
`IPedigreeAppConfiguration`.

## Verification

| Check | Command |
| --- | --- |
| Typecheck | `npm run lint` |
| Full gate set | `npm run verify` |
| Build | `npm run build` |
| Chunk graph | `npm run verify:chunks` |

**Result:** `npm run verify` is green in full — `tsc --noEmit` clean, 1858/1858 tests (214 files,
including the 8 gating cases: 4 for a hidden route's shell surfaces and 4 for the wiki / local-library
module), 282/282 improvements intact, and coverage at 73.86 / 62.97 / 64.73 / 75.71 (statements /
branches / functions / lines) over the floors. `npm run build` passes and `npm run verify:chunks` passes at 641
static edges (our one raise, 640 → 641, for the extra import edge the visibility gate adds; the
`largestChunkKiB` 368, precache 6,441 KiB and data 830 KiB ceilings came in from main), with the measured
values 367 KiB / 6,441 KiB / 819 KiB sitting inside them.

Gating is covered by `src/components/__tests__/moduleGating.render.test.tsx`: the shell and the hub
are rendered with `breeding` hidden, and the suite fails if the flip is removed (checked by
mutation). No module was left `hidden` in the shipped registry.
