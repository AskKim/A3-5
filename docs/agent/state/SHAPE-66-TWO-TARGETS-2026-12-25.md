SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Shape 66 — two targets, one source (2026-12-25)

**Last-Edited Timestamp:** 2026-12-25

**Job:** idle work shape 66 from `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`: "Two targets, one source: current runtime and a browser bundle. Done when each is run and anything that works in only one is named." Run-and-write-one-page job: no engine source change, no app change, no new test or check.

**Base used:** `AskKim/A3-5` `origin/main` **`2826c9cc16631a0520a0a87e5191b9e353b177f1`** (`2826c9cc1`) on branch `shape66-work`.

**Engine walked:** `AskKim/offline-pwa-engine` `main` **`c169fd134e9545969fc58eef957d659212bfaf93`** (`c169fd13`, package `0.1.0-alpha.5`), unpacked with a GitHub codeload tarball into `/tmp/shape66/engine` (225 files, no clone). Current runtime: Node **v24.22.1**. Browser: real headless **Chromium 159.0.8154.6** (Playwright cache `chromium_headless_shell-1255`) at origin `http://127.0.0.1:8123/`, not jsdom. See the last section for cleanup.

## PART 1 — FOR HUMANS

### Short answer

**Both targets ran the same small script:** save one record, read it back, export a portable vault, and restore it into a fresh store. It passed in Node 24.22.1 and in a real headless Chromium page loaded from an HTTP origin.

**9 feature paths work in only one target. All 9 are browser-only; 0 are Node-only.** They are IndexedDB, OPFS storage, OPFS SQLite VFS, LAN WebRTC, the QR browser camera/image adapter, canvas image decode, print/share through the platform bridge, browser lifecycle events, and four DOM-only React hooks. The list with files is below.

**The docs do not promise two equal runtime targets.** They promise a browser web app engine, with Node 20+ for Quick Verification (the test suite). Where the wording breaks: the browser SQLite path needs `sql-wasm-browser.wasm` served locally but the README does not name that asset; and a fresh npm install of the package does not resolve the root, features, or backup-vault imports without optional `sql.js` and `@engine/*` aliases.

### How it was set up

- **Fresh engine copy:** downloaded engine `main` `c169fd13` as a codeload tarball, unpacked it to `/tmp/shape66/engine`, and ran `npm ci` there (exit 0). This is the engine folder install the README Quick Verification names.
- **Same script:** `/tmp/shape66/engine/shape66-script.ts` imports the engine source with relative paths, then runs `MemoryStorageAdapter` save → read back → `exportPortableVault` (ZIP, passphrase not used; vault is checksummed, not encrypted) → `parseAndVerifyPortableVault` → `restorePortableVault` into a fresh `MemoryStorageAdapter`. It also runs the browser adapters when they are supported and probes other engine features. A second scratch script, `shape66-probes2.ts`, runs SQLite WASM, Web Crypto, cross-tab lock, writer lease, platform capabilities and canvas decode.
- **Node target:** `./node_modules/.bin/tsx shape66-script.ts` and `shape66-probes2.ts` inside the fresh engine folder.
- **Browser target:** bundled `shape66-script.ts` and `shape66-probes2.ts` with esbuild 0.28.2 (`--bundle --platform=browser --format=iife --target=es2020`), served the bundle from `http://127.0.0.1:8123/`, and opened it in headless Chromium. The browser bundle is 209.5 kB for the main script and 254.7 kB for the probes script, before the 673 KiB SQLite wasm asset.
- **Extra stranger install check:** in a separate empty folder `/tmp/shape66/app`, `npm install @askkim/offline-pwa-engine@0.1.0-alpha.5 esbuild tsx` exited 0 (5 packages). Default imports from the installed package were tested there; see "Where the docs promise breaks".

### Run 1 — Node 24.22.1 (current runtime)

| Step or path | Result |
| --- | --- |
| Save record on Memory | Pass. `records:van-1` saved as JSON text. |
| Read it back | Pass. `readBackEqual: true`. |
| Export portable vault | Pass. ZIP compressed, 560 bytes, format `engine-portable-vault-v1`, app tag `shape66`, schema version 1. |
| Parse and verify vault | Pass. `parseAndVerifyPortableVault` returned the envelope. |
| Restore into fresh Memory | Pass. `restoredCount: 1`, `restoredEqual: true`. |
| IndexedDB adapter | Fail as unsupported: `isSupported=false`. |
| OPFS adapter | Fail as unsupported: `isSupported=false`. |
| SQLite WASM adapter (Memory backing) | Pass. Save, read, export (563 bytes), restore (1 record). |
| CSV export, printable HTML, QR SVG | Pass. 1 row / 2 columns; HTML 887 bytes; QR SVG 1762 chars. |
| Web Crypto encrypt/decrypt | Pass. Text round-trip equal. |
| Cross-tab lock and writer lease | Pass. Web Locks available, role `writer`. |
| Platform capabilities | Shell `unknown`; persistent storage false; OPFS false; IndexedDB false; can print false; can share binary false. |
| LAN WebRTC probe | `supportsLanWebRtcP2p() = false`. |
| QR browser probe | Camera false; image decode false. |
| Canvas image decode (1×1 PNG) | Fail: `ReferenceError: Image is not defined`. |

### Run 2 — real Chromium 159.0.8154.6 on `http://127.0.0.1:8123/`

| Step or path | Result |
| --- | --- |
| Save record on Memory | Pass. |
| Read it back | Pass. `readBackEqual: true`. |
| Export portable vault | Pass. ZIP compressed, 559 bytes, format `engine-portable-vault-v1`, app tag `shape66`. |
| Parse and verify vault | Pass. |
| Restore into fresh Memory | Pass. `restoredCount: 1`, `restoredEqual: true`. |
| IndexedDB adapter | Pass. Save, read, export (562 bytes), restore (1 record) on `indexeddb:shape66_db`. |
| OPFS adapter | Pass. Save, read, export (558 bytes), restore (1 record) on `opfs:shape66_opfs`. |
| SQLite WASM adapter (Memory backing) | First attempt failed: the bundle requested `/sql-wasm-browser.wasm` and got 404. After copying `node_modules/sql.js/dist/sql-wasm-browser.wasm` beside the bundle, save, read, export (564 bytes) and restore (1 record) passed. |
| CSV export, printable HTML, QR SVG | Pass. Same counts and sizes as Node. |
| Web Crypto encrypt/decrypt | Pass. |
| Cross-tab lock and writer lease | Pass. Web Locks available, role `writer`. |
| Platform capabilities | Shell `web-browser`; persistent storage true; OPFS true; IndexedDB true; Web Workers true; can print true; can share binary false; file system access true. |
| LAN WebRTC probe | `supportsLanWebRtcP2p() = true`. |
| QR browser probe | Camera true; image decode true; getUserMedia, video, canvas2d and createImageBitmap all true. |
| Canvas image decode (1×1 PNG) | Pass. Width 1; cleanup called. |

Main browser page and probes page ended with `pageErrors: []`. SQLite's wasm streaming compile logged a MIME-type warning because the scratch server sent `application/octet-stream`; sql.js fell back to ArrayBuffer instantiation and passed.

### Paths that work in one target only (9)

All are browser-only. Rows 1–7 were exercised or probed in both targets; rows 8–9 are code-read because they need a rendered UI, and they are named so the list is complete. Helper files and the four DOM hooks are grouped as one path each.

| # | One-target path | File(s) | Node 24 result | Chromium result |
| ---: | --- | --- | --- | --- |
| 1 | IndexedDB storage adapter | `src/engine/storage/browserStorageAdapters.ts` | `isSupported=false` | Save/read/export/restore pass |
| 2 | OPFS storage adapter and temp files | `src/engine/storage/browserStorageAdapters.ts`, `src/engine/storage/opfsStream.ts` | `isSupported=false` | Save/read/export/restore pass |
| 3 | OPFS SQLite pool VFS | `src/engine/storage/sqliteOpfsVfsAdapter.ts`, `sqliteOpfsVfsLoader.ts`, `opfsSahPoolProbe.ts` | Needs `Worker`, `navigator.storage.getDirectory`, `FileSystemFileHandle.createSyncAccessHandle`; platform flags workers/OPFS false | Platform flags workers/OPFS true; not instantiated (needs served `sqlite3.wasm`) |
| 4 | LAN WebRTC sync | `src/engine/storage/lanWebRtcTransport.ts` | `supportsLanWebRtcP2p() = false` | `supportsLanWebRtcP2p() = true` |
| 5 | QR browser camera and image adapter | `src/features/qr-scanner/qrScannerBrowser.ts` | Camera false, image false | Camera true, image true; no camera scan attempted |
| 6 | Canvas image decode and grayscale | `src/utils/canvasUtils.ts` | `decodeBlobToCanvasSource` failed `Image is not defined` | 1×1 PNG decoded, width 1 |
| 7 | Print/share through the platform bridge | `src/features/document-export/htmlPrintPackage.ts`, `src/engine/bridge/platformBridge.ts`, `src/engine/bridge/desktopBridgeAdapter.ts` | Shell `unknown`; can print false; can share false | Shell `web-browser`; can print true; share false in headless; print dialog not invoked |
| 8 | Browser lifecycle events | `src/engine/storage/lifecycleCoordinator.ts` | No `document` visibility/pagehide events; guarded calls return not hidden | Browser events available; not separately triggered in run |
| 9 | Four DOM React hooks | `src/utils/useAccessibleDialog.ts`, `useActionNotice.ts`, `useVirtualWindow.ts`, `useKeyboardInset.ts` | Optional React not installed in the stranger app; code uses `window`, `document` and animation frames | Browser UI only; not rendered in run. The fifth hook, `useAsyncSubmitLock.ts`, has no DOM dependency and is not counted. |

**Not one-target-only:** Memory storage, portable vault export/restore, CSV export, printable HTML builder, QR SVG, Web Crypto, cross-tab lock, writer lease, SQLite WASM (when its wasm asset is served), and the platform capability probe itself all ran in both targets. Capability probes in `src/engine/storage/browserProbes.ts` ran in both and correctly returned false for localStorage/IndexedDB/storage manager in Node and true in Chromium; Web Locks and BroadcastChannel worked in Node 24 too. **Node-only paths found: 0.**

### Does the docs promise both targets? Where the promise breaks

**No, not as two equal runtimes.** The engine README calls the package an "offline-first web app engine" with "local SQLite", "zero CDN" runtime dependencies and a matching Android wrapper contract (README lines 3, 13, 15). Its only Node promise is under Quick Verification: "Requires Node.js 20 or newer. The engine folder on its own is enough: no other folder from a consuming app is needed" and the command `npm ci && npm run typecheck && npm run test` (lines 36–46). The SKILL says "Pick an adapter from the engine's browser storage module. `IndexedDbStorageAdapter` is the usual choice for a browser app. `MemoryStorageAdapter` is good for a first run or a test." So the docs promise a browser engine and Node for verification and tests; they do not promise that every engine path works in Node.

The promise breaks in three places where a reader can reasonably expect more:

1. **Browser SQLite needs an undocumented asset copy.** The README says "local SQLite" and "zero CDN" runtime assets. The browser bundle requested `/sql-wasm-browser.wasm` from its own origin and failed 404 until that file was copied from `node_modules/sql.js/dist/sql-wasm-browser.wasm` beside the bundle. Node worked without a copy because `sql.js` resolves its wasm from the installed package. The README never names the asset or the copy step.
2. **A fresh npm consumer cannot use the root or feature imports as installed.** In an empty consumer folder, `npm install @askkim/offline-pwa-engine@0.1.0-alpha.5` succeeded, but default Node imports failed: root and `/engine` with `Cannot find package 'sql.js'`, `/features` with `Cannot find package '@engine/primitives'`, and `/features/backup-vault/index.ts` with `Cannot find package '@engine/binaryEncoding'`. Only the deep `engine/storage/browserStorageAdapters` path loaded (4 exports). The package needs optional `sql.js` and consumer-side `@engine/*` aliases for those paths; the README has no consumer install section and its "engine folder on its own" line is about contributor verification.
3. **Browser-only paths are not labelled as such.** Only IndexedDB is named as a browser choice in the SKILL. Nothing warns a Node user that OPFS, OPFS SQLite, WebRTC, the QR browser adapter, canvas decode, bridge print/share, lifecycle events or four DOM hooks are browser-only. Those paths failed or were missing in Node as expected for a web engine, but a reader who sees "Node.js 20 or newer" may expect them to work there.

### Verdict

**The same source and same small script work in both targets.** Save, read back, export and restore passed in Node 24.22.1 and in real headless Chromium 159.0.8154.6 with an HTTP origin. Browser storage adapters IndexedDB and OPFS also passed the full save/read/export/restore round; Node has no equivalent browser storage path.

**One target only: 9 feature paths, all browser-only; 0 Node-only.** That is expected for a browser engine, but the docs should name them so nobody expects Node parity.

**Docs verdict:** the docs promise a browser engine plus Node verification, not parity. They break where they leave out the browser `sql-wasm-browser.wasm` copy step, the consumer-side `sql.js` and alias needs, and the browser-only path list. Fix those three doc gaps before calling the package a two-target source.

## PART 2 — FOR AI / DEVELOPERS

- **Tip:** `2826c9cc16631a0520a0a87e5191b9e353b177f1` (`2826c9cc1`). Branch `shape66-work`.
- **Engine baseline:** `AskKim/offline-pwa-engine` `main` `c169fd134e9545969fc58eef957d659212bfaf93` (`0.1.0-alpha.5`), codeload tar unpacked into `/tmp/shape66/engine` (225 files, no clone), read only.
- **Installs:** engine copy `npm ci` exit 0. Fresh consumer app `npm install @askkim/offline-pwa-engine@0.1.0-alpha.5 esbuild tsx` exit 0, 5 packages; default import probe results: root and `/engine` fail `ERR_MODULE_NOT_FOUND` `sql.js`; `/features` fails `@engine/primitives`; `/features/backup-vault/index.ts` fails `@engine/binaryEncoding`; `/engine/storage/browserStorageAdapters` OK, 4 exports. No `sql.js` or `@askkim` alias was added to the consumer app.
- **Main script (`shape66-script.ts`):** imports relative engine source, so it needs no consumer alias; runs `MemoryStorageAdapter`, `IndexedDbStorageAdapter`, `OpfsStorageAdapter`, `exportPortableVault`/`parseAndVerifyPortableVault`/`restorePortableVault`, CSV export, HTML doc builder, QR SVG, browser probes, LAN WebRTC support and QR browser capability probe. Node: `tsx shape66-script.ts`, exit 0. Browser: esbuild 0.28.2 bundle 209.5 kB, exit 0, warning `"import.meta" is not available with the "iife" output format` from `sqliteOpfsVfsAdapter.ts:99`; page loaded at `http://127.0.0.1:8123/`; Chromium version `159.0.8154.6`; `pageErrors: []`.
- **Probes script (`shape66-probes2.ts`):** SQLite WASM (Memory backing), Web Crypto, `withCrossTabLock`, `acquireWriterLease`, `getSyncPlatformCapabilities`, `detectPlatformCapabilities`, `createPlatformBridge().detectCapabilities()`, `decodeBlobToCanvasSource`; Node exit 0; browser bundle 254.7 kB; `pageErrors: []` after wasm asset copy. Node SQLite pass 563 B; browser SQLite pass 564 B after copying `sql-wasm-browser.wasm`; browser before copy failed 404 `/sql-wasm-browser.wasm`. Scratch HTTP server sent wasm as `application/octet-stream`; sql.js logged a MIME warning, fell back to ArrayBuffer and passed.
- **Real browser setup:** headless Chromium launched through workspace Playwright (`chromium-1255` cache, `chrome-headless-shell`); system lacked shared libraries until `LD_LIBRARY_PATH` pointed at `$HOME/.local/pw-libs/usr/lib/x86_64-linux-gnu:$HOME/.local/pw-libs/lib/x86_64-linux-gnu:$HOME/.local/pw-libs/usr/lib`. Server was a small static Node HTTP server on `127.0.0.1:8123`, stopped by PID. No jsdom used for the browser run.
- **One-target anchors:** IndexedDB class `browserStorageAdapters.ts:168`, OPFS class `:465`, OPFS file helpers `opfsStream.ts`, OPFS SQLite `sqliteOpfsVfsAdapter.ts:1-25` and `opfsSahPoolProbe.ts:18-32`, WebRTC `lanWebRtcTransport.ts:71`, QR browser `qrScannerBrowser.ts:618,692`, canvas `canvasUtils.ts:75,140`, bridge print/share `platformBridge.ts:253,293` and `htmlPrintPackage.ts:104,124` and `desktopBridgeAdapter.ts:102`, lifecycle `lifecycleCoordinator.ts:75,97,283`, hooks `useAccessibleDialog.ts:86`, `useActionNotice.ts:79`, `useVirtualWindow.ts:178`, `useKeyboardInset.ts:68`. Fifth hook `useAsyncSubmitLock.ts` has no DOM dependency. Browser probes: `browserProbes.ts`; cross-tab: `crossTabSync.ts` (both targets on Node 24).
- **Checks run:** existing docs checks only after writing (`wire:index`, `audit:docs -- --check`, `verify:live-docs`, `verify:agent-doc-links`, `verify:wire`, `verify:wire-index`, `verify:landing-tree`, `verify:naming`, preflight check, `git diff --check`); no new test or check added.
- **Cleanup:** `/tmp/shape66` (engine copy, consumer app, bundles, wasm files, scratch scripts, logs, server PID) removed before landing. The engine and app repos were not modified.
- **Wire:** UTC start and end are recorded in the wire entry.

### Change boundary

No engine source, engine repo or file copy, app code, `AGENTS.md`, master prompt, deploy file, live repo, A3-6 or AI Studio file changed. No test or gate added. Only this state page, its two docs index rows, the live-doc line and the wire entry changed. Scratch `/tmp/shape66` and logs are removed before landing.
