<!-- SPDX-FileCopyrightText: 2024-2026 AskKim -->
<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->
# Platform Audit | 2026-12-25T08:49:00Z | freebuff | scorecard-job4-sweep-2026-12-25@8565af041
SCORE: 80
HOST: Chromium (Playwright headless shell 1255) | build 8136746 bytes (carried 2026-12-24T20:31Z at 6344e6f86; not rebuilt this run) | port ephemeral loopback (browser-harness serveDist)
MATRIX: full=opfs no-opfs=indexeddb no-bridge=ok (carried 2026-12-24T20:31Z; not re-driven at 8565af041)
UPDATE: 0 tags -> 8565af041 | controller=UNVERIFIED caches=UNVERIFIED stale=UNVERIFIED
NATIVE: back=modals-priority-10/5-then-route-0-LIFO print=fallback ios-routing=missing (contracts only, no Swift host)

## Verdict

FLAG (flagged=2 unresolved=2). Static checks re-run at `8565af041` (2026-12-25; 46 Phase-A scope files changed since `10e732051`, none under `android-wrapper/`, `apple-wrapper/`, `ios-wrapper/`, `index.html` or `manifest*`; `package.json` changed only to exact dependency pins, with no platform effect): `android-wrapper/app/src/main/java/org/askkim/pedigree/wrapper/MainActivity.kt:458-473` still rejects `addJavascriptInterface` and registers origin-locked `window.pedigreeNative`; `apple-wrapper/`/`ios-wrapper/` remain contract documents only; `git tag -l` shows only local `main` and remote has 0 tags. The three capability paths and print fallback rows were driven on the previous `6344e6f86` build and are carried, not re-driven in this agent (no build/browser). At the carried 2026-12-24T20:31Z build (8,136,746 bytes; engine `@askkim/offline-pwa-engine` 0.1.0-alpha.4): full browser selected OPFS (`/db/pedigree_master.sqlite`, `/db/lane-epoch.json` and `/backups` written in OPFS), OPFS-absent selected IndexedDB (`navigator.storage.getDirectory` removed before boot; no OPFS entries, `pedigree_local_db` in IndexedDB), and bridge-absent kept the browser path intact with no `window.pedigreeNative` / `window.AndroidBridge`. In all three paths Getting Started finished, a rabbit named `Platform Probe` with a 1x1 PNG photo saved and survived a reload, and `Timestamped Full Backup (.JSON)` produced a Blob download (8,373 bytes). Zero page errors, zero console errors and zero off-origin requests in each path. Two HIGH rows remain unverified: no release tag exists in this checkout, so an installed-client upgrade from a previous release could not be driven; and no Apple `WKWebView` host exists in this tree (only `apple-wrapper/` / `ios-wrapper/` contract documents), so native SQLite routing cannot be proven. Both are `UNVERIFIED`, never a pass.

## Inventory

**Host and build (carried from the 2026-12-24T20:31Z build at `6344e6f86`; not rebuilt at `8565af041`).** `npm run build` exit 0 then (precache 122 entries, 4645.04 KiB); `dist/` 8,136,746 bytes (185 files). Served from a loopback HTTP server (`scripts/browser-harness.ts` `serveDist`) with headless Chromium via Playwright, rootless browser libraries from `~/.local/pw-libs`, viewport 1280x900, service workers blocked in these probes. The served build was copied to a scratch folder before probing; the probe wrote nothing in the tree.

**Capability matrix (carried from the `6344e6f86` build; not re-driven at `8565af041`).** `full engine=opfs export=blob errors=0`; `no-opfs engine=indexeddb export=blob errors=0`; `no-bridge engine=opfs export=blob errors=0` (`navigator.share` absent in desktop Chromium; export used the Blob download route; photo staged as `Staged 1 photo`, and the rabbit plus photo survived reload on all three). `window.AndroidBridge` and `window.pedigreeNative` were undefined on the browser paths. After Getting Started finished, the app landed on the Home (`All Species`) screen in all three paths.

**Installed-client upgrade.** `git tag -l` in this checkout lists only a local tag `main`, and `git ls-remote --tags origin` lists no tags, so there is no previous released revision to install and move forward from: `controller=UNVERIFIED caches=UNVERIFIED stale=UNVERIFIED`. `npm run check:worker-update` was not re-attempted this run; the 16:51Z attempt failed while building its second copy in `/tmp/worker-update-*` (ENOENT `dist/hidden-omitted.json`). That is a tool-environment failure, not a pass and not a product failure.

**Native shell, static read.** `MainActivity.kt` still rejects `addJavascriptInterface` (only comments at lines 61 and 458) and registers one origin-locked `window.pedigreeNative` listener via `WebViewCompat.addWebMessageListener` (`MainActivity.kt:459-473`), checking `isMainFrame && sourceOrigin == activeOrigin`. Six bridges are wired: `FileAndExportBridge`, `PrintBridge`, `ExternalNavigationBridge`, `ReminderScheduleBridge`, `IncomingFileBridge`, `BackNavigationBridge`. Back order (`src/App.tsx:252-303`, `src/hooks/useWorkspaceStore.ts:660`, `src/native/pedigreeBridge.ts:361-405`): app-level modals at priority 10 (LIFO), dialog fallback at priority 5 (Escape route), then route unwind at priority 0; highest priority runs first and equal priority runs LIFO; `BackNavigationBridge.kt:26-31` sends `NATIVE_BACK`, waits 250 ms, and falls back to WebView history / exit toast.

**Print and fallback.** Browser export fell back to a Blob download (8,373-byte JSON) on all three paths; `PrintBridge.kt` renders an offscreen JavaScript-disabled WebView and hands it to Android `PrintManager`. Native print text was not driven on a device.

**iOS / WebKit routing.** `ios-wrapper/` is a placeholder and `apple-wrapper/` holds `BRIDGE_CONTRACT.md`, `README.md` and `WKWebViewSQLiteContract.md` only; no Swift `WKWebView` host or native SQLite routing code exists in this tree, so AGENTS §4.2 cannot be confirmed on this VM and is recorded `missing (contracts only)`.

## Unresolved

- **[HIGH] Installed-client upgrade unverified** — 0 release tags in this checkout and on the remote, so no previous released build exists to install and update; `check:worker-update` could not build its second copy here. Owner action: fetch a tagged release into a worktree (or run on a device holding the last build) and re-run §4.
- **[HIGH] iOS/WebKit native SQLite routing unverified** — `apple-wrapper/` and `ios-wrapper/` are contract documents only; no Swift host ships in this tree to show the mandatory native SQLite route. Owner action: ship or point to the Apple host implementation and run its routing row before an Apple release.
- **[INFO] Native vault encryption/restore round trip UNVERIFIED (HUM-3)** — owner device check; not claimed here.
- **[INFO] TalkBack / focus pass inside the WebView UNVERIFIED (HUM-3)** — needs a person on a device.
- **[INFO] On-device native print output and back-button behavior UNVERIFIED (HUM-3)** — static code read only; no emulator or device here.

## Files Changed

`prompts/preflight/uni/reports/platform-audit.md` (this report). No source, wrapper, asset, gate or config edit.

SEVERITY: crit=0 high=2 med=0 low=0 info=3
