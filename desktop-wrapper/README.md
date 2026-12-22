# Desktop Wrapper Architecture (Windows, macOS & Linux)

> **Status:** Separate desktop wrapper. The Windows shell is implemented under `desktop-wrapper/src-tauri/`; it is not part of `android-wrapper/`, and no engine or app file imports this folder's source.

## Plain-English Overview
The Desktop Wrapper is an upcoming lightweight desktop application installer for Windows PCs, Apple Mac computers, and Linux desktops. It allows users to install the web application as a regular computer program that appears in their Start Menu or Applications folder, runs completely offline, and doesn't require an active internet connection or browser window.

Just like the Android and Apple wrappers, the desktop wrapper does not replace or rewrite the React application. Instead, it acts as a thin native window frame that renders the React web app locally, unlocks direct printer connections for formatted documents, and allows instant file saves to standard computer folders without browser download prompts.

> **Keeper warning — the Windows installer is unsigned.** Windows SmartScreen shows "Windows protected your PC" and "Unknown publisher" when you open the downloaded `.exe` or `.msi`. Choose **More info**, then **Run anyway**. The workflow has no signing step, so this warning is expected until a code-signing certificate is bought and added.

---

## AI & Developer Technical Specifications

### 1. Upcoming Wrapper Purpose
- **Target Platforms:** Windows (`.exe` / `.msi`), macOS (`.dmg`), and Linux (`.AppImage` / `.deb`) — see [`INSTALLER_TARGETS.md`](./INSTALLER_TARGETS.md).
- **Packaging Technologies:** Lightweight desktop runtime (Tauri preferred for minimal bundle size and native webview; Electron fallback).
- **Core Functionality:** Local file system access, native file save/open dialogues, window state persistence, offline bundling of Vite assets, and high-resolution direct printing.

### 2. Shared TypeScript Storage Adapter Contracts
- **Bridge Abstraction:** Implemented by `@engine/bridge/desktopBridgeAdapter.ts`, sniffing `window.__TAURI_INTERNALS__` / `window.__TAURI__` or `window.electronAPI`.
- **Storage Interface:** Implements `IPlatformBridge` and integrates with `@engine/storage/nativeBridgeStorageAdapter.ts` for desktop SQLite or local filesystem persistence when running outside standard browser sandboxes.
- **IPC Contract:** Defined in [`BRIDGE_CONTRACT.md`](./BRIDGE_CONTRACT.md):
  - `exportBinary`: Native OS save/share dialog delegating to desktop file system APIs.
  - `printDocument`: Silent or system-dialog print spooling using the host window manager.
  - `openExternal`: System default browser launch via OS desktop shell service (`https:` / `mailto:` only).
  - `onBackPressed`: Optional desktop back-navigation hook dispatched through `PlatformBridge.dispatchBackPress()`.

### 3. Windows shell (Phase 1)

- **Served app:** the shell serves `dist/` built with `npm run build -- --base=/`. `dist/` is embedded at build time, so launch needs no dev server and no network fetch.
- **Security policy:** `tauri.conf.json` sets a Content-Security-Policy for the WebView2 origin (same sources as the web build plus the local Tauri IPC origins). `withGlobalTauri` stays on only for the tray **Back** event listener (`window.__TAURI__.event.listen`); moving that hook to `__TAURI_INTERNALS__` was measured at about 650 B more in the boot chunk, and the boot closure is at its fixed ceiling.
- **One version source:** `tauri.conf.json` reads its version from `../../package.json`; `Cargo.toml` and the hand-pinned WiX MSI version (`0.1.0-alpha.4` → `0.1.0.4`) are checked against it by `npm run verify:versions`.
- **Bridge commands and events:** `bridge_export_binary`, `bridge_print_document`, `bridge_storage_op`, `bridge_open_external`, `bridge_oauth_start`, the tray **Back** event (`app://back-press`) and the loopback OAuth result event (`app://oauth-callback`). See [`BRIDGE_CONTRACT.md`](./BRIDGE_CONTRACT.md).
- **OAuth configuration and sign-in:** the shell injects one loopback redirect URI, `http://127.0.0.1:45871/oauth/callback`. The owner must add that exact URI to the existing Google Cloud OAuth client before Google sign-in can return to the Windows app. In the shell, sign-in opens in the system browser (`bridge_oauth_start`), never in the main webview. A Rust listener on `127.0.0.1:45871` captures `code` and `state`, writes a small plain HTML page for the browser, closes after one callback (or after 300 seconds with no callback), and emits `app://oauth-callback` to the main window. The app checks `state` against its pending record and finishes the existing PKCE token exchange for Google Calendar, Google Drive and OneDrive. A busy port, a cancelled sign-in or a failed exchange shows an honest error and leaves the app usable. The app uses one redirect-URI provider per client file; a browser build still uses its own page URI.
- **Storage:** Option A stays in place — SQLite WASM + OPFS in WebView2.
- **Installer targets:** NSIS `.exe`, `.msi` and a portable zip, built by the manual `build-windows-installer.yml` caller of the shared `reusable-windows-installer.yml` workflow. It uploads artifacts and never publishes. All three targets bundle the x64 Fixed Version WebView2 Runtime (`./webview2-fixed-runtime`, verified with Microsoft Authenticode in CI) so the installers and portable zip run offline without a pre-installed system WebView2.
- **Admin-test debug build (test-only):** the manual `build-windows-admin-test.yml` caller uses the same shared `reusable-windows-installer.yml` workflow with its admin-test config (`src-tauri/tauri.admin-test.conf.json`) and `dev-pages-repo: AskKim/A3-5`, so Admin is always on and the build is `noindex` and for testing only. It is `workflow_dispatch` only, never publishes a release, tag or deploy, and uploads distinct artifacts (`windows-admin-test-installer`, `windows-admin-test-msi`, `windows-admin-test-portable`). The keeper caller never sets `DEV_PAGES_REPO`, and every keeper/live build keeps Admin hidden. The Admin Installer builds page reads only `build-windows-installer.yml`, so it ignores this test build.

### Windows extras (Phase 2 first group)

- **Start minimized:** a Settings checkbox (`bridge_sandbox_set_start_minimized`, saved as `startMinimized` in `sandboxes.json`, off by default). The main window is created hidden and the tray icon still opens it; opening a file or using the Jump List import task shows the window.
- **Jump List:** the taskbar and Start-menu Jump List has **Open Pedigree** and **Import Backup or Transfer File**. It uses `ICustomDestinationList` through the `windows` crate and registers for the running app identifier.
- **File associations:** the installer associates `.json` backup and transfer files with the app. A launched file is queued, shown in the window, and handed to the Import / Export hub. Only `.json`, `.zip`, `.sqlite`, `.sqlite3` and `.db` files under 150 MiB are accepted.
- **Drag-and-drop import:** a supported file dropped on the main window enters the same queue and opens the Import / Export hub. The browser build keeps its own launch-queue and share-target paths; the shell bridge only runs when a Tauri host exists.
- **Not proved on Linux:** the Jump List COM calls, the real Windows file-association handoff and a live drag-and-drop need a Windows run. Linux static checks and the pure-std Rust tests cover the argument and extension rules.

### Windows extras (Phase 2 second group)

- **Scheduled local backup:** off by default; a Settings checkbox (`bridge_sandbox_set_backup_schedule`, saved as `backupSchedule: "off" | "daily"`). The shell worker writes one zip of the active sandbox folder to `backups/` per UTC day.
- **On-exit local backup:** off by default (`bridge_sandbox_set_backup_on_exit`). When on, the window hides at once and the zip runs in a worker; the process exits when it finishes, so the close is never held. A failed backup writes a marker file, and the next launch shows a dismissible shell banner.
- **Open folders:** Settings has **Open Backups Folder** and **Open Logs Folder** (`bridge_shell_open_folder`), which create and open `<sandbox>/backups` or `<sandbox>/logs`.
- **Limit:** local backups are sandbox folder zips, not the JSON full-backup format; restore by unpacking while the app is closed. Live WebView2 file locks, a real exit zip and Windows Explorer opening the folder need a Windows run.

### Multi-window print preview (Phase 2 decision)

The shell keeps one full app window (`main`, single-instance). A print preview opens in the existing separate print window (`bridge_print_document` loads `desktop-print.html` and never starts the app or opens the database). That gives the keeper the herd list in one window and a preview in another while the store keeps one owner. A second full app window is **not offered** until two real app windows are proven against one database on Windows, because the store assumes one owner (SQLite WASM on OPFS and the Web Lock `pedigree_db_write_v1`). Decision: `2026-12-21-multi-window-print-preview-single-owner`.

### Windows extras (Phase 3 measurement rows)

- **LAN discovery:** the shell answers UDP discovery on port 45872 and `bridge_lan_discover_peers` broadcasts one request and returns the peers that reply. Not routed into the React local-sync screen yet; decision `2026-12-21-windows-lan-discovery-measurement` waits for a two-PC Windows measurement.
- **USB backup drive detection:** `bridge_usb_drives_list` returns removable Windows drives (root, label, free/total bytes). Not wired into a backup picker yet; decision `2026-12-21-windows-usb-backup-drive-measurement` waits for a real Windows insertion/removal run.
- **NSIS local-sync firewall rule:** `windows/hooks.nsh` adds the inbound rule for `pedigree-desktop.exe` on private and domain networks only, and removes it on uninstall; the Public profile is never allowed. Decision `2026-12-21-windows-nsis-local-sync-firewall-rule`.
- **Limit:** no Windows run measured the LAN reply timing, USB drive states or the installer firewall rule yet.

### Uninstalling on Windows

Uninstalling the Windows app removes the app, but it leaves the app's data folder in place. Your
records therefore stay on the PC and come back if you install the app again. To remove the records
before uninstalling, open Settings, scroll to the bottom and use the erase-everything box
(`Start over: erase everything in this browser`) to erase the app's data. Then uninstall the app.
The uninstaller itself does not delete app data.

The installed app keeps its data in `%LOCALAPPDATA%\org.askkim.pedigree\` (the WebView2 data lives
under `%LOCALAPPDATA%\org.askkim.pedigree\sandboxes\`). The admin-test build uses
`%LOCALAPPDATA%\org.askkim.pedigree.admintest\`. A portable copy keeps its data in
`sandboxes\` beside the `.exe`. To remove the data by hand, close the app and delete that folder.

### Printing on Windows — Phase 1 limit

WebView2 does not print a hidden document the way a browser tab does. `bridge_print_document` therefore opens a **visible print window** on the static page `desktop-print.html` from `dist/`, shows the document at A4 (portrait or landscape) and calls the Windows system print dialog from that window. The static page never starts the app, so a print never opens the PWA or its database a second time; it closes its own window after the dialog closes. `bridge_print_document` returns `{ ok, status }`: `status: "opened"` means the window opened and asked WebView2 to print, not that the keeper pressed Print. Silent background printing and "all print previews" are **not** claimed. The A4 measurement on one real print preview (pedigree, certificate or barn task list) is still open and must be recorded on a real Windows machine before the shell claims every print preview works.

### 4. In-app updates (WIN-SHELL-UPDATER-1)

- The shell runs the Tauri v2 updater plugin (`tauri-plugin-updater`). The minisign public key is embedded in `tauri.conf.json` (`plugins.updater.pubkey`), `requireSignedVersion: true` is set, and the endpoint is `https://github.com/AskKim/A3-5/releases/latest/download/latest.json`. The private signing key is never in the repository.
- On launch the app checks quietly through `bridge_update_check`. No update, a portable copy, offline or a failed check shows nothing and keeps the existing honest build text. An available signed update shows one line in the app with version, waiting state and an **Install Update & Restart** button.
- The install button and `bridge_update_apply` work only while the app is idle: no save in flight, no open dialog, no print job and no running import. The shell also checks print windows and native Save dialogs before and after the download. The installer verifies the signature and signed version before it runs; unsigned or tampered metadata is refused.
- Release signing commands, the `latest.json` shape and the real-Windows checklist are in [`UPDATER_RELEASE.md`](./UPDATER_RELEASE.md).

### 5. Zero-Domain-Logic Boundary Rules
- **Framework Separation:** Zero domain-specific references inside desktop wrapper scaffolding.
- **Strict IPC Decoupling:** Desktop host scripts handle only window management, IPC message routing, and file system bytes.
- **No Domain Duplication:** All business logic, calculations, and UI rendering remain strictly in the React PWA (`src/`).
