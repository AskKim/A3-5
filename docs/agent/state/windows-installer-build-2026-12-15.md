# Windows installer build — first successful run on main

**Last-Edited Timestamp:** 2026-12-15

## PART 1 — FOR HUMANS

On 2026-12-15 the manual Windows build workflow ran on `main` and produced all three
artifacts: the NSIS `.exe` installer, the `.msi` installer and the portable zip. It took
three dispatches to get there.

The first dispatch failed before the build: `NODE_ENV: production` was set for the whole
workflow, so `npm ci` skipped the dev packages and `vite` was not found. That is fixed by
scoping `NODE_ENV` to the build step only, as the CI workflow already does.

The second dispatch compiled the Rust shell and built the NSIS installer, then stopped at
the MSI: WiX rejects the `alpha.3` pre-release text in `0.1.0-alpha.3`. The fix sets the
MSI-only WiX version to `0.1.0.3`; the app version stays `0.1.0-alpha.3`.

The third dispatch on `main` (`4ded958a8`) succeeded and uploaded:

- `windows-installer-nsis` — 4,833,169 bytes (contains `The Free Pedigree Project_0.1.0-alpha.3_x64-setup.exe`, 4.63 MiB)
- `windows-installer-msi` — 5,781,710 bytes (contains `The Free Pedigree Project_0.1.0-alpha.3_x64_en-US.msi`, 5.72 MiB)
- `windows-portable-zip` — 5,844,479 bytes (contains `pedigree-desktop-windows.zip`)

The workflow still publishes nothing: no release, no tag. Nobody has opened the built
shell on Windows yet, so the runtime checks (printing, folder picker, OCR, camera, Back)
are still open.

## PART 2 — FOR AI / DEVELOPERS

### Chat and plan

- Chat: `freebuff/3925724e33a83eda60dc0db7`
- Plan: `docs/plans/workorder-windows-installer.yaml` — Phase 1 row 11 (Windows workflow build).

### Runs on main

1. **Run `49496763600`** — `f29a82ccf`, 2026-12-15T08:22:50Z, failure.
   - Failing step: `Install dependencies and build the PWA at the root base`.
   - Log line: `'vite' is not recognized as an internal or external command, operable program or batch file.`
   - Cause: workflow-level `NODE_ENV: production` made `npm ci` omit devDependencies (`added 23 packages`).
   - Fix `f6bbbc4e1`: remove workflow-level `NODE_ENV`; split `npm ci` into its own step and keep `NODE_ENV: production` on the build step only, matching `.github/workflows/ci.yml`. Landed on `main` as `0c5add47b`.
2. **Run `49497538348`** — `0c5add47b`, 2026-12-15T08:27:35Z, failure.
   - Failing step: `Build NSIS installer and MSI`.
   - Log line: `Error failed to bundle project: \`optional pre-release identifier in app version must be numeric-only and cannot be greater than 65535 for msi target\``
   - The Rust shell compiled (release, 4m 33s), the NSIS `.exe` was produced, then the WiX MSI step failed on the app version `0.1.0-alpha.3`.
   - Fix `dad5f8c85`: add `bundle.windows.wix.version: "0.1.0.3"` in `desktop-wrapper/src-tauri/tauri.conf.json`; the product/app version stays `0.1.0-alpha.3`. Landed on `main` as `4ded958a8`.
3. **Run `49501968556`** — `4ded958a8`, 2026-12-15T08:53:59Z, **success** at 09:10:56Z.
   - URL: `https://github.com/AskKim/A3-5/actions/runs/49501968556`
   - Every step succeeded: PWA root-base build (`npm run build -- --base=/`), Rust stable, `cargo install tauri-cli --version "^2" --locked`, `cargo tauri build --bundles nsis,msi`, portable zip, three artifact uploads.

### Artifacts from run `49501968556`

| Artifact | Artifact zip size | Built file inside |
| --- | ---: | --- |
| `windows-installer-nsis` | 4,833,169 bytes | `The Free Pedigree Project_0.1.0-alpha.3_x64-setup.exe` (4.63 MiB) |
| `windows-installer-msi` | 5,781,710 bytes | `The Free Pedigree Project_0.1.0-alpha.3_x64_en-US.msi` (5.72 MiB) |
| `windows-portable-zip` | 5,844,479 bytes | `portable/pedigree-desktop-windows.zip` (contains `pedigree-desktop.exe`) |

Artifact IDs: `windows-installer-nsis` 16860448282, `windows-installer-msi` 16860353631,
`windows-portable-zip` 16860478294. No release or tag was created.

### Config check against the workflow

- Root-base PWA build: `npm run build -- --base=/` passes; Vite 8.4.2 build completed in 1.95s.
- `TAURI_DIR=desktop-wrapper/src-tauri` is set as a workflow env but is not read by `cargo tauri build`; the build step's `working-directory: desktop-wrapper` lets the Tauri CLI find `src-tauri/` itself. The run succeeded with this setup.
- Rust: `dtolnay/rust-toolchain@stable`; Tauri CLI: `cargo install tauri-cli --version "^2" --locked`; Tauri crates resolved to `tauri 2.13.1`.
- Icons: `icons/32x32.png`, `icons/128x128.png` and `icons/icon.ico` all exist and the bundles built.
- Capabilities: `capabilities/default.json` allows `core:default` and `notification:default`. It names no custom scheme; there is no Android custom scheme in `desktop-wrapper/`. Plugin calls from Rust (dialog, opener) do not go through the webview capability list.
- Bundle targets: `tauri.conf.json` names `["nsis", "msi"]`; the workflow runs `--bundles nsis,msi`; the portable zip is assembled by the workflow from `target/release/pedigree-desktop.exe`.

### What is in flight / waits on whom

- Runtime checks still need a real Windows launch: A4 print measurement (`bridge_print_document`), `showDirectoryPicker`, OCR assets, camera `getUserMedia`, and Back/Forward.
- Kim must still add `http://127.0.0.1:45871/oauth/callback` to the existing Google OAuth client before Google sign-in can be tested in the shell.

### Files touched

- `.github/workflows/build-windows-installer.yml` (fix `f6bbbc4e1`, landed `0c5add47b`)
- `desktop-wrapper/src-tauri/tauri.conf.json` (fix `dad5f8c85`, landed `4ded958a8`)
- `docs/agent/state/windows-installer-build-2026-12-15.md` (this page)
- `docs/README.md` (state page rows)
- `docs/agent/team/wire/bo.md`, `docs/agent/team/wire/INDEX.md` (wire entry)

### Next exact step

Download the three artifacts from run `49501968556`, install and open the shell on a
Windows machine, then record the A4 print measurement, folder picker, OCR, camera and
Back/Forward results in `docs/plans/workorder-windows-installer.yaml`.
