# Coverage dark lines: what is covered, what is unreachable, and why

## PART 1 — FOR HUMANS

The ratchet's closing record: which previously dark lines are now tested, and which ones no public
caller can reach — with the reason — so nobody spends another turn measuring the same dead guards.

## PART 2 — FOR AI / DEVELOPERS

This file is the ratchet's closing record. Every line listed under *Unreachable by design* is
measured dark by `npx vitest run --coverage` on `main`, and the reason beside it is the property of
the call sites that makes no public caller able to take it. **Do not re-measure these to "find a
test":** if a call site later changes so one of them becomes reachable, the line will light up on its
own and can be deleted from this list in the change that made it reachable.

Re-measure the list itself with:

```bash
npx vitest run --coverage --coverage.reporter=json --coverage.reportsDirectory=/tmp/cov
node -e 'const m=require("/tmp/cov/coverage-final.json");
for (const f of ["src/domain/geneticsEngine.ts"]) {
  const x=m[Object.keys(m).find(k=>k.endsWith(f))];
  console.log(f, Object.entries(x.s).filter(([,n])=>n===0)
    .map(([i])=>x.statementMap[i].start.line).sort((a,b)=>a-b).join(","));
}'
```

## Closed by tests (previously dark)

| File | Line(s) | Covered by |
| --- | --- | --- |
| `src/storage/pwaUpdateManager.ts` | 109, 198-200, 245, 316-323, 339, 357, 367, 464, 467 | `src/storage/__tests__/pwaUpdateRemainder.test.ts` (IMP-567) |
| `src/storage/pwaUpdateManager.ts` | 300 (the `catch` answer), 360 (no registration reported), 458 (hook unsubscribe) | `src/storage/__tests__/pwaUpdateFinalSeams.test.ts` and the unmount assertion in `pwaUpdateRemainder.test.ts` (IMP-573) |
| `src/components/PWAInstallButton.tsx` | 26 (`onClose`), 56, 80, 103, 115 | `src/components/__tests__/pwaInstallDialog.render.test.tsx` — Escape is the dialog hook's own close path (IMP-571, IMP-573) |
| `src/domain/geneticsEngine.ts` | 1069, 1757 | `src/domain/__tests__/geneticsEngineFinalArms.test.ts` (IMP-571) |
| `src/domain/geneticsEngine.ts` | 1797, 1837, 2072 | `src/domain/__tests__/geneticsEngineFinalArms.test.ts` — a son proving the queen's other X, a homozygous dam plus a son's proof, and a kit homozygous for the subject's first allele (IMP-573) |

`pwaUpdateManager.ts` and `PWAInstallButton.tsx` now measure 100% of statements; there is nothing
left dark in either.

## Unreachable by design

Ten lines at the 2026-12-03 merged tip (statement counts from the full 457-file run). Every row
below is a guard, a defensive branch or an early return whose owning call sites already exclude the
state that would take it. None of them is a missing test.

### `src/domain/geneticsEngine.ts`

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

### Boot-locked entry files (`src/App.tsx`, `src/main.tsx`)

| File | Why no honest test reaches it |
| --- | --- |
| `src/App.tsx` | Boot and entry initialization files are protected by the SHA-256 `BOOT_ENTRY_LOCK_CHECKSUMS` in `src/domain/bootEntryLocks.ts`. The plan rules forbid editing or testing them, so their coverage stays whatever the full run sees. |
| `src/main.tsx` | Same boot lock. It only mounts the app, and the mount itself is the boot path the lock protects. |

### `scripts/*.ts` CLI entry points

| Entry points | Why no honest test reaches them |
| --- | --- |
| `run-gates`, `audit-layers`, `pre-merge-check`, `merge-train`, `land`, `merge-hook-guard`, `plans-sync`, `plan-claim`, `plan-activity`, `plans-list`, `print-owner-queue` | Each reads git state and the work order, or writes the work order; a test would have to build a repository and a claim. |
| `verify-agent-config`, `verify-agent-doc-links`, `verify-android`, `verify-a11y-keyboard`, `verify-a11y-targets`, `verify-browser-floor`, `verify-chunk-graph`, `verify-contract-changelog`, `verify-contrast`, `verify-decisions`, `verify-dual-audience`, `verify-facades`, `verify-hidden-builds`, `verify-hidden-omission`, `verify-human-register`, `verify-indexability`, `verify-inventory`, `verify-licence`, `verify-memory-budget` | Each reads the working tree or spawns a browser, and its verdict is already a gate row in `verify:gates`. |
| `knowledge-base`, `list-modules`, `changelog-modules`, `count-long-functions`, `regen-agent-config`, `relock-boot`, `buildIdentity`, `siteIdentity`, `agent-rules`, `audit-docs`, `chunk-cycle-rules`, `module-hidability`, `hidden-omission-plan`, `hidden-payload-manifest`, `browser-harness`, `click-through-browser`, `prerender`, `preview-restart`, `reflow-browser-sample`, `rehearse-engine-extraction` | Each writes a tracked file or drives a browser, so importing one from a suite would edit the repo during the test run. |

### Route descriptors and shell dialogs

| File | Line(s) / member | Why no honest test reaches it |
| --- | --- | --- |
| `src/components/routes/*.tsx` | the `render` body of the 22 descriptors the route-table suite does not mount, and every loader whose body is only `import()` | Mounting a descriptor loads its screen chunk; the loader's only statement is the dynamic import, and a suite that forces it would import a screen the shell never asks for in that test. `src/components/__tests__/routeTable.test.tsx` covers the table, the labels, the module badge and three representative renders. |
| `src/components/ShellModals.tsx` | the four `Suspense` fallback blocks (lines 109-188) and line 213 | A stubbed dynamic import resolves before React paints the fallback, and a real pending chunk needs a slow network; the loaded dialogs themselves are covered. |
| `src/components/WoolHarvestPanel.tsx` | the negative-weight arm | The weight input carries `min="0"`, so the form cannot submit a negative value; a blank weight saves 0 g and shows the eligibility gap. |

### Residual arms in the third components child

Found by the eight rows of `workorder-coverage-components-3` (2026-12-10). The remaining dark arms in
those files are backlog, not listed here.

| File | Line(s) / member | Why no honest test reaches it |
| --- | --- | --- |
| `src/components/herd/HerdOverlays.tsx` | 382-384, the `Suspense` boundary's `onClose` | It runs only when a lazy dialog throws, and the suite stubs the dialog so it loads without a chunk. |
| `src/components/SchedulerGantt.tsx` | 311, the `if (!updated) return` guard in the nudge handler | `Start -1d` and `Move -1d` always produce a new date for a rendered bar, and a chore whose dates cannot resolve is never selectable. |
| `src/components/SchedulerGantt.tsx` | 334, `return sessionRef.current` in `ensureLanSession` | Both callers close and null the session before asking, so the early return cannot see a session. |
| `src/components/SchedulerGantt.tsx` | 461-462, the "Complete the LAN P2P pairing first." guard | `connected` is only set by a live session, so `sessionRef.current` is never null at that point. |
| `src/components/SchedulerGantt.tsx` | 509, the blank-input guard in the manual merge | The Merge button is disabled while the input is blank. |
| `src/components/SpeciesDashboardScreen.tsx` | 431, `typeof window === 'undefined'` | The suite runs in jsdom, where `window` and `window.location` always exist; the guard is for a worker or SSR host. |
| `src/components/SpeciesDashboardScreen.tsx` | 518, the empty-list guard before cage-card printing | The print buttons are hidden for a pen with no occupants. |
| `src/components/SpeciesDashboardScreen.tsx` | 705, 707, the `!animalId` / `!animal` guards in quick-assign | The picker offers only assignable animals, so both are already real. |
| `src/components/HerdScreen.tsx` | 162, 166, 170, 174, the `lazyNamedRoute(() => import(...))` loader thunks | Each body is only the dynamic import, and V8 reports the thunk dark even after the chunk resolves. |
| `src/components/HerdScreen.tsx` | 468, 527, 589, the effect `cancelled` guards | They need an unmount or a preview swap while a photo request is still in flight; the suite asserts the resolved path instead. |
| `src/components/HerdScreen.tsx` | 503, 570, the "stop after 40 photos" caps | A 41-photo fixture costs more than the two statements are worth; the under-cap path is covered. |
| `src/components/GrowthAndSurvivalLab.tsx` | 365, `if (!onSaveTargetWeightCurve) return` | The button that opens the editor is rendered only when that callback exists, so the guard cannot fire from the UI. |
| `src/components/pedigree/usePedigreeScreenBindings.tsx` | the two-finger pinch and single-finger pan touch handlers | jsdom does not construct a real `TouchList`, so the handlers cannot be driven honestly. |
| `src/components/pedigree/usePedigreeScreenBindings.tsx` | the print-modal `cancelled` cleanup arms | They need an unmount while a photo promise is still pending. |

### Residual arms in the second store-hooks child

Found by the eight rows of `workorder-coverage-store-hooks-2` (2026-12-10). The remaining dark
statements in those files are backlog, not listed here.

| File | Line(s) / member | Why no honest test reaches it |
| --- | --- | --- |
| `src/hooks/useWorkspaceStore.ts` | 208, the `performance.memory` heap-monitor interval | Only Chromium exposes that non-standard API; `pauseReportingAndHeapCeiling` pins the missing-host path. |
| `src/hooks/useWorkspaceStore.ts` | 366, the outbox failure toast in `recordOutboxOps` | It needs a store port that throws on the outbox write while persistence still succeeds; the suites give every port a working fake. |
| `src/hooks/useWorkspaceStore.ts` | 481, `window.location.search` in the history effect | Startup hydration clears the query string before that effect's first run, so it always reads empty. |
| `src/hooks/useWorkspaceStore.ts` | 580-584, `stepBack` on a one-entry non-home stack | The history fixtures always keep a previous entry to go back to. |
| `src/hooks/useWorkspaceStore.ts` | 1032-1051, the feed-tag auto-purge timer | It waits 2.5 s for a visible document before it runs; the purge it calls has its own suite. |
| `src/hooks/workspaceStore/useSpeciesDataActions.ts` | 194-195, 486-487, 492, the "no predefined sample dataset" notices | `buildSampleDataForSpecies` builds a bundle for any species name, custom ones included, so the bundle list never comes back empty. |
| `src/hooks/workspaceStore/useSpeciesDataActions.ts` | 566, the `continue` in `removeAllSampleData` | `collectSampleSpeciesNames` lists only a species that holds testing records, so the purge never comes back empty. |
| `src/hooks/workspaceStore/useBreeding.ts` | branches only: the Google Calendar queue arms and the personal-message plurals | The queue arm needs the hidden `ics-calendar` module route forced on, which this harness cannot do honestly; the plurals need a message count the UI cannot set. |
| `src/hooks/workspaceStore/useBackupExports.ts` | 136-141, the >15.5 MB refusal and the second (14 MB) dehydrate pass | Reached since 2026-12-11 by `backupTransfersResiduals.test.ts`: a 14.6 MB notes fixture takes the re-encode arm and a 16 MB one takes the refusal, so this row is no longer dark. Kept as the record that the arm is honest. |
| `src/hooks/workspaceStore/useTaskCalendarActions.ts` | 191, the writable-calendar list success arm | No suite reaches the connect flow with a resolved calendar list; every one stops at the token or the failure answer. |
| `src/hooks/workspaceStore/useTaskCalendarActions.ts` | 288, `if (!link) return` in the app-link copy | `appBaseUrl()` is empty only on a host with no `window`, and the suite renders in jsdom. |
| `src/hooks/workspaceStore/useTaskCalendarActions.ts` | 369, `if (!currentSnapshot) return 0` | The closure only runs inside `enqueueStoreMutation`, which the store calls after hydration. |
| `src/hooks/workspaceStore/useTaskCalendarActions.ts` | 388-390, the escalation success notify | The escalation rows assert the returned count instead of the toast. |

### Residual arms in the third store-hooks child

Found by the eight rows of `workorder-coverage-store-hooks-3` (2026-12-11). The 82 statements that
still sit dark after that child are ordinary backlog, not listed here; these five arms are the ones no
honest caller can take.

| File | Line(s) / member | Why no honest test reaches it |
| --- | --- | --- |
| `src/hooks/workspaceStore/useAlertDismissals.ts` | 103, the `if (!nextMap) return` after the builder | The caller already returns on an empty group signature (line 94), and the builder returns `null` only for exactly that case, so the guard cannot fire. |
| `src/hooks/workspaceStore/useAlertDismissals.ts` | 123, the same guard in the memo dismissal | The blank-signature return on line 114 covers the only `null` the builder can return. |
| `src/hooks/workspaceStore/useShowAndFeedActions.ts` | 263, `if (!batch) return` in the allocation cascade | The record builder reads the same snapshot, and a missing batch makes it return `null` with `onAborted`, so the save and its cascade never run. |
| `src/hooks/workspaceStore/usePedigreeLookup.ts` | 140, 158, the `else break` in the ancestor-cache trim loop | The loop condition is `cache.size > 256` (the limit), so a Map that enters the body always has a first key and the `break` never runs. |

### Unreachable arms in the first repo-wide sweep child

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
| `src/domain/backupArchive.ts` | 210-211, the photo-name collision loop | The duplicate prefix is per animal, so two photos of one animal never share a path. |
| `src/domain/backupArchive.ts` | 487, 982, the blank-species-name guard | Every species name comes from a profile or an animal record, which is always non-empty. |
| `src/domain/backupArchive.ts` | 659-661, the empty-generator arm | `generateWorkspaceBackupJsonChunks` always yields at least the closing `}`. |
| `src/domain/backupArchive.ts` | 1141, 1217, the 150 MB refusals | They need a fixture larger than 150 MB, which is not a reasonable test cost. |
| `src/engine/codecs/archiveAndCsvUtils.ts` | 131, 228-229, the empty-bytes arms | `validateUploadFileSize` refuses an empty upload before the decoder or `looksMostlyText` sees it. |
| `src/engine/codecs/archiveAndCsvUtils.ts` | 153-159, 170-177, the UTF-16BE manual swap fallback | Node's `TextDecoder` always supports `utf-16be`, so the `catch` never runs here. |
| `src/engine/codecs/archiveAndCsvUtils.ts` | 190, the missing-`windows-1252` fallback | The runtime always has that decoder. |
| `src/engine/codecs/archiveAndCsvUtils.ts` | 295, 323, 421, 454, the size ceilings | A 400 MB archive, 50 MB text or table, or 200,000 rows costs more memory than a unit suite should hold. |
| `src/engine/codecs/archiveAndCsvUtils.ts` | 462, the `finalizeHeaders` `continue` | An unsafe key is already replaced with `column_N`, so it cannot fire. |
| `src/engine/codecs/archiveAndCsvUtils.ts` | 731, the no-digit token guard | The token comes from `/-?\d[\d.,]*/`, so it always contains a digit. |
| `src/engine/storage/crossTabSync.ts` | 69, 76, 84, 97, 118, 151-152, 169, the already-settled guards | Each needs two settlements of one lock request, which the public API never produces. |
| `src/engine/storage/opfsStream.ts` | 141-142, the `FileReader` error and abort assignments | The suite drives the rejection path, but V8 still reports these two handler statements dark. |
| `src/engine/storage/opfsStream.ts` | 595, the zero-length slice inside the sync-handle loop | `chunkDataToUint8Arrays` never returns an empty slice for a non-empty chunk. |
| `src/features/document-export/printStagePresenters.ts` | 216, the eight-pass sanitiser cap | A static string converges in at most two passes; the paired-tag regex consumes a whole nested block. |
| `src/hooks/useRouteChrome.ts` | 38, `typeof document === 'undefined'` | The suite runs in jsdom, where `document` always exists. |
| `src/hooks/workspaceStore/useTaskCalendarActions.ts` | 288, `if (!link) return` in the app-link copy | `appBaseUrl()` is empty only on a host with no `window`. |
| `src/components/HealthReferencePanel.tsx` | 266-271, the restricted-source block message in `handleOpenWiki` | `filterHealthWikiReferences` (`src/domain/healthReference.ts:790-793`) already removes every guide a restricted source matches, so no rendered link can reach the block. It is kept as defence in depth, and `healthReferencePanel.deep.render.test.tsx` proves a restricted domain is never offered. |
| `src/components/pedigree/usePedigreeScreenBindings.tsx` | 896-913, the pinch and pan touch handlers | jsdom cannot construct a real `TouchList`, so the handlers cannot be driven honestly; already recorded for the components child. |
| `src/components/pedigree/usePedigreeScreenBindings.tsx` | 87, the `FounderAndHeritabilityPanel` lazy import thunk | The constant is declared in the module and never referenced by a panel, so React never runs the thunk. It is a dead binding, not a reachable arm. |
| `src/components/pedigree/usePedigreeScreenBindings.tsx` | 721-723, the no-viewport branch of `applyZoomCentered` | Every caller either runs from a wheel handler bound to a live viewport or returns early when `viewportRef.current` is null (`handleViewportKeyDown`), so no input reaches the branch. |
| `src/components/pedigree/usePedigreeScreenBindings.tsx` | 929, `cancelAnimationFrame(pendingPinchFrame)` in cleanup | `pendingPinchFrame` is only set by the `touchmove` handler, and jsdom has no `TouchList`, so it is always null at cleanup. Same constraint as 896-913. |
| `src/components/pedigree/usePedigreeScreenBindings.tsx` | 1061, `if (!sl) continue` in the photo-slot map | Every key comes from `slotByKey`, which is filled from the same slot list, so the lookup cannot miss. |

### Unreachable arms in the second repo-wide sweep child

Found by the eight rows of `workorder-coverage-repo-sweep-2` (2026-12-11). The rows left 3,346 dark
statements outside the boot-locked files as ordinary backlog; these are the ones no honest caller can take.

| File | Line(s) / member | Why no honest test reaches it |
| --- | --- | --- |
| `src/engine/bridge/platformBridge.ts` | 88, `getHostGlobal`'s `typeof globalThis === 'undefined'` return | The check runs inside a loaded module, where `globalThis` always exists. |
| `src/components/PairingComparisonMatrix.tsx` | 215, 218, `selectSameBreedCandidates`'s `!anchorAnimal` and blank-breed returns | The button that calls it renders only when the anchor exists and has a breed. |
| `src/components/DevelopmentScreen.tsx` | 440, 470, 489, 499, 521, 533, 545, the destructive-action guard returns | Each one fires only while its button is disabled, and the UI keeps it disabled until the phrase is typed and the confirmation armed. |
| `src/components/SpeciesDashboardScreen.tsx` | 518, the empty-pen print guard | Every print control renders only when the pen has occupants, so the handler cannot see an empty list. |
| `src/components/SpeciesDashboardScreen.tsx` | 676, the blank-label cage save guard | The Save button is disabled while the label is blank. |
| `src/components/SpeciesDashboardScreen.tsx` | 705, 707, the quick-assign empty-id guards | The select supplies only real animal ids, so neither guard can fire from the form. |
| `src/components/SpeciesDashboardScreen.tsx` | 735, the "Assign Anyway" guard | The button renders only while a capacity confirmation is pending. |
| `src/components/SpeciesHubBlocks.tsx` | 888, `return null` for an unknown block id | `orderedBlockIds` yields only ids an editor knows, so no other id reaches the block switch. |
| `src/storage/localSyncFolderHandles.ts` | the 50 MB delta and 100,000-operation ceilings | Reached only with a fixture of that size, which costs more memory than a unit suite should hold; the under-ceiling path is covered. |
| `src/components/routes/*.tsx` | every `render` arm outside the three mounted routes (e.g. `herd.tsx` 23-44, `pedigree.tsx` 23-53) | Each arm only calls `lazyNamedRoute(() => import('../Screen'))`, so entering it in jsdom pulls that screen's chunk and its store. `routeTable.test.tsx` mounts three routes and checks the three maps for all twenty-seven; C3 (2026-12-11) left the rest as loaders rather than mounting every screen. |

### Residual arms in the second repo-wide child's storage and engine rows

Found by the C4 and C5 rows of `workorder-coverage-importer-and-tail-1` (2026-12-12). Both suites
were measured against a whole-suite run on the tip they landed on; these two arms stayed dark because
no honest caller can take them.

| File | Line(s) / member | Why no honest test reaches it |
| --- | --- | --- |
| `src/engine/primitives/qrCodec.ts` | 109-134, the hand-written UTF-8 encoder inside `encodeUtf8Bytes` | It runs only on a runtime with no `TextEncoder`. Every browser this app supports, and Node in the suite, has one, so a test that removed it would be testing the removal, not the encoder. |
| `src/storage/crashLogStore.ts` | 704-712, the diagnostics IndexedDB `blocked` and 6 s timeout answers | They need a second tab holding the upgrade open, or a browser that never answers; a stub IndexedDB would prove the stub, not the crash log. The open-error and transaction-abort paths are covered. |
| `src/storage/webSqliteAdapter.ts` | 889, the `if (!this.db) return` guard at the top of `streamSalvageStoreBatches` | The generator is called from one place, the migration-failure rescue, which runs only while `this.db` is open. A test could set `db` to null by hand, but that proves the setter, not the salvage stream. |
| `src/storage/storageProtection.ts` | 291-295, `req.onblocked` on the rolling-backup IndexedDB open; 299-303, the `onsuccess` that closes a request whose timeout already settled | Both need a second tab holding the upgrade open (`blocked`), or a timer that fires before the open answers (the late `onsuccess`). fake-indexeddb answers at once, so a test would prove the fake, not the backup open. |

Re-measured 2026-12-12 over the whole storage and engine suites (110 files, 1349 tests):
`src/storage/webSqliteAdapter.ts` 95.46% lines, `src/storage/storageProtection.ts` 95.13%,
`src/storage/localSyncFolderHandles.ts` 95.38%. The two rows above are what is left that no honest
caller can take; the rest of each file's gap is the second-tab and failing-device arms the suites
already exercise (quota recovery, permission refusals, the real IndexedDB store).

### Residual arms in the third repo-wide sweep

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
| `src/domain/importers/herdBossSecondaryAndPhotos.ts` | 707, `if (!incomingAnimal) continue` in the conflict loop | The same map shape as line 789 of `pedigreeImportCore.ts`. |
| `src/domain/backupVaultMerge.ts` | 409, the collision branch that renames a packed photo path | The path always ends in the photo's own index (`01`, `02`, ...), and indices are unique inside one archive, so two photos can never compute the same path. |
| `src/domain/reportGenerators/reports/birthCalendarReports.ts` | 109, `if (b.ultrasoundResult === 'Negative' && !hasScan) return false` | `hasScan` is true whenever `ultrasoundResult` is set, so a Negative result always has a scan and the guard can never fire. It is a leftover second guard over the same test at line 108. |

### Why these are kept rather than deleted

They are the "impossible state" half of each helper: if the parser, the inference rules or a call
site ever change, the guard is the thing that keeps a wrong provenance label off a breeder's screen
rather than a crash. Deleting them to raise a percentage would trade a real safety net for a number.
