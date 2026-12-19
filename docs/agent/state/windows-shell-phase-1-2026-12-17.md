# Windows shell Phase 1 defect rows — state page

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

Five Phase 1 defect rows of the Windows shell work order were fixed that need no Windows machine:
the print window no longer starts the app a second time, cancelling the Save dialog is a quiet
no-op, file names and storage keys are checked for Windows rules, the shell has a real security
policy and one version source, and sign-in now opens in the system browser with a loopback
listener that hands the result back to the app. Nothing was opened on Windows. The Rust shell was
not built here (no Tauri crates or WebView2), so the Windows measurements are still open and are
written in the work order and the state pages.

## PART 2 — FOR AI / DEVELOPERS

- Chat: `freebuff/6c6a615deddaddb0885e9297` (branch `freebuff/6c6a615deddaddb0885e9297`)
- Plan: `docs/plans/workorder-windows-installer.yaml` — Phase 1 only; Phase 2 and Phase 3 not started.
- Defect id: `WIN-PRINT-BOOTS-APP-1`

### Row 1 — WIN-PRINT-BOOTS-APP-1: the print window boots the whole app

**Done (code + tests):**

- `bridge_print_document` in `desktop-wrapper/src-tauri/src/lib.rs` now loads the static page
  `WebviewUrl::App("desktop-print.html")` from `dist/` (source `public/desktop-print.html`), never
  `index.html`, so the print webview does not start the PWA or open its storage.
- The static page (`public/desktop-print.html` + `public/desktop-print.js`) shows the document at
  A4 portrait or landscape, calls `window.print()`, and closes its own window after the print
  dialog closes through `plugin:window|close` (new capability `capabilities/print.json`, window
  `print-*`, permission `core:window:allow-close`). The main window keeps `core:default` and
  `notification:default` in `capabilities/default.json`.
- Honest result: `bridge_print_document` returns `{ ok: true, status: "opened", label }` when the
  window opens and `{ ok: false, status: "failed", error }` when the window cannot be created.
  `status: "opened"` does not claim the keeper pressed Print. Named in `BRIDGE_CONTRACT.md` §2.
- Adapter: `desktopBridgeAdapter.ts` `printDocument` now reads `ok` from the object result (it
  used to do `Boolean(object)`, which is always true) and keeps the older boolean shape.
- Print window label collision: label is now `print-<millis>-<sequence>` with a monotonic counter
  (`shell_naming::next_print_window_label`), so two prints in the same millisecond do not close
  each other. Window-state plugin: read the plugin v2 source; it tracks, restores and saves every
  window unless filtered or denylisted, so `print-*` labels were being recorded. Added
  `.with_filter(|label| !shell_naming::is_print_window_label(label))`.
- `vite.config.ts`: `injectManifest.globIgnores` excludes `desktop-print.html` and
  `desktop-print.js` from the service-worker precache, because only the Tauri print window loads
  them. Without that, the PWA precache grew from 130 to 132 entries and failed the 131-entry
  dev-preview ceiling; no budget was changed.

**Tests:**

- `src/domain/__tests__/windowsShellPhase1.test.ts`: adapter maps the opened result to true and
  the failed result to false; `lib.rs` uses `PRINT_WINDOW_PAGE` and never `index.html`; the static
  page never imports app code and closes through `plugin:window|close`; window-state filter and
  capabilities are pinned; contract names the result shape.
- Rust unit tests in `desktop-wrapper/src-tauri/src/shell_naming.rs` for label uniqueness and the
  `print-` skip rule; run with a host `rustc --test` (see verification below).

**Proved here vs not proved:**

- Proved on Linux: adapter mapping via Vitest; label generator and skip predicate via
  `rustc --test`; shell file contracts via Vitest source reads.
- Not proved: the Tauri crate was not compiled here (no Tauri crates/WebView2) and no Windows
  run opened a print window. The real A4 print preview, the window closing after the dialog, and
  the window-state file contents remain for the Windows run row.

- Defect id: `WIN-SAVE-CANCEL-1`

### Row 2 — WIN-SAVE-CANCEL-1: Save dialog cancel reads as a failed save

**Done (code + tests):**

- `bridge_export_binary` in `lib.rs` now returns shaped JSON: `{ ok: true, status: "saved" }`
  after a write, `{ ok: true, status: "canceled" }` when the keeper closes the Save dialog, and
  `{ ok: false, status: "failed", error }` for decode, byte-length, path or write failures. The
  old `{ ok: false, error: "Save dialog canceled" }` shape is gone.
- `desktopBridgeAdapter.ts` maps `status: "canceled"` to
  `{ ok: true, handledBy: "native-desktop", canceled: true }`, so callers treat cancel as a quiet
  no-op and show no failed-save error. `PlatformExportResult` gains the optional `canceled` field.
  A failed result maps to `{ ok: false, handledBy: "error", error }`.
- `BRIDGE_CONTRACT.md` §2 names the `bridge_export_binary` result shape and the cancel mapping.

**Tests:** `src/domain/__tests__/windowsShellPhase1.test.ts` — adapter mapping for canceled,
real error and saved results, plus a source guard that the shell no longer returns a failed cancel.

**Proved here vs not proved:** proved on Linux by Vitest and `tsc --noEmit`; not proved on Windows
(no Tauri/WebView2 build here, no real Save dialog run).

- Defect id: `WIN-FILENAMES-1`

### Row 3 — WIN-FILENAMES-1: file names and storage keys on Windows

**Measured app names before the fix:**

- Export filenames are built from `slugifySegment` (lowercase `a-z0-9-`) plus an extension and an
  ISO date, for example `meadowbrook-rabbitry-rabbit-task-list-2026-12-17.htm`,
  `meadowbrook-rabbitry-rabbit-stock-sheet-2026-12-17.htm`,
  `meadowbrook-rabbitry-rabbit-breeding-tick-sheet-2026-12-17.htm`,
  `entry-form-spring-show-2026-12-17.htm`, `pedigree-error-logs-2026-12-17.zip`,
  `pedigree-card-willow.html`, `pedigree-nyr201-3gen-2026-12-17.htm`,
  `meadowbrook-rabbitry-rabbit-export-2026-12-17.csv`, `delta_local.json`. Some builders append
  a stored date raw (`show.eventDateIso`, `printedOnIso`, `todayDateIso`), so stored odd text can
  reach the name; the shell must still sanitise every name.
- Storage keys: all 207 keys in `src/hooks/__tests__/storeContract.keys.json` are plain
  (`activeSpeciesData`, `backupStatus`, ...), longest 42 characters. The backup vault id is
  `manual_<millis>` / `pre_reset_<millis>` (`useBackupExports.ts:143`). The only key that reaches
  Rust today is the `vaultSnapshot` action's id, whose key Rust ignores. `NativeBridgeStorageAdapter`
  would pass `app_core:<key>` (colon) if the dormant native fallback ever ran on Windows; the
  stricter plain-key rule refuses it by design.

**Done (code + tests):**

- `shell_naming.rs` now holds `safe_file_name` and `safe_storage_key`, and `lib.rs` uses them.
- `safe_file_name`: basename only (both `/` and `\`), replaces `: * ? " < > |` and separators with
  `-`, drops control characters, trims trailing dots and spaces, prefixes reserved device names
  (`CON`, `PRN`, `AUX`, `NUL`, `COM1`–`COM9`, `LPT1`–`LPT9`, with or without extension) with `_`,
  and falls back to `export.bin`.
- `safe_storage_key`: plain key only — ASCII letters, digits, `.`, `_`, `-`, at most 200 chars, no
  leading or trailing dot, no `..`, no reserved device name, no colon or other invalid character.
- `BRIDGE_CONTRACT.md` §3 states the Windows filename and storage-key rules.

**Tests:** named Rust tests in `desktop-wrapper/src-tauri/src/shell_naming.rs`:
`win_filenames_1_replaces_windows_invalid_characters`,
`win_filenames_1_strips_path_components_and_separators`,
`win_filenames_1_trims_trailing_dot_and_space`,
`win_filenames_1_prefixes_reserved_device_names`,
`win_filenames_1_empty_or_control_only_falls_back`,
`win_filenames_1_keeps_real_app_export_names`,
`win_filenames_1_plain_storage_keys_are_accepted`,
`win_filenames_1_storage_key_refuses_colon_and_invalid_characters`,
`win_filenames_1_storage_key_refuses_reserved_names_and_trailing_dot`,
`win_filenames_1_storage_key_refuses_empty_and_overlong_keys`, run with host `rustc --test`.

**Proved here vs not proved:** proved on Linux by `rustc --test` (all 12 named tests passed) and
`tsc --noEmit`; the Tauri crate was not built and no real Windows Save dialog or storage write was
run.

- Defect id: `WIN-CSP-VERSION-1`

### Row 4 — WIN-CSP-VERSION-1: shell security and version drift

**Done (code + tests):**

- `tauri.conf.json`: `security.csp` is now a real policy (same sources as the web build plus the
  Tauri IPC origins `ipc:` and `http://ipc.localhost`), and `version` is `../../package.json` so
  `package.json` is the one version source. `Cargo.toml` now says `0.1.0-alpha.3`. The WiX MSI
  version stays the numeric form `0.1.0.3` for `0.1.0-alpha.3`.
- Global Tauri API: kept on (`withGlobalTauri: true`) for one consumer, the tray **Back** hook
  (`window.__TAURI__.event.listen`). Moving it to `__TAURI_INTERNALS__` (`plugin:event|listen` +
  `transformCallback`) was implemented and measured: the dev preview boot closure went to
  1218 KiB against its fixed 1217 KiB cap (1,246,208 B, 668 B over), because the new subscription
  adds about 650 B to the boot chunk. Budgets must not be raised, so the adapter keeps the
  `__TAURI__` listener and documents the one consumer; the CSP now limits which scripts can run.
  Capability `default.json` grants `core:default` (includes `core:event:default`) and
  `notification:default` to `main`.
- `scripts/verify-versions.ts` gains three checks: `Cargo.toml` version equals `package.json`,
  `tauri.conf.json` version is `../../package.json` and resolves to the root `package.json`, and
  the WiX version equals the app version's numeric form (`0.1.0-alpha.3` → `0.1.0.3`).
- `.github/workflows/build-windows-installer.yml`: removed the unused `TAURI_DIR` env, added a
  `npm run verify:gates` step before the PWA build, and recorded the unsigned-installer warning
  in the header, `desktop-wrapper/README.md` and `desktop-wrapper/INSTALLER_TARGETS.md`.

**Tests:** `src/domain/__tests__/windowsShellPhase1.test.ts` `WIN-CSP-VERSION-1` cases: CSP
present with required directives and no bare `unsafe-eval`, one version source
(package/version.json/Cargo/tauri/WiX), workflow order and no `TAURI_DIR`, unsigned warning present
where a keeper reads it, and the global API kept only for the back-press listener.
`npm run verify:versions` covers the same version rules as a gate.

**Proved here vs not proved:** proved on Linux by Vitest, `tsc --noEmit`, `npm run build`,
`npm run verify:bundle-budget` (boot 25 chunks / 1212 KiB, keeper and dev preview under every
ceiling) and `npm run verify:versions`; not proved on Windows. The Tauri crate was not compiled,
the workflow was not dispatched, and the built shell was not opened. Open Windows checks: (1) an
`invoke` call under the new CSP with the built `index.html` also carrying its own meta CSP (the
web meta CSP `connect-src` does not name `ipc: http://ipc.localhost`; Tauri is expected to fall
back to its postMessage transport — a Windows run must confirm the bridge commands still answer);
(2) the tray Back item still fires `app://back-press` through `window.__TAURI__.event.listen`;
(3) `cargo tauri build` still resolves `../../package.json` for the version and `with_filter`
compiles against the resolved `tauri-plugin-window-state` 2.x. Not done in this row: artifact
checksums (not asked).

- Defect id: `WIN-SIGNIN-LOOPBACK-1`

### Row 5 — WIN-SIGNIN-LOOPBACK-1: sign-in in the shell is dead and takes the window with it

**Done (code + tests):**

- App side: in the desktop shell, `startGoogleCalendarOAuthRedirect`
  (`src/utils/googleCalendarClient.ts`) and `startCloudOAuthPkceRedirect`
  (`src/storage/cloudAppFolderSync.ts`) store the pending PKCE record, then call
  `window.__pOAuth?.(authUrl, pendingKey)`, the Tauri init-script helper in `lib.rs` that invokes
  `bridge_oauth_start({ authUrl })` and opens the system browser. The main webview stays on the
  app. A browser build (no helper) still navigates with `window.location.assign(authUrl)`.
- If `bridge_oauth_start` fails (port in use, browser cannot open, refused URL), the helper clears
  the pending record and rejects; the error is thrown to the existing caller: Google Calendar
  shows it in the status banner, the cloud panel shows it in its local error line. The app stays
  usable.
- Rust side: new std-only module `desktop-wrapper/src-tauri/src/oauth_loopback.rs` holds the
  loopback address `127.0.0.1:45871`, callback path `/oauth/callback`, redirect URI, 300-second
  timeout, authorize-URL allowlist (Google and Microsoft only), query decoding, callback parsing
  and the plain HTML result page. `lib.rs` adds `bridge_oauth_start`: it stops any earlier
  listener, binds the port, opens the URL in the system browser, and returns
  `{ ok: true, status: "started" }` or `{ ok: false, status: "failed", error }`. The listener
  accepts one `/oauth/callback` request, writes the plain HTML page saying the keeper can return
  to the app, closes, and emits `app://oauth-callback` to `main` with `outcome`, `code`, `state`
  and `error`. Other paths get 404 and the listener keeps waiting. No callback within 300 seconds
  closes the listener and emits `sign_in_expired`. A failed browser open stops the listener before
  returning; a new sign-in stops the old listener first.
- JS hand-back: the init script listens once for `app://oauth-callback` and forwards
  `{ outcome, code, state, error }` to `window.__pedigreeBridgeReceive({ type: 'OAUTH_RESULT',
  payload })`, the existing native bridge path. The existing hooks (`useWorkspaceShellEffects`,
  `useCloudOAuthCallbackEffect`) and the existing consume functions finish the token exchange for
  Google Calendar, Google Drive and OneDrive. `state` is checked against the pending record by
  those consume functions; a mismatch, cancel (`access_denied`) or error shows the existing honest
  message and stores no token. No new boot chunk or static edge was added; the loopback URI check
  was tightened so the dev preview boot closure stays under its 1217 KiB ceiling.
- `BRIDGE_CONTRACT.md` §2 names `bridge_oauth_start`, `app://oauth-callback`, both result shapes,
  the 404/timeout/stop rules and the state check. `desktop-wrapper/README.md` describes the
  system-browser sign-in and loopback listener.

**Tests:**

- `src/domain/__tests__/windowsShellSignInLoopback.test.ts` (10 `WIN-SIGNIN-LOOPBACK-1` cases):
  Google Calendar, Google Drive and OneDrive start in the system browser through
  `window.__pOAuth` with no `location.assign`; busy-port failures reject and clear the pending
  record; the `__pedigreeBridgeReceive` `OAUTH_RESULT` hand-back finishes Google Calendar and
  cloud token exchange after the state check; a wrong state is refused; a cancelled sign-in shows
  the honest message; shell and contract source guards.
- Existing desktop tests in `src/utils/__tests__/googleCalendarOAuth.test.ts` and
  `src/storage/__tests__/cloudAppFolderSync.test.ts` updated to expect `window.__pOAuth` and no
  main-window navigation.
- Rust tests in `desktop-wrapper/src-tauri/src/oauth_loopback.rs` (9 `win_signin_loopback_1_*`
  cases): callback parsing, `access_denied` → cancelled, missing code error, other paths and
  methods, percent/plus decoding, overlong values, plain HTML response and 404, authorize-URL
  allowlist, fixed redirect URI and timeout. Run with host `rustc --edition 2021 --test`.

**Proved here vs not proved:** proved on Linux by Vitest, `tsc --noEmit`, `npm run build`,
`npm run verify:bundle-budget`, `npm run verify:gates` and host `rustc --test`; not proved on
Windows. The Tauri crate was not compiled here, so the real `TcpListener` bind, system-browser
open, WebView2 event delivery and the actual Google/Microsoft redirect are for the Windows run
row. Open Windows checks: sign in with Google Calendar, Google Drive folder and OneDrive folder
and confirm the app window stays on the app, the browser shows the return-to-app page, the token
exchange completes, a second sign-in while one is pending replaces the listener, a busy port shows
the honest error, and no listener remains after the callback or timeout.

### What remains

- **Windows run row (still TODO):** no Tauri crate was compiled here and no shell was opened on
  Windows. Measurements still needed: the five bridge commands and the two events; sign-in for
  Google Calendar, Google Drive and OneDrive (system browser, loopback page, event hand-back,
  token exchange, busy port, cancel); `bridge_print_document` at A4 with the herd open (no lock or
  recovery screen, one print window, window closes after the dialog); Save cancel in a real
  dialog; the shell under the new CSP (invoke works with the page meta CSP also present); the
  window-state file has no `print-*` labels; the version path and `with_filter` compile in the
  Windows workflow.
- **Row 7 (LOW) — done:** the print label and the window-state skip rule are done in row 1. The
  other three checks were measured and recorded in
  `docs/agent/state/windows-installer-code-defects-2026-12-18.md` on 2026-12-19: built
  `dist/index.html` has no service-worker registration script, the shell stamp shows no Check for
  update button and its stale no-in-app-update sentence was fixed after the updater landed, and the
  dormant `bridge_storage_op` write is harmless.
- Phase 2 and Phase 3 were not started (they wait on Kim's word and on the Windows run).
