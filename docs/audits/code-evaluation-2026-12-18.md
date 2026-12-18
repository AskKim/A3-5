<!-- SPDX-FileCopyrightText: 2024-2026 AskKim -->
<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->

# Code Evaluation: Bugs, Outdated/Obsolete Code, and Vulnerabilities

## PART 1 — FOR HUMANS

**Date:** 2026-12-18  
**Scope:** `src/`, `android-wrapper/`, `desktop-wrapper/`, `public/`, `scripts/`, `.github/workflows/`, `package.json`, `package-lock.json`  
**Note:** `node_modules` was not installed in this environment and `registry.npmjs.org` was unreachable (`EAI_AGAIN`), so runtime checks (`npm run verify:fast`, `vitest`, `npm audit`) did not execute. Dependency findings are derived from `package.json`, `package-lock.json`, `docs/THREAT_MODEL.md`, and `prompts/preflight/uni/reports/security-audit-deep.md`.

## PART 2 — FOR AI / DEVELOPERS

---

## 1. Bugs

1. **HiDPI photo cropping in JPEG fallback & DPR ceiling bypass (`src/storage/webImageOptimizer.ts`)**
   - `enforceCanvasDimensions` caps `safeDims` *before* `canvas.width` / `canvas.height` are multiplied by `dpr` (`getEffectiveCanvasDevicePixelRatio`), inflating WebP exports up to `dpr²` (4×–9×) past the preset ceiling and bypassing the area limit.
   - In the JPEG fallback (`renderToMainThreadCanvasDataUrl`), `jpegCanvas` is sized to `safeDims.width × safeDims.height`, while `canvas` is `dpr`-scaled, and `jCtx.drawImage(canvas, 0, 0)` is called without destination dimensions — cropping out everything except the top-left `1/dpr` fraction of the photo on `dpr > 1` displays when WebP encoding falls back to JPEG.

2. **Multi-tab race & monotonicity regression (`src/storage/localSyncChannels.ts`)**
   - `LOGICAL_COUNTER_LOCK_NAME` is declared and never used; concurrent tabs reading/incrementing `LOGICAL_COUNTER_LS_KEY` in `localStorage` can issue duplicate `logical_counter` values.
   - If a prior call fell back to `Date.now()` when `localStorage` failed (raising `lastIssuedLogicalCounter`), a later successful write persists `candidate` (`curr + 1`) instead of `next`, allowing the counter to step backwards after a reload.

3. **LAN WebRTC chunk reassembly edge cases (`src/engine/storage/lanWebRtcTransport.ts`)**
   - `frame.index` and `frame.total` are checked with `typeof ... === 'number'` without `Number.isInteger(...)`; a non-integer `frame.index` writes an object property on `bucket.parts`, increments `received`, and is omitted by `bucket.parts.join('')`.
   - `incomingChunkMap` has no cap or expiry for incomplete `transferId`s, and `sendMessage` can split payloads >32 MB into `total > 2048` chunks that the receiver silently drops (`frame.total <= 2048`).

4. **Desktop Tauri print window lifecycle & main-window cleanup (`src/components/PrintPreviewModal.tsx`, `public/desktop-print.js`)**
   - When `hasNativeBridge` is true (Desktop Tauri), `PrintPreviewModal.handlePrint` mounts `#workspace-print-stage`, overwrites `document.title`, launches a separate Tauri `print-*` window, and leaves `cleanup()` waiting on the 120-second `printSafetyTimerRef` timeout instead of cleaning up immediately on dispatch.
   - In `public/desktop-print.js`, `finally { closeWindow(label); }` runs immediately after `window.print()`, which closes the print window ~150 ms later if WebView2 returns from `window.print()` before `afterprint` fires.

5. **Android print WebView missing `shouldInterceptRequest` (`android-wrapper/app/src/main/java/org/askkim/pedigree/wrapper/PrintBridge.kt`)**
   - `printWv.loadDataWithBaseURL("https://${BuildConfig.ASSET_HOST}/", ...)` uses `appassets.androidplatform.net` as its base URL, but `printWv.webViewClient` does not override `shouldInterceptRequest` with `WebViewAssetLoader`. Relative asset references (`/fonts/...`, `/icon.svg`) will hit the network instead of bundled APK assets.

6. **OCR fails on non-SIMD browsers (`src/storage/ocrEngineAssets.ts`)**
   - Only `tesseract-core-simd-lstm.wasm.js` is bundled under `public/ocr/` and hardcoded in `OCR_ENGINE_PATHS`; older engines without WASM SIMD (such as Safari < 16.4, which `src/utils/es2018Shims.ts` still targets) have no non-SIMD fallback.

7. **IndexedDB database write skips `/tmp` quota purge (`src/storage/databaseStore.ts`)**
   - `writeDatabaseBytesNow` calls `idbSet(IDB_PRIMARY_KEY, bytes)` without an `onPurgeTemp` callback, unlike `webSqliteAdapter.ts` (`purgePrimaryQuotaCaches`), so `QuotaExceededError` on the IndexedDB lane no longer purges OPFS `/tmp` before retrying.

---

## 2. Outdated / Obsolete / Dead Code

- **Obsolete Firebase stubs & host checks:** `initGoogleCalendarAuth` and `signInGoogleCalendar` in `src/utils/googleCalendarClient.ts` (re-exported by `src/app/pedigreeCalendarClient.ts`) exist only to throw `"Firebase removed"`, and `ExternalNavigationBridge.isOAuthUri` in `android-wrapper/app/src/main/java/org/askkim/pedigree/wrapper/ExternalNavigationBridge.kt` still checks `*.firebaseapp.com/__/auth` and `*.web.app/__/auth`.
- **Deprecated Web API fallback:** `copyTextWithFallback` in `src/utils/webFileActions.ts` retains `document.execCommand('copy')` as a legacy fallback behind `navigator.clipboard.writeText`.
- **Unused / compatibility code:** `LOGICAL_COUNTER_LOCK_NAME` (`src/storage/localSyncChannels.ts`) is unused; `src/domain/importers/universalPedigreeImporter.ts` and `src/domain/importers/pdfScanExtractor.ts` are Alpha 2 re-export shims kept for tests; `src/features/backup-vault/portableVault.ts` has no active UI caller; and root `old/`, `import/`, and `export/` are placeholder directories.
- **Older transitive packages in `package-lock.json`:** `tesseract.js@7.0.0` still pulls unmaintained `node-fetch@2.7.0` as a prod dependency, and `jake@10.9.4` → `filelist@1.0.6` pins nested `minimatch@5.1.9` and `brace-expansion@2.1.8` alongside root `minimatch@11.0.10` (`@babel/*` also pins `semver@6.3.2`).

---

## 3. Reported & Potential Vulnerable Code

1. **Print stage sanitizer bypass via `/` separator & entity-encoded URLs (`src/features/document-export/printStagePresenters.ts`, `src/components/PrintPreviewModal.tsx`)**
   - `PRINT_STAGE_INLINE_HANDLER_RE` requires `\s+` before `on[a-z0-9_-]+=`, and `PRINT_STAGE_DANGEROUS_NAVIGATION_ATTR_RE` requires `\s+` and does not decode HTML entities (`jav&#x09;ascript:`). Payloads like `<img/onerror=...>` pass `sanitizePrintStageHtml` untouched and enter `stageEl.innerHTML` *before* the DOM attribute scrub runs.
   - Production `dist/` CSP (`scripts/vite-plugin-csp.ts`) blocks inline event handlers via `script-src 'self' <hashes>`, but dev builds (`npm run dev`, no CSP) or CSP-less contexts remain exposed; `isUnsafePrintStageUrlAttribute` is also exported but only used in the post-`innerHTML` DOM loop, not in `stripPrintStageMarkup`.

2. **Unescaped `<title>` HTML injection in three document exporters (`src/domain/stockSheetPrint.ts`, `src/domain/breedingTickSheetPrint.ts`, `src/domain/taskListPrint.ts`)**
   - All three interpolate unescaped `speciesName` and `workspaceName` directly into `renderHtmlDocument({ title })` (`<title>${title}</title>`). Exporting and opening a saved `.htm` file whose workspace/species name contains `</title><script>` or `</title><img/onerror=...>` executes in the local file context.
   - On Tauri desktop, `public/desktop-print.js` also sets `root.innerHTML = data.html` without calling `sanitizePrintStageHtml` (mitigated by Tauri's CSP in `desktop-wrapper/src-tauri/tauri.conf.json`).

3. **Unpinned third-party WebView2 download & partial Authenticode check in Windows CI (`.github/workflows/build-windows-installer.yml`)**
   - Downloads `https://github.com/ciderapp/WebView2-Archives/releases/latest/download/x64.cab` (a mutable `/latest/` third-party release with no pinned version or SHA-256 hash) and checks `Get-AuthenticodeSignature` only on `msedgewebview2.exe`, leaving extracted DLLs unverified against tampering/sideloading.

4. **ZIP-bomb memory allocation before actual size verification & manifest amplification (`src/engine/primitives/sanitization.ts`, `src/domain/backupArchive.ts`)**
   - `safeUnzipArchive` checks `file.originalSize` (an untrusted ZIP header field) in `unzipSync`'s `filter`, and only checks `actualTotalBytes` *after* `unzipSync` finishes decompressing all entries into memory; a spoofed header size can still cause unbounded RAM allocation before rejection (needs streaming `Unzip` to abort mid-stream).
   - `parseBackupArchiveInput` iterates `photos/manifest.json` without a row cap, allowing repeated references to a single ZIP entry to amplify memory usage.

5. **Tauri external URL & workflow archive edge cases (`desktop-wrapper/src-tauri/src/lib.rs`, `.github/workflows/unzip.yml`)**
   - `bridge_open_external` permits any `https://` or `mailto:` URL without control-character filtering or domain allowlisting.
   - `.github/workflows/unzip.yml` validates against `/` and `..` in archive entry names, but does not block symlinks or backslashes (`\`) inside uploaded archives before `unzip`.

6. **Previously reported open items tracked in `docs/THREAT_MODEL.md` & `prompts/preflight/uni/reports/security-audit-deep.md`**
   - **A3-5:** 6 open CodeQL alerts (documented as dismissal-class waiting on owner `security_events` write action), `allowed_actions: all` / `sha_pinning_required: false`, and `deriveP2pPairingSas` (`src/domain/p2pSyncProtocol.ts`) remaining an advisory visual check without a blocking confirmation step or token expiry.
   - **Home repo (`AskKim/Pedigree`):** 3 open Dependabot alerts (`cross-spawn` critical `<7.1.0`, `minimatch` `GHSA-g3hv-75wg-m249` & `GHSA-c859-jr93-m5j4`) and 1 open secret-scanning alert for a historical leaked `google_api_key` in git commit `b52a5fe` (cloud project marked for deletion, pending 2027-01-09 recheck).
