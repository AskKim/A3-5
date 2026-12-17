SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# iOS storage routing fresh-eyes read — 2026-12-17

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

This is a read-only check of
[`docs/agent/rules/IOS_STORAGE_ROUTING.md`](../rules/IOS_STORAGE_ROUTING.md) on fresh `origin/main`
`ec044ddaeea0727f1234c2ec210fca75bb2fc3e7` (`ec044ddae`), fetched on 2026-12-17. All 37 lines
(25 non-blank) were read in one pass; no part was skipped. Every path, file name, command, gate,
state, quoted word and pointer was checked against the current tree, and the reusable fresh-eyes
read shape in `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md` was read (HTTP 200). The page names no
bridge repository, so no `AskKim/Misc` or `AskKim/staging` reference needed a name change; the
current public name `AskKim/staging` was used wherever a bridge-repo check applied. The source page
was not edited; docs only. No code or copy changed.

**Result: 5 breaks.**

| Lines | What the page says | What the tree shows | Fix in one sentence |
| --- | --- | --- | --- |
| 8-9, 22-23 | "Apple's browser can erase a website's saved data after seven days without a visit" and "Apple `WebKit` purges all client-side storage for sites unvisited for 7 days under Intelligent Tracking Prevention (`ITP`)." | [`OLD_DEVICE_AND_BROWSER_FLOOR.md`](../rules/OLD_DEVICE_AND_BROWSER_FLOOR.md):40-43 says every iOS browser — Chrome, Firefox and Edge as much as Safari — has to use Apple's engine, so this is a rule of the phone, not one browser. `:146-148` says ITP deletes all script-writable storage after seven days **of browser use** without user interaction on the site; the clock counts days the browser was used, not calendar days, and one tap resets it. | Say every iOS browser uses WebKit and ITP deletes script-writable storage after seven days of browser use without user interaction; one tap resets the clock. |
| 19-24 | "On iOS (`WebKit` / Safari / PWA / `WKWebView`), browser-managed storage (`IndexedDB`, Web SQL and `localStorage`) is subject to aggressive automated eviction", and "Apple `WebKit` purges all client-side storage for sites unvisited for 7 days under Intelligent Tracking Prevention (`ITP`)." | `OLD_DEVICE_AND_BROWSER_FLOOR.md:146-147` names the stores as `IndexedDB`, `localStorage`, service worker registrations and Cache Storage; `ios-wrapper/BRIDGE_CONTRACT.md:5` adds OPFS inside transient containers. `OLD_DEVICE_AND_BROWSER_FLOOR.md:149-154` says a web app added to the Home Screen is exempt from the seven-day deletion rule, but the system still evicts it under storage pressure or a full disk, `navigator.storage.persist()` is refused in a Home Screen app, and deleting the icon deletes its data. `Web SQL` appears in no other current tree rule, finding, wrapper or engine file; the corrected rule page gives the fuller account, while older wording survives in `AGENTS.md:88` and `apple-wrapper/WKWebViewSQLiteContract.md:4`. | State the Home Screen web-app exemption and that pressure or a full disk still evicts it, and list the current script-writable stores (including service worker registrations and Cache Storage, plus OPFS in transient containers) without Web SQL. |
| 33-35 | "reached through the `IStorageAdapter` seam in `@engine/bridge/*`" | `IStorageAdapter` is defined in `src/engine/storage/storageAdapter.interface.ts:76` and implemented by `NativeBridgeStorageAdapter` in `src/engine/storage/nativeBridgeStorageAdapter.ts:56`. `@engine/bridge/*` holds only the optional `invokeStorageBridge` method on `IPlatformBridge` (`src/engine/bridge/platformBridge.interface.ts:155`, `src/engine/bridge/platformBridge.ts:712-740`, and desktop forwarding in `src/engine/bridge/desktopBridgeAdapter.ts:34-35,64-66,209-220,286`); no `IStorageAdapter` symbol exists in `src/engine/bridge/*`. `AGENTS.md:88` uses the same shorthand `@engine/bridge/* -> IStorageAdapter`. | Say the `IStorageAdapter` seam lives in `@engine/storage` (`storageAdapter.interface.ts`), implemented by `NativeBridgeStorageAdapter` (`nativeBridgeStorageAdapter.ts`), which calls `PlatformBridge.invokeStorageBridge` in `@engine/bridge/*`. |
| 33-35 | "Native `SQLite` lives in the app sandbox — `Documents/` or the Application Support container — reached through the `IStorageAdapter` seam ... so offline registries and records survive OS eviction policies permanently." | `apple-wrapper/README.md:4` calls the Apple Wrapper an "upcoming lightweight native shell (written in Swift)"; `apple-wrapper/` holds only `README.md`, `BRIDGE_CONTRACT.md` and `WKWebViewSQLiteContract.md`, and `ios-wrapper/README.md:1,9` is a placeholder whose `BRIDGE_CONTRACT.md` is a superseded draft. No Swift source or Apple shell build exists. The paths themselves match the current contracts: `apple-wrapper/WKWebViewSQLiteContract.md:9-10` gives iOS `applicationSupportDirectory` or `documentDirectory`, excluded from `Caches/`, and the macOS Application Support path; `apple-wrapper/README.md:15` gives `Application Support/` or `Documents/`. The TypeScript side is implemented: `platformBridge.ts:147-169,269` detects `ios-wkwebview` and sets `requiresIosStorageBridge`; `resilientStorageAdapter.ts:122-145` returns `NativeBridgeStorageAdapter` for iOS; `pedigreeAppWiring.ts:192-195,240-245` routes captured ideas and the SQLite backing store. | Say this is the required route for the upcoming Apple `WKWebView` wrapper whose contracts live in `apple-wrapper/`, not an existing native shell, and note `ios-wrapper/` is a placeholder and its draft is superseded. |
| 36-37 | "Desktop shells (Electron / Tauri) use the same adapter seam with their own filesystem permission model; the bridge contract is unchanged, only the host implementation differs." | `desktop-wrapper/README.md:35` says "Storage: Option A stays in place — SQLite WASM + OPFS in WebView2." `docs/plans/workorder-windows-installer.yaml:24` says Option A storage on Windows is SQLite WASM + OPFS in WebView2 and `exportPortableStorageBundle` exists for a later switch to `NativeBridgeStorageAdapter`. `desktop-wrapper/src-tauri/src/shell_naming.rs:72-73` says `NativeBridgeStorageAdapter` would pass `app_core:<key>` (a colon), which the rule refuses; that path is dormant on Windows because OPFS is chosen first. `resilientStorageAdapter.ts:155-184` pushes OPFS before the native bridge. The desktop contract does list `invokeStorageBridge`/`bridge_storage_op` (`desktop-wrapper/BRIDGE_CONTRACT.md:10,18`), and `desktopBridgeAdapter.ts:286` wires the Tauri call, but `desktop-wrapper/README.md:16` calls Electron a fallback and the Windows shell uses OPFS. | Say the Windows Tauri shell keeps SQLite WASM + OPFS in WebView2 and exposes a dormant `bridge_storage_op`; Electron remains a fallback contract, and desktop does not currently use the native storage seam. |

### Fix status (2026-12-17 fix work order)

All 5 breaks were re-checked against fresh `origin/main`
`980ae539cc8d06c0a8648413e48cc74ed4aa9e5a` right before the edit; `df92cd1d2` is in its history, so
the fresh `OLD_DEVICE_AND_BROWSER_FLOOR.md` wording was used for breaks 1 and 2. All 5 were still
present; none was moot. The source page was fixed in
`d7aa784907d1916c772a3c62f7154de18c2aa727` (`d7aa78490`,
`fix(rules): apply IOS_STORAGE_ROUTING fresh-eyes fixes`): one file changed, 22 insertions and 13
deletions, blob `7d858403a` to `06a408749`, 37 to 46 lines (25 to 34 non-blank). No app code
logic, user-facing copy, gate, workflow or other rules page changed. One owner-register evidence
anchor in `src/domain/humanAttentionRegister.ts` (`proof-ios-iphone-15`) was updated from the removed
quote to `added to the Home Screen is exempt from the seven-day rule` in
`bffc2b2417325ba7fdfcd128a5672e1b793a1a63` (`bffc2b241`) to keep `verify:human-register` green after
the first queue branch was quarantined for that gate.

| Break | Lines before fix | Status | Re-check on fresh `origin/main` `980ae539c` |
| --- | --- | --- | --- |
| 1 | 8-9, 22-23 | Fixed in `d7aa78490` | Fresh `OLD_DEVICE_AND_BROWSER_FLOOR.md:40-44,146-148` still says every iOS browser — Chrome, Firefox and Edge as much as Safari — uses Apple's engine and ITP deletes script-writable storage after seven days of browser use without interaction; the clock counts days the browser was used, not calendar days, and one tap resets it. The page now says this in Part 1 and in the eviction bullet. |
| 2 | 19-24 | Fixed in `d7aa78490` | Fresh `OLD_DEVICE_AND_BROWSER_FLOOR.md:146-154` still names `IndexedDB`, `localStorage`, service worker registrations and Cache Storage, exempts a Home Screen web app from the seven-day rule, and says storage pressure or a full disk still evicts it, `navigator.storage.persist()` is refused there, and deleting the icon deletes the data; `ios-wrapper/BRIDGE_CONTRACT.md:5` still names OPFS in transient containers. The page now lists those stores, drops Web SQL and the blanket PWA claim, and states the Home Screen exemption and pressure eviction. |
| 3 | 33-35 | Fixed in `d7aa78490` | Fresh tree still defines `IStorageAdapter` at `src/engine/storage/storageAdapter.interface.ts:76`, implements it in `NativeBridgeStorageAdapter` at `src/engine/storage/nativeBridgeStorageAdapter.ts:56`, and exposes `PlatformBridge.invokeStorageBridge` at `src/engine/bridge/platformBridge.ts:712`; no `IStorageAdapter` symbol is in `src/engine/bridge/*`. The page now gives `@engine/storage`, the adapter file and the bridge call. |
| 4 | 33-35 | Fixed in `d7aa78490` | Fresh `apple-wrapper/` still holds only `README.md`, `BRIDGE_CONTRACT.md` and `WKWebViewSQLiteContract.md`; `apple-wrapper/README.md:4` calls the wrapper upcoming; `ios-wrapper/README.md:1,9` calls its folder a placeholder and its draft superseded; `WKWebViewSQLiteContract.md:9-10` still gives Application Support or Documents and the macOS path. The page now calls it the upcoming Apple `WKWebView` wrapper whose contracts live in `apple-wrapper/`, and notes the `ios-wrapper/` placeholder and superseded draft. |
| 5 | 36-37 | Fixed in `d7aa78490` | Fresh `desktop-wrapper/README.md:35` still keeps Option A SQLite WASM + OPFS in WebView2; `docs/plans/workorder-windows-installer.yaml:24` still calls the switch to `NativeBridgeStorageAdapter` later; `desktop-wrapper/src-tauri/src/shell_naming.rs:72-73` still says the colon-scoped key is refused and the path is dormant; `desktop-wrapper/BRIDGE_CONTRACT.md:10,18` still lists `invokeStorageBridge` and `bridge_storage_op`; `desktop-wrapper/README.md:16` still calls Electron a fallback. The page now says desktop shells do not currently use the native seam, the Windows Tauri shell keeps SQLite WASM + OPFS and a dormant `bridge_storage_op`, and Electron remains a fallback contract. |

**Left open: none.**

### What matched

- Shape and history: SPDX header on lines 1-2, title on line 4, both PART 1 and PART 2 headings, 37
  lines (25 non-blank), and blob `7d858403a0a45d6bf86097cd7987721f7b714014`. History is the move
  `ad82a13d3` on 2026-12-14, content edits `fb5d5a8d5` and `6b06b74ff` on 2026-12-08, and earlier
  edits `a867160e3` and `3b63d5491` on 2026-12-02. The page has no Last-Edited field.
- Links and pointers: both Markdown links point to [`AGENTS.md` §4.2](../../../AGENTS.md#42-ios-native-bridge--native-sqlite-storage-routing-guardrail),
  the heading exists at `AGENTS.md:87`, and the anchor resolves. The page is indexed in
  `docs/README.md:596` and `docs/agent/README.md:334`; both existing descriptions match its topic.
  The page names no command or gate, and no bridge repository name appears.
- Eviction pressure and durability: line 24's memory or disk pressure matches
  `OLD_DEVICE_AND_BROWSER_FLOOR.md:152` (storage pressure or a full disk); lines 26-27's statement
  that a registry living only in WebKit storage is not durable matches `:157-163` ("no browser API
  on iOS survives eviction without a shell").
- Sandbox paths: `Documents/` or Application Support matches `apple-wrapper/README.md:15`,
  `apple-wrapper/WKWebViewSQLiteContract.md:9-10` and `ios-wrapper/README.md:16-17`.
- JavaScript iOS routing: `PlatformBridge` detects `ios-wkwebview` from the native message handler or
  a non-Safari iPhone/iPad UA (`platformBridge.ts:147-169`) and sets `requiresIosStorageBridge`
  (`:269`); `resilientStorageAdapter.ts:122-145` routes iOS to `NativeBridgeStorageAdapter`, and
  `pedigreeAppWiring.ts:192-195,240-245` uses it for captured ideas and the SQLite backing store.
  Rolling backups remain in IndexedDB (`src/storage/storageProtection.ts:88-90`), but the page
  claims durability for registries and records, not for the rolling backups.
- Desktop contract surface: `desktop-wrapper/BRIDGE_CONTRACT.md:10,18` lists the Electron
  `invokeStorageBridge` preload call and the Tauri `bridge_storage_op` command, and
  `desktopBridgeAdapter.ts:175-299` forwards both; the live Windows storage choice is the break
  above.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Fresh `origin/main` `ec044ddaeea0727f1234c2ec210fca75bb2fc3e7` (`ec044ddae`), fetched on
2026-12-17 at branch prep. `origin/main` moved from `1f07c9808` to `ec044ddae` before the branch was
cut; `docs/agent/rules/IOS_STORAGE_ROUTING.md` has the same blob `7d858403...` on both tips, and the
cited source files did not change between them. Read-only on the source page; docs only; no code,
copy, gate or test changed.

**Commands and probes.**

| Check | Result |
| --- | --- |
| `npm run rules:load` | PASS; receipt `/tmp/pf-rules-receipt.e3956f0e850f.json` |
| `git fetch origin main` | fresh `origin/main` `ec044ddaeea0727f1234c2ec210fca75bb2fc3e7`; branch cut from it |
| Work shape fetch | `https://raw.githubusercontent.com/AskKim/buffy/main/agent/IDLE_WORK_SHAPES.md` HTTP 200, 11,422 bytes |
| Target read | all 37 lines / 25 non-blank in one pass; blob `7d858403a0a45d6bf86097cd7987721f7b714014`; two links resolve; no repo name |
| Source history | `git log --follow`: `ad82a13d3` move 2026-12-14; `fb5d5a8d5`, `6b06b74ff` 2026-12-08; `a867160e3`, `3b63d5491` 2026-12-02 |
| Eviction probe | `OLD_DEVICE_AND_BROWSER_FLOOR.md:40-43,146-154`; `apple-wrapper/WKWebViewSQLiteContract.md:4`; `apple-wrapper/README.md:6,15`; `ios-wrapper/README.md:16-17`; `ios-wrapper/BRIDGE_CONTRACT.md:5`; `rg -i 'web sql\|websql'` finds no current tree match outside this source page |
| Seam probe | `storageAdapter.interface.ts:76`; `nativeBridgeStorageAdapter.ts:56`; `platformBridge.ts:712-740`; `platformBridge.interface.ts:155`; `desktopBridgeAdapter.ts:34-35,64-66,209-220,286`; no `IStorageAdapter` in `src/engine/bridge/*` |
| iOS wiring probe | `platformBridge.ts:147-169,269`; `resilientStorageAdapter.ts:122-145,160,167,173,180,184`; `pedigreeAppWiring.ts:192-195,240-245`; `storageProtection.ts:88-90` |
| Apple shell state probe | `find apple-wrapper ios-wrapper`: only three `apple-wrapper/` docs and two `ios-wrapper/` docs; `apple-wrapper/README.md:4` calls it upcoming; `ios-wrapper/README.md:1,9` placeholder and superseded draft |
| Desktop storage probe | `desktop-wrapper/README.md:16,35`; `docs/plans/workorder-windows-installer.yaml:24`; `desktop-wrapper/src-tauri/src/shell_naming.rs:72-73`; `desktop-wrapper/BRIDGE_CONTRACT.md:10,18`; `desktop-wrapper/src-tauri/src/lib.rs:322-374` |
| Existing index rows | `docs/README.md:596`; `docs/agent/README.md:334`; new findings page and two README rows only |
| `npm run audit:docs -- --check` | run on this branch before landing; results are in the landing report |
| `npm run verify:agent-doc-links` | run on this branch before landing; results are in the landing report |
| `git diff --check` | run on this branch before landing; results are in the landing report |

**Line-by-line coverage.**

| Lines | Checked | Result |
| --- | --- | --- |
| 1-15 | SPDX, title, PART 1 promise, PART 2 pointer and link | Header, headings and §4.2 anchor match; seven-day "without a visit" wording is break 1 |
| 17-27 | WebKit eviction heading, iOS contexts, store list, ITP and pressure bullets, durability sentence | Timing wording is break 1; PWA exemption and store list are break 2; pressure and durability sentences match |
| 29-37 | Mandatory native SQLite routing heading, §4.2 link, sandbox paths, seam path, Apple wrapper state, desktop parity | Link and paths match; seam path is break 3; Apple wrapper state is break 4; desktop parity is break 5 |

**Checks for this findings page.** `npm run audit:docs -- --check`,
`npm run verify:agent-doc-links` and `git diff --check` run on this branch before landing; results
are in the landing report. No source-page edit, code or copy change.
