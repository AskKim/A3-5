# `src/utils/` — Browser Adapters and UI Utilities

The thin layer between browser/native APIs and the React components that call them. Everything here
is UI plumbing or a browser capability; none of it knows what a pedigree is, and none of it reaches
into storage or the domain to get its work done.

## Catalog

| File | Owns |
| --- | --- |
| `canvasUtils.ts` | Offscreen `<canvas>` / `OffscreenCanvas` teardown and safe area clamping, so image work cannot leak GPU/RAM on Safari or a low-memory tier. |
| `comboboxListPlacement.ts` | Pure dropdown-list placement geometry: five-row height cap, below/above choice, and clamping to the visible band above a dialog footer. |
| `comboboxNav.ts` | Pure WAI-ARIA combobox/listbox index math: arrow/Home/End movement, enabled-option skipping, index clamping. |
| `es2018Shims.ts` | Minimal zero-dependency ES2018 runtime patches (`globalThis`, `Promise.allSettled`, `Object.fromEntries`, `Array.prototype.flat`/`flatMap`, `Blob.arrayBuffer`/`text`, `trimStart`/`trimEnd`, plus later additions `Array.prototype.at`, `String.prototype.at`, `String.prototype.replaceAll`, `queueMicrotask` and `Object.hasOwn`) without core-js. |
| `freshShellReload.ts` | The one stale-shell recovery reload: the `?fresh=` address marker, its session key and the page↔worker precache message names, shared by the route loader, the worker and the update manager (IMP-618). |
| `googleCalendarClient.ts` | Opt-in Google Calendar API helpers and OAuth redirect/callback with no Firebase or cloud SDK; offline `.ics` generation and web calendar links live in `src/domain/calendarExport.ts`, and callers fall back to them. |
| `keeperActionField.tsx` | The optional "What were you doing?" box and reader shared by the crash and recovery report screens (`CRASH-REPORT-6`). |
| `lazyRoute.tsx` | Route-level code splitting: `lazyNamedRoute`, `RouteLoadingFallback`, chunk-reload recovery and `RouteErrorBoundary`. |
| `perfTiming.ts` | Development-only labelled duration ring for restores, offloads and exports; never throws into the operation it measures. |
| `staleShell.ts` | Load-time stale-copy check: compares this shell's compiled build stamp and entry chunk with the deployed `/build.json`, so a route can say "this copy is older" instead of failing on a chunk the deploy removed (IMP-618). |
| `useAccessibleDialog.ts` | Shared modal behaviour: focus restore on close, `Tab` trapping inside the topmost dialog, `Escape` handling, initial focus. |
| `useActionNotice.ts` | One placed success/error notice: readable minimum time, dismiss, scroll/busy pause, and errors that stay until dismissed. |
| `useAsyncSubmitLock.ts` | Synchronous ref-based double-submit guard plus `useAsyncKeyedLock` for per-row actions, with `try/finally` release. |
| `useKeyboardInset.ts` | Publishes how much of the viewport the on-screen keyboard covers as `--kb-inset` on `<html>`, so form-bearing sheets shrink above it instead of hiding the field being typed in. |
| `useVirtualWindow.ts` | Zero-dependency scroll-window virtualizer for long lists and tables. |
| `webFileActions.ts` | Browser download/upload wrappers: share-first export, object-URL cleanup, blob reading, native bridge hooks for a wrapper shell. |
| `webPdfActions.ts` | Raster → baseline JPEG conversion on an offscreen canvas and pure PDF byte download, with no PDF library and no network. |

## The one import rule

The layer audit (`scripts/audit-layers.ts`) permits exactly one import direction:

```ts
utils: ['engine']
```

So `src/utils/*` may import `@engine/*` and its own files, and nothing else — no `@domain/*`,
`@app/*`, `src/storage`, `src/hooks`, `src/components`, and no Node built-ins. Anything that needs a
domain type or a store action belongs one layer up; anything that needs a platform contract belongs
in `@engine/*` and is called from here.

## This is the browser swap boundary

`src/utils/` is the layer a native build replaces wholesale. The browser-specific work is deliberately
concentrated in two files:

- `webFileActions.ts` — files are saved and opened here, so a native shell swaps it for
  `expo-file-system` / `expo-sharing` / `expo-document-picker` (or a desktop filesystem API).
- `webPdfActions.ts` — raster conversion and PDF download are browser-only, so a native shell swaps it
  for native print/PDF output.

Everything else in this folder (virtualization, dialog behaviour, submit locks, shims, timings) is
platform-neutral UI plumbing that survives the port unchanged. That split is the reason the layer
exists: the rest of the app never has to know which environment it is running in.

## Verification

```bash
npm run verify:layers    # import direction and DOM-global rules
npm run verify:engine    # typechecks utils alongside engine/features in isolation
npm run verify:readmes   # this README must name every module in this folder
```

`src/utils/__tests__/` covers the pure helpers; a new module belongs there with a case that would fail
if its guard were removed.
