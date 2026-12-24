SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Shape 49 — second consumer on build `a27d2469` (2026-12-24)

**Last-Edited Timestamp:** 2026-12-24

**Job:** idle work shape 49 from `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`: "A second consumer that is not the main app: a small script on a fresh checkout. Done when it runs and the engine changed not at all." Look-and-write-one-file job: no work order claimed, no plan row used, no app, engine, package, test or gate change; manual reading and one delivered consumer run.

**Base used:** `AskKim/A3-5` `origin/main` **`a27d246980604dd25c24c96380b7cd1b87539a31`** (`a27d24698`, 2026-12-24 22:40:34 UTC) — fetched first, then checked out clean in a fresh worktree at `/tmp/shape49-repo`. `git submodule update --init packages/engine` checked out the pinned engine **`b0d65fc8cdcb10beeda46da257a0f30b87661b22`** (`v0.1.0-alpha.4`). The consumer folder is outside the repo tree at `/tmp/shape49-final`.

**Repo build stamp on fresh checkout `a27d24698` (`npm ci`, then `npm run build`, base `/`):** `dist/build.json` → `entry` `assets/index--s-SEOHp.js`, 377,591 B = 368.74 KiB, sha256 `43cf029b9aff541f86221b68a1c7fd952f64b010eafae61d6c97a9c095213a25`; `appVersion 0.1.0-alpha.4`, `builtAt 2026-12-24T22:51:45.113Z`, `commit a27d2469`, `dev false`; `sw.js` 40,115 B, sha256 `19606aa833f49fb89c2e6bbe941b42c2a60d777019b173d7717149cff296462d`; PWA precache 122 entries / 4,645.74 KiB. The tree and the engine submodule stayed clean before and after the run.

**Verdict: MET with setup.** A second consumer gets for free a content-agnostic storage contract (`IStorageAdapter`) and working adapters, including `MemoryStorageAdapter` in plain Node: open a store, write one record, read it back, with no domain terms and no engine change. It still has to know: install `tsx` as a TypeScript loader (the published package ships `.ts` source), set `"type": "module"` in its package, and import the adapter through the deep storage subpath `@askkim/offline-pwa-engine/engine/storage/browserStorageAdapters`; the advertised root import fails in Node as published (optional `sql.js` is imported by the root storage barrel, then an internal `@engine/primitives` alias is unresolved). The engine changed at all? **No — 0 engine files changed.**

## PART 1 — FOR HUMANS

### What the second consumer did

The script uses only the installed npm package `@askkim/offline-pwa-engine@0.1.0-alpha.4` from the npm registry. It does not import the repo, the submodule, or any local relative engine file. It opens a `MemoryStorageAdapter` store, writes one JSON record under `record:rabbit-1`, reads that key back, parses it, and prints the driver, persistence flag, keys and read-back record.

### Full script (`/tmp/shape49-final/consume.ts`)

```ts
import { MemoryStorageAdapter } from '@askkim/offline-pwa-engine/engine/storage/browserStorageAdapters';

async function main() {
  const store = new MemoryStorageAdapter();
  await store.initialize();

  const record = { id: 'rabbit-1', name: 'Second Consumer Doe', kind: 'Rabbit' };
  await store.setItem(`record:${record.id}`, JSON.stringify(record));

  const raw = await store.getItem(`record:${record.id}`);
  if (typeof raw !== 'string') throw new Error('record was not read back as text');
  const readBack = JSON.parse(raw) as typeof record;

  console.log(JSON.stringify({
    driver: store.capabilities.driver,
    persistent: store.capabilities.isPersistent,
    keys: await store.keys(),
    readBack,
  }, null, 2));
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
```

### Install and run commands

Run from a new folder outside the repo tree, `/tmp/shape49-final`, with Node `24.22.1` and npm `11.19.1`:

```bash
mkdir -p /tmp/shape49-final && cd /tmp/shape49-final
npm init -y
npm pkg set type=module
npm install --save-exact @askkim/offline-pwa-engine@0.1.0-alpha.4
npm install --save-dev --save-exact tsx@4.23.16
npx tsx consume.ts
```

### Output

Install output (npm notice lines shown as printed; the two installs took 756 ms and 737 ms):

```text
added 2 packages in 756ms
added 3 packages in 737ms
npm warn install-scripts 1 package has install scripts not yet covered by allowScripts:
npm warn install-scripts   esbuild@0.28.2 (postinstall: node install.js)
npm warn install-scripts
npm warn install-scripts Run `npm install-scripts ls` to review, or `npm install-scripts approve <pkg>` to allow.
```

`package.json` config that made the run work:

```json
{
  "type": "module",
  "dependencies": {
    "@askkim/offline-pwa-engine": "0.1.0-alpha.4"
  },
  "devDependencies": {
    "tsx": "4.23.16"
  }
}
```

Run output (`npx tsx consume.ts`, exit 0):

```json
{
  "driver": "memory",
  "persistent": false,
  "keys": [
    "record:rabbit-1"
  ],
  "readBack": {
    "id": "rabbit-1",
    "name": "Second Consumer Doe",
    "kind": "Rabbit"
  }
}
```

### What it needed, exactly

| Item | What worked | Why it was needed |
| --- | --- | --- |
| Install engine | `npm install --save-exact @askkim/offline-pwa-engine@0.1.0-alpha.4` | Package is on npm at `0.1.0-alpha.4`; `npm` added 2 packages (engine plus `fflate`). |
| Install runner | `npm install --save-dev --save-exact tsx@4.23.16` | The package ships TypeScript source, not compiled JavaScript. Node 24 refuses to strip types under `node_modules` (`ERR_UNSUPPORTED_NODE_MODULES_TYPE_STRIPPING`). |
| Node mode | `"type": "module"` in the consumer `package.json` | Without it, `tsx` resolves the package as CommonJS and the package's `exports` has no `require` condition; the deep subpath fails with `ERR_PACKAGE_PATH_NOT_EXPORTED`. |
| Import path | `@askkim/offline-pwa-engine/engine/storage/browserStorageAdapters` | This deep subpath resolves and loads with `tsx`; it imports only relative files and `fflate`, so it avoids the broken root barrel and the optional `sql.js` import. |
| Extra config | Only `"type": "module"` | No tsconfig, bundler, WASM file or engine change was needed for the memory adapter. |
| Store call | `new MemoryStorageAdapter()`, `initialize()`, `setItem()`, `getItem()` | Public adapter methods; `initialize()` is a no-op for memory and `driver` is `memory`, `isPersistent` is `false`. |

### Dead ends and doc gaps found on the way

| Attempt | Observed result | File and line that explains it |
| --- | --- | --- |
| `node` root import `@askkim/offline-pwa-engine` on Node 24.22.1 | `ERR_UNSUPPORTED_NODE_MODULES_TYPE_STRIPPING`: `.../node_modules/@askkim/offline-pwa-engine/src/engine/index.ts` | `packages/engine/package.json:33-35` exports the root as `./src/engine/index.ts`; Node refuses type stripping in `node_modules`. No README line names a loader or compiled output for a consumer. |
| `tsx` root import without `sql.js` | `ERR_MODULE_NOT_FOUND: Cannot find package 'sql.js' imported from .../src/engine/storage/sqliteWasmStorageAdapter.ts` | `src/engine/index.ts:19` → `src/engine/storage/index.ts:19` → `src/engine/storage/sqliteWasmStorageAdapter.ts:13` imports `sql.js` statically, although `packages/engine/package.json:113-131` marks the `sql.js` peer dependency optional. |
| `tsx` root import after installing `sql.js@1.17.0` | `ERR_MODULE_NOT_FOUND: Cannot find package '@engine/primitives' imported from .../src/engine/codecs/archiveAndCsvUtils.ts` | `src/engine/index.ts:20` exports `./codecs/archiveAndCsvUtils`; `src/engine/codecs/archiveAndCsvUtils.ts:28` imports `@engine/primitives/sanitization`. The package `exports` map in `packages/engine/package.json:32-109` does not declare `@engine/*`, so the published root cannot resolve it in Node. |
| Root import under `tsx -e` with consumer `"type": "module"` | `ERR_PACKAGE_PATH_NOT_EXPORTED: No "exports" main defined ...` | `packages/engine/package.json:32-44` gives only `types` and `import` conditions for `.`, with no `default`/`require`; a CommonJS evaluation path cannot resolve the root. |
| Deep subpath without `"type": "module"` under `tsx` | `ERR_PACKAGE_PATH_NOT_EXPORTED: Package subpath './engine/storage/browserStorageAdapters' is not defined by "exports"` | `packages/engine/package.json:41-44` maps only `./engine/*`; the CJS resolver path does not apply the ESM wildcard the same way. Setting `"type": "module"` fixes it. |
| README docs for a consumer | No installation section, no Node example, no TS-loader note, no storage adapter subpath in the optional table | `packages/engine/README.md:19-32` lists only QR, OCR, Calendar and OPFS subpaths; `packages/engine/README.md:36-40` gives only `npm ci && npm run typecheck && npm run test` for engine contributors. `README.md:5` uses `@engine/*` and `@features/*` as labels without saying how a published consumer resolves them in Node. |

A side probe (not the delivered script) also loaded `SqliteWasmStorageAdapter` through `@askkim/offline-pwa-engine/engine/storage/sqliteWasmStorageAdapter` with `sql.js@1.17.0` installed, wrote one key and read it back, then closed and persisted `core_store.sqlite` into a memory backing store. It is not the working script above because it needs the second package and the optional peer path. The memory adapter needed no database file, no browser global and no WASM asset.

### Engine files changed: 0

- Pinned engine submodule at `/tmp/shape49-repo`: `b0d65fc8cdcb10beeda46da257a0f30b87661b22` (`v0.1.0-alpha.4`), identical before and after; `git -C /tmp/shape49-repo/packages/engine status --short` printed nothing.
- Installed npm package in `/tmp/shape49-final`: `@askkim/offline-pwa-engine@0.1.0-alpha.4`; its `package.json` sha256 was `cbcfcdecd06176e4d7b6214f4f03f24f7a8139fdc29942988ea53b468e6ca326` and no file in `node_modules/@askkim/offline-pwa-engine` was edited.
- Repo worktree `/tmp/shape49-repo`: `git status --short` printed nothing after install and build; no engine repo or pinned engine code was changed. **Engine files changed: 0.**

## PART 2 — FOR AI / DEVELOPERS

- **What is verified:** fresh worktree at `a27d24698` with `packages/engine` at `b0d65fc8`; `npm ci` exit 0; `npm run build` exit 0 and `dist/build.json` shows `assets/index--s-SEOHp.js` builtAt `2026-12-24T22:51:45.113Z`; consumer `npx tsx consume.ts` exit 0 with the JSON output above; engine submodule and installed package unchanged.
- **What is not verified:** browser/OPFS, IndexedDB or SQLite behavior in Node was not part of the one required run; the memory adapter run does not prove persistence across process restarts (`persistent: false`).
- **What the next job can use:** the storage adapters are loadable from the installed package in Node through `@askkim/offline-pwa-engine/engine/storage/*` once the consumer supplies a TS loader and ESM package type; the root export is the part that blocks a stranger's first try.
