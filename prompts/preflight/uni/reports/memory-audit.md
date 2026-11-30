# Memory Audit | 2026-11-30T14:44:22Z | Buffy (Codebuff)

Scope: `src/` (382 TS/TSX), `public/`, `src/sw.ts`, `android-wrapper/**/*.kt`. Static only — no dev server, browser or profiler. Grep-first on `useEffect`/`indexedDB`/`createObjectURL`/`addEventListener`/`setInterval`; bodies read only where a counter looked unpaired.

[CRIT]
- `src/storage/opfsStorage.ts:1378-1396` — the corruption-recovery dump runs `getAll()` on every store in one transaction and retains all rows in a single `dumpedStores` object before repairing; on a photo-heavy database that is the largest allocation in the app, taken at the moment a low-RAM phone is already stressed, and an OOM here strands the data it is trying to rescue (stream one store at a time into the repair writer, or cursor in 200-row batches).

[WARN]
- `src/storage/localSyncChannels.ts:562` — the sync outbox is read with `getAll()`, so peak memory scales with how long the device was offline (cursor + batch cap per sync pass).
- `src/storage/localSyncChannels.ts:630` — conflicts are read with `getAll()` and trimmed to `maxEntries` only after the read, so the peak is the full table, not the cap (openCursor `'prev'` and delete past the cap, the pattern `crashLogger.ts:820` already uses).
- `src/storage/localSyncChannels.ts:666` — the conflict review list is unbounded `getAll()` into a caller-held array (cap it, or page it).
- `src/components/FeedLedgerScreen.tsx:717`, `src/components/ImportExportHubScreen.tsx:2730` — 2.2 s "copied" toast `setTimeout` with no `clearTimeout` on unmount, so a fast navigation leaves a timer holding the entry id and its closure (keep the id in a ref, clear it in an effect cleanup).

[INFO]
- `src/storage/crashLogger.ts:1356-1477` — six window/document listeners never removed, but `installGlobalCrashHandlers` is guarded by `handlersInstalled`: one install per session, intended to outlive React. Correct as-is.
- `src/storage/storageProtection.ts:880-881` — the two connectivity listeners are deliberately outside the effect cleanup (`browserConnectivityHooksAttached` guard); the effect-owned pair at 884 is removed at 890.
- `src/domain/breederShowcase.ts:754-758` — listeners sit inside the generated popup HTML template, so they die with that window.
- `src/storage/pwaUpdateManager.ts:194,330,333` — `controllerchange`/`updatefound`/`statechange` handlers are once-per-install by design; the focus/visibility pair at 307-308 is removed at 310-311.
- `src/storage/capturedIdeasStore.ts:155` — `getAll()` is bounded: the store is capped at `MAX_CAPTURED_IDEAS_COUNT` (500).
- `src/storage/pedigreeOcrScanner.ts:201` — tesseract.js (~2 MB wasm) is loaded by dynamic import inside a bounded worker with `try/finally` termination: the right shape for low-RAM devices.
- `src/hooks/useWorkspaceStore.ts:416` — 5 s heap watchdog clears the photo cache above 80% of `jsHeapSizeLimit`, with `clearInterval` on cleanup; the full-snapshot hydration at 369-2312 is the documented design and stays bounded by lightweight photos + `useVirtualWindow`.
- `android-wrapper/.../*.kt` — every `postDelayed` in `BackNavigationBridge`, `FileAndExportBridge` and `DeveloperPanelDialog` has a matching `removeCallbacks`/`removeCallbacksAndMessages`; `addJavascriptInterface` is rejected by design (`MainActivity.kt:58`).

PASS: no leaked object URLs (20 `createObjectURL` vs 33 `revokeObjectURL` in `src/`; all three production sites revoke in `finally` — `canvasUtils.ts:106→117`, `webFileActions.ts:354→372`, `pedigreeBridge.ts:935→950`), no observer leaks (`useVirtualWindow.ts:224` disconnects at 257), `src/sw.ts` has no retained state, and `public/` totals 544 KiB with nothing unoptimized (largest: the 85 KiB social card; every icon ≤ 14 KiB).
