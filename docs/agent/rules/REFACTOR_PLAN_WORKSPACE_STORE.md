SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Refactor plan: `useWorkspaceStore`

Plan only. No code changed. Measured on `main` at `107338f3`, 2026-12-12.

## PART 1 — FOR HUMANS

The big store is already split into slices. The 1,436 lines left are the assembly: it builds the state,
hands each slice its ports, and returns the one object every screen reads. It is long, and it is guarded
by two tests that stop it growing back. Cutting more of it is tidying, not repair.

## PART 2 — FOR AI / DEVELOPERS

### What the file is

`src/hooks/useWorkspaceStore.ts` is 1,605 lines. The hook runs from line 165 to 1,601, so its **body is
1,436 lines**. It does five things:

1. **State and refs** (165–319, ~155 lines): route, species, selection, notices, the snapshot ref and the
   write queue.
2. **Persistence primitives** (320–440, ~121): `enqueueStoreMutation`, `recordOutboxOps`,
   `reportPersistenceFailure`. The boundary test pins these inline on purpose.
3. **Wiring calls** (441–1365, ~925): one call per slice — routing, species, backup meta, reload, settings,
   species backup, entity CRUD, breeding, care logs, shows and feed, ledger and money, sync, backups and
   restores, photo footprint, pedigree controls.
4. **The banner rule** (1357–1365): which of err/notice/scheme warning shows.
5. **The public surface** (1366–1601, **236 lines**): the return literal, about 200 keys.

### The seams already cut

`src/hooks/workspaceStore/` holds the extracted parts: `slicePorts.ts`, `storeFacades.ts`,
`entityCrudController.ts`, `backupImportController.ts`, `restoreOrchestrator.ts`, `backupReminder.ts`,
`deepLinkRouteNotice.ts`, `startupSchemaNotice.ts`, `collection*Actions.ts`. Two tests keep the shape:

- `src/hooks/__tests__/storeSliceBoundary.test.ts` — no inline block over **80 lines**, and it names the
  blocks that must stay inline (`sliceCorePorts`, `enqueueStoreMutation`, `recordOutboxOps`,
  `reportPersistenceFailure`). It passes today, so **nothing in the body is over 80 lines**.
- `src/hooks/__tests__/storeContract.test.ts` — freezes the returned keys in `storeContract.keys.json`,
  which is why a move that drops a key fails here and not in a screen.

### Cuts worth making, in order

| # | Cut | Lines it touches | Buys | Breaks if rushed |
| --- | --- | --- | --- | --- |
| 1 | Backups, restores and wipe → a `useBackupSliceWiring` beside `backupImportController` | 1195–1312 (118) | ~100 | Restore and wipe are the one path where a mistake loses a breeder's data. `restoreOrchestrator.test.ts`, `sqliteRestoreAndBootRouting.test.tsx` |
| 2 | Routing, address bar, back stack, deep-link notice → `useRoutingSliceWiring` | 459–617 (159) | ~140 | Boot lands on the wrong screen. `workspaceShellEffects.test.tsx`, `deepLinkRouteNotice.test.ts` |
| 3 | Species, landing pin, settings toggles, species backup and migration | 655–695, 831–931 (~186) | ~160 | A hidden or renamed species loses its landing. `storeFacades.test.ts`, species suites |
| 4 | Sync: P2P, cloud folder, manual sync | 1120–1194 (75) | ~65 | Two devices disagree. `workspaceStoreIntegration.test.tsx`, sync suites |
| 5 | The return literal | 1366–1601 (236) | 0 — keep | Every screen reads it. Moving it means editing `storeContract.keys.json` in the same commit, or the gate goes red |

Order 1 → 2 → 4 → 3. Each step is one commit, and each must leave `storeSliceBoundary` and
`storeContract` green before the next starts. The return literal is not a cut; it is the contract.

### What could break

- A dropped or renamed key is a silent runtime break in a screen with no test: `storeContract` is the only
  guard, so its snapshot moves in the same commit, never after.
- Hook order and closure dependencies: a slice that reads a ref the store declares later becomes a
  `undefined` at runtime with no type error.
- The boot path: `sqliteRestoreAndBootRouting` and `workspaceShellEffects` cover it, and the boot-entry
  lock covers the entry files, not this one.

### What it buys

Three cuts would bring the body from 1,436 to roughly **1,130 lines** and leave five named wiring modules
instead of one long assembly. That is a readability gain for the next agent, not a fix.

## Cut 1, done: backups, restores and wipe

`src/hooks/workspaceStore/useBackupRestoreSlice.ts` now wires `useSyncActions` and
`useBackupFileTransfers` once, and the store calls it one time. One effect moved with them, the
`scheduleBackgroundCloudSync` ref hand-off, and it keeps the same deps, so behaviour is unchanged and
`storeContract.keys.json` did not move.

| | Lines |
| --- | --- |
| Body before | 1,436 |
| Body after | **1,419** |
| Bought | **17** |

**The plan predicted about 100 and the cut bought 17.** The section was 118 lines, but most of it was two
dependency literals listing about 30 store values each; merging them into one literal removed only the
shared keys. The remaining keys are plain names a reviewer can read in one place, and shrinking them
further would need adapter functions or casts for the five keys the two hooks type differently, which is
exactly the kind of change that alters behaviour by accident. So the next three cuts should be judged on
what they buy, not on the estimate above: routing looks the better first cut now, because its wiring reads
`routeHistoryRef`, `skippedHistoryRouteRef` and the notice setters, not a 30-key object.

## `pdfExporter.ts`, split and proven byte for byte

`src/domain/pdfExporter.ts` was 2,098 lines and is now a **56-line entry** that re-exports the same names
and signatures, so no caller moved. The printed work sits in five files under `src/domain/pdf/`:

| File | Lines | What it prints |
| --- | --- | --- |
| `pdf/pedigreePdf.ts` | 1,121 | The pedigree chart: page ops, header, ancestor table, footer, assembled objects, and the cell layout that feeds them |
| `pdf/breedingCertificatePdf.ts` | 339 | The Official Breeding Certificate |
| `pdf/petBirthCertificatePdf.ts` | 265 | The companion Birth Certificate keepsake |
| `pdf/htmlDocumentPdf.ts` | 209 | A printable HTML document, such as the herd roster sheet |
| `pdf/blankPedigreePdf.ts` | 298 | The blank pedigree sheet filled in by hand |

The only shared code that had to travel is `createPedigreePageOps`, exported from `pedigreePdf.ts` and
imported by the two certificate printers.

**Byte comparison.** `src/domain/__tests__/pdfExporterByteIdentity.test.ts` builds a pedigree, a breeding
certificate and a roster sheet from fixed data with the clock frozen by `vi.setSystemTime` — the
pedigree prints `Generated <date>` and the certificate prints `Issued <date>`, and the writer takes no
random source, so no other value varies. The three SHA-256 digests were captured **before** the split and
the same three passed **after** it: `4ca5e3c5…` pedigree, `9fed222c…` certificate, `e3fe88f7…` roster. The
test stays in the tree, so a future change that moves any printed byte fails and names the document.

`npm run verify` exit 0 with **604 of 604 test files**, build exit 0, every chunk budget held, ceiling
4,488 unmoved.

## The 13 files over 2,000 lines: measured today, the list is stale

The finding comes from `spaghetti-audit` and named 10 screens and 3 domain files. Measured on
`107338f3`, every one of them is under the line:

| File | The finding said | Today |
| --- | --- | --- |
| `SettingsAndSyncScreen.tsx` | 2,907 | 362 |
| `ImportExportHubScreen.tsx` | 2,824 | 788 |
| `JudgeNotebookScreen.tsx` | 2,822 | 897 |
| `DevelopmentScreen.tsx` | 2,789 | 764 |
| `ClientCrmScreen.tsx` | 2,670 | 853 |
| `FeedLedgerScreen.tsx` | 2,559 | 175 |
| `PedigreeScreen.tsx` | 2,471 | 57 |
| `BreedingScreen.tsx` | 2,392 | 447 |
| `rationales.ts` | 3,715 | gone |
| `models.ts` | 3,565 | 24 |
| `geneticsEngine.ts` | 2,724 | 60 |

Those were split by other chats. The real list over 2,000 lines today is **two files**:

1. `src/domain/pdfExporter.ts` — 2,098 lines of layout and drawing logic. Worth doing first: real logic,
   one output, and a printable export is something a breeder holds in their hand.
2. `src/components/__tests__/componentsBindingBacklogResiduals.test.tsx` — 2,004 lines of tests. Worth
   doing second: no product risk, only blame noise, and splitting it is mechanical.

None of these, and no screen file, is mostly data or a type table today.
