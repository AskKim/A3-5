SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Windows installer build audit — 2026-12-18

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

Read-only audit of the code that main carries for the Windows build, made on 2026-12-18 against
`origin/main` `f250d58f8`. Kim expected the Windows installer rebuild to be landed. It is not: the
only plan commit is `b179702c5`, step 1 is marked DONE, and steps 2 to 5 are still open. No
workflow, Rust file, app file, gate, budget, prompt or claim was changed by this audit.

The good news first. Both build workflows carry the same pinned Microsoft WebView2 download
(`159.0.4402.55`), the same SHA-256 (`959cd7b6…`), the same check that the hash matches before
extraction, the same runtime version check on `msedgewebview2.exe`, and the same Microsoft
Authenticode check. No moving `latest` WebView2 URL remains. The sandbox and print code is sensible:
per-person WebView2 data folders, a `portable.marker` that puts records beside the exe, a static
print page instead of starting the app a second time, and an OAuth loopback listener that keeps the
main window on the app. The three std-only Rust modules compile on Linux and their 25 unit tests pass.
The admin-test build does switch Admin on and marks itself `noindex` when it runs in A3-5, and the
keeper build does not carry `DEV_PAGES_REPO`.

The main gaps are that the two workflows are still hand copies (so they can drift again), their
actions and Tauri CLI are not pinned to immutable versions, the planned verify check for both
variants does not exist yet. The state pages record two Windows builds (`49501968556` and
`49990832125`) with no runtime launch recorded. There are also several smaller code defects a
Windows run would expose, listed below. A real Windows 11 run is still the only way to prove the
download, the installer/portable layout, the sandbox folders, printing and sign-in.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Fresh `origin/main` `f250d58f80294e62aeb8d9872b63de0cfe68df17` (`f250d58f8`), checked out on
branch `audit/windows-installer-build-2026-12-18`. `git diff --stat` before this page: empty. The
workflows, Rust sources, `public/` shell pages, `vite.config.ts`, `scripts/siteIdentity.ts` and the
PWA bridge/OAuth files were read at that commit. Only this page and one row in `docs/README.md` are
added; no claim row is touched.

**Plan status.** `docs/plans/windows-installer-rebuild-2026-12-18.md` (only commit `b179702c5`):
step 1 DONE (`38092ef66`, `c71eb2497`), steps 2 to 5 open. Step 2 asks for one shared workflow with
one pin block, one portable marker and one set of build steps. Step 3 asks for a verify check that
guards both variants (no `latest`, hash before extraction, runtime version and signature checked).
Step 4 asks for the end-to-end Windows walk including sandboxes. Step 5 asks to land as one project
after the V3 blockers.

### What looks right

- **WebView2 pin is the same in both workflows and has no `latest` URL:** installer
  `.github/workflows/build-windows-installer.yml:71-106` and admin-test
  `.github/workflows/build-windows-admin-test.yml:78-113` both use the Microsoft delivery URL and
  SHA-256 `959cd7b6a485455e48c4434c8a91d41d35d2f46412ab4c9a75def82320be3fe4`, version
  `159.0.4402.55`. A search of both files finds no `/releases/latest/` and no `http://`.
- **Hash check runs before extraction in both:** SHA-256 is computed and compared at installer
  lines 87-92 / admin-test lines 94-99, then `expand.exe` runs at line 93 / line 100; a mismatch
  removes the cab before throwing.
- **Runtime version and signature are checked in both:** `msedgewebview2.exe` `ProductVersion` at
  installer 99-101 / admin-test 106-108, and `Get-AuthenticodeSignature` with a `Microsoft` signer
  check at installer 102-105 / admin-test 109-112.
- **Artifact names and permissions are distinct and read-only:** keeper uploads
  `windows-installer-nsis`, `windows-installer-msi`, `windows-portable-zip` (lines 125-144);
  admin-test uploads `windows-admin-test-installer`, `windows-admin-test-msi`,
  `windows-admin-test-portable` (lines 132-150). Both workflows are `workflow_dispatch` only,
  `permissions: contents: read`, separate concurrency groups, `if-no-files-found: error`, and have
  no release, tag or push step.
- **Portable layout is one folder with the marker beside the exe:** keeper builds
  `portable/pedigree-desktop/{pedigree-desktop.exe,webview2-fixed-runtime,portable.marker}`
  (installer 112-123); admin-test builds `portable/pedigree-desktop-admin-test/...` (admin-test
  119-130). `desktop-wrapper/src-tauri/src/sandboxes.rs:36-48` puts sandboxes in `<exe_dir>/sandboxes`
  when `portable.marker` is beside the exe and in `<app_local_data_dir>/sandboxes` otherwise.
- **Admin-test isolation is wired end to end:** `desktop-wrapper/src-tauri/tauri.admin-test.conf.json`
  changes `productName` to `The Free Pedigree Project (Admin Test)` and `identifier` to
  `org.askkim.pedigree.admintest`; `lib.rs:523-524` treats a `.admintest` identifier as admin-test;
  legacy `EBWebView` migration is skipped for admin-test (`sandboxes.rs:131-133`). In A3-5,
  `DEV_PAGES_REPO: AskKim/A3-5` matches `GITHUB_REPOSITORY`, so `isDevPreviewRepo()` is true
  (`scripts/siteIdentity.ts:196-202`), giving Admin active (`vite.config.ts:643,653`) and
  `noindex, nofollow` (`scripts/siteIdentity.ts:209-217`). The keeper workflow has no
  `DEV_PAGES_REPO`.
- **Printing no longer boots the app:** `bridge_print_document` loads the static
  `desktop-print.html` page, not `index.html` (`lib.rs:259-325`); labels are
  `print-<millis>-<sequence>` (`shell_naming.rs:23`) and window-state skips them
  (`lib.rs:863-867`); the static page calls `window.print()` and closes itself after `afterprint`
  (`public/desktop-print.js:117-150`).
- **OAuth loopback keeps the main webview on the app:** the Rust listener binds
  `127.0.0.1:45871`, allowlists only Google/Microsoft authorize URLs, times out after 300 s, and
  emits `app://oauth-callback` (`oauth_loopback.rs:8-13`, `lib.rs:74-184`). The PWA keeps the
  pending PKCE record and validates `state` and the flow prefix in
  `src/utils/googleCalendarClient.ts:500-620` and `src/storage/cloudAppFolderSync.ts:734-850`.
- **Rust std-only modules compile and pass on Linux:** `rustc 1.100.1 --edition 2021 --test` on
  `sandboxes.rs`, `shell_naming.rs` and `oauth_loopback.rs` passed 3, 13 and 9 tests (25 total).
  This proves the pure helpers only; it does not compile Tauri or touch WebView2.

### Findings, worst first

1. **MEDIUM — The two build workflows are still hand copies; plan step 2 is not done.**
   `.github/workflows/build-windows-installer.yml:1-144` and
   `.github/workflows/build-windows-admin-test.yml:1-151` duplicate the checkout, Node setup, npm
   cache, `verify:gates`, PWA build, Rust setup, Cargo cache, Tauri CLI install, WebView2 download
   block (installer 71-106; admin-test 78-113) and build/upload steps. A diff today shows only the
   intended differences (header, name, concurrency group, job id, `DEV_PAGES_REPO`, `--config`, and
   portable/artifact names), so there is no accidental value drift right now. The defect is the
   structure: the plan asks for one shared source so the WebView2 pin and every build step cannot
   drift, and any future fix must still be made twice.

2. **MEDIUM — Actions and the Tauri CLI are not pinned to immutable versions.**
   Both workflows use moving tags: `actions/checkout@v7` (installer 34), `actions/setup-node@v7`
   (37), `actions/cache@v6` (42), `dtolnay/rust-toolchain@stable` (61), `Swatinem/rust-cache@v2`
   (64), `actions/upload-artifact@v4` (126, 133, 140; admin-test 133, 140, 147), and
   `cargo install tauri-cli --version "^2" --locked` (installer 69; admin-test 76). `@stable` is a
   moving branch and major-version tags can be re-pointed, so two builds of the same commit can use
   different action/CLI code. Plan step 2 covers one pin block but not action pinning. No `latest`
   URL remains, so this is the remaining reproducibility/supply-chain pin gap.

3. **MEDIUM — Plan step 3's verify check is missing, and the current guard cannot catch drift.**
   The only guard is a vitest case in `src/domain/__tests__/windowsShellPhase1.test.ts:280-299`
   (`WEBVIEW2-DOWNLOAD-PIN-1`) plus `301-318`. It checks that the pin URL, SHA string, version env
   var and `Get-AuthenticodeSignature` string appear and `/releases/latest/` is absent. It does not
   assert that the hash check appears before `expand.exe`, does not assert the `ProductVersion`
   check body (it only checks the env var at line 296), does not assert the two variants share one
   source, and is not in `scripts/gates.json` (it runs only in the unit test suite, not in
   `verify:gates`). The current workflows would pass the step-3 content checks (no `latest`, hash
   before extraction at installer 87-93 / admin-test 94-100, version check and signature check
   present), but a check for the single shared source would fail today because two files remain.

4. **LOW — The admin-test workflow header misstates its own differences.**
   `.github/workflows/build-windows-admin-test.yml:13-16` says "The only build difference is
   `DEV_PAGES_REPO: AskKim/A3-5`". The workflow also passes
   `--config src-tauri/tauri.admin-test.conf.json` (line 117), renames the portable folder and zip
   (lines 126-130), and uses different artifact names (lines 135, 142, 149). Its PART 1 at line 4
   also calls it a build of "the Windows portable app", while lines 115-117 and 132-144 build and
   upload NSIS and MSI installers too. The text is wrong for the file and will mislead the next
   reader or drift check; plan step 2's own wording correctly lists the admin-test config and the
   other differences.

5. **LOW — The shell returns a raw filesystem path to the renderer, against its own bridge contract.**
   `desktop-wrapper/BRIDGE_CONTRACT.md:96` says "Never expose raw filesystem paths". Yet
   `manifest_to_json` returns `"sandboxesRoot": inner.sandboxes_root.to_string_lossy()`
   (`desktop-wrapper/src-tauri/src/lib.rs:435`), and the Settings panel shows it
   (`src/components/settings-sync/DesktopSandboxSection.tsx:179`) and the chooser shows it
   (`public/desktop-sandbox-chooser.js:72`). On Windows this puts `C:\Users\<name>\AppData\Local\...`
   or a USB drive path into the webview and on screen. Either the contract should permit this
   deliberate display or the command should return a friendly folder label instead of the absolute
   path.

6. **LOW — A failed print-window close leaves the print window open with an unhandled rejection.**
   `public/desktop-print.js:91-112` calls
   `window.__TAURI_INTERNALS__.invoke('plugin:window|close', { label })` and returns immediately
   without awaiting or catching the returned promise. The surrounding synchronous `try/catch` never
   sees a rejected invoke, and because of the `return` the `window.close()` fallback at line 108 is
   skipped whenever `invoke` exists. If the capability or invoke fails, the print window stays open
   and the rejection is unhandled. A Windows run must confirm `plugin:window|close` succeeds for
   `print-*` labels.

7. **LOW — A sandbox backup saved inside the sandbox folder zips itself.**
   `zip_directory` creates the destination zip first (`desktop-wrapper/src-tauri/src/lib.rs:626-627`)
   and then walks the source folder with `add_dir_entries` (lines 637-661). The Save dialog in
   `bridge_sandbox_backup` (line 780 onward) lets the keeper choose any path, including inside the
   sandbox being backed up. In that case the new zip appears in the source directory and is read
   back into itself. Related minor layout issue: every print window shares one WebView2 data folder
   `sandboxes_root/_print` (`lib.rs:314-317`), and `_print` and `_chooser` sit inside the same
   `sandboxes_root` that the UI labels "Records folder".

8. **LOW — Sandbox switch and create-and-switch rely on `app.restart()` under the single-instance
   plugin, and no Windows run has tested it.** `lib.rs:699-703` and `720-724` write
   `_skip_chooser_once`, drop the manifest lock and call `app.restart()` while
   `tauri_plugin_single_instance` is registered first in `run()` (line 848). Tauri's restart is
   documented as best-effort for exit events, and relaunch together with the single-instance plugin
   has an upstream instability report. If the restart fails, the JS `switchTo`/`create` promise
   never resolves and Settings shows no error. No unreachable code follows `app.restart()`; lines
   704 and 725 after the `if` are reachable when the condition is false.

9. **LOW — Chooser rename depends on `window.prompt`, which no test or Windows run proves.**
   `public/desktop-sandbox-chooser.js:112` renames a sandbox through `window.prompt`, while Settings
   uses an inline input. The static test only checks that the chooser HTML contains the script
   name (`windowsShellPhase1.test.ts:342`; the file has 344 lines). If WebView2 hides or refuses
   the script dialog, renaming in the launch chooser silently does nothing.

### What was read and run

Read at `f250d58f8`: `.github/workflows/build-windows-installer.yml`,
`.github/workflows/build-windows-admin-test.yml`, the full `desktop-wrapper/` folder (`src/lib.rs`,
`sandboxes.rs`, `shell_naming.rs`, `oauth_loopback.rs`, `main.rs`, `Cargo.toml`, `tauri.conf.json`,
`tauri.admin-test.conf.json`, `capabilities/*.json`, `BRIDGE_CONTRACT.md`, `README.md`),
`public/desktop-print.html`, `public/desktop-print.js`, `public/desktop-sandbox-chooser.html`,
`public/desktop-sandbox-chooser.js`, `src/engine/bridge/desktopBridgeAdapter.ts`,
`src/engine/bridge/desktopSandboxClient.ts`,
`src/components/settings-sync/DesktopSandboxSection.tsx`, `src/native/pedigreeBridge.ts`,
`src/utils/googleCalendarClient.ts`, `src/storage/cloudAppFolderSync.ts`,
`src/hooks/workspaceStore/useCloudOAuthCallbackEffect.ts`, `src/app/ports/oauthRedirect.ts`,
`src/domain/__tests__/windowsShellPhase1.test.ts`, `vite.config.ts`, `scripts/siteIdentity.ts`,
`scripts/gates.json`, `scripts/run-gates.ts`, `docs/plans/windows-installer-rebuild-2026-12-18.md`.

Commands run:

- `git fetch origin main`; `git rev-parse FETCH_HEAD` -> `f250d58f80294e62aeb8d9872b63de0cfe68df17`
  (the local `origin/main` tracking ref was stale at `5a5a22c2f`; the branch was reset to
  `FETCH_HEAD`, which matches `git ls-remote origin refs/heads/main`).
- `git log --oneline -- docs/plans/windows-installer-rebuild-2026-12-18.md` -> only `b179702c5`;
  workflow history includes `e53ad62f5`, `325bbc2e8`, `0921dff43`, `3a6e9a189`.
- `diff -u .github/workflows/build-windows-installer.yml .github/workflows/build-windows-admin-test.yml`
  -> only the differences listed in finding 1 and 4.
- `grep` over both workflows for `latest`, `http://`, `@v`, `@stable`, `tauri-cli` -> no `latest`
  URL; unpinned actions/CLI as listed in finding 2.
- `rustc 1.100.1 --edition 2021 --test` on `sandboxes.rs`, `shell_naming.rs`, `oauth_loopback.rs` ->
  3 + 13 + 9 tests passed (Linux, std only).
- `npm run audit:docs -- --check` and `git diff --check` on this page before landing; results are in
  the landing report.

### What could not be checked here

- **No Windows machine or runner:** neither workflow was dispatched. The WebView2 download URL, its
  SHA-256, `expand.exe`, `ProductVersion`, and the Microsoft Authenticode signature were not
  executed. The Tauri v2 crate was not compiled (only the three std-only modules were compiled);
  NSIS/MSI bundling of the fixed runtime, the portable zip contents and launch, and SmartScreen
  behaviour are unproven here.
- **Windows-only runtime behaviour:** per-person WebView2 `data_directory` isolation, legacy
  `%LOCALAPPDATA%\org.askkim.pedigree\EBWebView` copy on first keeper run, admin-test `.admintest`
  profile isolation, `app.restart()` with single-instance, Save dialog overwrite/cancel behaviour,
  `window.prompt` in the chooser, two print windows at once, and the real A4 print dialog are all
  for a Windows 11 run.
- **OAuth with real providers:** the loopback listener's real bind, system-browser open, WebView2
  event delivery and the Google/Microsoft redirects need Windows and Kim adding
  `http://127.0.0.1:45871/oauth/callback` to the existing Google OAuth client. Only the pure
  parser/allowlist/response helpers were tested on Linux.
- **`verify:gates` on `windows-latest`:** the workflow runs the full gate list (including the
  audit-budget build gate) on Windows before building; it has not been run in this audit. No claim
  is made that every gate passes on Windows.
- **Existing PWA shell checks outside this audit:** `showDirectoryPicker` in WebView2, OCR
  same-origin assets, camera `getUserMedia`, and Back/Forward remain unmeasured shell items from the
  earlier Windows fresh-eyes page.
