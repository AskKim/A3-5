SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Platform shells and bridge contracts

## PART 1 — FOR HUMANS

The app has to run in a browser, inside the Android WebView shell, in the Windows Tauri desktop
shell (`desktop-wrapper/`), and in the Apple and other desktop containers that come later. Each of
those ships a different way to print, to store a backup and to hand a file to the user, so the code
talks to one bridge contract instead of to each shell. This page
is the detail behind the one-line rule in [`AGENTS.md` §4.1](../../../AGENTS.md#41-browser-android-webview-apple--desktop-shells); the rule itself stays in the always-loaded
file, the names and shapes live here.

## PART 2 — FOR AI / DEVELOPERS

**Last-Edited:** 2027-01-02 · **Canonical source:** [`AGENTS.md` §4.1](../../../AGENTS.md#41-browser-android-webview-apple--desktop-shells).

The rule — capability sniffing in `@engine/bridge/*`, never a platform or user-agent check in
feature code, and no shell-specific import in `@features/*` or `@domain/*` — is [`AGENTS.md` §4.1](../../../AGENTS.md#41-browser-android-webview-apple--desktop-shells). This page holds only what
each shell offers behind that one contract.

### 1. Standard modern browsers (Chrome, Edge, Firefox, Safari)

- Standard Web APIs with robust capability sniffing (`@engine/bridge/*`) — detect the capability, not
  the browser name.
- Primary storage: `SQLite WASM` backed by `OPFS` when available; fallback to `IndexedDB` (`IDB`) with
  transactional safety, quota recovery, and portable export/restore.
- File exports: Save actions write a `Blob` download (or the native bridge); Share actions use the Web
  Share API (`navigator.share`) when available and fall back to a `Blob` download.

### 2. Android WebView hybrid shell (APK)

- The shell exposes the native bridge as `window.pedigreeNative` (`MainActivity.kt` attaches the
  origin-locked message listener; the name is set in `wrapper.properties`). `@engine/bridge/*`
  accepts `window.AndroidBridge` or the app's configured `nativeBridgeKey` (`pedigreeNative`).
- Native printing: forward styled HTML to `PrintBridge.kt` for offscreen rendering and system print
  spooling.
- Native backup vault: mirror unencrypted backup snapshots to native app storage
  (`NativeBackupVault.kt`), keeping the latest five.
- Hardware back button: intercept Android system back navigation via `BackNavigationBridge.kt`.

### 3. Apple (iOS / macOS) and desktop shells (Electron / Tauri)

- Provide standard bridge abstractions (`@engine/bridge/*`) that native containers implement without
  modifying core application code. The Windows Tauri shell in `desktop-wrapper/` implements the
  desktop bridge (`exportBinary`, `printDocument`, external links, OAuth); its `bridge_storage_op`
  is dormant and app data stays in SQLite WASM + OPFS in WebView2 (see
  [`IOS_STORAGE_ROUTING.md`](./IOS_STORAGE_ROUTING.md)). Electron remains a fallback contract.
- Adapt feature detection for desktop windowing, local filesystem permissions and native menus.

### 4. iOS storage is not a browser-storage problem

WebKit evicts `IndexedDB` and `localStorage`, so a native Apple container routes persistence through
the bridge to native SQLite instead. The eviction list, the mandatory route and desktop parity:
[`IOS_STORAGE_ROUTING.md`](./IOS_STORAGE_ROUTING.md), and [`AGENTS.md` §4.2](../../../AGENTS.md#42-ios-native-bridge--native-sqlite-storage-routing-guardrail) for the rule.
