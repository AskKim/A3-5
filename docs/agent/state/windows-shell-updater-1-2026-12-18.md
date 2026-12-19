SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Windows shell updater — state page (WIN-SHELL-UPDATER-1)

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

The Windows shell now has an update path. On launch the app quietly asks the shell's updater
whether a newer signed build exists. When one is waiting it shows one line in the app:
`Update <version> is ready`. The keeper presses **Install Update & Restart** only when the line is
not waiting; while a save, an import, a dialog or a print job is in flight the line says what it is
waiting for and the button is disabled. The shell verifies the installer's signature and signed
version before it runs anything; unsigned or tampered metadata is refused. When there is no update,
the copy is portable, the check fails or the device is offline, the app stays quiet and the build
stamp keeps its checked-on-launch text (`Windows app updates are checked on launch. A signed update
shows an update line in the app.`, set in `b160b10e8`).

**The real Windows proof is still open.** This environment has no Windows machine and could not
build the Tauri shell. The Rust safety module was tested with `rustc --test`, and the updater
script that ships inside the shell init script was tested on Linux with Vitest in jsdom. The
checklist and release-signing commands are in
[`desktop-wrapper/UPDATER_RELEASE.md`](../../../desktop-wrapper/UPDATER_RELEASE.md).

## PART 2 — FOR AI / DEVELOPERS

- Chat: `freebuff/c63608c381c7956dc5be9118` (chat label `cc63608`). No plan claim was made: the
  plan has no `claimed_by` and no claim file was created.
- Basis: fresh `origin/main` `df9088489` (2026-12-18), merged into the chat branch. The earlier
  claim `c01fb0a` was released in `c21934578` on 2026-12-18, before this basis.
- Plan: `docs/plans/workorder-windows-installer.yaml`, row `PHASE 3 — the shell's own updater
  (WIN-SHELL-UPDATER-1)` updated; real-Windows proof row stays `[TODO]`.
- Scope kept: no `release.yml`, live deploy, gates, ceilings, budgets or prompts were changed.

### What landed

- **Signed metadata:** `desktop-wrapper/src-tauri/Cargo.toml` adds `tauri-plugin-updater = "2"`.
  `tauri.conf.json` sets `plugins.updater.pubkey` (minisign public key), the HTTPS endpoint
  `https://github.com/AskKim/A3-5/releases/latest/download/latest.json`, and
  `requireSignedVersion: true`. The private signing key is not in the repository (`desktop-wrapper/updater-signing.key`
  is git-ignored).
- **Shell commands:** `desktop-wrapper/src-tauri/src/lib.rs` registers the updater plugin and adds
  `bridge_update_check`, `bridge_update_busy`, `bridge_update_apply`. `update_gate.rs` (std-only,
  tested with `rustc --edition 2021 --test`) rejects empty/short/whitespace signatures and non-HTTPS
  download URLs and orders busy reasons (`applying` > `print` > `dialog`). `bridge_update_apply`
  downloads (signature and signed version verified by the plugin), re-checks print windows and
  native Save dialogs after the download, then installs. Native Save dialogs are counted with
  `NativeDialogGuard`. Portable copies report `portable` and never install in place.
- **App side:** `desktop-wrapper/src-tauri/src/desktop_update.js` is embedded into the main
  window's initialization script with `include_str!` in `lib.rs` (no new Vite chunk, boot byte or
  precache entry; the boot lock and bundle ceilings are untouched). It is not loaded in the
  sandbox chooser or print windows. The script parses shell answers and refuses any `available`
  answer that is not marked `signed: true` or has no version; checks once on launch; stays quiet
  on `none`, `portable`, `offline` or a failed check; and gates the apply path on: Web Lock
  `pedigree_db_write_v1` held or pending (database save or migration in flight; fail-closed as
  `saving` if Web Locks is absent), an open `[role="dialog"]`, the importer's
  `data-pedigree-importing="1"` DOM marker (set in `useExternalImporterBindings.tsx`), and the
  shell's 1-second `bridge_update_busy` poll (print window, native Save dialog, install running).
  The script runs inside the page under the existing CSP (inline styles are already allowed by
  `style-src 'unsafe-inline'`).
- **Visible line:** the script creates one sticky status line (`#pedigree-desktop-update-line`,
  `role="status"`, aria-label `Windows app update`) with the version, a waiting sentence naming
  the blocking activity and a disabled **Install when idle** button, or the enabled **Install
  Update & Restart** button when idle. It publishes the waiting version on
  `document.documentElement.dataset.desktopUpdateVersion` and a
  `pedigree:desktop-update-state` custom event; `AdminBuildStamp` listens for that event and shows
  the waiting update text, otherwise the checked-on-launch sentence
  `Windows app updates are checked on launch. A signed update shows an update line in the app.`
  (the earlier `In-app update is not available yet.` sentence was replaced in `b160b10e8`).
- **Docs:** `desktop-wrapper/UPDATER_RELEASE.md` covers key handling, the `signer sign --app-version`
  command, the `latest.json` shape and the real-Windows checklist. `desktop-wrapper/BRIDGE_CONTRACT.md`
  names the command result shapes; `desktop-wrapper/README.md` links the updater section. This page
  has a state row in `docs/README.md` and in `docs/agent/README.md`.

### Red first

The first Vitest run failed before the TypeScript modules existed (missing
`src/engine/bridge/desktopUpdater` and `src/components/DesktopUpdateBanner`). The implementation
was then moved to `desktop-wrapper/src-tauri/src/desktop_update.js` and
`src/domain/__tests__/windowsShellUpdater.test.ts` now drives that real script; the shell-file
checks were kept. See the verification section for the green run.

### Verification

Run on Linux on 2026-12-18 in this chat unless marked unrun:

- `npx tsc --noEmit` — pass.
- `npx vitest run src/domain/__tests__/windowsShellUpdater.test.ts src/components/__tests__/adminBuildStamp.render.test.tsx`
  — 20 + 16 = 36 passed. `windowsShellUpdater.test.ts` drives the real
  `desktop_update.js` in jsdom (signed parsing, unsigned/tamper refusal, offline, launch check,
  waiting line, save-lock/dialog/print/import gates, missing Locks API fail-closed, apply success
  and failure, build-stamp dataset) plus the shell-file and signing-doc guards.
- `rustc --edition 2021 --test desktop-wrapper/src-tauri/src/update_gate.rs` — 4 passed.
- `npm run verify:versions`, `verify:windows-installer`, `verify:layers`, `verify:plans`,
  `verify:plan-freshness`, `verify:structure`, `verify:readmes`, `verify:extraction`,
  `verify:inventory`, `verify:wire`, `verify:wire-index`, `verify:agent-doc-links` — pass.
- `npm run relock:boot` — pass; `src/App.tsx`, `index.html` and the third locked file match their
  registered SHA-256 (App and boot files are unchanged from `origin/main`).
- `npm run build -- --base=/` — pass.
- `npm run verify:chunks` — pass: keeper 107 chunks, 626 static edges, 127 precache entries /
  4587 KiB, boot 25 chunks / 1213 KiB, largest code chunk 371 KiB.
- `npm run verify:bundle-budget` — pass: dev preview 114 chunks, 670 static edges, 134 precache
  entries / 4953 KiB against 115 / 674 / 136 / 4955; all ceilings held without a budget edit.
- `verify:gates` — not completed here: the runner stalled in `verify:merge-integrity` for over
  three minutes and was stopped; the individual gates run for this change are listed above.
- `shell-rust-build` — unrun: the Tauri crate was not compiled here (no Windows toolchain or
  WebView2); only the std-only Rust modules ran under `rustc --test`.
- `windows-runtime` — unrun: no Windows machine opened the shell. The real-Windows update proof
  remains open.

### Real-Windows proof — still open

No Windows machine and no Tauri/Rust build ran here. The exact commands and the nine-step checklist
are in [`desktop-wrapper/UPDATER_RELEASE.md`](../../../desktop-wrapper/UPDATER_RELEASE.md). Nothing
about shell runtime behavior, the installer signature check on Windows, the NSIS passive install
restart or the real update from an older build is claimed until that run is recorded here.
