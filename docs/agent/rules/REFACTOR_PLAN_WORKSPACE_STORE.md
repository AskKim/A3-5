SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Refactor plan: `useWorkspaceStore`

Plan and status record. Started on `main` at `107338f3`, 2026-12-12; Cut 1 landed in `da87032e8` and
the PDF split in `b39fc44d6`. On `main` at `2258499e5` (2026-12-17), row W1 of
`AskKim/staging/plans/workorder-spaghetti-shape-residuals.yaml` is still `[TODO]` and waits on
`decision-w1-store-split`; the remaining cuts wait on that go-ahead.

## PART 1 — FOR HUMANS

The big store is already split into slices. The 1,453 lines left are the assembly: it builds the state,
hands each slice its ports, and returns the one object every screen reads. It is long, and it is guarded
by two tests that stop it growing back. Cutting more of it is tidying, not repair.

## PART 2 — FOR AI / DEVELOPERS

### What the file is

`src/hooks/useWorkspaceStore.ts` is 1,630 lines. The hook runs from line 174 to 1,627, so its **body is
1,453 lines**. It does five things:

1. **State and refs** (174–348, ~175 lines): route, species, selection, notices, the snapshot ref and the
   write queue.
2. **Persistence primitives** (349–474, ~126): `enqueueStoreMutation`, `recordOutboxOps`,
   `reportPersistenceFailure`. The boundary test pins these inline on purpose.
3. **Wiring calls** (475–1373, ~899): one call per slice — routing, species, backup meta, reload, settings,
   species backup, entity CRUD, breeding, care logs, shows and feed, ledger and money, sync, backups and
   restores, photo footprint, pedigree controls.
4. **The banner rule** (1374–1380): which of err/notice/scheme warning shows.
5. **The public surface** (1413–1626, **214 lines**): the return literal, 207 keys.

### The seams already cut

`src/hooks/workspaceStore/` holds the extracted parts: `slicePorts.ts`, `storeFacades.ts`,
`entityCrudController.ts`, `backupImportController.ts`, `restoreOrchestrator.ts`, `backupReminder.ts`,
`deepLinkRouteNotice.ts`, `startupSchemaNotice.ts`, `collection*Actions.ts`. Two tests keep the shape:

- `src/hooks/__tests__/storeSliceBoundary.test.ts` — no hook block (`useEffect`/`useMemo`/`useCallback`)
  over **80 lines**, except `sliceCorePorts`. The test requires `sliceCorePorts`, `enqueueStoreMutation`,
  `recordOutboxOps` and `reportPersistenceFailure` to stay inline; it does not scan the final return
  literal. It passes today.
- `src/hooks/__tests__/storeContract.test.ts` — freezes the returned keys in `storeContract.keys.json`,
  which is why a move that drops a key fails here and not in a screen.

### Cuts worth making, in order

| # | Cut | Lines it touches | Buys | Breaks if rushed |
| --- | --- | --- | --- | --- |
| 1 | **Done** — backups, restores and wipe → `useBackupRestoreSlice.ts` beside `backupImportController` | 1232–1332 (101) | landed `da87032e8`; bought 17 | Done; see "Cut 1, done" below. Restore and wipe are the one path where a mistake loses a breeder's data. `restoreOrchestrator.test.ts`, `sqliteRestoreAndBootRouting.test.tsx` |
| 2 | Routing, address bar, back stack, deep-link notice → `useRoutingSliceWiring` | 493–651 (159) | ~140 | Boot lands on the wrong screen. `workspaceShellEffects.test.tsx`, `deepLinkRouteNotice.test.ts` |
| 3 | Species, landing pin, settings toggles, species backup and migration | 689–729, 867–967 (~142) | ~160 | A hidden or renamed species loses its landing. `storeFacades.test.ts`, species suites |
| 4 | Sync: P2P, cloud folder, manual sync | 1157–1231 (75) | ~65 | Two devices disagree. `workspaceStoreIntegration.test.tsx`, sync suites |
| 5 | The return literal | 1413–1626 (214) | 0 — keep | Every screen reads it. Moving it means editing `storeContract.keys.json` in the same commit, or the gate goes red |

Remaining order: 2 → 4 → 3; routing is the next cut. Each step is one commit, and each must leave
`storeSliceBoundary` and `storeContract` green before the next starts. The return literal is not a cut;
it is the contract.

### What could break

- A dropped or renamed key is a silent runtime break in a screen with no test: `storeContract` is the only
  guard, so its snapshot moves in the same commit, never after.
- Hook order and closure dependencies: a slice that reads a ref the store declares later becomes a
  `undefined` at runtime with no type error.
- The boot path: `sqliteRestoreAndBootRouting` and `workspaceShellEffects` cover it, and the boot-entry
  lock covers the entry files, not this one.

### What it buys

Three remaining cuts would bring the body from 1,453 to roughly **1,088 lines** and leave five named
wiring modules instead of one long assembly. That is a readability gain for the next agent, not a fix.

## Cut 1, done: backups, restores and wipe

`src/hooks/workspaceStore/useBackupRestoreSlice.ts` now wires `useSyncActions` and
`useBackupFileTransfers` once, and the store calls it one time. One effect moved with them, the
`scheduleBackgroundCloudSync` ref hand-off, and it keeps the same deps, so behaviour is unchanged and
`storeContract.keys.json` did not move.

| | Lines |
| --- | --- |
| Body before (`107338f3`) | 1,436 |
| Body after the cut (`da87032e8`) | **1,419** |
| Bought | **17** |
| Body now (`2258499e5`) | **1,453** (+34 since the cut) |

**The plan predicted about 100 and the cut bought 17.** The section was 118 lines, but most of it was two
dependency literals listing about 30 store values each; merging them into one literal removed only the
shared keys. The remaining keys are plain names a reviewer can read in one place, and shrinking them
further would need adapter functions or casts for the five keys the two hooks type differently, which is
exactly the kind of change that alters behaviour by accident. So the next three cuts should be judged on
what they buy, not on the estimate above: routing looks the better first cut now, because its wiring reads
`routeHistoryRef`, `skippedHistoryRouteRef` and the notice setters, not a 30-key object.

## `pdfExporter.ts`, split and proven byte for byte

`src/domain/pdfExporter.ts` was 2,098 lines and is now a **56-line entry** that re-exports the same names
and signatures, so no caller moved. The printed work and its helpers sit in eight files under
`src/domain/pdf/`:

| File | Lines | What it prints |
| --- | --- | --- |
| `pdf/pedigreePdf.ts` | 1,123 | The pedigree chart: page ops, header, ancestor table, footer, assembled objects, and the cell layout that feeds them |
| `pdf/breedingCertificatePdf.ts` | 367 | The Official Breeding Certificate |
| `pdf/petBirthCertificatePdf.ts` | 280 | The companion Birth Certificate keepsake |
| `pdf/htmlDocumentPdf.ts` | 209 | A printable HTML document, such as the herd roster sheet |
| `pdf/blankPedigreePdf.ts` | 315 | The blank pedigree sheet filled in by hand |
| `pdf/pdfDocument.ts` | 48 | The shared PDF 1.4 object, xref and trailer writer |
| `pdf/pdfPrimitives.ts` | 256 | The shared byte and text helpers: WinAnsi, width, wrap and encoders |
| `pdf/printPageFill.ts` | 106 | The shared text-fit and page-fill rules (PRINT-SHRINK and PRINT-FILL) |

Shared code includes `createPedigreePageOps`, exported from `pedigreePdf.ts` and imported by the two
certificate printers, plus the helpers `pdfDocument.ts`, `pdfPrimitives.ts` and `printPageFill.ts`.
`pdfExporter.ts` also re-exports from `./pdfPrintability`.

**Byte comparison.** `src/domain/__tests__/pdfExporterByteIdentity.test.ts` builds a pedigree, a breeding
certificate and a roster sheet from fixed data with the clock frozen by `vi.setSystemTime` — the
pedigree prints `Generated <date>` and the certificate prints `Issued <date>`, and the writer takes no
random source, so no other value varies. Before the split the three SHA-256 digests were captured, and
at the split (`b39fc44d6`) the same three passed **after** it: `4ca5e3c5…` pedigree, `9fed222c…`
certificate, `e3fe88f7…` roster. Later deliberate print changes moved the certificate to `23a3659d…`
(PRINT-SHRINK/PRINT-FILL) and the pedigree to `f6b9d400…` (the document depth rule); the roster is
still `e3fe88f7…`. The test stays in the tree, so a future change that moves any printed byte fails and
names the document.

At `b39fc44d6`, `npm run verify` exited 0 with **604 of 604 test files**, build exit 0, every chunk
budget held and ceiling 4,488 unmoved. The current tree at `2258499e5` has **803 test files**;
re-run `npm run verify` before quoting a current count.

## The 13 files over 2,000 lines: measured today, the list is stale

The finding comes from `spaghetti-audit` and named 13 files (10 screens and 3 domain files). The 11
files checked below are under the line on `main` at `2258499e5`:

| File | The finding said | Today |
| --- | --- | --- |
| `SettingsAndSyncScreen.tsx` | 2,907 | 357 |
| `ImportExportHubScreen.tsx` | 2,824 | 863 |
| `JudgeNotebookScreen.tsx` | 2,822 | 897 |
| `DevelopmentScreen.tsx` | 2,789 | 757 |
| `ClientCrmScreen.tsx` | 2,670 | 704 |
| `FeedLedgerScreen.tsx` | 2,559 | 175 |
| `PedigreeScreen.tsx` | 2,471 | 57 |
| `BreedingScreen.tsx` | 2,392 | 468 |
| `rationales.ts` | 3,715 | gone |
| `models.ts` | 3,565 | 25 |
| `geneticsEngine.ts` | 2,724 | 52 |

Those were split by other chats. The only tracked source file over 2,000 lines today is **one file**:

1. `src/components/__tests__/componentsBindingBacklogResiduals.test.tsx` — 2,113 lines of tests. Worth
   doing: no product risk, only blame noise, and splitting it is mechanical.

`src/domain/pdfExporter.ts` is already a 56-line entry after the split.

None of these, and no screen file, is mostly data or a type table today.
