SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Shape 60 — the engine's tests, run outside its repo (2026-12-25)

**Last-Edited Timestamp:** 2026-12-25

**Job:** idle work shape 60 from `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`: "The engine's tests, run outside this repo's harness. Done when they pass or the harness they need is named." Run-and-write-one-page only: no engine source change, no app change, no new test or check.

**Base used:** `AskKim/A3-5` `origin/main` **`3b17563fe62bc0612473b6fd9d83b2b694105924`** (`3b17563fe`) on branch `shape60-work`.

**Engine walked:** `AskKim/offline-pwa-engine` `main` **`e6052188050eaf007c4733a2eb715e8dd7261173`** (`e6052188`, same as shapes 57–59; confirmed with `git ls-remote`), fetched as a GitHub codeload tarball and unpacked into `/tmp/shape60` (`219` files, no clone).

## PART 1 — FOR HUMANS

### Short answer

**Yes — the engine's tests run outside the app repo.** I copied the engine alone into `/tmp/shape60`, ran `npm ci`, then ran plain `npx vitest run`. The suite passed: **74 test files, 858 tests, 7.75 s**. No app folder, `@domain`, `@app`, or Pedigree config was needed.

**But the green run needs two engine config files that travel with the engine repo:** `vitest.config.ts` and `vitest.setup.jsdom.ts`. Remove `vitest.config.ts`, and **27 of 74 files fail**: 26 cannot load because the path aliases are gone, and 2 tests in 1 file fail because the setup cleanup is not wired. `tsconfig.json` is **not** needed to run the tests; it is needed for `npm run typecheck`.

### How it was set up

- `README.md:38` says the engine folder on its own is enough. `README.md:40` says to keep `package-lock.json`, `tsconfig.json`, `vitest.config.ts` and `vitest.setup.jsdom.ts` beside `package.json`; `README.md:43` gives `npm ci && npm run typecheck && npm run test`.
- I ran `npm ci --ignore-scripts` in `/tmp/shape60`: 109 packages installed in 3 s, exit 0. This installed Vitest 5.1, jsdom, fake-indexeddb, `@testing-library/react`, `fflate` and the rest from the committed lockfile.
- Baseline command, exactly plain: `npx vitest run`.

### Steps and run results

| Step | Files present | Command | Result | First failure and why |
| --- | --- | --- | --- | --- |
| 1. Fresh engine copy, full repo files | `package.json`, lock, `tsconfig.json`, `vitest.config.ts`, `vitest.setup.jsdom.ts`, `src/` | `npx vitest run` | **PASS** — 74 files passed (74), 858 tests passed (858), 7.75 s | None. |
| 2. Remove `vitest.config.ts` | setup and tsconfig still present | `npx vitest run` | **FAIL** — 27 files failed, 47 passed (74); 2 tests failed, 556 passed (558 collected), 10.08 s | `Error: Cannot find package '@engine/primitives/appConfig' imported from /tmp/shape60/src/engine/__tests__/appConfigRoutes.test.ts`. Path aliases are gone; 26 files fail at import. The other failed file is `useKeyboardInset.test.ts`: 2 tests expect `scrollIntoView` once and get 3 and 6 calls because the setup cleanup is not wired. |
| 3. Remove `vitest.setup.jsdom.ts` too | only tsconfig and source remain | `npx vitest run` | **FAIL** — same 27 files failed, 47 passed; 2 tests failed, 556 passed (558), 8.83 s | Same first error. No change from step 2 because a setup file only runs when a config points to it; with `vitest.config.ts` gone, the setup file was already unused. |
| 4. Remove `tsconfig.json` too | source, package, lock and `node_modules` only | `npx vitest run` | **FAIL** — same 27 files failed, 47 passed; 2 tests failed, 556 passed (558), 8.77 s | Same first error. Vitest was not reading tsconfig paths for runtime imports; removing `tsconfig.json` changes nothing for tests. |
| Extra A. Config and setup present, no `tsconfig.json` | package, lock, config, setup, `src/` | `npx vitest run` | **PASS** — 74 files passed (74), 858 tests passed (858), 6.57 s | None. Proves `tsconfig.json` is not needed to run the tests. |
| Extra B. Config present, setup missing | no `vitest.setup.jsdom.ts` | `npx vitest run` | **FAIL** — 8 files failed, 66 passed (74); 672 tests passed (672), 6.18 s | `Error: Cannot find module '/tmp/shape60/vitest.setup.jsdom.ts'`. The config points jsdom projects at that file, so all 8 jsdom files fail to load (0 tests each). |
| Extra C. Config present, setup present but without `cleanup()` | setup only sets `window.scrollTo = () => {}` | `npx vitest run src/utils/__tests__/useKeyboardInset.test.ts` | **FAIL** — 1 file failed (2 tests) | `expected "vi.fn()" to be called 1 times, but got 3 times` and `got 6 times`. With the real setup file restored, the same file passed (1 file passed). This proves the `afterEach(cleanup())` line in `vitest.setup.jsdom.ts` is the harness those 2 tests need. |

### Harness list: what each failing group really needs

| Harness | What it is | Which tests need it | Evidence from runs |
| --- | --- | --- | --- |
| **Path aliases** | `vitest.config.ts:81-88` maps `@`, `@engine`, `@features`, `@utils` to source folders. `tsconfig.json` repeats the paths for TypeScript checking, but plain Vitest does not read tsconfig paths here. | **26 test files** fail when aliases are absent: 8 under `src/engine/__tests__`, 3 under `src/engine/storage/__tests__`, 13 under `src/features/**/__tests__`, 2 under `src/utils/__tests__`. These files hold 300 of the 858 tests, not collected in the stripped run. Example imports: `@engine/primitives/appConfig`, `@features/reminders`, `@engine/storage/browserProbes`. | Step 2 and step 4: 26 files fail with `Cannot find package '@engine/...'` or `@features/...`. Restoring `vitest.config.ts` with no tsconfig (Extra A) makes all pass. |
| **jsdom** | `jsdom` devDependency; config gives jsdom to 8 files based on their `// @vitest-environment jsdom` first line, and defaults match `test.environment`. | **8 test files**: `browserStorageAdaptersArms.test.ts`, `engineBacklogResiduals2.test.ts`, `platformBridgeBranches.test.ts`, `platformBridgeOffline.test.ts`, `browserStorageAdapters.test.ts`, `canvasUtilsBranches.test.ts`, `useKeyboardInset.test.ts`, `useVirtualWindowBranches.test.ts`. | Without config, 7 of these 8 still load and pass because each file names jsdom itself in its first line and jsdom is installed. `useKeyboardInset.test.ts` runs in jsdom but fails 2 tests without the setup cleanup. If `jsdom` is not installed, all 8 fail. |
| **Setup file** | `vitest.setup.jsdom.ts`: sets `window.scrollTo` to a no-op and runs `afterEach(() => cleanup())` from `@testing-library/react`. `vitest.config.ts:75` adds it only to jsdom project setup. | With config: required for **all 8 jsdom files** to load. Without config: not read, but its `cleanup()` is what **2 tests in `useKeyboardInset.test.ts`** need. | Extra B: config without setup -> 8 jsdom files fail with `Cannot find module .../vitest.setup.jsdom.ts`. Extra C: setup without `cleanup()` -> 2 `useKeyboardInset` tests fail (3 and 6 calls instead of 1); real setup -> passes. |
| **fake-indexeddb** | `fake-indexeddb` devDependency, imported directly by test files. Config's isolation regex also flags those files, but default Vitest isolation already gives each file its own worker. | **2 test files**: `engineBacklogResiduals2.test.ts` (also jsdom) and `engineTailResiduals.test.ts` (node). | These 2 files passed in the stripped run because `npm ci` installed the package. No stripped failure comes from missing config for fake-indexeddb; a stranger who does not install dependencies fails on the import. |
| **`@testing-library/react`** | React testing helper devDependency, imported directly by tests and by the setup file. | **2 test files** (`useKeyboardInset.test.ts`, `useVirtualWindowBranches.test.ts`) plus `vitest.setup.jsdom.ts`. | Installed by `npm ci`. Needed by those tests and the setup file, not by repo config. |
| **Node, Vitest, fflate** | Node.js 20+, Vitest 5.1 from devDependencies, and `fflate` runtime dependency. | All tests. | `npm ci` installed 109 packages; plain `npx vitest run` worked. |
| **Project split and isolation** | `vitest.config.ts:23-78` scans test files and puts them in `node-shared`, `jsdom-shared`, `node-isolated`, `jsdom-isolated`; `isolate: false` on shared buckets and `maxWorkers` cap. | All tests run, but this is an optimisation and state-leak guard, not a required harness. | Plain Vitest defaults (`isolate: true`) ran all 47 loadable files in the stripped runs. No failure came from missing the four-project split. |
| **tsconfig.json** | TypeScript paths and compiler options. | **Not needed for `npx vitest run`.** Needed for `npm run typecheck` (`tsc --noEmit`), as README's combined command uses it. | Extra A: config and setup, no tsconfig -> 74 files / 858 tests pass. Steps 2 and 4: removing tsconfig after config changed no failure. |
| **App harness** | No app code, no `@domain` or `@app` aliases, no Pedigree test setup, no app folders. | None. | Config aliases only `@`, `@engine`, `@features`, `@utils`; it skips `import`, `old`, `android-wrapper`. Fresh engine folder alone passed. |

### Which parts are the engine's own, and which need repo config

**The engine's own:**
- All **74 test files / 858 tests** live inside the engine `src/engine`, `src/features` and `src/utils` folders and test only engine, feature and utility code. No test imports app or domain code.
- **47 files / 558 collected tests** run with **no repo config at all**: 556 tests pass; only 2 tests in one file fail. These tests use relative imports, direct jsdom docblocks, fake-indexeddb installed as a package, and Vitest defaults.
- The test libraries are declared in the engine's own `package.json` and lockfile; they are part of the engine's suite, not borrowed from the consuming app.

**Only works because config travels with the engine repo:**
- **26 files / 300 tests** cannot load without the `vitest.config.ts` path aliases. This is an engine packaging convention (source imports use `@engine/*`, `@features/*`, `@utils/*`), not an app dependency.
- **2 tests in `useKeyboardInset.test.ts`** need the `cleanup()` in `vitest.setup.jsdom.ts`. They pass in the baseline because the config wires that setup file into jsdom projects. Without config, the setup file is dead weight and those tests fail.
- **All 8 jsdom project files** fail to load when `vitest.config.ts` is present but `vitest.setup.jsdom.ts` is missing, because line 75 names that file as their setup.
- The four-project split, shared-worker isolation choices, `maxWorkers` cap and coverage thresholds are repo config only. They did not gate the plain test run; the plain run passed with config and setup even without tsconfig.

### Smallest set of files a stranger needs to run the tests

From the engine repo, copy these into one folder outside the app repo:

| File or folder | Why |
| --- | --- |
| `package.json` | Declares Vitest, jsdom, fake-indexeddb, `@testing-library/react`, `fflate` and the `test` script. |
| `package-lock.json` | Exact dependency versions for `npm ci`. |
| `src/` | Engine, feature and utility source plus all 74 test files. |
| `vitest.config.ts` | Path aliases and jsdom project wiring. |
| `vitest.setup.jsdom.ts` | Cleanup for jsdom tests and the `window.scrollTo` no-op. |

Then run, with Node.js 20 or newer:

```bash
npm ci
npx vitest run
```

That is the set tested in Extra A: **74 files, 858 tests, all pass, with no `tsconfig.json`**. Add `tsconfig.json` only if you also run `npm run typecheck` (and comply with README's four-file list). `scripts/`, `examples/`, `skills/`, `public/` and all app folders are not needed to run the tests.

**Verdict:** **Yes — the engine suite runs outside the repo when copied with `package.json`, `package-lock.json`, `src/`, `vitest.config.ts` and `vitest.setup.jsdom.ts`; `npm ci && npx vitest run` passes 74 files / 858 tests.** Without config, 26 files fail on path aliases and 2 tests fail on missing setup cleanup; no app-specific harness is involved.

## PART 2 — FOR AI / DEVELOPERS

- **Engine SHA:** `e6052188050eaf007c4733a2eb715e8dd7261173`; codeload tar to `/tmp/shape60`; 219 files; Node/npm environment installed with `npm ci --ignore-scripts --no-audit --no-fund` (109 packages, exit 0).
- **Test inventory:** `74` `*.test.ts` files under `src/engine`, `src/features`, `src/utils`; baseline `858` tests. `8` test files carry `// @vitest-environment jsdom`; `2` import `fake-indexeddb`; `2` import `@testing-library/react` (plus setup).
- **Raw run summaries:**
  - Run 1 (full): `Test Files 74 passed (74)`, `Tests 858 passed (858)`, `Duration 7.75s`, exit 0.
  - Run 2 (no `vitest.config.ts`): `Test Files 27 failed | 47 passed (74)`, `Tests 2 failed | 556 passed (558)`, `Duration 10.08s`, exit 1. First error: `Cannot find package '@engine/primitives/appConfig' imported from /tmp/shape60/src/engine/__tests__/appConfigRoutes.test.ts`. Failed alias files: 8 engine tests + 3 storage tests + 13 feature tests + 2 utils tests = 26; plus `useKeyboardInset.test.ts` (2 tests: expected 1 call, got 3 and 6).
  - Run 3 (no config, no setup): `27 failed | 47 passed (74)`, `2 failed | 556 passed (558)`, `8.83s`, exit 1; same first error.
  - Run 4 (no config, no setup, no tsconfig): `27 failed | 47 passed (74)`, `2 failed | 556 passed (558)`, `8.77s`, exit 1; same first error.
  - Extra A (config + setup, no tsconfig): `74 passed (74)`, `858 passed (858)`, `6.57s`, exit 0.
  - Extra B (config, no setup): `8 failed | 66 passed (74)`, `672 passed (672)`, `6.18s`, exit 1; first error `Cannot find module '/tmp/shape60/vitest.setup.jsdom.ts'`; all 8 jsdom project files load 0 tests.
  - Extra C (config, setup with scrollTo no-op but no cleanup, targeted `useKeyboardInset.test.ts`): `1 failed (1)`, 2 tests fail (`got 3 times`, `got 6 times`), exit 1; with real setup copied back: `1 passed (1)`, exit 0.
- **Config anchors:** `vitest.config.ts:18-21` jsdom/isolation regexes; `:23-78` four-project partition by scanning test files; `:69-76` jsdom projects get `setupFiles: [JSDOM_SETUP]` at `:75`; `:81-88` aliases `@`, `@engine`, `@features`, `@utils`; `:89-104` `testTimeout: 15000`, `isolate: true`, `maxWorkers`, `projects`, coverage thresholds. `vitest.setup.jsdom.ts:20-29` imports `afterEach`, `cleanup` from `@testing-library/react`, sets `window.scrollTo = () => {}` if window exists, registers `afterEach(() => cleanup())`. `tsconfig.json` holds matching paths (`@/*`, `@engine/*`, `@engine`, `@features/*`, `@features`, `@utils/*`, `@utils`) and strict ES2018 settings; `package.json:134-138` has `typecheck` (`tsc --noEmit`), `test` (`vitest run`), `verify` scripts; devDependencies at `:143-152` include `@testing-library/react`, `fake-indexeddb`, `jsdom`, `vitest`.
- **README anchors:** `README.md:38` engine folder alone enough; `README.md:40` lists four files beside `package.json`; `README.md:43` command `npm ci && npm run typecheck && npm run test`.
- **No app coupling evidence:** config aliases only the four engine-local prefixes; excludes `import/**`, `old/**`, `android-wrapper/**`; no `@domain`/`@app` alias or app setup file; fresh codeload tar without app folders has all source/test imports resolved once aliases exist.
- **Smallest test set verified:** `package.json`, `package-lock.json`, `src/`, `vitest.config.ts`, `vitest.setup.jsdom.ts`; no tsconfig for tests. Add `tsconfig.json` for typecheck. `npm ci && npx vitest run` -> 74 files / 858 tests pass.
- **Cleanup:** `/tmp/shape60`, `/tmp/shape60-backup` and `/tmp/shape60-*.log` removed after landing; no engine or app file changed; no new tests or checks added. `npm ci` ran only in `/tmp/shape60`, not in the workspace.
- **Running count at landing:** UTC start `2026-12-25T01:59:18Z`; UTC end `2026-12-25T02:03:18Z`; one landing through the Merge Train on a `queue-*` branch.
- **Checks run:** existing docs checks only (`wire:index`, `audit:docs -- --check`, `verify:live-docs`, `verify:agent-doc-links`, `verify:wire`, `verify:wire-index`, `verify:landing-tree`, preflight check, `git diff --check`).
