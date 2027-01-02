SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Coverage: the dark lines, the closed lines and the measured baseline

## PART 1 — FOR HUMANS

This page is the coverage record. Two measurements from two dates sit side by side.

The first is the dark-line list from the 2026-12-03 tip: the lines no test covers, and why no honest caller can reach them.

The second is the 2026-12-10 baseline on both sides of the engine split: every layer's measured percentage, and the pots that stay thin.

Every number here came with the check or command beside it, and that command is kept.

Re-run a measurement before you quote it, because a number here is true of the date it names.

If a dark line later becomes reachable, delete its row in the same change that made it reachable.

## PART 2 — FOR AI / DEVELOPERS

This is one page made from two: the ratchet's closing record (`COVERAGE_DARK_LINES.md`, measured at the 2026-12-03 merged tip) and the post-split baseline (`COVERAGE_POST_SPLIT_BASELINE.md`, measured twice on 2026-12-10 at `1b8e1fee` and again at `5e853b24`). Every fact from both is kept verbatim below, each part under the page it came from and the date that page names. Nothing was summarized.

| Part | Source page | Dated | What it holds |
| --- | --- | --- | --- |
| Part 1 | `COVERAGE_DARK_LINES.md` | 2026-12-03 merged tip | The lines closed by tests with the test and the IMP id, and the ten lines unreachable by design with the call-site reason that makes no public caller able to take them, plus the re-measurement snippet, plus the residual unreachable arms recorded by the later coverage children (2026-12-10 to 2026-12-13). |
| Part 2 | `COVERAGE_POST_SPLIT_BASELINE.md` | measured 2026-12-10 at `1b8e1fee` and `5e853b24` | Whole-repo and both-sides-of-the-split figures, per-layer and per-folder tables, the dark-statement map, the biggest uncovered pots, the zero-statement non-targets, suite health, every closed child and its rows, the native app shard, the ratchet, the re-measurement recipe and the handoff audit. |

The archived source pages live in `AskKim/buffy` under `archive/agent/`:
`archive/agent/COVERAGE_DARK_LINES.md` and `archive/agent/COVERAGE_POST_SPLIT_BASELINE.md`.

**Dated note (2026-12-17):** Line numbers in the unreachable-arm tables below are as measured at the
tip each section names. At that reading on `main`, `ShellModals.tsx` had five `Suspense` blocks at
123, 165, 202, 227 and 310; `usePedigreeScreenBindings.tsx` declared `FounderAndHeritabilityPanel`
at 56, cleaned up `pendingPinchFrame` at 926 and had `if (!sl) continue` at 1036; `HerdScreen.tsx`
had `lazyNamedRoute` declarations at 135-151 and canceled guards at 458, 514, 562 and 626;
`pedigreeImportEngine.ts` had the guards at 614 and 891; `SpeciesDashboardScreen.tsx` had the guards
at 367, 647 and 649. `src/components/routes/` had 29 files (index, types, 27 route modules) and
27 routes; `routeTable.test.tsx` explicitly mounts six routes (`hider-helper`, `suggestions`,
`prompts`, `calendar`, `e-legs`, `tasks`) and its heading sweep renders all 27, so the other 21
descriptors are not explicitly mounted. The counts in the 2026-12-03, 2026-12-10 and 2026-12-11
rows stay as the records of those dates.

**Dated note (2027-01-02):** The tree was split into smaller files after that reading, so the
current locations are: `ShellModals.tsx` has seven `Suspense` blocks at 182, 199, 241, 278, 303, 382
and 396; `FounderAndHeritabilityPanel` is its own component
(`src/components/FounderAndHeritabilityPanel.tsx`, declared at 50) with `lazyNamedRoute` wrappers at
`src/components/pedigree/PedigreeFounderAnalytics.tsx` 27 and
`src/components/breeding/BreedingLabsPanels.tsx` 21, `pendingPinchFrame` cleanup at
`src/components/pedigree/usePedigreeZoom.ts` 268-269 and 317-318, and `if (!sl) continue` at
`src/components/pedigree/usePedigreeLayout.ts` 144; the herd `lazyNamedRoute` declarations live in
`src/components/herd/` (`HerdOverlaysContent.tsx` 26-29, `HerdPrintPreviewOverlay.tsx` 34,
`herdScreenView/shared.ts` 48, 52, 56 and 60) and the four photo-hydration effects with their
canceled guards live in `src/components/herd/useHerdPhotoHydration.ts` at 51-58, 107-121, 155-187
and 219-244; `pedigreeImportEngine.ts` is now a 16-line barrel (`b3b01c4c8`, 2026-12-28) with the
archived guard at `src/domain/importers/pedigreeImportEngine/state.ts` 327 and `if (!inc) continue`
at `src/domain/importers/pedigreeImportEngine/preview.ts` 168; the `typeof window` guard is at
`src/components/speciesDashboard/useSpeciesDashboardState.ts` 198 and the `!animalId` / `!animal`
guards at `src/components/speciesDashboard/useSpeciesDashboardHandlers.ts` 311 and 313. The route
counts are unchanged: `src/components/routes/` has 30 files (index, types, README, 27 route modules)
and 27 routes, and `routeTable.test.tsx` still explicitly mounts the same six routes over its
27-route heading sweep.

**Where the two disagree:** Part 1 states its dark-line counts at the 2026-12-03 merged tip ("statement counts from the full 457-file run") and says `src/storage/pwaUpdateManager.ts` and the PWA install button component (deleted on 2026-12-20 in `9a64d3a1a`) now measured 100% of statements. Part 2 measures the tree on 2026-12-10 over 502 test files. The 2026-12-10 figures are the newer reading and are the one to quote for a percentage; the 2026-12-03 rows stay because each names the test, the line numbers and the IMP id that closed it, which no later page repeats.

**Contents**

- [Part 1 — `COVERAGE_DARK_LINES.md` (2026-12-03 merged tip)](#part-1)
- [Part 2 — `COVERAGE_POST_SPLIT_BASELINE.md` (measured 2026-12-10)](#part-2)

<a id="part-1"></a>

## Part 1 — COVERAGE_DARK_LINES.md (measured at the 2026-12-03 merged tip)

### Coverage dark lines: what is covered, what is unreachable, and why

#### PART 1 — FOR HUMANS

The ratchet's closing record: which previously dark lines are now tested, and which ones no public
caller can reach — with the reason — so nobody spends another turn measuring the same dead guards.

#### PART 2 — FOR AI / DEVELOPERS

This file is the ratchet's closing record. Every line listed under *Unreachable by design* is
measured dark by `npx vitest run --coverage` on `main`, and the reason beside it is the property of
the call sites that makes no public caller able to take it. **Do not re-measure these to "find a
test":** if a call site later changes so one of them becomes reachable, the line will light up on its
own and can be deleted from this list in the change that made it reachable.

Re-measure the list itself with:

```bash
npx vitest run --coverage --coverage.reporter=json --coverage.reportsDirectory=/tmp/cov
node -e 'const m=require("/tmp/cov/coverage-final.json");
for (const f of ["src/domain/genetics/alleleInference.ts", "src/domain/genetics/genotypeParsing.ts", "src/domain/genetics/pairingSimulation.ts", "src/domain/genetics/speciesSpecs.ts"]) {
  const x=m[Object.keys(m).find(k=>k.endsWith(f))];
  console.log(f, Object.entries(x.s).filter(([,n])=>n===0)
    .map(([i])=>x.statementMap[i].start.line).sort((a,b)=>a-b).join(","));
}'
```

**Dated note (2026-12-17):** `src/domain/geneticsEngine.ts` is now a 52-line re-export facade
(60 lines at the 2026-12-10 measurement). The logic moved to `src/domain/genetics/` in `e8d842fbf`
(2026-12-05) and was slimmed in `d429f39ae` (2026-12-13). The rows below are the 2026-12-03 record.

#### Closed by tests (previously dark)

| File | Line(s) | Covered by |
| --- | --- | --- |
| `src/storage/pwaUpdateManager.ts` | 109, 198-200, 245, 316-323, 339, 357, 367, 464, 467 | `src/storage/__tests__/pwaUpdateRemainder.test.ts` (IMP-567) |
| `src/storage/pwaUpdateManager.ts` | 300 (the `catch` answer), 360 (no registration reported), 458 (hook unsubscribe) | `src/storage/__tests__/pwaUpdateFinalSeams.test.ts` and the unmount assertion in `pwaUpdateRemainder.test.ts` (IMP-573) |
| PWA install button component (deleted on 2026-12-20 in `9a64d3a1a`) | 26 (`onClose`), 56, 80, 103, 115 | its dialog test (deleted in `9a64d3a1a`) — Escape is the dialog hook's own close path (IMP-571, IMP-573) |
| `src/domain/geneticsEngine.ts` | 1069, 1757 | `src/domain/__tests__/geneticsEngineFinalArms.test.ts` (IMP-571) |
| `src/domain/geneticsEngine.ts` | 1797, 1837, 2072 | `src/domain/__tests__/geneticsEngineFinalArms.test.ts` — a son proving the queen's other X, a homozygous dam plus a son's proof, and a kit homozygous for the subject's first allele (IMP-573) |

The update manager and the PWA install button component each measured 100% of statements at that
tip; the component was deleted on 2026-12-20 in `9a64d3a1a`, and nothing is left dark in the update
manager.

#### Unreachable by design

Ten lines at the 2026-12-03 merged tip (statement counts from the full 457-file run). Every row
below is a guard, a defensive branch or an early return whose owning call sites already exclude the
state that would take it. None of them is a missing test.

##### `src/domain/geneticsEngine.ts`

| Line | Code | Why no honest caller reaches it |
| --- | --- | --- |
| 306 | `return \`${patternPrefix}Red / Orange\`` in the non-extension (ee) rabbit red branch | `w` here is always a token from the `W` locus, whose alleles are `W`/`w`. Every reachable value is consumed earlier: `ww` → 301, `_`-bearing (`W_`, `w_`, `__`) → 302, and `WW`/`Ww` start with `W` → 303. Only an allele outside the locus definition could fall through, and `parseGenotypeString` rejects those. |
| 1575 | `return false` in `parentHasAllele` | Call sites are guarded by `sire &&` / `dam &&` and by `a1 !== '_'` / `a2 !== '_'`, so the pair and the allele are always present and real. |
| 1585 | `return false` in `parentCanSupplyAllele` | Same call-site guards: only reached with an existing parent's pair and a non-`_` allele. |
| 1595 | `return false` in `parentFullyKnownWithout` | Same: `getAnimalPairsForSpecies` always returns a pair for every spec locus, so the `!pair` arm cannot fire for a parent that exists, and the allele is non-`_` at every call site. |
| 1953, 1966, 1973 | The `uncommitted2 && offspringProofByAllele.has(a2)` arms inside the homozygous-pair branch | These require `a1 === a2` **and** an uncommitted (inferred) second allele. `inferHiddenAlleles` only fills an unknown slot with an allele the subject does not already carry (`hasAllele` guard, 1356/1389 and the autosomal twin), so an inferred slot never equals the recorded first allele — the homozygous branch cannot see `uncommitted2`. |
| 2089 | `if (uncommitted1) ann1.isInferredUncommitted = true;` | Inference always places the filled allele in the second slot (`normalizePairWithSpec` keeps `_` in slot 2, and both fill sites write `filled.allele2`), so the first allele is never the inferred one. |
| 2162 | `if (!genotype.includes('_')) return genotype;` | Both call sites (2255, 2313) pass only genotypes that include `_`; a fully known pair never calls the formatter. |
| 2165 | `if (!locusDef) return …` | `locusDef` is the loop variable of the species spec at both call sites (2249/2308 are inside `for (const locusDef of spec.loci)`), so it is always defined. |

##### Boot-locked entry files (`src/App.tsx`, `src/main.tsx`)

| File | Why no honest test reaches it |
| --- | --- |
| `src/App.tsx` | Boot and entry initialization files are protected by the SHA-256 `BOOT_ENTRY_LOCK_CHECKSUMS` in `src/domain/bootEntryLocks.ts`. The plan rules forbid editing or testing them, so their coverage stays whatever the full run sees. |
| `src/main.tsx` | Same boot lock. It only mounts the app, and the mount itself is the boot path the lock protects. |

##### `scripts/*.ts` CLI entry points

| Entry points | Why no honest test reaches them |
| --- | --- |
| `run-gates`, `audit-layers`, `pre-merge-check`, `merge-train`, `land`, `merge-hook-guard`, `plans-sync` (removed in `df408ca8a`, 2026-12-20), `plan-claim` (removed in `df408ca8a`, 2026-12-20), `plan-activity` (removed in `df408ca8a`, 2026-12-20), `plans-list` (removed in `df408ca8a`, 2026-12-20), `print-owner-queue` | Each reads git state and the work order, or writes the work order; a test would have to build a repository and a claim. |
| `verify-agent-config`, `verify-agent-doc-links` (removed in `78c9839bf`, 2026-12-26), `verify-android`, `verify-a11y-keyboard`, `verify-a11y-targets`, `verify-browser-floor`, `verify-chunk-graph`, `verify-contract-changelog` (removed in `78c9839bf`, 2026-12-26), `verify-contrast`, `verify-decisions`, `verify-dual-audience` (removed in `78c9839bf`, 2026-12-26), `verify-facades`, `verify-hidden-builds`, `verify-hidden-omission`, `verify-human-register`, `verify-indexability`, `verify-licence`, `verify-memory-budget` | Each reads the working tree or spawns a browser, and its verdict is already a gate row in `verify:gates`. |
| `knowledge-base`, `list-modules`, `changelog-modules`, `count-long-functions`, `regen-agent-config`, `relock-boot`, `buildIdentity`, `siteIdentity`, `agent-rules`, `audit-docs`, `chunk-cycle-rules`, `module-hidability`, `hidden-omission-plan`, `hidden-payload-manifest`, `browser-harness`, `click-through-browser`, `prerender`, `preview-restart`, `reflow-browser-sample`, `rehearse-engine-extraction` | Each writes a tracked file or drives a browser, so importing one from a suite would edit the repo during the test run. |

##### Route descriptors and shell dialogs

| File | Line(s) / member | Why no honest test reaches it |
| --- | --- | --- |
| `src/components/routes/*.tsx` | the `render` body of the 22 descriptors the route-table suite does not mount, and every loader whose body is only `import()` | Mounting a descriptor loads its screen chunk; the loader's only statement is the dynamic import, and a suite that forces it would import a screen the shell never asks for in that test. `src/components/__tests__/routeTable.test.tsx` covers the table, the labels, the module badge and three representative renders. |
| `src/components/ShellModals.tsx` | the four `Suspense` fallback blocks (lines 109-188) and line 213 | A stubbed dynamic import resolves before React paints the fallback, and a real pending chunk needs a slow network; the loaded dialogs themselves are covered. |
| `src/components/WoolHarvestPanel.tsx` | the negative-weight arm | The weight input carries `min="0"`, so the form cannot submit a negative value; a blank weight saves 0 g and shows the eligibility gap. |

##### Residual arms in the third components child

Found by the eight rows of `workorder-coverage-components-3` (2026-12-10). The remaining dark arms in
those files are backlog, not listed here.

| File | Line(s) / member | Why no honest test reaches it |
| --- | --- | --- |
| `src/components/schedulerGantt/SchedulerGanttImplementation.tsx` | 320, the `if (!updated) return` guard in the nudge handler | `Start -1d` and `Move -1d` always produce a new date for a rendered bar, and a chore whose dates cannot resolve is never selectable. |
| `src/components/schedulerGantt/SchedulerGanttImplementation.tsx` | 343, `return sessionRef.current` in `ensureLanSession` | Both callers close and null the session before asking, so the early return cannot see a session. |
| `src/components/schedulerGantt/SchedulerGanttImplementation.tsx` | 469-470, the "Complete the LAN P2P pairing first." guard | `connected` is only set by a live session, so `sessionRef.current` is never null at that point. |
| `src/components/schedulerGantt/SchedulerGanttImplementation.tsx` | 518, the blank-input guard in the manual merge | The Merge button is disabled while the input is blank. |
| `src/components/SpeciesDashboardScreen.tsx` | 431, `typeof window === 'undefined'` | The suite runs in jsdom, where `window` and `window.location` always exist; the guard is for a worker or SSR host. |
| `src/components/SpeciesDashboardScreen.tsx` | 518, the empty-list guard before cage-card printing | The print buttons are hidden for a pen with no occupants. |
| `src/components/SpeciesDashboardScreen.tsx` | 705, 707, the `!animalId` / `!animal` guards in quick-assign | The picker offers only assignable animals, so both are already real. |
| `src/components/HerdScreen.tsx` | 162, 166, 170, 174, the `lazyNamedRoute(() => import(...))` loader thunks | Each body is only the dynamic import, and V8 reports the thunk dark even after the chunk resolves. |
| `src/components/HerdScreen.tsx` | 468, 527, 589, the effect `cancelled` guards | They need an unmount or a preview swap while a photo request is still in flight; the suite asserts the resolved path instead. |
| `src/components/HerdScreen.tsx` | 503, 570, the "stop after 40 photos" caps | A 41-photo fixture costs more than the two statements are worth; the under-cap path is covered. |
| `src/components/GrowthAndSurvivalLab.tsx` | 365, `if (!onSaveTargetWeightCurve) return` | The button that opens the editor is rendered only when that callback exists, so the guard cannot fire from the UI. |
| `src/components/pedigree/usePedigreeScreenBindings.tsx` | the two-finger pinch and single-finger pan touch handlers | jsdom does not construct a real `TouchList`, so the handlers cannot be driven honestly. |
| `src/components/pedigree/usePedigreeScreenBindings.tsx` | the print-modal `cancelled` cleanup arms | They need an unmount while a photo promise is still pending. |

##### Residual arms in the second store-hooks child

Found by the eight rows of `workorder-coverage-store-hooks-2` (2026-12-10). The remaining dark
statements in those files are backlog, not listed here.

| File | Line(s) / member | Why no honest test reaches it |
| --- | --- | --- |
| `src/hooks/useWorkspaceStore.ts` | 208, the `performance.memory` heap-monitor interval | Only Chromium exposes that non-standard API; `pauseReportingAndHeapCeiling` pins the missing-host path. |
| `src/hooks/useWorkspaceStore.ts` | 366, the outbox failure toast in `recordOutboxOps` | It needs a store port that throws on the outbox write while persistence still succeeds; the suites give every port a working fake. |
| `src/hooks/useWorkspaceStore.ts` | 481, `window.location.search` in the history effect | Startup hydration clears the query string before that effect's first run, so it always reads empty. |
| `src/hooks/useWorkspaceStore.ts` | 580-584, `stepBack` on a one-entry non-home stack | The history fixtures always keep a previous entry to go back to. |
| `src/hooks/useWorkspaceStore.ts` | 1032-1051, the feed-tag auto-purge timer | It waits 2.5 s for a visible document before it runs; the purge it calls has its own suite. |
| `src/hooks/workspaceStore/useSpeciesDataActions.ts` | 216-217, 528-529, the "no predefined sample dataset" notices | `buildSampleDataForSpecies` builds a bundle for any species name, custom ones included, so the bundle list never comes back empty. |
| `src/hooks/workspaceStore/useBreeding.ts` | branches only: the Google Calendar queue arms and the personal-message plurals | The queue arm needs the hidden `ics-calendar` module route forced on, which this harness cannot do honestly; the plurals need a message count the UI cannot set. |
| `src/hooks/workspaceStore/useBackupExports.ts` | 136-141, the >15.5 MB refusal and the second (14 MB) dehydrate pass | Reached since 2026-12-11 by `backupTransfersResiduals.test.ts`: a 14.6 MB notes fixture takes the re-encode arm and a 16 MB one takes the refusal, so this row is no longer dark. Kept as the record that the arm is honest. |
| `src/hooks/workspaceStore/useTaskCalendarActions.ts` | 191, the writable-calendar list success arm | No suite reaches the connect flow with a resolved calendar list; every one stops at the token or the failure answer. |
| `src/hooks/workspaceStore/useTaskCalendarActions.ts` | 288, `if (!link) return` in the app-link copy | `appBaseUrl()` is empty only on a host with no `window`, and the suite renders in jsdom. |
| `src/hooks/workspaceStore/useTaskCalendarActions.ts` | 369, `if (!currentSnapshot) return 0` | The closure only runs inside `enqueueStoreMutation`, which the store calls after hydration. |
| `src/hooks/workspaceStore/useTaskCalendarActions.ts` | 388-390, the escalation success notify | The escalation rows assert the returned count instead of the toast. |

##### Residual arms in row M5 E3 (2026-12-18)

Found by row M5 E3 of `workorder-coverage-repo-sweep-3` (`deviceCapabilityProfile.test.ts`). The
file has no per-surface present/absent probe; the dark arms were the identity and surface-resolution
branches. What remains dark in `packages/engine/src/engine/primitives/browserRuntimeSurfaces.ts`:

| File | Line(s) / member | Why no honest test reaches it |
| --- | --- | --- |
| `packages/engine/src/engine/primitives/browserRuntimeSurfaces.ts` | 326, the `Number.isFinite(value) ? value : null` false arm in `parseBrandVersionMajor` | The value comes from `Number(match[1])` on a `(\\d+)` capture, so it is always a finite number. |
| `packages/engine/src/engine/primitives/browserRuntimeSurfaces.ts` | 855, the `PLATFORM_SURFACE_OPTIONS[platform] \|\| PLATFORM_SURFACE_OPTIONS.unknown` fallback arm in `getBrowserPlatformOptions` | `platform` is typed `BrowserPlatformId` and all eight keys exist in the record, so the fallback cannot run for any typed caller. |
| `packages/engine/src/engine/primitives/browserRuntimeSurfaces.ts` | 923, the `??` fallback arms, and 924 with its anonymous callback, in `recommendedSurface` | Every platform option list contains at least one `best` surface (iOS/iPadOS `safari-ios`; Android `chrome-android` and `android-apk`; Windows, Linux, ChromeOS, macOS and unknown `chrome-desktop`), so `alternatives.find((option) => option.support === 'best')` always finds one and the `good`/`null` fallback never runs. |

All other statements, functions and branch arms are covered by `packages/engine/src/engine/__tests__/deviceCapabilityProfile.test.ts` (M5 E3, 2026-12-18).

##### Residual arms in row M3 H1 (2026-12-18)

Found by row M3 H1 of `workorder-coverage-repo-sweep-3` (`useWorkspaceStoreRefusals.test.ts`). The
memory-monitor interval formerly listed at line 208 is now covered: the suite installs a stub
`performance.memory` and runs the interval callback low then high, and it also hides the global to
cover line 223's missing-host return. What remains dark in `src/hooks/useWorkspaceStore.ts`:

| File | Line(s) / member | Why no honest test reaches it |
| --- | --- | --- |
| `src/hooks/useWorkspaceStore.ts` | 197, the default no-op `reloadFromAdapterSilentlyRef` | `useSnapshotReload` overwrites the ref during the first render before any user action can queue a mutation, so the initial async no-op is never called. |
| `src/hooks/useWorkspaceStore.ts` | 314, the default no-op `scheduleBackgroundCloudSyncRef` | `useBackupRestoreSlice` replaces the ref during render before any save can call `recordOutboxOps`, so the initial `() => {}` never runs. |
| `src/hooks/useWorkspaceStore.ts` | 503, `typeof window === 'undefined'` return in `addressBarHrefFor` | The hook and its suite run in jsdom, where `window` always exists; hiding `window` would break React itself. |
| `src/hooks/useWorkspaceStore.ts` | 1087, `if (!currentSnapshot) return` in the feed auto-purge effect | The effect returns unless `hasSnapshotReady` is true and `hasSnapshotReady` is `Boolean(snapshot)`; `snapshotRef.current` is assigned that same snapshot every render, so the ref is never null at this guard. |
| `src/hooks/useWorkspaceStore.ts` | 1101, `if (feedAutoPurgeRanRef.current) return` inside the 2.5 s timer | The ref is set true only inside this callback and the effect cleanup clears the timer on every re-run and unmount, so no second live timer can see it true. |
| `src/hooks/useWorkspaceStore.ts` | 1242, 1417, the null-`adapterRef` arms of `loadFreshSnapshot` and `engineName` | `adapterRef.current` is filled in the first render (from options or the default factory) and never cleared, so the fallback arm is unreachable. |

The remaining one-armed history branches (393, 530, 544, 558, 563, 593, 597, 618, 703, 1093) are
ordinary backlog, not unreachable guards.

##### Residual arms in the third store-hooks child

Found by the eight rows of `workorder-coverage-store-hooks-3` (2026-12-11). The 82 statements that
still sit dark after that child are ordinary backlog, not listed here; these five arms are the ones no
honest caller can take.

| File | Line(s) / member | Why no honest test reaches it |
| --- | --- | --- |
| `src/hooks/workspaceStore/useAlertDismissals.ts` | 103, the `if (!nextMap) return` after the builder | The caller already returns on an empty group signature (line 94), and the builder returns `null` only for exactly that case, so the guard cannot fire. |
| `src/hooks/workspaceStore/useAlertDismissals.ts` | 123, the same guard in the memo dismissal | The blank-signature return on line 114 covers the only `null` the builder can return. |
| `src/hooks/workspaceStore/useShowAndFeedActions.ts` | 263, `if (!batch) return` in the allocation cascade | The record builder reads the same snapshot, and a missing batch makes it return `null` with `onAborted`, so the save and its cascade never run. |
| `src/hooks/workspaceStore/usePedigreeLookup.ts` | 140, 158, the `else break` in the ancestor-cache trim loop | The loop condition is `cache.size > 256` (the limit), so a Map that enters the body always has a first key and the `break` never runs. |

##### Unreachable arms in the first repo-wide sweep child

Found by the eight rows of `workorder-coverage-repo-sweep-1` (2026-12-11). The rows left 3,521 dark
statements outside the boot-locked files as ordinary backlog across every area; these are the ones no
honest caller can take.

| File | Line(s) / member | Why no honest test reaches it |
| --- | --- | --- |
| `src/domain/importers/conflictResolver.ts` | 195, `formatParentLabel`'s `if (!parentId) return 'Unlinked'` | Its only caller enters only when both parent ids are non-empty. |
| `src/domain/importers/conflictResolver.ts` | 206, `isSameParentAnimal`'s equal-id `return true` | The only caller enters only when the two ids differ. |
| `src/domain/importers/registry.ts` | 39, the "No import format ships" throw | It needs `PLATFORM_IMPORTERS` empty at module load, which only a hidden build produces. |
| `src/domain/importers/pedigreeImportEngine.ts` | 111, `parseShowLine`'s `if (!name) return null` | Every separator form (`' | BOB'`, `'— BOB'`, `'12'`, `'3 legs'`) leaves a non-empty name. |
| `src/domain/carrierGenetics.ts` | 193-197, `getClearedProofLongLabel` | The helper has no caller anywhere in `src/`. |
| `src/domain/backupArchive.ts` | 149, the `(raw || '')` fallback arm | Every `sanitizePathSegment` caller passes a non-empty raw string: the species folder falls back to `Livestock`, the animal folder ends in `animal-<id>` or the animal id prefix, binder names are filtered non-blank, and the original filename base is prefixed only when non-empty. |
| `src/domain/backupArchive.ts` | 470-471, 906-907, the blank-species-name guard and its branch arms | Every species name comes from a profile or an animal record, which is always non-empty. |
| `src/domain/backupArchive.ts` | 642-645, the empty-generator arm | `generateWorkspaceBackupJsonChunks` always yields at least the closing `}`. |
| `src/domain/backupArchive.ts` | 762, 765, 771-772, 781-782, the streaming ZIP error arms | fflate's `Zip` callback always passes an `Error` (762), always emits a non-empty header or EOCD chunk (765), and the only public way to set `streamError` is a rejected `zip.add`, after which every writer pushes to the entry and fflate throws the missing-ondata error before `flushChunks` runs (771-772, 781-782). |
| `src/domain/backupArchive.ts` | 1066-1067, 1142-1143, the 150 MB refusals | They need a fixture larger than 150 MB, which is not a reasonable test cost. |
| `packages/engine/src/engine/codecs/archiveAndCsvUtils.ts` | 131, 228-229, the empty-bytes arms | `validateUploadFileSize` refuses an empty upload before the decoder or `looksMostlyText` sees it. |
| `packages/engine/src/engine/codecs/archiveAndCsvUtils.ts` | 153-159, 170-177, the UTF-16BE manual swap fallback | Node's `TextDecoder` always supports `utf-16be`, so the `catch` never runs here. |
| `packages/engine/src/engine/codecs/archiveAndCsvUtils.ts` | 190, the missing-`windows-1252` fallback | The runtime always has that decoder. |
| `packages/engine/src/engine/codecs/archiveAndCsvUtils.ts` | 295, 323, 421, 454, the size ceilings | A 400 MB archive, 50 MB text or table, or 200,000 rows costs more memory than a unit suite should hold. |
| `packages/engine/src/engine/codecs/archiveAndCsvUtils.ts` | 462, the `finalizeHeaders` `continue` | An unsafe key is already replaced with `column_N`, so it cannot fire. |
| `packages/engine/src/engine/codecs/archiveAndCsvUtils.ts` | 731, the no-digit token guard | The token comes from `/-?\d[\d.,]*/`, so it always contains a digit. |
| `packages/engine/src/engine/storage/crossTabSync.ts` | 69, 76, 84, 97, 118, 151-152, 169, the already-settled guards | Each needs two settlements of one lock request, which the public API never produces. |
| `packages/engine/src/engine/storage/opfsStream.ts` | 141-142, the `FileReader` error and abort assignments | The suite drives the rejection path, but V8 still reports these two handler statements dark. |
| `packages/engine/src/engine/storage/opfsStream.ts` | 595, the zero-length slice inside the sync-handle loop | `chunkDataToUint8Arrays` never returns an empty slice for a non-empty chunk. |
| `packages/engine/src/features/document-export/printStagePresenters.ts` | 216, the eight-pass sanitiser cap | A static string converges in at most two passes; the paired-tag regex consumes a whole nested block. |
| `src/hooks/useRouteChrome.ts` | 38, `typeof document === 'undefined'` | The suite runs in jsdom, where `document` always exists. |
| `src/hooks/workspaceStore/useTaskCalendarActions.ts` | 288, `if (!link) return` in the app-link copy | `appBaseUrl()` is empty only on a host with no `window`. |
| `src/components/HealthReferencePanel.tsx` | 266-271, the restricted-source block message in `handleOpenWiki` | `filterHealthWikiReferences` (`src/domain/healthReference.ts:790-793`) already removes every guide a restricted source matches, so no rendered link can reach the block. It is kept as defense in depth, and `healthReferencePanel.deep.render.test.tsx` proves a restricted domain is never offered. |
| `src/components/pedigree/usePedigreeScreenBindings.tsx` | 896-913, the pinch and pan touch handlers | jsdom cannot construct a real `TouchList`, so the handlers cannot be driven honestly; already recorded for the components child. |
| `src/components/pedigree/usePedigreeScreenBindings.tsx` | 87, the `FounderAndHeritabilityPanel` lazy import thunk | The constant is declared in the module and never referenced by a panel, so React never runs the thunk. It is a dead binding, not a reachable arm. |
| `src/components/pedigree/usePedigreeScreenBindings.tsx` | 721-723, the no-viewport branch of `applyZoomCentered` | Every caller either runs from a wheel handler bound to a live viewport or returns early when `viewportRef.current` is null (`handleViewportKeyDown`), so no input reaches the branch. |
| `src/components/pedigree/usePedigreeScreenBindings.tsx` | 929, `cancelAnimationFrame(pendingPinchFrame)` in cleanup | `pendingPinchFrame` is only set by the `touchmove` handler, and jsdom has no `TouchList`, so it is always null at cleanup. Same constraint as 896-913. |
| `src/components/pedigree/usePedigreeScreenBindings.tsx` | 1061, `if (!sl) continue` in the photo-slot map | Every key comes from `slotByKey`, which is filled from the same slot list, so the lookup cannot miss. |

##### Unreachable arms in the second repo-wide sweep child

Found by the eight rows of `workorder-coverage-repo-sweep-2` (2026-12-11). The rows left 3,346 dark
statements outside the boot-locked files as ordinary backlog; these are the ones no honest caller can take.

| File | Line(s) / member | Why no honest test reaches it |
| --- | --- | --- |
| `packages/engine/src/engine/bridge/platformBridge.ts` | 88, `getHostGlobal`'s `typeof globalThis === 'undefined'` return | The check runs inside a loaded module, where `globalThis` always exists. |
| `src/components/PairingComparisonMatrix.tsx` | 215, 218, `selectSameBreedCandidates`'s `!anchorAnimal` and blank-breed returns | The button that calls it renders only when the anchor exists and has a breed. |
| `src/components/DevelopmentScreen.tsx` | 440, 470, 489, 499, 521, 533, 545, the destructive-action guard returns | Each one fires only while its button is disabled, and the UI keeps it disabled until the phrase is typed and the confirmation armed. |
| `src/components/SpeciesDashboardScreen.tsx` | 518, the empty-pen print guard | Every print control renders only when the pen has occupants, so the handler cannot see an empty list. |
| `src/components/SpeciesDashboardScreen.tsx` | 676, the blank-label cage save guard | The Save button is disabled while the label is blank. |
| `src/components/SpeciesDashboardScreen.tsx` | 705, 707, the quick-assign empty-id guards | The select supplies only real animal ids, so neither guard can fire from the form. |
| `src/components/SpeciesDashboardScreen.tsx` | 735, the "Assign Anyway" guard | The button renders only while a capacity confirmation is pending. |
| `src/components/SpeciesHubBlocks.tsx` | 888, `return null` for an unknown block id | `orderedBlockIds` yields only ids an editor knows, so no other id reaches the block switch. |
| `src/storage/localSyncFolderHandles.ts` | the 50 MB delta and 100,000-operation ceilings | Reached only with a fixture of that size, which costs more memory than a unit suite should hold; the under-ceiling path is covered. |
| `src/storage/localSyncFolderHandles.ts` | 171, `if (settled) return` inside the 7 s sync IndexedDB open timer; 255, `if (closed) return` in `withSyncIdb`'s `safeClose`; 719, the no-handle return in `queryHandleReadWritePermission` | Every settle path of `openSyncIdb` clears its timer (`finishReject:184`, `onsuccess:231`, both catches), so the timer callback never sees `settled`; `safeClose` has one caller in one `finally`, so it cannot run twice; all callers of `queryHandleReadWritePermission` (`getPersistedBackupSyncStatus`, `pushBackupPayloadToSyncFolder`, `resumePersistedDirectorySyncIfGranted`) check `record.handle` before the call. Covered by `localSyncFolderHandlesInternals.test.ts` and `localSyncFolderHandlesArms.test.ts` (S6b, 2026-12-17). |
| `src/storage/vetDocsFolder.ts` | 502, `if (entry.kind !== 'directory') return null` in `asSubdirectoryHandle`; 524-525, the `entries.length >= maxEntries` guard at the top of `visit` | The only caller of `asSubdirectoryHandle` (line 540) runs inside `if (handle.kind === 'directory')`, so the non-directory arm cannot fire; and the loop-head cap check (530-533) breaks before any recursive `visit` call once the list is full, so a recursive call always enters with `entries.length < maxEntries` (the initial call starts at 0 against a minimum cap of 1). The rest of the row's statements and branch arms are covered by `vetDocsFolderInternals.test.ts`, `vetDocsFolderBranches.test.ts`, `vetDocsFolder.test.ts` and `vetDocsFolderArms.test.ts` (S8b, 2026-12-18). |
| `src/components/routes/*.tsx` | every `render` arm outside the three mounted routes (e.g. `herd.tsx` 23-44, `pedigree.tsx` 23-53) | Each arm only calls `lazyNamedRoute(() => import('../Screen'))`, so entering it in jsdom pulls that screen's chunk and its store. `routeTable.test.tsx` mounts three routes and checks the three maps for all twenty-seven; C3 (2026-12-11) left the rest as loaders rather than mounting every screen. |

##### Residual arms in the second repo-wide child's storage and engine rows

Found by the C4 and C5 rows of `workorder-coverage-importer-and-tail-1` (2026-12-12). Both suites
were measured against a whole-suite run on the tip they landed on; these two arms stayed dark because
no honest caller can take them.

| File | Line(s) / member | Why no honest test reaches it |
| --- | --- | --- |
| `packages/engine/src/engine/primitives/qrCodec.ts` | 109-134, the hand-written UTF-8 encoder inside `encodeUtf8Bytes` | It runs only on a runtime with no `TextEncoder`. Every browser this app supports, and Node in the suite, has one, so a test that removed it would be testing the removal, not the encoder. |
| `src/storage/crashLogStore.ts` | 712-713, the `IndexedDB unavailable` rejection inside `openLogsIdbNamed`; 717, `if (settled) return` inside the 6 s open timer | All four callers of `openLogsIdb()` (`persistEntryToIdb:785`, `pruneExpiredDiagnosticLogs:852`, `listDiagnosticLogs:912`, `clearAllDiagnosticLogs:1000`) check `getSafeIndexedDb()` immediately before the call, so the inner guard needs the browser global to flip between two synchronous reads. Every settle path clears the open timer (`onblocked:747`, `onsuccess:760`, `onerror:769`, `catch:777`, upgrade error:739), so it never fires after the open settled. The blocked, timeout, late-success, late-blocked and late-error arms are covered by `crashLogStoreInternals.test.ts` and `crashLogStoreArms.test.ts` (S5b, 2026-12-17). |
| `src/storage/webSqliteAdapter.ts` | 889, the `if (!this.db) return` guard at the top of `streamSalvageStoreBatches` | The generator is called from one place, the migration-failure rescue, which runs only while `this.db` is open. A test could set `db` to null by hand, but that proves the setter, not the salvage stream. |
| `src/storage/storageProtection.ts` | 291-295, `req.onblocked` on the rolling-backup IndexedDB open; 299-303, the `onsuccess` that closes a request whose timeout already settled | Both need a second tab holding the upgrade open (`blocked`), or a timer that fires before the open answers (the late `onsuccess`). fake-indexeddb answers at once, so a test would prove the fake, not the backup open. |
| `src/storage/cloudAppFolderSync.ts` | 83, the `if (set.has(fileName)) return` in `rememberSeenRemoteChunkName`; 264, the `if (newOpIds.length === 0) return state` in `appendUploadedOpIds`; 621, the `typeof window === 'undefined'` return in `isAndroidWrapperHost` (function at 620); 768-771, the duplicate `state` prefix guard in `consumeCloudOAuthPkceCallback` | 83: the download loop checks `seenNames.has(file.name)` before it calls `rememberSeenRemoteChunkName`, and the upload path passes a freshly generated chunk name the provider echoes, so the set can hold the name only if a provider renames an upload to an already-seen chunk name. 264: both callers pass a non-empty list — `collectedRemoteOps` is guarded by `length > 0`, and `planIncrementalCloudDeltaChunks` emits chunks only for pending operations. 621: `isAndroidWrapperHost` has one caller (`resolveCloudOAuthRedirectUri` at line 656) after the `typeof window === 'undefined'` return at line 657 and the helper call at line 658. 768-771: the entry guard at lines 753-758 already returns `{ handled: false }` for any `nativeResult.state` without the `cpcloud_` prefix, and `state` is otherwise null. Covered by `cloudAppFolderSyncRefusals.test.ts` (S7c, 2026-12-18); the remaining 20 branch arms are ordinary backlog. |

Re-measured 2026-12-12 over the whole storage and engine suites (110 files, 1349 tests):
`src/storage/webSqliteAdapter.ts` 95.46% lines, `src/storage/storageProtection.ts` 95.13%,
`src/storage/localSyncFolderHandles.ts` 95.38%. The two rows above are what is left that no honest
caller can take; the rest of each file's gap is the second-tab and failing-device arms the suites
already exercise (quota recovery, permission refusals, the real IndexedDB store).

##### Residual arms in the third repo-wide sweep

Row M4 C4 (`src/components/judge/JudgeAssignmentModal.tsx`, 2026-12-18) left no dark statement,
branch arm or function; nothing is added here for it.

Row M5 E1 (`packages/engine/src/engine/primitives/pdfDocumentExtractor.ts`, 2026-12-18) left no dark statement,
function or line. Measured with `npx vitest run packages/engine/src/engine/__tests__ --coverage
--coverage.include=packages/engine/src/engine/primitives/pdfDocumentExtractor.ts --coverage.reportOnFailure=true`
(15 files, 279 tests): statements 89.34 (369/413) to 100.00 (413/413), branches 76.63 (223/291) to
98.96 (288/291), functions 100.00 (19/19) unchanged, lines 91.86 (339/369) to 100.00 (369/369).
Proved by `packages/engine/src/engine/__tests__/pdfDocumentExtractorArms.test.ts` (10 tests). Three branch arms stay
dark:

| File | Line(s) / member | Why no honest test reaches it |
| --- | --- | --- |
| `packages/engine/src/engine/primitives/pdfDocumentExtractor.ts` | 399, the false arm of `if (streamMarkerMatch)` | `streamKwIdx` comes from `body.search(/>>\s*stream\r?\n/)` and the match is then run again with the same regex on `body.slice(streamKwIdx)` from that exact index, so the second match always succeeds; the false arm is defensive only. |
| `packages/engine/src/engine/primitives/pdfDocumentExtractor.ts` | 642 and 660, the `: ''` fallback arm of `(textPage.rawText \|\| '').length >= 24` | `buildTextPageFromPlacements` returns `null` when there are no placements, and every placement comes from `pushText`, which drops empty cleaned text, so a non-null text page always carries a non-empty `rawText`; the empty-string fallback cannot fire. |

Row M5 E5 (`packages/engine/src/engine/storage/nativeBridgeStorageAdapter.ts`, 2026-12-18) left no dark statement,
branch arm, function or line. Measured with `npx vitest run packages/engine/src/engine/__tests__ --coverage
--coverage.include=packages/engine/src/engine/storage/nativeBridgeStorageAdapter.ts --coverage.reportOnFailure=true`
(16 files, 300 tests before; 17 files, 308 tests after): statements 73.41 (58/79) to 100.00 (79/79),
branches 55.38 (36/65) to 100.00 (65/65), functions 95.00 (19/20) to 100.00 (20/20), lines 84.12
(53/63) to 100.00 (63/63). Proved by
`packages/engine/src/engine/__tests__/nativeBridgeStorageAdapterRefusals.test.ts` (8 tests): an absent
`invokeStorageBridge` (unsupported, initialize refuses, reads return null or empty, delete is a quiet
no-op), a mounted bridge whose capabilities report no native bridge, refused writes and deletes with
and without a host error message, and read/list answers with bad shapes (non-JSON, JSON `null`, a
JSON string, a non-string payload, an unknown encoding, a number, a `Uint8Array`, a non-array list,
foreign key names) plus quota bytes for string, binary and missing values and prefix/reverse/offset/
limit list slices. The row's quoted 18 dark at 76.9/60.6/100 came from another tree/suite; on fresh
main the focused command measured the pair above. No unreachable arm was added to this page.

Backlog file `src/storage/sqliteRowMappers.ts` (2026-12-18, tests only) left no dark statement,
branch arm, function or line, so nothing is added here for it. Measured with
`npx vitest run src/storage/__tests__ --coverage --coverage.include=src/storage/sqliteRowMappers.ts --coverage.reportOnFailure=true`
(121 files, 1,228 tests before; 122 files, 1,258 tests after): statements 92.91 (118/127) to
100.00 (127/127), branches 70.05 (482/688) to 100.00 (688/688), functions 91.89 (34/37) to
100.00 (37/37), lines 93.49 to 100.00. Proved by
`src/storage/__tests__/sqliteRowMappersCoverage.test.ts` (30 tests).

Found by row D1 of `workorder-coverage-repo-sweep-3` (2026-12-13). That row took
`src/domain/importers/pedigreeImportEngine.ts` (then named `pedigreeImportCore.ts`; the cold-store
rename renamed the file, not the code) from 91.22/84.50/86.36/98.73 to 99.20/90.34/100/100 on its own
suites; these two statements are what is left, plus the `parseShowLine` return already listed above.

| File | Line(s) / member | Why no honest test reaches it |
| --- | --- | --- |
| `src/domain/importers/pedigreeImportEngine.ts` | 546, `if (existing.archived === undefined && meta.archived !== undefined)` | The only animals this function can match are ones it created itself, and every created animal gets `archived` set to a boolean (`resolvedArchived`), so the left half can never hold. |
| `src/domain/importers/pedigreeImportEngine.ts` | 785, `if (!inc) continue` in the conflict loop | It needs `matchedExistingByAnimalId` to name an animal that is not in `animalsById`. Both maps are written together by `resolveOrInsertAnimal`, so a caller would have to delete one entry by hand — which proves the map, not the guard. |
| `src/domain/importers/pedigreeOcrLayoutAndPreview.ts` | 748, `if (!childAnimal) continue` in the parent-link loop | Every id in `slotToAnimalId` is written in the same loop that writes `animalsById`, so the map cannot name a missing animal unless a test deletes one by hand. |
| `src/domain/importers/pedigreeOcrLayoutAndPreview.ts` | 767, `if (!inc) continue` in the conflict loop | The same shape as line 785 above, in the OCR preview builder. |
| `src/domain/importers/herdBossSecondaryAndPhotos.ts` | 641, the `|| existingSnapshot.animals.find(...)` fallback in the photo loop | A photo is queued only for an animal this run resolved, and every resolved animal is in `animalsById`; the fallback would need a queue entry written by hand. |
| `src/domain/importers/herdBossSecondaryAndPhotos.ts` | 642, `if (!ownerAnimal \|\| queuedList.length === 0) continue` | Both halves are impossible for the reason above: the queue is written only with a resolved id and a first entry. |
| `src/domain/importers/herdBossSecondaryAndPhotos.ts` | 707, `if (!incomingAnimal) continue` in the conflict loop | The same map shape as line 891 of `pedigreeImportEngine.ts`. |
| `src/domain/backupVaultMerge.ts` | 409, the collision branch that renames a packed photo path | The path always ends in the photo's own index (`01`, `02`, ...), and indices are unique inside one archive, so two photos can never compute the same path. |
| `src/domain/reportGenerators/reports/birthCalendarReports.ts` | 109, `if (b.ultrasoundResult === 'Negative' && !hasScan) return false` | `hasScan` is true whenever `ultrasoundResult` is set, so a Negative result always has a scan and the guard can never fire. It is a leftover second guard over the same test at line 108. |
| `src/hooks/workspaceStore/useBreeding.ts` | 260, the `?? 1` fallback arm on `kit._rev` in `updateBreedingOutcomeAction` | Every kit in `allKits` comes from `planLitterKitRecords` or `planLitterStillbornRecords`; both planners set `_rev: 1` for a new kit and `_rev: kitRev` (the numeric result of `nextEntityRev`) for an updated one, so `kit._rev` is always a number. All other branch arms are covered by `src/hooks/__tests__/breeding.test.ts` (H2, 2026-12-18). |
| `src/hooks/workspaceStore/useStartupHydration.ts` | 337, the default `isMounted: () => boolean = () => true` callback in private `runDeferredStartupProbes` | `runDeferredStartupProbes` is not exported and its only caller, the hook, always passes its own `isMounted` function, so the default arrow is never invoked. Covered and measured by `startupHydrationArms.test.ts` (M3 H3, 2026-12-18), which leaves only this statement and its default-arg arm dark. |
| `src/hooks/workspaceStore/useStartupHydration.ts` | 464, `if (bootStartedRef.current) return;` | The effect has an empty dependency list, so React runs it once per mount and the cleanup sets `bootStartedRef.current = false` before any remount; no public path starts the effect twice without a cleanup. The single-boot test pins one boot per mount, and `startupHydrationArms.test.ts` covers the rest of the hook. |
| `src/hooks/workspaceStore/useStartupHydration.ts` | 513, right arm of `loaded.speciesProfiles \|\| []` | The adapter and the rolling-backup loader both require `speciesProfiles` to be an array, and `evaluateSetupState` dereferences it unconditionally; a snapshot with a missing list cannot pass a valid workspace contract, so this defensive fallback is unreachable through an honest snapshot. |
| `src/hooks/workspaceStore/useStartupHydration.ts` | 549 and 556-558, the `typeof window === 'undefined'` arms for `window.location.search` and `window.location.pathname` | The hook mounts inside React in a browser or jsdom, where `window` always exists; removing it would remove the DOM that `renderHook` needs, so the no-window arm is unreachable and the app never runs this effect without a window. |
| `src/hooks/workspaceStore/useStartupHydration.ts` | 574, the final `?? null` in `(pathHintName ?? deepTarget.route?.trim() ?? null)` | `parseAppDeepLinkParams` always returns `route` as a string (empty when absent), so `deepTarget.route?.trim()` is never nullish; the final null fallback is defensive only. |

| `src/components/AnimalEditorModal.tsx` | 344, 518, 547, 785, 797, 1138 (statements) and the anonymous function at 1138 | M4 C1 (2026-12-18) leaves these six statements dark: 344 `if (!picker) return` in `openBirthDatePicker` — the date-picker input ref is attached whenever the button that calls it renders; 518 `if (!file) continue` — the list is built with `.filter(Boolean)` just above; 547 the outer `catch` of `handleSelectModalPhotos` — every fallible call inside the try is guarded or caught by the inner per-file try (the optimizer call is inside it, `validateUploadFileSize` is pure over File fields, and the rest are local state setters), so reaching this catch needs a synthetic `File`/`FileList` whose property getter throws; 785 `if (!preset) return` — the variety select lists only the species' own presets; 797 `if (!stagedPreset) return` — the Apply Preset button renders only inside the `stagedPreset &&` block that calls it; and 1138 `onOffloadRetiredAnimal ?? (() => undefined)` (and its arrow function) — the offload prompt is set only when `onOffloadRetiredAnimal` is truthy at line 983, so the fallback is never built or called. The row measured `src/components/__tests__/animalEditorModalRefusals.render.test.tsx` from 89.72/85.65/84.46/91.01 to 98.74/96.94/99.02/99.55. |
| `src/components/AnimalEditorModal.tsx` | branch-only arms at 548, 754, 1074, 1745, 1785, 1968 | 548 is the ternary fallback inside the unreachable outer catch at 547. 754 is `pair.allele1 || '_'` / `pair.allele2 || '_'`: `parseGenotypeString` only ever returns `'_'` or a real allele, never an empty string. 1074 is the `|| initialAnimal?.name || ''` fallbacks in `animalName`: `handleSubmit` stops a blank name with `missingIdentityMessage` before this call. 1745 and 1785 are the true `submitLock.isSubmitting ? 'Saving...' : ...` arms on the withdrawal-hold and over-capacity confirm buttons: each handler clears its pending-warning state before the submit lock renders, so the panel unmounts and that button never shows the saving label. 1968 is the false arm of `field instanceof HTMLInputElement`: the element with id `${baseId}-tattoo` is always the rendered tattoo input. |
##### Residual arms in row M4 C5 (2026-12-18)

Found by row M4 C5 of `workorder-coverage-repo-sweep-3` (`hubImportsPanel.states.render.test.tsx`).
The file measures 100% statements, functions and lines with no dark statement; these three branch
arms stay dark:

| File | Line(s) / member | Why no honest test reaches it |
| --- | --- | --- |
| `src/components/hub/HubImportsPanel.tsx` | 293, the `pending.mode \|\| 'replace'` fallback on a large archive restore | The only caller that sets `kind: 'archive'` passes the mode it was called with (`useHubBackupActions.ts:517`), which is always `'merge'` or `'replace'`, so the fallback cannot fire for an archive warning. |
| `src/components/hub/HubImportsPanel.tsx` | 477, the `: null` arm of the passphrase prompt updater | The input that calls it renders only while `pendingRestorePassphrasePrompt` is non-null, so `prev` is never null on an honest change event. |
| `src/components/hub/HubImportsPanel.tsx` | 734, the false arm of `typeof document !== 'undefined'` in the OCR stage callback | The panel renders in a browser or jsdom, where `document` always exists; the guard is for a host without a DOM. |

##### Row M6 F5 closed with no dark arms (2026-12-18)

Found by row M6 F5 of `workorder-coverage-repo-sweep-3` (`htmlPrintPackageArms.test.ts`).
`packages/engine/src/features/document-export/htmlPrintPackage.ts` measures 100% statements, branches, functions and
lines: measured with `npx vitest run src/features --coverage
--coverage.include=packages/engine/src/features/document-export/htmlPrintPackage.ts` (8 files, 88 tests before;
9 files, 99 after), branches 0.00 (0/17) to 100.00 (17/17), statements 0.00 (0/17) to 100.00
(17/17), functions 0.00 (0/7) to 100.00 (7/7), lines 0.00 (0/17) to 100.00 (17/17). The row's
quoted 58.8% branches came from the full suite; the focused command started at 0.00 because no
`src/features` test imported the file. No statement or branch arm stays dark, so this file adds no
row here. The fixtures that reached the arms: a title of `''` (falls back to `Printable Document`),
a whitespace-only title, subtitle and footer, no subtitle, footer or `customCss`, a landscape
orientation, a supplied `customCss`, a print bridge that accepts and one that refuses, download
dispatch in default save and share modes with UTF-8 bytes, and the feature module initialized with
no config, portrait config and landscape config. Note: the row asked for a script tag that must be
stripped; this file strips nothing from `bodyHtml` or `customCss` and only escapes the title,
subtitle and footer, and the suite proves both halves of that behavior.

##### Row M4 C8 closed with no dark arms (2026-12-18)

Found by row M4 C8 of `workorder-coverage-repo-sweep-3`
(`animalEditorGeneticsSection.states.render.test.tsx`).
`src/components/animalEditor/AnimalEditorGeneticsSection.tsx` measures 100% statements, branches,
functions and lines: 73.46 (36/49), 87.09 (54/62), 73.52 (25/34), 73.91 (34/46) to 100.00 across
all four. No statement or branch arm stays dark, so this file adds no row here. The fixtures that
reached the arms: a Guinea Pig spec with `loci: []`, a male cat with the X-linked O locus and every
allele `_`, a goat with its codominant A locus, `Xx Yy` rejected tokens, a staged preset with no
optional confirmations, a preset select change, Clear all loci, allele 2 on a non-X-linked locus,
the rufus select, both carrier comboboxes, and a test-bred clearance with no stored count.


| `src/components/LostAndFoundPage.tsx` | 227-228, `demoWipedContext` | The helper is defined but has no caller anywhere in `src/`; the page's demo union covers only `structured-data`, `offline` and `storage-stress`. It is an uncalled helper left in place, not deleted for a number (M4 C2, 2026-12-18). |
| `src/components/LostAndFoundPage.tsx` | 240, `noopAsync` | The helper has no caller anywhere in `src/`; no demo passes it to the wiped-storage dialog any more (M4 C2, 2026-12-18). |
| `src/components/LostAndFoundPage.tsx` | 259 false arm and 275, `return null` in `DemoView` | `LostAndFoundDemo` is the closed union of three values; `structured-data` and `offline` return earlier and `storage-stress` returns at 259, so the fallthrough after it cannot run (M4 C2, 2026-12-18). |
| `src/components/LostAndFoundPage.tsx` | 143, right arm of `node.textContent ?? ''` | `querySelectorAll('script')` returns Element nodes, and `Node.textContent` on an element is always a string (`null` only for a Document or DocumentType), so the empty-string fallback cannot fire (M4 C2, 2026-12-18). |

##### Residual arms in backlog `src/domain/breedingCalendar.ts` (2026-12-18)

Found while closing the coverage-backlog file `src/domain/breedingCalendar.ts` with
`src/domain/__tests__/breedingCalendarArms.test.ts` (5 tests, module not mocked, no source change).
Measured with `npx vitest run src/domain/__tests__ --coverage
--coverage.include=src/domain/breedingCalendar.ts` (249 files, 2,376 tests): statements 91.83
(281/306) to 100.00 (306/306), branches 79.00 (207/262) to 98.85 (259/262), functions 95.45 (21/22)
to 100.00 (22/22), lines 96.65 (260/269) to 100.00 (269/269). Three branch arms stay dark and are
unreachable by design:

| File | Line(s) / member | Why no honest test reaches it |
| --- | --- | --- |
| `src/domain/breedingCalendar.ts` | 178, false arm of `else if (ev.kind === 'breeding_wean')` in `summarizeCalendarMonth` | `BreedingCalendarEventKind` is the closed union of seven kinds; the six earlier arms handle the other six, so a cell event that reaches this check is always `breeding_wean`. Only an untyped value outside the union could fall through. |
| `src/domain/breedingCalendar.ts` | 516, right arms `2026` and `1` of `Number(yStr) || 2026` and `Number(mStr) || 1` in `parseMonthKey` | `todayDateIso()` formats a host `Date` into numeric year, month and day, so both numbers are always truthy on any real clock. Only an Invalid Date (or a host year of 0) would fire the fallbacks. |

##### Residual arms in row M5 E2 (2026-12-18)

Found by row M5 E2 of `workorder-coverage-repo-sweep-3` (`browserStorageAdaptersArms.test.ts`). The
file measures 99.39% statements, 98.80% branches, 100.00% functions and 99.34% lines in the row's
measured command; these two statements and their guards stay dark:

| File | Line(s) / member | Why no honest test reaches it |
| --- | --- | --- |
| `packages/engine/src/engine/storage/browserStorageAdapters.ts` | 325, `throw new Error('IndexedDB failed to initialize')` in `ensureDb` and its `if (!this.db)` arm at 324 | `ensureDb` calls `initialize()` when `this.db` is null, and `initialize()` either sets `this.db` from a successful open or throws; no public call can return from `initialize()` with `this.db` still null, so the second guard's throw cannot fire. |
| `packages/engine/src/engine/storage/browserStorageAdapters.ts` | 568, `throw new Error('OPFS root directory unavailable')` in `ensureDir` and its `if (!this.rootDir)` arm at 567 | `ensureDir` calls `initialize()` when `rootDir` is null, and `initialize()` either throws for a missing directory API or assigns the directory handle `getDirectoryHandle` resolves; an honest host cannot return from it with `rootDir` still null, so the second guard cannot fire. |

##### Row M5 E4 closed with no dark arms (2026-12-18)

Found by row M5 E4 of `workorder-coverage-repo-sweep-3`
(`packages/engine/src/engine/__tests__/lifecycleCoordinatorArms.test.ts`). The row's wording did not match the file:
`packages/engine/src/engine/storage/lifecycleCoordinator.ts` has no start or stop functions, so the requested
start-before-start, stop-before-start and pending-start-stop cases do not exist there. The suite
covers the real dark arms instead. Measured with `npx vitest run packages/engine/src/engine/__tests__ --coverage
--coverage.include=packages/engine/src/engine/storage/lifecycleCoordinator.ts --coverage.reportOnFailure=true`
(15 files, 279 tests before; 16 files, 290 tests after): statements 55.00 (55/100) to 100.00
(100/100), branches 40.38 (21/52) to 100.00 (52/52), functions 29.62 (8/27) to 100.00 (27/27),
lines 55.55 (55/99) to 100.00 (99/99). No statement or branch arm stays dark, so this file adds no
row here. The fixtures that reached the arms: a hidden and a throwing `document` re-imported at
module load, a throwing document override, a visible-to-hidden flip during `checkpointAwareStep`,
subscribers that throw on the first or a later emit, clearing an absent job, resume with and
without a handler, listeners with missing callbacks, rejected promises and synchronous throws,
throwing `abortPendingWebLocks`/`releaseOpenIdbResources`/`releaseOpenBroadcastChannels` edge calls,
a foreground transfer lease that flushes rather than releases OPFS handles, rejected and throwing
OPFS flush/release calls, repeated hidden transitions, and minor-job auto-resume with synchronous
and rejected handlers.

##### Row M7 X2 closed with no dark arms (2026-12-18)

Found by row M7 X2 of `workorder-coverage-repo-sweep-3`
(`scripts/lib/__tests__/frameworkPaths.test.ts`). Measured with `COVERAGE_AREA=scripts npx vitest
run src/domain/__tests__ scripts --coverage --coverage.reportOnFailure=true` (248 files, 2,371 tests
before; 249 files, 2,377 tests after, one unrelated failure in `alpha3ModularWiring.test.ts` on
`packages/engine/src/features/csv-importer/__tests__/csvImporterArms.test.ts`; the focused file run has 6 tests) on
`scripts/lib/framework-paths.ts`: statements 71.42 (10/14) to 100.00 (14/14), branches 44.44 (4/9)
to 100.00 (9/9), functions 50.00 (2/4) to 100.00 (4/4), lines 75.00 (9/12) to 100.00 (12/12). The
dark statements were line 34 (`frameworkRoot` with a set root) and 58-59 (the whole `isFrameworkPath`
body). No statement or branch arm stays dark, so this file adds no row here. The fixtures that
reached the arms: `FRAMEWORK_ROOT` unset, blank, `packages/engine`, `./packages/engine/` and
`  ./packages/engine  `; paths `packages/engine/src/engine/index.ts`, `src/domain/genetics.ts`, `src/engine`,
`src/engineer/index.ts` and `src\\engine\\index.ts`; `frameworkDir` with an explicit root and with
the default; and the frozen layer, directory and alias lists.

##### Residual arms in row M7 X1 (2026-12-18)

Found by row M7 X1 of `workorder-coverage-repo-sweep-3`
(`scripts/lib/__tests__/chunkBudgetDevPreview.test.ts`). Measured with `npm run coverage:scripts`
(the exact script exits 1 on the unrelated `alpha3ModularWiring.test.ts` failure, so the report used
the same shard command plus `--coverage.reportOnFailure=true`; 249 files, 2,377 tests before; 250
files, 2,391 after) on `scripts/lib/chunk-budget-dev-preview.ts`: statements 0.00 (0/51) to 98.03
(50/51), branches 0.00 (0/63) to 96.82 (61/63), functions 0.00 (0/6) to 100.00 (6/6), lines 0.00
(0/48) to 97.91 (47/48). The row's quoted 47 statements and "no test imports it" were stale: a src
suite imported the module but sat outside the scripts shard. Three arms stay dark:

| File | Line(s) / member | Why no honest test reaches it |
| --- | --- | --- |
| `scripts/lib/chunk-budget-dev-preview.ts` | 71, the `?? {}` right arm in `stable` | `stable` is called only on `keeperBefore` and `keeperAfter`, both plain spreads of a budget that already passed `isKeeperBudget` (a non-null object), so `value` is never null or undefined. |
| `scripts/lib/chunk-budget-dev-preview.ts` | 170, the true arm of `stable(keeperBefore) !== stable(keeperAfter)`, and statement 171 (the throw inside it) | The guard is belt and braces: both keeper halves come from the same budget object, and the spread adds only `devPreview`, so the two key-sorted strings always match. Only a future edit that made the spread move a keeper key could reach it. |

##### Row M7 X4 closed with one dark arm (2026-12-18)

Found by row M7 X4 of `workorder-coverage-repo-sweep-3`
(`scripts/lib/__tests__/architectureTables.test.ts`, 9 tests, both modules real). Measured with
`COVERAGE_AREA=scripts npx vitest run src/domain/__tests__ scripts --coverage
--coverage.reportOnFailure=true` (249 files, 2,377 tests before; 250 files, 2,386 tests after, one
unrelated failure in `alpha3ModularWiring.test.ts`): `scripts/lib/skip-table.ts` statements 95.83
(23/24) to 100.00 (24/24), branches 92.85 (13/14) to 100.00 (14/14), functions 100.00 (5/5)
unchanged, lines 100.00 (21/21) unchanged; `scripts/lib/module-cycles.ts` statements 98.63 (72/73)
to 100.00 (73/73), branches 95.34 (41/43) to 97.67 (42/43), functions 100.00 (8/8) unchanged, lines
100.00 (58/58) unchanged. The fixtures that reached the arms: skip-table lines that match nothing
(prose, a header row, a sizes-table row, an empty line), a digit run too large to be finite, a skip
table with no rows, a matching table, a mismatched figure and an unresolved path; and a throwaway
tree with an acyclic graph (nested directory, skipped `__tests__`/`node_modules`/`dist`, non-TS and
test files, every alias form, relative and JSON targets, a missing target, a bare package import, a
missing scan directory) plus cycles through relative, alias, index and self imports. One branch arm
stays dark:

| File | Line(s) / member | Why no honest test reaches it |
| --- | --- | --- |
| `scripts/lib/module-cycles.ts` | 112, the `?? []` right arm in `adjacency.get(node) ?? []` | `visit` is called only for files in `files` (all inserted into `adjacency`) or for a `next` that passed `adjacency.has(next)`, so `adjacency.get(node)` is always defined. |

##### Row M7 X5 closed with no dark arms (2026-12-18)

Found by row M7 X5 of `workorder-coverage-repo-sweep-3`
(`scripts/lib/__tests__/architectureScanArms.test.ts`, 3 tests, tests only). Measured with
`COVERAGE_AREA=scripts npx vitest run src/domain/__tests__ scripts --coverage
--coverage.reportOnFailure=true` (same shard as `npm run coverage:scripts`; 255 files, 2,461 tests
before; 256 files, 2,464 tests after, all passing) on `scripts/lib/architecture-scan.ts`:
statements 94.44 (17/18) to 100.00 (18/18), branches 92.85 (13/14) to 100.00 (14/14), functions
100.00 (1/1) unchanged, lines 100.00 (17/17) unchanged. The dark statement was the missing-directory
return in `walkNonTestTsFiles`; the dark branch arm was its `existsSync` false arm. No statement or
branch arm stays dark, so this file adds no row here. The fixtures that reached the arms: a path
with no modules (a README plus skipped `__tests__`, `node_modules` and `dist` folders), a module
with no index file (`widget.ts` and `nested/helper.tsx`, with a `.test.tsx` and a `.md` skipped),
and a path that does not exist. The row note that `scripts/` holds no test file is out of date:
rows X1 to X4 landed owned suites under `scripts/lib/__tests__/` earlier the same day.

##### Row M8 A4 closed with no dark arms (2026-12-18)

Found by row M8 A4 of `workorder-coverage-repo-sweep-3`
(`src/app/__tests__/pedigreePdfActionsRefusals.test.ts`, 19 tests, module real). The row's quoted
baseline of 75.0/68.1/80.0 with 7 dark statements was stale: commit `75bc2086e` added the PDF action
tests to `pedigreePdfActions.test.ts`, which already takes `src/app/pedigreePdfActions.ts` to 100%
on fresh `origin/main`. The row's "print request with no selection" shape does not exist in this
module (it takes no selection argument); the nearest real case is an empty printability issue list,
which proceeds without a dialog. Measured with `npx vitest run
src/app/__tests__/pedigreePdfActionsRefusals.test.ts --coverage
--coverage.include=src/app/pedigreePdfActions.ts --coverage.reportOnFailure=true`: before (fresh
`origin/main`, existing `pedigreePdfActions.test.ts` alone, 13 tests) statements 100.00 (28/28),
branches 100.00 (47/47), functions 100.00 (5/5), lines 100.00 (24/24); after (new suite alone, 19
tests) statements 100.00 (28/28), branches 100.00 (47/47), functions 100.00 (5/5), lines 100.00
(24/24); with both suites (32 tests) the same 100.00 across all four. The fixtures that reached the
arms: a clean pedigree with no issues; an unprintable Cyrillic name with no dialog, with a keeper
cancel and with a keeper yes; each of the four byte builders throwing; the photo, settings-logo,
explicit option-logo and hidden-logo paths on pedigree, certificate and blank pedigrees; and a pet
birth certificate with linked parents, a portrait and the empty companion-option buyer fallback. No
statement, function or branch arm stays dark, so this file adds no unreachable row here.

##### Row M8 A2 closed with three dark statements (2026-12-18)

Found by row M8 A2 of `workorder-coverage-repo-sweep-3`
(`src/app/__tests__/incomingFilePortArms.test.tsx`, 8 tests, module real). Measured with
`npx vitest run src/app/ports/__tests__/incomingFilePort.test.ts
src/app/__tests__/incomingFilePortArms.test.tsx --coverage
--coverage.include=src/app/ports/incomingFile.tsx --coverage.reportOnFailure=true` (1 file, 30 tests
before; 2 files, 38 tests after): statements 93.19 (137/147) to 97.95 (144/147), branches 87.83
(65/74) to 94.59 (70/74), functions 87.50 (35/40) to 95.00 (38/40), lines 93.84 (122/130) to 97.69
(127/130). The fixtures that reached the arms: two shared-inbox entries (one empty with no
content-type header, one JSON) sorted by name; a shared-inbox response whose `arrayBuffer()`
rejects; a native payload over the custom guard with `atob` spied; an empty native payload; a
launchQueue consumer called with no files and with an empty chosen `File`; a stubbed
`navigator.serviceWorker` receiving one message; and the web port's `readBytes`. Three statements
and two functions stay dark, and four branch arms:

| File | Line(s) / member | Why no honest test reaches it |
| --- | --- | --- |
| `src/app/ports/incomingFile.tsx` | 372-373, 383 (`useIncomingFilePort`, `IncomingFilePortProvider`) | Both helpers are module-private and have no callers or exports, so no test can reach them without changing production code. |
| `src/app/ports/incomingFile.tsx` | 176, the `if (dropped)` false arm | `dropped` is `webBacklog.shift()` inside `webBacklog.length >= WEB_BACKLOG_LIMIT`, so the shifted value is always an element. |
| `src/app/ports/incomingFile.tsx` | 314, the `if (handoff)` false arm | `handoff` is `webBacklog.shift()` inside `while (webBacklog.length > 0)`, so it is always an element. |
| `src/app/ports/incomingFile.tsx` | 373, both arms of `injected ?? getIncomingFilePort()` | The containing `useIncomingFilePort` helper is never called. |

##### Residual arms in row M7 X3 (2026-12-18)

Found by row M7 X3 of `workorder-coverage-repo-sweep-3`
(`scripts/lib/__tests__/mergeIntegrityLegs.test.ts`, 17 tests, tests only). Measured with
`COVERAGE_AREA=scripts npx vitest run src/domain/__tests__ scripts --coverage
--coverage.reportOnFailure=true --coverage.include=scripts/lib/merge-integrity.ts` (same shard as
`npm run coverage:scripts`; 250 files, 2,394 tests after, 1 unrelated failure in
`alpha3ModularWiring.test.ts`): statements 89.95 (197/219) to 98.17 (215/219), branches 68.11
(126/185) to 89.18 (165/185), functions 87.50 (42/48) to 100.00 (48/48), lines 93.88 (169/180) to
99.44 (179/180). The four dark statements stay:

| File | Line(s) / member | Why no honest test reaches it |
| --- | --- | --- |
| `scripts/lib/merge-integrity.ts` | 109, `if ((result.status ?? 1) !== 0) return []` in `deletedPaths` | Every `deletedPaths` call passes two commits read from `rev-list` and `rev-parse` in the same synchronous run; a non-zero `git diff` would mean git failed mid-audit, and no repository state makes this one diff fail alone. |
| `scripts/lib/merge-integrity.ts` | 233, `if (sideLines === null) return true` in `sideChangeCarried` | Every `rel` reaching `sideChangeCarried` came from `presentPaths(side, ...)`, which already confirmed the side has a copy of the file in the same synchronous run, so `fileLines(side, rel)` is never null. |
| `scripts/lib/merge-integrity.ts` | 268, `throw new Error(...)` in `notCarriedFrom` when `git diff` fails | The paths are placed after `--` on the command line from names git itself returned, and the commits are valid; the guard exists so an unsupported option cannot read as an empty pass, but no repository fixture makes this call fail alone. |
| `scripts/lib/merge-integrity.ts` | 334, `if (parents.length !== 2) continue` | `rev-list --merges` lists only merge commits and `rev-parse <merge>^1 <merge>^2` yields two lines for every merge commit, including an octopus merge, so the guard cannot fire. |

The 20 dark branch arms are defensive `spawnSync` fallbacks mostly (`97`, `98`, `110`, `129`,
`131`, `207`, `270`, for a null status or missing stdout/stderr), the same four guards' branch arms
(`109`, `233`, `267`/`268`, `334`), `236` (`base` null arm in `sideChangeCarried`, impossible when
`contentDrops` is non-empty because `unilateralChanges` returns empty lists without a base), and two
backlog truncation arms: `417` (more than 20 content drops, `and N more`) and `471` (more than 20
whole-tree overwrites, `and N more`). The fixtures that reached the new arms: clean two-sided merge,
existing-file resolution edit, `git merge -s ours` both ways, second-parent tree kept by
`read-tree`, conflict resolved to the second tree, merges deleting files both sides had and files
each side added, 21 dropped files, a repaired drop, a drop under an ignored prefix, a missing
`.gitattributes`, a shallow `git clone --depth 1`, an orphan-root merge with no merge base, and a
call with no ref.

##### Residual arms in row M6 F2 (2026-12-18)

Found by row M6 F2 of `workorder-coverage-repo-sweep-3`
(`packages/engine/src/features/csv-importer/__tests__/csvImporterArms.test.ts`). The row's three shapes are proved:
a duplicate header column, a row shorter than its header, and an import where every row fails
validation. Measured with `npx vitest run packages/engine/src/features/csv-importer --coverage
--coverage.include=packages/engine/src/features/csv-importer/csvImporter.ts --coverage.reportOnFailure=true`
(2 files, 17 tests before; 3 files, 39 tests after): statements 59.15 (84/142) to 99.29 (141/142),
branches 41.26 (52/126) to 98.41 (124/126), functions 53.33 (8/15) to 100.00 (15/15), lines 59.55
(81/136) to 100.00 (136/136). Two dark arms stay:

| File | Line(s) / member | Why no honest test reaches it |
| --- | --- | --- |
| `packages/engine/src/features/csv-importer/csvImporter.ts` | 222, `if (!field) continue` and its true branch arm | `headerToField` is built only from `resolveColumnMappings`, whose assigned field is either an auto-match from `aliasLookup` (built from `schema.fields`) or a valid override key checked against `validFieldKeys` (also built from `schema.fields`), so `fieldByKey.get(fieldKey)` always finds the field. |
| `packages/engine/src/features/csv-importer/csvImporter.ts` | 227, the `?? ''` right arm in `rawRow[header] ?? ''` | `parseAndValidateCsv` reads rows only from `parseCsvTable`, whose `commitRow` writes every header key into `rowObj` (an empty string for a short row), so `rawRow[header]` is always a string. |

##### Row M8 A3 closed with no dark arms (2026-12-18)

Found by row M8 A3 of `workorder-coverage-repo-sweep-3`
(`src/app/__tests__/animalCsvConfigArms.test.ts`). Measured with `npx vitest run
src/app/__tests__/animalCsvConfigArms.test.ts --coverage
--coverage.include=src/app/animalCsvConfig.ts --coverage.reportOnFailure=true` (4 tests before; 11
after): statements 63.04 (29/46) to 100.00 (46/46), branches 65.71 (46/70) to 100.00 (70/70),
functions 39.28 (11/28) to 100.00 (28/28), lines 61.36 (27/44) to 100.00 (44/44). No statement,
branch arm or function stays dark, so this file adds no row here. The fixtures that reached the
arms: a name-only row with no optional columns, a tag-only row, a Goat config with
`defaultWeightUnit: 'kg'` over explicit/blank/absent unit columns, a duplicated `Animal Name` header
with and without an override, an all-columns row plus a blank-species row, a direct
`mapRecord({ name })` call for the missing legs-count default, and an animal with distinct values
for every export column.

##### Row M5 E6 closed with no dark arms (2026-12-18)

Found by row M5 E6 of `workorder-coverage-repo-sweep-3`
(`packages/engine/src/engine/__tests__/browserProbesArms.test.ts`). Measured with `npx vitest run
packages/engine/src/engine/__tests__ --coverage --coverage.include=packages/engine/src/engine/storage/browserProbes.ts` (17 files,
316 tests before; 18 files, 334 tests after): statements 58.52 (103/176) to 100.00 (176/176),
branches 54.16 (52/96) to 100.00 (96/96), functions 58.33 (21/36) to 100.00 (36/36), lines 62.04
(103/166) to 100.00 (166/166). The row's quoted 18 dark at 89.8/81.3/86.1 came from the full
suite, which storage tests also exercise; the focused engine run started lower. No statement or
branch arm stays dark, so this file adds no row here. The fixtures that reached the arms: globals
deleted or set to `undefined` (absent), throwing getters on `localStorage`, `sessionStorage`,
`indexedDB`, `navigator`, `navigator.storage`, `navigator.locks` and `BroadcastChannel`, stores
whose `getItem`/`setItem`/`close`/constructor throws, a BroadcastChannel whose `close` throws, a
connection whose `onversionchange` read or write throws and whose prior handler throws, a
transaction whose `abort` or `addEventListener` throws and one with no `abort`, channels with a
throwing force-close, a throwing close or no close, a lease released twice, and a dumper that
resolves, rejects, throws synchronously or is unset.
##### Residual arms in row M6 F1 (2026-12-18)

Found by row M6 F1 of `workorder-coverage-repo-sweep-3` (`packages/engine/src/features/ocr-parser/__tests__/ocrTextPipelineArms.test.ts`).
The row's wording did not match the file: `packages/engine/src/features/ocr-parser/ocrTextPipeline.ts` has no page
cap and never reads `OcrWordToken.confidence`, and an empty text layer reaches no dark line. The
suite covers the real dark arms instead. Measured with `npx vitest run
packages/engine/src/features/ocr-parser/__tests__ --coverage
--coverage.include=packages/engine/src/features/ocr-parser/ocrTextPipeline.ts`: before, the folder held no test
file, so the focused command read 0.00 (0/82), 0.00 (0/51), 0.00 (0/22), 0.00 (0/72) (the existing
`src/app/__tests__/utilsFeaturesAppResiduals.test.tsx` alone read 90.24 (74/82), 64.71 (33/51),
100.00 (22/22), 95.83 (69/72) under the same include); after (1 file, 6 tests) statements 98.78
(81/82), branches 96.07 (49/51), functions 100.00 (22/22), lines 100.00 (72/72). One statement and
two branch arms stay dark:

| File | Line(s) / member | Why no honest test reaches it |
| --- | --- | --- |
| `packages/engine/src/features/ocr-parser/ocrTextPipeline.ts` | 60, `if (!zone) return true` and its true arm | The only caller is `isPointInsideZone(visualLines[i].bbox, rule.zone)` behind `rule.zone && ...`, so `zone` is always defined at the call; the guard is defensive only. |
| `packages/engine/src/features/ocr-parser/ocrTextPipeline.ts` | 167, the `?? ''` arm of `(hit[1] ?? hit[0] ?? '').trim()` | A successful `String.match` always returns an array whose index 0 is the matched string, so `hit[0]` is never nullish. |

##### Row M6 F4 closed with no dark arms (2026-12-18)

Found by row M6 F4 of `workorder-coverage-repo-sweep-3` (extended
`packages/engine/src/features/backup-vault/__tests__/portableVaultCaps.test.ts` from 6 to 13 tests; tests only, no
source change, module under test never mocked). The row's two shapes are proved: a compressed ZIP
archive without the `vault-backup.json` entry is refused with the missing-entry message (this file's
manifest analogue), and an envelope whose format is `engine-portable-vault-v2` is refused as an
unsupported/newer format (plus an envelope with no bundle). The other dark arms were the
uncompressed export return, the pre-parsed envelope object path (parse and restore), non-object
envelopes (`null`, array, string), the expected-format tag as a string and as a list, a mismatch and
a missing `appFormatTag`, and the whole `createBackupVaultFeatureModule` lifecycle. Measured with
`npx vitest run packages/engine/src/features/backup-vault --coverage
--coverage.include=packages/engine/src/features/backup-vault/portableVault.ts --coverage.reportOnFailure=true`
(1 file, 6 tests before; 1 file, 13 tests after): statements 76.92 (40/52) to 100.00 (52/52),
branches 76.19 (32/42) to 100.00 (42/42), functions 55.55 (5/9) to 100.00 (9/9), lines 76.47
(39/51) to 100.00 (51/51). No statement or branch arm stays dark, so this file adds no unreachable
row here.
##### Residual arms in row M6 F3 (2026-12-18)

Found by row M6 F3 of `workorder-coverage-repo-sweep-3`
(`packages/engine/src/features/reminders/__tests__/reminderSchedule.test.ts`, extended from 17 to 25 tests, tests
only, no source change). The row's wording partly did not match the file: this pure builder has no
target lookup, because the caller supplies the tasks and milestones. The suite covers a reminder due
exactly now, a rebuild from an empty task and milestone list, a stale snooze key whose target is
gone, an invalid snooze entry, a milestone whose anchor date no longer resolves, a non-finite
horizon or grace falling back to zero, an invalid `addReminderDaysIso` input, a snooze wake time
outside the window, and the reverse sort orders plus the distinct-key tie-break. Measured with
`npx vitest run packages/engine/src/features/reminders --coverage
--coverage.include=packages/engine/src/features/reminders/reminderSchedule.ts` (1 file, 17 tests before; 25 tests
after): statements 91.96 (103/112) to 95.53 (107/112), branches 83.48 (91/109) to 94.49 (103/109),
functions 100.00 (11/11) unchanged, lines 98.88 to 100.00. Five statements and their branch arms
stay dark, plus one branch arm at 296:

| File | Line(s) / member | Why no honest test reaches it |
| --- | --- | --- |
| `packages/engine/src/features/reminders/reminderSchedule.ts` | 136, `if (!parts) return null` in `fireInstant` and its true arm | Every caller passes either a task due date already parsed at 233 or an `addReminderDaysIso` result checked non-null at 178, so the date is always valid. |
| `packages/engine/src/features/reminders/reminderSchedule.ts` | 178, `if (!reminderDateIso) return null` in `buildCandidate` and its true arm | For lead 0 the base date was parsed at 233 or came from `addReminderDaysIso`; for lead > 0 `addReminderDaysIso` shifts a valid date by a positive integer from `uniqueLeadDays`, so it always returns a date string. |
| `packages/engine/src/features/reminders/reminderSchedule.ts` | 180, `if (!fireAtIso) return null` and its true arm | `fireInstant` returns null only for an invalid date, and line 136 is unreachable for these callers, so it always returns a string. |
| `packages/engine/src/features/reminders/reminderSchedule.ts` | 222, `if (!candidate) return` in `push` and its true arm | `buildCandidate` always returns a candidate for a valid task or milestone date, so `push` never receives null. |
| `packages/engine/src/features/reminders/reminderSchedule.ts` | 277, `if (!Number.isFinite(originalMs)) continue` and its true arm | `entry.fireAtIso` was produced by `new Date(...).toISOString()` in `fireInstant`, so `Date.parse` is always finite. |
| `packages/engine/src/features/reminders/reminderSchedule.ts` | 296, the equal-key `: 0` arm of the sort comparator | Keys are deduplicated in the `seen` set at 224 before any candidate reaches the list, so two entries with the same key never reach the comparator. |

##### Row M8 A1 closed with no dark arms (2026-12-18)

Found by row M8 A1 of `workorder-coverage-repo-sweep-3`
(`src/app/__tests__/pedigreeAppWiringRefusals.test.ts`, extended from 9 to 22 tests; tests only, no
source change, module under test never mocked). The row's three shapes are proved: an iOS bridge
with no storage port (`invokeStorageBridge` absent) leaves the ideas backing store null and makes
`createPedigreeStorageRuntime` refuse, a wiring with no bridge creates and caches the default
adapter and a storage runtime with no bridge refuses when no persistent adapter exists, and the
lazy-route update callbacks resolve when the update port answers nothing. Measured with `npx vitest
run src/app/__tests__/pedigreeAppWiringRefusals.test.ts --coverage
--coverage.include=src/app/pedigreeAppWiring.ts --coverage.reportOnFailure=true` (1 file, 9 tests
before; 22 after): statements 64.92 (87/134) to 100.00 (134/134), branches 55.38 (36/65) to 100.00
(65/65), functions 38.88 (21/54) to 100.00 (54/54), lines 64.12 (84/131) to 100.00 (131/131). No
statement or branch arm stays dark, so this file adds no unreachable row here.

##### Residual arms in row M8 A6 (2026-12-18)

Found by row M8 A6 of `workorder-coverage-repo-sweep-3`
(`src/native/__tests__/pedigreeBridgeArms.test.ts`, 22 tests, real bridge never mocked). The row's
three shapes are proved: an absent bridge and browser APIs, a native bridge method that throws an
Error and a non-Error string, and shell capabilities reported false by the adapter. Measured with
`npx vitest run src/native --coverage --coverage.include=src/native/pedigreeBridge.ts
--coverage.reportOnFailure=true` (4 files, 70 tests before; 5 files, 92 tests after): statements
92.54 (509/550) to 98.36 (541/550), branches 83.03 (372/448) to 98.21 (440/448), functions 95.29
(81/85) to 100.00 (85/85), lines 93.79 (499/532) to 98.30 (523/532). Nine statements and eight
branch arms stay dark:

| File | Line(s) / member | Why no honest test reaches it |
| --- | --- | --- |
| `src/native/pedigreeBridge.ts` | 427-428, 469-470, 672-673, 718-719, 1112-1113, 1130-1131, the `androidObj`/`iosHandler` null returns in `exportOrShareBinary`, `syncBackupSnapshotToNative` and `postControlEnvelope` | Each method first calls `getPlatform()`, which returns `android` only when `window.pedigreeNative.postMessage` is a function and `ios` only when `window.webkit.messageHandlers.pedigreeNative.postMessage` is a function. `getAndroidObject` and `getIosHandler` re-run the identical synchronous check on the same window object immediately after, so once the platform branch is taken the helper cannot return null. |
| `src/native/pedigreeBridge.ts` | 1096 false arm and 1105, the `return null` in `getIosHandler` | `getIosHandler` is private and called only inside `platform === 'ios'` branches, after the same check has already passed, so its null return cannot fire. |
| `src/native/pedigreeBridge.ts` | 911, the `catch` in `respondToNativeBack` | `dispatchBackPress` wraps every handler call in its own `try`/`catch` (including the awaited value) and records the diagnostic there, so its promise never rejects; the outer catch is a defensive fallback that no handler can reach. |
| `src/native/pedigreeBridge.ts` | 1128 false arm and 1146, the `return false` at the end of `postControlEnvelope` | Every public caller of this private helper either returns before posting on the web (`scheduleNativeReminders`, `openNativeDevPanel`, `getNativeContainerInfo`, `respondToNativeBack` check `isNativeWrapper`) or takes its own web branch (`requestPrint`, `openExternalUrl`), so the helper is never called while the platform is `web`. |

##### Residual arms in row M8 A5 (2026-12-18)

Found by row M8 A5 of `workorder-coverage-repo-sweep-3`
(`src/utils/__tests__/webFileActionsRefusals.test.ts`, 16 tests, tests only, no source change). The
row's three shapes are proved: a download the host refuses (both `URL.createObjectURL` and the anchor
click), a file name that must be sanitised before OPFS staging, and a share sheet the host does not
have (no Share API, and share without `canShare`). Also covered: the iOS share paths and
octet-stream/fallback mime, reusing an existing `File`, native save/share refusal messages, no OPFS
streaming with an explicit charset, an oversized non-Error share refusal, Mac with no touch points,
hook-configured iOS with no `navigator`, a subarray copied into a plain blob buffer, and a throwing
`execCommand`. Measured with `npx vitest run src/utils/__tests__ --coverage
--coverage.include=src/utils/webFileActions.ts --coverage.reportOnFailure=true` (19 files, 206 tests
before; 20 files, 222 tests after): statements 97.80 (267/273) to 99.63 (272/273), branches 91.81
(213/232) to 100.00 (232/232), functions 97.22 (35/36) unchanged, lines 97.70 (255/261) to 99.61
(260/261). One statement and its anonymous function stay dark:

| File | Line(s) / member | Why no honest test reaches it |
| --- | --- | --- |
| `src/utils/webFileActions.ts` | 65, the default `exportOrShareBinary` on `NOOP_WEB_EXPORT_BRIDGE`, and its anonymous function at 65 | The noop bridge's `isNativeWrapper` always answers false, so no code path that checks it can call `exportOrShareBinary`; `configureWebFileBridge` replaces the whole bridge object, and the bridge is not exported, so no caller can obtain the noop's method to call it directly. |

##### Residual arms in backlog sqliteRowWriters (2026-12-18)

Found by the backlog sweep of `src/storage/sqliteRowWriters.ts`
(`src/storage/__tests__/sqliteRowWritersCoverage.test.ts`, 31 tests, writers never mocked, real
sql.js schema). Measured over the four existing suites that import the file (4 files, 17 tests
before) and the new suite alone (1 file, 31 tests after), with
`--coverage.include=src/storage/sqliteRowWriters.ts --coverage.reportOnFailure=true`: statements
59.25 (48/81) to 98.76 (80/81), branches 39.31 (285/725) to 100.00 (725/725), functions 54.16 (13/24)
to 100.00 (24/24), lines 62.33 (48/77) to 98.70 (76/77). One statement stays dark:

| File | Line(s) / member | Why no honest test reaches it |
| --- | --- | --- |
| `src/storage/sqliteRowWriters.ts` | 104, the `catch` in private `queryExistingImageColumnValue` | Its only callers pass the fixed `feed_batches` and `ledger_entries` table names and their image columns, all present in `sqliteSchema.ts`; the try only throws when the schema is missing or the database rejects the SELECT, so an honest database with the real schema never takes it. |

##### Residual arms in backlog syncExportBuilders (2026-12-18)

Found by the backlog sweep of `src/domain/syncExportBuilders.ts`
(`src/domain/__tests__/syncExportBuildersCoverage.test.ts`, 17 tests, builders never mocked,
switches at the public option edges). Measured with
`npx vitest run src/domain/__tests__ --coverage --coverage.include=src/domain/syncExportBuilders.ts --coverage.reportOnFailure=true`
(248 files, 2,371 tests before; 249 files, 2,388 tests after): statements 98.18 (216/220) to 100.00
(220/220), branches 82.30 (535/650) to 99.69 (648/650), functions 100.00 (18/18) both ways, lines
98.54 (203/206) to 100.00 (206/206). Two branch arms stay dark:

| File | Line(s) / member | Why no honest test reaches it |
| --- | --- | --- |
| `src/domain/syncExportBuilders.ts` | 267, the `ancWool.highestIagarbScore` arm | `ancWool` comes only from `buildWoolHarvestSummaryByAnimalId`, which adds an entry only for an id that has at least one harvest and sets `harvestCount` to that count; so when `ancWool` exists `harvestCount > 0` is always true and the `highestIagarbScore` arm is never evaluated. |
| `src/domain/syncExportBuilders.ts` | 488, the `subjectHonors.gcField` true arm | `buildShowHonorParts` sets `gcField` only when `number` is truthy and `normalizedLabel !== number`, but `normalizedLabel = number || label`, so `normalizedLabel` equals `number` whenever `number` is truthy; `gcField` is always `''`. |
##### Residual arms in backlog PrintPreviewModal (2026-12-18)

Found by the backlog sweep of `src/components/PrintPreviewModal.tsx`
(`src/components/__tests__/printPreviewCoverage.render.test.tsx`, 24 tests, module never mocked,
switches at the outer edges). Measured over the six existing print-preview suites (6 files, 103
tests before) and the same command plus the new suite (7 files, 126 tests after), with
`--coverage.include=src/components/PrintPreviewModal.tsx`: statements 93.24 (400/429) to 97.66
(419/429), branches 78.01 (220/282) to 92.55 (261/282), functions 96.29 (52/54) to 98.14 (53/54),
lines 94.86 to 98.53. The remaining dark statements, branch arms and one function are:

| File | Line(s) / member | Why no honest test reaches it |
| --- | --- | --- |
| `src/components/PrintPreviewModal.tsx` | 122, the `if (settled) return` in the guard timer callback | Both attempt settlement handlers call `clearTimeout(timer)` before settling, so the timer callback never runs with `settled` true. |
| `src/components/PrintPreviewModal.tsx` | 295, 299, 302, 313, 317, 320, 324, the false arms of the sizer, iframe, viewport and zoom-label ref checks | Those refs are attached to elements rendered on every render; the effect and gesture callbacks that read them only run while mounted, so no false arm can fire. |
| `src/components/PrintPreviewModal.tsx` | 345 plus 346-348, the `if (!viewport)` guard and body in `applyZoomCentered`, and 359, the `sizerRect ?? null` arm | The gesture listeners are attached to the mounted viewport and removed on unmount; every call comes from those listeners or the toolbar while mounted, so the viewport and sizer refs are always set. |
| `src/components/PrintPreviewModal.tsx` | 410, 416, 522, 531, the missing-viewport and missing-documentElement guards | The viewport ref is set during render before effects, `measurePreviewWidth` and `handleIframeLoad` run only while mounted, and an HTML document always has `documentElement`. |
| `src/components/PrintPreviewModal.tsx` | 587, the `if (!onDownloadPdf) return` in `handleDownloadPdf` | `PreviewToolbar` renders the Save PDF button only when `onDownloadPdf` is truthy, so no UI click reaches the guard. |
| `src/components/PrintPreviewModal.tsx` | 691 and 692-693, the `printSafetyTimerRef` clear at the start of `handlePrint` | Every path that sets the safety timer also sets `cleanupPrintStageRef`, and the next `handlePrint` first calls `cleanup()`, which clears the safety timer and nulls the ref before this check. |
| `src/components/PrintPreviewModal.tsx` | 705, the `sourceDoc.styleSheets || []` fallback arm | `Document.styleSheets` always returns a `StyleSheetList`, never null or undefined. |
| `src/components/PrintPreviewModal.tsx` | 708, the false arm of `if (rules)` in the stylesheet loop | A same-origin `CSSStyleSheet` exposes a truthy `CSSRuleList` for `cssRules`; a cross-origin sheet throws on access and the surrounding `catch` handles it, so `rules` is never null here. |
| `src/components/PrintPreviewModal.tsx` | 750 and its anonymous callback, the `node.remove()` pass over forbidden tags | `stageEl.innerHTML` is always set from `sanitizePrintStageHtml`, and that sanitizer strips every tag the selector names (`script`, `iframe`, `object`, `embed`, `applet`, `base`, `meta`) before the query, so the list is always empty. |
| `src/components/PrintPreviewModal.tsx` | 838, the false arm of `cleanupPrintStageRef.current === cleanup` | `handlePrint` clears the previous cleanup through the ref before replacing it, and `cleanup` clears the ref when equal; no cleanup runs while the ref holds a different cleanup. |
| `src/components/PrintPreviewModal.tsx` | 864, the false arm of `if (printFitSheetWidth !== null)` | `printFitScale` is set below 1 only in the same block that sets `printFitSheetWidth`, so a scaled fit always has a sheet width. |
| `src/components/PrintPreviewModal.tsx` | 931, the false arm of `if (!printEventFired)` inside the print fallback timer | `beforeprint` clears the fallback timer in `onBeforePrint`, so if the timer callback runs `printEventFired` is still false. |
##### Residual arms in backlog AnimalPhotoGallery (2026-12-18)

Found by the backlog sweep of `src/components/AnimalPhotoGallery.tsx`
(`src/components/__tests__/animalPhotoGalleryBacklog.render.test.tsx`, 21 tests, the component
never mocked). Measured with
`npx vitest run src/components/__tests__ --coverage --coverage.include=src/components/AnimalPhotoGallery.tsx --coverage.reportOnFailure=true`
(234 files, 2,740 tests before; 235 files, 2,761 tests after): statements 93.05 (268/288) to 97.91
(282/288), branches 81.14 (185/228) to 92.98 (212/228), functions 96.77 (60/62) to 100.00 (62/62),
lines 93.86 (245/261) to 98.46 (257/261). Six statements and 16 branch arms stay dark:

| File | Line(s) / member | Why no honest test reaches it |
| --- | --- | --- |
| `src/components/AnimalPhotoGallery.tsx` | 238, 239-240, the duplicate/previous hydrated URL guard inside the `setHydratedUrls` updater | The hydration effect returns early when `hydratedUrlsRef.current[activePhotoId]` already holds a URL or a load for that id is in flight, and the updater writes `hydratedUrlsRef.current = next` in the same update. A photo id leaves the map only through delete or animal switch, both of which clear the stored URL before a fresh load can start, so `prev[targetId]` cannot already hold a URL when that photo's own load resolves. |
| `src/components/AnimalPhotoGallery.tsx` | 273, the `curr !== targetId` arm of `setLoadingPhotoId((curr) => (curr === targetId ? null : curr))` | Only one hydration effect is current at a time. When the active photo or animal changes, the previous effect's cleanup sets `cancelled = true`, so its `finally` skips this setter at the line 272 guard, and an unmount likewise skips it. The current effect always set `loadingPhotoId` to its own `targetId` at line 219, so `curr` is always that id. |
| `src/components/AnimalPhotoGallery.tsx` | 306, 310, 639, 650, 898, 909, the falsy arms of the `if (next)` / `if (prev)` guards after a modulo index | Each guard sits behind `photos.length > 1` (or the keyboard effect's `photos.length <= 1` early return), so `(activeIndex ± 1 + photos.length) % photos.length` always names a real photo. The guards are defensive only. |
| `src/components/AnimalPhotoGallery.tsx` | 323, the `[]` arm of `fileList ?? []` | `processFiles` is private and called only from the file input change handler and the drop handler, both of which check `files?.length` before calling, so `fileList` is always a live FileList or File array. |
| `src/components/AnimalPhotoGallery.tsx` | 397-404, the outer `catch` of `processFiles` (statements 398-400 and the ternary at 401) | The upload lock never throws by itself, and the lock callback catches its own per-file optimizer failures and add failure. The remaining calls are pure validation and local state setters; reaching this catch needs a synthetic File whose property getter throws inside the filter, like the recorded `AnimalEditorModal` outer catch. |
| `src/components/AnimalPhotoGallery.tsx` | 409, `if (!activePhoto) return;` in `commitCaptionIfChanged` | The caption input that calls it renders only inside the `activePhoto &&` block, so it exists only while a photo is present; when photos become empty React unmounts the input before a blur or Enter can reach the handler. |
| `src/components/AnimalPhotoGallery.tsx` | 526, the `'Optimizing...'` arm of `optimizeStatus || 'Optimizing...'` | `optimizeStatus` is set in the same synchronous turn as `setIsOptimizing(true)` before the first optimizer await, and cleared together with `setIsOptimizing(false)` in the inner finally or outer catch. The button therefore never renders while optimizing with an empty status. |
##### Residual arms in backlog syncAndExports (2026-12-18)

Found by the backlog sweep of `src/domain/syncAndExports.ts`
(`src/domain/__tests__/syncAndExportsBacklog.test.ts`, 8 tests, module under test never mocked).
Measured with
`npx vitest run src/domain/__tests__ --coverage --coverage.include=src/domain/syncAndExports.ts --coverage.reportOnFailure=true`
(248 files, 2,371 tests before; 249 files, 2,379 tests after): statements 91.21 (301/330) to 100.00
(330/330), branches 61.73 (263/426) to 99.29 (423/426), functions 85.29 (58/68) to 100.00 (68/68),
lines 93.47 (272/291) to 100.00 (291/291). Three branch arms stay dark:

| File | Line(s) / member | Why no honest test reaches it |
| --- | --- | --- |
| `src/domain/syncAndExports.ts` | 191, the non-string arm of `typeof prev.memoUpdatedAt === 'string' ? prev.memoUpdatedAt : ''` in `mergeWorkspaceSnapshots` | `prev` comes from `speciesByName`, which is seeded only from the local species loop at lines 162-170; that loop already normalizes every `memoUpdatedAt` to a string (`typeof sp.memoUpdatedAt === 'string' ? sp.memoUpdatedAt : ''`), so the stored value is always a string. |
| `src/domain/syncAndExports.ts` | 829, the `'null'` arm of `JSON.stringify(items[i], null, 2) ?? 'null'` in `generateWorkspaceBackupJsonChunks` | Every section item is a record object from a snapshot collection (`speciesProfiles`, `animals`, and the row collections); `JSON.stringify` on such an object always returns a string. The fallback can only run for `undefined`, a function or a symbol, which no typed snapshot collection holds. |
| `src/domain/syncAndExports.ts` | 846, the false arm of `if (buffer.length > 0)` at the end of `generateWorkspaceBackupJsonChunks` | The line just before it appends `}` to `buffer`, so its length is at least 1 at the guard; the false arm cannot run. |

##### Residual arms in backlog speciesMigration (2026-12-18)

Found by the backlog sweep of `src/domain/speciesMigration.ts`
(`src/domain/__tests__/speciesMigrationBacklog.test.ts`, 12 tests, module under test never mocked).
Measured with
`npx vitest run src/domain/__tests__ --coverage --coverage.include=src/domain/speciesMigration.ts --coverage.reportOnFailure=true`
(249 files, 2,379 tests before; 250 files, 2,391 tests after): statements 91.33 (295/323) to 99.07
(320/323), branches 78.50 (241/307) to 97.39 (299/307), functions 97.95 (48/49) to 100.00 (49/49),
lines 92.97 (278/299) to 100.00 (299/299). Three statements and eight branch arms stay dark:

| File | Line(s) / member | Why no honest test reaches it |
| --- | --- | --- |
| `src/domain/speciesMigration.ts` | 129, the false arm of `if (!directSet.has(child.id))` in `expandPedigreeFamilyInSpecies` | `directSet` holds exactly the ids in `directIds`, and `visitedDown` starts as a copy of `directIds` and only grows. A child already in `directSet` is therefore always in `visitedDown` and is skipped at line 127 before line 129 runs. |
| `src/domain/speciesMigration.ts` | 143, `if (!curr) continue;` and its true arm in the direct-ancestor walk | `upDirectQueue` starts from `directIds`, every one of which passed `byId.has(id)`, and pushes a parent only after `byId.has(parentId)`. `byId.get(...)` is always defined. |
| `src/domain/speciesMigration.ts` | 161, `if (!curr) continue;` and its true arm in the co-parent walk | `upFromAllQueue` starts from `directIds`, `descendantSet` and `directAncestorSet`, all drawn from `byId`, and pushes a parent only after `byId.has(parentId)`. `byId.get(...)` is always defined. |
| `src/domain/speciesMigration.ts` | 165, the false arm of the three `!…has(parentId)` checks in the co-parent walk | `visitedAllUp` is seeded with every id in `directIds`, `descendantSet` and `directAncestorSet`, and line 163 skips any parent already in `visitedAllUp`. A parent in any of those three sets is already visited, so line 165 is only reached when all three checks are true. |
| `src/domain/speciesMigration.ts` | 359, `if (!moved) continue;` and its true arm in the split-parent count | `actuallyMovingIds` is built from `animalsToMove`, a filter of `snapshot.animals`, and `nextAnimalById` is built from `nextAnimals`, a map of the same `snapshot.animals`. Every id in `actuallyMovingIds` has a moved entry. |
| `src/domain/speciesMigration.ts` | 372, the `?? []` fallback arm of `(snapshot.animalPhotos ?? [])` | `animalPhotos` is a required field of `WorkspaceSnapshot`; the fallback only guards a malformed snapshot that omits a required field. |
| `src/domain/speciesMigration.ts` | 588, the `?? []` fallback arm of `(snapshot.feedBatches ?? [])` | `feedBatches` is a required field of `WorkspaceSnapshot`; the fallback only guards a malformed snapshot that omits a required field. |
| `src/domain/speciesMigration.ts` | 599, the `?? []` fallback arm of `(snapshot.feedAllocations ?? [])` | `feedAllocations` is a required field of `WorkspaceSnapshot`; the fallback only guards a malformed snapshot that omits a required field. |

##### Residual arms in backlog photoHydration (2026-12-18)

Found by the backlog sweep of `src/storage/photoHydration.ts`
(`src/storage/__tests__/photoHydrationArms.test.ts`, 18 tests, module under test never mocked; the
stand-ins sit at its inputs and callbacks). Measured with `npx vitest run src/storage/__tests__
--coverage --coverage.include=src/storage/photoHydration.ts` (121 files, 1,228 tests before; 122
files, 1,245 tests after, and the same percentages on the merged landing trees at 123 files,
1,276 tests and 124 files, 1,306 tests): statements 91.26 (188/206) to 99.51 (205/206), branches
74.45 (137/184) to 98.91 (182/184), functions 94.28 (33/35) to 100.00 (35/35), lines 96.04
(170/177) to 99.43 (176/177). One statement and two branch arms stay dark:

| File | Line(s) / member | Why no honest test reaches it |
| --- | --- | --- |
| `src/storage/photoHydration.ts` | 96, the `return shares` after the water-filling `while` loop in `allocateThumbnailBudgetChars` | `capSnapshotThumbnails` calls the allocator only after `measureSnapshotThumbnailChars(snapshot) > budget`, and that total equals the sum of the allocator's `totals` input. If every active list were satisfied, the remaining budget would cover their total, which contradicts the early return; the loop always leaves through the leftover return at line 88. |
| `src/storage/photoHydration.ts` | 344, the `snapshot.feedBatches ?? []` fallback arm in `hydrateSnapshotWithPhotoDataUrls` | The same field is read two lines earlier in `(snapshot.feedBatches ?? []).length > 0`; reaching line 344 needs that check true, so `feedBatches` is defined. |
| `src/storage/photoHydration.ts` | 391, the `snapshot.ledgerEntries ?? []` fallback arm in `hydrateSnapshotWithPhotoDataUrls` | The same field is read one line earlier in `(snapshot.ledgerEntries ?? []).length > 0`; reaching line 391 needs that check true, so `ledgerEntries` is defined. |

##### Residual arms in backlog HerdOverlays (2026-12-18)

Found by the backlog sweep of `src/components/herd/HerdOverlays.tsx` (extended
`src/components/__tests__/herdOverlays.render.test.tsx`, 21 to 28 tests; module under test never
mocked; switches at the dialog stubs and the module override). Measured with `npx vitest run
src/components/__tests__ --coverage --coverage.include=src/components/herd/HerdOverlays.tsx
--coverage.reportOnFailure=true` (234 files and 2,740 tests before; 234 files and 2,747 tests after):
statements 79.06 (68/86) to 100.00 (86/86), branches 90.14 (128/142) to 95.07 (135/142),
functions 73.07 (38/52) to 100.00 (52/52), lines 78.08 to 100.00. The five `HerdModalSuspenseBoundary`
`onClose` handlers (lines 258, 315, 332, 366 and 436-439) are now covered by the error-boundary tests,
so the old residual row for lines 382-384 is removed. Seven branch arms stay dark:

| File | Line(s) / member | Why no honest test reaches it |
| --- | --- | --- |
| `src/components/herd/HerdOverlays.tsx` | 276, the `undefined` arm of `store.offloadAnimalsToColdStore ? … : undefined` | `offloadAnimalsToColdStore` is a required key of the store `HerdScreen` passes, always supplied by `useWorkspaceStore`; no honest caller can omit it. |
| `src/components/herd/HerdOverlays.tsx` | 283, the `undefined` arm of `onUpdateSettings ? … : undefined` | `onUpdateSettings` is a required prop, and `HerdScreen` always passes the bound `onUpdateSettings` action; no honest caller can omit it. |
| `src/components/herd/HerdOverlays.tsx` | 296, the `undefined` arm of `store.saveSpeciesProfile ? … : undefined` | `saveSpeciesProfile` is a required store key, always supplied by `useWorkspaceStore`; the callback arm is covered by the remember-weight-unit test. |
| `src/components/herd/HerdOverlays.tsx` | 337, the `[]` fallback arm of `store.coldStoreBundles ?? []` | `coldStoreBundles` is a required store key initialized to `[]` by `useWorkspaceStore`, so it is always an array. |
| `src/components/herd/HerdOverlays.tsx` | 343, 348, 353, the false arms of the `if (store.restoreColdStoreBundle)`, `if (store.downloadColdStoreBundle)` and `if (store.deleteColdStoreBundle)` guards | All three are required store keys and always functions from `useSyncActions`; the only production caller passes that complete store, so no honest path makes any of them falsy. |

##### Why these are kept rather than deleted

They are the "impossible state" half of each helper: if the parser, the inference rules or a call
site ever change, the guard is the thing that keeps a wrong provenance label off a breeder's screen
rather than a crash. Deleting them to raise a percentage would trade a real safety net for a number.

<a id="part-2"></a>

## Part 2 — COVERAGE_POST_SPLIT_BASELINE.md (measured 2026-12-10 at `1b8e1fee` and `5e853b24`)

SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

### Coverage after the engine split: the measured baseline

#### PART 1 — FOR HUMANS

The engine is leaving, and it takes its tests with it. This page records what coverage
actually looks like on both sides of that split, so nobody has to guess and nobody spends a
run re-measuring the same tree. There is one surprise in it: removing the engine does **not**
drop the number far, because the engine is covered about as well as the rest of the app. The
thin parts are the screens, the store hooks, the importers and the lazy route table, and those
all stay.

#### PART 2 — FOR AI / DEVELOPERS

**Measured twice on 2026-12-10**, once at `1b8e1fee` and again at `5e853b24` after the handoff
landed. Both runs produced the same figures to two decimals: 502 test files, 4,758 passing,
3 skipped, 2 failing. Statement, branch, function and line percentages in that order.

##### Whole repo and both sides of the split

| Set | Statement | Branch | Function | Lines | Statements |
| --- | --- | --- | --- | --- | --- |
| Whole repo (`src/**/*.{ts,tsx}`) | 88.49% | 77.01% | 83.55% | 90.40% | 51,199 |
| Post-split remainder | 88.6% | 77.0% | 82.8% | — | 44,221 |
| Extractable now (`src/engine`, `src/features`, `src/utils`) | 87.6% | — | — | — | 6,978 |

The remainder is `src/**` minus `packages/engine/src/engine/**`, `packages/engine/src/features/**` and `src/utils/**`; it still
contains `src/App.tsx` (50.2% statements) and `src/main.tsx` (0%, boot-locked and not testable
in place). `src/utils/` is measured whole here because the split removes only some of it; the
app-local survivors (`lazyRoute.tsx`, `es2018Shims.ts`, `webFileActions.ts`,
`webPdfActions.ts`) are 78.9%, 79.9%, 88.0% and 91.4% statements.

**Conclusion:** the split moves the global statement figure by about 0.1 point and the function
figure by about 0.75 point. It is not a cliff. The real exposure is thin per-layer margin, not a
collapsing average.

##### Per layer (whole repo, before the split)

| Layer | Statements | Branch | Function | Statements counted |
| --- | --- | --- | --- | --- |
| `src/domain/` | 92.8% | 79.1% | 92.5% | 17,581 |
| `src/storage/` | 91.0% | 77.1% | 90.9% | 6,567 |
| `src/native/` | 93.0% | 84.2% | 97.4% | 500 |
| `src/app/` | 88.2% | 75.4% | 87.9% | 821 |
| `src/hooks/` | 87.6% | 72.7% | 80.2% | 4,571 |
| `src/components/` | 83.5% | 75.4% | 77.1% | 13,737 |
| `src/sw.ts` | 98.8% | 97.4% | 100% | 83 |
| `packages/engine/src/engine/` | 88.7% | 79.0% | 92.4% | 4,714 |
| `packages/engine/src/features/` | 83.8% | 70.5% | 94.9% | 881 |
| `src/utils/` | 86.2% | 75.9% | 89.9% | 1,383 |

##### Where the dark statements actually sit (remainder folders)

| Folder | Files | Statement | Branch | Function | Dark statements |
| --- | --- | --- | --- | --- | --- |
| `src/components` root | 84 | 85.1% | 75.3% | 82.3% | 1,234 |
| `src/domain` root | 86 | 93.2% | 79.8% | 92.7% | 800 |
| `src/storage` root | 40 | 91.0% | 77.1% | 90.9% | 590 |
| `src/hooks/workspaceStore/` | 61 | 87.9% | 72.7% | 80.9% | 497 |
| `src/domain/importers/` | 18 | 87.0% | 70.5% | 89.7% | 317 |
| roots (`App.tsx`, `main.tsx`, `sw.ts`) | 3 | 55.2% | 45.3% | 39.7% | 199 |
| `src/components/routes/` | 27 | 27.4% | 25.0% | 2.1% | 151 |
| `src/components/economics/` | 6 | 55.6% | 66.0% | 50.5% | 110 |
| `src/components/herd/` | 13 | 80.2% | 77.1% | 71.2% | 93 |
| `src/components/animalEditor/` | 5 | 52.5% | 58.6% | 45.5% | 84 |
| `src/components/hub/` | 6 | 82.3% | 73.7% | 84.0% | 83 |
| `src/components/speciesDashboard/` | 20 | 66.1% | 61.2% | 58.9% | 82 |
| `src/components/settings-sync/` | 10 | 81.0% | 80.0% | 68.0% | 73 |
| `src/hooks` root | 4 | 84.3% | 71.9% | 71.1% | 71 |
| `src/app` root | 19 | 89.1% | 76.3% | 90.5% | 69 |
| `src/domain/reportGenerators/` | 13 | 91.7% | 70.1% | 91.2% | 65 |
| `src/components/external-importer/` | 9 | 87.6% | 80.1% | 84.7% | 64 |
| `src/domain/models/` | 7 | 94.1% | 88.8% | 92.7% | 59 |
| `src/components/pedigree/` | 10 | 93.2% | 82.4% | 90.7% | 54 |
| `src/components/judge/` | 11 | 71.3% | 78.0% | 71.3% | 52 |
| `src/components/feed-ledger/` | 8 | 87.3% | 76.4% | 83.9% | 50 |
| `src/components/breeding/` | 8 | 91.5% | 70.8% | 89.3% | 38 |
| `src/native/` | 1 | 93.0% | 84.2% | 97.4% | 35 |
| `src/components/client-crm/` | 12 | 88.0% | 73.6% | 89.4% | 33 |
| `src/app/ports/` | 23 | 85.2% | 70.0% | 79.3% | 28 |
| `src/components/diagnostics/` | 10 | 93.9% | 82.7% | 89.3% | 20 |
| `src/components/development/` | 11 | 87.5% | 80.9% | 88.2% | 16 |
| `src/components/facility/` | 3 | 73.8% | 73.8% | 73.7% | 16 |
| `src/domain/exporters/` | 2 | 92.0% | 64.1% | 77.3% | 14 |
| `src/domain/genetics/` | 4 | 98.7% | 89.2% | 100% | 13 |
| `src/components/importExport/` | 1 | 82.1% | 82.1% | 66.7% | 5 |
| `src/components/print-preview/` | 7 | 97.0% | 90.1% | 95.1% | 3 |
| `src/domain/pdf/` | 2 | 95.9% | 88.6% | 100% | 3 |
| `src/domain/syncOutbox/` | 3 | 99.0% | 74.6% | 100% | 3 |
| `src/domain/syncAndExports/` | 1 | 100% | 79.4% | 100% | 0 |

The per-file target lists, ordered by dark statements, were in
`docs/plans/handoff-coverage-post-split.yaml` under `targets:` at `e9745a18^` — one block per child
area, each with the full path and the statement/branch/function numbers. The file was removed with
the plan in `e9745a18`.

##### What the fresh-eyes audit corrected

1. **Scripts shard was stale.** The first draft quoted 11.97/11.68/11.52/12.35 from 2026-12-05.
   Re-measured 2026-12-10: **18.75/17.62/18.09/18.94 on 7,950 statements across 75 measured
   files**, against a 10/10/10/11 floor. `scripts/lib/extraction-packages.ts` is 0.0% of 15
   statements; `scripts/lib/merge-integrity.ts` is 74.1/53.4/61.4 with 50 dark; the rest of the
   0% scripts are CLI entry points that run on import.
2. **`src/app/ports/` was misdescribed.** It is not 20 type-only files. It is 23 files, of which
   21 are 0–9 statement re-export shims; `incomingFile.tsx` carries 147 statements at
   83.0/71.6/75.0 (25 dark) and `reminders.tsx` 15 statements at 80.0/50.0/66.7 (3 dark).
3. **Seven low-coverage components were missing** from the first draft's lists:
   `ShellModals.tsx` (35 dark, 16.7/30.8/7.4), `ColoredGenotypeDisplay.tsx` (17 dark,
   10.5/0.0/0.0), `SampleDataNotice.tsx` (17 dark), `UnifiedBackupVaultPanel.tsx` (22 dark,
   46.9% branches), `SpeciesMigrationModal.tsx` (25 dark),
   `animalEditor/AnimalEditorGeneticsSection.tsx` (47 dark, 2.1%) and
   `breeding/GeneticsBreakdownSection.tsx` (17 dark, 0%).
4. **Five domain files were missing**: `reportGenerators/reports/economicsReports.ts`
   (79.1/45.5/68.4), `reportGenerators/reportHelpers.ts`, `promptsCatalog.ts` (24 dark),
   `workspaceBackupParsing.ts` (20 dark) and `archiveInspector.ts` (19 dark, 50.0% branches).
5. **The route group was flattened.** `src/components/routes/` is 27 files (index, types, 25
   route modules) with 208 statements and 151 dark. Two statements per descriptor are covered
   (`id`, `label`); the dark remainder is the `lazyNamedRoute` wrapper and the `render`
   callbacks. A table-driven metadata suite plus a render of three representative descriptors is
   the honest gain; a loader whose body is only `import()` is unreachable by design.
6. **`geneticsEngine.ts` is a facade.** It is a 52-line re-export module (60 lines at the
   2026-12-10 measurement) with 0 statements, so its logic is measured under
   `src/domain/genetics/` (98.7% statements) and is not a target.

Unaffected by the audit: the whole-repo, per-layer, per-folder and hotspot figures all
reproduced exactly on the second run.

##### The biggest genuinely uncovered pots that stay

By uncovered statements, `src/App.tsx` first (162 dark, boot-locked — out of scope). Then:

| File | Statement | Branch | Function | Dark statements |
| --- | --- | --- | --- | --- |
| `src/components/AnimalEditorModal.tsx` | 55.0% | 59.7% | 60.5% | 144 |
| `src/components/ModuleBadgeInspector.tsx` | 64.4% | 59.3% | 68.8% | 78 |
| `src/domain/importers/pedigreeImportEngine.ts` | 77.5% | 62.4% | 83.8% | 75 |
| `src/components/economics/EconomicsModals.tsx` | 38.1% | 51.7% | 38.3% | 73 |
| `src/hooks/useWorkspaceStore.ts` | 82.6% | 68.8% | 61.9% | 59 |
| `src/domain/speciesMigration.ts` | 82.7% | 68.7% | 81.6% | 56 |
| `src/storage/webSqliteAdapter.ts` | 91.5% | 81.6% | 83.8% | 56 |
| `src/storage/localSyncFolderHandles.ts` | 89.1% | 80.6% | 86.6% | 54 |
| `src/hooks/workspaceStore/useSpeciesDataActions.ts` | 83.1% | 64.9% | 79.2% | 52 |
| `src/domain/importers/conflictResolver.ts` | 69.8% | 59.6% | 76.5% | 52 |
| `src/domain/backupArchive.ts` | 89.1% | 77.5% | 70.4% | 51 |
| `src/storage/opfsNamespaceAndCanary.ts` | 89.8% | 83.6% | 89.1% | 51 |
| `src/components/ReportsScreen.tsx` | 64.5% | 58.0% | 59.6% | 50 |
| `src/components/EconomicsLedgerScreen.tsx` | 76.8% | 63.8% | 69.4% | 47 |
| `src/storage/crashLogStore.ts` | 90.0% | 81.7% | 91.7% | 47 |
| `src/components/animalEditor/AnimalEditorGeneticsSection.tsx` | 2.1% | 0.0% | 0.0% | 47 |
| `src/storage/offThreadWorkerClient.ts` | 75.9% | 54.3% | 78.6% | 46 |
| `src/components/WipedStorageRecoveryModal.tsx` | 48.9% | 55.3% | 57.9% | 46 |
| `src/domain/models/helpers.ts` | 89.9% | 78.5% | 89.3% | 44 |
| `src/domain/pedigreeAnalytics.ts` | 88.5% | 78.2% | 94.3% | 44 |
| `src/components/SearchableParentPicker.tsx` | 61.7% | 56.5% | 63.0% | 44 |
| `src/components/SchedulerGantt.tsx` | 85.7% | 80.5% | 77.4% | 42 |
| `src/components/GrowthAndSurvivalLab.tsx` | 87.3% | 82.3% | 81.7% | 41 |
| `src/components/SpeciesDashboardScreen.tsx` | 85.8% | 67.8% | 83.1% | 40 |
| `src/components/WoolHarvestPanel.tsx` | 54.0% | 40.6% | 40.0% | 40 |
| `src/hooks/workspaceStore/useDiagnosticsMaintenance.ts` | 76.3% | 59.1% | 88.9% | 40 |
| `src/hooks/workspaceStore/useBreeding.ts` | 85.9% | 72.7% | 82.5% | 39 |
| `src/components/hub/useHubImportActions.ts` | 67.0% | 46.8% | 58.3% | 38 |
| `src/storage/deviceCapabilityDetector.ts` | 75.5% | 67.2% | 72.7% | 38 |
| `src/components/pedigree/usePedigreeScreenBindings.tsx` | 94.2% | 81.3% | 96.6% | 37 |
| `src/components/HerdScreen.tsx` | 90.9% | 81.0% | 90.6% | 36 |
| `src/components/ShellModals.tsx` | 16.7% | 30.8% | 7.4% | 35 |
| `src/native/pedigreeBridge.ts` | 93.0% | 84.2% | 97.4% | 35 |

##### Known non-targets, and why measuring them would waste a run

- **0-statement files.** `src/app/ports/*.ts` (21 of 23), `src/components/*/Types`-style shims,
  `src/domain/syncOutbox/conflictTypes.ts`, `src/domain/geneticsEngine.ts` and
  `src/storage/backgroundFreezeCoordinator.ts` measure 0 statements because they are type-only
  re-exports. They cannot gain coverage. Record the reason; do not write a test.
- **Boot-locked files.** `src/main.tsx`, `src/App.tsx` and `index.html` are SHA-256 locked in
  `src/domain/bootEntryLocks.ts`. They stay dark by design.
- **`android-wrapper/`.** Kotlin, checked by `verify:android`, not by Vitest coverage.
- **CLI scripts.** A `scripts/*.ts` entry point runs its work on import, so testing it would mean
  a refactor. Only `scripts/lib/**` pure modules are fair game.

##### Suite health at this measurement

`src/storage/__tests__/webSqliteAdapterResiduals.test.ts` failed 2 of its tests on this tip
(the `engineName` label and a `ghost` key in the ancestor map). Both failures came from the
same drift: the "JSON-only" boot now gets an ephemeral `sql.js` session, so the adapter takes
its SQL branch. `handoff-coverage-post-split` C1 fixed those assertions before any coverage
row started, because a red suite blocks `verify:coverage` and CI.

C1 landed that fix. A third assertion in the same suite had the same drift
(`exportRawSqliteBytes()` now returns SQLite bytes for the ephemeral session instead of
`null`). The C1 run also found one unrelated red test that had reached `main` since this
measurement: `packages/engine/src/features/backup-vault/__tests__/portableVaultCaps.test.ts` expected the
per-file limit message for an archive declaring 2 GiB, but fflate refuses a declared size over
1032 times the compressed data as corrupt before the filter runs. Its hostile archive now
carries 2 MiB of stored bytes, so the per-file guard fires again and the assertion keeps its
meaning.

Suite health after C1, measured on `ae54202f`: 502 test files, 501 passed and 1 skipped,
4,762 passing / 3 skipped / 0 failing; statements 88.50%, branches 77.02%, functions 83.55%,
lines 90.41% (report `.cov-c1/coverage-final.json`). The per-layer figures above are from the
pre-C1 tip and did not move outside rounding.

#### The components child, closed 2026-12-10

`handoff-coverage-components` closed all eight of its ordered rows and was then deleted, as the plan
lifecycle requires. Its numbers are kept here. Each pair was printed by the row's own suite, run as
`npx vitest run <suite> --coverage --coverage.include=<file>`, so a figure is comparable only with
its own row, not with the whole-repo table above.

| File | Before (st/branch/fn/lines) | After (st/branch/fn/lines) |
| --- | --- | --- |
| `src/components/AnimalEditorModal.tsx` | 54.68 / 58.52 / 60.52 / 56.18 | 69.37 / 74.70 / 64.47 / 71.90 |
| `src/components/ModuleBadgeInspector.tsx` | 43.37 / 37.03 / 37.50 / 47.17 | 79.45 / 75.55 / 75.00 / 84.61 |
| `src/components/ReportsScreen.tsx` | 64.53 / 58.02 / 59.61 / 67.96 | 83.68 / 69.75 / 84.61 / 89.06 |
| `src/components/EconomicsLedgerScreen.tsx` | 76.35 / 60.73 / 69.44 / 76.28 | 87.68 / 63.80 / 77.77 / 88.14 |
| `src/components/WipedStorageRecoveryModal.tsx` | 48.88 / 55.33 / 57.89 / 50.00 | 76.66 / 76.69 / 84.21 / 79.06 |
| `src/components/SearchableParentPicker.tsx` | 46.08 / 43.51 / 37.03 / 46.66 | 69.56 / 74.80 / 55.55 / 69.52 |
| `src/components/SchedulerGantt.tsx` | 64.62 / 70.45 / 61.90 / 66.18 | 66.66 / 70.45 / 69.04 / 67.63 |
| `src/components/GrowthAndSurvivalLab.tsx` | 87.30 / 82.33 / 81.66 / 87.58 | 88.54 / 82.96 / 83.33 / 88.96 |

Every addition extends a suite that already existed under `src/components/__tests__/`; no existing
assertion was weakened, skipped or deleted, and no threshold, exclude or include list moved.

Three paths stay dark, each with its reason. The wiped-storage dialog's oversize refusal needs a File
past 250 MiB, which a unit test cannot hold, and `validateUploadFileSize` has its own suite. The
Gantt's WebRTC pairing branches need a real `RTCPeerConnection`, which jsdom cannot open. The rest of
`src/components`, including the routes table and the panels block, is the backlog of the successor
child `handoff-coverage-components-2`.

#### The store-hooks child, closed 2026-12-10

`handoff-coverage-store-hooks` (parent row C3) closed all eight of its ordered rows and was then
deleted, as the plan lifecycle requires. Each pair was printed by the row's own suite under
`src/hooks/__tests__/`, with `--coverage.include=<file>`, so a figure compares only with its row.

| File | Before (st/branch/fn/lines) | After (st/branch/fn/lines) |
| --- | --- | --- |
| `src/hooks/useWorkspaceStore.ts` | 52.80 / 29.16 / 36.50 / 53.86 | 62.83 / 43.05 / 41.26 / 64.08 |
| `workspaceStore/useSpeciesDataActions.ts` | 77.20 / 62.89 / 77.92 / 80.63 | 86.31 / 77.31 / 90.90 / 87.67 |
| `workspaceStore/useDiagnosticsMaintenance.ts` | 42.01 / 42.05 / 48.15 / 42.76 | 67.45 / 64.77 / 74.07 / 69.81 |
| `workspaceStore/useBreeding.ts` | 73.29 / 56.19 / 72.50 / 73.80 | 79.42 / 62.88 / 77.50 / 79.76 |
| `workspaceStore/speciesSelectors.ts` | 41.35 / 23.20 / 20.22 / 38.01 | 88.72 / 44.00 / 91.01 / 89.25 |
| `workspaceStore/useAnimalsCrud.ts` | 74.03 / 58.82 / 59.09 / 77.69 | 84.41 / 70.58 / 63.63 / 88.48 |
| `workspaceStore/useSpeciesProfileActions.ts` | 62.69 / 48.41 / 18.52 / 62.12 | 95.52 / 80.95 / 92.59 / 95.45 |
| `workspaceStore/usePedigreeLookup.ts` | 57.52 / 51.19 / 63.64 / 60.00 | 81.41 / 77.38 / 63.63 / 85.26 |

Every addition extends a suite that already existed; no existing assertion was weakened, skipped or
deleted, and no threshold, exclude or include list moved. `workspaceStore/collectionActionDeps.ts`
is type-only with zero statements and stays a recorded non-target.

Dark paths that stay, with the reason: the persistence-failure notices and the outbox in
`useWorkspaceStore` need a failing adapter the suite does not build; the species ZIP export in
`useSpeciesDataActions` needs an OPFS temp file from a worker; the repair-applied branch in
`useDiagnosticsMaintenance` needs a snapshot with a structural defect and its re-optimize loop needs
a canvas decoder; the calendar export in `useBreeding` needs a delivery mode and an offline server;
the concurrent-edit merge in `useAnimalsCrud` needs two revisions of one row; and the hook wrappers
of the profile, selector and pedigree slices are not entered by a direct action call.

#### The second store-hooks child, closed 2026-12-10

`workorder-coverage-store-hooks-2` closed all eight of its ordered rows and was then deleted, as the
plan lifecycle requires. Each row added one new suite under `src/hooks/__tests__/` and edited no hook
source. Unlike the per-row pairs above, both figures here are whole-suite runs, so a pair compares
with itself and also with the area total. The before run is `57be6374` (527 files, 5,159 tests); the
after run is the same command on the row-complete tree (535 files, 5,298 tests, all green).

| File | Before (st/branch/fn) | After (st/branch/fn) | New suite |
| --- | --- | --- | --- |
| `src/hooks/useWorkspaceStore.ts` | 84.07 / 70.83 / 61.90 | 87.32 / 75.69 / 69.84 | `workspaceStoreFacadeResiduals.test.tsx` |
| `workspaceStore/useDiagnosticsMaintenance.ts` | 78.70 / 68.18 / 96.30 | 99.41 / 89.77 / 100.00 | `diagnosticsMaintenanceResiduals.test.ts` |
| `workspaceStore/useSpeciesDataActions.ts` | 91.21 / 78.35 / 90.91 | 98.05 / 90.72 / 98.70 | `speciesDataActionsResiduals.test.ts` |
| `workspaceStore/useBreeding.ts` | 91.70 / 77.32 / 87.50 | 100.00 / 86.08 / 100.00 | `breedingResiduals.test.ts` |
| `workspaceStore/useBackupExports.ts` | 64.15 / 53.33 / 57.14 | 92.45 / 84.44 / 100.00 | `backupExportsResiduals.test.ts` |
| `workspaceStore/useTaskCalendarActions.ts` | 89.50 / 75.95 / 91.43 | 96.13 / 88.61 / 97.14 | `taskCalendarActionsResiduals.test.ts` |
| `workspaceStore/useSnapshotReload.ts` | 76.62 / 65.38 / 76.00 | 98.70 / 96.15 / 96.00 | `snapshotReloadResiduals.test.ts` |
| `workspaceStore/useAnimalsCrud.ts` | 88.31 / 71.18 / 72.73 | 96.10 / 85.29 / 81.82 | `animalsCrudResiduals.test.ts` |

`src/hooks` as a whole moved from 90.05 / 77.15 / 85.00 to 93.26 / 81.08 / 87.95, and its dark
statements fell from 455 to 308. The repo moved from 90.42 / 78.97 / 86.80 / 92.27 to
90.70 / 79.20 / 87.09 / 92.52. The hooks floor (89/76/84/89) already holds the gain with 4.26 points
of statement headroom, so no ratchet was part of this child.

No existing assertion was weakened, skipped or deleted, and no threshold, exclude or include list
moved. The eight new suites ran 139 tests in total. Dark arms that stay are recorded in
`docs/agent/rules/COVERAGE.md` under the second store-hooks child. The rest of `src/hooks` was
framed as the successor `workorder-coverage-store-hooks-3`, not scope here. Re-measured on
2026-12-11 at `3fb45bc9` before that child was written: 51 files still hold a dark statement, 308
dark in total (not the eleven files guessed here), so the child groups them into eight rows.

#### The third store-hooks child, closed 2026-12-11

`workorder-coverage-store-hooks-3` closed all eight of its ordered rows and was then deleted, as the
plan lifecycle requires. Both figures in every pair come from one whole-suite run with the JSON
reporter: the before run at `3e555ce6` (535 files, 5,300 tests, all green) and the after run on the
row-complete tree (543 files, 5,483 tests, all green). A pair therefore compares with itself and with
the area total; it is not comparable with the per-suite pairs in the older sections.

The eight rows added one new suite each under `src/hooks/__tests__/` and edited no hook source: 
`workspaceStoreFacadeResiduals2.test.tsx` (12 tests), `careAndBreedingWritesResiduals.test.ts` (31),
`entityAdaptersAndPhotoResiduals.test.ts` (42), `speciesSelectorsAndOrderingResiduals.test.ts` (29),
`pedigreeAndCollectionResiduals.test.ts` (18), `syncActionsResiduals.test.ts` (19),
`backupTransfersResiduals.test.ts` (13) and `startupAndShellResiduals.test.ts` (19) — 183 tests in total.
The startup/shell suite took a second pass the same day, which is why it carries four tests more than the
first closing run and why three of the row S8 figures below are better than that run measured.

| File | Before (st / branch / fn) | After (st / branch / fn) | Dark |
| --- | --- | --- | --- |
| `src/hooks/useWorkspaceStore.ts` | 87.32 / 75.69 / 69.84 | 93.81 / 85.42 / 76.19 | 43 → 21 |
| `useCareLogActions.ts` | 79.27 / 67.57 / 92.86 | 100.00 / 89.19 / 100.00 | 17 → 0 |
| `useBreedingAndTasks.ts` | 82.26 / 85.11 / 54.55 | 98.39 / 89.36 / 95.45 | 11 → 1 |
| `useShowAndFeedActions.ts` | 96.62 / 74.22 / 98.11 | 99.32 / 79.69 / 100.00 | 5 → 1 |
| `useReservationSale.ts` | 96.00 / 74.42 / 85.71 | 100.00 / 79.07 / 100.00 | 2 → 0 |
| `useAlertDismissals.ts` | 85.42 / 78.57 / 80.00 | 95.83 / 92.86 / 100.00 | 7 → 2 |
| `collectionLogActions.ts` | 84.21 / 60.00 / 78.57 | 100.00 / 80.00 / 100.00 | 6 → 0 |
| `useEntityAdapters.ts` | 87.39 / 88.10 / 70.00 | 97.48 / 100.00 / 92.50 | 15 → 3 |
| `usePhotoCache.ts` | 88.66 / 87.04 / 77.78 | 96.91 / 94.44 / 100.00 | 11 → 3 |
| `usePhotoMutations.ts` | 92.86 / 70.00 / 84.00 | 100.00 / 85.00 / 100.00 | 7 → 0 |
| `useOpfsVaultActions.ts` | 90.16 / 88.24 / 70.00 | 100.00 / 88.24 / 100.00 | 6 → 0 |
| `useOpfsColdOffload.ts` | 95.24 / 95.83 / 87.50 | 97.62 / 95.83 / 100.00 | 2 → 1 |
| `speciesSelectors.ts` | 89.47 / 46.40 / 91.01 | 100.00 / 76.00 / 100.00 | 14 → 0 |
| `useSpeciesOrdering.ts` | 85.37 / 75.00 / 72.22 | 100.00 / 100.00 / 100.00 | 12 → 0 |
| `useSpeciesProfileWrites.ts` | 91.86 / 76.32 / 85.71 | 100.00 / 89.47 / 100.00 | 7 → 0 |
| `useSpeciesBackupAndMigration.ts` | 92.59 / 84.00 / 90.00 | 100.00 / 100.00 / 100.00 | 4 → 0 |
| `useSpeciesProfileActions.ts` | 98.51 / 80.95 / 96.30 | 100.00 / 87.30 / 100.00 | 1 → 0 |
| `usePedigreeLookup.ts` | 88.50 / 83.33 / 90.91 | 97.35 / 90.48 / 100.00 | 13 → 3 |
| `collectionJudgeNotebookActions.ts` | 84.21 / 60.00 / 78.57 | 100.00 / 80.00 / 100.00 | 6 → 0 |
| `collectionClientRegisterActions.ts` | 94.52 / 84.83 / 91.18 | 100.00 / 88.28 / 100.00 | 4 → 0 |
| `collectionFinanceActions.ts` | 90.70 / 85.90 / 86.21 | 100.00 / 88.46 / 100.00 | 4 → 0 |
| `collectionBackupImportActions.ts` | 96.43 / 65.00 / 100.00 | 100.00 / 70.00 / 100.00 | 2 → 0 |
| `useSyncActions.ts` | 95.04 / 75.83 / 89.19 | 98.76 / 85.83 / 97.30 | 12 → 3 |
| `useSyncConflictResolution.ts` | 91.43 / 87.88 / 85.71 | 97.14 / 90.91 / 100.00 | 6 → 2 |
| `useSyncOutbox.ts` | 92.31 / 84.38 / 90.91 | 100.00 / 90.63 / 100.00 | 4 → 0 |
| `useCloudSyncActions.ts` | 87.50 / 87.50 / 63.64 | 100.00 / 87.50 / 100.00 | 4 → 0 |
| `useSyncConflictDismissal.ts` | 93.75 / 100.00 / 88.89 | 100.00 / 100.00 / 100.00 | 1 → 0 |
| `syncConflictSlice.tsx` | 91.67 / 50.00 / 100.00 | 100.00 / 100.00 / 100.00 | 1 → 0 |
| `syncStateSlice.tsx` | 90.91 / 85.71 / 100.00 | 100.00 / 100.00 / 100.00 | 1 → 0 |
| `vaultSlice.tsx` | 87.50 / 50.00 / 100.00 | 100.00 / 100.00 / 100.00 | 1 → 0 |
| `useStorageStatus.ts` | 93.33 / 70.00 / 77.78 | 100.00 / 70.00 / 100.00 | 2 → 0 |
| `useBackupFileTransfers.ts` | 90.74 / 75.93 / 85.00 | 100.00 / 90.74 / 100.00 | 10 → 0 |
| `backupImportController.ts` | 88.37 / 71.43 / 71.43 | 100.00 / 100.00 / 100.00 | 5 → 0 |
| `useBackupExports.ts` | 92.45 / 84.44 / 100.00 | 100.00 / 88.89 / 100.00 | 4 → 0 |
| `useBackupReminderActions.ts` | 90.48 / 83.33 / 71.43 | 100.00 / 100.00 / 100.00 | 2 → 0 |
| `useRollingBackupActions.ts` | 89.47 / 75.00 / 80.00 | 100.00 / 75.00 / 100.00 | 2 → 0 |
| `backupReminder.ts` | 95.83 / 100.00 / 100.00 | 100.00 / 100.00 / 100.00 | 1 → 0 |
| `storePorts.ts` | 95.45 / 86.36 / 90.00 | 100.00 / 95.45 / 100.00 | 1 → 0 |
| `useStartupHydration.ts` | 95.51 / 84.38 / 90.48 | 95.51 / 84.38 / 90.48 | 8 → 8 |
| `useLastRouteMemory.ts` | 80.56 / 81.82 / 100.00 | 91.67 / 90.91 / 100.00 | 7 → 3 |
| `useIdleMaintenance.ts` | 91.43 / 81.16 / 100.00 | 91.43 / 81.16 / 100.00 | 6 → 6 |
| `useKeyboardInset.ts` | 91.67 / 77.78 / 100.00 | 95.83 / 88.89 / 100.00 | 4 → 2 |
| `useRouteChrome.ts` | 96.43 / 80.00 / 100.00 | 96.43 / 80.00 / 100.00 | 1 → 1 |
| `useWorkspaceShellEffects.ts` | 95.16 / 83.87 / 94.12 | 95.16 / 87.10 / 94.12 | 3 → 3 |
| `useTaskCalendarActions.ts` | 96.13 / 88.61 / 97.14 | 96.13 / 88.61 / 97.14 | 7 → 7 |
| `useAnimalsCrud.ts` | 96.10 / 85.29 / 81.82 | 96.75 / 85.88 / 81.82 | 6 → 5 |
| `useSpeciesDataActions.ts` | 98.05 / 90.72 / 98.70 | 98.37 / 90.72 / 100.00 | 6 → 5 |
| `useDiagnosticsMaintenance.ts` | 99.41 / 89.77 / 100.00 | 100.00 / 90.91 / 100.00 | 1 → 0 |
| `useSnapshotReload.ts` | 98.70 / 96.15 / 96.00 | 98.70 / 100.00 / 96.00 | 1 → 1 |
| `useSettingsActions.ts` | 97.67 / 87.50 / 100.00 | 100.00 / 93.75 / 100.00 | 1 → 0 |
| `useCollectionActions.ts` | 90.00 / — / 50.00 | 90.00 / — / 50.00 | 1 → 1 |

`src/hooks` as a whole moved from 93.26 / 81.08 / 87.95 to 98.21 / 87.50 / 97.23, and its dark
statements fell from 308 to 82. The repo moved from 90.70 / 79.20 / 87.09 / 92.53 to 91.14 / 79.57 /
88.03 / 92.90. The hooks floor (89/76/84/89) already holds the gain with nine points of statement
headroom, so no ratchet was part of this child.

No existing assertion was weakened, skipped or deleted, and no threshold, exclude or include list moved.
The 82 statements still dark are ordinary backlog, concentrated in the row S8 files (startup hydration,
idle maintenance, task/calendar and shell effects), whose suite took the cheap and honest arms first;
the arms that no honest caller can take are recorded in `docs/agent/rules/COVERAGE.md` under the
third store-hooks child.

#### The second repo-wide sweep child, closed 2026-12-11

`workorder-coverage-repo-sweep-2` closed all eight of its ordered rows and was then deleted, as the
plan lifecycle requires. It took the next-largest dark cluster in every area. Each row added one new
suite and edited no source file. Both figures in every pair come from one whole-suite run with the JSON
reporter: the before run at `b9832f69` (551 files, 5,971 tests, all green) and the after run on the
row-complete tree (559 files, 6,259 tests, all green). The eight suites run 382 tests in total; rows D2 and D3 took five later extensions, so their figures below
are from the finished suites.

| Row | New suite | Tests | Dark statements |
| --- | --- | --- | --- |
| D1 | `componentsModalBacklogResiduals.test.tsx` | 31 | 176 -> 113 |
| D2 | `componentsScreenPanelsResiduals.test.tsx` | 66 | 162 -> 88 |
| D3 | `componentsBindingBacklogResiduals.test.tsx` | 77 | 159 -> 63 |
| D4 | `domainImporterBacklogResiduals.test.ts` | 31 | 191 -> 144 |
| D5 | `domainEngineBacklogResiduals.test.ts` | 42 | 168 -> 93 |
| D6 | `storageBacklogResiduals2.test.ts` | 29 | 171 -> 152 |
| D7 | `engineBacklogResiduals2.test.ts` | 75 | 165 -> 112 |
| D8 | `utilsFeaturesAppResiduals.test.tsx` | 31 | 191 -> 132 |

Per-file pairs (statements / branches / functions, then dark statements):

##### Row D1

| File | Before (st / branch / fn) | After (st / branch / fn) | Dark |
| --- | --- | --- | --- |
| `components/AnimalEditorModal.tsx` | 88.13 / 85.59 / 81.58 | 88.13 / 85.59 / 81.58 | 38 -> 38 |
| `components/SpeciesMigrationModal.tsx` | 75.00 / 70.92 / 60.61 | 94.00 / 83.69 / 93.94 | 25 -> 6 |
| `components/judge/JudgeAssignmentModal.tsx` | 59.68 / 41.67 / 61.67 | 69.35 / 75.00 / 68.33 | 25 -> 19 |
| `components/SearchableParentPicker.tsx` | 80.00 / 80.15 / 74.07 | 87.83 / 83.97 / 81.48 | 23 -> 14 |
| `components/PrintPreviewModal.tsx` | 92.79 / 74.48 / 97.30 | 92.79 / 74.48 / 97.30 | 22 -> 22 |
| `components/UnifiedBackupVaultPanel.tsx` | 72.15 / 46.91 / 68.00 | 96.20 / 82.72 / 88.00 | 22 -> 3 |
| `components/WipedStorageRecoveryModal.tsx` | 76.67 / 76.70 / 84.21 | 87.78 / 83.50 / 89.47 | 21 -> 11 |

##### Row D2

| File | Before (st / branch / fn) | After (st / branch / fn) | Dark |
| --- | --- | --- | --- |
| `components/AnimalPhotoGallery.tsx` | 92.02 / 82.35 / 92.86 | 92.02 / 82.35 / 92.86 | 19 -> 19 |
| `components/PairingComparisonMatrix.tsx` | 94.97 / 80.77 / 96.77 | 94.97 / 80.77 / 96.77 | 8 -> 8 |
| `components/DevelopmentScreen.tsx` | 92.34 / 65.18 / 93.75 | 93.62 / 67.86 / 93.75 | 18 -> 15 |
| `components/SpeciesDashboardScreen.tsx` | 93.62 / 84.97 / 84.75 | 93.97 / 84.97 / 86.44 | 18 -> 17 |
| `components/SpeciesHubBlocks.tsx` | 81.63 / 85.86 / 73.58 | 87.76 / 87.88 / 81.13 | 18 -> 12 |
| `components/external-importer/PlatformSpeciesSelector.tsx` | 82.35 / 85.45 / 70.00 | 82.35 / 85.45 / 70.00 | 12 -> 12 |
| `components/speciesDashboard/SpeciesShowResultsEditor.tsx` | 80.56 / 76.27 / 75.00 | 80.56 / 76.27 / 75.00 | 7 -> 7 |
| `components/ModuleBadgeInspector.tsx` | 92.24 / 82.22 / 89.58 | 92.24 / 82.22 / 89.58 | 17 -> 17 |
| `components/SampleDataNotice.tsx` | 92.86 / 89.47 / 90.91 | 92.86 / 89.47 / 90.91 | 3 -> 3 |

##### Row D3

| File | Before (st / branch / fn) | After (st / branch / fn) | Dark |
| --- | --- | --- | --- |
| `components/pedigree/usePedigreeScreenBindings.tsx` | 95.53 / 86.27 / 97.78 | 95.53 / 86.27 / 97.78 | 31 -> 31 |
| `components/external-importer/useExternalImporterBindings.tsx` | 91.69 / 77.96 / 91.53 | 92.92 / 79.57 / 93.22 | 27 -> 23 |
| `components/breeding/useBreedingBindings.tsx` | 94.39 / 83.98 / 98.08 | 97.19 / 87.50 / 100.00 | 16 -> 8 |
| `components/hub/useHubImportActions.ts` | 87.83 / 67.89 / 66.67 | 88.70 / 68.81 / 66.67 | 14 -> 13 |
| `components/hub/useHubBackupActions.ts` | 95.24 / 80.52 / 100.00 | 95.63 / 81.17 / 100.00 | 12 -> 11 |
| `components/breeding/GeneticsBreakdownSection.tsx` | 11.76 / 5.68 / 7.69 | 11.76 / 5.68 / 7.69 | 15 -> 15 |
| `components/speciesDashboard/SpeciesPulseStrip.tsx` | 28.57 / 64.86 / 28.57 | 28.57 / 64.86 / 28.57 | 15 -> 15 |
| `components/settings-sync/CalendarSection.tsx` | 71.43 / 75.68 / 67.74 | 76.19 / 78.38 / 74.19 | 12 -> 10 |
| `components/settings-sync/useSettingsSyncBindings.tsx` | 98.28 / 92.20 / 95.35 | 98.28 / 92.20 / 95.35 | 4 -> 4 |

##### Row D4

| File | Before (st / branch / fn) | After (st / branch / fn) | Dark |
| --- | --- | --- | --- |
| `domain/importers/pedigreeImportEngine.ts` | 90.71 / 80.24 / 86.05 | 91.26 / 83.10 / 86.05 | 34 -> 32 |
| `domain/importers/pedigreeOcrLayoutAndPreview.ts` | 91.89 / 71.53 / 100.00 | 92.12 / 71.88 / 100.00 | 34 -> 33 |
| `domain/importers/herdBossRunState.ts` | 84.97 / 73.15 / 73.08 | 88.08 / 81.48 / 76.92 | 29 -> 23 |
| `domain/importers/herdBossSecondaryAndPhotos.ts` | 89.41 / 63.06 / 77.78 | 91.95 / 70.27 / 77.78 | 25 -> 19 |
| `domain/importers/evansPedigreeImporter.ts` (historical; removed in `2782073b4`) | 90.13 / 76.00 / 81.82 | 90.13 / 76.00 / 81.82 | 23 -> 23 |
| `domain/importers/herdBossTables.ts` | 86.71 / 67.09 / 100.00 | 98.27 / 79.75 / 100.00 | 23 -> 3 |
| `domain/importers/pedigreeOcrParser.ts` | 88.14 / 77.08 / 100.00 | 94.33 / 81.77 / 100.00 | 23 -> 11 |

##### Row D5

| File | Before (st / branch / fn) | After (st / branch / fn) | Dark |
| --- | --- | --- | --- |
| `domain/models/helpers.ts` | 94.01 / 82.67 / 94.17 | 98.00 / 87.85 / 94.17 | 27 -> 9 |
| `domain/healthReference.ts` | 90.48 / 83.99 / 100.00 | 94.87 / 89.68 / 100.00 | 26 -> 14 |
| `domain/dataHealthCheck.ts` | 94.52 / 75.80 / 87.93 | 98.03 / 78.77 / 98.28 | 25 -> 9 |
| `domain/cloudAppFolderSync.ts` | 87.50 / 77.93 / 100.00 | 93.23 / 84.68 / 100.00 | 24 -> 13 |
| `domain/promptsCatalog.ts` | 84.21 / 81.82 / 92.00 | 93.42 / 90.91 / 100.00 | 24 -> 10 |
| `domain/backupVaultMerge.ts` | 92.86 / 67.90 / 97.22 | 94.16 / 69.74 / 97.22 | 22 -> 18 |
| `domain/backupArchive.ts` | 95.73 / 78.96 / 100.00 | 95.73 / 78.96 / 100.00 | 20 -> 20 |

##### Row D6

| File | Before (st / branch / fn) | After (st / branch / fn) | Dark |
| --- | --- | --- | --- |
| `storage/localSyncFolderHandles.ts` | 89.68 / 81.77 / 86.59 | 93.52 / 84.90 / 90.24 | 51 -> 32 |
| `storage/opfsNamespaceAndCanary.ts` | 90.62 / 84.78 / 89.06 | 90.62 / 84.78 / 89.06 | 47 -> 47 |
| `storage/webSqliteAdapter.ts` | 94.36 / 83.15 / 85.14 | 94.36 / 83.15 / 85.14 | 37 -> 37 |
| `storage/deviceCapabilityDetector.ts` | 76.77 / 75.91 / 72.73 | 76.77 / 76.64 / 72.73 | 36 -> 36 |

##### Row D7

| File | Before (st / branch / fn) | After (st / branch / fn) | Dark |
| --- | --- | --- | --- |
| `engine/bridge/platformBridge.ts` | 91.20 / 84.68 / 97.83 | 94.72 / 87.10 / 97.83 | 30 -> 18 |
| `engine/primitives/pdfDocumentExtractor.ts` | 92.74 / 79.04 / 100.00 | 92.98 / 79.73 / 100.00 | 30 -> 29 |
| `engine/storage/browserStorageAdapters.ts` | 91.49 / 77.38 / 91.46 | 91.79 / 78.57 / 91.46 | 28 -> 27 |
| `engine/storage/lanWebRtcTransport.ts` | 84.05 / 72.73 / 84.62 | 96.32 / 85.86 / 96.15 | 26 -> 6 |
| `engine/storage/resilientStorageAdapter.ts` | 77.59 / 66.67 / 100.00 | 93.97 / 82.29 / 100.00 | 26 -> 7 |
| `engine/codecs/archiveAndCsvUtils.ts` | 93.84 / 92.86 / 100.00 | 93.84 / 92.86 / 100.00 | 25 -> 25 |

##### Row D8

| File | Before (st / branch / fn) | After (st / branch / fn) | Dark |
| --- | --- | --- | --- |
| `utils/webFileActions.ts` | 88.41 / 77.39 / 97.14 | 88.41 / 77.39 / 97.14 | 32 -> 32 |
| `utils/useAccessibleDialog.ts` | 76.36 / 63.29 / 100.00 | 89.09 / 79.75 / 100.00 | 26 -> 12 |
| `utils/useVirtualWindow.ts` | 92.57 / 86.36 / 93.10 | 92.57 / 86.36 / 93.10 | 15 -> 15 |
| `utils/es2018Shims.ts` | 93.61 / 80.56 / 87.50 | 96.80 / 82.64 / 87.50 | 14 -> 7 |
| `utils/lazyRoute.tsx` | 88.89 / 82.50 / 83.33 | 91.11 / 92.50 / 83.33 | 10 -> 8 |
| `features/csv-importer/csvImporter.ts` | 83.80 / 76.98 / 86.67 | 91.55 / 85.71 / 100.00 | 23 -> 12 |
| `features/ocr-parser/ocrTextPipeline.ts` | 79.27 / 45.10 / 95.45 | 90.24 / 68.63 / 100.00 | 17 -> 8 |
| `features/ics-calendar/icsBuilder.ts` | 81.71 / 71.19 / 81.82 | 100.00 / 83.05 / 100.00 | 15 -> 0 |
| `features/reminders/reminderSchedule.ts` | 91.96 / 83.49 / 100.00 | 92.86 / 85.32 / 100.00 | 9 -> 8 |
| `app/pedigreeAppWiring.ts` | 78.10 / 68.92 / 76.36 | 78.10 / 68.92 / 76.36 | 30 -> 30 |

The D2 and D3 rows were measured again in five later extensions, each with its own whole-suite pair:
first 3,385 -> 3,357 dark at `857951cf` (6,333 -> 6,351 tests), then 3,358 -> 3,334 dark at `a48b2d40`
(6,351 -> 6,380 tests), then 3,334 -> 3,317 dark at `f68fc76e` (6,384 -> 6,403 tests), then 3,320 ->
3,289 dark at `49760c71` (6,403 -> 6,415 tests), then 3,289 -> 3,261 dark at `8d3c8d83` (6,415 -> 6,432
tests). Across the child and the five extensions the repo went from 3,720 dark statements to 3,261.

##### D2 and D3 final pairs

| File | Before (st / branch / fn) | After (st / branch / fn) | Dark |
| --- | --- | --- | --- |
| `components/AnimalPhotoGallery.tsx` | 92.02 / 62.50 / 92.86 | 92.02 / 62.50 / 92.86 | 19 -> 19 |
| `components/PairingComparisonMatrix.tsx` | 94.97 / 60.00 / 96.77 | 94.97 / 60.00 / 96.77 | 8 -> 8 |
| `components/DevelopmentScreen.tsx` | 93.19 / 34.55 / 93.75 | 93.62 / 36.36 / 93.75 | 16 -> 15 |
| `components/SpeciesDashboardScreen.tsx` | 97.87 / 76.83 / 98.31 | 97.87 / 76.83 / 98.31 | 6 -> 6 |
| `components/SpeciesHubBlocks.tsx` | 98.98 / 80.85 / 96.23 | 98.98 / 80.85 / 96.23 | 1 -> 1 |
| `components/external-importer/PlatformSpeciesSelector.tsx` | 82.35 / 69.23 / 70.00 | 82.35 / 69.23 / 70.00 | 12 -> 12 |
| `components/speciesDashboard/SpeciesShowResultsEditor.tsx` | 80.56 / 51.72 / 75.00 | 80.56 / 51.72 / 75.00 | 7 -> 7 |
| `components/ModuleBadgeInspector.tsx` | 92.24 / 64.71 / 89.58 | 92.24 / 64.71 / 89.58 | 17 -> 17 |
| `components/SampleDataNotice.tsx` | 92.86 / 77.78 / 90.91 | 93.48 / 78.95 / 91.30 | 3 -> 3 |
| `components/pedigree/usePedigreeScreenBindings.tsx` | 95.53 / 71.72 / 97.78 | 96.83 / 76.77 / 97.78 | 31 -> 22 |
| `components/external-importer/useExternalImporterBindings.tsx` | 96.92 / 65.91 / 98.31 | 99.69 / 79.55 / 100.00 | 10 -> 1 |
| `components/breeding/useBreedingBindings.tsx` | 99.65 / 78.51 / 100.00 | 99.65 / 78.51 / 100.00 | 1 -> 1 |
| `components/hub/useHubImportActions.ts` | 94.78 / 49.06 / 66.67 | 94.78 / 49.06 / 66.67 | 6 -> 6 |
| `components/hub/useHubBackupActions.ts` | 98.02 / 69.23 / 100.00 | 98.02 / 69.23 / 100.00 | 5 -> 5 |
| `components/breeding/GeneticsBreakdownSection.tsx` | 76.47 / 27.03 / 69.23 | 100.00 / 62.16 / 100.00 | 4 -> 0 |
| `components/speciesDashboard/SpeciesPulseStrip.tsx` | 33.33 / 23.53 / 33.33 | 33.33 / 23.53 / 33.33 | 14 -> 14 |
| `components/settings-sync/CalendarSection.tsx` | 76.19 / 55.56 / 74.19 | 76.19 / 55.56 / 74.19 | 10 -> 10 |
| `components/settings-sync/useSettingsSyncBindings.tsx` | 98.28 / 85.33 / 95.35 | 98.28 / 85.33 / 95.35 | 4 -> 4 |

The arms still dark in these two rows are all recorded in `docs/agent/rules/COVERAGE.md`: the jsdom
`TouchList` handlers, the unreferenced lazy founder-panel thunk, the centered-zoom branch whose callers
all need a live viewport, the pinch-frame cancel that needs a touch event, the unreachable photo-slot
lookup, and the UI-disabled guards in the development and species screens. The importer parse effect that
used to hang under jsdom does settle now: the harness had rebuilt the snapshot on every render, so the
effect re-ran forever.

#### The first repo-wide sweep child, closed 2026-12-11

`workorder-coverage-repo-sweep-1` closed all eight of its ordered rows and was then deleted, as the
plan lifecycle requires. It is the first child to work every area at once instead of one area: each row
added one new suite and edited no source file. Both figures in every pair come from one whole-suite run
with the JSON reporter, so a pair compares with itself and with the area totals: the before run at
`98023369` (543 files, 5,483 tests, all green) and the after run on the row-complete tree (551 files,
5,969 tests, all green). The eight suites run 486 tests in total. Row C8's suite sits under `src/hooks/__tests__/` rather than
`src/utils/__tests__/`: the hooks arms it covers import hooks and domain fixtures, and `src/utils` travels
with the extracted engine, so `verify:extraction` refuses a cross-layer import in that tree.

| Row | New suite | Tests | Dark statements |
| --- | --- | --- | --- |
| C1 | `componentsEditorAndModalResiduals.test.tsx` | 23 | 190 -> 106 |
| C2 | `componentsScreenResiduals.test.tsx` | 47 | 190 -> 73 |
| C3 | `componentsBindingResiduals.test.tsx` | 70 | 190 -> 109 |
| C4 | `domainImporterResiduals.test.ts` | 47 | 195 -> 127 |
| C5 | `domainEngineResiduals.test.ts` | 41 | 190 -> 59 |
| C6 | `storageBacklogResiduals.test.ts` | 82 | 190 -> 144 |
| C7 | `engineBacklogResiduals.test.ts` | 66 | 190 -> 39 |
| C8 | `utilsFeaturesAppResiduals.test.tsx` | 110 | 277 -> 136 |

Per-file pairs (statements / branches / functions, then dark statements):

##### Row C1

| File | Before (st / branch / fn) | After (st / branch / fn) | Dark |
| --- | --- | --- | --- |
| `components/AnimalEditorModal.tsx` | 85.00 / 84.41 / 77.63 | 88.13 / 85.59 / 81.58 | 48 -> 38 |
| `components/economics/EconomicsModals.tsx` | 66.95 / 55.06 / 66.09 | 91.53 / 84.27 / 91.30 | 39 -> 10 |
| `components/AnimalPhotoGallery.tsx` | 86.97 / 80.88 / 80.36 | 92.02 / 82.35 / 92.86 | 31 -> 19 |
| `components/ModuleBadgeInspector.tsx` | 86.30 / 79.26 / 87.50 | 92.24 / 82.22 / 89.58 | 30 -> 17 |
| `components/HealthReferencePanel.tsx` | 91.91 / 76.44 / 87.69 | 95.47 / 79.06 / 95.38 | 25 -> 14 |
| `components/FounderAndHeritabilityPanel.tsx` | 80.23 / 62.75 / 76.47 | 90.70 / 83.33 / 91.18 | 17 -> 8 |

##### Row C2

| File | Before (st / branch / fn) | After (st / branch / fn) | Dark |
| --- | --- | --- | --- |
| `components/SpeciesDashboardScreen.tsx` | 89.72 / 78.03 / 84.75 | 93.62 / 84.97 / 84.75 | 29 -> 18 |
| `components/BenchScreen.tsx` | 90.00 / 79.65 / 86.11 | 96.96 / 89.82 / 98.61 | 23 -> 7 |
| `components/ReportsScreen.tsx` | 83.69 / 69.75 / 84.62 | 97.16 / 86.42 / 98.08 | 23 -> 4 |
| `components/EconomicsLedgerScreen.tsx` | 89.16 / 69.94 / 77.78 | 99.01 / 79.75 / 94.44 | 22 -> 2 |
| `components/SuggestionsBacklogScreen.tsx` | 88.30 / 78.15 / 98.18 | 91.49 / 82.35 / 98.18 | 22 -> 16 |
| `components/ELegsScreen.tsx` | 84.89 / 75.38 / 75.56 | 90.65 / 79.23 / 86.67 | 21 -> 13 |
| `components/JournalScreen.tsx` | 89.55 / 86.16 / 87.63 | 95.02 / 89.94 / 95.88 | 21 -> 10 |
| `components/GettingStartedScreen.tsx` | 79.80 / 72.04 / 75.00 | 96.97 / 84.95 / 100.00 | 20 -> 3 |
| `components/CalendarScreen.tsx` | 84.21 / 88.89 / 80.00 | 100.00 / 88.89 / 100.00 | 6 -> 0 |
| `components/ModuleReferenceScreen.tsx` | 95.65 / 93.33 / 92.86 | 100.00 / 93.33 / 100.00 | 2 -> 0 |
| `components/AdminScreen.tsx` | 94.44 / 100.00 / 90.00 | 100.00 / 100.00 / 100.00 | 1 -> 0 |

##### Row C3

| File | Before (st / branch / fn) | After (st / branch / fn) | Dark |
| --- | --- | --- | --- |
| `components/pedigree/usePedigreeScreenBindings.tsx` | 95.38 / 85.78 / 97.78 | 95.53 / 86.27 / 97.78 | 32 -> 31 |
| `components/hub/useHubBackupActions.ts` | 88.10 / 72.73 / 94.74 | 95.24 / 80.52 / 100.00 | 30 -> 12 |
| `components/external-importer/useExternalImporterBindings.tsx` | 91.08 / 75.81 / 91.53 | 91.69 / 77.96 / 91.53 | 29 -> 27 |
| `components/settings-sync/useSettingsSyncBindings.tsx` | 87.93 / 78.72 / 76.74 | 95.69 / 90.78 / 88.37 | 28 -> 10 |
| `components/feed-ledger/useFeedLedgerBindings.tsx` | 90.38 / 73.45 / 84.78 | 96.54 / 82.74 / 93.48 | 25 -> 9 |
| `components/routes/home.tsx` | 16.67 / 0.00 / 5.26 | 95.83 / 100.00 / 94.74 | 20 -> 1 |
| `components/PairingComparisonMatrix.tsx` | 88.05 / 76.54 / 90.32 | 88.05 / 76.54 / 90.32 | 19 -> 19 |
| `components/developmentScreenStoreProps.ts` | 0.00 / NaN / 0.00 | 100.00 / NaN / 100.00 | 7 -> 0 |

##### Row C4

| File | Before (st / branch / fn) | After (st / branch / fn) | Dark |
| --- | --- | --- | --- |
| `domain/importers/conflictResolver.ts` | 71.51 / 63.36 / 76.47 | 98.26 / 92.81 / 100.00 | 49 -> 3 |
| `domain/importers/pedigreeImportEngine.ts` | 88.52 / 78.41 / 86.05 | 90.71 / 80.24 / 86.05 | 42 -> 34 |
| `domain/importers/pedigreeOcrLayoutAndPreview.ts` | 91.89 / 71.53 / 100.00 | 91.89 / 71.53 / 100.00 | 34 -> 34 |
| `domain/importers/pedigreeOcrParser.ts` | 84.02 / 72.40 / 100.00 | 88.14 / 77.08 / 100.00 | 31 -> 23 |
| `domain/importers/herdBossRunState.ts` | 84.97 / 73.15 / 73.08 | 84.97 / 73.15 / 73.08 | 29 -> 29 |
| `domain/importers/herdBossNormalization.ts` | 94.86 / 88.89 / 100.00 | 98.29 / 93.33 / 100.00 | 9 -> 3 |
| `domain/importers/registry.ts` | 83.33 / 50.00 / 100.00 | 83.33 / 50.00 / 100.00 | 1 -> 1 |

##### Row C5

| File | Before (st / branch / fn) | After (st / branch / fn) | Dark |
| --- | --- | --- | --- |
| `domain/economicsLedger.ts` | 90.67 / 70.75 / 93.02 | 97.96 / 81.72 / 95.35 | 32 -> 7 |
| `domain/speciesMigration.ts` | 90.71 / 79.48 / 95.92 | 95.36 / 85.02 / 100.00 | 30 -> 15 |
| `domain/backupArchive.ts` | 94.23 / 78.22 / 100.00 | 95.73 / 78.96 / 100.00 | 27 -> 20 |
| `domain/carrierGenetics.ts` | 89.02 / 79.81 / 85.45 | 95.93 / 88.94 / 98.18 | 27 -> 10 |
| `domain/pdfExporter.ts` | 94.21 / 86.44 / 100.00 | 99.57 / 92.22 / 100.00 | 27 -> 2 |
| `domain/syncAndExports.ts` | 88.21 / 68.77 / 60.47 | 98.25 / 72.49 / 100.00 | 27 -> 4 |
| `domain/workspaceBackupParsing.ts` | 89.01 / 78.55 / 82.26 | 99.45 / 83.35 / 100.00 | 20 -> 1 |

##### Row C6

| File | Before (st / branch / fn) | After (st / branch / fn) | Dark |
| --- | --- | --- | --- |
| `storage/localSyncFolderHandles.ts` | 89.07 / 80.63 / 86.59 | 89.68 / 81.77 / 86.59 | 54 -> 51 |
| `storage/opfsNamespaceAndCanary.ts` | 90.42 / 84.48 / 89.06 | 90.62 / 84.78 / 89.06 | 48 -> 47 |
| `storage/crashLogStore.ts` | 90.85 / 81.66 / 91.67 | 92.98 / 85.81 / 91.67 | 43 -> 33 |
| `storage/offThreadWorkerClient.ts` | 79.06 / 60.49 / 80.95 | 95.81 / 82.72 / 90.48 | 40 -> 8 |
| `storage/pedigreeOcrScanner.ts` | 97.34 / 80.69 / 86.67 | 97.34 / 80.69 / 86.67 | 5 -> 5 |

##### Row C7

| File | Before (st / branch / fn) | After (st / branch / fn) | Dark |
| --- | --- | --- | --- |
| `engine/storage/opfsStream.ts` | 87.05 / 77.31 / 87.88 | 98.66 / 88.89 / 96.97 | 58 -> 6 |
| `engine/codecs/archiveAndCsvUtils.ts` | 86.70 / 83.42 / 100.00 | 93.84 / 92.86 / 100.00 | 54 -> 25 |
| `engine/primitives/deviceCapabilityTiers.ts` | 71.61 / 68.22 / 100.00 | 100.00 / 96.12 / 100.00 | 44 -> 0 |
| `engine/storage/crossTabSync.ts` | 83.84 / 73.68 / 90.32 | 95.96 / 89.47 / 96.77 | 32 -> 8 |
| `engine/primitives/deviceCapabilityProfile.ts` | 96.72 / 90.59 / 100.00 | 100.00 / 98.82 / 100.00 | 2 -> 0 |

##### Row C8

| File | Before (st / branch / fn) | After (st / branch / fn) | Dark |
| --- | --- | --- | --- |
| `utils/es2018Shims.ts` | 80.82 / 71.53 / 81.25 | 93.61 / 80.56 / 87.50 | 42 -> 14 |
| `utils/googleCalendarClient.ts` | 80.30 / 66.41 / 88.46 | 96.46 / 87.50 / 100.00 | 39 -> 7 |
| `features/csv-importer/csvParser.ts` | 79.12 / 65.19 / 100.00 | 96.15 / 92.41 / 100.00 | 38 -> 7 |
| `utils/webFileActions.ts` | 88.04 / 76.52 / 97.14 | 88.41 / 77.39 / 97.14 | 33 -> 32 |
| `features/document-export/printStagePresenters.ts` | 72.07 / 57.14 / 91.67 | 100.00 / 92.21 / 100.00 | 31 -> 0 |
| `app/moduleHiderIds.ts` | 86.05 / 70.18 / 96.00 | 96.51 / 89.47 / 100.00 | 12 -> 3 |
| `hooks/useWorkspaceStore.ts` | 93.81 / 85.42 / 76.19 | 93.81 / 85.42 / 76.19 | 21 -> 21 |
| `hooks/workspaceStore/useStartupHydration.ts` | 95.51 / 84.38 / 90.48 | 95.51 / 84.38 / 90.48 | 8 -> 8 |
| `hooks/workspaceStore/useTaskCalendarActions.ts` | 96.13 / 88.61 / 97.14 | 96.69 / 88.61 / 97.14 | 7 -> 6 |
| `hooks/workspaceStore/useIdleMaintenance.ts` | 91.43 / 81.16 / 100.00 | 91.43 / 81.16 / 100.00 | 6 -> 6 |
| `hooks/workspaceStore/useAnimalsCrud.ts` | 96.75 / 85.88 / 81.82 | 96.75 / 85.88 / 81.82 | 5 -> 5 |
| `hooks/workspaceStore/useSpeciesDataActions.ts` | 98.37 / 90.72 / 100.00 | 98.37 / 90.72 / 100.00 | 5 -> 5 |
| `hooks/useLastRouteMemory.ts` | 91.67 / 90.91 / 100.00 | 97.22 / 95.45 / 100.00 | 3 -> 1 |
| `hooks/workspaceStore/useEntityAdapters.ts` | 97.48 / 100.00 / 92.50 | 97.48 / 100.00 / 92.50 | 3 -> 3 |
| `hooks/workspaceStore/usePedigreeLookup.ts` | 97.35 / 90.48 / 100.00 | 97.35 / 90.48 / 100.00 | 3 -> 3 |
| `hooks/workspaceStore/usePhotoCache.ts` | 96.91 / 94.44 / 100.00 | 100.00 / 96.30 / 100.00 | 3 -> 0 |
| `hooks/workspaceStore/useSyncActions.ts` | 98.76 / 85.83 / 97.30 | 98.76 / 85.83 / 97.30 | 3 -> 3 |
| `hooks/workspaceStore/useWorkspaceShellEffects.ts` | 95.16 / 83.87 / 94.12 | 95.16 / 87.10 / 94.12 | 3 -> 3 |
| `hooks/useKeyboardInset.ts` | 95.83 / 88.89 / 100.00 | 100.00 / 100.00 / 100.00 | 2 -> 0 |
| `hooks/workspaceStore/useAlertDismissals.ts` | 95.83 / 92.86 / 100.00 | 95.83 / 92.86 / 100.00 | 2 -> 2 |
| `hooks/workspaceStore/useSyncConflictResolution.ts` | 97.14 / 90.91 / 100.00 | 97.14 / 90.91 / 100.00 | 2 -> 2 |
| `hooks/useRouteChrome.ts` | 96.43 / 80.00 / 100.00 | 96.43 / 80.00 / 100.00 | 1 -> 1 |
| `hooks/workspaceStore/useBreedingAndTasks.ts` | 98.39 / 89.36 / 95.45 | 98.39 / 89.36 / 95.45 | 1 -> 1 |
| `hooks/workspaceStore/useCollectionActions.ts` | 90.00 / NaN / 50.00 | 90.00 / NaN / 50.00 | 1 -> 1 |
| `hooks/workspaceStore/useOpfsColdOffload.ts` | 97.62 / 95.83 / 100.00 | 97.62 / 95.83 / 100.00 | 1 -> 1 |
| `hooks/workspaceStore/useShowAndFeedActions.ts` | 99.32 / 79.69 / 100.00 | 99.32 / 79.69 / 100.00 | 1 -> 1 |
| `hooks/workspaceStore/useSnapshotReload.ts` | 98.70 / 100.00 / 96.00 | 100.00 / 100.00 / 100.00 | 1 -> 0 |

The rows closed 803 of the 854 dark statements the repo lost. The other 51 came from files the new
suites touch on their way to the row targets, so no row had to widen its list.

| Area | Before (st / branch / fn) | After (st / branch / fn) | Dark |
| --- | --- | --- | --- |
| `src/components` | 88.28 / 79.47 / 82.31 | 90.34 / 81.26 / 85.11 | 1,654 -> 1,363 |
| `src/domain` | 93.57 / 80.10 / 94.27 | 94.79 / 81.57 / 95.98 | 1,134 -> 919 |
| `src/storage` | 91.91 / 77.88 / 91.42 | 92.60 / 78.52 / 91.75 | 532 -> 486 |
| `src/engine` | 88.83 / 79.17 / 92.52 | 92.23 / 83.85 / 93.82 | 529 -> 368 |
| `src/utils` | 87.06 / 77.74 / 92.20 | 91.47 / 82.22 / 94.50 | 179 -> 118 |
| `src/features` | 83.77 / 70.75 / 94.87 | 90.81 / 80.84 / 95.73 | 143 -> 81 |
| `src/app` | 89.33 / 77.19 / 87.95 | 90.42 / 79.07 / 88.35 | 88 -> 79 |
| `src/hooks` | 98.21 / 87.46 / 97.23 | 98.40 / 87.67 / 97.32 | 82 -> 73 |

The repo moved from 91.15 / 79.57 / 88.04 / 92.90 to 92.80 / 81.35 / 89.83 / 94.37, and its dark
statements fell from 4,574 to 3,720. Every area floor still holds with more headroom than it had
(components 84/75/77/84, domain 92/78/93/94, storage 90/76/90/91, engine 85/75/90/88, hooks
89/76/84/89), so no ratchet was part of this child.

No existing assertion was weakened, skipped or deleted, and no threshold, exclude or include list moved.
The 3,521 dark statements still left outside the boot-locked `src/App.tsx`, `src/main.tsx` and
`src/sw.ts` are ordinary backlog; the arms no honest caller can take are recorded in `docs/agent/rules/COVERAGE.md` under the
repo-wide sweep child.

#### The storage child, closed 2026-12-10

`handoff-coverage-storage` (parent row C4) closed all eight of its ordered rows and was then deleted,
as the plan lifecycle requires. Each pair was printed by the row's own suite run with
`--coverage.include=<file>`. The two figures in a pair always come from the same suite selection, so a
pair compares with itself; one file's figure is not comparable with another's.

| File | Before (st/branch/fn/lines) | After (st/branch/fn/lines) |
| --- | --- | --- |
| `src/storage/webSqliteAdapter.ts` | 90.24 / 79.82 / 81.08 / 92.90 | 93.14 / 81.37 / 82.43 / 94.08 |
| `src/storage/localSyncFolderHandles.ts` | 85.22 / 74.92 / 86.58 / 88.79 | 86.03 / 75.49 / 86.58 / 89.67 |
| `src/storage/opfsNamespaceAndCanary.ts` | 89.42 / 83.28 / 87.50 / 92.85 | 89.82 / 83.88 / 87.50 / 93.29 |
| `src/storage/crashLogStore.ts` | 88.72 / 79.93 / 90.27 / 89.70 | 89.57 / 79.93 / 90.27 / 90.61 |
| `src/storage/offThreadWorkerClient.ts` | 62.30 / 35.80 / 64.28 / 64.97 | 65.44 / 43.20 / 66.66 / 68.36 |
| `src/storage/deviceCapabilityDetector.ts` | 21.93 / 20.43 / 22.72 / 23.12 | 49.67 / 54.74 / 27.27 / 51.70 |
| `src/storage/storageProtection.ts` | 92.56 / 80.06 / 87.69 / 93.51 | 94.09 / 82.05 / 90.76 / 95.13 |
| `src/storage/capturedIdeasStore.ts` | 86.03 / 76.76 / 85.29 / 90.15 | 92.79 / 80.80 / 91.17 / 97.92 |

Every addition extends a suite that already owns the file, except the device-capability row, which
adds a focused jsdom suite because no suite imported that reader directly. No existing assertion was
weakened, skipped or deleted, and no threshold, exclude or include list moved.

Dark paths that stay, with the reason: the webSqliteAdapter's salvage stream and its IndexedDB
VersionError dump need a corrupt real database and a failing IDB open; the canary's rescue dump and
its blocked-open notification need an IndexedDB whose handler never fires; crashLogStore's open
blocked/timeout arms and the handles' re-grant refusal need event shapes the fakes do not build; the
worker client's 60-second idle terminate needs a fake clock around a live worker; and the rest of
`src/storage` (ten files, 29 to 27 dark) is the backlog of the successor child
`handoff-coverage-storage-2`.

#### The domain child, closed 2026-12-10

`handoff-coverage-domain` (parent row C5) closed all eight of its ordered rows and was then deleted,
as the plan lifecycle requires. Each pair was printed by the row's own suite run with
`--coverage.include=<file>`. Rows 1 and 2 were measured over the whole `src/domain/__tests__` tree,
where the file's suite already lived. The other rows pin a smaller, named selection because no suite
imported the file directly before the row: conflictResolver over `reportsPhase1`, backupArchive over
its three suites, models/helpers over `modelsDateParsing` plus `modelsNormalizers`, pedigreeAnalytics,
economicsLedger and herdBossRunState over their own suites. The two figures in a pair always come
from the same selection, so a pair compares with itself.

| File | Before (st/branch/fn/lines) | After (st/branch/fn/lines) |
| --- | --- | --- |
| `src/domain/importers/pedigreeImportEngine.ts` | 75.44 / 51.47 / 81.08 / 82.97 | 86.22 / 68.70 / 81.08 / 93.97 |
| `src/domain/speciesMigration.ts` | 70.27 / 50.16 / 61.22 / 71.23 | 83.28 / 67.75 / 85.71 / 85.28 |
| `src/domain/importers/conflictResolver.ts` | 28.48 / 36.30 / 29.41 / 30.13 | 64.53 / 58.21 / 70.58 / 68.49 |
| `src/domain/backupArchive.ts` | 89.10 / 76.98 / 70.37 / 89.49 | 94.23 / 76.98 / 100.00 / 94.97 |
| `src/domain/models/helpers.ts` | 16.82 / 11.18 / 9.70 / 15.40 | 50.23 / 46.79 / 34.95 / 50.81 |
| `src/domain/pedigreeAnalytics.ts` | 86.35 / 73.10 / 94.28 / 88.70 | 92.38 / 78.99 / 100.00 / 94.63 |
| `src/domain/economicsLedger.ts` | 82.21 / 53.97 / 86.04 / 89.52 | 88.92 / 63.22 / 90.69 / 94.93 |
| `src/domain/importers/herdBossRunState.ts` | 45.59 / 20.37 / 38.46 / 49.70 | 60.10 / 38.88 / 53.84 / 64.67 |

Rows 1, 2, 4, 6 and 7 extend a suite that already owned the file. Rows 3 and 5 add a focused suite
because nothing imported the module directly before, and row 8 drives the run-state closures through
`prepareHerdBossImport` directly. No existing assertion was weakened, skipped or deleted, and no
threshold, exclude or include list moved.

Dark paths that stay, with the reason: the depth-cap branch of the lineage walk in
`pedigreeAnalytics` is unreachable with an honest caller, because the contribution analyser ignores a
`maxDepth` below its own start depth; the image-resolution fallbacks in `herdBossRunState` need a ZIP
whose photo paths collide across animals, which the CSV import path never builds; and the remaining
dark lines in `economicsLedger` are the youth-project branch tails and per-record profit-margin
fallbacks. The rest of `src/domain` (eighteen files, up to 79 dark) is the backlog of the successor
child `handoff-coverage-domain-2`.

#### The app-shell child, closed 2026-12-10

`handoff-coverage-app-shell` (parent row C6) closed all eight of its ordered rows and was then deleted,
as the plan lifecycle requires. Each pair was printed by the row's own suite run with
`--coverage.include=<file>`. Rows 1, 2, 3, 4, 5 and 8 extend the suite that already owns the file;
row 6 adds a jsdom render suite beside the existing loader suite, and row 7 extends the existing
render suite. The two figures in a pair always come from the same selection, so a pair compares with
itself.

| File | Before (st/branch/fn/lines) | After (st/branch/fn/lines) |
| --- | --- | --- |
| `src/app/pedigreeAppWiring.ts` | 18.25 / 17.57 / 7.27 / - | 23.35 / 24.32 / 18.18 / 23.88 |
| `src/app/ports/incomingFile.tsx` | 78.23 / 68.91 / 65.00 / 81.53 | 82.31 / 75.67 / 65.00 / 84.61 |
| `src/native/pedigreeBridge.ts` | 81.00 / 68.85 / 87.17 / 82.06 | 83.00 / 70.80 / 89.74 / 84.12 |
| `src/utils/es2018Shims.ts` | 78.99 / 68.75 / 81.25 / 81.15 | 80.36 / 70.83 / 81.25 / 82.12 |
| `src/utils/webFileActions.ts` | 84.05 / 68.69 / 97.14 / 84.90 | 84.42 / 69.13 / 97.14 / 85.28 |
| `src/utils/lazyRoute.tsx` | 66.66 / 61.25 / 37.50 / 69.76 | 85.55 / 82.50 / 70.83 / 87.20 |
| `src/components/AsyncErrorToastHost.tsx` | 50.00 / 34.21 / 41.18 / 53.57 | 81.25 / 89.47 / 76.47 / 85.71 |
| `src/components/CloudAppFolderSyncPanel.tsx` | 70.42 / 57.75 / 47.61 / 73.52 | 84.50 / 65.51 / 71.42 / 86.76 |

No existing assertion was weakened, skipped or deleted, and no threshold, exclude or include list
moved. The framing run measured these eight files over the eight suites that own them today, so a
row's before figure is that selection, not the whole-tree figure.

Dark paths that stay, with the reason: the image-resolution fallbacks in `incomingFile.tsx` need a
share-sheet ZIP whose photo paths collide across animals; the Android listener detach and the iOS
message-handler arms in `pedigreeBridge.ts` need a host object that appears after the bridge is
constructed; the chunk reload's `beforeunload` arms in `lazyRoute.tsx` need a page teardown; and the
rest of `src/app`, `src/native` and `src/utils` (moduleHiderIds, moduleSharedCode, the reminders port,
webPdfActions, useLastRouteMemory and useRouteChrome) is the backlog of the successor child
`handoff-coverage-app-shell-2`. `src/App.tsx` and `src/main.tsx` are boot-locked and recorded in
`docs/agent/rules/COVERAGE.md` as unreachable by design.

#### The scripts child, closed 2026-12-10

`handoff-coverage-scripts` (parent row C7) closed all three of its ordered rows and was then deleted,
as the plan lifecycle requires. Every pair was printed by the row's own run with
`COVERAGE_AREA=scripts npx vitest run src/domain/__tests__ --coverage --coverage.include=<file>`, so
the selection is the scripts shard run and a pair compares with itself.

| File | Before (st/branch/fn/lines) | After (st/branch/fn/lines) |
| --- | --- | --- |
| `scripts/lib/extraction-packages.ts` | 0.00 / 0.00 / 0.00 / 0.00 | 100.00 / 100.00 / 100.00 / 100.00 |
| `scripts/lib/merge-integrity.ts` | 74.09 / 53.41 / 61.36 / 80.00 | 89.63 / 65.21 / 84.09 / 93.12 |
| `scripts/lib/module-cycles.ts` | 86.30 / 79.06 / 87.50 / 93.10 | 98.63 / 95.34 / 100.00 / 100.00 |

No existing assertion was weakened, skipped or deleted. The scripts floor and the global `src`
include list did not move: the rows measure only what the shard command already reports, and
`scripts/` is still outside the global coverage include.

Dark paths that stay, with the reason: two statements and a few branches in `merge-integrity.ts`
need a shallow clone and a diverged cutoff that a throwaway repository cannot build cheaply; the
remaining dark lines in `module-cycles.ts` are the Windows path-separator replacement, which a Linux
runner cannot take. The CLI entry points under `scripts/*.ts` are not measured on purpose: each is a
gate runner, a verifier or a generator that writes a tracked file, so importing one from a suite
would run its side effects during the test. Each one is written down in
`docs/agent/rules/COVERAGE.md`.

#### The third components child, closed 2026-12-10

`workorder-coverage-components-3`, the successor named at the end of the second components section,
closed all eight of its ordered rows and was then deleted, as the plan lifecycle requires. Both
figures come from a whole-suite run with the JSON reporter (`--coverage.reportOnFailure`): the before
on the framing run at `7adc2622` and the after on the tip that carries the eight suites, so a pair
compares with itself.

| File | Before (st / branch / fn) | After (st / branch / fn) | Dark statements |
| --- | --- | --- | --- |
| `src/components/herd/HerdOverlays.tsx` | 51.43 / 80.77 / 42.86 | 85.71 / 94.62 / 80.95 | 34 → 10 |
| `src/components/herd/AnimalProfileView.tsx` | 59.38 / 66.79 / 53.06 | 78.13 / 78.73 / 75.51 | 26 → 14 |
| `src/components/AnimalEditorModal.tsx` | 69.69 / 75.88 / 64.47 | 85.00 / 84.41 / 77.63 | 97 → 48 |
| `src/components/SchedulerGantt.tsx` | 87.76 / 80.45 / 84.52 | 98.30 / 90.91 / 100.00 | 36 → 5 |
| `src/components/SpeciesDashboardScreen.tsx` | 85.82 / 67.84 / 83.05 | 89.72 / 78.95 / 84.75 | 40 → 29 |
| `src/components/HerdScreen.tsx` | 90.93 / 80.97 / 90.63 | 96.98 / 87.89 / 94.79 | 36 → 12 |
| `src/components/GrowthAndSurvivalLab.tsx` | 88.54 / 82.97 / 83.33 | 97.52 / 88.64 / 95.83 | 37 → 8 |
| `src/components/pedigree/usePedigreeScreenBindings.tsx` | 92.78 / 80.15 / 96.67 | 95.38 / 85.78 / 97.78 | 50 → 32 |

| Set | Before (st / br / fn) | After (st / br / fn) |
| --- | --- | --- |
| `src/components/` | 86.77 / 78.04 / 80.70 over 13,923 statements | 88.35 / 79.50 / 82.43 over 13,923 |

Eight new suites ran 106 tests, all green: `herdOverlays`, `animalProfileView`, `animalEditorModal`,
`schedulerGanttResiduals`, `speciesDashboardResiduals`, `herdScreenResidualBranches`,
`growthAndSurvivalLabResiduals` and `usePedigreeScreenBindings`. No existing suite was edited, no
assertion was weakened or deleted, and no threshold, exclude or include list moved. The components
floors (84/75/77/84) already hold the gain, so no ratchet is part of this child.

Dark paths that stay, with their reasons in `docs/agent/rules/COVERAGE.md`, are the arms no
honest caller can take. The remaining dark arms in these eight files are ordinary backlog for the
next components child, not recorded as unreachable.

The framing run also repaired two tests `main` had left red, which the full coverage gate could not
pass: the Admin Workflows catalog was regenerated from the workflow files, and the `[OWNER]` plan-row
fixture moved to the `workorder-` prefix and copied the prefix allowlist into its throwaway
workspace.

#### The native app shard, added 2026-12-10

`src/native/` had no shard of its own: the bridge tests ran only inside the whole-suite run, and the
release-freshness contract that gates the Android build sat in `src/domain/__tests__`, the pool
`coverage:scripts` runs for the scorecard's own tooling. The two have different owners, so
`src/domain/__tests__/preflightReleaseSweepFreshness.test.ts` moved to
`src/native/__tests__/releaseSweepFreshness.test.ts` in `37ea2cd1e`, and `native` became a coverage area like
the others:

```bash
npm run coverage:native     # COVERAGE_AREA=native; include src/native/**/*.{ts,tsx}, no floor
```

The test keeps its 60 s child cap and its "spawn failed" report, and it now also pins the wrapper
version the release half runs the freshness check for (`pedigree.wrapper.versionName`, the positive
`versionCode` and the Gradle `versionName`, all against `package.json`). The sweep itself is still
implemented by `prompts/preflight/uni/scripts/preflight-state.mjs`; the app ships no sweep code, so
this shard owns the native app's side of the check rather than a copy of the launcher's logic.

#### The ratchet, closed 2026-12-10

`handoff-coverage-ratchet` (parent row C8) re-measured the whole tree on the tip that carried C1 to
C7 (`5ac88772`) and turned the gains into floors. The command is the one under "How to re-measure",
with `--coverage.reportsDirectory=/tmp/cov-c8`, over 508 files: 4,919 tests passing, 3 skipped, 0
failing.

| Set | Before (st / br / fn / lines) | After (st / br / fn / lines) |
| --- | --- | --- |
| Whole repo | 88.49 / 77.01 / 83.55 / 90.40 | 89.62 / 78.18 / 85.15 / 91.53 |
| Post-split remainder | 88.60 / 77.00 / 82.80 / — | 89.91 / 78.24 / 84.46 / — |
| `src/domain/` | 92.8 / 79.1 / 92.5 | 93.57 / 79.96 / 94.25 |
| `src/storage/` | 91.0 / 77.1 / 90.9 | 91.84 / 77.82 / 91.41 |
| `src/hooks/` | 87.6 / 72.7 / 80.2 | 90.05 / 77.15 / 85.00 |
| `src/components/` | 83.5 / 75.4 / 77.1 | 85.31 / 76.84 / 78.48 |
| `src/app/` | 88.2 / 75.4 / 87.9 | 89.28 / 77.12 / 87.90 |
| `src/native/` | 93.0 / 84.2 / 97.4 | 93.20 / 84.43 / 97.44 |
| `src/sw.ts` | 98.8 / 97.4 / 100.0 | 98.80 / 97.37 / 100.00 |
| `packages/engine/src/engine/` (untouched) | 88.7 / 79.0 / 92.4 | 88.76 / 79.08 / 92.45 |
| `packages/engine/src/features/` (untouched) | 83.8 / 70.5 / 94.9 | 83.77 / 70.46 / 94.87 |
| `src/utils/` | 86.2 / 75.9 / 89.9 | 86.98 / 77.64 / 92.20 |
| scripts shard | 18.75 / 17.62 / 18.09 / 18.94 | 19.90 / 18.67 / 20.20 / 19.95 |

Every floor raise is `floor(measured - 1)` and only where the fresh measurement left at least two
points of headroom. Four areas gain; four numbers hold.

**Dated note (2027-01-02):** The floor table above is the 2026-12-10 record. The current floors
live in `vitest.config.ts` (re-measured 2026-12-27 over 762 files): `src/domain/**` 94/81/95/96,
`src/components/**` 86/78/83/88, `src/storage/**` 92/78/91/94, `src/hooks/**` 89/78/87/91,
`src/app/**` 89/76/87/89 and `src/utils/**` 92/83/93/93, with no global floor. The scripts shard
keeps 17/16/18/17 for `scripts/**`. The extracted engine enforces its own floors in
`packages/engine/vitest.config.ts`: `src/engine/**` 85/75/86/87 and `src/features/**` 59/54/73/60.

| Floor | Before | After | Why |
| --- | --- | --- | --- |
| `src/domain/**` | 92/77/91/94 | 92/78/93/94 | branches 79.96 and functions 94.25 measured; statements (1.57) and lines (1.57) have under two points |
| `src/components/**` | 83/75/76/84 | 84/75/77/84 | statements 85.31 and functions 78.48 measured; branches (1.84) and lines (0.31) hold |
| `src/storage/**` | 89/75/89/91 | 90/76/90/91 | statements 91.84, branches 77.82 and functions 91.41 measured; lines (0.84) hold |
| `src/hooks/**` | 85/70/78/87 | 89/76/84/89 | all four clear two points: 90.05 / 77.15 / 85.00 / 90.05 |
| scripts shard | 10/10/10/11 | 17/16/18/17 | 19.90/18.67/20.20/19.95 measured; the plan caps a scripts raise at measured minus 2 |
| Whole repo | 87/75/82/89 | unchanged | C8 may not move a global threshold |
| `packages/engine/src/engine/**` | 85/75/90/88 | unchanged | `AskKim/staging/plans/handoff-v4-package-shell-and-gate-split.yaml` P4 owns the post-split floor set |

##### How to re-measure

```bash
npx vitest run --coverage --coverage.reportOnFailure \
  --coverage.reporter=json --coverage.reporter=text-summary \
  --coverage.reportsDirectory=.cov-baseline
```

`--coverage.reportOnFailure` is required: without it, a single red test writes no report at all.
Then recompute the post-split remainder (change the `EXTRACT` pattern to match whatever is
actually leaving):

```bash
node -e '
const m=require("./.cov-baseline/coverage-final.json");
const EXTRACT=/^engine\/|^features\/|^utils\//;
let st=0,hit=0,br=0,brh=0,fn=0,fnh=0;
for(const k of Object.keys(m)){
  const rel=k.split("/src/")[1]; if(!rel||EXTRACT.test(rel))continue;
  const s=Object.values(m[k].s), b=Object.values(m[k].b).flat(), f=Object.values(m[k].f);
  st+=s.length; hit+=s.filter(n=>n>0).length;
  br+=b.length; brh+=b.filter(n=>n>0).length;
  fn+=f.length; fnh+=f.filter(n=>n>0).length;
}
console.log("post-split:", st, (100*hit/st).toFixed(2)+"% st", (100*brh/br).toFixed(2)+"% br", (100*fnh/fn).toFixed(2)+"% fn");
'
```

Uncovered line numbers for one file, for a row that needs them:

```bash
node -e '
const m=require("./.cov-baseline/coverage-final.json");
const f="src/components/AnimalEditorModal.tsx";
const x=m[Object.keys(m).find(k=>k.endsWith(f))];
console.log(Object.entries(x.s).filter(([,n])=>n===0).map(([i])=>x.statementMap[i].start.line).sort((a,b)=>a-b).join(","));
'
```

The scripts shard is separate and never moves the `src/` gate:

```bash
COVERAGE_AREA=scripts npx vitest run src/domain/__tests__ scripts --coverage \
  --coverage.reportOnFailure --coverage.reporter=json \
  --coverage.reportsDirectory=.cov-scripts
```

#### The second components child, closed 2026-12-10

`handoff-coverage-components-2`, the successor named at the end of the first components section, closed
all eight of its rows and was then deleted, as the plan lifecycle requires. The framing run measured
the tree at `1386ae73`; the closing run measured it after 18 commits had landed on `main`, so the
whole-repo statement count rose from 51,205 to 51,434. Every pair below comes from the same full run
before and after the rows (`--coverage.reportOnFailure`, JSON reporter), so a pair compares with
itself even though `main` moved.

| File | Before (st / branch / fn) | After (st / branch / fn) | Dark statements |
| --- | --- | --- | --- |
| `src/components/routes/` | 27.40 / 25.00 / 2.14 | 30.19 / 50.00 / 6.99 | 151 → 148 |
| `src/components/economics/EconomicsModals.tsx` | 38.98 / 52.81 / 39.13 | 66.95 / 55.06 / 66.09 | 72 → 39 |
| `src/components/animalEditor/AnimalEditorGeneticsSection.tsx` | 2.08 / 0.00 / 0.00 | 70.83 / 87.10 / 70.59 | 47 → 14 |
| `src/components/ShellModals.tsx` | 16.67 / 30.77 / 7.41 | 80.95 / 92.31 / 74.07 | 35 → 8 |
| `src/components/WoolHarvestPanel.tsx` | 54.02 / 40.59 / 40.00 | 87.36 / 76.24 / 86.67 | 40 → 11 |
| `src/components/CrashErrorBoundary.tsx` | 59.26 / 41.07 / 45.00 | 98.77 / 76.79 / 95.00 | 33 → 1 |
| `src/components/ColoredGenotypeDisplay.tsx` | 10.53 / 0.00 / 0.00 | 100.00 / 92.59 / 100.00 | 17 → 0 |
| `src/components/hub/useHubImportActions.ts` | 66.96 / 46.79 / 58.33 | 87.83 / 67.89 / 66.67 | 38 → 14 |

| Set | Before (st / br / fn) | After (st / br / fn) |
| --- | --- | --- |
| `src/components/` | 85.31 / 76.84 / 78.48 over 13,738 statements | 86.05 / 77.58 / 80.05 over 13,923 |
| Whole repo | 89.62 / 78.18 / 85.16 | 89.81 / 78.40 / 85.83 |

Nine suites ran 106 tests, all green: the new `routeTable`, `animalEditorGeneticsSection`,
`shellModals`, `woolHarvestPanel` and `coloredGenotypeDisplay` suites, the extended
`economicsModals`, `crashErrorBoundaryBundleFailure`, `crashErrorBoundarySupportSnapshot` and
`hubPanelsAndActions` suites. No existing assertion was weakened, skipped or deleted, and no
threshold, exclude or include list moved. The components floor (84/75/77/84) already holds the gain,
so no ratchet was part of this child.

Dark paths that stay, each with its reason in `docs/agent/rules/COVERAGE.md`: the 22 route
descriptors the table suite does not mount, because mounting one loads its screen chunk, and every
loader whose body is only `import()`; the four `Suspense` fallbacks in `ShellModals`, because a
stubbed import resolves before the fallback paints; and the negative-weight arm in
`WoolHarvestPanel`, because the input carries `min="0"`. The rest of `src/components` remains the
backlog of the successor child `handoff-coverage-components-3`; the store-hooks, storage, domain and
app-shell successors closed later the same day, and each has its own section above.

#### The coverage handoff sequence (audit, 2026-12-10)

`docs/plans/` keeps only open work, so the sequence is read from `git log --diff-filter=A` on
`docs/plans/*coverage*.yaml`. In first-added order the coverage handoffs are:

| # | Work order | Added | Closed |
| --- | --- | --- | --- |
| 1 | `handoff-coverage-ratchet` | 2026-11-28 `6917b6a1` | 2026-12-02 `96380afe`; the name was reused for the C8 child on 2026-12-10 |
| 2 | `handoff-coverage-gaps` | 2026-12-02 `6e0c7422` | 2026-12-02 `8fbebb85`, plan and claim deleted |
| 3 | `handoff-coverage-gaps-2` | 2026-12-02 `d46aaaa5` | 2026-12-02 `ffa939a3`, plan and claim deleted |
| 4 | `handoff-coverage-gaps-3` to `-10`, the genetics, PWA, startup, storage and close slices | 2026-12-02 to 2026-12-03 | each closed or retired in the run that finished it |
| 5 | `handoff-coverage-post-split` and its children C2-C8 | 2026-12-10 `2bec8394` | parent deleted `e9745a18`; each child deleted when its rows closed |

So the second coverage handoff is `handoff-coverage-gaps`, and it is complete: `8fbebb85` deleted both
`docs/plans/handoff-coverage-gaps.yaml` and `docs/plans/claims/handoff-coverage-gaps.json`, and no claim
file for it exists on `main`. Everything after it is successor work, not a second handoff:
`handoff-coverage-gaps-2` continues the same campaign, and `handoff-coverage-components-2` and
`handoff-coverage-components-3` were successors framed inside the post-split campaign.
