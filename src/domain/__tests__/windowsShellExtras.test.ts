/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Windows shell Phase 2/3 extras static guards (`src/domain/__tests__/windowsShellExtras.test.ts`).
 *
 * PART 1 — FOR HUMANS: Pins the shell contracts for the Windows extras that can be checked on
 * Linux (start-minimised, Jump List, file associations and drag-and-drop).
 *
 * PART 2 — FOR AI / DEVELOPERS: Reads the desktop shell files and the lazy incoming-file port.
 * Real Windows behaviour stays for a Windows run; Rust pure-std tests cover the path/argument rules.
 */

import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = process.cwd();

function readRepoFile(relPath: string): string {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

describe('WIN-EXTRAS-1 start minimized, Jump List, file associations and drop import', () => {
  it('WIN-EXTRAS-1 tauri.conf.json associates .json backup and transfer files', () => {
    const config = JSON.parse(readRepoFile('desktop-wrapper/src-tauri/tauri.conf.json')) as {
      bundle?: { fileAssociations?: Array<{ ext?: string[]; role?: string; mimeType?: string }> };
    };
    const associations = config.bundle?.fileAssociations ?? [];
    expect(associations.some((entry) => entry.ext?.includes('json'))).toBe(true);
    expect(associations.some((entry) => entry.role === 'Editor')).toBe(true);
    expect(associations.some((entry) => entry.mimeType === 'application/json')).toBe(true);
  });

  it('WIN-EXTRAS-1 start minimized is saved in the manifest and hides the first window', () => {
    const sandboxes = readRepoFile('desktop-wrapper/src-tauri/src/sandboxes.rs');
    const lib = readRepoFile('desktop-wrapper/src-tauri/src/lib.rs');
    expect(sandboxes).toContain('pub start_minimized: bool');
    expect(lib).toContain('"startMinimized": inner.manifest.start_minimized');
    expect(lib).toContain('bridge_sandbox_set_start_minimized');
    expect(lib).toContain('.visible(show)');
    expect(lib).toContain('guard.manifest.start_minimized');
    expect(lib).toContain('!launch_has_files');
  });

  it('WIN-EXTRAS-1 Jump List tasks are registered for the app identifier', () => {
    const jump = readRepoFile('desktop-wrapper/src-tauri/src/jumplist.rs');
    const lib = readRepoFile('desktop-wrapper/src-tauri/src/lib.rs');
    const cargo = readRepoFile('desktop-wrapper/src-tauri/Cargo.toml');
    expect(jump).toContain('ICustomDestinationList');
    expect(jump).toContain('Open Pedigree');
    expect(jump).toContain('Import Backup or Transfer File');
    expect(jump).toContain('"--task import"');
    expect(lib).toContain('jumplist::register(&app.config().identifier)');
    expect(cargo).toContain("target.'cfg(windows)'.dependencies");
    expect(cargo).toContain('windows = { version = "0.62"');
  });

  it('WIN-EXTRAS-1 file arguments, Jump List import and window drops share one queue', () => {
    const lib = readRepoFile('desktop-wrapper/src-tauri/src/lib.rs');
    const files = readRepoFile('desktop-wrapper/src-tauri/src/shell_files.rs');
    expect(files).toContain('collect_launch_file_paths');
    expect(files).toContain('wants_import_route');
    expect(files).toContain('MAX_INCOMING_FILE_BYTES');
    expect(lib).toContain('struct PendingOpenFiles');
    expect(lib).toContain('bridge_drain_open_files');
    expect(lib).toContain('tauri::WindowEvent::DragDrop');
    expect(lib).toContain('app://open-file-ready');
    expect(lib).toContain('index.html?route={value}');
    expect(lib).toContain('app://navigate-route');
  });

  it('WIN-EXTRAS-1 the shell script drains files and the lazy port takes them only on Tauri', () => {
    const incoming = readRepoFile('src/app/ports/incomingFile.tsx');
    const script = readRepoFile('desktop-wrapper/src-tauri/src/desktop_incoming.js');
    const lib = readRepoFile('desktop-wrapper/src-tauri/src/lib.rs');
    expect(script).toContain("call('bridge_drain_open_files')");
    expect(script).toContain("listen('app://open-file-ready'");
    expect(script).toContain('__pedigreeTakePendingTauriFiles');
    expect(lib).toContain('include_str!("desktop_incoming.js")');
    expect(incoming).toContain('installTauriIncomingFileBridge()');
    expect(incoming).toContain('if (typeof take !== \'function\') return;');
  });

  it('WIN-EXTRAS-1 Settings exposes the start minimized toggle', () => {
    const section = readRepoFile('src/components/settings-sync/DesktopSandboxSection.tsx');
    const client = readRepoFile('packages/engine/src/engine/bridge/desktopSandboxClient.ts');
    expect(section).toContain('Start minimized');
    expect(section).toContain('setStartMinimized');
    expect(client).toContain('bridge_sandbox_set_start_minimized');
  });

  it('WIN-BACKUP-1 scheduled and exit backups are off by default and exit closes the window first', () => {
    const sandboxes = readRepoFile('desktop-wrapper/src-tauri/src/sandboxes.rs');
    const lib = readRepoFile('desktop-wrapper/src-tauri/src/lib.rs');
    const helpers = readRepoFile('desktop-wrapper/src-tauri/src/shell_backups.rs');
    expect(sandboxes).toContain('pub backup_on_exit: bool');
    expect(sandboxes).toContain('pub backup_schedule: String');
    expect(lib).toContain('backup_on_exit: false');
    expect(lib).toContain('backup_schedule: "off"');
    expect(lib).toContain('bridge_sandbox_set_backup_on_exit');
    expect(lib).toContain('bridge_sandbox_set_backup_schedule');
    expect(lib).toContain('spawn_backup_scheduler');
    expect(lib).toContain('begin_exit_with_backup');
    expect(lib).toContain('api.prevent_close()');
    expect(lib).toContain('window.hide()');
    expect(lib).toContain('app_handle.exit(0)');
    expect(helpers).toContain('is_backup_due');
    expect(helpers).toContain('local_backup_filename');
  });

  it('WIN-BACKUP-1 failed backups show on the next launch and folders open from Settings', () => {
    const lib = readRepoFile('desktop-wrapper/src-tauri/src/lib.rs');
    const notices = readRepoFile('desktop-wrapper/src-tauri/src/desktop_shell_notices.js');
    const section = readRepoFile('src/components/settings-sync/DesktopSandboxSection.tsx');
    const client = readRepoFile('packages/engine/src/engine/bridge/desktopSandboxClient.ts');
    expect(lib).toContain('record_backup_failure');
    expect(lib).toContain('bridge_take_shell_notices');
    expect(lib).toContain('bridge_shell_open_folder');
    expect(lib).toContain('include_str!("desktop_shell_notices.js")');
    expect(notices).toContain("call('bridge_take_shell_notices')");
    expect(notices).toContain('pedigree-desktop-backup-notice');
    expect(lib).toContain('BACKUP_FAILURE_FILE');
    expect(section).toContain("'Backups' : 'Logs'");
    expect(section).toContain('Open {kind');
    expect(client).toContain('bridge_shell_open_folder');
  });

  it('WIN-MULTI-WINDOW-1 keeps one main window and one database owner; print opens a static second window', () => {
    const lib = readRepoFile('desktop-wrapper/src-tauri/src/lib.rs');
    const printPage = readRepoFile('public/desktop-print.html');
    expect(lib).toContain('tauri_plugin_single_instance::init');
    expect(lib).toContain('WebviewWindowBuilder::new(app, "main"');
    expect(lib).not.toContain('WebviewWindowBuilder::new(app, "main-2"');
    expect(lib).toContain('WebviewUrl::App(PRINT_WINDOW_PAGE.into())');
    expect(lib).toContain('join("_print")');
    expect(printPage).not.toMatch(/index\.html|sqlite|indexedDB|opfs/i);
    const decisions = JSON.parse(readRepoFile('docs/decisions/decisions.json')) as {
      decisions: Array<{ id: string; status: string }>;
    };
    expect(
      decisions.decisions.some(
        (row) => row.id === '2026-12-21-multi-window-print-preview-single-owner' && row.status === 'active'
      )
    ).toBe(true);
  });

  it('WIN-PHASE3-1 exposes LAN discovery and USB drive commands with decision rows', () => {
    const lib = readRepoFile('desktop-wrapper/src-tauri/src/lib.rs');
    const helpers = readRepoFile('desktop-wrapper/src-tauri/src/shell_phase3.rs');
    expect(lib).toContain('bridge_lan_discover_peers');
    expect(lib).toContain('spawn_lan_responder');
    expect(lib).toContain('bridge_usb_drives_list');
    expect(helpers).toContain('LAN_DISCOVERY_PORT');
    expect(helpers).toContain('PEDIGREE_DISCOVER_V1');
    expect(helpers).toContain('list_removable_drives');
    const decisions = JSON.parse(readRepoFile('docs/decisions/decisions.json')) as {
      decisions: Array<{ id: string; status: string }>;
    };
    for (const id of [
      '2026-12-21-windows-lan-discovery-measurement',
      '2026-12-21-windows-usb-backup-drive-measurement',
      '2026-12-21-windows-nsis-local-sync-firewall-rule',
    ]) {
      expect(decisions.decisions.some((row) => row.id === id && row.status === 'active')).toBe(true);
    }
  });

  it('WIN-PHASE3-1 NSIS hook adds a private/domain local-sync firewall rule and removes it', () => {
    const config = JSON.parse(readRepoFile('desktop-wrapper/src-tauri/tauri.conf.json')) as {
      bundle?: { windows?: { nsis?: { installerHooks?: string } } };
    };
    expect(config.bundle?.windows?.nsis?.installerHooks).toBe('./windows/hooks.nsh');
    const hooks = readRepoFile('desktop-wrapper/src-tauri/windows/hooks.nsh');
    expect(hooks).toContain('NSIS_HOOK_POSTINSTALL');
    expect(hooks).toContain('NSIS_HOOK_POSTUNINSTALL');
    expect(hooks).toContain('netsh advfirewall firewall add rule');
    expect(hooks).toContain('profile=private,domain');
    expect(hooks).not.toContain('profile=any');
    expect(hooks).not.toContain('public');
    expect(hooks).toContain('netsh advfirewall firewall delete rule');
    expect(hooks).toContain('Free Pedigree Project Local Sync');
  });
});
