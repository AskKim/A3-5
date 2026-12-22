SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — M1 re-baseline and utils protocol-vs-meaning disposition, 2026-12-21

**Last-Edited Timestamp:** 2026-12-21
**Job:** `M1`, row in `AskKim/staging` `plans/handoff-v4-engine-extraction.yaml` (`scripts/audit-layers.ts + src/utils/`).

## PART 1 — FOR HUMANS

### What changed

No source file moved and no boot-locked file changed. This run re-measured the tree, confirmed the
SQLite whole-image writer path, and recorded a per-file verdict for all 17 modules in `src/utils/`
under decision `2026-12-07-split-by-protocol-not-by-read-write`. Only this state page and the doc
index rows are new.

### Proof

- `npm run verify:layers` PASS — 0 allowlisted, 0 new, 0 circular imports.
- `npm run verify:engine` PASS.
- `npm run verify:extraction` PASS — 76 test files / 965 tests passed with no Pedigree layer present.
- `npm run verify:modules` PASS — 94 framework + 687 content modules verified and synced.
- `npm run verify:gates` PASS (run before landing).

## PART 2 — FOR AI / DEVELOPERS

### Re-baseline on merged `main` `f628e18bf` (2026-12-21)

| Measure | Value |
| --- | --- |
| Non-test modules (`MODULES.md`) | 781 total: 94 framework (54 engine, 23 features, 17 utils) + 687 content |
| Plan's 2026-12-20 figure | 754 total: 83 framework (44 engine, 22 features, 17 utils) + 671 content |
| `react` / `lucide-react` imports in non-test `src/engine` + `src/features` | 0 |
| `src/utils/` non-test modules | 17 |
| `sqliteWasmStorageAdapter.ts` `persistDatabase()` call sites | 5 (`clear`, `batch`, `flush`, `close`, `importRawSqliteBytes`), plus its definition |

The jump since 2026-12-20 is the landed OPFS SQLite driver work and later content modules; it is not
a change in M1. `MODULES.md` matches the live tree.

### SQLite write routing

`src/engine/storage/sqliteWasmStorageAdapter.ts` routes every whole-image write through
`persistDatabase()` (`:180`): `setItem`/`removeItem` go through `batch()` (`:342`), `clear()` (`:236`),
`flush()` (`:351`), `close()` (`:360`) and `importRawSqliteBytes()` (`:387`). `exportRawSqliteBytes()`
(`:371`) only reads the image out. `IStorageAdapter` is unchanged.

### `src/utils/` per-file verdicts

Decision: `2026-12-07-split-by-protocol-not-by-read-write` — protocol stays in the generic package,
meaning stays in Pedigree; no standalone `src/utils/` library. "Fold-into-engine" means the file can
move with the extracted engine/features package when its own row allows it; M1 moves nothing.

| File | Verdict | Reason |
| --- | --- | --- |
| `canvasUtils.ts` | fold-into-engine | Content-free canvas teardown and dimension clamp; already calls `@engine/primitives/canvasAreaClamp`; no React. |
| `comboboxListPlacement.ts` | fold-into-engine | Pure dropdown placement geometry; no React and no Pedigree meaning. |
| `comboboxNav.ts` | fold-into-engine | Pure WAI-ARIA combobox index math; no React and no DOM. |
| `es2018Shims.ts` | keep-in-Pedigree | Boot-lock shim target for `src/App.tsx` and `src/main.tsx`; plan keeps it app-local. |
| `freshShellReload.ts` | keep-in-Pedigree | Stale-shell reload marker and precache message names belong to the starter shell, not the engine protocol. |
| `googleCalendarClient.ts` | fold-into-engine | Pure Google Calendar PKCE/REST transport (protocol); M2 `B6` moves it into `@features/google-calendar`; app wiring keeps the online flag and redirect URI hooks. |
| `keeperActionField.tsx` | keep-in-Pedigree | React component for crash/recovery copy (`CRASH-REPORT-6`); app meaning and UI. |
| `lazyRoute.tsx` | keep-in-Pedigree | Boot-lock shim target (`src/App.tsx`); plan keeps it app-local. |
| `perfTiming.ts` | fold-into-engine | Generic labelled duration ring with no React or content terms. |
| `staleShell.ts` | keep-in-Pedigree | Compares the build stamp with deployed `/build.json`; starter deploy plumbing. |
| `useAccessibleDialog.ts` | adopt lib | Plan decision: replacement candidate for a proven dialog focus-trap library; boot-lock shim target. |
| `useActionNotice.ts` | keep-in-Pedigree | React UI notice behaviour and timing tied to keeper actions. |
| `useAsyncSubmitLock.ts` | keep-in-Pedigree | React UI double-submit guard; boot-lock shim target for `src/App.tsx`. |
| `useKeyboardInset.ts` | keep-in-Pedigree | Browser keyboard inset for app sheets; boot-lock shim target for `src/App.tsx`. |
| `useVirtualWindow.ts` | adopt lib | Plan decision: replacement candidate for a proven list virtualizer. |
| `webFileActions.ts` | keep-in-Pedigree | Browser file share/download/copy swap boundary; plan keeps it app-local. |
| `webPdfActions.ts` | keep-in-Pedigree | Browser raster/PDF download swap boundary; plan keeps it app-local. |

Counts: 5 fold-into-engine, 2 adopt lib, 10 keep-in-Pedigree.

### Scope held

No file in `src/utils/` moved. `src/main.tsx`, `src/App.tsx`, `index.html`, `release`,
`.github/workflows/deploy-pages.yml` and `prompts/master_system_prompt.md` were not edited. M2, M4,
M5 and M6 were not started.
