SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — SANDBOX-PORTABLE-EXE-LEAK-1

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

Defect `SANDBOX-PORTABLE-EXE-LEAK-1` from Kim via Bea, 2026-12-18 15:18 CST. Kim saw the
installed Windows EXE show the records of whichever portable sandbox she opened last, while the
portable still isolated its own sandboxes from each other.

**Cause.** Both builds shipped with the same Tauri identifier `org.askkim.pedigree`. The data
folders were already separate (`%LOCALAPPDATA%\org.askkim.pedigree\sandboxes\` for the installed
EXE, `sandboxes\` beside the exe for the portable), but three things still used the shared
identifier:

1. The single-instance plugin keys its Windows lock only by identifier. When the portable was
   running, launching the installed EXE handed off to the portable window and exited, so the
   installed EXE showed the portable's active sandbox. That is the reported leak.
2. On first run the portable's legacy `EBWebView` migration read the installed build's
   `%LOCALAPPDATA%\org.askkim.pedigree\EBWebView` folder, so a portable sandbox could be seeded
   from installed legacy data.
3. `bridge_storage_op` had a fallback to the shared `app_data_dir` if the sandbox manager was not
   ready yet.

**Fix.**

- A portable copy now gets its own runtime Tauri identifier per `sandboxes` root
  (`org.askkim.pedigree.portable.<hash>`, with the `.admintest` suffix kept last for admin-test).
  The installed EXE keeps `org.askkim.pedigree`. The single-instance lock and Tauri app
  directories no longer collide with the installed app or another portable folder.
- Legacy `EBWebView` migration runs for the installed build only. A portable build reads nothing
  from `%LOCALAPPDATA%`.
- The crate's native storage root is always `<sandboxes_root>/<active_id>/bridge-storage`; the
  shared `app_data_dir` fallback is gone, and the manager is registered before the first window
  opens.

**Data safety.** No files were deleted, moved or merged. The installed EXE did not copy portable
records into `%LOCALAPPDATA%`; it showed the running portable window through the single-instance
handoff. Existing installed records stay in `%LOCALAPPDATA%\org.askkim.pedigree\sandboxes\<id>`
and portable records stay in `sandboxes\<id>` beside the portable exe. Do not delete either
folder. Use Settings → backup before any cleanup.

**Needs a real Windows run.** Everything here was checked on Linux (Rust tests could not run
because `rustc` is not installed in this workspace). Kim must confirm on Windows: open one
portable sandbox, close the portable fully, open the installed EXE, and see only installed data.
The exact steps are in PART 2.

## PART 2 — FOR AI / DEVELOPERS

- **Chat and branch:** chat `freebuff/0bcf6faf50f14ac91cd8722e`, branch
  `freebuff/0bcf6faf50f14ac91cd8722e`, fresh `origin/main` `89f39f3e1`.
- **Defect id:** `SANDBOX-PORTABLE-EXE-LEAK-1`. No plan file exists for this defect; no plan
  claim was made.
- **Red first:** new `SANDBOX-PORTABLE-EXE-LEAK-1` cases in
  `src/domain/__tests__/windowsShellPhase1.test.ts` failed on fresh main (4 failed, 22 passed):
  missing `runtime_identifier` / `legacy_ebwebview_source` / `is_portable_build` scoping in
  `lib.rs` and `sandboxes.rs`, the shared `EBWebView` migration source, and the shared
  `app_data_dir` fallback in `storage_root`.
- **Code changes:**
  - `desktop-wrapper/src-tauri/src/sandboxes.rs`:
    - `is_portable_build(exe_dir)`; `resolve_sandboxes_root` uses it.
    - `path_scope_hash(path)` (FNV-1a 64-bit, lowercased path) and
      `runtime_identifier(base_identifier, is_portable, sandboxes_root)`: installed keeps the
      bundled id; portable becomes `org.askkim.pedigree.portable.<hash>`, or
      `org.askkim.pedigree.portable.<hash>.admintest` for the admin-test base id.
    - `legacy_ebwebview_source(is_portable, app_local_data_dir)`: `None` for portable, so the
      portable never reads `%LOCALAPPDATA%`.
    - Rust unit tests: `portable_and_installed_roots_are_disjoint`,
      `portable_identifier_is_unique_and_never_matches_installed`,
      `portable_never_reads_installed_legacy_ebwebview`,
      `installed_records_root_ignores_portable_active_sandbox`.
  - `desktop-wrapper/src-tauri/src/lib.rs`:
    - `run()` builds a mutable Tauri context; when `portable.marker` is beside the exe it sets
      `context.config_mut().identifier = runtime_identifier(&base_id, true, &exe_dir.join("sandboxes"))`
      before the builder and single-instance plugin start. The installed EXE keeps its identifier.
    - `init_sandbox_manager` calls `legacy_ebwebview_source(is_portable, &app_local_data_dir)` so
      migration runs for installed keeper builds only.
    - `storage_root` now locks `SandboxManager` and returns
      `<sandboxes_root>/<active_id>/bridge-storage`; the `app_data_dir` fallback is removed.
    - `app.manage(manager)` runs before the chooser or main window opens, so no command can run
      before the sandbox state exists.
- **Left alone:** `release.yml`, live deploy, gates, ceilings, budgets, prompts, `tauri.conf.json`
  and `tauri.admin-test.conf.json` identifiers, artifact names, and all existing records.
- **Unrun here:** `rustc` is not installed in this workspace, so the new `sandboxes.rs` unit
  tests were not compiled or run. No Windows machine or workflow run was available; the Tauri
  crate was not built here. Proved here: focused Vitest 26/26 (`windowsShellPhase1.test.ts`),
  `tsc --noEmit` exit 0, and the repository gates in the landing report.

### Exact Windows steps for Kim

1. Close both apps fully: click the tray icon and choose **Quit** for the portable and the
   installed app.
2. Do not delete or move records. Installed records stay in
   `%LOCALAPPDATA%\org.askkim.pedigree\sandboxes\`; portable records stay in
   `sandboxes\` beside `pedigree-desktop.exe`.
3. Dispatch `build-windows-installer.yml` on fresh `main` (the artifacts now upload the portable
   folder as one zip). Install the new NSIS/MSI build and extract the new portable zip. Check
   `pedigree-desktop\` holds `pedigree-desktop.exe`, `webview2-fixed-runtime\` and
   `portable.marker`.
4. Open the portable copy. Create or open a sandbox and add one clearly new record (for example
   an animal named `Portable Leak Check`). Close the portable fully through the tray **Quit**.
5. Check that `<portable folder>\sandboxes\sandboxes.json` and the sandbox folder exist.
6. Open the installed EXE. It must show only the installed records, must not show
   `Portable Leak Check`, and Settings → Desktop Sandboxes must say `Installed` with the
   installed records folder.
7. Repeat the other order: open the portable sandbox, then start the installed EXE while the
   portable window is still open. Both windows must be separate; the installed EXE must show only
   installed data and must not simply bring the portable window forward.
8. Confirm the existing installed records are still readable and that uninstalling/reinstalling
   is not needed. If a backup is wanted first, use Settings → backup in the installed app.

### What the installed EXE did with portable data

It did not copy or open portable files under `%LOCALAPPDATA%`. Because both builds used the
identifier `org.askkim.pedigree`, the single-instance plugin handed the second launch to the
already running portable process, which showed its own window and active sandbox. No folder was
merged. Records in both roots stay where they are and remain readable after this fix.

## Housekeeping

- Removed: no temporary files, worktrees or scratch branches were created in this chat; the
  checkout was fast-forwarded to fresh `origin/main`; no dev server was started.
- Kept: existing records in both roots untouched; the chat branch remains until its landing is
  proved by ancestry.
