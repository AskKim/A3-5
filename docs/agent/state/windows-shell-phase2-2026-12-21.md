# Windows shell Phase 2/3 state (2026-12-21)

## PART 1 — FOR HUMANS

The Windows shell's first Phase 2 extras are built on Linux: start minimized, a taskbar Jump List,
`.json` file associations and drag-and-drop import. The real Windows checks for these extras still
need a Windows run.

## PART 2 — FOR AI / DEVELOPERS

Workorder: `AskKim/staging` `plans/workorder-windows-installer.yaml`, claimed by `buffy` on 2026-12-21.
The owner reported the real Windows 11 Phase 1 testing is done, and OAuth registration stays after
the build as decided.

## Rows built on Linux

- **Phase 2, first group — start-minimized, Jump List, file associations, drag-and-drop:**
  - `sandboxes.rs` and `lib.rs` store `startMinimized` in `sandboxes.json` (off by default), add
    `bridge_sandbox_set_start_minimized`, and create the main window hidden when the setting is on.
    A file launch or Import task shows the window.
  - `jumplist.rs` registers two Jump List tasks (`Open Pedigree`, `Import Backup or Transfer File`)
    through `ICustomDestinationList` with the `windows` crate on Windows; other hosts compile a
    no-op.
  - `tauri.conf.json` associates `.json` backup and transfer files with the app.
  - `shell_files.rs` validates `.json`, `.zip`, `.sqlite`, `.sqlite3` and `.db` files and parses
    launch arguments; `lib.rs` queues files from file associations, Jump List tasks and window
    drops through `bridge_drain_open_files`.
  - The lazy incoming-file port drains the shell queue only when a Tauri host exists, so the
    browser build is unchanged. Settings gains the Start minimized checkbox.

## Checks and limits

- Linux static tests pin the shell configuration and bridge contracts; pure-std Rust tests cover
  path, extension, argument, route and Jump List task helpers.
- No Windows machine here: the Tauri crate was not built and the Jump List COM calls, real file
  association, start-minimized window and live drag-and-drop still need a Windows run.
- Second group, multi-window print preview and Phase 3 rows remain open in the workorder.
