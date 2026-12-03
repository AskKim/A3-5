<!-- SPDX-FileCopyrightText: 2024-2026 AskKim -->
<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->
# Platform Audit | 2026-12-03T13:01:54Z | Buffy (Codebuff, Freebuff) | freebuff/c6d4b256055330dd8245c665@114da462
SCORE: 70
HOST: BROWSER: BLOCKED (playwright installed, no Chromium binary and no ~/.cache/ms-playwright) | build not produced by this step | port none
MATRIX: full=UNVERIFIED no-opfs=UNVERIFIED no-bridge=UNVERIFIED
UPDATE: none (0 tags in this tree) -> 114da462 | controller=UNVERIFIED caches=UNVERIFIED stale=UNVERIFIED
NATIVE: back=UNVERIFIED (static: BackNavigationBridge on onBackPressedDispatcher) print=UNVERIFIED (static: PrintBridge registered) ios-routing=UNVERIFIED (contract docs only, no Swift shell in tree)

## Verdict

`SCORE: 70` — FLAG (flagged=3 unresolved=3). The static rows re-read on this tip: the wrapper still refuses `addJavascriptInterface`, and the iOS routing row is still contract-only. Every row that needs a running browser or a device is BLOCKED here, not passed; the last measured browser result is quoted as prior evidence with its own tip and date.

## Inventory

**Host and build.** No Chromium or Firefox binary exists in this runner (`node_modules/.bin/playwright` is present, `~/.cache/ms-playwright` is absent) and `dist/` is not built in this step, so no capability path was driven and no build size or port is claimed. Per the step's own rule, §3–§5 are `UNVERIFIED`, never `PASS`.

**Capability matrix** (`path engine export errors`): none driven this run. Prior evidence, measured 2026-12-03 on `bae76063` before main moved: `full engine=opfs export=blob errors=0`, `no-opfs engine=indexeddb errors=0`, `no-bridge ok`. That is history, not this tip's result.

**Installed-client upgrade.** `git tag` lists nothing in this working copy, so there is still no previous released build to install and move forward from; `controllerchange`, the version string and precache ownership remain unmeasured rather than assumed green.

**Native shell, static read on `114da462`.** `MainActivity.kt` still rejects `addJavascriptInterface` (line 449) and delivers every bridge call through one `WebViewCompat.addWebMessageListener` gated on `isMainFrame && sourceOrigin == activeOrigin`. The Kotlin surface has grown from the two classes the last report named to six — `FileAndExportBridge`, `PrintBridge`, `ExternalNavigationBridge`, `ReminderScheduleBridge`, `IncomingFileBridge`, `BackNavigationBridge` — all registered from `MainActivity` and dispatched over that one origin-locked channel: binary frames only land on a pre-declared `PendingBinaryTarget` (`EXPORT`, `VAULT`, otherwise dropped with a diagnostic warning). `android-wrapper/README.md:16` still documents back navigation, SAF file picker/share, native printing, external link handoff and vault mirroring, so reminder scheduling and incoming-file handling are additions to that documented list.

**iOS.** `ios-wrapper/` still holds only `BRIDGE_CONTRACT.md` and `README.md`; no `WKWebView` implementation and no native SQLite routing code exists to inspect, so AGENTS §4.2's mandatory routing cannot be confirmed for a shell that is not in this tree.

## Unresolved

- **[HIGH] Installed-client upgrade unverified** — 0 tags in this tree, so there is no older build to install and watch move forward. `Explain it like I'm 5:` we cannot check that an installed copy picks up the new version when there is no older version to install. Owner action: fetch a tagged release into a worktree (or run this row on a device holding the last build) and re-run §4.
- **[MED] iOS shell is contract-only** — `ios-wrapper/` documents the bridge but ships no `WKWebView`, so §4.2 routing is unimplemented or out of tree. `Explain it like I'm 5:` the iPhone instructions exist but the iPhone code they describe does not. Owner action: say whether an iOS shell is planned; if it ships it needs the native-SQLite routing row before release.
- **[INFO] Native bridge set grew past the documented list** — six bridges now, with `ReminderScheduleBridge` and the incoming-file handler absent from `android-wrapper/README.md:16`. All share the one origin-locked WebMessage channel and no freely callable JS interface was added, so this is a documentation gap, not an exposure. Owner action: add the two bridges to the README's bridge list.
- **UNVERIFIED (browser, this runner):** all three capability paths, export fallback and service-worker registration — needs a Chromium binary (`npx playwright install chromium`, ~150 MB) or the cloud browser.
- **UNVERIFIED (device, `HUM-3`):** backup-vault encryption and restore, print output inside the wrapper, TalkBack/focus pass — needs an emulator, signing key or device.

## Files Changed

- `prompts/preflight/uni/reports/platform-audit.md` (this report)

SEVERITY: crit=0 high=1 med=1 low=0 info=1
