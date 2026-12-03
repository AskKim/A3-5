<!-- SPDX-FileCopyrightText: 2024-2026 AskKim -->
<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->
# Platform Audit | 2026-12-03T02:50:00Z | Buffy (Codebuff, Freebuff) | freebuff/02e04065791bceafa64f341c@bae76063
SCORE: 78
HOST: Chromium 1255 via Playwright 1.65.2 (headless) | build 9568319 bytes | port 5055
MATRIX: full=opfs no-opfs=indexeddb no-bridge=ok
UPDATE: none -> bae76063 | controller=UNVERIFIED caches=UNVERIFIED stale=UNVERIFIED
NATIVE: back=UNVERIFIED (static: BackNavigationBridge registered) print=UNVERIFIED (static: PrintBridge registered) ios-routing=UNVERIFIED (contract docs only, no Swift shell in tree)

## Verdict

`SCORE: 78` — FLAG (flagged=2 unresolved=2). Every browser row that could be driven was driven on the built app; the installed-client and device rows could not be proven here and say so.

## Inventory

**Build and host.** `npm run build` exited 0 (`dist` 9,568,319 bytes, precache 151 entries / 6093 KiB), served with `vite preview` on `127.0.0.1:5055`. All three browser paths ran on the build, not the dev server.

**Capability matrix** (`path engine export errors`):

- `full engine=opfs export=blob errors=0` — `#root` rendered 24,889 chars, OPFS directory reported `entries=1`, four IndexedDB databases present, `typeof navigator.share === 'undefined'` (so the Blob route is the one in play), zero page errors or console errors.
- `no-opfs engine=indexeddb export=blob errors=0` — with `navigator.storage` replaced before boot (no `getDirectory`), `#root` rendered 25,077 chars, the same four IndexedDB databases were created and zero errors were raised: the fallback path boots and stores.
- `no-bridge ok` — `window.AndroidBridge` and `window.pedigreeNative` are both `undefined` in the browser, and the page is unaffected.

**Installed-client upgrade.** `git tag` is empty in this working copy, so there is no previous released build to install and move forward from; `controllerchange`, the version string and the precache ownership are unmeasured rather than assumed green.

**Native shell, static read.** `MainActivity.kt` deliberately rejects `addJavascriptInterface` (comment at line 61: "Strict origin lock — never use addJavascriptInterface"), uses `WebMessageCompat` instead, and registers `BackNavigationBridge` and `PrintBridge`; the back callback goes through `onBackPressedDispatcher`. No callback order, print output or TalkBack pass was executed — there is no emulator or device here.

**iOS.** `ios-wrapper/` holds only `BRIDGE_CONTRACT.md` and `README.md` — no `WKWebView` implementation and no native SQLite routing code exists to inspect, so AGENTS §4.2's mandatory routing cannot be confirmed for a shell that is not in this tree.

## Unresolved

- **[HIGH] Installed-client upgrade unverified** — no tag or previous build in this working copy. `Explain it like I'm 5:` we cannot watch an already-installed copy pick up the new version if there is no older version to install. Owner action: fetch a tagged release into a worktree (or run this row on a device with the last build) and re-run §4.
- **[MED] iOS shell is contract-only** — `ios-wrapper/` documents the bridge but ships no `WKWebView`; §4.2 routing is therefore unimplemented or out of tree. `Explain it like I'm 5:` the iOS instructions exist but the iOS code they describe does not, so nobody can check whether iPhone storage is safe. Owner action: say whether an iOS shell is planned; if it ships, it needs the native-SQLite routing row before release.
- **UNVERIFIED (device, `HUM-3`):** native backup-vault encryption and restore, print output inside the wrapper, and a TalkBack/focus pass. No emulator, signing key or device in this environment.

## Files Changed

- `prompts/preflight/uni/reports/platform-audit.md` (this report)
- `prompts/preflight/uni/reports/_triage.md` (one appended line, by the launcher)

SEVERITY: crit=0 high=1 med=1 low=0 info=0
