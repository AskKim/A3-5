# Android Wrapper Bridge Contract

Status: standalone contract for the Pedigree Android wrapper (`android-wrapper/`). The web side is
`src/native/pedigreeBridge.ts`; the host side is the Kotlin files under
`android-wrapper/app/src/main/java/org/askkim/pedigree/wrapper/`.

## Standalone rules

1. **Transport is plain `window.<bridgeObject>` messaging with a JSON envelope.** The host
   registers one WebMessage listener named by `pedigree.wrapper.bridgeObjectName` in
   `android-wrapper/wrapper.properties` (committed default: `pedigreeNative`). The page sends
   `postMessage` frames through `window.<bridgeObject>`; every JSON frame has the shape
   `{ "type": string, "requestId"?: string, "payload"?: object }`. A binary frame is sent as a
   separate `ArrayBuffer` immediately after a metadata envelope. The host returns JSON envelopes
   through the active reply proxy, or through `window.__pedigreeBridgeReceive(<json>)` after the
   same-origin check when no reply proxy exists yet. No framework, React, engine package or global
   object other than this window object is required.
2. **A host app may implement only the subset it names.** Every capability below is optional. A
   host that omits a message type simply ignores it; the page must treat an absent
   `window.<bridgeObject>` as "not a native wrapper" and keep running as a browser PWA. A host
   that implements an action must also send the matching reply/event envelope when the table
   names one. Unknown or malformed frames are ignored and recorded as diagnostics; they never
   throw into the page.

The bridge object name is `pedigreeNative` in this repo. `scripts/verify-wrapper-config.ts`
checks that name against `wrapper.properties`, `app/build.gradle.kts` and
`src/native/pedigreeBridge.ts`. `scripts/verify-bridge-contract.ts` checks that this file and the
implementation name the same methods and envelopes.

## Envelope reference

| Direction | Shape | Notes |
| --- | --- | --- |
| Page -> host | `{ "type": "REQUEST_NAME", "requestId"?: "...", "payload"?: { ... } }` | Sent as a UTF-8 JSON string through `window.<bridgeObject>.postMessage(...)`. |
| Page -> host (binary) | `ArrayBuffer` | The second frame after `BEGIN_BINARY_TRANSFER` or `SYNC_BACKUP_SNAPSHOT`; must match the metadata `byteLength`. |
| Host -> page | `{ "type": "REPLY_OR_EVENT", "requestId"?: "...", "payload"?: { ... } }` | Sent through the reply proxy, or `window.__pedigreeBridgeReceive('<json>')` when no proxy is attached. |
| Host -> page (legacy fallback) | `window.__pedigreeBridgeReceive('<json>')` | Accepted only when the document origin equals the active app origin. |

All strings are UTF-8. `requestId` correlates a reply with its request when the method is
asynchronous; fire-and-forget requests may omit it.

## Capabilities and methods

### 1. Google OAuth through Chrome Custom Tabs

Host files: `ExternalNavigationBridge.kt`, `MainActivity.kt`; page API:
`openExternalUrl(url, purpose?)`, `onOAuthResult(listener)`.

- **Start:** the page calls `openExternalUrl(authorizeUrl, "oauth")` (or any purpose containing
  `oauth`/`calendar-auth`, or an `accounts.google.com` URL). The host sends:

  ```json
  { "type": "OPEN_EXTERNAL_URL", "requestId": "ext_...",
    "payload": { "url": "https://accounts.google.com/...", "protocol": "https:",
                 "purpose": "oauth" } }
  ```

  The host opens the URL in Chrome Custom Tabs with sharing disabled, remembers the authorize
  URL's `state`, and does not exchange the authorization code. `openExternalUrl` returns
  `boolean` (true when the envelope was posted).
- **Redirect:** the host declares one `VIEW` + `DEFAULT` + `BROWSABLE` intent filter for the
  custom scheme and path from `wrapper.properties` (committed defaults:
  `org.askkim.wrapper.oauth` and `/oauth2redirect`; full redirect URI
  `org.askkim.wrapper.oauth:/oauth2redirect`). There is no `https` app link.
- **Result:** after checking the returned `state`, the host sends:

  ```json
  { "type": "OAUTH_RESULT",
    "payload": { "outcome": "code", "code": "...", "state": "..." } }
  ```

  `outcome` is `"code"`, `"cancelled"` or `"error"`. `"cancelled"` carries
  `error: "access_denied"`; `"error"` carries one of `state_mismatch`, `sign_in_expired`,
  `missing_code`, `invalid_response` or a sanitized provider error code. `code` is present only
  for `"code"`; `state` is present when within the length limit. The page calls
  `onOAuthResult(listener)`; it returns an unsubscribe function. A result that arrives before
  the page listens is parked and delivered to the first listener.
- **Cancel:** closing the Custom Tab or returning `error=access_denied` produces the
  `"cancelled"` result above. A cold start with no remembered state produces
  `outcome: "error"`, `error: "sign_in_expired"`.

### 2. FileProvider export and save

Host files: `FileAndExportBridge.kt`, `MainActivity.kt`; page API:
`exportOrShareBinary(options)`.

- **Request (metadata):**

  ```json
  { "type": "BEGIN_BINARY_TRANSFER", "requestId": "bin_...",
    "payload": { "filename": "pedigree-export.bin", "mimeType": "application/zip",
                 "mode": "save", "byteLength": 1234 } }
  ```

  `mode` is `"save"` or `"share"`; `filename` is sanitized to a basename and capped at 128
  characters; `mimeType` defaults to `application/octet-stream`.
- **Request (bytes):** the next frame is a raw `ArrayBuffer` with exactly `byteLength` bytes.
  Legacy WebViews without `WEB_MESSAGE_ARRAY_BUFFER` accept `payload.base64Data` in the metadata
  envelope instead of a second frame.
- **Save:** `mode: "save"` launches SAF `ACTION_CREATE_DOCUMENT` with the filename and MIME type,
  then writes the bytes and shows a toast. No reply envelope is sent.
- **Share:** `mode: "share"` writes to `cacheDir/exports/<slot>/<filename>` and shares a
  `content://` URI from `FileProvider` authority `<applicationId>.fileprovider` through
  `Intent.ACTION_SEND` and a chooser. No reply envelope is sent. Staged exports older than one
  hour are pruned.
- **Return to page:** `exportOrShareBinary` resolves with
  `{ ok: boolean, handledBy: "android" | "ios" | "web-share" | "web-download" | "error", error?: string }`.
  On Android the page resolves `{ ok: true, handledBy: "android" }` after the metadata and byte
  frames are posted; native save/share completion is reported by toast only.
- **File picker:** `<input type="file">` is handled by the host's WebChromeClient with
  `OpenDocument`/`OpenMultipleDocuments`; it has no bridge method.

### 3. Share and open-with ingress

Host file: `IncomingFileBridge.kt`; page API: `onIncomingFile(listener)`.

- The host accepts `Intent.ACTION_VIEW` (a `content://` URI) and `Intent.ACTION_SEND` (one
  `EXTRA_STREAM` URI) when the app is the launch target. The manifest declares the matching
  `VIEW` and `SEND` filters for JSON, ZIP and SQLite MIME types.
- **Host -> page envelope:**

  ```json
  { "type": "OPEN_EXTERNAL_FILE",
    "payload": { "filename": "backup.zip", "mimeType": "application/zip",
                 "source": "view", "sizeBytes": 1234, "base64Data": "..." } }
  ```

  `source` is `"view"` or `"share"`. `sizeBytes` is the declared or read byte count.
  `base64Data` is omitted when the provider declares more than 4 MiB or the bounded read crosses
  the 4 MiB ceiling; the envelope still carries metadata and the page may ask the user to pick
  the file again. `file://` URIs from another app are rejected.
- `onIncomingFile(listener)` returns an unsubscribe function. The envelope is parked until the
  page has posted its first message, so a cold launch is not lost.

### 4. Print

Host file: `PrintBridge.kt`; page API: `requestPrint(options?)`.

- **Request:**

  ```json
  { "type": "REQUEST_PRINT", "requestId": "print_...",
    "payload": { "title": "Herd report", "orientation": "portrait",
                 "htmlContent": "<!doctype html>..." } }
  ```

  `payload` and each field are optional. `title` is sanitized to 120 characters and falls back
  to `pedigree.wrapper.printDocumentName` (default `Pedigree`). `orientation` is `"landscape"` or
  `"portrait"`. When `htmlContent` is present the host renders it in a hardened, JavaScript-off,
  file/content-access-off offscreen WebView and prints that document; otherwise it prints the
  current WebView page through Android `PrintManager`.
- **Return:** no reply envelope. `requestPrint` returns `boolean` (true when the envelope was
  posted or `window.print()` exists on web).

### 5. Reminders

Host files: `ReminderScheduleBridge.kt`, `ReminderNotifications.kt`, `ReminderWorker.kt`; page
API: `scheduleNativeReminders(entries)`.

- **Request:**

  ```json
  { "type": "SCHEDULE_REMINDERS", "requestId": "rem_...",
    "payload": { "entries": [
      { "key": "vaccination-42", "title": "Vaccination due",
        "detail": "Barn 2", "fireAtIso": "2026-12-23T15:00:00.000Z" }
    ] } }
  ```

  `key`, `title` and `fireAtIso` are required non-empty strings; `detail` defaults to `""`.
  `fireAtIso` must be an ISO-8601 instant. Entries whose time is already past are skipped. Each
  valid entry becomes one WorkManager unique job named `reminder-<key>` with replace policy, so
  resending the schedule replaces old work.
- **Reply:**

  ```json
  { "type": "SCHEDULE_REMINDERS_RESULT", "requestId": "rem_...",
    "payload": { "scheduled": 1, "skipped": 0, "rejected": 0,
                 "permission": "granted" } }
  ```

  `permission` is `"granted"` or `"denied"` for `POST_NOTIFICATIONS`. `scheduleNativeReminders`
  returns `boolean` (true when the request envelope was posted) and the result is reported as a
  diagnostic (`NATIVE_REMINDERS_SCHEDULED`).

### 6. Back navigation

Host file: `BackNavigationBridge.kt`; page API:
`registerBackHandler(handler, priority = 0)`, `dispatchBackPress()`.

- **Host -> page request:**

  ```json
  { "type": "NATIVE_BACK", "requestId": "back_1" }
  ```

  The host sends this on a system Back press and starts a 250 ms timer.
- **Page -> host reply:**

  ```json
  { "type": "NATIVE_BACK_RESULT", "requestId": "back_1",
    "payload": { "handled": true } }
  ```

  The page evaluates handlers by priority (higher number first) and LIFO within one priority;
  `dispatchBackPress()` resolves `true` when a handler handled the press, else `false`. On
  `handled: false`, a stale `requestId`, or the 250 ms timeout, the host falls back to
  `WebView.canGoBack()`, then a two-second double-Back exit toast. No reply envelope is sent for
  `NATIVE_BACK_RESULT`.

### 7. External links and developer panel

Host files: `ExternalNavigationBridge.kt`, `MainActivity.kt`; page APIs:
`openExternalUrl(url, purpose?)`, `openNativeDevPanel()` (alias `openDevPanel()`).

- `OPEN_EXTERNAL_URL` has the shape shown in section 1. `url` must be `https:` or `mailto:`;
  other schemes are refused before posting and by the host. Same-origin `https:` URLs stay in
  the WebView; other hosts open in Custom Tabs with an `ACTION_VIEW` fallback; `mailto:` opens
  an email client. `purpose` defaults to `"external"`. No reply envelope.
- `OPEN_DEV_PANEL` is `{ "type": "OPEN_DEV_PANEL", "requestId": "dev_..." }` with no payload.
  It opens the in-app diagnostics panel. No reply envelope. Both page methods return `boolean`.

### 8. Container info

Host file: `MainActivity.kt`; page API: `getNativeContainerInfo(timeoutMs = 400)`.

- **Request:** `{ "type": "GET_CONTAINER_INFO", "requestId": "info_..." }`.
- **Reply:**

  ```json
  { "type": "CONTAINER_INFO_RESULT", "requestId": "info_...",
    "payload": {
      "platform": "android", "appVersion": "0.1.0-alpha.4",
      "webViewPackage": "com.google.android.webview", "webViewVersion": "120.0.0.0",
      "webViewMajorVersion": 120, "opfsSupportedInWebView": true,
      "origin": "https://appassets.androidplatform.net", "isDebugBuild": false,
      "vaultSnapshotCount": 2, "vaultTotalBytes": 4096,
      "lastVaultBackupAt": "2026-12-22T06:00:00Z", "appWebViewBytes": 1048576
    } }
  ```

  `getNativeContainerInfo` resolves with the normalized payload or `null` after the timeout
  (default 400 ms).

### 9. Backup vault snapshot (`IStorageAdapter` `vaultSnapshot` action)

Host files: `NativeBackupVault.kt`, `FileAndExportBridge.kt`, `MainActivity.kt`; page API:
`syncBackupSnapshotToNative(snapshot)` and `invokeStorageBridge(operation)`.

- **Request (metadata):**

  ```json
  { "type": "SYNC_BACKUP_SNAPSHOT", "requestId": "vault_...",
    "payload": { "snapshotId": "backup-1", "createdAt": "2026-12-22T06:00:00Z",
                 "format": "sqlite", "byteLength": 8192, "metadata": {} } }
  ```

  The next frame is the raw `ArrayBuffer`, or `payload.base64Data` for legacy WebViews.
  `format` is `json`, `sqlite`, `zip` or another string (stored as `.bin`). The host streams the
  bytes with 16 KiB I/O to `filesDir/<vaultDirName>/` (default `pedigree-vault`), deduplicates by
  SHA-256 + length, rotates to five snapshots and rejects snapshots over 16 MiB. No reply
  envelope is sent.
- **Page API return:** `syncBackupSnapshotToNative` resolves `boolean` (true when the frames were
  posted). `invokeStorageBridge({ action: "vaultSnapshot", ... })` resolves
  `{ ok: boolean, requestId?: string }` after calling it.

### 10. Native SQLite routing through `IStorageAdapter`

Page API: `invokeStorageBridge(operation)` on the platform bridge adapter. The generic storage
protocol keeps the app database bytes behind `IStorageAdapter`; a host that routes full SQLite
storage natively implements `NATIVE_STORAGE_OP`.

- **Request envelope (page -> host):**

  ```json
  { "type": "NATIVE_STORAGE_OP", "requestId": "ios_storage_...",
    "replyGlobal": "__platformBridgeStorageReceive",
    "payload": {
      "action": "read",
      "key": "kv__pedigree_3a_1__entry",
      "data": "{\"encoding\":\"utf8\",\"payload\":\"...\"}",
      "options": { "prefix": "kv__pedigree_3a_1__" }
    } }
  ```

  `action` is `read`, `write`, `delete`, `list` or `vaultSnapshot`. Scoped keys use
  `kv__<namespace>__<key>` with each part keeping `[A-Za-z0-9]` and writing every other UTF-16
  code unit as `_<lowercase hex>_`. `data` is a JSON string `{"encoding":"utf8"|"base64","payload":"..."}`;
  `options.prefix` filters `list`; `options.dataEncoding: "base64"` marks binary write data.
- **Reply:** the host calls `window[replyGlobal]({ "requestId": "...", "ok": boolean,
  "data"?: any, "error"?: string })` with the matching `requestId`. `read` returns the stored
  string or `null`; `write`/`delete` return no data; `list` returns a string array;
  `vaultSnapshot` mirrors a snapshot file. The engine bridge waits up to its configured timeout
  (default 5000 ms) and resolves `{ ok, requestId, data?, error? }`, dropping late replies.
- **Android reference host:** `invokeStorageBridge` intercepts `action: "vaultSnapshot"` and
  routes it to `SYNC_BACKUP_SNAPSHOT` (section 9). The Kotlin shell does not implement the other
  `NATIVE_STORAGE_OP` actions; those stay on the WebView's local storage and a host that adds
  them must implement the request/reply above. `verify-android.ts` still requires
  `NATIVE_STORAGE_OP` in the shared conformance spec so this optional contract stays pinned.

## JavaScript API surface

`PedigreeBridge` in `src/native/pedigreeBridge.ts` exposes these methods. Unless a method says
otherwise its return value is local; the wire envelopes are listed in the sections above.

| Method | Arguments | Return |
| --- | --- | --- |
| `getPlatform()` | none | `"android" \| "ios" \| "web"` |
| `isNativeWrapper()` | none | `boolean` |
| `getExpectedOrigin()` | none | `string` (active origin or asset origin default) |
| `onDiagnostic(listener)` | `(event) => void` | unsubscribe `() => void` |
| `getDiagnosticEvents()` | none | `BridgeDiagnosticEvent[]` |
| `onIncomingFile(listener)` | `(file: IncomingExternalFile) => void` | unsubscribe `() => void` |
| `onOAuthResult(listener)` | `(result: NativeOAuthRedirectResult) => void` | unsubscribe `() => void` |
| `scheduleNativeReminders(entries)` | `readonly NativeReminderEntry[]` | `boolean` (posted) |
| `registerBackHandler(handler, priority = 0)` | `() => boolean \| Promise<boolean>`, `number` | unsubscribe `() => void` |
| `dispatchBackPress()` | none | `Promise<boolean>` (a handler handled it) |
| `exportOrShareBinary(options)` | `{ filename, mimeType, mode, bytes }` | `Promise<BinaryExportResult>` |
| `requestPrint(options?)` | `{ title?, orientation?, htmlContent? }` | `boolean` (posted) |
| `openExternalUrl(url, purpose?)` | `string`, `string` | `boolean` (posted) |
| `openNativeDevPanel()` / `openDevPanel()` | none | `boolean` (posted) |
| `getNativeContainerInfo(timeoutMs = 400)` | `number` | `Promise<NativeContainerInfo \| null>` |
| `syncBackupSnapshotToNative(snapshot)` | `{ snapshotId, createdAt, format, bytes, metadata? }` | `Promise<boolean>` |
| `handleIncomingNativeMessage(rawData, origin?)` | `unknown`, `string?` | `void` (ignores untrusted origin) |
| `handleLegacyNativeMessage(rawData, sourceWindow?)` | `unknown`, `Window \| null \| undefined` | `void` (requires same app window and origin) |
| `destroy()` | none | `void` |
| `invokeStorageBridge(operation)` | `NativeStorageBridgeOperation` | `Promise<NativeStorageBridgeResult>` |

## Source files and checks

- Kotlin hosts: `MainActivity.kt`, `ExternalNavigationBridge.kt`, `FileAndExportBridge.kt`,
  `IncomingFileBridge.kt`, `PrintBridge.kt`, `ReminderScheduleBridge.kt`,
  `BackNavigationBridge.kt`, `NativeBackupVault.kt`.
- Page adapter: `src/native/pedigreeBridge.ts`.
- Shared engine conformance spec: `packages/engine/src/engine/bridge/__tests__/bridgeConformance.test.ts`
  (named as `BRIDGE_CONFORMANCE_SPEC` in `scripts/verify-android.ts`).
- Static checks: `scripts/verify-bridge-contract.ts` (this file against the Kotlin/TS names),
  `scripts/verify-wrapper-config.ts` (wrapper properties against the build files), and
  `npm run verify:android`.
