# Desktop Wrapper IPC & Preload Bridge Contract (Electron / Tauri)

> **Status:** Separate desktop wrapper contract stub. The reference desktop host lives in `desktop-wrapper/src-tauri/`; this file documents its IPC surface and is not part of the Android wrapper or imported by the engine or app.

Content-agnostic IPC contract implemented by `@engine/bridge/desktopBridgeAdapter.ts` and `@engine/bridge/platformBridge.ts` with zero `electron` or `@tauri-apps/*` dependencies in the core web bundle.

## 1. Electron Preload Surface (`window.electronAPI`)
Expose **only** via `contextBridge.exposeInMainWorld('electronAPI', ...)` with `contextIsolation: true`, `nodeIntegration: false`, and `sandbox: true`:

- `exportBinary({ filename, mimeType, mode, base64Data, byteLength }) -> Promise<boolean | PlatformExportResult>`
- `printDocument({ title, htmlContent, orientation }) -> Promise<boolean>`
- `invokeStorageBridge({ action, key, data, options }) -> Promise<NativeStorageBridgeResult>`
- `openExternal(url) -> Promise<boolean>` (allowlist `https:` and `mailto:` only)
- `onBackPressed(handler: () => void) -> () => void` (returns unsubscribe callback)

## 2. Tauri Command Surface (`window.__TAURI_INTERNALS__.invoke`)
Allowlisted Rust commands invoked via `invoke(cmd, args)`:
- `bridge_export_binary`
- `bridge_print_document`
- `bridge_update_check`
- `bridge_update_busy`
- `bridge_update_apply`
- `bridge_storage_op`
- `bridge_open_external`
- `bridge_oauth_start`
- `bridge_sandbox_state`
- `bridge_sandbox_create`
- `bridge_sandbox_switch`
- `bridge_sandbox_rename`
- `bridge_sandbox_delete`
- `bridge_sandbox_backup`
- `bridge_sandbox_set_ask_on_launch`
- `bridge_sandbox_set_start_minimized`
- `bridge_sandbox_set_backup_on_exit`
- `bridge_sandbox_set_backup_schedule`
- `bridge_sandbox_launch_main`
- `bridge_drain_open_files`
- `bridge_shell_open_folder`
- `bridge_take_shell_notices`
- `bridge_lan_discover_peers`
- `bridge_usb_drives_list`

The shell also emits four events to the `main` window: `app://back-press` (tray **Back** item),
`app://oauth-callback` (loopback sign-in result), `app://open-file-ready` (a file arrived from a
file association, a Jump List task or a window drop) and `app://navigate-route` (Jump List import). `desktopBridgeAdapter.ts` subscribes through
`window.__TAURI__.event.listen`. `withGlobalTauri` stays on for these hooks: moving them to
`__TAURI_INTERNALS__` (`plugin:event|listen`) was measured at about 650 B more in the boot chunk,
and the boot closure is at its fixed ceiling. No extra command name is added.

### Shell updater result shapes (WIN-SHELL-UPDATER-1)

The shell runs the Tauri v2 updater plugin with the minisign public key embedded in
`tauri.conf.json` (`plugins.updater.pubkey`) and `requireSignedVersion: true`. The endpoint is
`https://github.com/AskKim/A3-5/releases/latest/download/latest.json`. The private signing key is
never in the repository; release signing is described in [`UPDATER_RELEASE.md`](./UPDATER_RELEASE.md).

`bridge_update_check` checks once on launch, quietly:

- update waiting: `{ "ok": true, "status": "available", "signed": true, "version": "0.1.0-alpha.4", "notes": "...", "date": "..." }`
  (`notes` and `date` may be null). It is only reported when the shell saw a non-empty signature and
  an HTTPS download URL.
- no newer version: `{ "ok": true, "status": "none" }`
- portable copy (no in-place update): `{ "ok": true, "status": "portable" }`
- failed or offline: `{ "ok": false, "status": "failed", "error": "<reason>" }`

`bridge_update_busy` reports why the shell must hold an update right now:

- `{ "ok": true, "busy": null }` when idle
- `{ "ok": true, "busy": "print" }` while a `print-*` window exists
- `{ "ok": true, "busy": "dialog" }` while a native Save dialog blocks `bridge_export_binary` or `bridge_sandbox_backup`
- `{ "ok": true, "busy": "applying" }` while an install is already running

`bridge_update_apply` downloads, verifies and installs. It refuses when the shell is busy, and it
re-checks the print-window and dialog state after the download before it runs the installer:

- installed and Windows installer started (the app exits for the NSIS installer):
  `{ "ok": true, "status": "installed" }`
- refused while busy: `{ "ok": false, "status": "busy", "reason": "print" | "dialog" | "applying" }`
- portable copy: `{ "ok": false, "status": "portable" }`
- no update: `{ "ok": true, "status": "none" }`
- failed (unsigned metadata, signature mismatch, network or installer error):
  `{ "ok": false, "status": "failed", "error": "<reason>" }`

Unsigned or tampered metadata is refused at check (missing signature, or version absent) and again
at download/install by the updater plugin's signature check. A tampered manifest that announces a
different version than the signed installer carries is rejected by `requireSignedVersion`.

The main-window updater script (`desktop-wrapper/src-tauri/src/desktop_update.js`, embedded in the
shell init script) checks saves in flight, a running import, an
open dialog and a print job before it calls `bridge_update_apply`. The keeper sees one line when an
update is waiting, a clear waiting state while the app is busy, and the install button only enables
when everything is idle.

### `bridge_print_document` result shape (WIN-PRINT-BOOTS-APP-1)

The command opens a print window on the static page `desktop-print.html` from `dist/`. That page
never starts the React PWA and never touches app storage. The window label is
`print-<millis>-<sequence>`; the sequence number keeps two prints in the same millisecond apart.
The window-state plugin skips labels that start with `print-`, so print windows are never recorded
in its state file. The static page closes its own window after the print dialog closes, through
`plugin:window|close` (capability `print`, permission `core:window:allow-close`).

The command returns JSON, not a bare boolean:

- window opened and asked to print: `{ "ok": true, "status": "opened", "label": "print-<millis>-<sequence>" }`
- window could not be created: `{ "ok": false, "status": "failed", "error": "<reason>" }`

`status: "opened"` is honest: the keeper still presses Print in the WebView2 dialog. It does not
mean the document came out of the printer. The adapter maps `ok` to the boolean `printDocument`
contract, so `true` means the print window opened, and a failed result is `false`.

### Sandbox command result shape (WIN-SANDBOX-PATH-1)

`bridge_sandbox_state`, `bridge_sandbox_create`, `bridge_sandbox_switch`,
`bridge_sandbox_rename`, `bridge_sandbox_delete`, `bridge_sandbox_set_ask_on_launch` and
`bridge_sandbox_set_start_minimized` return
`{ ok, isPortable, isAdminTest, productName, recordsFolderLabel, activeId, askOnLaunch, startMinimized, sandboxes }`.
`recordsFolderLabel` is a friendly label (`"Beside the app (portable)"` or
`"App data folder (installed)"`), never a raw filesystem path. `bridge_sandbox_create` also returns
`createdId`, and `bridge_sandbox_backup` returns `{ ok, status: "saved" | "canceled" | "failed", error? }`.

### Phase 3 capabilities (measurement rows)

`bridge_lan_discover_peers({ timeoutMs? })` broadcasts `PEDIGREE_DISCOVER_V1` on UDP port 45872
and waits (100–3000 ms, default 800 ms) for tab-separated `PEDIGREE_PEER_V1` replies. The shell
answers the same request with its app identifier, product name and port. Result:
`{ "ok": true, "peers": [{ "address", "port", "name", "app" }] }`. The command is not routed into
the React local-sync screen yet; the local-sync WebRTC signaling path is unchanged.

`bridge_usb_drives_list()` returns Windows removable drives (`GetDriveTypeW == 2`):
`{ "ok": true, "drives": [{ "path": "E:\\", "label", "freeBytes", "totalBytes" }] }`, or
`{ "ok": false, "status": "failed", "error" }` on a non-Windows host. It is not wired into a
backup picker yet. Measurements and decisions: `2026-12-21-windows-lan-discovery-measurement` and
`2026-12-21-windows-usb-backup-drive-measurement`.

The NSIS installer hook `desktop-wrapper/src-tauri/windows/hooks.nsh` adds one inbound firewall rule
named `Free Pedigree Project Local Sync` for `$INSTDIR\pedigree-desktop.exe` on `private,domain`
networks only, and deletes it on uninstall. Decision:
`2026-12-21-windows-nsis-local-sync-firewall-rule`. Not proved on Linux: two real PCs discovering
each other, USB drive insertion/removal and the NSIS rule creation need a Windows run.

### Local backups and folders (PHASE 2 second group)

`backupOnExit` (default `false`) and `backupSchedule` (`off` default or `daily`) are stored in
`sandboxes.json` and returned by the sandbox state commands. `bridge_sandbox_set_backup_on_exit({ backupOnExit })`
and `bridge_sandbox_set_backup_schedule({ backupSchedule })` save them.

A local backup is a zip of the active sandbox folder written to `<sandbox>/backups/` as
`pedigree-local-backup-<YYYYMMDD-HHMMSSZ>.zip`; the backups folder itself is skipped so a backup
never contains older backups. The scheduled worker runs at most once per UTC day while the app
is open and writes `backups/_last_scheduled_backup_day.txt` after a success. The on-exit backup
hides the window at once, runs in a worker, and exits the process when it finishes, so the close
is never held. A failed exit or scheduled backup writes a message to
`<sandboxes_root>/_last_backup_failure.txt`; the next launch's embedded
`desktop_shell_notices.js` calls `bridge_take_shell_notices` and shows a dismissible banner with
`{ "ok": true, "backupError": "<label> failed: <reason>" }` (then clears the file).

`bridge_shell_open_folder({ kind })` accepts only `"backups"` or `"logs"`, creates the folder
under the active sandbox, opens it in the system file manager, and returns
`{ ok: true, status: "opened", folder: kind }` or `{ ok: false, status: "failed", error }`.
Not proved on Linux: WebView2 file locks during a live scheduled backup, a real exit zip and the
Windows Explorer folder open need a Windows run.

### Windows file associations, Jump List and window drop (PHASE 2 extras)

Tauri's `bundle.fileAssociations` associates `.json` with the app (`Editor` role). A file opened
through Windows, a Jump List task (`--task import`) or a drop onto the main window is queued in the
shell (`PendingOpenFiles`). The shell shows the window for an opened file even when start-minimized
is on, and opens the main window at `index.html?route=importExport` for a cold launch with a file or
the import task. `bridge_drain_open_files` returns one entry per queued file:

- readable supported file: `{ "ok": true, "file": { "filename", "mimeType", "source": "view", "sizeBytes", "base64Data" } }`
- unreadable or over the 150 MiB shell ceiling: `{ "ok": false, "status": "failed", "error": "<reason>", "filename": "<name>" }`

The shell accepts only existing `.json`, `.zip`, `.sqlite`, `.sqlite3` and `.db` files. The lazy
incoming-file port calls `bridge_drain_open_files` and listens for `app://open-file-ready`; it does
nothing when no Tauri host exists, so the browser build keeps its own launch-queue and share-target
paths. Jump List tasks are **Open Pedigree** and **Import Backup or Transfer File**, registered per
app identifier with `ICustomDestinationList`. Start minimized is stored in `sandboxes.json` as
`startMinimized` and off by default; a file launch or Import task overrides it for that launch.
Not proved on Linux: the Jump List COM calls, the real Windows association handoff and a live
drag-and-drop need a Windows run.

### `bridge_export_binary` result shape (WIN-SAVE-CANCEL-1)

- file written: `{ "ok": true, "status": "saved" }`
- keeper closed the Save dialog: `{ "ok": true, "status": "canceled" }`
- decode, byte-length, path or write failure: `{ "ok": false, "status": "failed", "error": "<reason>" }`

Cancel is a quiet no-op, as in a browser where a cancelled download shows nothing. The adapter
maps `status: "canceled"` to `{ ok: true, handledBy: "native-desktop", canceled: true }`; a
failed result maps to `{ ok: false, handledBy: "error", error }`. The old
`{ ok: false, error: "Save dialog canceled" }` shape is gone.

### `bridge_oauth_start` and `app://oauth-callback` result shapes (WIN-SIGNIN-LOOPBACK-1)

In the desktop shell, sign-in starts in the system browser, never in the main webview. The app
stores its pending PKCE record, then calls `bridge_oauth_start({ authUrl })`. The command:

- accepts only `https://accounts.google.com/...` or `https://login.microsoftonline.com/...`;
- stops any earlier listener, binds `127.0.0.1:45871`, and opens `authUrl` in the system browser;
- returns `{ "ok": true, "status": "started" }` when the browser opened, or
  `{ "ok": false, "status": "failed", "error": "<reason>" }` when the URL is refused, the port is
  already in use, or the browser cannot open. The app clears the pending record and shows the
  error, and the app window stays usable.

The listener accepts one request to `/oauth/callback`, reads `code`, `state` and `error`, writes a
small plain HTML page that says the keeper can return to the app, closes the listener, and emits
`app://oauth-callback` to `main` with:

- `{ "outcome": "code", "code": "<code>", "state": "<state>" }`
- `{ "outcome": "cancelled", "error": "access_denied", "state": "<state>" }`
- `{ "outcome": "error", "error": "<reason>", "state": "<state>" }`

Other paths get a 404 page and the listener keeps waiting for the callback. A listener with no
callback closes after 300 seconds and emits `{ "outcome": "error", "error": "sign_in_expired" }`.
Starting a new sign-in stops the old listener first, and a failed browser open stops the listener
before returning. The listener never stays open after a callback, a timeout, a failure or a
replacement.

The app validates `state` against its pending record and finishes the existing PKCE token exchange
for Google Calendar, Google Drive and OneDrive. A mismatch, cancel or failure shows the existing
honest error and leaves the app usable. The main webview never navigates to Google or Microsoft.

## 3. Security & Atomic Write Invariants
- Never expose raw filesystem paths, arbitrary shell execution, or unrestricted `ipcRenderer` to the renderer.
- Validate filenames and enforce `https:` / `mailto:` protocol checks in the host process before launching external handlers. Windows rules (`WIN-FILENAMES-1`): basename only, `: * ? " < > |` and path separators become `-`, control characters are dropped, trailing dots and spaces are removed, reserved device names (`CON`, `PRN`, `AUX`, `NUL`, `COM1`–`COM9`, `LPT1`–`LPT9`, with or without an extension) get a leading `_`, and an empty result becomes `export.bin`.
- Storage keys must be plain: ASCII letters, digits, `.`, `_` and `-`, at most 200 characters, no leading or trailing dot, no `..`, and no reserved device name. `NativeBridgeStorageAdapter` scoped keys use `kv__<namespace>__<key>`: each part keeps ASCII letters and digits and writes every other UTF-16 code unit as `_<lowercase hex>_` (`:` is `_3a_`, `.` is `_2e_`, `_` is `_5f_`), so they match this rule. A raw colon key such as `app_core:<key>` is still refused.
- Perform native storage writes atomically via temp-file + rename in the OS app-data directory.
