SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Platform shells and bridge contracts

## PART 1 — FOR HUMANS

The app has to run in a browser, inside the Android WebView shell, and in the Apple and desktop
containers that come later. Each of those ships a different way to print, to store a backup and to
hand a file to the user, so the code talks to one bridge contract instead of to each shell. This page
is the detail behind the one-line rule in `AGENTS.md` §4.1; the rule itself stays in the always-loaded
file, the names and shapes live here.

## PART 2 — FOR AI / DEVELOPERS

**Last-Edited:** 2026-12-03 · **Canonical source:** `AGENTS.md` §4.1.

The application must execute reliably across diverse host environments, and it does that by capability
sniffing in `@engine/bridge/*` — never by a platform or user-agent check in feature code. A shell
implements the contract; nothing in `@features/*` or `@domain/*` learns which shell it is running in.

### 1. Standard modern browsers (Chrome, Edge, Firefox, Safari)

- Standard Web APIs with robust capability sniffing (`@engine/bridge/*`) — detect the capability, not
  the browser name.
- Primary storage: `SQLite WASM` backed by `OPFS` when available; fallback to `IndexedDB` (`IDB`) with
  transactional safety, quota recovery, and portable export/restore.
- File exports: use the Web Share API (`navigator.share`) when available, falling back to programmatic
  `Blob` downloads.

### 2. Android WebView hybrid shell (APK)

- Detect the native bridge via `window.AndroidBridge` / `window.pedigreeNative`.
- Native printing: forward styled HTML to `PrintBridge.kt` for high-resolution offscreen rendering and
  system print spooling.
- Native backup vault: replicate encrypted/binary snapshots to native app storage
  (`NativeBackupVault.kt`).
- Hardware back button: intercept Android system back navigation via `BackNavigationBridge.kt`.

### 3. Apple (iOS / macOS) and desktop shells (Electron / Tauri)

- Provide standard bridge abstractions (`@engine/bridge/*`) that native containers implement without
  modifying core application code.
- Adapt feature detection for desktop windowing, local filesystem permissions and native menus.

### 4. iOS storage is not a browser-storage problem

WebKit evicts `IndexedDB` and `localStorage`, so a native Apple container routes persistence through
the bridge to native SQLite instead. The eviction list, the mandatory route and desktop parity:
[`IOS_STORAGE_ROUTING.md`](./IOS_STORAGE_ROUTING.md), and `AGENTS.md` §4.2 for the rule.

### 5. What this page does not hold

The rule that survives in `AGENTS.md` §4.1 is the one that has to bite before the first edit: shells
are reached through `@engine/bridge/*`, never rewritten per platform. Anything that would make a
feature import a shell-specific module is a bug in the feature, not a gap in this page.
