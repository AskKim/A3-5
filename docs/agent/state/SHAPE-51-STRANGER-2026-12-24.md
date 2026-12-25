SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Shape 51 — stranger test on engine `57df96c` (2026-12-24)

**Last-Edited Timestamp:** 2026-12-24

**Job:** idle work shape 51 from `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`: "The stranger test: the engine docs followed word for word. Done when each break is named with the line that broke." Look-and-write-one-file job: no work order claimed, no plan row used, no engine change, no test or gate added; manual reading and one fresh-folder run.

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

## PART 2 — FOR AI / DEVELOPERS

- **Engine main SHA:** `57df96cfa769271a8cc05f72c4c80a13995f3f18`; fetched with `git ls-remote` and a codeload tarball (not a clone); `219` files unpacked into `/tmp/shape51-stranger/work`.
- **Exact commands and exits:** `npm ci && npm run typecheck && npm run test` exit 0 (74 files / 858 tests); `npm run verify` exit 1; `npm run verify:coverage` exit 1 (tests and coverage pass, `verify:readme-claims` fails); `npx tsx scripts/verify-agent-entry.ts` exit 0; `npm run build` exit 1 (`Missing script: "build"`); SKILL snippet `tsx` import exit 0; SKILL snippet `tsc` exit 2 (TS2307); temp package-export `.ts` fix `tsc` exit 0 and `tsx` exit 0.
- **Gate cause:** `scripts/verify-readme-claims.ts:34` regex `\bnpm run ([a-zA-Z0-9:_-]+)` over README catches the literal string `npm run build` inside the negation at `README.md:46`; `package.json.scripts` has no `build` key.
- **Count proof:** `219` files total; `5` configs + `180` `src/` files = `185` needed; `4` steps; docs now name all 12 items (README `:38`, `:40`, `:43`; CONTRIBUTING `:33`, `:39`, `:54`).
- **Running count at landing:** UTC start `2026-12-24T23:48:55Z`; UTC end `2026-12-24T23:57:02Z`, both recorded in the wire entry; state page written before docs rows, wire entry and one landing through the Merge Train.
- **Checks run:** existing docs checks only after writing (`audit:docs --check`, `verify:live-docs`, `verify:agent-doc-links`, `verify:wire`, `verify:wire-index`, `verify:landing-tree`, preflight check, `git diff --check`); no new test or gate added.
