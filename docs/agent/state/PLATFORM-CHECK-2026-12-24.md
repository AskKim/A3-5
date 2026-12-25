<!-- SPDX-FileCopyrightText: 2024-2026 AskKim -->
<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->
# Platform Check | 2026-12-24 | Buffy (Freebuff) | AskKim/A3-5 origin/main 9b91d92eb + packages/engine 54dd577aa

SCORE: 82 (old 70; 14 rows: 9 PASS, 0 FAIL, 5 UNVERIFIED counted at half — all UNVERIFIED are named known limits)
HOST: Chromium 159 (Playwright 1.65.2 headless) | build dist 8,125,749 B, entry assets/index-Daruirr3.js, commit 9b91d92e, builtAt 2026-12-24T07:21:51.388Z | port ephemeral loopback (39295/42943)
MATRIX: full=opfs no-opfs=indexeddb no-bridge=ok
UPDATE: none (0 tags in this tree) -> 9b91d92eb | controller=UNVERIFIED caches=UNVERIFIED stale=UNVERIFIED
NATIVE: back=PASS (static order: modal priority 10, dialog fallback 5, route 0, native fallback 2 s exit) print=browser-preview-pass / device-UNVERIFIED ios-routing=UNVERIFIED

## PART 1 — FOR HUMANS

## Verdict

`SCORE: 82` — PASS over every row this machine can measure; 5 rows stay UNVERIFIED as named limits. Build served from `dist/` after `npm run build`; the three capability paths were driven in real Chromium and the browser print fallback was opened on the built app.

## PART 2 — FOR AI / DEVELOPERS

## Rows

| # | Check | State | Evidence |
| --- | --- | --- | --- |
| 1 | Build and serve host | PASS | `npm run build` → `precache 122 entries (4640.78 KiB)`; `dist/build.json` entry `assets/index-Daruirr3.js`, commit `9b91d92e`, `dev: false`; `du -sb dist` → `8125749`. |
| 2 | Full browser path (OPFS, `navigator.share` absent) | PASS | Chromium 159: OPFS `db/pedigree_master.sqlite` present; Settings lane label `SQLite + local files`; add `Platform Check Doe` + photo → save → reload → persisted; `Timestamped Full Backup` downloaded `pedigree-full-backup-2026-12-24-072816.json 8467B` (blob route, includes photo data); `shareApi=undefined`; page errors 0. `path=full engine=opfs export=blob errors=0`. |
| 3 | OPFS absent path (`navigator.storage.getDirectory` removed before boot) | PASS | Chromium 159 with `getDirectory` undefined: `opfsProbe.hasGetDirectory=undefined`, `dbFiles=[]`; Settings lane label `SQLite + IndexedDB`; add `Platform Check Doe` + photo → save → reload → persisted; `Timestamped Full Backup` downloaded `pedigree-full-backup-2026-12-24-072829.json 8467B` (blob, includes photo data); page errors 0. `path=no-opfs engine=indexeddb export=blob errors=0`. |
| 4 | Bridge absent path | PASS | Desktop Chromium has no `window.AndroidBridge` / `window.pedigreeNative`: same boot, save, photo, reload and blob export as row 2; `window.print` is a function and `Print or save PDF` opens the preview with `The Free Pedigree Project` and `Platform Check Doe`; no native vault is advertised (vault mirroring only runs when `nativeBridge.isNativeWrapper()`, `src/native/pedigreeBridge.ts:1321`). `path=no-bridge engine=opfs export=blob errors=0`. |
| 5 | Bridge present (static read) | PASS | `android-wrapper/.../MainActivity.kt:458-464` rejects `addJavascriptInterface` and registers one `WebViewCompat.addWebMessageListener` (`pedigreeNative`) gated on `isMainFrame && sourceOrigin == activeOrigin`; registered bridges `MainActivity.kt:130-152`: `NativeBackupVault`, `FileAndExportBridge`, `PrintBridge`, `ExternalNavigationBridge`, `ReminderScheduleBridge`, `IncomingFileBridge`, `BackNavigationBridge`; binary frames only to `PendingBinaryTarget` `EXPORT`/`VAULT` (`MainActivity.kt:478-500`). Narrow set, no free JS surface. INFO: `android-wrapper/README.md:16` still omits reminder scheduling and incoming-file handling. |
| 6 | Installed-client upgrade | UNVERIFIED | `git tag` lists 0 tags in this tree, so no older released build exists to install and move forward. To measure it: tag a release build, serve it in a worktree, install it, swap in this build and record `controllerchange`, the new version string and precache ownership. |
| 7 | Native back button handler order (static read) | PASS | `BackNavigationBridge.kt:36-59` attaches to `onBackPressedDispatcher`, sends `NATIVE_BACK`, waits 250 ms, then falls back to `webView.canGoBack()` or double-back exit. Page order: `src/App.tsx:255-292` registers species picker, shortcuts, help docs and calendar sync at priority 10 (LIFO); `src/App.tsx:292-307` registers open-dialog Escape close at priority 5; `src/hooks/useWorkspaceStore.ts:657-658` registers `stepBack` route unwinding at priority 0. Modal → dialog → route → native exit, no blank route. |
| 8 | Native print bridge (static) | PASS | `PrintBridge.kt:33-88` renders `REQUEST_PRINT` `htmlContent` in an offscreen JS-disabled WebView and sends it to `PrintManager`; `MainActivity.kt:602-604` dispatches `REQUEST_PRINT` to it. Registered and narrow. |
| 9 | Browser print fallback content | PASS | On the built app, `Print or save PDF` opened `Formal Pedigree (.HTM / PDF) — Platform Check Doe`; preview frame contains `The Free Pedigree Project` and `Platform Check Doe`; Share falls back to file save text (`Native file sharing is unavailable in this browser`). |
| 10 | Print output inside the wrapper (device) | UNVERIFIED | Needs an Android emulator or device with a print service to confirm the system print sheet renders the same app name and record identifier. |
| 11 | TalkBack / focus pass (owner) | UNVERIFIED | Phone-only screen-reader pass; needs a person on an Android device (`HUM-3`). |
| 12 | Native vault (owner, `HUM-3`) | UNVERIFIED | Encryption at rest and restore round trip are an owner device check; needs a device with the wrapper and a signing key. |
| 13 | iOS / WKWebView native SQLite routing | UNVERIFIED | `ios-wrapper/` still holds only `BRIDGE_CONTRACT.md` and `README.md`; no `WKWebView` shell or native SQLite code in this tree, so `AGENTS.md` §4.2 cannot be confirmed. Needs an iOS shell in the tree and a Mac/simulator. |
| 14 | Doc index rows and live docs | PASS | One row added to `docs/README.md`, `docs/agent/README.md` and `docs/agent/LIVE_DOCS.txt`; `npm run verify:live-docs` → `PASS — 406 docs page(s) under docs/ are named on docs/agent/LIVE_DOCS.txt (408 line(s))`; `npm run check:doc-index -- --gate` → `PASS — every state and findings page has its index row, no row is stale, and every rule-named page exists` (217 state, 65 findings, 0 findings). |

## Inventory

- **Host and build.** `npm run build` after `git submodule update --init --recursive packages/engine`; served the production `dist/` on a loopback port with the repo's build; Chromium 159 headless, 1280 × 900, service workers blocked for deterministic storage-path runs.
- **Capability matrix.** `full engine=opfs export=blob errors=0`; `no-opfs engine=indexeddb export=blob errors=0`; `no-bridge engine=opfs export=blob errors=0`. In every path the first record and its photo saved, survived a reload, and exported in a JSON backup containing photo data.
- **Installed-client upgrade.** No tags in this working copy; not measured.
- **Native shell.** Static read on `9b91d92eb`: one origin-locked `addWebMessageListener` channel, no `addJavascriptInterface`; back handler order and print bridge confirmed in code; browser print preview confirmed on the build.
- **iOS.** Contract documents only; no shell to inspect.

## Unresolved

- **[HIGH] Installed-client upgrade unverified** — 0 tags in this tree, so no older build exists to install and watch move forward. `Explain it like I'm 5:` we cannot check that an installed copy picks up the new version when there is no older version to install. Owner action: tag a release or run §4 on a device holding the last build.
- **[MED] iOS shell is contract-only** — `ios-wrapper/` documents the bridge but ships no `WKWebView`; §4.2 native-SQLite routing cannot be confirmed. `Explain it like I'm 5:` the iPhone instructions exist but the iPhone code they describe does not. Owner action: say whether an iOS shell is planned; if it ships it needs this row before release.
- **[INFO] Native bridge docs lag the bridge set** — `android-wrapper/README.md:16` still omits `ReminderScheduleBridge` and `IncomingFileBridge`; all share the one origin-locked channel, so this is a documentation gap, not an exposure.
- **UNVERIFIED (device, `HUM-3`):** print output inside the wrapper, TalkBack/focus pass, encrypted native vault and restore — need an Android device or emulator and a signing key.
- **UNVERIFIED (iOS):** native SQLite routing in a `WKWebView` — needs an iOS shell in the tree and a Mac or simulator.

## Files Changed

- `docs/agent/state/PLATFORM-CHECK-2026-12-24.md` (this report)
- `docs/README.md`, `docs/agent/README.md`, `docs/agent/LIVE_DOCS.txt` (index rows)

SEVERITY: crit=0 high=1 med=1 low=0 info=1
