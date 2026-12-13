# Code Spaghetti Audit — working findings log

## PART 1 — FOR HUMANS

This is the record of a deep clean-up of the app's source: the measurements taken, the structural
problems found, and what each fix changed. Every queue item is closed. The file stays as evidence for
the ratchets and budgets the fixes left behind.

Read every size below as history: it is what `verify:chunks` measured at the date and commit named on
its own line, and a line that does not name its build (keeper build or dev preview, and the base path)
is a record of a tree that no longer exists, never a current figure.

## PART 2 — FOR AI / DEVELOPERS

| Field | Value |
| --- | --- |
| Status | **Complete** — the Q1→Q7 queue and A1 landed (IMP-274…282), Round 7 mapped the 25 chunk cycles the allowlist then held, and IMP-427 has since emptied `scripts/chunk-cycle-allowlist.json`; the ratchet rows hold the post-fix numbers measured on 2026-12-02 |
| First scan | 2026-11-29 |
| Scope | `src/` only: 489 `.ts`/`.tsx` files, 246,440 lines, measured on `e576c46` before any fix |
| Companion plan | none — the handoff was deleted in the run that finished Q7, per the AGENTS finished-plan rule |
| Owner decision | approved 2026-11-29 — the full queue was executed in order |

This file is the storage for every finding so far. It began as a **measurement log, not a plan**; the
owner then approved the queue below, and each fix re-measured its own ratchet row in the same change.
Nothing here is still waiting on a decision: every thread this log opened is now closed, and the tail of
the file records what each round produced.

## How these numbers were produced

Read-only analysis. No dependencies installed, no build, no gate runs — every number comes from
`grep`/`wc`/small throwaway Node scripts parsing `src/` (scripts lived in `/tmp`, not committed; the
algorithms are described below so they can be recreated in minutes).

| Measurement | Method |
| --- | --- |
| File size / line totals | `find src -name '*.ts*' -print0 \| xargs -0 wc -l` |
| Import graph, fan-in / fan-out | Parse `import … from '…'` + `export … from '…'`, resolve `@engine`/`@domain`/`@app`/`@features`/`@/` aliases and relative paths to `src/` files, then count edges |
| Module cycles | Tarjan SCC over that import graph — **0 components larger than one file** |
| Cross-layer edges | Group edges by `src/<layer>` on both ends |
| Function size / branches | Brace-matching from `function` / `const x = (…) =>` declarations; longest span, count of `if`/`else if`/`case` |
| Nesting | Max `{` depth per file; lines indented ≥24 spaces |
| Copy-paste (cross-file) | Normalize each function body (strip comments, strings → `S`, numbers → `N`, identifiers → `I`, keep keywords), hash, group equal hashes — **1,867 functions compared** |
| Copy-paste (in-file) | Sliding 10-line windows over non-blank, non-comment lines, normalized on whitespace, report windows appearing 2+ times |
| Dead exports | Every `export function/const/class` name, searched as `\bname\b` across all repo `.ts/.tsx/.js/.mjs/.cjs/.json` outside the defining file |
| Exact duplicate evidence | `grep -A`/`sed -n` on each cited site — every claim below was eyeballed in source |

Caveat that matters: window-based repetition counts **inflate** on repetitive data (registry entries,
seed rows) and on long single blocks. Concrete duplicate sites are cited instead of raw counts
wherever the count was an artifact; see [Corrections](#corrections--false-leads).

## S1 — Tangles that cause bugs, not just reading pain

### 1.1 The god hook: `src/hooks/useWorkspaceStore.ts`
| Metric | Value |
| --- | --- |
| File | 6,534 lines |
| One exported function | `useWorkspaceStore` — **6,101 lines** (starts [line 432](../src/hooks/useWorkspaceStore.ts#L432)) |
| Returned object | **187 keys** ([line 6325](../src/hooks/useWorkspaceStore.ts#L6325)) |
| Whole-app state type | `export type WorkspaceStore = ReturnType<typeof useWorkspaceStore>` ([line 6533](../src/hooks/useWorkspaceStore.ts#L6533)) |
| Imports | 73 (highest fan-out in `src/`); 30 modules import it |
| Hooks inside | 37 `useState`, 133 `useCallback`, 18 `useEffect` |
| Structure | 48 `// =====` banner sections; 28 slice files under [`src/hooks/workspaceStore/`](../src/hooks/workspaceStore/) already exist, but the facade still threads their ports by hand |
| Dynamic imports | **34 `await import()` sites** inside this one function |

Dynamic-import targets inside the store: `sampleData` ×7, `syncAndExports` ×4, `photoMaintenance` ×3,
`feedInventory` ×3, plus `scheduler`, `bench`, `economicsLedger`, `clientCrm`, `speciesMigration`,
`archiveInspector`, `backupArchive`, `p2pSyncProtocol`, `importers/conflictResolver`,
`storage/weatherForecast`, `storage/vetDocsFolder`, `storage/offThreadWorkerClient`,
`app/pedigreeCalendarClient`. Repo-wide there are 73 dynamic imports across 13 files.

Consequence: the store's real dependency graph is part static, part string-addressed at runtime. That
is the direct reason [`scripts/chunk-cycle-allowlist.json`](../scripts/chunk-cycle-allowlist.json)
needs 25 ratcheted cycles and why `verify:chunks` exists.

### 1.2 Functions larger than most whole modules
| Function | Site | Size |
| --- | --- | --- |
| `buildReportBody` | [reportGenerators.ts:400](../src/domain/reportGenerators.ts#L400) | **2,477 lines**, 112 branch statements, 28 report-kind dispatch sites |
| `parseBarnBackupJson` | [syncAndExports.ts:726](../src/domain/syncAndExports.ts#L726) | **998 lines** |
| `simulatePairingGenetics` | [geneticsEngine.ts:2180](../src/domain/geneticsEngine.ts#L2180) | 261 lines |
| `classifyHerdBossTable` | [herdBossImporter.ts:578](../src/domain/importers/herdBossImporter.ts#L578) | 170 lines |

### 1.3 The CSV escaper has a second, unsafe implementation
- Canonical: [`escapeCsvCell`](../src/engine/codecs/textFormats.ts#L38) → `escapeCsvCellWithLimit` →
  `sanitizeCsvFormulaCell` + `sanitizePlainText` + 20,000-char cap.
- Feature wrapper: [`features/csv-exporter/csvExporter.ts:32`](../src/features/csv-exporter/csvExporter.ts#L32)
  → same function, different cap.
- **Fork (fixed 2026-11-29, IMP-274/Q1)**: `domain/feedInventory.ts` defined its own RFC-4180-only
  `escapeCsvCell` — no formula sanitization, no length cap — and the feed-ledger builder used *that*
  copy at the old lines 707/711.

  The one-line fix — import `escapeCsvCell` from `@engine/codecs/textFormats`, the codec `csvExport.ts`
  and `mileageTaxLog.ts` already use — passed `npx tsc --noEmit`, the full suite (187 files / 1,614
  tests) and every invariant gate, but **`verify:chunks` rejected it**: boot closure 31 → 32 chunks and
  1,189 → 1,190 KiB by gaining `binaryEncoding`, because `textFormats → primitives/sanitization →
  fflate` and `feedInventory` is statically reachable from boot (`FeedLedgerScreen`,
  `SpeciesDashboardScreen`, `feedTagOcr`). That attempt was reverted.

  **Landed shape:** `src/engine/codecs/csvCells.ts` now owns `sanitizePlainText`,
  `sanitizeCsvFormulaCell`, `escapeCsvCellWithLimit`, `escapeCsvCell` and the two CSV constants as a
  leaf module with no `fflate`/DOM/Node imports; `primitives/sanitization.ts` and
  `codecs/textFormats.ts` re-export the same symbols (no caller changes) and `feedInventory` imports
  the leaf. Measured after `npm run build`: chunks 106, cycles 25 (allowlist untouched), boot closure
  **31 chunks / 1,189 KiB with `csvCells` replacing `textFormats`** — no boot growth — and static
  edges 621 → 628, widened deliberately to 632 in `scripts/chunk-budget.json`. Local CSV escaper
  definitions drop 4 → 3.

### 1.4 Screens take the whole store, 20–51 props at a time
Prop counts from each component's own destructure:

| Component | Props |
| --- | --- |
| [SpeciesDashboardScreen](../src/components/SpeciesDashboardScreen.tsx#L245) | **51** |
| [HerdScreen](../src/components/HerdScreen.tsx#L235) | **41** |
| [DevelopmentScreen](../src/components/DevelopmentScreen.tsx#L214) | **38** (+ 37-field `DevelopmentScreenProps`) |
| [SettingsAndSyncScreen](../src/components/SettingsAndSyncScreen.tsx#L254) | **31** (+ 33-field `SettingsAndSyncScreenProps`) |
| PrintPreviewModal / ImportExportHubScreen / UnifiedBackupVaultPanel / HomeSpeciesScreen / SchedulerGantt | 28 / 26 / 21 / 20 / 20 |

[`App.tsx`](../src/App.tsx#L1492) (2,401 lines) wires them field by field
([HerdScreen block](../src/App.tsx#L1575)).

And the refactor to stop this was started and abandoned: [`storeFacades.ts`](../src/hooks/workspaceStore/storeFacades.ts)
defines `Pick<>` facades plus identity selectors, but `selectShellFacade`, `selectPhotoFacade`,
`selectBackupFacade`, `selectSyncFacade`, `selectSpeciesFacade`, `selectCalendarFacade` and 2 more are
**referenced nowhere in the repo**. The types landed; no screen uses them.

### 1.5 One "reset on species switch" effect, copied into 10 screens
`}, [speciesProfile.name]);` appears at:
[BenchScreen:141](../src/components/BenchScreen.tsx#L141),
[FacilityPenBoard:174](../src/components/FacilityPenBoard.tsx#L174),
[CoatExplorerSandbox:87](../src/components/CoatExplorerSandbox.tsx#L87) and
[:495](../src/components/CoatExplorerSandbox.tsx#L495),
[GrowthAndSurvivalLab:182](../src/components/GrowthAndSurvivalLab.tsx#L182),
[FeedLedgerScreen:307](../src/components/FeedLedgerScreen.tsx#L307),
[BreedingScreen:223](../src/components/BreedingScreen.tsx#L223),
[PairingComparisonMatrix:92](../src/components/PairingComparisonMatrix.tsx#L92),
[HerdScreen:318](../src/components/HerdScreen.tsx#L318),
[SpeciesDashboardScreen:620](../src/components/SpeciesDashboardScreen.tsx#L620).

Each reset a different subset of local setters (GrowthAndSurvivalLab cleared eight fields, others four
or five), and **three suppressed the missing-dependency warning** (`eslint-disable-line
react-hooks/exhaustive-deps`) — the same suppressed-dependency pattern in 3 files. "Switch species"
therefore behaved differently per screen, and stale fields were invisible to the compiler.

**Fixed 2026-11-29 (IMP-274).** All ten now call `useSpeciesReset(speciesName, reset)`
([useSpeciesReset.ts](../src/utils/useSpeciesReset.ts)): the hook owns the trigger, each screen keeps
its own field list, and the callback is read through a ref, so no suppression is needed. Re-measured:
**10 copies → 1 hook, 3 suppressions → 0**. The hook is its own shared chunk, so the chunk graph moved
to 107 chunks / 635 static edges / 144 precache entries with the boot closure unchanged at 31 chunks /
1,190 KiB — recorded raises, not silent drift.

## S2 — Duplication and silent failure

### 2.1 Same helper, multiple implementations
| Helper | Copies | State |
| --- | --- | --- |
| `escapeCsvCell` | engine, features, domain | see 1.3 — one is unsafe |
| `parseIsoUtcMs` | ~~growthAnalytics:191, pedigreeAnalytics:614, reportGenerators:129~~ — **fixed, IMP-274** | three different validations, and the report copy omitted `.trim()`, so padded dates parsed in analytics but not in reports. Now one exported parser in [models.ts](../src/domain/models.ts) (the module all three already import), pinned by `modelsDateParsing.test.ts` |
| `escapeHtml` | batchPrint:277, binder:121, syncAndExports:1748 | three identical one-line wrappers over `escapeSafeHtml` |
| `toUint8Array` | engine/bridge/desktopBridgeAdapter, engine/bridge/platformBridge, native/pedigreeBridge | same coercion copied per bridge |

### 2.2 Copy-pasted blocks inside single files
- [SpeciesDashboardScreen](../src/components/SpeciesDashboardScreen.tsx#L2200): the drag-block shell
  `<section key={blockId} {...dragProps} className={cardClass}>` + handle + header appears at
  **2200, 2801, 2912, 3491, 3733** (5 copies of a ~20-line block).
- [UnifiedBackupVaultPanel](../src/components/UnifiedBackupVaultPanel.tsx#L395): confirm/cancel restore
  button pair duplicated at **395 and 499**.
- [`useBreeding.ts`](../src/hooks/workspaceStore/useBreeding.ts#L521): the `diffEntityFieldsToOperations`
  task loop triplicated at **521, 603, 821**.
- [`sampleData.ts`](../src/domain/sampleData.ts#L572): the `nextSnapshot: { ...snapshot, animals,
  animalPhotos, cages, breedings }` assembly at **572, 798, 1014**.
- [`backupArchive.ts`](../src/domain/backupArchive.ts#L157): the species-filter + `animalById` +
  `photos` preamble at **157 and 630** (two exporters, ~470 lines apart).

### 2.3 Silent failure in the persistence/diagnostics layer
Empty or comment-only `catch {}` blocks:

| File | Count |
| --- | --- |
| [storage/crashLogger.ts](../src/storage/crashLogger.ts) | 24 |
| [storage/opfsStorage.ts](../src/storage/opfsStorage.ts) | 22 |
| [storage/capturedIdeasStore.ts](../src/storage/capturedIdeasStore.ts) | 19 |
| [storage/webSqliteAdapter.ts](../src/storage/webSqliteAdapter.ts) | 18 |
| [storage/localSyncChannels.ts](../src/storage/localSyncChannels.ts) | 14 |
| [storage/storageProtection.ts](../src/storage/storageProtection.ts) | 12 |
| [utils/es2018Shims.ts](../src/utils/es2018Shims.ts) | 12 |
| [engine/storage/browserProbes.ts](../src/engine/storage/browserProbes.ts) | 11 |

Each is a silenced failure path in the code that guards breeder data.

**Round 4 correction:** the split is **0 truly empty** `catch {}`, **245 comment-only** blocks (the
numbers in this table), and **392 with a body**. The comment-only kind is often a deliberate
capability probe — but nobody has classified which of the 245 are probes and which are swallowed
real failures, so the table is a to-do list, not a verdict.

### 2.4 Listeners added, never removed
| File | add / remove |
| --- | --- |
| [storage/crashLogger.ts](../src/storage/crashLogger.ts) | **6 / 0** |
| [engine/storage/browserProbes.ts](../src/engine/storage/browserProbes.ts) | **3 / 0** |
| [storage/pwaUpdateManager.ts](../src/storage/pwaUpdateManager.ts) | 4 / 2 |
| [storage/storageProtection.ts](../src/storage/storageProtection.ts) | 7 / 5 |

Module-level mutable state outside React: `crashLogger` 9 `let`, `storageProtection` 8,
`pwaUpdateManager` 7, `offThreadWorkerClient` 6, `engine/storage/opfsStream` 4.

### 2.5 25 sanctioned circular chunk edges
[`scripts/chunk-cycle-allowlist.json`](../scripts/chunk-cycle-allowlist.json) ratchets 25 existing
circular chunk dependencies, including a 7-chunk ring:
`capturedIdeasStore <-> domain-foundations <-> index <-> offThreadWorkerClient <-> pedigreeAppWiring <-> storage-sqlite`.
Module-level DFS finds **zero** import cycles, so these are produced by the `manualChunks` grouping in
[`vite.config.ts`](../vite.config.ts) interacting with the static/dynamic split of §1.1. **Round 7
mapped all 25 to the module imports that create them** — see § Round 7 — so an attack on the ratchet
now starts from a module, not from a chunk name.

**Emptied 2026-12-02 (IMP-427).** The structural-debt handoff attacked the ratchet at the module imports Round 7 named: `offThreadWorkerClient` and `capturedIdeasStore` imported the `storage/opfsTempStream` facade for helpers that live in `@engine/storage/opfsStream` (the facade also wires the domain UUID generator, so it dragged `opfsStream` and `domain/models` into chunks that needed neither); `conflictResolver` read `isSampleTestingId` from the demo-data generator; and the `sqlite*` helpers plus `storage/storageAdapter.interface` moved into `storage-sqlite` while `taskMaster`, `journal`, `judgeNotebook`, `mileageTaxLog`, `backupStatus` and `cloudAppFolderSync` joined `domain-foundations`. Every grouping is code its chunk already loaded. Measured after `npm run build`: **117 chunks / 636 static edges / 0 cycles**, boot 30 chunks / 1,262 KiB, precache 147 / 5,832 KiB, largest code chunk 526 KiB — `scripts/chunk-cycle-allowlist.json` is now `[]` and `scripts/chunk-budget.json` was re-recorded with `--write-budget`.

**Measured budget headroom: zero (found while attempting Q1).** `npm run build && npm run
verify:chunks` on a clean tree reports largest chunk 676 KiB (budget 676), precache 7,171 KiB
(budget 7,171) and boot closure 31 chunks / 1,189 KiB (budget 31 / 1,189) — every budget sits exactly
at its limit. Adding one ~1.6 KB improvement-registry entry moved `improvement-registry` to 679 KiB
and precache to 7,174 KiB, failing the gate; reverting the entry restored PASS. Consequence: every
future ledger entry overflows the budget, and no import change can be validated through
`verify:chunks` until headroom exists again (raise with justification, or split the registry prose out
of the boot chunk). **Resolved 2026-11-29 (IMP-274):** `largestChunkKiB` 676 → 688 and `precacheKiB` 7,171 → 7,190, with the boot ceilings left at 31 / 1,189 so boot regressions still fail.

**Split out of the code budgets 2026-11-29 (IMP-274).** The registry chunk carries every entry's prose
and is fetched only when the diagnostics panel opens; since upstream's IMP-243 it is cached on first
use rather than precached. Counting its bytes as code still meant every ledger entry forced a measured
raise of `largestChunkKiB` and `precacheKiB` — four in four Q7 slices, which turned two guardrails into
a record of what the build already did. `chunk-budget.json` now declares
`dataChunks: ["improvement-registry"]` with its own `dataChunkKiB` ceiling (and an optional
`dataPrecacheKiB` for a data chunk that is precached), and `verify-chunk-graph.ts` excludes those
chunks from the code measurements, failing if no data chunk is declared so the split cannot be dropped
silently. Measured on the merged tree: largest **code** chunk 350 KiB (`index`), precache 142 entries /
6,423 KiB, registry data 788 KiB against an 829 KiB allowance, boot 31 chunks / 1,191 KiB. Adding an
entry now moves only the data chunk; both code caps stay where they are.

Raises since, each measured rather than guessed: **IMP-274** needed nothing (the route map stayed
inside 684 KiB and boot 1,189). **IMP-274** moved `largestChunkKiB` 688 → 690 and `boot.maxKiB`
1,189 → 1,190 — the shared date parser lives in the eager domain chunk while the three copies it
replaced sat in lazy ones. **IMP-274** moved `chunkCount` 106 → 107, `staticEdges` 632 → 635 and
`precacheEntries` 143 → 144 for the shared `useSpeciesReset` hook chunk, with boot unchanged.
**IMP-274** is comment-only; its registry entry (like every entry) took `largestChunkKiB` 690 → 694,
while precache landed exactly on its existing 7,190 KiB ceiling. **IMP-274** (storage capability
flags) took 694 → 697 and 7,190 → 7,194. **IMP-274** extracted the shared page shell and **held every budget
it could**: 107 chunks, 635 edges and boot 31 chunks / 1,190 KiB are unchanged; only the registry
entry moved `largestChunkKiB` 697 → 701 and `precacheKiB` 7,194 → 7,197 (144 entries). The shell is
statically reachable from two boot-resident exporters (`judgeNotebook`, `mileageTaxLog`), so as a
standalone shared module it landed as a 32nd boot chunk at 1,191 KiB — the first attempt did exactly
that. Grouping `engine/render/htmlDocument` into the existing `domain-foundations` chunk in
`vite.config.ts` puts the same bytes in a chunk boot already loads, so the allowlist and the boot
ceilings stay untouched; the config line carries the reason, and IMP-274's invariant fails if the
grouping is dropped. Cycles stayed at 25 throughout. **IMP-278** (species backup + migration slice) moved `largestChunkKiB` 350 → 351, `precacheKiB` 6,424 → 6,425 and `boot.maxKiB` 1,191 → 1,192 — the slice module is imported by the store, so its bytes are eager; the data allowance stayed at 830 KiB and the registry facade measured 797 KiB (the five parts are their own chunks since IMP-275). **IMP-279** (entity adapters + conflict alerts) cost the same three ceilings again, all eager: `largestChunkKiB` 351 → 354, `precacheKiB` 6,425 → 6,427, `boot.maxKiB` 1,192 → 1,195; the registry facade then measured 804 KiB, still inside the 830 allowance. **IMP-280** (breeding writes + task save) added 1 KiB to each of `largestChunkKiB` (354 → 355), `precacheKiB` (6,427 → 6,428) and `boot.maxKiB` (1,195 → 1,196) for the same eager-module reason; the registry facade measured 808 KiB of the 830 allowance. **IMP-281** (species purges + task calendar) and then **IMP-282** (shows/feed, the collection writes, sync) kept the eager-module pattern: the three new slice modules moved `largestChunkKiB` 362 → 368, `precacheKiB` 6,435 → 6,441 and `boot.maxKiB` 1,203 → 1,209; the registry facade measured 815 KiB of the 830 allowance, so only prose headroom is left. **IMP-287** (module gating) is the merge of two independently measured branches, so its two ceilings are raised once here rather than inherited: `largestChunkKiB` 370 → 372 for the derived openers in `src/App.tsx` and `dataChunkKiB` 826 → 830 for the entry's prose; measured 371 KiB and 829 KiB. `chunkCount` (112), `staticEdges` (640) and the 25 allowlisted cycles did not move. **IMP-288** (hub and Settings capability gating) reads the module registry from the import/export hub, so the shared `appConfig` module splits out of the shell chunk: `chunkCount` 112 → 113, `staticEdges` 641 → 646, `precacheEntries` 142 → 143, `precacheKiB` 6,447 → 6,448, `boot.maxChunks` 31 → 32 and `boot.maxKiB` 1,214 → 1,215 (the new `appConfig` boot entry), and `dataChunkKiB` 836 → 841 for the entry’s prose; `largestChunkKiB` stayed at 372, measured exactly by `--write-budget` after merging the concurrent slices, cycles unchanged at 25. **IMP-307** (one module per import/export format family) added no imports the shell did not already load, so only prose and the longer module list moved: after merging the startup-hydration slice, `--write-budget` recorded `precacheKiB` 5,207 → 5,212 and `dataChunkKiB` 881 → 885; `chunkCount` (113), `staticEdges` (642), the 22 allowlisted cycles, `precacheEntries` (128) and the boot ceiling (31 chunks / 1,222 KiB) stayed put, and the largest code chunk (377 KiB) is the concurrent hydration slice, not this one. **IMP-315** (native backup doors with every format off, `document-export` retired) touched no code chunk: after merging the boot-count, report-split, rescue-dump and stamp-helper slices, `--write-budget` held `precacheKiB` (5,249), `precacheEntries` (128), `chunkCount` (113), `staticEdges` (637), the 21 allowlisted cycles and `largestChunkKiB` (377), the boot ceiling measured 30 chunks / 1,223 KiB after the rescue-dump slice moved it, and only this entry\u2019s prose moved `dataChunkKiB` 906 → 909. **IMP-322** (claimed ids) is scripts, types and prose: after merging the snapshot-reload and idle-canary slices, `chunkCount` (113), `staticEdges` (637) and the 21 allowlisted cycles stayed, the measured `largestChunkKiB` sat at 379 in a concurrent slice, `precacheKiB` measured 5,260 / 128 entries and the boot ceiling 30 / 1,225 KiB, and `--write-budget` raised only this entry\u2019s prose: `dataChunkKiB` 924 → 929.

**IMP-291** (diagnostic-log retention) is the first entry whose own *code*, not only its ledger prose,
touched a code ceiling: the pressure cooldown, the memory-only sample buffer and the index-cursor
prune added 1 KiB to a precached storage chunk, so `precacheKiB` moved 6,446 → 6,447 — the entry was
renumbered when main merged it.

**IMP-301** (diagnostics visibility, saved recipient, bundle cap, capped list read) and **IMP-302**
(sync outbox/conflict ceilings) cost three ceilings again, because `crashLogger` is a boot chunk
and `localSyncChannels` a precached storage chunk. Measured after merging main's IMP-288…300:
`precacheKiB` 5,197 → 5,205, `boot.maxKiB` 1,217 → 1,220, and the new ledger entries moved
`dataChunkKiB` 867 → 874. `chunkCount` (113), `staticEdges` (642), largest chunk (375 KiB) and
precache entries (128) did not move.

### 2.6 Dead code: 139 of 1,672 runtime exports referenced nowhere
Searched across all repo `.ts/.tsx/.js/.mjs/.cjs/.json` (src, scripts, configs) — not just `src/`.
Concentrations:

| File | Unused runtime exports |
| --- | --- |
| [domain/cloudAppFolderSync.ts](../src/domain/cloudAppFolderSync.ts) | 12 (prefix and threshold constants) |
| [hooks/workspaceStore/storeFacades.ts](../src/hooks/workspaceStore/storeFacades.ts) | 8 (the facade selectors of §1.4) |
| [storage/opfsStorage.ts](../src/storage/opfsStorage.ts) | 6 |
| [app/pedigreeAppWiring.ts](../src/app/pedigreeAppWiring.ts) | 5 — `createPedigreeAppRuntime`, `createPedigreeBridgeAdapter`, `createPedigreeStorageRuntime`, `createPedigreePlatformBridge`, `evaluatePedigreeWorkloadForDevice` |
| [domain/geneticsEngine.ts](../src/domain/geneticsEngine.ts) | 4 rabbit preset tables |
| `app/pedigreeAppConfig.ts` — since split into [app/appConfig.interface.ts](../src/app/appConfig.interface.ts) and [app/pedigreeAppWiring.ts](../src/app/pedigreeAppWiring.ts) by `34098012` | 4 |
| [domain/showResults.ts](../src/domain/showResults.ts) | 3 |

## S3 — Structural smell

### 3.1 Nesting
| File | Max `{` depth | Lines indented ≥24 spaces |
| --- | --- | --- |
| [SpeciesDashboardScreen.tsx](../src/components/SpeciesDashboardScreen.tsx) | **15** | **1,675** (~35% of the file) |
| [BreedingScreen.tsx](../src/components/BreedingScreen.tsx) | 10 | 491 |
| [GrowthAndSurvivalLab.tsx](../src/components/GrowthAndSurvivalLab.tsx) | 10 | 491 |
| [ExternalImporterPanel.tsx](../src/components/ExternalImporterPanel.tsx) | 11 | 478 |
| [geneticsEngine.ts](../src/domain/geneticsEngine.ts) | 10 | 0 |

### 3.2 Nested ternaries
Lines carrying two or more `?` and `:`: [syncAndExports](../src/domain/syncAndExports.ts) **39**,
[pedigreeOcrParser](../src/domain/importers/pedigreeOcrParser.ts) **32**,
[pdfExporter](../src/domain/pdfExporter.ts) 14, [clientCrm](../src/domain/clientCrm.ts) 13,
[geneticsEngine](../src/domain/geneticsEngine.ts) 13, [universalPedigreeImporter](../src/domain/importers/universalPedigreeImporter.ts) 12.

### 3.3 `models.ts` is the universal hub
[`src/domain/models.ts`](../src/domain/models.ts): 3,647 lines, **199 exports**, **fan-in 226** — it is
imported by more modules than any other file in the repo. Next: `inputSanitization` (47),
`syncOutbox` (46), `syncAndExports` (40), `sampleData` (40).

### 3.4 UI reaching past its layer
Four components import the sync engine directly instead of going through the hooks/ports layer:
[DevelopmentScreen.tsx:57](../src/components/DevelopmentScreen.tsx#L57) (type-only),
[CloudAppFolderSyncPanel.tsx:37](../src/components/CloudAppFolderSyncPanel.tsx#L37),
[ImportExportHubScreen.tsx:143](../src/components/ImportExportHubScreen.tsx#L143),
[SettingsAndSyncScreen.tsx:106](../src/components/SettingsAndSyncScreen.tsx#L106).
Only one hook file imports `../storage` directly, so this is UI-specific leakage.

### 3.5 A production importer depends on the demo-data generator
[importers/conflictResolver.ts:39](../src/domain/importers/conflictResolver.ts#L39) —
`import { isSampleTestingId } from '../sampleData'`. The 3,000-line seed-data module owns a predicate
the real import pipeline needs; the registry says that helper was meant to live in `models.ts` behind
a facade, and this call site was never repointed.

### 3.6 A whole web page lives in a domain module
[`breederShowcase.ts`](../src/domain/breederShowcase.ts) is 910 lines and embeds an HTML page: a
`<script>` with a progressive filter at [line 691](../src/domain/breederShowcase.ts#L691) and ~55 lines
of CSS from [line 797](../src/domain/breederShowcase.ts#L797). Not a purity violation — the DOM calls
are inside a template string that gets *emitted* — but it is a page asset welded into a data exporter
where no test can exercise it as a page.

### 3.7 Six storage adapters, one contract, no shared base
`SqliteWasmStorageAdapter`, `MemoryStorageAdapter`, `IndexedDbStorageAdapter`, `OpfsStorageAdapter`,
`NativeBridgeStorageAdapter` (all `implements IStorageAdapter`) and `WebSqliteAdapter implements StorageAdapter`.
117 class methods between them, **zero byte-identical method bodies** — so this is six independent
implementations, not copy-paste. Platform differences (download fallback, quota probe, IDB recovery)
therefore have to be reasoned about six times.

### 3.8 Test fixtures duplicated 11 ways
Eleven render suites (`breedingScreen.deep`, `clientCrm.*`, `herdRegistry`, `speciesDashboardHub`,
`screensSmoke`, `speciesPanels`, `feedLedger`, `economicsLedger`, `judgeNotebook`,
`reportsJournalBench`, …) each paste the same snapshot literal — `photosByAnimalId: new Map()`,
`primaryPhotoByAnimalId: new Map()`, `herdById: new Map(animals.map(...))` — instead of using the
existing [`testFixtures.ts`](../src/domain/__tests__/testFixtures.ts) factory. 39 five-line blocks
appear in ≥4 files.

## Round 4 — complexity, coupling and export pipelines

Round 4 ran the three scans promised in the handoff plus three extra probes. Branch "decision
points" below count `if(`, `else if(`, `case`, `? :`, `&&` and `||` inside a function body.

### 4.1 Branch density, not line count

| Function | Site | Decision points | Lines | Per line |
| --- | --- | --- | --- | --- |
| `useWorkspaceStore` | [hooks/useWorkspaceStore.ts:431](../src/hooks/useWorkspaceStore.ts#L431) | 498 | 6,100 | 0.08 |
| `buildReportBody` | [domain/reportGenerators.ts:401](../src/domain/reportGenerators.ts#L401) | 284 | 2,476 | 0.11 |
| `parseBarnBackupJson` | [domain/syncAndExports.ts:726](../src/domain/syncAndExports.ts#L726) | 235 | 998 | **0.24** |
| `generateFormalPedigreeHtml` | [domain/syncAndExports.ts:1810](../src/domain/syncAndExports.ts#L1810) | 143 | 441 | **0.32** |
| `buildPedigreePdfBytes` | [domain/pdfExporter.ts:215](../src/domain/pdfExporter.ts#L215) | 120 | 760 | 0.16 |
| `generateSpeciesBinderHtml` | [domain/binder.ts:635](../src/domain/binder.ts#L635) | 91 | 1,179 | 0.08 |
| `renderPageStream` | [domain/pdfExporter.ts:383](../src/domain/pdfExporter.ts#L383) | 91 | 472 | 0.19 |
| `mergeDeltaOperations` | [domain/syncOutbox.ts:404](../src/domain/syncOutbox.ts#L404) | 65 | 324 | 0.20 |
| `repairBarnDataHealth` | [domain/dataHealthCheck.ts:490](../src/domain/dataHealthCheck.ts#L490) | 62 | 401 | 0.15 |
| `classifyRabbitPhenotype` | [domain/geneticsEngine.ts:241](../src/domain/geneticsEngine.ts#L241) | 47 | 98 | **0.48** |
| `ensureEs2018Globals` | [utils/es2018Shims.ts:159](../src/utils/es2018Shims.ts#L159) | 47 | 270 | 0.17 |
| `collectUsedSpeciesNames` | [domain/dataHealthCheck.ts:104](../src/domain/dataHealthCheck.ts#L104) | 44 | 76 | **0.58** |

Fifteen functions carry ≥40 decision points. The god hook has the most raw branches but is not the
densest: `collectUsedSpeciesNames` (0.58/line), `classifyRabbitPhenotype` (0.48) and
`generateFormalPedigreeHtml` (0.32) are where a single function is effectively a decision table.

### 4.2 Screen × store coupling (exact JSX block ranges in `App.tsx`)

| Screen | Block | Distinct `store.*` keys passed | Inline props |
| --- | --- | --- | --- |
| [SpeciesDashboardScreen](../src/App.tsx#L1492) | 1492–1571 | **38** | 47 |
| [DevelopmentScreen](../src/App.tsx#L1948) | 1948–1995 | **31** | 37 |
| [HerdScreen](../src/App.tsx#L1575) | 1575–1635 | **27** | 38 |
| [SettingsAndSyncScreen](../src/App.tsx#L1900) | 1900–1940 | **24** | 32 |
| [ImportExportHubScreen](../src/App.tsx#L1865) | 1865–1893 | **18** | 25 |

The round-1 prop counts (51/41/38) include non-store props; these are the real coupling numbers.
The five screens bind 138 store keys between them (with overlap) out of the 187 the hook returns —
which is exactly the surface the unused `storeFacades` selects in theory.

### 4.3 The export/print layer is 21 independent HTML documents — **fixed, IMP-274**

`return \`<!DOCTYPE html>` appears **21 times across 12 domain modules**:
`batchPrint` ×5, `syncAndExports` ×3, `judgeNotebook` ×2, `showDocuments` ×2,
`alternativeCertificates` ×2, plus `binder`, `reportGenerators`, `shareablePedigreeCard`,
`breederShowcase`, `economicsLedger`, `journal`, `mileageTaxLog`.

Hand-written CSS inside `<style>` blocks, by module:

| Module | Style blocks | CSS lines | Declarations |
| --- | --- | --- | --- |
| [binder](../src/domain/binder.ts) | 1 | 344 | 179 |
| [batchPrint](../src/domain/batchPrint.ts) | 5 | 170 | 16 |
| [syncAndExports](../src/domain/syncAndExports.ts) | 3 | 134 | 12 |
| [breederShowcase](../src/domain/breederShowcase.ts) | 1 | 87 | 0 |
| [alternativeCertificates](../src/domain/alternativeCertificates.ts) | 2 | 60 | 0 |
| [showDocuments](../src/domain/showDocuments.ts) | 2 | 53 | 0 |
| [shareablePedigreeCard](../src/domain/shareablePedigreeCard.ts) | 1 | 51 | 0 |
| reportGenerators / judgeNotebook / economicsLedger / mileageTaxLog / journal | 1–2 each | 113 total | 3 |

About 1,000 lines of bespoke page CSS, and only **4 declarations repeat in ≥3 modules**
(`color-scheme: light only !important`, `background: #ffffff !important`, `color: #000000 !important`,
`background-color: #ffffff !important`). Each exporter re-derives print-safety CSS, escaping, photo
resolution and ancestor formatting instead of sharing a page shell. This is the largest
"same job, many independent implementations" cluster in the repo — bigger than the helper forks
in §2.1, and it is where the branch-density table above keeps pointing.

**Resolved 2026-11-29 (IMP-274): one shell, CSS stays per template.** `@engine/render/htmlDocument`
now emits the doctype, `<html lang>`, head, charset line, ordered extra metas, title, `<style>` and
`<body>` wrapper; the 21 builders pass `title`, `styles`, `body` and only the head lines that actually
differ (`language`, `charset`, `metaTags`). Styles and body are inserted verbatim, so the ~1,000 CSS
lines remain per-exporter — that drift was never the cheap part to unify, and merging it would have
changed exported bytes. The migration was a codemod that reconstructed every one of the 21 documents
through the shell and refused to write unless the result equalled the original template character for
character; `htmlDocument.test.ts` then pins the three head shapes (default, `en-US`/`utf-8`/ordered
metas, and the blank conditional meta line the binder relies on). A `src` scan outside `__tests__`
now finds the emitter in the shell only; the remaining hits are registry prose. The shell lives in
`@engine/*` and is grouped with `domain-foundations` in the bundle so boot pays nothing for it.

### 4.4 `App.tsx` pastes the same navigation handler seven times
`store.setSelectedAnimalId(animalId); setRoute('herd');` appears **7 times** among App.tsx's 49
inline arrow handlers. Four more handler bodies are duplicated 2× each (session-clean reload,
summary-grid settings toggle, species-profile delete, photo-on-pedigree toggle).

### 4.5 Two storage contracts, one 86-member interface
- [`IStorageAdapter`](../src/engine/storage/storageAdapter.interface.ts#L72) — engine-level, **15 members**
  (KV `getItem`/`setItem`/`keys`/quota/batch/transaction/flush/close).
- [`StorageAdapter`](../src/storage/storageAdapter.ts#L58) — app-level, **86 members**, snapshot-oriented
  ([`loadSnapshot`](../src/storage/storageAdapter.ts#L66), photos, sync outbox, migrations, health).
- [`WebSqliteAdapter`](../src/storage/webSqliteAdapter.ts) (2,408 lines, 90 methods) implements the
  86-member contract and wraps a 15-member `IStorageAdapter` backing store
  ([sqliteWasm](../src/engine/storage/sqliteWasmStorageAdapter.ts), [nativeBridge](../src/engine/storage/nativeBridgeStorageAdapter.ts),
  [browser adapters](../src/engine/storage/browserStorageAdapters.ts)).

The two-lane design (big app adapter over small storage backends) is sound; the smell is the
naming collision and the 86-member contract — every test double of the app-facing adapter has to
satisfy it, and only one real implementation exists.

### 4.6 Hypotheses killed and confirmed
- **Killed:** cross-file JSX duplication. A JSX-aware 8-line window scan over every `.tsx` file found
  **exactly one** block shared between two component files (`BreedingScreen` ↔ `CoatExplorerSandbox`).
  The 5 copied dashboard shells of §2.2 are therefore an **intra-file** problem, not a missing shared
  component across the app.
- **Confirmed for all 25 (Round 7):** the `storage-sqlite <-> storage-sync` entry is two imports into
  `localSyncChannels.ts` (`opfsStorage.ts` and `webSqliteAdapter.ts`, one each — the earlier note
  credited both to `opfsStorage`) plus `localSyncChannels.ts → opfsTempStream.ts`. The other 24 are in
  § Round 7, where one pivot module (`opfsTempStream`), one demo-data import and 29 entry-chunk imports
  into `domain/models.ts` account for most of them.
- **Corrected:** the `catch {}` split in §2.3 (0 empty / 245 comment-only / 392 with body).

## Round 5 — triggers, silence and stringly-typed routing

### 5.1 Where the 73 dynamic imports actually fire
The production call sites resolve to **73 imports inside 63 distinct owner functions** (34 of them
inside `useWorkspaceStore`'s ~24 action functions). Lazy loading is not scattered at random — it is
concentrated in a few very long methods, and some of those repeat the same import:

| Owner | Sites | Notes |
| --- | --- | --- |
| [`WebSqliteAdapter.initializeLocked`](../src/storage/webSqliteAdapter.ts#L625) | **5** | the identical `await import('../domain/sampleData')` at lines 655, 763, 792, 822, 886 |
| [`WebSqliteAdapter.loadSnapshot`](../src/storage/webSqliteAdapter.ts#L1058) | 1 | the sixth copy of the same import (line 1060) |
| [`PedigreeScreen.handleViewportKeyDown`](../src/components/PedigreeScreen.tsx#L1130) | 2 | `pedigreePdfActions` imported twice in one handler |
| `useWorkspaceStore` — `clearLocalSyncAndBackupReminderState`, `exportTimestampedSpeciesBackup`, `seedSpeciesSampleData`, `importBackupArchiveBytes`, `applyPlatformImportPreview` | 2 each | mixed storage + domain targets per action |
| [`pedigreeAppWiring`](../src/app/pedigreeAppWiring.ts) — `createPedigreeStorageRuntime`, `exportBundle` / `restoreBundle`, `exportPedigreePortableVault`, `restorePedigreePortableVault` | 2 each | `resilientStorageAdapter` and `backup-vault` re-imported per entry point |

Six copies of one lazy import inside a single 2,408-line adapter is the clearest example of the
pattern: the code-splitting was applied per branch rather than hoisted to one module-level helper.

### 5.2 The 245 silent catches are mostly the word "Ignore"
Rough keyword split of the comment-only `catch {}` blocks:

| Bucket | Count | Example comment |
| --- | --- | --- |
| Ignore / benign | **153** | `Ignore history restriction`, `Ignore URL revoke failure`, `Ignore ack error if channel closed concurrently` |
| Best-effort / optional | 36 | non-fatal fallbacks |
| Unavailable / unsupported | 5 | capability absence |
| Explicit capability probe | **3** | the only ones that name probing |
| Other prose | 48 | `Fall back cleanly to thumbnails when full-res hydration fails` |

So the earlier framing needs one more correction: these are not 245 deliberate probes. **Three** are
explicit probes; the rest claim the failure is ignorable, and each one still needs a judgement about
whether that is true.

### 5.3 The forked helpers carry real weight
Call sites per copy (production only) — this is what de-duplicating actually costs:

| Helper | Copies | Call sites |
| --- | --- | --- |
| `escapeHtml` | 4 | **336** — binder 157, batchPrint 91, syncAndExports 73, reportGenerators 15 |
| `parseIsoUtcMs` | 3 | 15 — growthAnalytics 6, pedigreeAnalytics 6, reportGenerators 3 |
| `escapeCsvCell` | 5 definitions | 9 — csv-exporter 3, economicsLedger 2, reportGenerators 2, feedInventory 1, engine 1 |
| `toUint8Array` | 3 | 8 — desktopBridge 3, native/pedigreeBridge 3, platformBridge 2 |

`escapeHtml` is the dangerous one to unify: 336 sites depend on byte-identical HTML output, so a
merge has to be behaviour-preserving across four print pipelines (see §4.3).

### 5.4 Routing was stringly typed despite two canonical lists — **fixed, IMP-274**
`src/App.tsx` held **143** route-name literals across 18 route names: **56** `route === '…'`/`!== '…'`
comparisons, **53** `setRoute(…)` sites (49 direct calls, one ternary, three species shortcuts),
14 keyboard-shortcut ids, 7 nav ids, 6 mobile-nav ids, and the remainder in prompt-return state and a
`useState` default. Two canonical definitions already existed: `WorkspaceRoute` (a union in the store)
and [`DEEP_LINKABLE_ROUTE_NAMES`](../src/domain/deepLinkRoutes.ts#L15), whose header says the Android
shell mirrors the same list — three encodings of one vocabulary, only one of them checked by the
compiler.

IMP-274 added `const ROUTES = { … } as const satisfies Record<WorkspaceRoute, WorkspaceRoute>` under
`ROUTE_LABELS` and read every navigation site through it. Re-measured: **0** route ids remain at
runtime call sites — the 18-entry map and one `'settings' | 'development'` type union are the only
spellings left. The `satisfies` clause is the compiler check: a route missing from the map fails
`tsc`. Behaviour-neutral — 106 chunks, 628 static edges, 25 cycles and the boot closure at 31 chunks /
1,189 KiB were unchanged, and the boot-entry checksum was regenerated in the same change.

### 5.5 Effect dependency soup
Eight `useEffect` hooks declare more than five dependencies; the worst are **10** at
[`App.tsx:473`](../src/App.tsx#L473) and [`HerdScreen.tsx:571`](../src/components/HerdScreen.tsx#L571),
followed by ExternalImporterPanel (8) and three more HerdScreen/PedigreeScreen effects (6–7).

## Round 6 — adapter divergence, escape hatches and state sprawl

### 6.1 Optional storage members produce silent per-backend differences
`IStorageAdapter` declares `batch?`, `beginTransaction?`, `flush?` and `close?` as optional. What each
backend actually defines (method definitions verified per file):

| Member | Memory | IndexedDb | OPFS | SqliteWasm | NativeBridge |
| --- | --- | --- | --- | --- | --- |
| `isSupported` / `clear` / `keys` / `hasItem` / `getQuotaInfo` | ✓ | ✓ | ✓ | ✓ | ✓ |
| `batch` | ✓ | ✓ | **✗** | ✓ | **✗** |
| `beginTransaction` | ✓ | ✓ | **✗** | ✓ | **✗** |
| `flush` | ✗ | ✗ | ✗ | ✓ | **✗** |
| `close` | ✗ | ✓ | ✓ | ✓ | **✗** |
| capability flags (`supportsTransactions` / `supportsFlush` / `supportsClose`) | ✓/✗/✗ | ✓/✗/✓ | ✗/✗/✓ | ✓/✓/✓ | ✗/✗/✗ |

**Caller verification (2026-11-29) — what production code actually invokes:**

| Method | Production call sites | Verdict |
| --- | --- | --- |
| `batch` | only `this.batch(…)` **inside** the Memory, IndexedDb and SqliteWasm implementations | never called on a backing adapter → the OPFS/native absence is inert |
| `beginTransaction` | none — interface declaration plus three definitions only | dead optional API |
| `flush` | [webSqliteAdapter:939](../src/storage/webSqliteAdapter.ts#L939), [sqliteWasm:314](../src/engine/storage/sqliteWasmStorageAdapter.ts#L314), [resilientStorageAdapter:254](../src/engine/storage/resilientStorageAdapter.ts#L254), [pedigreeAppWiring:263](../src/app/pedigreeAppWiring.ts#L263) | **all four are guarded** (`if (adapter.flush)` / `if (this.backingStore.flush)`) |
| `close` | only `sqliteWasm:325`, guarded | safe; nothing closes `WebSqliteAdapter` |

How the wiring actually runs: the pedigree database uses `WebSqliteAdapter`, with a native backing
store only on iOS (`createPedigreeDomainStorageAdapter`) and plain IndexedDB inside the adapter
otherwise. `createResilientStorageAdapter` — the only place OPFS, `SqliteWasm` and native backends are
selected — serves the *profile/bundle runtime*, and its single `flush` call is guarded.
`WebSqliteAdapter` touches just five members of the 15-member backing contract: `name`, `getItem`,
`setItem`, `initialize`, `flush`.

**Conclusion: this is a trap for the next caller, not a live data-loss path.** Nothing in production
calls `batch`/`beginTransaction`/`close` on a backend that lacks them, and every `flush` is guarded.
Downgraded from S1 to latent — see the corrected triage.

**Closed 2026-11-29 (IMP-274) — capability-flagged, not no-op methods.** `StorageCapabilities` now
carries `supportsFlush` and `supportsClose` beside the existing `supportsTransactions` (which covers
both `batch` and `beginTransaction`, exactly the split in the matrix), and
`hasStorageOperation(adapter, op)` is the only supported way to ask whether an optional member is usable: it requires the flag *and*
the method, so a half-wired adapter still reports false. `assertStorageOperation(adapter, op)` throws,
naming the driver, where skipping the write would be a correctness bug — the failure this finding was
about. The four `flush` guards (`webSqliteAdapter`, `sqliteWasm`, `resilientStorageAdapter`,
`pedigreeAppWiring`) and both `sqliteWasm` backing guards now read the helper; unlike the old
`if (adapter.flush)` probe they can only skip what the flags say is missing, and
`storageOperationParity.test.ts` pins every flag to method presence for all five backends × four
operations. Deliberately **not** implemented as no-op members on OPFS/native: a no-op `batch` that
looks implemented is the trap itself.

### 6.2 Only 24 of the 245 silent catches need reading first
Of the 245 comment-only catches, **24 comments in 51 files contain no safety wording** at all. Examples:
[cloudAppFolderSync.ts:999](../src/storage/cloudAppFolderSync.ts#L999) ("Skip malformed remote JSON
without crashing local DB or remaining chunks"), [crashLogger.ts:135](../src/storage/crashLogger.ts#L135),
[browserProbes.ts:235](../src/engine/storage/browserProbes.ts#L235) and `:275`,
[lifecycleCoordinator.ts:90](../src/engine/storage/lifecycleCoordinator.ts#L90) and `:266` — plus
leftover `// Fall through` comments that were switch annotations, not catch reasons. That is the
short list to audit; the other 221 at least claim they are ignorable.

**Audited 2026-11-29 (IMP-274).** Re-measured with the rule "comment-only `catch` whose comment does
not name both the swallowed failure and the safe continuation": 35 sites (the audit's 24 used a
narrower wording list, so both counts were classified). Every site was read with its surrounding code;
**none hid a live failure** — each has an explicit fallback, rebuild or upward-reject path directly
below it, so no catch needed a behaviour change.

| Site | Verdict |
| --- | --- |
| `browserProbes` 235 / 275 | Safe — test mocks may refuse `onversionchange`; aborting an already-finished transaction is a no-op |
| `lifecycleCoordinator` 266 | Safe — the job's `resumeHandler` reports its own errors; the `void …catch` is the guard |
| `crashLogger` 711 / 814 | Safe — ring buffer already persisted critical entries; reads fall back to it |
| `localSyncChannels` 692 | Safe — the next load re-reads what survived |
| `webSqliteAdapter` 718 | Safe — pre-upgrade snapshot is best effort, migration proceeds |
| `opfsStorage` 347 / 800 | Comment fixed — a corrupt index is now stated as "absent, rebuilt below", not as an empty list |
| `opfsStorage` 1256 | Comment fixed — the raw dump below is the recovery path |
| `capturedIdeasStore` 361 | Safe — continues into the IndexedDB/localStorage readers |
| `archiveAndCsvUtils` 142 | Comment fixed — next BOM branch, then plain UTF-8 |
| `lanWebRtcTransport` 189 | Comment fixed — an undecodable chunk frame goes to the normal text handler |
| `opfsStream` 121 / 151 | Comment fixed — FileReader path rejects upward if it also fails |
| `opfsStream` 607 / 728 | Safe — preserves the primary write error so quota recovery runs |
| `webImageOptimizer` 185 / 248 | Comment fixed — JPEG is the documented fallback; ArrayBuffer path rejects upward |
| `webFileActions` 674 | Comment fixed — textarea copy is the legacy path |
| `es2018Shims` 40 / 72 / 89 | Safe — falls back, and the structured-error path raises |
| `HerdScreen` 549 / 611, `ReportsScreen` 261, `usePhotoCache` 119 | Safe — stated fallback (thumbnails, surfaced error) |
| `reminderScheduler` 225, `perfTiming` 60 | Safe — stated: one failure must not block the batch / the measured operation |
| `sw.ts` 100, `canvasUtils` 100 | Safe — stated fallback (import inbox, `HTMLImageElement` loader) |

Ten comments that named only the next branch were rewritten to say what was swallowed and where the
safe continuation lives; the rest already stated a reason. Ratchet R5: 24 → 0 unclassified.

### 6.3 Non-null assertions are the escape hatch that survived
**97** `x!.y` assertions in [useWorkspaceStore.ts](../src/hooks/useWorkspaceStore.ts), 12 in
[geneticsEngine.ts](../src/domain/geneticsEngine.ts), 5 each in `HerdScreen.tsx` and
`weatherForecast.ts`. The repo forbids `as any` / `@ts-ignore` and truly has none — but `!` is the
same kind of unchecked claim, enforced by nothing.

### 6.4 Fire-and-forget `void` surface
~229 discarded promises: [App.tsx](../src/App.tsx) 48, `useWorkspaceStore` 36, ImportExportHub 34,
Diagnostics 27, Development 23, SchedulerGantt 19, SpeciesDashboard 13, Economics 12, FeedLedger 11.
Each is deliberate (`onClick={() => void store.updateSettings(…)}`), but a rejection inside the
discarded promise is unobserved unless the callee catches — and §6.2 lists files where the callee
does not.

### 6.5 Component state sprawl
`useState` calls per component: SpeciesDashboardScreen **60**, AnimalEditorModal **53**, HerdScreen
43, BreedingScreen 36, EconomicsLedger 33, DiagnosticsAndSupportPanel 32, DevelopmentScreen 30,
FeedLedger 30, ImportExportHub 29, SpeciesEditorModal 29.

### 6.6 Checked this round, nothing found
- **`innerHTML` has exactly one site** — [PrintPreviewModal.tsx:721](../src/components/PrintPreviewModal.tsx#L721)
  assigns `sanitizePrintStageHtml(bodyHtml)` and then strips `script, iframe, object, embed, applet,
  base, meta`. Deliberate print staging, not a sanitization hole.
- **No blocking `window.confirm/alert/prompt`** anywhere: the hits were `deferredPrompt.prompt()` and
  the word "alert" inside a message string.
- **No duplicated retry/backoff loops** (no `attempt` loop appears in ≥3 places).
- **`setTimeout(…, 0)` ordering hacks**: only 5 sites.

## Round 7 — chunk-cycle causality: all 25 allowlisted cycles mapped

Read-only round: **no import changed**, `scripts/chunk-cycle-allowlist.json` still holds its 25
entries and every budget in `scripts/chunk-budget.json` held. This is the map, not the rework.

The mapping came from a throwaway build (script in `/tmp`, never committed) that ran this repo's own
`vite.config.ts` with `write: false` and a capture plugin, so it read the real bundle: each chunk's
module list, each chunk's static imports, and each module's resolved static imports (`importedIds`, so
re-exports count and type-only imports do not). Running `verify:chunks`' own DFS over the same sorted
chunk names reproduced the gate exactly — **111 chunks, 641 static edges, 25 distinct cycle keys, none
missing and none extra** against the allowlist. (`dist/assets` holds 112 `.js` files because
`archiveAndImport.worker-*.js` is a separate worker build with no place in the app graph.) That
equality is what makes the attribution below the bundle the gate actually measures.

The 25 keys are not 25 problems. They are every simple cycle in a graph of **51 distinct
chunk → chunk edges** (213 pair/key memberships), **20 of those edges are a single module import**,
and four modules sit behind most of the graph:

| Module | Chunk edges it creates | Keys it reaches |
| --- | --- | --- |
| `storage/opfsTempStream.ts` | 7 of the 51 — imported across a chunk boundary by `offThreadWorkerClient`, `localSyncChannels`, `storageProtection` and `capturedIdeasStore`, and it imports `engine/storage/opfsStream` (which the bundle puts in the `offThreadWorkerClient` chunk) | **20** |
| `storage/webSqliteAdapter.ts` | 8 — six into `pedigreeAppWiring` (`sqliteIdbPersistence`, `sqliteMutationHelpers`, `sqliteRowWriters`, `sqliteSchema`, `sqliteSnapshotReaders`, `storageAdapter.interface`) plus `localSyncChannels`, `storageProtection`, `deviceCapabilityDetector`, `showResults` and `photoHydration` | **20** |
| `domain/sampleData.ts` | 1 — `sampleData.ts → taskMaster.ts`, the only `domain-foundations → index` edge | **13** |
| `domain/dataHealthCheck.ts` | 3 — imports `animalConflicts`, `journal`/`judgeNotebook` and `mileageTaxLog` out of `domain-foundations` | **4** |

What the shape means, in the order a future round would attack it:

- **The storage ring is one pivot, not five.** `opfsTempStream` is the imported target of four
  cross-chunk edges and the source of one; `offThreadWorkerClient → storage-sqlite` is literally a
  single import (`offThreadWorkerClient.ts → opfsTempStream.ts`) and its reverse is five imports
  (`crashLogger` ×2, `storageProbes` ×2, `opfsStream` ×1). Those two edges alone appear in 16 of the
  25 keys, and `opfsTempStream` reaches 20. `capturedIdeasStore`, `deviceCapabilityDetector`,
  `photoHydration`, `showResults`, `woolFiber` and `judgeNotebook` keys are that same ring with one
  extra leaf chunk hung off it.
- **Thirteen keys exist because one demo-data module imports one domain helper.** `taskMaster` lands
  in the `index` chunk because the components and store slices that use it are there; `sampleData`
  is the one importer outside that chunk. The return leg is not one edge but 29, 26 of which are
  imports of `domain/models.ts` — the universal hub §3.3 already names.
- **`dataHealthCheck` is the only domain module that reaches into exporter/conflict chunks.** Its
  three imports create the `animalConflicts`, `judgeNotebook` and `mileageTaxLog` keys outright; the
  matching `index → …` legs come from `useCollectionActions.ts` (journal, judgeNotebook,
  mileageTaxLog, woolFiber) and `useWorkspaceStore.ts`/`useEntityAdapters.ts`/`useAnimalsCrud.ts`
  (animalConflicts).
- **`pedigreeAppWiring` is mostly the sqlite helper bundle, not a wiring module.**
  `storage-sqlite → pedigreeAppWiring` is 7 imports: six from `webSqliteAdapter`
  (`sqliteIdbPersistence`, `sqliteMutationHelpers`, `sqliteRowWriters`, `sqliteSchema`,
  `sqliteSnapshotReaders`, and `engine/storage/storageAdapter.interface`) plus
  `opfsStorage.ts → domain/backupStatus.ts`. The reverse is 3 imports, two of them
  `pedigreeAppWiring.ts → webSqliteAdapter.ts` / `opfsTempStream.ts`. Grouping the `sqlite*` modules
  with `storage-sqlite` would remove that pair without touching behaviour.
- **One edge is a layer crossing:** `storage/cloudAppFolderSync.ts → domain/cloudAppFolderSync.ts`
  puts a domain module in the `index` chunk, which is why `storage-sync` links back to the entry chunk
  in 4 keys.
- **The entry chunk is a participant in every key it touches**, because `index` holds the components
  and store slices: 15 of its edges go to `storageProtection` alone, 12 to `offThreadWorkerClient`,
  7 to `storage-sqlite` and 6 to `storage-sync`. A store slice importing a storage module directly is
  the normal case here, so those legs are structural, not accidental.

Full map — every allowlisted cycle's chunk pairs with the module imports that create them:

| Keys | Chunk edge | Module imports behind it |
| ---: | --- | --- |
| 16 | `storage-sqlite → offThreadWorkerClient` | 2 × `… → storage/crashLogger.ts`; 2 × `… → storage/storageProbes.ts`; `storage/opfsTempStream.ts → engine/storage/opfsStream.ts` |
| 16 | `offThreadWorkerClient → storage-sqlite` | `storage/offThreadWorkerClient.ts → storage/opfsTempStream.ts` |
| 13 | `index → domain-foundations` | 26 × `… → domain/models.ts`; 2 × `… → domain/pedigreeCalculator.ts`; `hooks/useWorkspaceStore.ts → domain/dataHealthCheck.ts` |
| 13 | `domain-foundations → index` | `domain/sampleData.ts → domain/taskMaster.ts` |
| 11 | `index → offThreadWorkerClient` | 7 × `… → storage/crashLogger.ts`; 2 × `… → storage/backgroundFreezeCoordinator.ts`; 2 × `… → storage/storageProbes.ts`; `app/ports/diagnostics.ts → storage/offThreadWorkerClient.ts` |
| 10 | `index → storage-sqlite` | 4 × `… → storage/opfsStorage.ts`; 2 × `… → storage/webSqliteAdapter.ts`; `hooks/useWorkspaceStore.ts → storage/opfsTempStream.ts` |
| 10 | `offThreadWorkerClient → domain-foundations` | 2 × `… → domain/models.ts` |
| 9 | `storage-sqlite → domain-foundations` | 3 × `… → domain/models.ts` |
| 8 | `storage-sqlite → pedigreeAppWiring` | `storage/opfsStorage.ts → domain/backupStatus.ts`; `storage/webSqliteAdapter.ts → engine/storage/storageAdapter.interface.ts`; `storage/webSqliteAdapter.ts → storage/sqliteIdbPersistence.ts`; `storage/webSqliteAdapter.ts → storage/sqliteMutationHelpers.ts`; `storage/webSqliteAdapter.ts → storage/sqliteRowWriters.ts`; `storage/webSqliteAdapter.ts → storage/sqliteSchema.ts`; `storage/webSqliteAdapter.ts → storage/sqliteSnapshotReaders.ts` |
| 8 | `pedigreeAppWiring → storage-sqlite` | `storage/sqliteIdbPersistence.ts → storage/opfsStorage.ts`; `app/pedigreeAppWiring.ts → storage/opfsTempStream.ts`; `app/pedigreeAppWiring.ts → storage/webSqliteAdapter.ts` |
| 8 | `storage-sqlite → storage-sync` | 2 × `… → storage/localSyncChannels.ts` |
| 8 | `storage-sync → storage-sqlite` | `storage/localSyncChannels.ts → storage/opfsTempStream.ts` |
| 6 | `storage-sync → offThreadWorkerClient` | 2 × `… → storage/backgroundFreezeCoordinator.ts`; 2 × `… → storage/crashLogger.ts`; 2 × `… → storage/storageProbes.ts`; `engine/storage/crossTabSync.ts → engine/storage/browserProbes.ts` |
| 6 | `pedigreeAppWiring → offThreadWorkerClient` | 3 × `… → storage/crashLogger.ts`; 2 × `… → storage/storageProbes.ts`; `storage/sqliteIdbPersistence.ts → engine/storage/browserProbes.ts` |
| 4 | `index → storage-sync` | 3 × `… → storage/cloudAppFolderSync.ts`; 3 × `… → storage/localSyncChannels.ts` |
| 4 | `index → pedigreeAppWiring` | 4 × `… → app/pedigreeAppWiring.ts`; `hooks/useWorkspaceStore.ts → domain/backupStatus.ts` |
| 4 | `pedigreeAppWiring → domain-foundations` | 3 × `… → domain/models.ts` |
| 4 | `storage-sqlite → storageProtection` | 2 × `… → storage/storageProtection.ts` |
| 4 | `storage-sync → storageProtection` | 2 × `… → storage/storageProtection.ts` |
| 4 | `storage-sync → index` | `storage/cloudAppFolderSync.ts → domain/cloudAppFolderSync.ts` |
| 4 | `storageProtection → storage-sqlite` | `storage/storageProtection.ts → storage/opfsTempStream.ts` |
| 3 | `storageProtection → offThreadWorkerClient` | `storage/storageProtection.ts → engine/storage/browserProbes.ts`; `storage/storageProtection.ts → storage/crashLogger.ts`; `storage/storageProtection.ts → storage/storageProbes.ts` |
| 3 | `storage-sync → domain-foundations` | 2 × `… → domain/models.ts` |
| 3 | `capturedIdeasStore → storage-sqlite` | `storage/capturedIdeasStore.ts → storage/opfsTempStream.ts` |
| 3 | `pedigreeAppWiring → capturedIdeasStore` | `app/pedigreeAppWiring.ts → storage/capturedIdeasStore.ts` |
| 2 | `index → storageProtection` | 15 × `… → storage/storageProtection.ts` |
| 2 | `capturedIdeasStore → offThreadWorkerClient` | `storage/capturedIdeasStore.ts → storage/crashLogger.ts`; `storage/capturedIdeasStore.ts → storage/storageProbes.ts` |
| 2 | `animalConflicts → domain-foundations` | `domain/animalConflicts.ts → domain/models.ts` |
| 2 | `domain-foundations → animalConflicts` | `domain/dataHealthCheck.ts → domain/animalConflicts.ts` |
| 2 | `storageProtection → domain-foundations` | `storage/storageProtection.ts → domain/models.ts` |
| 1 | `index → animalConflicts` | 4 × `… → domain/animalConflicts.ts` |
| 1 | `judgeNotebook → domain-foundations` | 2 × `… → domain/models.ts`; 2 × `… → engine/render/htmlDocument.ts` |
| 1 | `pedigreeAppWiring → judgeNotebook` | 2 × `… → domain/journal.ts`; 2 × `… → domain/judgeNotebook.ts` |
| 1 | `deviceCapabilityDetector → offThreadWorkerClient` | `storage/deviceCapabilityDetector.ts → storage/crashLogger.ts`; `storage/deviceCapabilityDetector.ts → storage/offThreadWorkerClient.ts`; `storage/deviceCapabilityDetector.ts → storage/storageProbes.ts` |
| 1 | `domain-foundations → judgeNotebook` | `domain/dataHealthCheck.ts → domain/journal.ts`; `domain/dataHealthCheck.ts → domain/judgeNotebook.ts` |
| 1 | `index → judgeNotebook` | `hooks/workspaceStore/useCollectionActions.ts → domain/journal.ts`; `hooks/workspaceStore/useCollectionActions.ts → domain/judgeNotebook.ts` |
| 1 | `index → photoHydration` | 2 × `… → storage/photoHydration.ts` |
| 1 | `index → showResults` | 2 × `… → domain/showResults.ts` |
| 1 | `mileageTaxLog → domain-foundations` | `domain/mileageTaxLog.ts → domain/models.ts`; `domain/mileageTaxLog.ts → engine/render/htmlDocument.ts` |
| 1 | `pedigreeAppWiring → woolFiber` | 2 × `… → domain/woolFiber.ts` |
| 1 | `storage-sqlite → deviceCapabilityDetector` | 2 × `… → storage/deviceCapabilityDetector.ts` |
| 1 | `capturedIdeasStore → domain-foundations` | `storage/capturedIdeasStore.ts → domain/models.ts` |
| 1 | `domain-foundations → mileageTaxLog` | `domain/dataHealthCheck.ts → domain/mileageTaxLog.ts` |
| 1 | `index → mileageTaxLog` | `hooks/workspaceStore/useCollectionActions.ts → domain/mileageTaxLog.ts` |
| 1 | `index → woolFiber` | `hooks/workspaceStore/useCollectionActions.ts → domain/woolFiber.ts` |
| 1 | `photoHydration → domain-foundations` | `storage/photoHydration.ts → domain/models.ts` |
| 1 | `showResults → domain-foundations` | `domain/showResults.ts → domain/models.ts` |
| 1 | `storage-sqlite → photoHydration` | `storage/webSqliteAdapter.ts → storage/photoHydration.ts` |
| 1 | `storage-sqlite → showResults` | `storage/webSqliteAdapter.ts → domain/showResults.ts` |
| 1 | `storageProtection → photoHydration` | `storage/storageProtection.ts → storage/photoHydration.ts` |
| 1 | `woolFiber → domain-foundations` | `domain/woolFiber.ts → domain/models.ts` |

Re-measured after writing this section: `npm run verify:chunks` still reports 25 allowlisted cycles,
112 chunks / 641 static edges / boot 31 chunks / 1,209 KiB — nothing in this round moved the bundle.

## Corrections & false leads

Recorded so a later pass does not re-litigate them:

- **`backupArchive.ts` "212 repeated blocks"** — artifact of sliding windows over one 10-line block at
  157 and 630. Real finding: one duplicated block, twice.
- **"Screens are near-clones"** — pairwise 5-line-window overlap between the big screens is <8%. They
  are long, not copies.
- **`breederShowcase.ts` DOM calls** — inside an emitted `<script>` string. Not executed by the app.
- **`alternativeCertificates.ts` "document"** — the word appears in a comment only.
- **"Adapters are copy-pasted"** — false: no duplicate method bodies across the six adapters.
- **`crossTabSync.ts` `window` use** — correctly guarded by `typeof window !== 'undefined'` with a
  matching `removeEventListener`. Correct code.
- **Route literals in `csvColumnMapper`** — its `'pedigree'` hits are a field-group value, not a
  route. The routing finding is therefore limited to `App.tsx` (53 + 56 comparison literals) and the
  two canonical lists.
- **Magic byte-size numbers** — the first scan reported a "1 GiB literal in 7 files". It could not be
  reproduced (`1024 * 1024 * 1024` appears in zero files; the match came from registry prose). The
  apparent 50 MiB group is four *different named* constants (`MAX_PHOTO_UPLOAD_BYTES`,
  `MAX_CSV_BYTES`, `MAX_VET_PDF_PREVIEW_BYTES`, `MAX_DELTA_JSON_BYTES`) that happen to share a round
  value, not one duplicated constant. Dropped as a finding.
- **UI reaching into the raw snapshot** — components touch only 2 distinct `snapshot.*` fields each;
  the 21–23 field reads live in the store and domain modules. That is the design working, not a leak.
- **Clone scan across 1,867 functions** — zero wholesale copied functions. The duplication is at
  helper and block level, not whole-function level.

- **"Silent no-op batching on the mobile durability path"** — disproved by tracing callers: no
  production code calls `batch` on a backing adapter (only `this.batch` inside implementations),
  `beginTransaction` has zero call sites, and all four `flush` calls are guarded. The capability matrix
  is accurate; the durability consequence was not. §6.1 and the triage are corrected.
- **Blocking dialogs** — hypothesised and disproved: no `window.confirm/alert/prompt` in `src/`.
- **`innerHTML` as an XSS surface** — one site, sanitized and script-stripped (see §6.6).

## Checked and clean (do not re-scan these first)

- **No type escapes**: zero `as any` / `@ts-ignore` / `@ts-expect-error` in code (only prose mentions
  inside the improvement registry).
- **Layer allowlist empty**: `scripts/layer-allowlist.json` is `[]`; the only `engine -> features` and
  `domain -> hooks` imports are inside `__tests__`.
- **Zero module-level import cycles** (Tarjan SCC over 2,090 resolved edges).
- **No duplicated exported constants** — no `SCREAMING_CASE` name is defined in two files.
- **No duplicated type shapes** across files.
- **No duplicate class-method bodies** (117 methods compared).
- **No giant `switch (route|kind|type)`** anywhere; route handling is not switch soup.
- **No wholesale copied functions**: zero identical function bodies across 1,867 compared.
- **No in-place `snapshot.*` mutation** in components by the scanned patterns
  (`.push/.splice/.sort/.reverse` on snapshot/state objects).
- **No `JSON.parse(JSON.stringify(…))` deep clones** anywhere in `src/`.
- **Components do not read snapshots directly**: 2 distinct `snapshot.*` fields each in `App.tsx`
  and the two biggest screens — the raw-data coupling is confined to store/domain modules.
- **Only 6 TODO/FIXME/HACK and 4 `eslint-disable`** in 246k lines; 3 of those disables are the
  suppressed-effect copies in §1.5.

## Triage — severity vs. cost

Two separate questions: what can actually hurt a breeder's data, and what buys the most for the least
work. Effort assumes a normal diff-first change; every fix needs `npm ci` before it can be verified,
because dependencies are not installed in this environment.

### A. Most serious, by consequence

| # | Finding | Why it is serious | Effort |
| --- | --- | --- | --- |
| 1 | ~~Unsafe CSV fork~~ (§1.3) — **fixed, IMP-274** | Feed-ledger export now escapes through the dependency-free `@engine/codecs/csvCells`, so it gets `sanitizeCsvFormulaCell` and the 20k cap; boot closure stayed 31 chunks / 1,189 KiB | XS |
| 2 | 245 silent catches (§2.3, §6.2) | Swallowed failures in SQLite/OPFS/sync. **Audited, IMP-274:** every comment-only catch that stated no reason was read with its surrounding code; each has a fallback/rebuild/upward-reject path below, 10 comments rewritten, no live failure found | XS read, S fix |
| 3 | ~~Drifted species-reset effects~~ (§1.5) — **fixed, IMP-274** | One `useSpeciesReset` trigger, no dependency suppressions; each screen still owns its field list, which is the part that legitimately differs | S–M |
| 4 | ~~`parseIsoUtcMs` drift~~ (§2.1) — **fixed, IMP-274** | One parser in `models.ts` with a pinned test; report ranges and analytics now read padded dates identically | S |
| 5 | God store + escape hatches (§1.1, §6.3) | Not a bug itself: 6,101-line function, 187 keys, 30.85% statement coverage, 97 non-null assertions — it is what makes every other fix risky | XL |
| 6 | ~~21 export templates~~ (§4.3) — **fixed, IMP-274** | The wrapper is now one engine shell with byte-identical output; the per-template CSS stays, because unifying it would change exported documents | L |
| 7 | ~~Storage capability divergence~~ (§6.1) — **fixed, IMP-274** | Latent, so the fix is a contract change rather than a bug fix: `supportsFlush`/`supportsClose` flags plus `hasStorageOperation`/`assertStorageOperation`, with every flag pinned to method presence by a five-backend parity test. No no-op members were added | M |

### B. Most improvement for the least work

| Rank | Fix | Effort | Payoff |
| --- | --- | --- | --- |
| 1 | Repoint `conflictResolver` at `models.ts` | **1 line** | Removes the production importer → demo-data dependency; `isSampleTestingId` already exists at [models.ts:3306](../src/domain/models.ts#L3306) |
| 2 | Swap `feedInventory`'s `escapeCsvCell` for the engine codec | **~10 lines** | Closes finding A2; the import direction already exists at [csvExport.ts:29](../src/domain/csvExport.ts#L29) and [mileageTaxLog.ts:15](../src/domain/mileageTaxLog.ts#L15); a `feedInventory.test.ts` already covers the exporter |
| 3 | ~~One `ROUTES` constant~~ — **fixed, IMP-274** | **S** | Replaces 143 route-name literals in `App.tsx` (56 comparisons, 53 `setRoute(…)` sites, shortcut and nav ids) with one map typed by the existing `WorkspaceRoute` union; boot closure and chunk graph unchanged |
| 4 | Test-fixture factory | **S** | 11 render suites paste the same snapshot literal; one helper removes drift from the suites that guard the UI |
| 5 | `useSpeciesReset()` hook | **S–M** | 10 copied effects → 1, and the 3 suppressed-dependency bugs go away with them |
| 6 | Audit the 24 catches with no safety wording | **XS** | Each is either a bug or a comment fix; smallest list in the audit |
| 7 | Shared dashboard block shell | **M** | 5 copies → 1 inside the worst-nested file (depth 15, 1,675 lines at ≥24 spaces) |
| 8 | Backend parity for `batch`/`beginTransaction`/`flush`/`close` | **M** | Hardening only — nothing calls these on a backend today (A7), so no user-visible bug is fixed by it |

### C. Defer

- **`buildReportBody` split** and **`escapeHtml` unification** — both must keep output byte-identical
  across 336 call sites / 28 report kinds; high regression risk for readability gain.
- **`StorageAdapter` split (86 members)** and **`useWorkspaceStore` split (6,101 lines)** — correct
  endgame, XL, and should follow, not precede, the cheap correctness fixes.
- **Dead exports (139)** — tree-shaking already removes them from the bundle, so the runtime payoff is
  zero; it is housekeeping, not an improvement.

### D. Recommended first three, if the owner wants a short list
1. **CSV escape swap** (A2, XS, security) — smallest diff with a real consequence.
2. **`useSpeciesReset` hook** (A4, S–M, correctness) — removes three suppressed-dependency bugs.
3. **Route constants** (B3, S, mechanical) — no behaviour change, makes the next refactor safer.

The storage row is deliberately **last**: it was row 1 in the first draft and became a latent trap once
the callers were traced. The first fixes should come from rows 1–3.

**Execution queue (owner-approved set):** Q1 CSV escape → Q2 route constants → Q3 `parseIsoUtcMs` →
Q4 `useSpeciesReset` → Q5 the 24-catch audit → A1 storage capability contract → Q6 export shell →
Q7 store split. A1 landed as IMP-274 and Q6 as IMP-274; Q7 landed as IMP-274…282, so the execution
queue is complete. Both handoffs were deleted in the runs that finished them, as the AGENTS
finished-plan rule requires — this log is the record they left behind.

## Ratchet baseline (one number per finding — each fix must lower its own)

Measured 2026-11-29 on `e576c46`. The rule: a fix re-measures its row and lowers the number in the
same change. **No row may go up.** A fix that would raise a row (e.g. adding a helper copy) is the
wrong fix.

| # | Metric | Baseline | Where |
| --- | --- | --- | --- |
| R1 | CSV escaper definitions in `src/` | **3** (was 4 — the unsafe `feedInventory` fork is gone, IMP-274): the `csvCells` pair plus the csv-exporter wrapper; boot closure unchanged at 31 chunks / 1,189 KiB | §1.3 |
| R2 | Route-name literals at `App.tsx` runtime call sites | **0** (was 143 — 56 comparisons, 53 `setRoute(…)` sites, 14 shortcut ids, 13 nav ids, 6 mobile-nav ids, 2 prompt-return ids; IMP-274); the 18-entry `ROUTES` map and one type union still spell names | §5.4 |
| R3 | `parseIsoUtcMs` copies | **1** (was 3 — one exported parser in `models.ts`, verified by `modelsDateParsing.test.ts`; the three local calls now read the shared export, so a fourth copy would be a new definition, not an import) | §2.1 |
| R4 | Species-switch reset effects | **1 hook, 0 suppressions** (was 10 copies with 3 suppressed deps — IMP-274; the field lists still differ per screen, the trigger does not) | §1.5 |
| R5 | Comment-only catches with no safety wording | **0 unclassified** (was 24; re-measured 35 with the broader rule — 10 comments rewritten to name the failure and its fallback, the rest already stated one, no live failure found — IMP-274) | §6.2 |
| R6 | `<!DOCTYPE html>` emitters in `src/` (tests and registry prose aside) | **1** (was 21 across 12 modules — IMP-274 moved them onto `@engine/render/htmlDocument`; per-exporter CSS is unchanged on purpose) | §4.3 |
| R7 | `useWorkspaceStore` size | **Q7 complete (IMP-274…282): file 6,533 → 3,273 lines, function 6,101 → 2,847 lines**; 187 keys unchanged and `verify:contract` green; 97 non-null assertions untouched | §1.1, §6.3 |
| R8 | Largest screen | 4,773 lines, depth 15, 1,675 deep lines | §3.1 |
| R9 | Untouched-by-fix hygiene counts | `catch {}` empty 0 · module cycles 0 · type escapes 0 · layer allowlist `[]` · `window.confirm` 0 · `innerHTML` 1 | §2.3, §6.6 |
| R10 | Allowlisted chunk cycles | **0** (was 25 on `e576c46`, 18 at the structural-debt handoff's baseline — IMP-427 emptied the ratchet at 117 chunks / 636 static edges, boot 30 / 1,262 KiB) | §2.5 |
| R12 | Rendered ledger size | `IMPROVEMENTS.md` **619,456 → 561,830 bytes** (−9.3%) and `PROMPT_CHANGES.md` **24,005 → 21,753** (−9.4%) after `LEDGER_PROSE_LIMITS` (Why 240, Summary 320, rationale 180 — IMP-274); checks and numbered recovery steps emitted whole | §2.2 |
| R11 | Chunk-budget headroom | Code budgets exact-measured after the data split (IMP-274): largest code chunk **350 KiB**, precache **6,423 KiB**, boot 31 chunks / **1,191 KiB**; the registry prose has its own 829 KiB allowance (measured 788), so ledger entries no longer move the code caps | §2.5 |
| R13 | Optional storage members reachable without a capability check | **0** (was 4 members on 2 backends that lacked them — IMP-274: flags + `hasStorageOperation`, pinned flag-to-method by `storageOperationParity.test.ts`) | §6.1 |

R9 exists so a fix cannot trade one clean row for another: if a change adds an empty catch, a type
escape, a layer import, a blocking dialog or a second `innerHTML`, that is a regression even if its
own row improved.

## Open threads for the next rounds

_All eight are closed: rounds 4–6 did #1–#4, #6 and #7, and Round 7 did #5. Nothing here is queued, so_
_the list stays as the record of what each produced; a new round needs the owner's pick._

1. **Branch density ranking** — count `if`/`else if`/`case`/`&&`/`||` per function to find the hot
   functions that are not also the longest (size ≠ complexity).
2. **JSX-level duplication** — the window metric is too crude for TSX; a token-normalized block scan
   across `components/` should confirm or kill the "shared card/section wrapper" hypothesis.
3. **Screen × store-key coupling matrix** — for each screen, which of the 187 returned keys it reads.
   That sizes the `storeFacades` refactor and shows which facade would pay off first.
4. **Adapter divergence sheet** — diff the six adapters method by method on load / persist / quota /
   recovery and list every behavioural difference; that is the real maintenance cost of §3.7.
5. **Chunk-cycle causality** — map each allowlisted chunk pair to the specific module edges (static
   and dynamic) that create it, so the ratchet can be attacked in one place. **Closed in Round 7:**
   all 25 cycles are mapped to 51 chunk edges and their module imports, with the pivot modules named.
6. **`catch {}` classification** — split the ~130 silent catches into deliberate probes vs swallowed
   real failures; that list is a bug-hunting map.
7. **Dynamic-import map** — list all 73 sites with their trigger (user action vs boot) and decide
   which belong in a single lazy-loader module.
8. **Owner triage** — after the above, a cost/risk table so the first fix can be chosen.

## Candidate order (undecided — for the owner's pick, not a decision)

| Candidate | Why first | Rough size |
| --- | --- | --- |
| Fix `feedInventory` CSV escape fork | Only security-flavoured finding; one function | XS |
| Repoint `conflictResolver` → `models.ts` | One import line | XS |
| `useSpeciesReset()` hook for the 10 effects | Kills 3 suppressed-dependency bugs at once | S–M |
| Shared dashboard block wrapper | Removes 5 copies in the worst-nested file | M |
| Wire `storeFacades` into screens | Retires 51/41/38-prop wiring | L |
| Split `buildReportBody` per report kind | One function, 28 kinds, clear seams | L |
| Split `useWorkspaceStore` into its 28 slices | Largest structural win, largest risk | XL |
| ~~One page shell for the 21 HTML exporters~~ — **fixed, IMP-274** | Biggest same-job-many-times cluster; the wrapper collapsed 21 → 1 with byte-identical output | L |
| Split the 86-member `StorageAdapter` into narrower ports | Unblocks test doubles and adapter work | L |
| One route-name constant instead of 109 literals in `App.tsx` | Cheap, compiler-checked, kills the third copy of the list | S |
| ~~Give OPFS + native backends `batch`/`beginTransaction`/`flush`/`close`~~ — **fixed, IMP-274** as capability flags instead | Latent optional-member trap only — no production caller today (verified §6.1) | M |
| Audit the 24 catches with no safety wording | Smallest possible list; each is either a bug or a comment fix | XS |
