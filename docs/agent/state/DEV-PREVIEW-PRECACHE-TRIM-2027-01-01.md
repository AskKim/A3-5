SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — Dev preview precache trim proposal (2027-01-01)

**Last-Edited Timestamp:** 2027-01-01
**Base:** fresh `AskKim/A3-5` `origin/main` `bd48caa0a`.
**Status:** proposal only. It waits on Kim's word for the two `vite.config.ts` lines. No budget number, CI file, config file or code change is in this branch.

## PART 1 — FOR HUMANS

`main` passes both bundle directions today. The dev preview is at its ceiling: 107 entries / 5022 KiB of 5022 KiB. The keeper build is 98 entries / 4705 KiB of 4726 KiB. We want 2-3 KiB of room back without a budget raise.

The import hub carries two small panels in its precached chunk:
- `IncomingFileTriageDialog` opens only when a file is handed to the app.
- `QuickFileConverterPanel` is shown in the Imports section.

When both are lazy-loaded, they leave the hub chunk and become on-demand chunks. One small shared helper (`csvColumnMapper`, 526 B) also becomes its own chunk. With no ignore list entry, the build still precaches the two new chunks, so the total grows by about 1.5 KiB instead of falling. The build only leaves a lazy chunk out of the precache when its file name is listed in `vite.config.ts` under `globIgnores`. This job could not touch that file without Kim's word.

If Kim allows the two lines below, the split gives about 7 KiB back in both directions: keeper about 4698 KiB (99 entries), dev preview about 5015 KiB. Both panels still open on demand. Tradeoff: on the first offline use after install, the new chunk has not been cached yet; the inline boundary shows its Try again note. After one online use, the chunk is cached and both open offline.

## PART 2 — FOR AI / DEVELOPERS

**Code part (tested at `1ac2c6bae`, then reverted; not pushed):**
- `src/components/ImportExportHubScreen.tsx`: change the static `IncomingFileTriageDialog` import to `import type` for `IncomingFileTriageDialogProps` and `IncomingTriageKind`; add `const IncomingFileTriageDialog = retryableLazy<IncomingFileTriageDialogProps>(() => import('./incoming/IncomingFileTriageDialog').then((mod) => ({ default: mod.IncomingFileTriageDialog })))`; render only when `incomingTriage !== null`, inside `<InlineChunkBoundary label="the incoming file choices"><Suspense fallback={null}>…`.
- `src/components/hub/HubImportsPanel.tsx`: change the static `QuickFileConverterPanel` import to `import type` for `QuickFileConverterPanelProps`; add `retryableLazy` the same way; wrap the panel in `<InlineChunkBoundary label="the quick file converter"><Suspense fallback={null}>…`.

**Exact `vite.config.ts` patch:** in `injectManifest.globIgnores`, directly after `'assets/SyncConflictHarnessPanel-*.js',` (line 914):

```diff
             'assets/SyncConflictHarnessPanel-*.js',
+            'assets/IncomingFileTriageDialog-*.js',
+            'assets/QuickFileConverterPanel-*.js',
             // Service-worker registration glue is imported only when the app is online (offline
```

**Measured on `1ac2c6bae` (baseline on `main` is the same 98 entries / 4705 KiB keeper and 107 entries / 5022 KiB dev preview):**
- Lazy split with no `globIgnores` line, keeper `npm run build`: 101 entries / 4707 KiB (4,819,163 B).
- Hub chunk: 209,572 B → 202,096 B (−7,476 B).
- New chunks: `IncomingFileTriageDialog-*.js` 2,799 B, `QuickFileConverterPanel-*.js` 5,617 B, `csvColumnMapper-*.js` 526 B.
- Expected after the two ignore lines (keeper, same source, 4,817,160 B baseline − 6,950 B): **99 entries / 4698 KiB** (about 4,810,210 B = 4697.5 KiB), about 7 KiB less than today's 4705 KiB. Keeper ceiling stays 4726 KiB.
- Expected dev preview: about **5015 KiB** (today's 5022 KiB minus the same 6,950 B). This is an estimate; run `npm run verify:bundle-budget` after applying to confirm both directions.

No `scripts/chunk-budget.json`, `.github/workflows/ci.yml` or budget number changes.
