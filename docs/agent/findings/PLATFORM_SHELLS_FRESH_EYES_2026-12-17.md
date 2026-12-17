SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Platform shells and bridge contracts fresh-eyes read — 2026-12-17

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

This is a read-only check of
[`docs/agent/rules/PLATFORM_SHELLS.md`](../rules/PLATFORM_SHELLS.md) on fresh `origin/main`
`e8e1c3aaa` (`e8e1c3aaa445bc900be7543c7da44d62abd70bb9`). All 50 lines (36 non-blank) were read
word for word. Each path, file name, symbol, command, behaviour, state, quoted wording and pointer
was checked against the current tree, `AGENTS.md` §4.1 and §4.2, `@engine/bridge/*`,
`@engine/storage/*`, `src/storage/*`, `src/native/pedigreeBridge.ts`,
`src/utils/webFileActions.ts`, the Android, Apple and desktop wrapper files, and the linked pages.
The round's fresh-eyes findings-page shape was used; `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md` was
read through GitHub raw (HTTP 200, 11,422 B). The public bridge repo is `AskKim/staging` (HTTP 200;
the old `AskKim/Misc` returns 301); the page names neither, so the rename changes nothing here. The
source page was not edited; docs only. No code, copy, workflow, deploy file or other rules page
changed.

**Result: 5 breaks.**

| Lines | What the page says | What the tree shows | Proposed wording |
| --- | --- | --- | --- |
| 16 | `**Last-Edited:** 2026-12-03`. | The page was created in `84613ce19` on 2026-12-03, then edited twice on 2026-12-08 (`6b06b74ff` cut 3 insertions / 9 deletions; `fb5d5a8d5` changed 4 insertions / 4 deletions) and moved into `rules/` by `ad82a13d3` on 2026-12-14. The date is stale against both the last prose edit and the last change. | "Set `**Last-Edited:**` to 2026-12-14 (latest change; the last prose edits were 2026-12-08)." |
| 18-19 | "The rule — capability sniffing in `@engine/bridge/*`, never a platform or user-agent check, and no shell-specific import in `@features/*` or `@domain/*` — is [`AGENTS.md` §4.1]..." | `AGENTS.md:85` says "never a platform or user-agent check **in feature code**". The bridge itself does use a platform/UA fallback: `src/engine/bridge/platformBridge.ts:162` tests `/iPhone\|iPad\|iPod/i` against `userAgent`, and `src/utils/webFileActions.ts:90` detects iOS by UA; the unqualified "never" is false. | "Insert `in feature code`: `never a platform or user-agent check in feature code`." |
| 28-29 | "File exports: use the Web Share API (`navigator.share`) when available, falling back to programmatic `Blob` downloads." | `src/engine/bridge/platformBridge.ts:416-437` tries `navigator.share` only when `options.mode === 'share'`; `mode: 'save'` goes straight to the Blob download at lines 439-451. `src/utils/webFileActions.ts:574-578` requires both `navigator.share` and `navigator.canShare` for share actions, while save paths call `triggerBlobDownloadWithOpfsScratchpad` / `downloadBinaryFile` (lines 299-313, 440-457). `src/native/pedigreeBridge.ts:492-517` likewise shares only for `mode === 'share'`. Save exports do not use Web Share. | "File exports: Save actions write a `Blob` download (or the native bridge); Share actions use the Web Share API (`navigator.share`) when available and fall back to a `Blob` download." |
| 36-37 | "Native backup vault: replicate encrypted/binary snapshots to native app storage (`NativeBackupVault.kt`)." | `NativeBackupVault.kt` writes raw snapshot bytes into `filesDir/pedigree-vault/` (formats `json`, `sqlite`, `zip` or `bin`; SHA-256 dedup; five-snapshot rotation at `MAX_RETAINED_SNAPSHOTS = 5`) and does not encrypt them. The only caller, `src/hooks/workspaceStore/useBackupExports.ts:109-156`, sends `JSON.stringify(hydratedSnapshot)` encoded as UTF-8 with `format: 'json'` and no passphrase. Passphrase encryption exists for export files (`src/storage/passphraseCrypto.ts`, `src/domain/encryptedExport.ts`) but is not used by the vault mirror. | "Native backup vault: mirror unencrypted backup snapshots to native app storage (`NativeBackupVault.kt`), keeping the latest five." |
| 8-9, 40-44 | Part 1 says "the Apple and desktop containers that come later"; section 3 describes Apple and desktop shells only in future terms. | The Windows Tauri shell already exists in `desktop-wrapper/src-tauri/` (Tauri v2 `Cargo.toml`, `main.rs`, `lib.rs` and bridge commands), with `.github/workflows/build-windows-installer.yml` and `docs/plans/workorder-windows-installer.yaml`; `desktop-wrapper/README.md` §3 documents the Windows shell Phase 1, and `docs/agent/state/windows-shell-phase-1-2026-12-17.md` records its fixes. `apple-wrapper/` is still contracts only and `ios-wrapper/` is a placeholder; Electron remains a contract fallback in `desktop-wrapper/README.md` and `BRIDGE_CONTRACT.md`. | "Part 1: name the Windows Tauri desktop shell in `desktop-wrapper/` and say only Apple and other desktop containers come later. Section 3: add that the Windows Tauri shell implements the desktop bridge (`exportBinary`, `printDocument`, native storage, external links, OAuth) and Electron remains a fallback contract." |

### Fix status (2026-12-17 fix work order)

All 5 breaks were re-checked against fresh `origin/main`
`2f4860172aff2377dee1800df5e2a56295ddfe75` right before the edit. All 5 were still present; none was
moot. The source page was fixed in `7a95776650268b7bd44c9fd6c7b22833e7c5d40f` (`7a9577665`,
`fix(rules): apply PLATFORM_SHELLS fresh-eyes fixes`): one file changed, 14 insertions and 11
deletions, blob `1f1a8810` to `66cd5be09`, 50 to 53 lines (36 to 39 non-blank). No app code, copy,
gate, workflow or other rules page changed. The unrelated pre-existing `check:doc-index`
`COVERAGE_DARK_LINES.md` references in `COVERAGE.md` were left alone.

| Break | Lines | Status | Re-check on fresh `origin/main` `2f4860172` |
| --- | --- | --- | --- |
| 1 | 16 | Fixed in `7a9577665` | `Last-Edited` is now 2026-12-14; history still shows `ad82a13d3` on 2026-12-14 as the latest change and `fb5d5a8d5`/`6b06b74ff` on 2026-12-08 as the last prose edits. |
| 2 | 18-19 | Fixed in `7a9577665` | The rule now says “never a platform or user-agent check in feature code”; `AGENTS.md:85` still carries the same qualifier, and the UA fallbacks at `platformBridge.ts:162` and `webFileActions.ts:90` are unchanged. |
| 3 | 28-29 | Fixed in `7a9577665` | Save and Share actions are now separated; `platformBridge.ts:417` and `pedigreeBridge.ts:496` still gate Web Share on `mode === 'share'`, `webFileActions.ts:577-578` still requires `navigator.share` and `navigator.canShare`, and save paths still use Blob downloads. |
| 4 | 36-37 | Fixed in `7a9577665` | The vault line now says “mirror unencrypted backup snapshots ... keeping the latest five”; `NativeBackupVault.kt` still keeps five snapshots, and `useBackupExports.ts:151` still sends `format: 'json'` with no passphrase or encryption. |
| 5 | 8-9, 40-44 | Fixed in `7a9577665` | Part 1 now names the Windows Tauri shell in `desktop-wrapper/`; section 3 names its desktop bridge and the Electron fallback. Re-checked on fresh `main`: `desktop-wrapper/src-tauri/Cargo.toml` (`Thin Tauri v2 Windows shell`), `src/main.rs`, `src/lib.rs`, `.github/workflows/build-windows-installer.yml`, `docs/plans/workorder-windows-installer.yaml`, `desktop-wrapper/README.md` (Windows shell Phase 1; Tauri preferred, Electron fallback), and `docs/agent/state/windows-shell-phase-1-2026-12-17.md` (Last-Edited 2026-12-17; five Phase 1 defect rows) all exist. `apple-wrapper/README.md` is still upcoming and `ios-wrapper/README.md` is a placeholder. |

**Left open: none.**

### What matched

- Header and shape: SPDX header, title `Platform shells and bridge contracts`, Part 1 and Part 2
  headings, 50 lines and 36 non-blank match; the page's blob is
  `1f1a881035c1f6f5009cbb25f323bc8a39af61d0`.
- `AGENTS.md` §4.1 heading at line 84 and §4.2 heading at line 87 exist; both link anchors resolve.
  `IOS_STORAGE_ROUTING.md` exists and holds the eviction list, mandatory native SQLite route and
  desktop parity. The page names no old `AskKim/Misc` or new `AskKim/staging` reference.
- `@engine/bridge/*` has seven files (`index.ts`, `platformBridge.ts`,
  `platformBridge.interface.ts`, `desktopBridgeAdapter.ts`, `nativeOAuth.ts` and two test files);
  `PlatformShellType` covers `web-browser`, `android-webview`, `ios-wkwebview`,
  `desktop-electron`, `desktop-tauri` and `unknown`. Feature and domain code do not import
  shell-specific modules; the only feature import is the type-level `IPlatformBridge` in
  `src/features/document-export/htmlPrintPackage.ts:16`, and domain imports are test-only types.
- Browser storage matches: `src/storage/databaseStore.ts` uses OPFS `/db/pedigree_master.sqlite`
  (`DATABASE_OPFS_NAMESPACE = 'db'`, `DATABASE_FILE_NAME = 'pedigree_master.sqlite'`), migrates an
  earlier IndexedDB copy once, and falls back to IndexedDB at lines 172 and 312; `sql.js` SQLite
  WASM runs through `SqliteWasmStorageAdapter`/`WebSqliteAdapter`. `sqliteIdbPersistence.ts:136`
  implements quota recovery and `idbSetAtomic` uses IndexedDB transactions. Portable export/restore
  exists in `src/engine/storage/resilientStorageAdapter.ts` (portable bundle) and the raw `.sqlite`
  export/import adapter seam.
- File export behaviour is as described in break 3: Web Share is for explicit share actions only,
  with Blob download fallback; save actions always use Blob downloads or the native bridge.
- Android files and behaviours match the page except the vault wording: `PrintBridge.kt`,
  `NativeBackupVault.kt` and `BackNavigationBridge.kt` exist. `PrintBridge.kt` renders supplied
  `htmlContent` in an offscreen JavaScript-disabled WebView and hands the document to
  `PrintManager`; `BackNavigationBridge.kt` registers an `OnBackPressedCallback` and coordinates
  `NATIVE_BACK` with the page. `MainActivity.kt:445-490,947` registers `window.pedigreeNative` via
  `WebViewCompat.addWebMessageListener` and explicitly rejects `addJavascriptInterface`;
  `src/engine/bridge/platformBridge.ts:101-117` probes `window.AndroidBridge` first and then the
  configured `nativeBridgeKey` (`pedigreeNative` in `src/app/pedigreeAppWiring.ts:109`), while
  `src/native/pedigreeBridge.ts:270-287` recognises `window.pedigreeNative` and the WebKit
  `pedigreeNative` handler. Both names are therefore still accepted for detection, and the current
  APK exposes `window.pedigreeNative`. `NativeBackupVault.kt` mirrors snapshots into
  `filesDir/pedigree-vault/` with SHA-256 dedup and five-snapshot rotation; break 4 records that
  the mirrored snapshot is not encrypted.
- Apple and desktop wrappers match the contract claim, but not the "come later" claim: Apple has
  only `apple-wrapper/` contracts plus `ios-wrapper/` placeholder, while `desktop-wrapper/src-tauri/`
  is a real Tauri v2 Windows shell. `src/engine/bridge/desktopBridgeAdapter.ts` detects
  `window.__TAURI_INTERNALS__`/`window.__TAURI__` or `window.electronAPI`; `desktop-wrapper/README.md`
  names Tauri as preferred, Electron as fallback; `.github/workflows/build-windows-installer.yml`
  is the manual installer workflow. Break 5 records the stale future wording.
- iOS storage routing matches: `src/engine/bridge/platformBridge.ts:269` sets
  `requiresIosStorageBridge = shell === 'ios-wkwebview'`; `resilientStorageAdapter.ts:122-136` routes
  that case to `NativeBridgeStorageAdapter` and refuses browser-storage fallback;
  `src/app/pedigreeAppWiring.ts:225-249` routes `WebSqliteAdapter` through the native backing store;
  `IOS_STORAGE_ROUTING.md` and `AGENTS.md` §4.2 state the eviction list, mandatory route and desktop
  parity.

### Notes and what could not be verified

- `Last-Edited` history: `84613ce19` (2026-12-03) created the page; `6b06b74ff` and `fb5d5a8d5`
  (2026-12-08) changed its prose; `ad82a13d3` (2026-12-14) moved it into `docs/agent/rules/`.
- `window.AndroidBridge` is still accepted by the `@engine/bridge` capability probe, but the current
  Android wrapper registers only `window.pedigreeNative` (the origin-locked `WebMessageListener`)
  and rejects `addJavascriptInterface` (`MainActivity.kt:61,445-490`, `build.gradle.kts:39,66`).
  The page's `window.AndroidBridge` / `window.pedigreeNative` wording matches the probe and
  `AGENTS.md:85`; no change proposed beyond break 2.
- "Adapt feature detection for desktop windowing, local filesystem permissions and native menus"
  is future-oriented contract wording; the Windows Tauri shell's current capabilities are its
  bridge commands and tray Back event, and Apple remains uncontracted beyond the wrapper specs.
- Full `npm run verify` and `npm run build` were not run; this was a docs-only read. The standing
  checks ran on this branch before landing; results are in the landing report.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Fresh `origin/main` `e8e1c3aaa445bc900be7543c7da44d62abd70bb9` (`e8e1c3aaa`), fetched
on 2026-12-17. `docs/agent/rules/PLATFORM_SHELLS.md` blob
`1f1a881035c1f6f5009cbb25f323bc8a39af61d0`, 50 lines (36 non-blank). The source page was not
edited; only this findings page and its two README rows were added. No code, copy, gate, workflow
or other rules page changed.

**Commands and probes.**

| Check | Result |
| --- | --- |
| `git fetch origin +refs/heads/main:refs/remotes/origin/main` and `git log -1 origin/main` | `e8e1c3aaa445bc900be7543c7da44d62abd70bb9`, 2026-12-17T17:20:57Z |
| `wc -l`, non-blank count, `git rev-parse HEAD:...` | 50 lines, 36 non-blank; blob `1f1a881035c1f6f5009cbb25f323bc8a39af61d0` |
| `npm run rules:load` | PASS; receipt `/tmp/pf-rules-receipt.e3956f0e850f.json` |
| `AskKim/buffy` raw `agent/IDLE_WORK_SHAPES.md`; `AskKim/staging` and `AskKim/Misc` HTTP probes | HTTP 200, 11,422 B; staging HTTP 200; old Misc HTTP 301 |
| `git log --follow --format=... -- docs/agent/rules/PLATFORM_SHELLS.md` | `ad82a13d3` 2026-12-14 move; `fb5d5a8d5` and `6b06b74ff` 2026-12-08 edits; `84613ce19` 2026-12-03 creation |
| `AGENTS.md` heading/rule probe | §4.1 at line 84 and §4.2 at line 87; line 85 contains `never a platform or user-agent check in feature code` |
| Feature/domain import probe | only `@engine/bridge` type import in `src/features/document-export/htmlPrintPackage.ts:16`; domain imports are test-only types |
| Bridge/platform probes (`src/engine/bridge/*`, `platformBridge.ts`, `desktopBridgeAdapter.ts`) | `@engine/bridge` has 7 files; `PlatformShellType` includes browsers, Android, iOS, Electron and Tauri; capability probe accepts `window.AndroidBridge` and configured `pedigreeNative`; bridge UA fallback at `platformBridge.ts:162` |
| Browser storage probes (`databaseStore.ts`, `sqliteIdbPersistence.ts`, `resilientStorageAdapter.ts`, `webSqliteAdapter.ts`) | OPFS `/db/pedigree_master.sqlite` first, IndexedDB fallback, quota recovery and atomic transactions, portable bundle export/restore; matches |
| File export probes (`platformBridge.ts`, `webFileActions.ts`, `pedigreeBridge.ts`) | Web Share only for `mode === 'share'`; save mode downloads; share helper requires `navigator.share` and `navigator.canShare`; break 3 confirmed |
| Android probes (`android-wrapper/.../wrapper/*.kt`, `MainActivity.kt`, `build.gradle.kts`, `src/native/pedigreeBridge.ts`, `useBackupExports.ts`) | `window.pedigreeNative` via `WebMessageListener`; `PrintBridge`, `NativeBackupVault`, `BackNavigationBridge` exist; vault mirrors unencrypted JSON snapshot and keeps 5; break 4 confirmed |
| Desktop/Apple wrapper probes | `apple-wrapper/` contracts only; `ios-wrapper/` placeholder; `desktop-wrapper/src-tauri/` Tauri v2, Windows installer workflow and plan exist; break 5 confirmed |
| iOS storage probes (`resilientStorageAdapter.ts`, `pedigreeAppWiring.ts`, `platformBridge.ts`, `IOS_STORAGE_ROUTING.md`) | `requiresIosStorageBridge` routes through `NativeBridgeStorageAdapter`; links and AGENTS §4.2 match |
| `npm run audit:docs -- --check`, `npm run verify:agent-doc-links`, `git diff --check` | run on this branch before landing; results are in the landing report |

**Line-by-line coverage.**

| Lines | Checked | Result |
| --- | --- | --- |
| 1-13 | SPDX, title, Part 1 intro, AGENTS §4.1 pointer | header and pointer match; Part 1 desktop "come later" is stale (break 5 at 8-9) |
| 14-20 | Part 2 header, Last-Edited, rule summary, canonical-source link | link resolves; date stale (break 1); rule drops "in feature code" (break 2) |
| 22-29 | Browser list, capability sniffing, storage lanes, file exports | browser/storage claims match; file export claim is overbroad (break 3) |
| 31-38 | Android bridge detection, print, vault, back button | bridge globals and three Kotlin files match; vault "encrypted" claim is false (break 4) |
| 40-44 | Apple/desktop shells, bridge abstractions, desktop features | bridge abstraction and adapter match; Windows Tauri shell already exists (break 5) |
| 46-50 | iOS storage eviction, native SQLite route, links | `IOS_STORAGE_ROUTING.md` and AGENTS §4.2 match; links resolve |

**Checks for this findings page.** On this branch before landing: `npm run audit:docs -- --check`,
`npm run verify:agent-doc-links`, and `git diff --check`; counts and exit codes are in the landing
report. No source-page edit, code or copy change.
