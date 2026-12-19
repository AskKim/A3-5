SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Windows installer code defects — state page

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

This page records the five open code defects from
[`docs/audits/windows-installer-build-2026-12-18.md`](../../audits/windows-installer-build-2026-12-18.md)
(items 5 to 9) and the two shell checks. All five were real on fresh `origin/main` `2754c082f` and
are fixed with red-first checks. The built `dist/index.html` has no service-worker registration
script, so no change was needed there. The Admin build stamp now tells the truth in the Windows
shell and offers no in-app update. Nothing was run on a Windows machine; the Rust unit tests could
not run here because `rustc` is not installed in this workspace.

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
   `isDesktopTauriShell()`, skips the build check fetch and shows the build line with: "Windows app
   updates arrive with a new installer. In-app update is not available yet." No check or reload
   button is shown in the shell. Test: `WIN-SHELL-UPDATE-1` in
   `adminBuildStamp.render.test.tsx` (no fetch, no buttons, honest text); all 16 browser cases and
   16 update-check cases still pass.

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

### Plan note

`docs/plans/workorder-windows-installer.yaml` row `[TODO] LOW — print window label and other shell
checks` should stay `[TODO]`: the two checks it names are now done (service-worker check and shell
update control), but the row also carries the dormant `bridge_storage_op` base64 text-write check,
which this job did not touch. The Phase 1 real Windows run row stays open too. No plan file or
claim was changed here.
