<!--
SPDX-License-Identifier: AGPL-3.0-or-later
-->

# M1 — Engine Re-baseline & utils disposition on fresh main (2026-12-22)

**Last-Edited Timestamp:** 2026-12-22
**Job:** V4 engine prep row `M1` (`scripts/audit-layers.ts + src/utils/ | M1 re-baseline & utils protocol-vs-meaning disposition`) — measure-and-record only. No source or test edit, no file move, no boot-lock change.
**Tip sha:** `fcc0c93b283ee494dc541f4c9f57fb04f75f5ead` (`origin/main` at branch start; read-only branch `m1-rebaseline`; submodule `packages/engine` at `99f8df2cf727d8065fcbd942a5ea7be1649b47a1`).
**Build stamp:** keeper build built from this tip into `dist/` at base `/`: `assets/index-B1jYOY82.js`, `commit: fcc0c93b`, `builtAt: 2026-12-22T09:54:46.484Z`, `appVersion: 0.1.0-alpha.4`, `dev: false`. The build and measurement ran on commit `fcc0c93b` before merge `63f728107`.
**Plan row:** read only from `AskKim/staging` `plans/completed/handoff-v4-engine-extraction.yaml`; no edit. The row still reads `[TODO]`. Its plan `next_action` says M1, M2 and M4 still read `[TODO]` even though the cutover landed, so each must be re-checked against main.

## PART 1 — FOR HUMANS

The V4 engine extraction is already on main (M6 closeout, 2026-12-22). This row only measures the tree again and records what it sees.

- **Modules:** today `MODULES.md` counts **796 non-test modules: 106 framework (60 engine, 30 features, 16 utils) + 690 content**. That is up 38 from the plan baseline of 758 (87 framework + 671 content) at `d0986b154`, which this run confirmed against that commit's `MODULES.md`.
- **Framework test suites:** **74 test files / 854 tests**, split 50 engine, 14 features and 10 utils. **0 stranded.** The plan's baseline says 62 suites + 2 stranded, but a direct file count of `d0986b154` gives 65 suites + 2 stranded, so the 62 is not reproduced. The two stranded tests moved beside the framework code they test in B7.
- **Writes:** `packages/engine/src/engine/storage/sqliteWasmStorageAdapter.ts` (the extracted location of the plan's `src/engine/...` path) still routes every database write through `persistDatabase()`.
- **`src/utils/`:** the repo root now has 9 non-test files. Eight stay in Pedigree/Starter (`es2018Shims.ts`, `lazyRoute.tsx`, `webFileActions.ts`, `webPdfActions.ts`, `freshShellReload.ts`, `keeperActionField.tsx`, `staleShell.ts`, and the boot-lock `useAsyncSubmitLock.ts` shim). One is an **adopt a library** candidate: `useAccessibleDialog.ts`, which is now only a boot-lock shim to the engine hook. No root `src/utils/` file is left to fold into the engine; the earlier fold candidates already live in `packages/engine`.
- **React rules:** `packages/engine/src/engine` and `packages/engine/src/features` are **`react`-free and `lucide-react`-free** (0 files, source or tests). React hooks live in `packages/engine/src/utils` under `@engine/react/*`, outside those two trees.

## PART 2 — FOR AI / DEVELOPERS

### 1. Four gates on `fcc0c93b2`

| Gate | Exit | What it printed |
| --- | --- | --- |
| `npm run verify:layers` | 0 | `PASS — 0 allowlisted legacy violation(s), 0 new; component→storage coupling 0/0 (burn-down only); 0 circular module import(s).` |
| `npm run verify:engine` | 0 | `tsc -p tsconfig.engine.json --noEmit`; clean, prints no counts. |
| `npm run verify:extraction` | 0 | `PASS — isolated packages/engine/src/engine + packages/engine/src/features + packages/engine/src/utils compiled with zero domain/app/storage files, and its 74 test file(s) / 854 test(s) passed with no Pedigree layer present.` |
| `npm run verify:modules` | 0 | `PASS — 106 framework/non-content + 690 content-specific modules verified and synced.` |

### 2. Module recount (the `MODULES.md` way)

`MODULES.md` today: **796 total = 106 framework + 690 content**. Today's content split: components 317, domain 184, hooks 73, app 62, storage 48, root 5, native 1.

| Scope | Baseline `d0986b154` (2026-12-20, matches plan row and that commit's `MODULES.md`) | Today `fcc0c93b2` (2026-12-22) | Delta |
| --- | ---: | ---: | ---: |
| Total non-test modules | 758 | 796 | +38 |
| Framework | 87 | 106 | +19 |
| — engine | 48 | 60 | +12 |
| — features | 22 | 30 | +8 |
| — utils | 17 | 16 | -1 |
| Content | 671 | 690 | +19 |

How the 16 utils are counted today: the framework tree is `packages/engine/src/{engine,features,utils}`, while the repo root also keeps `src/utils/` for app-local utilities. `packages/engine/src/utils` has 9 non-test modules; root `src/utils` has 9 non-test modules; MODULES merges them under the normalized `src/utils/` path and counts the two same-name boot-lock shims (`useAccessibleDialog.ts`, `useAsyncSubmitLock.ts`) once. Unique union: 9 engine package utils + 7 root-only files = **16**. Engine 60 and features 30 are the direct non-test counts under `packages/engine/src/engine` and `packages/engine/src/features`.

### 3. Framework test-suite recount

| Scope | Plan baseline | Direct count of `d0986b154` tree | Today `fcc0c93b2` |
| --- | ---: | ---: | ---: |
| Framework test files | 62 (not split) | 65 (36 engine, 9 features, 20 utils) | **74** (50 engine, 14 features, 10 utils) |
| Stranded framework tests | 2 | 2 | **0** |
| `verify:extraction` tests | — | — | 74 files / **854 tests** |

The plan's "62 framework suites + 2 stranded" is **not reproducible** from the `d0986b154` tree (65 + 2 there). Today the framework suite count is 74 files / 854 tests, matching the 50 + 14 + 10 gate run, and stranded = 0: B7 moved the two stranded tests to `packages/engine/src/engine/__tests__/binaryEncoding.test.ts` and `packages/engine/src/features/document-export/__tests__/printPreviewHelpers.test.ts`. The 8 suite files in root `src/utils/__tests__/` (googleCalendarOAuth, lazyRoute, lazyRouteBoundary.render, lazyRouteStaleShell, staleShell, webFileActionsBranches, webFileActionsRefusals, webPdfActions) test Pedigree/Starter utilities and are not counted as framework suites.

### 4. `persistDatabase()` routing

The plan path `src/engine/storage/sqliteWasmStorageAdapter.ts` now lives at `packages/engine/src/engine/storage/sqliteWasmStorageAdapter.ts` (submodule pin `99f8df2c`). Writes are still routed through `persistDatabase()`:

- Definition, line **180**: `private async persistDatabase(db: Database): Promise<void> {`
- Backing write, line **183**: `await this.backingAdapter.setItem(this.backingKey, exported);`
- Write call site quoted, line **342**: `await this.persistDatabase(db);` (end of `batch`, after the SQLite mutation and rollback guard).

All call sites: `clear` line 236, `batch` line 342, `flush` line 351, `close` line 360, `importRawSqliteBytes` line 387.

### 5. Per-file verdicts for root `src/utils/`

Judged under `2026-12-07-split-by-protocol-not-by-read-write` (`docs/decisions/decisions.json`): stateless transport or format reader/writer stays in the engine even when it writes; interpretation, task mapping, payload builders, user settings and persistence stay in Pedigree and reach the engine through a contract. Also read with the land/shim ruling `2026-12-22-v4-engine-extraction-architecture` (React hooks under `@engine/react/*` behind boot-lock shims; app-local utils stay in Pedigree `src/utils/`).

| File in `src/utils/` | Verdict | Reason against the split decision |
| --- | --- | --- |
| `es2018Shims.ts` | keep-in-Pedigree | Plan names it as staying in Pedigree/Starter. Boot-lock target for `src/main.tsx:1` (`import './utils/es2018Shims'`); app-target runtime polyfills, no protocol or transport. |
| `freshShellReload.ts` | keep-in-Pedigree (Starter) | Reload marker, session key and service-worker message names for the shell/page update handshake; Starter deploy plumbing, not a data protocol. |
| `keeperActionField.tsx` | keep-in-Pedigree | React label/textarea with fixed keeper crash-report copy and the `keeper-action` DOM id; app UI meaning, not engine transport. |
| `lazyRoute.tsx` | keep-in-Pedigree | Plan names it as staying in Pedigree/Starter. Boot-lock target for `src/App.tsx:77` (`RouteErrorBoundary`, `RouteLoadingFallback`); browser route-shell UI. |
| `staleShell.ts` | keep-in-Pedigree (Starter) | Compares the compiled build stamp and entry chunk with the deployed `/build.json`; Starter deploy/update plumbing, not protocol transport. |
| `useAccessibleDialog.ts` | adopt a library | Root file is a 1-line boot-lock re-export shim to `@engine/react/useAccessibleDialog`. Generic modal focus-trap, Escape and focus-restore behaviour is solved UI plumbing, not protocol or Pedigree meaning; replace the engine hook with a proven dialog library when it is next touched. No change in M1. |
| `useAsyncSubmitLock.ts` | keep-in-Pedigree | Root file is a 1-line boot-lock re-export shim to `@engine/react/useAsyncSubmitLock`; `2026-12-22-v4-engine-extraction-architecture` names this shim as retained in Pedigree. React double-submit guard, not transport/format; implementation already lives in the engine package. |
| `webFileActions.ts` | keep-in-Pedigree | Plan names it as staying in Pedigree/Starter. Browser share/download/copy swap boundary; shell capability, not engine protocol. |
| `webPdfActions.ts` | keep-in-Pedigree | Plan names it as staying in Pedigree/Starter. Browser canvas/PDF download swap boundary; shell capability, not engine protocol. |

Counts: **1 adopt a library, 8 keep-in-Pedigree (including Starter), 0 fold-into-engine.** Root `src/utils/` contains no remaining protocol/format transport module; the protocol-side utilities are already in `packages/engine/src/utils` or under `packages/engine/src/features`.

### 6. React / `lucide-react` check

`packages/engine/src/engine` and `packages/engine/src/features` are **`react`-free and `lucide-react`-free**: 0 files import `react` or `lucide-react` (source and tests). React appears only in `packages/engine/src/utils` (`@engine/react/*` hooks) and the root boot-lock shims; neither is in the engine or features trees.

### 7. Scope and open items

Changed: this state page, doc index rows, one casey wire entry plus regenerated wire index. Not changed: source, tests, boot-locked files, `release`, `deploy-pages.yml`, `vite.config.ts`, gates, caps or ceilings. No file moved. `dist/` was rebuilt locally to obtain the build stamp; it is untracked build output.

Not settled by this row:
- Plan baseline "62 framework suites" could not be reproduced from `d0986b154` (direct count 65); today's count is 74 files / 854 tests.
- The staging plan row still reads `[TODO]`; the sender marks it.
- The `useAccessibleDialog` library swap is a verdict/candidate only, not done here; the two boot-lock shims stay until `src/App.tsx` is unlocked.

Next job revealed: re-check **M2** (`plans/handoff-v4-barrel-and-import-cleanup.yaml`) against main — its plan row still says none of B1–B7 ran, while B6 and B7 pages are landed; confirm which B rows remain before running. If M2 is complete, the plan's next track is `plans/handoff-v4-qr-scanner-and-payload-budgeting.yaml`.
