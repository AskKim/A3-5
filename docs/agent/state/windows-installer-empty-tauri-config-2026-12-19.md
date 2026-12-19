SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — Windows installer empty TAURI_CONFIG fix

**Last-Edited Timestamp:** 2026-12-19

## PART 1 — FOR HUMANS

The keeper Windows installer build failed in run 50442297392 because the shared workflow set
`TAURI_CONFIG` to an empty string when no config path was passed. The Tauri build script reads that
variable whenever it is set and tried to parse the empty value as JSON.

The shared workflow now removes `TAURI_CONFIG` when it is empty or whitespace before the build. It
still passes `--config $env:TAURI_CONFIG` for the admin-test build, which passes a real config path.
The `verify:windows-installer` check now fails if the keeper caller passes `tauri-config`, or if the
shared build step stops removing an empty `TAURI_CONFIG` before `cargo tauri build`.

No Windows build ran here. The next dispatch of `build-windows-installer.yml` confirms the real
installer build.

## PART 2 — FOR AI / DEVELOPERS

- **Defect:** `WIN-INSTALLER-EMPTY-TAURI-CONFIG-1`, from Bea, 2026-12-18 22:31 CST. Failing run
  `50442297392`, job `155641610735`, step "Build NSIS installer and MSI": `EOF while parsing a
  value at line 1 column 0` in `pedigree-desktop v0.1.0-alpha.3`.
- **Base:** fresh `origin/main` `165096d1e`.
- **Fix:** `.github/workflows/reusable-windows-installer.yml` runs
  `if ([string]::IsNullOrWhiteSpace($env:TAURI_CONFIG)) { Remove-Item Env:TAURI_CONFIG -ErrorAction SilentlyContinue }`
  before the existing `if ($env:TAURI_CONFIG)` / `else` build branch, so `--config` is used only for
  a non-empty value. `tauri.conf.json`, the admin-test config, the inputs and the artifact names
  are unchanged.
- **Static check:** `scripts/verify-windows-installer.ts` rejects a `tauri-config:` argument on the
  keeper caller, and requires the empty-guard and the conditional `--config` branch in the shared
  build step before `cargo tauri build`. Focused tests in
  `src/domain/__tests__/windowsInstallerWorkflows.test.ts` cover both shapes. Both failed on the old
  workflow, then passed after the fix.
- **Files touched:** `.github/workflows/reusable-windows-installer.yml`,
  `scripts/verify-windows-installer.ts`, `src/domain/__tests__/windowsInstallerWorkflows.test.ts`,
  `scripts/README.md`, this page, `docs/README.md`, `docs/agent/README.md`, and the wire entry.

## Housekeeping

- Removed: temporary `/tmp` logs and the downloaded actionlint binary after checks.
- Kept: the chat branch until ancestry on `main` is proved; other chats' branches and files untouched.
