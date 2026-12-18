# Desktop Wrapper IPC & Preload Bridge Contract (Electron / Tauri)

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
- `bridge_sandbox_launch_main`

The shell also emits two events to the `main` window: `app://back-press` (tray **Back** item)
and `app://oauth-callback` (loopback sign-in result). `desktopBridgeAdapter.ts` subscribes through
`window.__TAURI__.event.listen`. `withGlobalTauri` stays on for these hooks: moving them to
`__TAURI_INTERNALS__` (`plugin:event|listen`) was measured at about 650 B more in the boot chunk,
and the boot closure is at its fixed ceiling. No extra command name is added.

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
`bridge_sandbox_rename`, `bridge_sandbox_delete` and `bridge_sandbox_set_ask_on_launch` return
`{ ok, isPortable, isAdminTest, productName, recordsFolderLabel, activeId, askOnLaunch, sandboxes }`.
`recordsFolderLabel` is a friendly label (`"Beside the app (portable)"` or
`"App data folder (installed)"`), never a raw filesystem path. `bridge_sandbox_create` also returns
`createdId`, and `bridge_sandbox_backup` returns `{ ok, status: "saved" | "canceled" | "failed", error? }`.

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
