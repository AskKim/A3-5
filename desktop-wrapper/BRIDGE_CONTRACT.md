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

The fifth hook is the back-press event: the shell emits `app://back-press` to the `main`
window (tray **Back** item) and `desktopBridgeAdapter.ts` subscribes through
`window.__TAURI__.event.listen`. `withGlobalTauri` stays on for that one hook: moving it to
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

### `bridge_export_binary` result shape (WIN-SAVE-CANCEL-1)

- file written: `{ "ok": true, "status": "saved" }`
- keeper closed the Save dialog: `{ "ok": true, "status": "canceled" }`
- decode, byte-length, path or write failure: `{ "ok": false, "status": "failed", "error": "<reason>" }`

Cancel is a quiet no-op, as in a browser where a cancelled download shows nothing. The adapter
maps `status: "canceled"` to `{ ok: true, handledBy: "native-desktop", canceled: true }`; a
failed result maps to `{ ok: false, handledBy: "error", error }`. The old
`{ ok: false, error: "Save dialog canceled" }` shape is gone.

## 3. Security & Atomic Write Invariants
- Never expose raw filesystem paths, arbitrary shell execution, or unrestricted `ipcRenderer` to the renderer.
- Validate filenames and enforce `https:` / `mailto:` protocol checks in the host process before launching external handlers. Windows rules (`WIN-FILENAMES-1`): basename only, `: * ? " < > |` and path separators become `-`, control characters are dropped, trailing dots and spaces are removed, reserved device names (`CON`, `PRN`, `AUX`, `NUL`, `COM1`–`COM9`, `LPT1`–`LPT9`, with or without an extension) get a leading `_`, and an empty result becomes `export.bin`.
- Storage keys must be plain: ASCII letters, digits, `.`, `_` and `-`, at most 200 characters, no leading or trailing dot, no `..`, and no reserved device name. A colon-scoped key such as `app_core:<key>` is refused.
- Perform native storage writes atomically via temp-file + rename in the OS app-data directory.
