SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Windows installer code defects — state page

**Last-Edited Timestamp:** 2026-12-19

## PART 1 — FOR HUMANS

This page records the five open code defects from
[`AskKim/buffy` `audits/windows-installer-build-2026-12-18.md`](https://github.com/AskKim/buffy/blob/main/audits/windows-installer-build-2026-12-18.md)
(items 5 to 9) and the two shell checks. All five were real on fresh `origin/main` `2754c082f` and
are fixed with red-first checks. The built `dist/index.html` has no service-worker registration
script, so no change was needed there. The Admin build stamp shows no browser update button in the
Windows shell and names the shell update line: "Windows app updates are checked on launch. A signed
update shows an update line in the app." (`b160b10e8`; the 2026-12-18 sentence was replaced).
Nothing was run on a Windows machine; the Rust unit tests could
not run here because `rustc` is not installed in this workspace.

**Recheck on 2026-12-19 (current main after the shell updater landed).** The built `dist/index.html`
still has no service-worker registration script. The shell updater path (`WIN-SHELL-UPDATER-1`) now
lands signed updates inside the app, so the stamp's old sentence "In-app update is not available
yet." was wrong; it now names the update line in the app, and no Check for update or Reload button
is shown in the shell. The dormant `bridge_storage_op` write is harmless: on Windows only the
`vaultSnapshot` action is called, and the shell answers it with a file list, ignores the key and
data, and writes no file (it creates the empty `bridge-storage` folder if missing); the text write
validates the key and writes inside the active sandbox. The LOW row is done; the real
Windows run remains open.

## PART 2 — FOR AI / DEVELOPERS

- Chat: `freebuff/0e9096aaab0aa6ecdecf50c5` (branch `freebuff/0e9096aaab0aa6ecdecf50c5`)
- Basis: fresh `origin/main` `2754c082f` (2026-12-18), checked with `git fetch origin main`.
- Code commit: `58d7053e2` (`fix(windows-shell): fix installer code defects from the Windows audit`).
- Scope kept: no workflow, `release.yml`, live deploy, prompt, budget or ceiling was changed.

### Red first

The new checks failed before the fixes on fresh main: 8 failed, 38 passed across
`windowsShellPhase1.test.ts`, `desktopPrintScript.test.ts`,
`desktopSandboxSection.render.test.tsx`, `desktopSandboxChooser.test.ts` and
`adminBuildStamp.render.test.tsx`. After the fixes, 7 focused files / 73 tests pass, plus
`builtServiceWorker.test.ts` 4/4 and `tsc --noEmit` exit 0.

### Defects fixed

1. **Raw filesystem path to the renderer (audit finding 5).** `manifest_to_json` in
   `desktop-wrapper/src-tauri/src/lib.rs` returned `sandboxesRoot: inner.sandboxes_root.to_string_lossy()`,
   against `BRIDGE_CONTRACT.md` §3 ("Never expose raw filesystem paths"). It now returns
   `recordsFolderLabel` (`"Beside the app (portable)"` or `"App data folder (installed)"`). The
   Settings section and the launch chooser show that label; the bridge contract names the shape.
   Test: `WIN-SANDBOX-PATH-1` in `windowsShellPhase1.test.ts`; the render test asserts the label.
2. **Failed print-window close left the window open with an unhandled rejection (audit finding 6).**
   `public/desktop-print.js` `closeWindow` now handles the `plugin:window|close` promise rejection
   with `fallbackCloseWindow()`, which calls `window.close()`. Test: the rejecting-invoke case in
   `src/components/__tests__/desktopPrintScript.test.ts` (`WIN-PRINT-CLOSE-1`).
3. **Backup saved inside the sandbox zipped itself (audit finding 7).** New std-only helper
   `sandboxes::is_backup_destination` compares the entry with the destination zip by exact path and
   canonical path; `zip_directory` in `lib.rs` skips that entry while walking the source folder.
   Test: Rust `backup_saved_inside_sandbox_is_never_zipped_into_itself` in `sandboxes.rs` and the
   source guard `WIN-SANDBOX-BACKUP-SELF-1` in `windowsShellPhase1.test.ts`. The Rust test was not
   run here (no `rustc` installed in this workspace).
4. **Sandbox switch and create-and-switch relied on `app.restart()` (audit finding 8).** Both
   `bridge_sandbox_switch` and `bridge_sandbox_create` called the divergent `app.restart()` from an
   async command, so the invoke promise never resolved and single-instance exit cleanup could race.
   They now build the returned sandbox state, release the manifest lock, call
   `app.request_restart()` (the Tauri v2 API that delivers `ExitRequested`/`Exit` reliably) and
   return `Ok(out)`. Test: `WIN-SANDBOX-RESTART-1` in `windowsShellPhase1.test.ts`.
5. **Chooser rename used `window.prompt` (audit finding 9).** `public/desktop-sandbox-chooser.js`
   now shows an inline text input with Save and Cancel in the row, like Settings, and calls
   `bridge_sandbox_rename` on Save. Test: `src/components/__tests__/desktopSandboxChooser.test.ts`
   (`WIN-CHOOSER-RENAME-1`) drives Rename, checks `window.prompt` is never called, types a new
   name and saves; the source guard is in `windowsShellPhase1.test.ts`.
6. **Built shell `dist/index.html` service-worker check (shell check; docs/plans/workorder-windows-installer.yaml:13).** `npm run build --
   --base=/` was run on the fixed tree. `dist/index.html` has no `serviceWorker`, `registerSW`,
   `register-sw`, `sw.js` or `virtual:pwa` text (`grep -nEi` -> none). `dist/sw.js` is still emitted
   by the shared PWA build, but the shell never registers it: `initPwaUpdater` returns before
   `registerSW` in `desktop-tauri` (`pwaUpdateRemainder.test.ts`). Guard added to
   `src/__tests__/builtServiceWorker.test.ts`: the built `index.html` must not carry a registration
   script or worker reference. No worker was added to the shell and no build change was needed.
7. **Check for update / update notice in the shell (shell check and fix; docs/plans/workorder-windows-installer.yaml:13).** The App update
   notice cannot show in the shell because `initPwaUpdater` returns early and leaves
   `updateAvailable` false (`pwaUpdateRemainder.test.ts`). `AdminBuildStamp` (visible in the
   admin-test build) still rendered a "Check for update" button and, if a manifest differed, a
   "Reload to update" action the Windows shell cannot install. It now detects
   `isDesktopTauriShell()`, skips the build check fetch and shows the build line with the
   update-line text set in `b160b10e8` (`WIN-SHELL-UPDATER-1`): "Windows app updates are checked on
   launch. A signed update shows an update line in the app." when no update waits, and "Windows
   update v<version> is ready. Use the update line in the app to install it." when one waits. No
   check or reload button is shown in the shell. Test: `WIN-SHELL-UPDATE-1` in
   `adminBuildStamp.render.test.tsx` (no fetch, no buttons, update-line text; 17 pass now); at
   `58d7053e2` all 16 browser cases and 16 update-check cases passed.

### Verification

- Red first: 8 failed / 38 passed in the 5 focused files named above.
- Green: 7 focused files, 73 tests passed; `builtServiceWorker.test.ts` 4 passed;
  `tsc --noEmit` exit 0.
- `npm run build -- --base=/` exit 0; `dist/index.html` check has no matches; `dist/sw.js` present
  but never registered in the shell.
- Rust: `rustc` is not installed in this workspace, so `sandboxes.rs` unit tests were not run here.
  The new helper and test are plain-std and mirror the existing `sandboxes.rs` tests.
- Not proved: no Windows machine or workflow run; `bridge_sandbox_switch` / `create` restart under
  single-instance, the print-window close fallback, the backup skip and the chooser inline rename
  still need the Phase 1 Windows run row.

### Recheck on current main — 2026-12-19 (LOW shell checks)

Basis: `origin/main` on branch `freebuff/61d61a3395ed8dab67342250` at `01cc1dfb0` (the fetched
`origin/main` `ac322c547` is its ancestor), node_modules from `npm ci`. The plan
`workorder-windows-installer` has no `claimed_by` and no claim file; chat label `c61d61a` was not
recorded as a claim. No gate, ceiling, budget, prompt, workflow, `release.yml` or live deploy was
changed.

1. **Service-worker registration in the built shell `dist/index.html` — clean.**
   Command: `npm run build -- --base=/` (keeper build, base `/`, exit 0) then
   `grep -nEi 'serviceWorker|registerSW|register-sw|sw\.js|virtual:pwa' dist/index.html` -> no
   matches; `dist/sw.js` is emitted by the shared PWA build and is never registered in the shell
   (`initPwaUpdater` returns before `registerSW` in `desktop-tauri`). The existing guard in
   `src/__tests__/builtServiceWorker.test.ts` passed (4 tests). No worker was added and no build
   change was needed.
2. **Shell Check for update button and update notice — stale text fixed red-first.**
   On current main `AdminBuildStamp` in the shell still guessed no network request and showed no
   Check for update or Reload button, but its text still said "Windows app updates arrive with a
   new installer. In-app update is not available yet." That is false after `WIN-SHELL-UPDATER-1`
   landed (`desktop_update.js` is embedded in the shell init script and installs signed updates from
   the update line). `adminBuildStamp.render.test.tsx` was changed first and failed (1 failed, 16
   passed): the stamp had no "update line in the app" text. `AdminBuildStamp.tsx` now shows
   "Windows app updates are checked on launch. A signed update shows an update line in the app."
   when no update is waiting, and keeps "Windows update v<version> is ready. Use the update line in
   the app to install it." when the updater publishes a waiting version. No Check for update or
   Reload button appears in the shell and no `/build.json` fetch runs. A second case checks the
   waiting-version line. Focused rerun: `adminBuildStamp.render.test.tsx` 17 passed,
   `windowsShellPhase1.test.ts` 26, `windowsShellUpdater.test.ts` 20, `builtServiceWorker.test.ts`
   4 — 67 passed. `desktop-wrapper/UPDATER_RELEASE.md` checklist text updated to match.
3. **Dormant `bridge_storage_op` text write for base64 data — harmless.**
   Measured on current main source: `bridge_storage_op` (`desktop-wrapper/src-tauri/src/lib.rs:361`)
   writes `data` as literal UTF-8 text with `write_atomic` under
   `<sandboxes_root>/<active_id>/bridge-storage`, after `safe_storage_key` accepts only plain
   `[A-Za-z0-9._-]` keys (no separators, `..` or reserved device names). The only Windows caller is
   the backup mirror (`mirrorSnapshotToNativeVaultIfWrappedAction` in `src/hooks/workspaceStore/useBackupExports.ts`),
   which sends `action: 'vaultSnapshot'`; the shell matches `"list" | "vaultSnapshot"` and returns a
   file list without reading `key` or `data` or writing any file (`fs::create_dir_all` at
   `lib.rs:371` creates the empty `bridge-storage` folder if missing). `NativeBridgeStorageAdapter`
   (the only caller of `action: 'write'`) is not selected on Windows: `requiresIosStorageBridge` is
   only true for `ios-wkwebview` and OPFS/IndexedDB candidates run first in
   `resilientStorageAdapter.ts`, while `createPedigreeDomainStorageAdapter` gates it on the iOS
   flag. Even if a storage path later calls `write`, a base64 string is stored as inert text and
   read back unchanged (`decodeBridgeValue` decodes its JSON/base64 wrapper), and the key/path
   checks stay in front of it. No change was needed.

### Plan note

`docs/plans/workorder-windows-installer.yaml` row `[DONE] LOW — print window label and other shell
checks` is updated with these three results. The Phase 1 real Windows run row and the Phase 2 and
Phase 3 rows stay open as written; the real-Windows updater proof remains open in
`docs/agent/state/windows-shell-updater-1-2026-12-18.md`.
