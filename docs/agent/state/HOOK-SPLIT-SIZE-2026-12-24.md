SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Hook split size: where the 18 KiB in `useWorkspaceStore` sits — 2026-12-24

**Last-Edited Timestamp:** 2026-12-24

## PART 1 — FOR HUMANS

Splitting the store hook into 18 small files did not change what the app does, but it grew the dev
preview precache from **4976 KiB to 4994 KiB (+18 KiB)** and the entry chunk from **370 KiB to
388 KiB (+18,759 B)**. The files themselves do not cost bytes: when the same 17 new files were
merged into two files with no code change, the build stayed byte-for-byte the same size (4994 KiB,
index 397,252 B). The cost is the **named objects the split introduced at every new boundary**:
each piece receives a deps object and `state`, and returns a 20–40-key result object. JavaScript
property keys cannot be minified, so every long key is written again at the producer and at each
consumer. Restoring the same code to the one existing `useWorkspaceStore.ts` module removes all of
that plumbing and returns the tree to **4976 KiB** and a **370 KiB** entry chunk.

The short answer: in this repo a split is worth its bytes only when the moved code is a leaf with a
small, direct interface. A split that passes the store's big state object through several new
modules costs about 18 KiB and does not fit the 4976 KiB precache ceiling. Grouping the files by
consumer does not help if the big object interfaces stay; fewer boundaries with shared local
variables do help.

## PART 2 — FOR AI / DEVELOPERS

### Measurement setup

All numbers are real **dev preview** builds:

- engine submodule initialized first: `git submodule update --init --recursive` (`packages/engine` at
  `54dd577aaaf69415da44c7e938c781c168c4a64f`; no engine file changed)
- `npm ci`
- `GITHUB_REPOSITORY=AskKim/A3-5 DEV_PAGES_REPO=AskKim/A3-5 npx vite build --base /A3-5/`
- `GITHUB_REPOSITORY=AskKim/A3-5 DEV_PAGES_REPO=AskKim/A3-5 npx tsx scripts/verify-chunk-graph.ts`
- ceiling under test: `scripts/chunk-budget.json` `devPreview.precacheKiB` **4976** (devPreview
  `largestChunkKiB` 371). No budget file was edited.

| Tree | commit | chunks | edges | entry `index-*.js` | boot | precache | verdict |
| --- | --- | ---: | ---: | ---: | ---: | ---: | --- |
| `origin/main` | `1f7879611` | 115 | 657 | 379,750 B = 371 KiB | 21 chunks / 1198 KiB | 132 entries / **4973 KiB** | PASS |
| split branch `spaghetti/workspace-store-split-2026-12-24` | `f6355914f` | 113 | 613 | 397,252 B = 388 KiB | 18 chunks / 1217 KiB | 130 entries / **4994 KiB** | FAIL: precache 4994 > 4976, largest chunk 388 > 371 |
| split branch parent (same tree, no split) | `9b91d92eb` | 113 | 613 | 378,493 B = 370 KiB | 18 chunks / 1198 KiB | 130 entries / **4976 KiB** | PASS |
| scratch (a): split folded into existing `useWorkspaceStore.ts` | `b8e807fea` | 113 | 613 | 378,493 B = 370 KiB | 18 chunks / 1198 KiB | 130 entries / **4976 KiB** | PASS |
| scratch (b): split grouped by consumer, 2 files, same interfaces | `c3e4159f9` | 113 | 613 | 397,252 B = 388 KiB | 18 chunks / 1217 KiB | 130 entries / **4994 KiB** | FAIL: same as split |

`origin/main` and the split branch differ by other commits between `1f7879611` and `9b91d92eb`
(notably prompt prose 310 vs 334 KiB and 132 vs 130 precache entries), so the clean split delta is
**parent `9b91d92eb` → `f6355914f`**: entry +18,759 B, precache 4976 → 4994 (+18 KiB), boot
1198 → 1217 KiB (+19 KiB), chunk count and precache entries unchanged (113 chunks, 130 entries).
`origin/main` → split branch is 4973 → 4994 (+21 KiB) and entry 371 → 388 KiB; the parent build is
the one that reproduces the reported 370 → 388 KiB and 18 KiB result exactly.

Scratch branches are local commits created only for this measurement; neither was pushed, merged,
or kept in the docs branch.

### 1. Where the extra bytes sit

Only one chunk changed. The entry chunk `index-*.js` grew by **+18,759 B**; the other changed JS
chunks moved by −3 to +4 B (hash/minor noise): `HerdScreen` −2, `ImportExportHubScreen` +4,
`PrintPreviewModal` +1, `SettingsRouteView` −3. No chunk or precache entry was added.

Byte cause, measured from `--sourcemap` builds of the parent and split trees, attributing emitted
bytes through the source map:

| Cause | Amount | Evidence |
| --- | ---: | --- |
| Module wrappers | **0 B** | No `__esm`, `__commonJS` or `init_*` wrappers exist in the emitted code; rolldown flattens the modules into the entry chunk. Top-level function names still mangle to 1–2 letters (`Ac`, `jc`, `Mc`, `kh`). Merging 17 files into 2 with no code change (scratch b) gave the identical 397,252 B index. |
| Changed minification | **0 B attributable** | Same Vite 8 / rolldown / oxc pipeline and config. Function and local names are still shortened. The grown names are object property keys, which no JS minifier may rename. |
| Extra exports keeping code alive | **0 B** | The moved code was already live inside the monolith; the split added no new behaviour and `storeTypes.ts` is type-only (0 B emitted). |
| Lost shared local scope / cross-module object plumbing | **+18,759 B (all of it)** | The split replaced short local variables (`o`, `s`, `c`, …) with named deps/state/result objects at each boundary. The 17 new hook modules own 32,566 B of emitted code in `index`; `useWorkspaceStore.ts` fell from 23,642 B to 9,853 B (−13,789 B); net +18,777 B by source-map span rounding (actual file delta +18,759 B). |

Identifier bytes in the entry chunk grew by 17,083 B total; identifiers of 8+ characters grew by
**16,548 B** (155,340 → 171,888 B), nearly the whole +18,759 B. Example repeated property-key
counts in the entry chunk, parent → split: `syncOperationsHydratedRef` 15 → 28,
`hydrateSnapshotForExport` 29 → 43, `saveSafetyRollingBackup` 50 → 66,
`clearLocalSyncAndBackupReminderState` 23 → 37, `sliceCorePorts` 0 → 16,
`refreshVaultAndColdStore` 32 → 49, `mirrorSnapshotToNativeVaultIfWrapped` 6 → 16,
`recordBackupExport` 15 → 23, `rebuildMaxRevIndex` 11 → 21,
`replaceSyncOperationsWithRetention` 4 → 11. Those ten keys alone add about 2,920 B.

Per new module emitted bytes in `index` (source-map attribution; `storeTypes.ts` is type-only and
emits 0 B):

| New module | B | New module | B |
| --- | ---: | --- | ---: |
| `useRecoverySliceWiring.ts` | 3,685 | `useWorkspaceNavigation.ts` | 1,996 |
| `useWorkspaceStoreRuntime.ts` | 3,568 | `useWorkspaceHistory.ts` | 1,857 |
| `useHusbandrySliceWiring.ts` | 3,153 | `useStorePanelState.ts` | 1,293 |
| `useStorePersistence.ts` | 3,059 | `useStoreServices.ts` | 1,011 |
| `useSpeciesSliceWiring.ts` | 2,752 | `useStoreNotices.ts` | 988 |
| `useStoreShellState.ts` | 2,610 | `useStoreStartup.ts` | 854 |
| `useSyncSliceWiring.ts` | 2,599 | `useCollectionSliceWiring.ts` | 513 |
| `useStoreLookupAndReload.ts` | 2,130 | `useStoreRefs.ts` | 339 |
| | | `useStoreState.ts` | 159 |
| **17 files total** | **32,566** | | |

The pattern is in the source: e.g. `useRecoverySliceWiring.ts` destructures a 14-key deps object,
destructures `state` into 24 names, and returns another 30-key object; `useWorkspaceStoreRuntime.ts`
rebuilds those keyed argument objects for five slice wirings. The monolith used the same values as
local variables. That is the whole 18 KiB.

### 2. Why the entry chunk grows

Yes. The split modules are pulled into the entry chunk because they are **statically imported** all
the way from the entry:

- `src/App.tsx` statically imports `useWorkspaceStore` (line 62) and calls it in the root component
  (line 131), so the store is needed before first paint.
- `src/hooks/useWorkspaceStore.ts` statically imports `workspaceStore/useWorkspaceStoreRuntime.ts`,
  which statically imports every other new module. None of the new modules uses `import()`.
- `vite.config.ts` has `rolldownOptions.output.codeSplitting.groups` for named vendor/domain/store
  chunks, but none of the new workspace-store job modules is named there (only the pre-existing
  `pendingKeeperAction.ts` rides in `speciesMigration`). Rolldown's default chunking therefore keeps
  every statically reachable module in the importer's chunk, which here is `index`.

Boot closure confirms it: boot chunk count stays 18 but boot bytes go 1198 → 1217 KiB (+19 KiB).
A lazy chunk would not fix the precache total anyway (every emitted precache entry counts toward
4976 KiB), and the root store hook cannot be deferred past first paint.

### 3. Alternative boundaries on scratch branches

Both tests start from `f6355914f` and keep all behaviour; only the boundaries change.

**(a) Fewer boundaries, larger pieces, behind one existing module — branch
`scratch/hook-split-boundary-a` (`b8e807fea`).** The 17 new hook files were removed and their
unchanged code was returned to the existing `src/hooks/useWorkspaceStore.ts` module (restored from
the split parent `9b91d92eb`; the `useWorkspaceStore.ts` public surface is unchanged).

- `index-*.js`: **378,493 B = 370 KiB**
- precache: **130 entries / 4976 KiB** — **exactly at the 4976 ceiling, PASS**, 18 KiB less than
  the split.
- boot: 18 chunks / 1198 KiB; 113 chunks, 613 static edges.

**(b) Same split grouped by consumer, no module shared by three callers — branch
`scratch/hook-split-boundary-b` (`c3e4159f9`).** The moved code was merged into two
consumer-owned files: `useStoreState.ts` (4 state/ref/shell/panel modules) and
`useWorkspaceStoreRuntime.ts` (the 13 runtime/persistence/wiring/notice modules). Every new module
is then imported by at most one consumer (`useStoreState` → runtime, runtime → `useWorkspaceStore`;
`storeTypes` is type-only). The object interfaces inside are unchanged.

- `index-*.js`: **397,252 B = 388 KiB** (byte-for-byte the same size as the split)
- precache: **130 entries / 4994 KiB** — **over the 4976 ceiling by 18 KiB**, no saving against the
  split.
- boot: 18 chunks / 1217 KiB; 113 chunks, 613 static edges.

Reading the two results together: file count and caller fan-out are not what cost the bytes. The
same interfaces in fewer files emitted exactly the same bytes; collapsing the interfaces into one
shared local scope removed all 18 KiB.

### 4. Plain-word answer

**Is splitting hooks worth the bytes here?** Only for the right kind of split. The store hook has
one big shared state and many values that every part uses; cutting it into small job modules made
each part pass a named box to the next part, and every key in those boxes is written twice and
cannot be shortened by the minifier. That is 18 KiB, and it pushes the dev preview 18 KiB over its
ceiling and the entry chunk 17 KiB over its chunk ceiling. If the split is for reading, the cheap
way is to keep the tightly coupled store code in one module (optionally with clear sections and
small local helper functions in the same file) and split out only self-contained helpers that take
a few plain arguments and return a small result. If a new module boundary is unavoidable, pass
positional values or a small tuple instead of a 20-key `state`/deps object and do not return a
30-key facade; grouping files by consumer alone does not save a byte.
