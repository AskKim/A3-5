SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — Windows installer icon, 2026-12-19

**Last-Edited Timestamp:** 2026-12-19
**Job:** request `WINDOWS-INSTALLER-ICON-1` from Bea, 2026-12-19 01:56 CST, from Kim's 20:26 note.
**Base:** fresh `origin/main` `7d317bd02f` (fetched before edits). Work only in `AskKim/A3-5`; landing through the Merge Train.

## PART 1 — FOR HUMANS

The Windows NSIS setup and uninstaller now use the app's own `icon.ico` instead of the generic NSIS/Tauri red-black arc icon. The MSI and installed app already used the app icon; no unsupported WiX key was invented.

**What was checked before editing:**

- `desktop-wrapper/src-tauri/icons/icon.ico` is the app's own icon, not the default Tauri icon: it is byte-identical to `public/favicon.ico` (SHA-256 `618e44be83c3f8dfbcd774285330a27f05ee5bb170aa95c39ca76a71f55cb553`, 2786 bytes), and its extracted images show the dark-green house/pedigree mark. It is a proper multi-size ICO: 3 entries, 48x48, 32x32 and 16x16, each a 32bpp PNG image inside the ICO container.
- Tauri v2 supports `bundle.windows.nsis.installerIcon` and `bundle.windows.nsis.uninstallerIcon`. Its `WixConfig` has no installer-icon key and `WindowsConfig` has no `iconPath` key. For MSI, Tauri uses the `.ico` from `bundle.icon` for `ProductIcon` / `ARPPRODUCTICON`; `bundle.icon` already includes `icons/icon.ico`. The installed app icon also comes from `bundle.icon`, so it was already set to the app icon.
- `tauri.admin-test.conf.json` only overrides `productName` and `identifier`. Tauri merges it over the base config, so it inherits the same NSIS icon and `bundle.icon` without a separate icon.

**Red-first failing tests on current main (`7d317bd02f`):**

- `src/domain/__tests__/windowsInstallerIcon.test.ts` — `WINDOWS-INSTALLER-ICON-1 points the NSIS installer and uninstaller icons at the app icon`
- `src/domain/__tests__/windowsInstallerIcon.test.ts` — `WINDOWS-INSTALLER-ICON-1 keeps the admin-test build on the same installer icon`

Before the fix both failed with `AssertionError: expected undefined to be 'icons/icon.ico'` (1 file failed, 2 failed | 1 passed of 3 tests on old main). The third test already passed because it guards the existing multi-size app icon and MSI/app `bundle.icon` setup.

**Fix:** in `desktop-wrapper/src-tauri/tauri.conf.json`, the `bundle.windows.nsis` block now has:

```json
"nsis": {
  "installMode": "currentUser",
  "installerIcon": "icons/icon.ico",
  "uninstallerIcon": "icons/icon.ico"
}
```

`bundle.icon` still lists `icons/32x32.png`, `icons/128x128.png` and `icons/icon.ico`. No WiX key was added because Tauri v2 rejects unknown keys under `wix`.

**Checks:** `npx tsc --noEmit` PASS; focused tests 3 files / 42 tests PASS; `npm run build` PASS (keeper `assets/index-DfoX_uIk.js`); `npm run verify:chunks` PASS (107 chunks, 627 static edges, 0 cycles); `npm run verify:bundle-budget` PASS (dev preview 134 entries / 4955 KiB, largest 372 KiB, boot 25 / 1216 KiB; keeper 127 entries / 4588 KiB, largest 371 KiB, boot 25 / 1213 KiB; ceilings unchanged); `npm run verify:gates` PASS after `npm run knowledge:write`; docs audits PASS (`audit:docs -- --check`, `verify:landing-tree`, `verify:wire`, `verify:wire-index`).

**Not seen on real Windows:** the Windows installer and its wizard were not built or opened here. This environment cannot build or run the Windows NSIS/MSI installer. Kim should rebuild the Windows installer through the workflow and recheck the setup wizard icon on real Windows.

**Housekeeping:** removed temporary icon previews `.ico-48-preview.png`, `.ico-16-preview.png`, `.favicon-32-preview.png`, `/tmp/wrapper-ico-48.png`, `/tmp/wrapper-ico-32.png`, `/tmp/wrapper-ico-16.png` and the `/tmp/windows-installer-icon-*` logs, removed `dist/`, and deleted the temporary queue branch after its commit was on `origin/main`. Kept only the committed config, test, state page, README rows, regenerated knowledge base and wire entry; no workflow, gate, ceiling, budget, master prompt or live repo was changed.

## PART 2 — FOR AI / DEVELOPERS

- **Config changed:** `desktop-wrapper/src-tauri/tauri.conf.json` — added `bundle.windows.nsis.installerIcon` and `bundle.windows.nsis.uninstallerIcon`, both `"icons/icon.ico"` (path relative to `src-tauri`, matching `bundle.icon`). `bundle.windows.wix` still only sets `version`; `bundle.icon` already includes `icons/icon.ico`.
- **Admin-test:** `desktop-wrapper/src-tauri/tauri.admin-test.conf.json` unchanged; it has only `productName` and `identifier`, so the `--config` merge inherits the base `bundle` config. No deliberate separate icon exists.
- **Test added:** `src/domain/__tests__/windowsInstallerIcon.test.ts` has three deterministic tests: (1) NSIS `installerIcon` and `uninstallerIcon` equal `icons/icon.ico` and those files exist; (2) the admin-test effective NSIS icon and `bundle.icon` inherit the same app icon; (3) `bundle.targets` includes `nsis` and `msi`, `bundle.icon` includes `icons/icon.ico`, `wix` has no invalid `installerIcon` / `iconPath`, and `icon.ico` equals `public/favicon.ico` bytes and contains at least 16/32/48 square PNG entries with valid offsets.
- **Red log:** `/tmp/windows-installer-icon-red.log` (removed after landing) showed `Test Files 1 failed (1)` / `Tests 2 failed | 1 passed (3)` on old `7d317bd02f`, with `AssertionError: expected undefined to be 'icons/icon.ico'` for both NSIS and admin-test tests.
- **Why MSI is covered by `bundle.icon`:** Tauri v2 official config reference lists no icon key on `WixConfig` or `WindowsConfig`; NSIS has `installerIcon` / `uninstallerIcon`, WiX has none. Tauri's MSI bundler derives `ProductIcon` from `bundle.icon`'s `.ico` (internal default `icons/icon.ico`); this repo already ships `icons/icon.ico` in `bundle.icon`, so the MSI and installed app icon were already app-owned. The test rejects an invented `wix.installerIcon` key.
- **Checks:** `npx tsc --noEmit` exit 0; focused `npx vitest run src/domain/__tests__/windowsInstallerIcon.test.ts src/domain/__tests__/windowsShellPhase1.test.ts src/domain/__tests__/windowsInstallerWorkflows.test.ts` — 3 files / 42 tests passed; `npm run build` exit 0; `npm run verify:chunks` PASS (`107 chunks, 627 static edges, 0 distinct cycle(s)`); `npm run verify:bundle-budget` PASS (dev preview 134 entries / 4955 KiB, largest 372 KiB, boot 25 / 1216 KiB; keeper 127 entries / 4588 KiB, largest 371 KiB, boot 25 / 1213 KiB; ceilings unchanged); `npm run knowledge:write` regenerated `KNOWLEDGE_BASE.md`; `npm run verify:gates` PASS; docs audits PASS (`audit:docs -- --check`, `verify:landing-tree`, `verify:wire`, `verify:wire-index`). No gate, ceiling, budget, workflow or master prompt file changed.
- **Limits:** no Windows build, NSIS compile, WiX/MSI link, or wizard screenshot was run in this Linux environment; no live deploy or `AskKim/Pedigree` change.
