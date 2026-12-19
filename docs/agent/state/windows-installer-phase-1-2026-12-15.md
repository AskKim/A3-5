# Windows installer — Phase 1 state page

**Last-Edited Timestamp:** 2026-12-19

## PART 1 — FOR HUMANS

The Windows shell work is partly done. The app-side changes (OAuth loopback redirect, install prompts hidden in the shell, shell notifications, service worker skipped in the shell) are tested and ready. The Tauri v2 shell files and the manual Windows build workflow were built by run 49501968556 on main 4ded958a8 (see windows-installer-build-2026-12-15.md); the next keeper rebuild dispatch run 50442297392 failed before building on an empty `TAURI_CONFIG`, fixed in `38fb9c204` (see windows-installer-empty-tauri-config-2026-12-19.md), so the shell has still not been run or measured on Windows. The A4 printing measurement is still open; the shell opens a visible print window with the system print dialog and the limit is written in `desktop-wrapper/README.md`. Kim must add the loopback redirect URI `http://127.0.0.1:45871/oauth/callback` to the existing Google OAuth client; sign-in stays untested until she does. The work order was rebuilt on 2026-12-15 (see docs/agent/findings/WINDOWS_SHELL_FRESH_EYES_2026-12-15.md): registering the URI is necessary and not enough, because the row that builds the system-browser launch, the loopback listener and the hand-back was missing and is now in the order.

## PART 2 — FOR AI / DEVELOPERS

### Chat and plan

- Chat: `c01fb0a` (`01fb0ad7-4d89-4e1e-b0f1-330e249c447a`, continuing `6b38ffd1b0270708fe55e783`)
- Plan: `docs/plans/workorder-windows-installer.yaml` — PHASE 1 only. Phases 2 and 3 are not started; they wait on Kim's word.

### What is done

- **Decision row (DONE):** `2026-12-15-tauri-v2-windows-shell-option-a-storage-loopback-oauth` added to `docs/decisions/decisions.json` for Tauri v2 over Electron, Option A storage (SQLite WASM + OPFS in WebView2) and system-browser loopback OAuth.
- **OAuth redirect providers (DONE):** `src/utils/googleCalendarClient.ts` and `src/storage/cloudAppFolderSync.ts` each resolve one redirect URI. In desktop-tauri they read the injected loopback URI `http://127.0.0.1:45871/oauth/callback`; non-loopback values are rejected and a browser build keeps `origin + pathname`. No second OAuth client, no new secret. Tests: `googleCalendarOAuth.test.ts` and `cloudAppFolderSync.test.ts`.
- **Install prompts hidden in the shell (DONE):** `PwaInstallBanner.tsx`, `PWAInstallButton.tsx` and `BackupInstallShortcutsSection.tsx` hide only when `isDesktopTauriShell()` is true; the browser renders unchanged. Tests: `desktopTauriInstallPrompts.render.test.tsx` plus the existing install suites.
- **Shell reminders (DONE):** `src/storage/reminderScheduler.ts` uses the Tauri notification plugin (`plugin:notification|is_permission_granted`, `request_permission`, `notify`) in desktop-tauri, and keeps the browser `Notification` + service worker path and the `unsupported` fallback. Tests: `reminderScheduler.test.ts`.
- **Service worker decision in code (partial):** `initPwaUpdater` skips `registerSW` in desktop-tauri; `src/main.tsx` was not touched. Test in `pwaUpdateRemainder.test.ts`.
- **Tauri v2 scaffold and bridge commands (built by run 49501968556; runtime unmeasured):** `desktop-wrapper/src-tauri/` has `Cargo.toml`, `build.rs`, `tauri.conf.json`, capabilities, icons, `src/main.rs` and `src/lib.rs` with one window, single-instance, window-state, tray, NSIS/MSI targets, the five Phase 1 bridge commands (`bridge_export_binary`, `bridge_print_document`, `bridge_storage_op`, `bridge_open_external`, `bridge_oauth_start`) and both events (`app://back-press`, `app://oauth-callback`); 16 commands in the contract after the sandbox and updater rows (recounted 2026-12-19). `desktop-wrapper/BRIDGE_CONTRACT.md` names both events; `desktopBridgeAdapter.ts` subscribes to them.
- **Printing fallback and keeper note (written, unmeasured):** `bridge_print_document` opens a visible A4 print window and calls the Windows system print dialog; `desktop-wrapper/README.md` states the limit and that silent printing / "all print previews" are not claimed.
- **Windows workflow (built by run 49501968556; later rebuild failed before build):** `.github/workflows/build-windows-installer.yml` is manual `workflow_dispatch` on `windows-latest`, uploads NSIS `.exe`, `.msi` and portable zip, and never publishes. `.github/structure.txt` names it; `.gitignore` ignores `desktop-wrapper/src-tauri/target/`, `gen/`, and `webview2-fixed-runtime/`. `actionlint` 1.7.7 and `verify:structure` pass. Run 49501968556 uploaded all three artifacts; the next keeper dispatch run 50442297392 failed before building on an empty `TAURI_CONFIG`, fixed in `38fb9c204` (2026-12-19).
- **Bundled Fixed Version WebView2 (`WIN-WEBVIEW2-FIXED-1`, 2026-12-17):** After Kim's initial Windows 11 run of the exe and portable failed without a bundled WebView2, `desktop-wrapper/src-tauri/tauri.conf.json` now sets `bundle.windows.webviewInstallMode` to `{ "type": "fixedRuntime", "path": "./webview2-fixed-runtime" }`. Both `build-windows-installer.yml` and `build-windows-admin-test.yml` download the x64 Fixed Version WebView2 `.cab` in CI, verify `msedgewebview2.exe`'s Microsoft Authenticode signature, extract it into `desktop-wrapper/src-tauri/webview2-fixed-runtime` for NSIS/MSI bundling, and copy it alongside `pedigree-desktop.exe` in the portable zip.
- **Per-person sandboxes, portable USB layout, and admin-test isolation (`WIN-SANDBOXES-1`, 2026-12-17):** `desktop-wrapper/src-tauri/src/sandboxes.rs` + `lib.rs` scope every sandbox to its own `WebView2` `data_directory` (`<exe_dir>/sandboxes/<id>/` when `portable.marker` is beside the exe, `<app_local_data_dir>/sandboxes/<id>/` when installed). Legacy `%LOCALAPPDATA%\org.askkim.pedigree\EBWebView` is copied non-destructively into the first sandbox on first keeper run and left in place. Admin-test uses `tauri.admin-test.conf.json` (`The Free Pedigree Project (Admin Test)`, `org.askkim.pedigree.admintest`). Launch chooser (`public/desktop-sandbox-chooser.html`) and Settings UI (`src/components/settings-sync/DesktopSandboxSection.tsx`) let users create, switch, rename, toggle ask-on-launch, and delete (asks first + offers `.zip` backup).

### In flight / open rows

- Plan row 14 (real Windows run) is still `[TODO]`: the shell was built by run 49501968556 on main 4ded958a8, but no Windows machine opened it; the next keeper dispatch run 50442297392 failed before the build on an empty `TAURI_CONFIG`, fixed in `38fb9c204`, and the next dispatch confirms the build.
- Waits on that run: the five Phase 1 bridge commands and both events; `bridge_print_document` at A4; `showDirectoryPicker` in WebView2; OCR assets, camera `getUserMedia` and Back/Forward; reload-after-update proof.
- Plan row 15/OWNER: Kim must add `http://127.0.0.1:45871/oauth/callback` to the existing Google Cloud OAuth client. Google sign-in stays untested until she does.

### What waits on whom

- **Kim:** register the loopback redirect URI on the existing Google OAuth client; say the word before Phase 2 or Phase 3 starts.
- **A Windows run:** dispatch `build-windows-installer.yml`, open the built shell and record the A4 print measurement, `showDirectoryPicker` answer, OCR/camera/Back/Forward results.

### Files touched

- `desktop-wrapper/src-tauri/` (`Cargo.toml`, `build.rs`, `tauri.conf.json`, `capabilities/default.json`, `src/main.rs`, `src/lib.rs`, `icons/`)
- `desktop-wrapper/BRIDGE_CONTRACT.md`, `desktop-wrapper/README.md`
- `.github/workflows/build-windows-installer.yml`, `.github/structure.txt`, `.gitignore`
- `docs/decisions/decisions.json`, `docs/plans/workorder-windows-installer.yaml`, `docs/plans/claims/workorder-windows-installer.json`
- `src/engine/bridge/desktopBridgeAdapter.ts`
- `src/storage/pwaUpdateManager.ts`, `src/storage/reminderScheduler.ts`, `src/storage/cloudAppFolderSync.ts`
- `src/utils/googleCalendarClient.ts`
- `src/components/PwaInstallBanner.tsx`, `src/components/PWAInstallButton.tsx`, `src/components/settings-sync/BackupInstallShortcutsSection.tsx`
- Tests: `src/engine/__tests__/decoupledContracts.test.ts`, `src/storage/__tests__/pwaUpdateRemainder.test.ts`, `src/storage/__tests__/reminderScheduler.test.ts`, `src/storage/__tests__/cloudAppFolderSync.test.ts`, `src/utils/__tests__/googleCalendarOAuth.test.ts`, `src/components/__tests__/desktopTauriInstallPrompts.render.test.tsx`

### Next exact step

On Windows: dispatch `build-windows-installer.yml`, download and open the shell, then measure `bridge_print_document` on one real pedigree/certificate/task-list print preview at A4 and write the result into row 4 before any row claims all print previews. Record the `showDirectoryPicker`, OCR, camera and Back/Forward results for rows 7 and 10.
