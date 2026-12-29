SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# CSV import in the production archive worker: page-only `document` read

Build walked after the fix: production keeper build **83cc1d7b / index-Bad2xN39.js**,
`builtAt` `2026-12-29T10:09:02.997Z` (`dist/build.json`, `dev false`). The before walk was the
same commit without this fix, production keeper build `83cc1d7b / index-Bxcv6BgN.js` (worker on)
and a clean worktree build `83cc1d7b / index-C5EZa2st.js` (worker off).

## PART 1 — FOR HUMANS

I staged one small valid CSV (`herd.csv`, 58 B: header `Name,Species,Tattoo,Sex` and one Rabbit
row) in Import / Export on the production build and checked the review preview twice: once with
`window.Worker` on, and once with it off.

1. **[83cc1d7b / index-Bxcv6BgN.js → index-Bad2xN39.js] Worker on — before:** one worker was
   created and failed with `Uncaught ReferenceError: document is not defined`. The page showed
   `Could not read "herd.csv" as a spreadsheet: no readable table or JSON pedigree was found. Open
   it in a spreadsheet app to check it saves as CSV, then try again.` and no review preview.
   **After:** one worker was created, answered `{ ok: true }`, and the review preview showed
   `Animals & Ancestors 1`, with no error alert.

2. **[83cc1d7b / index-C5EZa2st.js → index-Bad2xN39.js] Worker off — before:** with
   `window.Worker` undefined, the same CSV parsed on the page path with no error and the preview
   showed `Animals & Ancestors 1`. **After:** the same CSV still parsed with no error and the
   preview showed `Animals & Ancestors 1`.

3. **Cause and fix:** the worker had no source read of a page value. Its build closure reached the
   page entry chunk because the pure `customSpeciesFields` module was grouped in the page-only
   `aiStudioShared` chunk. Importing that page chunk ran Vite's module-preload polyfill, which
   reads `document`. The worker also called Vite's generated preload helper for its dynamic
   importer-registry import; that helper reads `document` and `window`. `vite.config.ts` now puts
   `customSpeciesFields` in the worker-safe `offThreadWorkerClient` chunk and returns no preload
   dependencies for the `archiveAndImport.worker-*` chunk. No start-message value was needed; the
   page-only read is out of the worker path.

### Count

- Numbered rows: **3**.
- Rows failing with the worker on: **1 before, 0 after**.
- Rows passing with the worker off: **1 before, 1 after**.

## PART 2 — FOR AI / DEVELOPERS

### Walk method

- Production keeper build after the fix: `npm run build` on local `main` at `83cc1d7b1`;
  `dist/build.json` recorded entry `assets/index-Bad2xN39.js`, commit `83cc1d7b`, `builtAt`
  `2026-12-29T10:09:02.997Z`, `dev false`. Served from the chat's local static server on port
  3009 through the preview hostname.
- Before worker-on walk: same commit and production build `assets/index-Bxcv6BgN.js`
  (`builtAt` `2026-12-29T09:53:27.191Z`). Before worker-off walk: clean worktree of `83cc1d7b1`
  built to `assets/index-C5EZa2st.js` (`builtAt` `2026-12-29T10:02:53.768Z`).
- The preview browser had a seeded sample herd. Each run cleared the service worker and caches,
  reloaded `/import-export/`, and staged `herd.csv` through the 2B hidden input
  (`input[type=file][accept*=".tsv"]`).
- Worker on was observed by wrapping the page's `Worker` constructor to count instances and record
  `error` and `message` events. Worker off was observed by setting `window.Worker` to `undefined`
  before staging.
- Before worker on: worker created `1`; error `Uncaught ReferenceError: document is not defined`
  (reported at `index-Bxcv6BgN.js` line 2); alert `Could not read "herd.csv" ...`; no preview.
- After worker on: worker created `1`; messages `[{ ok: true }]`; errors `[]`; no alert; preview
  `Animals & Ancestors 1`.
- Before and after worker off: no worker; no alert; preview `Animals & Ancestors 1`.

### Source anchors

- `vite.config.ts`: `build.modulePreload.resolveDependencies` returns `[]` for the emitted
  `archiveAndImport.worker-*.js` chunk; `customSpeciesFields` is grouped in `offThreadWorkerClient`
  and is no longer in `aiStudioShared`.
- `src/domain/customSpeciesFields.ts` is pure schema/helpers; it had no DOM read.
- `src/storage/archiveAndImport.worker.ts` keeps its `await import('../domain/importers/registry')`
  path; no worker message shape changed.
- Built `assets/archiveAndImport.worker-Dh87X1ZY.js` calls the registry import with `[]` preload
  deps, and its static closure no longer reaches the `index-*` entry chunk or the module-preload
  polyfill.

### Checks

- `npx tsc --noEmit` passed.
- Focused Vitest: 7 files / 160 tests passed (archive worker, OPFS worker, fallback, storage
  backlog, external importer panel render/deep).
- `npm run verify:gates -- --skip-build`, `npm run verify:chunks`, and
  `npm run verify:bundle-budget -- --reuse-keeper-dist` passed. Keeper: 103 chunks, 580 static
  edges, precache 102 entries / 4646 KiB, boot 16 chunks / 1187 KiB. Dev preview: 115 chunks, 658
  edges, 132 precache entries / 5022 KiB.
- No new automated test was added; the failure needs the built worker graph, so it was checked
  in the production browser walk above.

### Limits

- The walk covered one valid CSV import through the review preview. ZIP/backup archive worker
  operations were not re-walked; their shared worker path was checked by the existing worker
  tests.
- The finding is recorded against the walked build above; later `origin/main` merges during the
  landing are not part of these numbers.
