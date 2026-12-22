/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Windows shell Phase 1 defect guards (`src/domain/__tests__/windowsShellPhase1.test.ts`).
 *
 * PART 1 — FOR HUMANS: Pins the adapter mappings and the shell file contracts for the Windows
 * shell rows that need no Windows machine (print window, Save cancel, file names, CSP and version).
 *
 * PART 2 — FOR AI / DEVELOPERS: The adapter tests run the real `desktopBridgeAdapter`; the
 * shell-file tests read `desktop-wrapper/src-tauri/` and `public/desktop-print.*` on the repository
 * tree so a regression in the static print page, capabilities, CSP or version wiring fails here.
 * Rust behaviour itself is pinned by `desktop-wrapper/src-tauri/src/shell_naming.rs` unit tests.
 */

import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import {
  createDesktopBridgeDelegates,
  type DesktopHostLike,
} from '@engine/bridge/desktopBridgeAdapter';

const ROOT = process.cwd();

function readRepoFile(relPath: string): string {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

function makeTauriHost(
  handler: (cmd: string, args?: Record<string, unknown>) => Promise<unknown>
): DesktopHostLike {
  const invoke = async <T = unknown>(cmd: string, args?: Record<string, unknown>): Promise<T> =>
    (await handler(cmd, args)) as T;
  return { __TAURI_INTERNALS__: { invoke } };
}

function printCommandSource(): string {
  const source = readRepoFile('desktop-wrapper/src-tauri/src/lib.rs');
  const start = source.indexOf('async fn bridge_print_document');
  const end = source.indexOf('/// Native storage bridge', start);
  expect(start).toBeGreaterThan(-1);
  expect(end).toBeGreaterThan(start);
  return source.slice(start, end);
}

describe('WIN-PRINT-BOOTS-APP-1 print window', () => {
  it('WIN-PRINT-BOOTS-APP-1 adapter maps the opened print result to true', async () => {
    const invoke = vi.fn(async (cmd: string, _args?: Record<string, unknown>) =>
      cmd === 'bridge_print_document'
        ? { ok: true, status: 'opened', label: 'print-1700000000000-1' }
        : true
    );
    const host = makeTauriHost((cmd, args) => invoke(cmd, args));
    const delegates = createDesktopBridgeDelegates(host);
    expect(
      await delegates!.printDocument!({
        title: 'Pedigree',
        htmlContent: '<p>Pedigree</p>',
        orientation: 'portrait',
      })
    ).toBe(true);
    expect(invoke).toHaveBeenCalledWith(
      'bridge_print_document',
      expect.objectContaining({ title: 'Pedigree', htmlContent: '<p>Pedigree</p>' })
    );
  });

  it('WIN-PRINT-BOOTS-APP-1 adapter maps a failed print result to false', async () => {
    const host = makeTauriHost(async () => ({
      ok: false,
      status: 'failed',
      error: 'could not create print window',
    }));
    const delegates = createDesktopBridgeDelegates(host);
    expect(await delegates!.printDocument!({ htmlContent: '<p>Pedigree</p>' })).toBe(false);
  });

  it('WIN-PRINT-BOOTS-APP-1 print window loads the static print page, not index.html', () => {
    const source = printCommandSource();
    expect(readRepoFile('desktop-wrapper/src-tauri/src/lib.rs')).toContain(
      'const PRINT_WINDOW_PAGE: &str = "desktop-print.html";'
    );
    expect(source).toContain('WebviewUrl::App(PRINT_WINDOW_PAGE.into())');
    expect(source).not.toContain('index.html');
    expect(source).toContain('"status": "opened"');
    expect(source).toContain('"status": "failed"');
  });

  it('WIN-PRINT-BOOTS-APP-1 print page never starts the app and closes its window', () => {
    const html = readRepoFile('public/desktop-print.html');
    const script = readRepoFile('public/desktop-print.js');
    expect(html).toContain('src="desktop-print.js"');
    expect(html).not.toContain('index.html');
    expect(html).not.toContain('/src/');
    expect(script).toContain('window.__pedigreePrint');
    expect(script).toContain('window.print()');
    expect(script).toContain("'plugin:window|close'");
    expect(script).not.toMatch(/import\s|registerSW|__TAURI__\b/);
  });

  it('WIN-PRINT-BOOTS-APP-1 print window labels are unique and skipped by window-state', () => {
    const lib = readRepoFile('desktop-wrapper/src-tauri/src/lib.rs');
    const naming = readRepoFile('desktop-wrapper/src-tauri/src/shell_naming.rs');
    expect(naming).toContain('format!("print-{now_millis}-{sequence}")');
    expect(lib).toContain('next_print_window_label(now_millis)');
    expect(lib).toContain('with_filter(|label| !shell_naming::is_print_window_label(label)');

    const mainCapability = JSON.parse(
      readRepoFile('desktop-wrapper/src-tauri/capabilities/default.json')
    ) as { windows: string[]; permissions: string[] };
    expect(mainCapability.windows).toEqual(['main']);
    const printCapability = JSON.parse(
      readRepoFile('desktop-wrapper/src-tauri/capabilities/print.json')
    ) as { windows: string[]; permissions: string[] };
    expect(printCapability.windows).toEqual(['print-*']);
    expect(printCapability.permissions).toEqual(['core:window:allow-close']);
  });

  it('WIN-PRINT-BOOTS-APP-1 bridge contract names the print result shape', () => {
    const contract = readRepoFile('desktop-wrapper/BRIDGE_CONTRACT.md');
    expect(contract).toContain('desktop-print.html');
    expect(contract).toContain('"status": "opened"');
    expect(contract).toContain('print-<millis>-<sequence>');
  });
});

describe('WIN-SAVE-CANCEL-1 Save dialog cancel', () => {
  it('WIN-SAVE-CANCEL-1 adapter maps a canceled Save dialog to a quiet no-op', async () => {
    const host = makeTauriHost(async (cmd) =>
      cmd === 'bridge_export_binary' ? { ok: true, status: 'canceled' } : true
    );
    const delegates = createDesktopBridgeDelegates(host);
    const result = await delegates!.exportBinary!({
      filename: 'pedigree.htm',
      mimeType: 'text/html',
      mode: 'save',
      bytes: new Uint8Array([1, 2, 3]),
    });
    expect(result).toEqual({ ok: true, handledBy: 'native-desktop', canceled: true });
  });

  it('WIN-SAVE-CANCEL-1 adapter maps a real save error to an error result', async () => {
    const host = makeTauriHost(async (cmd) =>
      cmd === 'bridge_export_binary'
        ? { ok: false, status: 'failed', error: 'disk full' }
        : true
    );
    const delegates = createDesktopBridgeDelegates(host);
    const result = await delegates!.exportBinary!({
      filename: 'pedigree.htm',
      mimeType: 'text/html',
      mode: 'save',
      bytes: new Uint8Array([1, 2, 3]),
    });
    expect(result).toEqual({ ok: false, handledBy: 'error', error: 'disk full' });
  });

  it('WIN-SAVE-CANCEL-1 adapter maps a saved result to a plain success', async () => {
    const host = makeTauriHost(async (cmd) =>
      cmd === 'bridge_export_binary' ? { ok: true, status: 'saved' } : true
    );
    const delegates = createDesktopBridgeDelegates(host);
    const result = await delegates!.exportBinary!({
      filename: 'pedigree.htm',
      mimeType: 'text/html',
      mode: 'save',
      bytes: new Uint8Array([1, 2, 3]),
    });
    expect(result).toEqual({ ok: true, handledBy: 'native-desktop' });
  });

  it('WIN-SAVE-CANCEL-1 shell and contract no longer treat cancel as a failure', () => {
    const lib = readRepoFile('desktop-wrapper/src-tauri/src/lib.rs');
    const contract = readRepoFile('desktop-wrapper/BRIDGE_CONTRACT.md');
    expect(lib).toContain('"status": "canceled"');
    expect(lib).toContain('"status": "saved"');
    expect(lib).not.toContain('Save dialog canceled');
    expect(contract).toContain('"status": "canceled"');
    expect(contract).toContain('canceled: true');
  });
});

describe('WIN-CSP-VERSION-1 CSP, version source and workflow', () => {
  it('WIN-CSP-VERSION-1 tauri.conf.json sets a real CSP and keeps the global API only for Back', () => {
    const conf = JSON.parse(readRepoFile('desktop-wrapper/src-tauri/tauri.conf.json')) as {
      app: { withGlobalTauri: boolean; security: { csp: string | null } };
    };
    // `window.__TAURI__.event.listen` is the tray Back hook; moving it to __TAURI_INTERNALS__
    // would add about 650 B to the boot closure, which is at its fixed ceiling.
    expect(conf.app.withGlobalTauri).toBe(true);
    const adapter = readRepoFile('packages/engine/src/engine/bridge/desktopBridgeAdapter.ts');
    expect(adapter).toContain("host.__TAURI__?.event?.listen");
    expect(adapter).not.toContain('plugin:event|listen');
    const csp = conf.app.security.csp;
    expect(typeof csp).toBe('string');
    const policy = csp as string;
    for (const source of [
      "default-src 'self'",
      "script-src 'self' 'wasm-unsafe-eval'",
      "style-src 'self' 'unsafe-inline'",
      "object-src 'none'",
      "base-uri 'self'",
      "worker-src 'self' blob:",
      'ipc:',
      'http://ipc.localhost',
      'https://www.googleapis.com',
      'https://graph.microsoft.com',
    ]) {
      expect(policy).toContain(source);
    }
    expect(policy).not.toContain("'unsafe-eval'");
  });

  it('WIN-CSP-VERSION-1 package.json is the one version source for the shell', () => {
    const pkg = JSON.parse(readRepoFile('package.json')) as { version: string };
    const versionJson = JSON.parse(readRepoFile('public/version.json')) as { appVersion: string };
    const conf = JSON.parse(readRepoFile('desktop-wrapper/src-tauri/tauri.conf.json')) as {
      version: string;
      bundle: { windows: { wix: { version: string } } };
    };
    const cargo = readRepoFile('desktop-wrapper/src-tauri/Cargo.toml');
    expect(conf.version).toBe('../../package.json');
    expect(versionJson.appVersion).toBe(pkg.version);
    expect(cargo).toMatch(new RegExp(`^version = "${pkg.version.replace(/\./g, '\\.')}"$`, 'm'));
    const parts = /^(\d+)\.(\d+)\.(\d+)-(?:alpha|beta|rc)\.([1-9]\d*)$/.exec(pkg.version);
    expect(parts).not.toBeNull();
    expect(conf.bundle.windows.wix.version).toBe(`${parts![1]}.${parts![2]}.${parts![3]}.${parts![4]}`);
  });

  it('WIN-CSP-VERSION-1 workflow drops TAURI_DIR, runs checks first and records the unsigned warning', () => {
    const keeper = readRepoFile('.github/workflows/build-windows-installer.yml');
    const setup = readRepoFile('.github/workflows/reusable-platform-setup.yml');
    const windows = readRepoFile('.github/workflows/reusable-windows-installer.yml');
    for (const workflow of [keeper, setup, windows]) expect(workflow).not.toContain('TAURI_DIR');
    const checksAt = setup.indexOf('npm run verify:gates');
    const buildAt = setup.indexOf('npm run build -- --base=/');
    expect(checksAt).toBeGreaterThan(-1);
    expect(buildAt).toBeGreaterThan(checksAt);
    expect(keeper).toContain('UNSIGNED');
    const readme = readRepoFile('desktop-wrapper/README.md');
    const targets = readRepoFile('desktop-wrapper/INSTALLER_TARGETS.md');
    for (const doc of [readme, targets]) {
      expect(doc).toContain('SmartScreen');
      expect(doc).toContain('Run anyway');
    }
  });

  it('WINDOWS-ADMIN-TEST-BUILD-1 splits Admin on for the admin-test workflow and keeps it hidden in the keeper workflow', () => {
    const keeper = readRepoFile('.github/workflows/build-windows-installer.yml');
    const adminTest = readRepoFile('.github/workflows/build-windows-admin-test.yml');
    const reusable = readRepoFile('.github/workflows/reusable-windows-installer.yml');
    expect(keeper).not.toContain('DEV_PAGES_REPO');
    expect(keeper).not.toContain('dev-pages-repo');
    expect(adminTest).toContain('dev-pages-repo: AskKim/A3-5');
    expect(adminTest).toContain('tauri-config: src-tauri/tauri.admin-test.conf.json');
    expect(adminTest).toContain("name: Build Windows Admin-Test Portable");
    expect(adminTest).toMatch(/^on:\s*\n\s{2}workflow_dispatch:\s*$/m);
    expect(adminTest).not.toMatch(/^\s{2}(push|pull_request|schedule|workflow_call):/m);
    expect(adminTest).not.toContain('gh release');
    expect(adminTest).not.toContain('git tag');
    expect(adminTest).not.toContain('git push');
    expect(keeper).toContain('uses: ./.github/workflows/reusable-windows-installer.yml');
    expect(adminTest).toContain('uses: ./.github/workflows/reusable-windows-installer.yml');
    for (const artifact of [
      'windows-admin-test-installer',
      'windows-admin-test-msi',
      'windows-admin-test-portable',
    ]) {
      expect(adminTest).toContain(artifact);
      expect(keeper).not.toContain(artifact);
    }
    for (const artifact of ['windows-installer-nsis', 'windows-installer-msi', 'windows-portable-zip']) {
      expect(reusable).toContain(`default: "${artifact}"`);
      expect(adminTest).not.toContain(artifact);
    }
  });

  it('WIN-CSP-VERSION-1 main window keeps the event and notification permissions', () => {
    const mainCapability = JSON.parse(
      readRepoFile('desktop-wrapper/src-tauri/capabilities/default.json')
    ) as { permissions: string[] };
    expect(mainCapability.permissions).toContain('core:default');
    expect(mainCapability.permissions).toContain('notification:default');
  });

  it('WEBVIEW2-DOWNLOAD-PIN-1 pins the runtime archive and verifies its SHA-256 before use', () => {
    const pinUrl =
      'https://msedge.sf.dl.delivery.mp.microsoft.com/filestreamingservice/files/23187849-6448-4ddb-a795-f73e2e5381e5/Microsoft.WebView2.FixedVersionRuntime.159.0.4402.55.x64.cab';
    const pinSha = '959cd7b6a485455e48c4434c8a91d41d35d2f46412ab4c9a75def82320be3fe4';
    const reusable = readRepoFile('.github/workflows/reusable-windows-installer.yml');
    expect(reusable).not.toContain('/releases/latest/');
    expect(reusable).not.toContain('http://');
    expect(reusable).toContain(pinUrl);
    expect(reusable).toContain(pinSha);
    expect(reusable).toContain('Get-FileHash -Path $cab -Algorithm SHA256');
    expect(reusable).toContain('SHA-256 mismatch');
    expect(reusable).toContain('Remove-Item -Force $cab');
    expect(reusable).toContain('WEBVIEW2_RUNTIME_VERSION: 159.0.4402.55');
    expect(reusable).toContain('Microsoft.WebView2.FixedVersionRuntime.$env:WEBVIEW2_RUNTIME_VERSION.x64');
    for (const wfPath of [
      '.github/workflows/build-windows-installer.yml',
      '.github/workflows/build-windows-admin-test.yml',
    ]) {
      const wf = readRepoFile(wfPath);
      expect(wf).toContain('uses: ./.github/workflows/reusable-windows-installer.yml');
      expect(wf).not.toContain(pinUrl);
      expect(wf).not.toContain(pinSha);
    }
  });

  it('WIN-WEBVIEW2-FIXED-1 bundles Fixed Version WebView2 Runtime in installers and portable zip', () => {
    const conf = JSON.parse(readRepoFile('desktop-wrapper/src-tauri/tauri.conf.json')) as {
      bundle: { windows: { webviewInstallMode?: { type: string; path?: string } } };
    };
    expect(conf.bundle.windows.webviewInstallMode).toEqual({
      type: 'fixedRuntime',
      path: './webview2-fixed-runtime',
    });
    for (const wfPath of [
      '.github/workflows/build-windows-installer.yml',
      '.github/workflows/build-windows-admin-test.yml',
    ]) {
      const wf = readRepoFile(wfPath);
      expect(wf).toContain('uses: ./.github/workflows/reusable-windows-installer.yml');
    }
    const reusable = readRepoFile('.github/workflows/reusable-windows-installer.yml');
    expect(reusable).toContain('desktop-wrapper/src-tauri/webview2-fixed-runtime');
    expect(reusable).toContain('Get-AuthenticodeSignature');
    expect(reusable).toContain('webview2-fixed-runtime');
  });

  it('WIN-SANDBOXES-1 isolates admin-test app/data, marks portable builds, and ships chooser', () => {
    const adminConf = JSON.parse(
      readRepoFile('desktop-wrapper/src-tauri/tauri.admin-test.conf.json')
    ) as { productName: string; identifier: string };
    const keeperConf = JSON.parse(
      readRepoFile('desktop-wrapper/src-tauri/tauri.conf.json')
    ) as { productName: string; identifier: string };
    expect(adminConf.productName).not.toBe(keeperConf.productName);
    expect(adminConf.identifier).not.toBe(keeperConf.identifier);
    expect(adminConf.identifier).toContain('.admintest');

    const keeperWf = readRepoFile('.github/workflows/build-windows-installer.yml');
    const adminWf = readRepoFile('.github/workflows/build-windows-admin-test.yml');
    const reusableWf = readRepoFile('.github/workflows/reusable-windows-installer.yml');
    expect(reusableWf).toContain('portable.marker');
    expect(adminWf).toContain('tauri.admin-test.conf.json');
    expect(keeperWf).not.toContain('tauri.admin-test.conf.json');

    const chooserCap = JSON.parse(
      readRepoFile('desktop-wrapper/src-tauri/capabilities/chooser.json')
    ) as { windows: string[]; permissions: string[] };
    expect(chooserCap.windows).toContain('chooser');
    expect(chooserCap.permissions).toContain('core:default');
    expect(readRepoFile('public/desktop-sandbox-chooser.html')).toContain('desktop-sandbox-chooser.js');
  });
});

describe('Windows installer audit LOW defects', () => {
  it('WIN-SANDBOX-PATH-1 returns a friendly records folder label, not a raw filesystem path', () => {
    const lib = readRepoFile('desktop-wrapper/src-tauri/src/lib.rs');
    const start = lib.indexOf('fn manifest_to_json');
    const end = lib.indexOf('fn save_sandbox_manifest', start);
    expect(start).toBeGreaterThan(-1);
    expect(end).toBeGreaterThan(start);
    const manifestFn = lib.slice(start, end);
    expect(manifestFn).not.toContain('sandboxes_root.to_string_lossy()');
    expect(manifestFn).not.toContain('"sandboxesRoot"');
    expect(manifestFn).toContain('"recordsFolderLabel"');
    const contract = readRepoFile('desktop-wrapper/BRIDGE_CONTRACT.md');
    expect(contract).toContain('recordsFolderLabel');
  });

  it('WIN-SANDBOX-BACKUP-SELF-1 skips the destination zip while walking the sandbox folder', () => {
    const lib = readRepoFile('desktop-wrapper/src-tauri/src/lib.rs');
    const start = lib.indexOf('fn zip_directory');
    const end = lib.indexOf('#[tauri::command]', start);
    expect(start).toBeGreaterThan(-1);
    expect(end).toBeGreaterThan(start);
    const zipFn = lib.slice(start, end);
    expect(zipFn).toContain('is_backup_destination');
    expect(readRepoFile('desktop-wrapper/src-tauri/src/sandboxes.rs')).toContain(
      'pub fn is_backup_destination'
    );
  });

  it('WIN-SANDBOX-RESTART-1 requests a restart reliably and still returns the sandbox state', () => {
    const lib = readRepoFile('desktop-wrapper/src-tauri/src/lib.rs');
    expect(lib).not.toContain('app.restart()');
    expect(lib).toContain('app.request_restart()');
    const switchStart = lib.indexOf('async fn bridge_sandbox_switch');
    const switchEnd = lib.indexOf('#[tauri::command]', switchStart);
    const switchFn = lib.slice(switchStart, switchEnd);
    expect(switchFn.indexOf('request_restart()')).toBeGreaterThan(-1);
    expect(switchFn.indexOf('Ok(out)')).toBeGreaterThan(-1);
    const createStart = lib.indexOf('async fn bridge_sandbox_create');
    const createEnd = lib.indexOf('#[tauri::command]', createStart);
    const createFn = lib.slice(createStart, createEnd);
    expect(createFn.indexOf('request_restart()')).toBeGreaterThan(-1);
    expect(createFn.indexOf('Ok(out)')).toBeGreaterThan(-1);
  });

  it('WIN-CHOOSER-RENAME-1 renames in an inline input, not window.prompt', () => {
    const chooser = readRepoFile('public/desktop-sandbox-chooser.js');
    expect(chooser).not.toContain('window.prompt');
    expect(chooser).toContain('bridge_sandbox_rename');
    expect(chooser).toContain("document.createElement('input')");
  });
});

describe('SANDBOX-PORTABLE-EXE-LEAK-1 portable and installed isolation', () => {
  it('SANDBOX-PORTABLE-EXE-LEAK-1 scopes the portable runtime identifier per sandbox root', () => {
    const sandboxes = readRepoFile('desktop-wrapper/src-tauri/src/sandboxes.rs');
    const lib = readRepoFile('desktop-wrapper/src-tauri/src/lib.rs');
    const keeperConf = JSON.parse(
      readRepoFile('desktop-wrapper/src-tauri/tauri.conf.json')
    ) as { identifier: string };
    expect(keeperConf.identifier).toBe('org.askkim.pedigree');
    expect(sandboxes).toContain('pub fn is_portable_build');
    expect(sandboxes).toContain('pub fn runtime_identifier');
    expect(lib).toContain('is_portable_build');
    expect(lib).toContain('context.config_mut().identifier');
    expect(lib).toContain('runtime_identifier(&base_id, true, &root)');
  });

  it('SANDBOX-PORTABLE-EXE-LEAK-1 keeps legacy EBWebView migration installed-only', () => {
    const sandboxes = readRepoFile('desktop-wrapper/src-tauri/src/sandboxes.rs');
    const lib = readRepoFile('desktop-wrapper/src-tauri/src/lib.rs');
    expect(sandboxes).toContain('pub fn legacy_ebwebview_source');
    expect(lib).toContain('legacy_ebwebview_source(is_portable');
    expect(lib).not.toContain('let legacy_ebwebview = app_local_data_dir.join("EBWebView");');
  });

  it('SANDBOX-PORTABLE-EXE-LEAK-1 records root has no fixed app_data_dir fallback', () => {
    const lib = readRepoFile('desktop-wrapper/src-tauri/src/lib.rs');
    const start = lib.indexOf('fn storage_root');
    const end = lib.indexOf('fn write_atomic', start);
    expect(start).toBeGreaterThan(-1);
    expect(end).toBeGreaterThan(start);
    const storageFn = lib.slice(start, end);
    expect(storageFn).not.toContain('app_data_dir');
    expect(storageFn).not.toContain('app_local_data_dir');
    expect(storageFn).toContain('sandboxes_root');
    expect(storageFn).toContain('active_id');
    const manageAt = lib.indexOf('app.manage(manager)');
    const openAt = lib.indexOf('open_main_window(app.handle(), &guard,');
    expect(manageAt).toBeGreaterThan(-1);
    expect(openAt).toBeGreaterThan(manageAt);
  });

  it('SANDBOX-PORTABLE-EXE-LEAK-1 Rust tests cover disjoint roots, identifiers and migration source', () => {
    const sandboxes = readRepoFile('desktop-wrapper/src-tauri/src/sandboxes.rs');
    expect(sandboxes).toContain('portable_and_installed_roots_are_disjoint');
    expect(sandboxes).toContain('portable_identifier_is_unique_and_never_matches_installed');
    expect(sandboxes).toContain('portable_never_reads_installed_legacy_ebwebview');
    expect(sandboxes).toContain('installed_records_root_ignores_portable_active_sandbox');
  });
});
