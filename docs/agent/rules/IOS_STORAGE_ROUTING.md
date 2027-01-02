SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# iOS native storage routing

## PART 1 — FOR HUMANS

On an iPhone or iPad, every browser uses Apple's WebKit and can erase a website's saved data after
seven days of browser use without a tap on the site. This page explains why the app must therefore
save through native Apple storage, and how that bridge works without changing the web app.

## PART 2 — FOR AI / DEVELOPERS

The detail behind [`AGENTS.md` §4.2](../../../AGENTS.md#42-ios-native-bridge--native-sqlite-storage-routing-guardrail). The rule that must bite stays there; this page holds the reason
and the mechanism.

## WebKit eviction vulnerability

On iOS, every browser — Chrome, Firefox and Edge as much as Safari — uses Apple's `WebKit`, and
`WKWebView` uses it too. Script-writable storage is subject to aggressive automated eviction:

- Apple `WebKit` deletes all script-writable storage — `IndexedDB`, `localStorage`, service worker
  registrations and Cache Storage — after seven days of browser use without user interaction under
  Intelligent Tracking Prevention (`ITP`). The clock counts days the browser was used, not calendar
  days, and one tap resets it. OPFS inside transient containers is also exposed.
- A web app added to the Home Screen is exempt from the seven-day rule. The exemption is not
  durability: the system still evicts it under storage pressure or a full disk, and
  `navigator.storage.persist()` is refused in a Home Screen app. Deleting the icon deletes the data.

A registry that lives only in WebKit storage is therefore not durable on iOS, however healthy it
looks in a desktop browser.

## Mandatory native SQLite routing

The rule is [`AGENTS.md` §4.2](../../../AGENTS.md#42-ios-native-bridge--native-sqlite-storage-routing-guardrail); the mechanism it leaves here:

- In the upcoming Apple `WKWebView` wrapper, native `SQLite` lives in the app sandbox — `Documents/`
  or the Application Support container — reached through the `IStorageAdapter` seam in
  `@engine/storage` (`storageAdapter.interface.ts`). `NativeBridgeStorageAdapter`
  (`nativeBridgeStorageAdapter.ts`) implements it and calls `PlatformBridge.invokeStorageBridge`
  in `@engine/bridge/*`, so offline registries and records survive OS eviction policies permanently.
  The wrapper contracts live in `apple-wrapper/`; `ios-wrapper/` is a placeholder and its draft is
  superseded.
- Desktop shells keep the same `IStorageAdapter` contract, but their main storage does not use the
  native storage seam. The Windows Tauri shell keeps SQLite WASM + OPFS in WebView2 and exposes a
  dormant `bridge_storage_op`; Electron remains a fallback contract.

When the native storage port is missing on an iOS shell, the wiring still starts the app on the
browser store, records `IOS_STORAGE_BRIDGE_MISSING`, and shows the keeper the warning. It must
never fall back silently and must not refuse by default. This case is one application of the
overarching rule in `docs/decisions/decisions.json` (`2026-12-27-never-drop-the-ball-tell-them-first`).
