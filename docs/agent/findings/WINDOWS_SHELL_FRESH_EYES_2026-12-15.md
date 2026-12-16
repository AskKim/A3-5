SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Windows shell fresh-eyes audit, 2026-12-15

**Last-Edited Timestamp:** 2026-12-15

## PART 1 — FOR HUMANS

Two read-only reads of the Windows installer handoff on `main`, made the same evening and
independently: Bea at 20:22 Central and Bo at 21:20 Central. Nothing was run and no code was
changed. Both found the same two serious holes: sign-in cannot complete in the shell and takes the
window with it, and the print window starts the whole app a second time.

The work order behind the shell is being rebuilt from this page:
`docs/plans/workorder-windows-installer.yaml`. Every finding is a row there.

## PART 2 — FOR AI / DEVELOPERS

### What looks right

- Redirect URI resolution in `src/utils/googleCalendarClient.ts` and `src/storage/cloudAppFolderSync.ts`
  picks the desktop loopback URI only in `desktop-tauri`, after validating it; the browser keeps
  origin + pathname.
- Install prompts are hidden only in the shell (`PwaInstallBanner.tsx`, `PWAInstallButton.tsx`,
  `BackupInstallShortcutsSection.tsx`).
- Reminders use the Tauri v2 notification plugin with the right invoke shape, and
  `notification:default` is in `capabilities/default.json`.
- The four invoke argument names are camelCase on the JS side and snake_case on the Rust side; Tauri
  v2 maps them. Single-instance is registered first; external URLs are limited to `https:` and
  `mailto:`; writes are temp plus rename.
- `initPwaUpdater` returns before `registerSW` in the shell (`pwaUpdateManager.ts:414`).
- The workflow builds the PWA at `--base=/`, `frontendDist: ../../dist` points at `dist/`, three
  artifacts upload, nothing publishes.

### Findings, worst first

1. **HIGH — desktop sign-in cannot complete and it takes the app window with it.** App side:
   `googleCalendarClient.ts:483` and `cloudAppFolderSync.ts:720` both call
   `window.location.assign(authUrl)`, so the main webview itself goes to Google. Google then sends
   that window to `http://127.0.0.1:45871/oauth/callback`. Shell side: nothing listens on the port
   and there is no route to hand a code and state back into the app; the Android wrapper has
   `OAUTH_RESULT` and `nativeOAuth.ts`, the desktop side has no equivalent. Result: the keeper lands
   on a refused-connection page in the app window and the app is gone until reopened. Google
   Calendar, Google Drive folder and Microsoft/OneDrive folder sign-in all stop. Fix shape: open the
   system browser, a shell listener on the loopback port that captures code and state, and a result
   pushed into the main webview (event or command, state checked against the pending record); or a
   redirect that lands on a page the shell serves. Kim registering the URI is needed and is not
   enough. Microsoft/OneDrive shares the URI. A fixed port clashes if another program holds it.
2. **HIGH — the print window boots the whole app.** `desktop-wrapper/src-tauri/src/lib.rs`
   `bridge_print_document` opens `WebviewWindowBuilder` with `WebviewUrl::App("index.html")`, then
   `eval` replaces the document after page load. That second webview runs the whole PWA in the same
   origin storage as the main window (SQLite WASM on OPFS, IndexedDB), so a print can hit the
   one-owner database lock or a recovery screen, and it flashes the full app before printing. Print
   windows are never closed after printing, and the command returns `true` before the print dialog
   opens. Fix: a small static print page in `dist/` that never starts the app; close the window
   after printing; return an honest result. The Phase 2 multi-window row already says two windows
   must be proven against one database: Phase 1 already opens a second window.
3. **MEDIUM — Save dialog cancel reads as a failed save.** `bridge_export_binary` returns
   `{ "ok": false, "error": "Save dialog canceled" }` and the adapter maps any `ok:false` to an error
   result. In a browser, cancel is not observable and shows nothing.
4. **MEDIUM — file names and storage keys on Windows.** `safe_file_name` strips only `/`, `\` and
   NUL. `safe_storage_key` rejects `/`, `\`, `..` and control characters, and allows `:`, reserved
   device names (CON, NUL, COM1) and a trailing dot or space. Windows refuses `: * ? " < > |`, a
   trailing dot or space, and device names. Measure the names the app really passes first.
5. **MEDIUM — no CSP, and the global Tauri API is exposed.** `tauri.conf.json` sets
   `"security": { "csp": null }` with `"withGlobalTauri": true`; the web build has a CSP. Any script
   in the window can call the bridge commands. Add a CSP with the print fix; drop the global API if
   nothing needs it.
6. **MEDIUM — version and workflow drift.** `Cargo.toml` says `0.1.0` while `tauri.conf.json`,
   `package.json` and `version.json` say `0.1.0-alpha.3`; the WiX version `0.1.0.3` is pinned by
   hand. The workflow builds without running checks first, sets `TAURI_DIR` unused, adds no checksum
   to the artifacts, and the installer is unsigned so Windows warns.
7. **LOW — print window label.** `print-<millis>`: two prints in the same millisecond close the
   earlier window. Check whether the window-state plugin records each `print-*` label and add a skip
   rule if it does.
8. **LOW — checks to make.** Whether the built `dist/index.html` gets a service-worker registration
   script (`vite-plugin-pwa` `injectRegister` default `auto`). Whether the shell's Check for update
   button and any update notice offer an update the shell cannot install before Phase 3.
   `bridge_storage_op` writes `data` as text even when the adapter base64-encoded a Uint8Array; the
   storage bridge is dormant (`requiresIosStorageBridge`), but the Tauri adapter advertises it.
9. **NEEDS A WINDOWS RUN — nothing measured yet.** Nobody has opened the built shell on Windows.
   Open rows: the four bridge commands and Back, A4 print on a real preview, `showDirectoryPicker`
   in WebView2, OCR same-origin assets, camera `getUserMedia`, Back/Forward.

### What was read

`desktop-wrapper/` (all files), `.github/workflows/build-windows-installer.yml`, the app-side files
named above, `docs/plans/workorder-windows-installer.yaml`, `docs/plans/claims/workorder-windows-installer.json`,
`docs/agent/state/windows-installer-phase-1-2026-12-15.md`, `docs/agent/state/windows-installer-build-2026-12-15.md`,
on `origin/main` `95093e723` (Bo) and `bc1ddba4d` plus later commits (Bea).

### Where the old order failed

The work order recorded "system-browser loopback OAuth" as a decision and marked the redirect-URI
row done, but it gave no row to build the listener or the hand-back, so the work was never asked for.
Its Phase 1 rows read as done except those waiting on a Windows run. Phase 2 and Phase 3 hold only
new features; none of the findings above appears there except the Phase 2 multi-window warning,
which Phase 1's print window already breaks.
