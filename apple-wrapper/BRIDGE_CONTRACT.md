# Apple Wrapper Bridge Contract (iOS & macOS `WKWebView`)

> **Status:** Placeholder/blueprint contract. No Apple host implementation exists in this repo yet; this document is the planned Swift `WKWebView` contract and is not imported by the engine or app.

Content-agnostic IPC contract between the React/TypeScript PWA (`@engine/bridge/platformBridge.ts`, `@engine/storage/nativeBridgeStorageAdapter.ts`) and a native Swift `WKWebView` host container.

## 1. Script Message Handler Registration
Register a `WKScriptMessageHandler` on `WKUserContentController` matching the host's configured `nativeBridgeKey` (default fallback: `"nativeStorage"` or `"appBridge"`):

```swift
contentController.add(bridgeHandler, name: configuredBridgeChannelName)
```

## 2. Request Envelope (`JS -> Swift`)
All storage operations post a structured dictionary to `window.webkit.messageHandlers.<channel>.postMessage(...)`:

```json
{
  "type": "NATIVE_STORAGE_OP",
  "requestId": "ios_storage_<timestamp>_<rand>",
  "replyGlobal": "__platformBridgeStorageReceive",
  "payload": {
    "action": "read | write | delete | list | vaultSnapshot",
    "key": "kv__<namespace>__<key>",
    "data": "<utf8 or JSON-encoded base64 envelope>",
    "options": { "prefix": "kv__<namespace>__", "dataEncoding": "base64" }
  }
}
```

Scoped keys use `kv__<namespace>__<key>`: each part keeps ASCII letters and digits and writes every other UTF-16 code unit as `_<lowercase hex>_` (`:` is `_3a_`, `.` is `_2e_`, `_` is `_5f_`).

## 3. Correlated Reply Dispatch (`Swift -> JS`)
Swift executes each operation asynchronously off the main thread, then dispatches the correlated reply on the main thread via `WKWebView.evaluateJavaScript(...)`:

```swift
window.__platformBridgeStorageReceive({
  requestId: "<matching requestId>",
  ok: true,
  data: <string | string[] | null>,
  error: <optional string>
})
```

- **Timeout ceiling:** Client defaults to `5000ms` (`iosStorageTimeoutMs`). Timed-out requests resolve `{ ok: false, requestId, error }` and log `IOS_STORAGE_BRIDGE_TIMEOUT`.
- **Origin guard:** Swift must reject messages whose `frameInfo.securityOrigin` does not match the bundled local app origin.
- **Zero domain coupling:** Swift handles only opaque string keys, string/binary payloads, print HTML, and file export bytes.

## 4. Conformance

The JavaScript half of this contract is executable: `packages/engine/src/engine/bridge/__tests__/bridgeConformance.test.ts`
pins the request/reply frames against a fake native host (Android two-frame `BEGIN_BINARY_TRANSFER` with
the pre-116 `base64Data` fallback, `OPEN_EXTERNAL_URL`, the iOS `NATIVE_STORAGE_OP` round-trip with
out-of-order and post-timeout replies, and back-button priority), while `src/native/__tests__/pedigreeBridge.test.ts`
pins the origin guard on the receiving side. `npm run verify:android` fails if that spec is deleted or
stops asserting those frames.
