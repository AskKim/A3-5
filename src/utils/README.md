# `src/utils/` — Browser Adapters and UI Utilities

The thin layer between browser/native APIs and the React components that call them. Everything here
is UI plumbing or a browser capability; none of it knows what a pedigree is, and none of it reaches
into storage or the domain to get its work done.

## Catalog

| File | Owns |
| --- | --- |
| `browserUiHelpers.ts` | Small browser UI helpers shared across screens: one-paint wait, the beforeunload guard, plain-or-updater state resolution, and parent-signal abort wiring. |
| `packages/engine/src/utils/canvasUtils.ts` | Offscreen `<canvas>` / `OffscreenCanvas` teardown and safe area clamping, so image work cannot leak GPU/RAM on Safari or a low-memory tier. |
| `packages/engine/src/utils/comboboxListPlacement.ts` | Pure dropdown-list placement geometry: five-row height cap, below/above choice, and clamping to the visible band above a dialog footer. |
| `packages/engine/src/utils/comboboxNav.ts` | Pure WAI-ARIA combobox/listbox index math: arrow/Home/End movement, enabled-option skipping, index clamping. |
| `es2018Shims.ts` | Minimal zero-dependency ES2018 runtime patches (`globalThis`, `Promise.allSettled`, `Object.fromEntries`, `Array.prototype.flat`/`flatMap`, `Blob.arrayBuffer`/`text`, `trimStart`/`trimEnd`, plus later additions `Array.prototype.at`, `String.prototype.at`, `String.prototype.replaceAll`, `queueMicrotask` and `Object.hasOwn`) without core-js. |
| `freshShellReload.ts` | The one stale-shell recovery reload: the `?fresh=` address marker, its session key and the page↔worker precache message names, shared by the route loader, the worker and the update manager (IMP-618). |
| `keeperActionField.tsx` | The optional "What were you doing?" box and reader used by the crash and route error boundaries (`CRASH-REPORT-6`); `WipedStorageRecoveryModal` keeps its own inline copy. |
| `loopbackOAuthRedirect.ts` | Loopback IPv4 OAuth callback check shared by the calendar and cloud OAuth clients. |
| `lazyRoute.tsx` | Route-level code splitting: `lazyNamedRoute`, `RouteLoadingFallback`, chunk-reload recovery and `RouteErrorBoundary`. |
| `packages/engine/src/utils/perfTiming.ts` | Labeled duration ring (last 50 samples) for restores, offloads and exports; never throws into the operation it measures. The app-wide recorder runs only in development builds (inert in production), and the destructive restore is its one caller today. |
| `staleShell.ts` | Load-time stale-copy check: compares this shell's compiled build stamp and entry chunk with the deployed `/build.json`, so a route can say "this copy is older" instead of failing on a chunk the deploy removed (IMP-618). |
| `quickJumpTrigger.ts` | Lets the Find buttons open the Quick-Jump Finder without pulling its dialog into the initial download; lightweight window event helper so `PrimaryNav` and `MobileBottomNav` can open the lazy `QuickJumpDialog` mounted inside `AppShellModals`. |
| `timingConstants.ts` | Named millisecond waits shared by two or more modules, such as the UI yield, brief feedback, zoom sync and copy confirmation delays (audit 78). |
| `useAccessibleDialog.ts` | Shared modal behavior: focus restore on close, `Tab` trapping inside the topmost dialog, `Escape` handling, initial focus. |
| `packages/engine/src/utils/useActionNotice.ts` | One placed success/error notice: readable minimum time, dismiss, scroll/busy pause, and errors that stay until dismissed. |
| `useAsyncSubmitLock.ts` | Synchronous ref-based double-submit guard plus `useAsyncKeyedLock` for per-row actions, with `try/finally` release. |
| `useKeyboardInset.ts` | Publishes how much of the viewport the on-screen keyboard covers as `--kb-inset` on `<html>`, so form-bearing sheets shrink above it instead of hiding the field being typed in. |
| `packages/engine/src/utils/useVirtualWindow.ts` | Zero-dependency scroll-window virtualizer for long lists and tables. |
| `utf8Codec.ts` | Turns text into UTF-8 bytes and back with the browser's `TextEncoder` / `TextDecoder` when they exist and a pure-JS fallback when they do not, so a backup, a rescue bundle or a bridge call never throws on an old WebView. |
| `webFileActions.ts` | Browser export wrappers: share-first file export, direct and OPFS-staged downloads, text/blob reading, copy-text fallback, and native bridge hooks for a wrapper shell. |
| `webFileActionsConfig.ts` | Holds the configurable native export bridge and OPFS temp hooks for `webFileActions`. |
| `webPdfActions.ts` | Raster → baseline JPEG conversion on an offscreen canvas and pure PDF byte download, with no PDF library and no network. |

## The one import rule

The layer audit (`scripts/audit-layers.ts`) permits exactly one import direction:

```ts
utils: ['engine']
```

So `src/utils/*` may import `@engine/*`, its own files and npm packages such as `react` and
`lucide-react`, and no other app layer — no `@domain/*`, `@app/*`, `src/storage`, `src/hooks`,
`src/components` — and no Node built-ins. Anything that needs a domain type or a store action belongs
one layer up; anything that needs a platform contract belongs in `@engine/*` and is called from here.

## This is the browser swap boundary

`src/utils/` is the layer a native build replaces wholesale. The browser-specific work is deliberately
concentrated in two files:

- `webFileActions.ts` — file export, sharing, download and copy live here, so a native shell swaps it for
  `expo-file-system` / `expo-sharing` (or a desktop filesystem API).
- `webPdfActions.ts` — raster conversion and PDF download are browser-only, so a native shell swaps it
  for native print/PDF output.

The other files in this folder (virtualization, dialog behavior, submit locks, shims, timings) are
UI plumbing, but not all are platform-neutral: `lazyRoute.tsx`, `staleShell.ts`, `packages/engine/src/utils/canvasUtils.ts`,
the browser hooks and `es2018Shims.ts` touch browser APIs and need a native check during the
port.

## Verification

```bash
npm run verify:layers    # import direction and DOM-global rules
npm run verify:engine    # typechecks utils alongside engine/features in isolation
npm run verify:readmes   # this README must name every module in this folder
```

`src/utils/__tests__/` covers the pure helpers; a new module belongs there with a case that would fail
if its guard were removed.
