SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — installed app names are Free Pedigree Project

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

The installed app names drop the leading "The" so the apps sort under F in the Start menu, launcher
and app list. Kim asked for this on 2026-12-18 through Bea. The Windows keeper installer and app are
named "Free Pedigree Project". The Windows admin-test build is named "Free Pedigree Project (Admin
Test)". The Android launcher label and the web app install name are "Free Pedigree Project". The iOS
home-screen title is the same.

Only installed and launcher names changed. The in-app top-bar title, page titles and meta text,
OAuth app name, docs prose and repo name stay as they are.

## PART 2 — FOR AI / DEVELOPERS

- **Chat and branch:** chat `freebuff/1ed92e24c1c39ef1b9d90bc5`, fresh `origin/main` base
  `ec14bb317`. No plan file exists for this small naming change, so no plan claim was made.
- **What changed:**
  - `desktop-wrapper/src-tauri/tauri.conf.json` — `productName` is `Free Pedigree Project`.
  - `desktop-wrapper/src-tauri/tauri.admin-test.conf.json` — `productName` is
    `Free Pedigree Project (Admin Test)`.
  - `desktop-wrapper/src-tauri/src/lib.rs` — the `product_name` fallback string is
    `Free Pedigree Project`; the real value still comes from `productName` and names the main window
    and the "Choose Sandbox" window title.
  - `android-wrapper/app/build.gradle.kts` — the default `pedigree.wrapper.appName` is
    `Free Pedigree Project`. The debug label derives to `Free Pedigree Project (Debug)`, and the
    diagnostics clip label derives to `Free Pedigree Project Diagnostics`.
  - `vite.config.ts` — the PWA manifest `name` and `short_name` are `Free Pedigree Project`
    (previously `Pedigree`).
  - `index.html` — `apple-mobile-web-app-title` is `Free Pedigree Project` (the iOS home-screen
    installed label; no iOS plist exists in the repo). `src/domain/bootEntryLocks.ts` and
    `EXTRACTION_INVENTORY.md` were re-pinned with `npm run relock:boot -- --write` because the
    index.html hash moved.
- **Derived names that change (no artifact names were renamed):**
  - Tauri NSIS installer output follows `productName`: expected
    `Free Pedigree Project_<version>_x64-setup.exe` (was `The Free Pedigree Project_<version>_x64-setup.exe`).
  - Tauri MSI output follows `productName`: expected
    `Free Pedigree Project_<version>_x64_en-US.msi` (admin-test adds `(Admin Test)`).
  - Windows Start menu shortcut, uninstall/Apps list display name and window titles follow
    `productName`.
  - Portable folder/zip names (`pedigree-desktop`, `pedigree-desktop-windows.zip`, admin
    `pedigree-desktop-admin-test`, `pedigree-desktop-windows-admin-test.zip`), the portable
    `pedigree-desktop.exe` rename and every GitHub artifact name are workflow inputs and do not
    change.
  - Android APK file names and artifact names do not change; only the launcher label does.
  - App identifiers and storage folders (`org.askkim.pedigree`, `org.askkim.pedigree.admintest`,
    `org.askkim.pedigree.wrapper`) do not change.
- **Left alone on purpose:** the in-app top bar, `src/hooks/useRouteChrome.ts` page-title suffix,
  `index.html` page title/OG/Twitter text, OAuth completion page text
  (`desktop-wrapper/src-tauri/src/oauth_loopback.rs`), backup archive prose, docs prose, the repo
  name, `release.yml`, deploy, gates, ceilings, budgets and prompts.
- **Tests and checks:** no test asserts a literal installed name; `windowsShellPhase1.test.ts` only
  checks that admin-test and keeper `productName` values differ, which still holds. Focused tests
  run for the touched surfaces, plus `npm run verify:gates`.
- **What was not run:** no Windows installer build and no Android APK build ran here, so the
  derived NSIS/MSI file names and the launcher label on a real device are not yet seen.
- **What waits on whom:** a Windows dispatch confirms the installer file names and Start menu
  entry; an Android build confirms the launcher label.
- **Files touched:** `desktop-wrapper/src-tauri/tauri.conf.json`,
  `desktop-wrapper/src-tauri/tauri.admin-test.conf.json`,
  `desktop-wrapper/src-tauri/src/lib.rs`, `android-wrapper/app/build.gradle.kts`, `vite.config.ts`,
  `index.html`, `src/domain/bootEntryLocks.ts`, `EXTRACTION_INVENTORY.md`, this page,
  `docs/README.md`, `docs/agent/README.md`, `docs/agent/team/wire/chats.md` and
  `docs/agent/team/wire/INDEX.md`.
