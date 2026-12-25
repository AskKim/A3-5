SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Shape 51 — stranger test on engine `57df96c` and rerun on `ecec1aa` (2026-12-24, 2026-12-25)

**Last-Edited Timestamp:** 2026-12-25

**Job:** idle work shape 51 from `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`: "The stranger test: the engine docs followed word for word. Done when each break is named with the line that broke." Look-and-write-one-file job: no work order claimed, no plan row used, no engine change, no test or gate added; manual reading and one fresh-folder run.

**Two runs:** Run 1 on engine `57df96c` (below) found 4 breaks. Run 2 on engine `ecec1aa` (2026-12-25) is the rerun after the owner fixed all 4 on engine `main`. Run 2 verdict: **READY — 0 breaks remain.**

## RUN 2 — engine `ecec1aa` (2026-12-25)

**Base used:** fetched `AskKim/A3-5` `origin/main` **`136b4ec2d`** (the landing of run 1) on branch `shape51-rerun`. Engine docs and source came from `AskKim/offline-pwa-engine` `main` **`ecec1aa7656f3f61a0e81772ba4c8e3b4e2db05e`** (`ecec1aa`, confirmed with `git ls-remote`). No file from `AskKim/A3-5` was used for the stranger run.

**Stranger setup:** fresh folder `/tmp/shape51-rerun/work` outside the repo, with no clone and no remembered paths. The four docs were fetched from raw GitHub at `ecec1aa` into a separate read-only folder; the engine source folder was fetched as a GitHub codeload tarball and unpacked into the fresh folder (`219` files, no `.git`). Node `v24.22.1`, npm `11.19.1`.

### Verdict

**READY word for word — 0 breaks.** All four run 1 breaks are fixed. `npm run verify` and `npm run verify:coverage` now exit 0, the two SKILL imports compile under `tsc`, and the CHANGELOG claim matches SKILL.

### Before and after, per break

| Break (run 1) | Before on `57df96c` | After on `ecec1aa` | Run 2 evidence |
| --- | --- | --- | --- |
| 1. `README.md:46` gate phrase | "There is no `npm run build` script in the engine..." tripped `verify:readme-claims`; `npm run verify` and `npm run verify:coverage` exit 1. | `README.md:46` now reads "The engine ships no build script. A consuming app owns its own build. This repository has no bundling step of its own." No literal command. | `verify:readme-claims` PASS; `npm run verify` exit 0; `npm run verify:coverage` exit 0. |
| 2. `SKILL.md:13-14` imports under `tsc` | Package `./engine/*` export target was `./src/engine/*` with no `.ts`; `tsc` exit 2 with two TS2307 errors (`tsx` worked). | `package.json` `./engine/*` `types`/`import` now name `./src/engine/*.ts`. | Snippet copied verbatim into a fresh skill app with the engine symlinked under `node_modules`: `tsc --noEmit -p tsconfig.json` (`moduleResolution: bundler`, `strict`) exit 0; `tsx` import exit 0 (`function`). |
| 3. `SKILL.md:30` route step | Said to add a route in the consuming app's router, with no note that an app must exist and no example; it could not run from the engine folder alone. | `SKILL.md:30-36` now says this step needs an app that already exists and already has a router, says the engine alone cannot do it, and shows the smallest entry: `{ path: '/my-screen', element: <MyScreen /> }`. | Read in place; no break. Not run, because a fresh engine-only folder has no app; the doc now says so. |
| 4. `CHANGELOG.md:8` false claim | Said SKILL "no longer names ... `npm run build`" while `SKILL.md:34` still said "The engine has no `npm run build` script." | `CHANGELOG.md:9` now says SKILL "no longer names an app-side opener, a router helper or a bundling step the engine does not have"; `SKILL.md:40` says "The engine ships no build script." | Claim matches SKILL; no literal `npm run build` in either file. |

### Count check: `185 files + 4 steps`

**Still right.** The tarball unpacked `219` files; the run needed the same `5` root configs (`package.json`, `package-lock.json`, `tsconfig.json`, `vitest.config.ts`, `vitest.setup.jsdom.ts`) plus `180` `src/` files (`src/engine` 113, `src/features` 45, `src/utils` 22) = **185 files**, and **4 steps** (Node, `npm ci`, `npm run typecheck`, `npm run test`). The docs still name **12 of 12** of those items.

### Steps followed, in order

| Step | Doc file and lines | What it says | Result |
| --- | --- | --- | --- |
| 1 | `README.md:36-46` | Quick Verification: Node 20+, keep five named files beside `package.json`, run `npm ci && npm run typecheck && npm run test`; no build script. | PASS (exit 0) |
| 2 | `CONTRIBUTING.md:31-34` | Local Setup: `npm ci`. | PASS (exit 0) |
| 3 | `CONTRIBUTING.md:36-41` | Required Pre-PR Checks: `npm run verify` and `npm run verify:coverage`. | PASS (both exit 0) |
| 4 | `CONTRIBUTING.md:42-46` | CI runs typecheck, coverage tests, and four gate scripts. | PASS (all four gates pass) |
| 5 | `CHANGELOG.md:6-10` | Read `[Unreleased]`: records the storage recipe, export fix and doc fixes. | PASS (all claims true) |
| 6 | `SKILL.md:10-28` | SKILL step 1: use the `IndexedDbStorageAdapter` snippet and defaults. | PASS (`tsc` exit 0, `tsx` exit 0) |
| 7 | `SKILL.md:30-36` | SKILL step 2: add a route in an app that already exists and has a router; smallest entry shown. | Not run (engine-only folder has no app; doc now says so) |
| 8 | `SKILL.md:38` | SKILL step 3: read and write through the adapter; async values and `initialize()`. | PASS (matches source API) |
| 9 | `SKILL.md:40` | SKILL step 4: verify inside the engine folder with the README commands; no build script. | PASS (README commands exit 0) |

### What passed in run 2

- **README Quick Verification:** all five named files present; `npm ci && npm run typecheck && npm run test` exits 0; 74 test files and 858 tests pass (8.51 s). `npm run build` exits 1 with `Missing script: "build"`, confirming no build script exists.
- **CONTRIBUTING commands:** `npm run verify` exits 0: typecheck, 858 tests, and all four gates pass (`verify-shareable-identifiers`, `verify-opt-in-exports`, `verify-readme-claims`, `verify-agent-entry`). `npm run verify:coverage` exits 0 with the same results and coverage 82.54% statements, 73.97% branches, 84.14% functions, 84.07% lines.
- **SKILL storage snippet:** copied verbatim into `/tmp/shape51-rerun/skill-app/appStorage.ts` with the engine package symlinked from the fresh folder. `tsc --noEmit -p tsconfig.json` exits 0; `tsx` import exits 0 and prints `function`. The options (`dbName`, `storeName`, `version`), defaults, and `initialize()` match `src/engine/storage/browserStorageAdapters.ts`.
- **SKILL route step:** now correctly scoped to an app that already has a router, with one smallest route entry. It was not run because no consuming app exists in the fresh folder; this is a limit of the engine-only setup, not a doc break.

### Engine/app change boundary (run 2)

No engine file was edited and no engine repo was changed. No app code, `AGENTS.md`, deploy file, live repo, A3-6, or AI Studio file was touched. This state page and the docs/wire rows are docs-only. No new test or check was added.

### Run 2 developer notes

- **Engine main SHA:** `ecec1aa7656f3f61a0e81772ba4c8e3b4e2db05e`; fetched with `git ls-remote` and a codeload tarball (not a clone); `219` files unpacked into `/tmp/shape51-rerun/work`.
- **Exact commands and exits:** `npm ci` exit 0; `npm run verify` exit 0 (74 files / 858 tests; four gates PASS); `npm run verify:coverage` exit 0 (74 files / 858 tests; coverage 82.54/73.97/84.14/84.07); `npm run build` exit 1 (`Missing script: "build"`); `npx tsx scripts/verify-agent-entry.ts` exit 0; skill snippet `tsc` exit 0; skill snippet `tsx` exit 0.
- **Package export check:** `package.json` `exports["./engine/*"]` = `{ "types": "./src/engine/*.ts", "import": "./src/engine/*.ts" }`.
- **Count proof:** `219` files total; `5` configs + `180` `src/` files = `185` needed; `4` steps.
- **Running count at landing:** UTC start `2026-12-25T00:24:15Z`; UTC end `2026-12-25T00:27:18Z`; state page written before docs rows, wire entry and one landing through the Merge Train.
- **Checks run:** existing docs checks only after writing (`audit:docs --check`, `verify:live-docs`, `verify:agent-doc-links`, `verify:wire`, `verify:wire-index`, `verify:landing-tree`, preflight check, `git diff --check`); no new test or gate added.

## RUN 1 — engine `57df96c` (2026-12-24)

### PART 1 — FOR HUMANS
**Base used:** fetched `AskKim/A3-5` `origin/main` **`7cff0c4cb42be5e6d4214de11d595c683f6ebd15`** (`7cff0c4cb`, 2026-12-24 23:48 UTC) on branch `shape51-work`. Engine docs and source came from `AskKim/offline-pwa-engine` `main` **`57df96cfa769271a8cc05f72c4c80a13995f3f18`** (`57df96c`, includes the two owner doc-fix commits `07463a6` and `57df96c`). No file from `AskKim/A3-5` was used for the stranger run.

**Stranger setup:** fresh folder `/tmp/shape51-stranger/work` outside the repo, with no clone and no remembered paths. The four docs were fetched from raw GitHub into a separate read-only folder; the engine source folder was fetched as a GitHub codeload tarball and unpacked into the fresh folder (`219` files, no `.git`, no `node_modules`). Node `v24.22.1`, npm `11.19.1`.

**Verdict: STILL NOT READY word for word — 4 breaks in 4 places.** README Quick Verification passes, and the three owner doc fixes are present. But `README.md:46` now makes `npm run verify` and `npm run verify:coverage` fail; the SKILL storage snippet does not typecheck under `tsc`; SKILL step 2 cannot run in a fresh engine-only folder; and `CHANGELOG.md:8` says SKILL no longer names `npm run build` while SKILL still names it.

**Count check: `185 files + 4 steps` is still right.** Current engine `main` has `219` files total; the run needed the same `5` root configs (`package.json`, `package-lock.json`, `tsconfig.json`, `vitest.config.ts`, `vitest.setup.jsdom.ts`) plus `180` `src/` files (`src/engine` 113, `src/features` 45, `src/utils` 22) = **185 files**, and **4 steps** (Node, `npm ci`, `npm run typecheck`, `npm run test`). The docs now name **12 of 12** of those items (shape 50 found 8 of 12 fully named, 1 partly, 3 missed); the number itself did not change.

## PART 1 — FOR HUMANS

### Steps followed, in order

| Step | Doc file and lines | What it says |
| --- | --- | --- |
| 1 | `README.md:36-46` | Quick Verification: Node 20+, keep five named files beside `package.json`, run `npm ci && npm run typecheck && npm run test`; no build script. |
| 2 | `CONTRIBUTING.md:31-34` | Local Setup: `npm ci`. |
| 3 | `CONTRIBUTING.md:36-41` | Required Pre-PR Checks: run `npm run verify` and `npm run verify:coverage`. |
| 4 | `CONTRIBUTING.md:42-46` | CI runs `npm run typecheck`, `npm run test:coverage`, and four gate scripts. |
| 5 | `CHANGELOG.md:6-9` | Read `[Unreleased]`: records the storage recipe and doc fixes. |
| 6 | `SKILL.md:10-28` | SKILL step 1: use the `IndexedDbStorageAdapter` snippet and defaults. |
| 7 | `SKILL.md:30` | SKILL step 2: add a route in the consuming app's router. |
| 8 | `SKILL.md:32` | SKILL step 3: read and write through the adapter; async values and `initialize()`. |
| 9 | `SKILL.md:34` | SKILL step 4: verify inside the engine folder with the README commands; no build script. |

### Breaks, ranked worst first

| Rank | Step | Doc file and line | The words that broke | What happened | One-line fix |
| --- | --- | --- | --- | --- | --- |
| 1 | 3 (runs step 1's claim) | `README.md:46` (breaks `CONTRIBUTING.md:39-40`) | "There is no `npm run build` script in the engine. A consuming app owns its own build." | `npm run verify` and `npm run verify:coverage` both exit 1 after tests pass: `[verify:readme-claims] FAIL — README.md references missing npm script: npm run build`. The gate regex at `scripts/verify-readme-claims.ts:34` matches the literal words `npm run build` even in a sentence saying the script does not exist. `package.json` has no `build` script (`npm run build` exits 1, `Missing script: "build"`). CI's four-gate list fails at the same third gate. | Reword `README.md:46` to: "There is no build script in the engine. A consuming app owns its own build." |
| 2 | 6 | `SKILL.md:13-14` | `import { IndexedDbStorageAdapter } from '@askkim/offline-pwa-engine/engine/storage/browserStorageAdapters';` and `import type { IStorageAdapter } from '@askkim/offline-pwa-engine/engine/storage/storageAdapter.interface';` | Copied the snippet verbatim into `/tmp/shape51-stranger/skill-app/appStorage.ts`, installed the engine package, and ran `tsx`: import loaded (`OPEN_EXPORT function`, exit 0). Then ran `tsc --noEmit --target ES2018 --module ESNext --moduleResolution bundler --strict --skipLibCheck ... appStorage.ts`: exit 2 with `TS2307: Cannot find module '@askkim/offline-pwa-engine/engine/storage/browserStorageAdapters'` and the same for `storageAdapter.interface`. TypeScript trace shows the package's `./engine/*` export target is extensionless (`./src/engine/*`), so the `.ts` files do not resolve. | In engine `package.json`, make the `./engine/*` `types`/`import` targets `./src/engine/*.ts` (temporary check: `tsc` exit 0 and `tsx` exit 0). |
| 3 | 7 | `SKILL.md:30` | "Add a route for the screen in the consuming app's own router. Use the app's route type and its own lazy-loading helper, if it has one." | The fresh folder has the engine source only; no consuming app, router, route type, lazy-loading helper, or screen exists. The recipe says the consuming app supplies them, but no step creates one or gives a route example, so this step cannot run for a stranger starting from the engine folder. | Say this step needs an existing consuming app and include one minimal route example (or link a starter app). |
| 4 | 5 (evidence at step 9) | `CHANGELOG.md:8` | "`skills/add-offline-sqlite-screen/SKILL.md` now shows ... and no longer names an app-side opener, router helper or `npm run build` that the engine does not ship." | `SKILL.md:34` still says "The engine has no `npm run build` script." The claim "no longer names ... `npm run build`" is false, and the same literal phrase is what trips the gate in `README.md:46`. | Change `SKILL.md:34` to "The engine has no build script." so `CHANGELOG.md:8` becomes true. |

### What passed

- **README Quick Verification (step 1):** all five named files present; Node `24.22.1` satisfies `>=20`; `npm ci && npm run typecheck && npm run test` exits 0; 74 test files and 858 tests pass (7.97 s). No build script exists.
- **CONTRIBUTING Local Setup (step 2):** `npm ci` exits 0 and installs the locked tree.
- **CONTRIBUTING pre-PR commands (step 3):** `npm run typecheck` passes, and both ordinary and coverage test runs pass (858 tests; coverage 82.54% statements, 73.97% branches, 84.14% functions, 84.07% lines). Only the third gate fails, as break 1 says.
- **CONTRIBUTING four gates (step 4):** shareable identifiers PASS; opt-in exports PASS; readme claims FAIL (break 1); agent entry PASS when run alone (`npx tsx scripts/verify-agent-entry.ts`, exit 0). The standalone showcase check is not triggered because `showcase.json` and `public/` did not change.
- **CHANGELOG `[Unreleased]` (step 5):** section exists at `CHANGELOG.md:6`; only the false `npm run build` sentence in line 8 fails as break 4.
- **SKILL storage API (steps 6, 8, 9):** `IndexedDbStorageAdapter` options and defaults match `src/engine/storage/browserStorageAdapters.ts:127-137,185-193`; `initialize()` exists; `setItem`/`getItem` are async and accept `string | Uint8Array`; README commands pass. Only the TypeScript resolution in break 2, the missing app route in break 3, and the CHANGELOG wording in break 4 remain.
- **Owner fixes confirmed present:** `SKILL.md:20-21` uses `new IndexedDbStorageAdapter({ dbName: 'my_app' })` plus `await adapter.initialize()`; no `openAppStorage` or `lazyNamedRoute` import remains; README Quick Verification names Node >= 20 and all five files; CONTRIBUTING is about `offline-pwa-engine`; CHANGELOG has `[Unreleased]`.

### Engine/app change boundary

No engine file was edited and no engine repo was changed. No app code, `AGENTS.md`, deploy file, live repo, A3-6, or AI Studio file was touched. This state page and the docs/wire rows are docs-only.

### PART 2 — FOR AI / DEVELOPERS

- **Engine main SHA:** `57df96cfa769271a8cc05f72c4c80a13995f3f18`; fetched with `git ls-remote` and a codeload tarball (not a clone); `219` files unpacked into `/tmp/shape51-stranger/work`.
- **Exact commands and exits:** `npm ci && npm run typecheck && npm run test` exit 0 (74 files / 858 tests); `npm run verify` exit 1; `npm run verify:coverage` exit 1 (tests and coverage pass, `verify:readme-claims` fails); `npx tsx scripts/verify-agent-entry.ts` exit 0; `npm run build` exit 1 (`Missing script: "build"`); SKILL snippet `tsx` import exit 0; SKILL snippet `tsc` exit 2 (TS2307); temp package-export `.ts` fix `tsc` exit 0 and `tsx` exit 0.
- **Gate cause:** `scripts/verify-readme-claims.ts:34` regex `\bnpm run ([a-zA-Z0-9:_-]+)` over README catches the literal string `npm run build` inside the negation at `README.md:46`; `package.json.scripts` has no `build` key.
- **Count proof:** `219` files total; `5` configs + `180` `src/` files = `185` needed; `4` steps; docs now name all 12 items (README `:38`, `:40`, `:43`; CONTRIBUTING `:33`, `:39`, `:54`).
- **Running count at landing:** UTC start `2026-12-24T23:48:55Z`; UTC end `2026-12-24T23:57:02Z`, both recorded in the wire entry; state page written before docs rows, wire entry and one landing through the Merge Train.
- **Checks run:** existing docs checks only after writing (`audit:docs --check`, `verify:live-docs`, `verify:agent-doc-links`, `verify:wire`, `verify:wire-index`, `verify:landing-tree`, preflight check, `git diff --check`); no new test or gate added.
