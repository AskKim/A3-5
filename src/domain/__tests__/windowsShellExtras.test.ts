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

  it('WIN-EXTRAS-1 the lazy incoming-file port drains shell files only when a Tauri host exists', () => {
    const incoming = readRepoFile('src/app/ports/incomingFile.tsx');
    expect(incoming).toContain("invoke('bridge_drain_open_files')");
    expect(incoming).toContain("listen('app://open-file-ready'");
    expect(incoming).toContain('installTauriIncomingFileBridge()');
    expect(incoming).toContain('if (!invoke) return;');
  });

  it('WIN-EXTRAS-1 Settings exposes the start minimized toggle', () => {
    const section = readRepoFile('src/components/settings-sync/DesktopSandboxSection.tsx');
    const client = readRepoFile('src/engine/bridge/desktopSandboxClient.ts');
    expect(section).toContain('Start minimized');
    expect(section).toContain('setStartMinimized');
    expect(client).toContain('bridge_sandbox_set_start_minimized');
  });
});
