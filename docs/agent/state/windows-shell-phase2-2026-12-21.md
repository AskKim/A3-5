# Windows shell Phase 2/3 state (2026-12-21)

## PART 1 — FOR HUMANS

The Windows shell's Phase 2 extras are built on Linux: start minimized, a taskbar Jump List,
`.json` file associations, drag-and-drop import, scheduled and on-exit local backups (both off by
default), and Open Backups/Logs Folder. The real Windows checks for these extras still need a
Windows run.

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
- **Phase 2, second group — local backups and folders:**
  - `shell_backups.rs` (pure std) supplies backup names, UTC stamps, schedule due checks and
    folder allowlists; `lib.rs` adds `backupOnExit` (default false) and `backupSchedule` (`off`
    default, `daily`) to `sandboxes.json`, plus `bridge_sandbox_set_backup_on_exit` and
    `bridge_sandbox_set_backup_schedule`.
  - Local backup writes a zip of the active sandbox folder to `backups/`, skipping `backups/`
    itself. The daily worker checks once per minute; the exit backup hides the window at once and
    runs in a worker before exiting, so the close is not held. A failure writes
    `_last_backup_failure.txt`; the next launch's embedded `desktop_shell_notices.js` shows a
    dismissible banner via `bridge_take_shell_notices`.
  - `bridge_shell_open_folder` opens the active sandbox's `backups` or `logs` folder in the system
    file manager.
  - Settings adds both checkboxes and both folder buttons; the shell-incoming transfer script
    moved out of the lazy port into embedded `desktop_incoming.js`, keeping dev precache at the
    4961 KiB ceiling and boot at 1215/1212 KiB.
- **Phase 2, multi-window print preview — decision, not a second full window:** the existing
  print window loads the static `desktop-print.html` without starting the app or opening the
  database, so the herd list in `main` plus a preview in the print window already gives two
  windows against one database owner. A second full app window is not offered because the store
  assumes one owner (SQLite WASM on OPFS and Web Lock `pedigree_db_write_v1`); proving two full
  app windows against one database needs a Windows run. Decision row:
  `2026-12-21-multi-window-print-preview-single-owner`.
- **Phase 3 — network and hardware capabilities behind measurement rows:**
  - `shell_phase3.rs` (pure std) supplies the LAN discovery request/reply lines and removable-drive
    helpers. `lib.rs` adds `bridge_lan_discover_peers` (UDP broadcast on port 45872 with a responder
    thread) and `bridge_usb_drives_list` (Windows `GetLogicalDrives` + `GetDriveTypeW` removable
    drives). Neither is routed into the React local-sync or backup UI yet; each has its own active
    decision row waiting for a real Windows measurement (`2026-12-21-windows-lan-discovery-measurement`,
    `2026-12-21-windows-usb-backup-drive-measurement`).
  - `tauri.conf.json` points `bundle.windows.nsis.installerHooks` at `windows/hooks.nsh`, which
    adds the private/domain-only `Free Pedigree Project Local Sync` firewall rule for
    `pedigree-desktop.exe` on install and deletes it on uninstall. Decision:
    `2026-12-21-windows-nsis-local-sync-firewall-rule`.
  - No Windows run measured LAN peers, USB drive states or the installer firewall rule.
