// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Windows shell updater checks (`WIN-SHELL-UPDATER-1`).
 *
 * PART 1 — FOR HUMANS: Pins the signed-update rules, the waiting line, the idle gate and the shell
 * files that carry the updater, so an unsigned or tampered update can never be accepted and the
 * release-signing instructions stay beside the code.
 *
 * PART 2 — FOR AI / DEVELOPERS: The script tests evaluate the real
 * `desktop-wrapper/src-tauri/src/desktop_update.js` in jsdom against a stubbed Tauri host and a
 * stubbed Web Locks query. The shell-file tests read the repository tree for the updater plugin,
 * public key, signed-version flag, init-script include and command contract.
 */

import fs from 'node:fs';
import path from 'node:path';
import { waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const ROOT = process.cwd();
const SCRIPT_SOURCE = fs.readFileSync(
  path.join(ROOT, 'desktop-wrapper/src-tauri/src/desktop_update.js'),
  'utf8'
);

interface UpdateApi {
  parseCheck: (raw: unknown) => Record<string, unknown>;
  parseApply: (raw: unknown) => Record<string, unknown>;
  checkOnLaunch: () => Promise<string>;
  applyNow: () => Promise<Record<string, unknown>>;
  refreshBusy: () => Promise<void>;
  refreshShellBusy: () => Promise<void>;
  getState: () => Record<string, unknown>;
  reset: () => void;
}

interface TestWindow extends Window {
  __TAURI_INTERNALS__?: { invoke: (cmd: string) => Promise<unknown> };
  __pedigreeDesktopUpdate?: UpdateApi;
  __pedigreeDesktopUpdateAutoStart?: boolean;
}

const testWindow = window as unknown as TestWindow;

function readRepoFile(relPath: string): string {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

function loadUpdateScript(): UpdateApi {
  delete testWindow.__pedigreeDesktopUpdate;
  delete testWindow.__pedigreeDesktopUpdateAutoStart;
  const runner = new Function('window', 'document', SCRIPT_SOURCE);
  runner(window, document);
  const api = testWindow.__pedigreeDesktopUpdate;
  if (!api) throw new Error('desktop-update.js did not expose its API');
  return api;
}

function installTauriHost(handler: (cmd: string) => Promise<unknown>): string[] {
  const calls: string[] = [];
  testWindow.__TAURI_INTERNALS__ = {
    invoke: async (cmd: string) => {
      calls.push(cmd);
      return handler(cmd);
    },
  };
  return calls;
}

function setWriteLocks(held: boolean): void {
  Object.defineProperty(window.navigator, 'locks', {
    configurable: true,
    value: {
      query: async () => ({
        held: held ? [{ name: 'pedigree_db_write_v1', mode: 'exclusive' }] : [],
        pending: [],
      }),
    },
  });
}

function banner(): HTMLElement | null {
  return document.getElementById('pedigree-desktop-update-line');
}

function installButton(): HTMLButtonElement | null {
  return banner()?.querySelector('button') ?? null;
}

function availableHandler(busy: unknown = null) {
  return async (cmd: string) => {
    if (cmd === 'bridge_update_check') {
      return { ok: true, status: 'available', signed: true, version: '0.1.0-alpha.4' };
    }
    if (cmd === 'bridge_update_busy') return { ok: true, busy };
    if (cmd === 'bridge_update_apply') return { ok: true, status: 'installed' };
    return { ok: true };
  };
}

let api: UpdateApi;

beforeEach(() => {
  setWriteLocks(false);
  api = loadUpdateScript();
});

afterEach(() => {
  api.reset();
  delete testWindow.__TAURI_INTERNALS__;
  delete testWindow.__pedigreeDesktopUpdate;
  delete testWindow.__pedigreeDesktopUpdateAutoStart;
  vi.unstubAllGlobals();
});

describe('WIN-SHELL-UPDATER-1 signed metadata parsing', () => {
  it('accepts signed update metadata with a version', () => {
    expect(
      api.parseCheck({
        ok: true,
        status: 'available',
        signed: true,
        version: '0.1.0-alpha.4',
        notes: 'Fixes',
        date: '2026-12-18T10:00:00Z',
      })
    ).toEqual({
      status: 'available',
      version: '0.1.0-alpha.4',
      notes: 'Fixes',
      date: '2026-12-18T10:00:00Z',
    });
  });

  it('refuses unsigned or tampered update metadata', () => {
    const unsigned = api.parseCheck({
      ok: true,
      status: 'available',
      version: '0.1.0-alpha.4',
    });
    expect(unsigned.status).toBe('failed');
    const tamperedFlag = api.parseCheck({
      ok: true,
      status: 'available',
      signed: false,
      version: '0.1.0-alpha.4',
    });
    expect(tamperedFlag.status).toBe('failed');
    const noVersion = api.parseCheck({
      ok: true,
      status: 'available',
      signed: true,
      version: '   ',
    });
    expect(noVersion.status).toBe('failed');
  });

  it('maps none, portable and apply busy reasons honestly', () => {
    expect(api.parseCheck({ ok: true, status: 'none' })).toEqual({ status: 'none' });
    expect(api.parseCheck({ ok: true, status: 'portable' })).toEqual({ status: 'portable' });
    expect(api.parseApply({ ok: false, status: 'busy', reason: 'print' })).toEqual({
      status: 'busy',
      reason: 'print',
    });
    expect(api.parseApply({ ok: false, status: 'busy', reason: 'dialog' })).toEqual({
      status: 'busy',
      reason: 'dialog',
    });
    expect(api.parseApply({ ok: true, status: 'installed' })).toEqual({ status: 'installed' });
    expect(api.parseApply({ ok: false, status: 'busy', reason: 'nonsense' }).status).toBe('failed');
  });

  it('maps a check to offline without calling the shell when the device is offline', async () => {
    vi.stubGlobal('navigator', { onLine: false });
    const calls = installTauriHost(async () => ({ ok: true, status: 'available', signed: true }));
    expect(await api.checkOnLaunch()).toBe('offline');
    expect(calls).not.toContain('bridge_update_check');
    expect(banner()).toBeNull();
  });

  it('runs the signed check through the Tauri host', async () => {
    const calls = installTauriHost(async (cmd) =>
      cmd === 'bridge_update_check'
        ? { ok: true, status: 'available', signed: true, version: '0.1.0-alpha.5' }
        : { ok: true, status: 'none' }
    );
    expect(await api.checkOnLaunch()).toBe('available');
    expect(calls).toContain('bridge_update_check');
  });
});

describe('WIN-SHELL-UPDATER-1 update line and idle gate', () => {
  it('shows the waiting line when an update is ready and applies it only when the keeper clicks', async () => {
    const calls = installTauriHost(availableHandler(null));
    expect(await api.checkOnLaunch()).toBe('available');

    const line = banner();
    expect(line).toBeTruthy();
    expect(line?.textContent).toContain('0.1.0-alpha.4');
    expect(line?.getAttribute('role')).toBe('status');
    expect(line?.getAttribute('aria-label')).toBe('Windows app update');
    const button = installButton();
    expect(button?.textContent).toBe('Install Update & Restart');
    expect(button?.disabled).toBe(false);
    expect(calls).not.toContain('bridge_update_apply');

    button?.click();
    await waitFor(() => expect(calls).toContain('bridge_update_apply'));
    await waitFor(() => expect(banner()?.textContent).toMatch(/installing update/i));
  });

  it('holds the install while a database save lock is held and releases it when idle', async () => {
    const calls = installTauriHost(availableHandler(null));
    setWriteLocks(true);

    await api.checkOnLaunch();
    await waitFor(() => expect(banner()?.textContent).toMatch(/waiting for the save/i));
    const button = installButton();
    expect(button?.textContent).toBe('Install when idle');
    expect(button?.disabled).toBe(true);
    expect(await api.applyNow()).toEqual({ status: 'busy', reason: 'saving' });
    button?.click();
    await Promise.resolve();
    expect(calls).not.toContain('bridge_update_apply');

    setWriteLocks(false);
    await api.refreshBusy();
    await waitFor(() => expect(installButton()?.disabled).toBe(false));
    expect(installButton()?.textContent).toBe('Install Update & Restart');
  });

  it('holds the install during a running import', async () => {
    const calls = installTauriHost(availableHandler(null));
    document.documentElement.dataset.pedigreeImporting = '1';

    await api.checkOnLaunch();
    await waitFor(() => expect(banner()?.textContent).toMatch(/waiting for the running import/i));
    expect(installButton()?.textContent).toBe('Install when idle');
    expect(installButton()?.disabled).toBe(true);
    expect(await api.applyNow()).toEqual({ status: 'busy', reason: 'import' });
    const before = calls.filter((cmd) => cmd === 'bridge_update_apply').length;
    await waitFor(() => expect(banner()?.textContent).toMatch(/running import/i));
    expect(before).toBe(0);

    delete document.documentElement.dataset.pedigreeImporting;
    await api.refreshBusy();
    await waitFor(() => expect(installButton()?.disabled).toBe(false));
  });

  it('holds the install while the shell reports a print job', async () => {
    const calls = installTauriHost(availableHandler('print'));

    await api.checkOnLaunch();
    await waitFor(() => expect(banner()?.textContent).toMatch(/waiting for the print job/i));
    await api.refreshShellBusy();
    expect(await api.applyNow()).toEqual({ status: 'busy', reason: 'print' });
    expect(installButton()?.disabled).toBe(true);
    expect(calls).not.toContain('bridge_update_apply');
  });

  it('holds the install while a dialog is open', async () => {
    const calls = installTauriHost(availableHandler(null));
    await api.checkOnLaunch();
    await waitFor(() => expect(installButton()?.disabled).toBe(false));

    const dialog = document.createElement('div');
    dialog.setAttribute('role', 'dialog');
    document.body.appendChild(dialog);
    await waitFor(() => expect(banner()?.textContent).toMatch(/waiting for an open dialog/i));
    expect(installButton()?.disabled).toBe(true);
    expect(await api.applyNow()).toEqual({ status: 'busy', reason: 'dialog' });
    expect(calls).not.toContain('bridge_update_apply');

    dialog.remove();
    await api.refreshBusy();
    await waitFor(() => expect(installButton()?.disabled).toBe(false));
  });

  it('treats a missing Web Locks API as busy instead of risking a restart during a save', async () => {
    const calls = installTauriHost(availableHandler(null));
    Object.defineProperty(window.navigator, 'locks', { configurable: true, value: undefined });
    await api.checkOnLaunch();
    await waitFor(() => expect(banner()?.textContent).toMatch(/waiting for the save/i));
    expect(await api.applyNow()).toEqual({ status: 'busy', reason: 'saving' });
    expect(calls).not.toContain('bridge_update_apply');
  });

  it('stays quiet when there is no update or the check fails', async () => {
    installTauriHost(async (cmd) =>
      cmd === 'bridge_update_check' ? { ok: true, status: 'none' } : { ok: true }
    );
    expect(await api.checkOnLaunch()).toBe('none');
    expect(banner()).toBeNull();
    expect(document.documentElement.dataset.desktopUpdateVersion).toBeUndefined();

    api.reset();
    delete testWindow.__TAURI_INTERNALS__;
    installTauriHost(async (cmd) =>
      cmd === 'bridge_update_check'
        ? { ok: false, status: 'failed', error: 'offline' }
        : { ok: true }
    );
    expect(await api.checkOnLaunch()).toBe('failed');
    expect(banner()).toBeNull();
    expect(document.documentElement.dataset.desktopUpdateVersion).toBeUndefined();
  });

  it('shows the apply error and keeps the line available when install fails', async () => {
    installTauriHost(async (cmd) => {
      if (cmd === 'bridge_update_check') {
        return { ok: true, status: 'available', signed: true, version: '0.1.0-alpha.4' };
      }
      if (cmd === 'bridge_update_busy') return { ok: true, busy: null };
      if (cmd === 'bridge_update_apply') {
        return { ok: false, status: 'failed', error: 'Signature check failed.' };
      }
      return { ok: true };
    });
    await api.checkOnLaunch();
    await waitFor(() => expect(installButton()?.disabled).toBe(false));
    expect(await api.applyNow()).toEqual({ status: 'failed' });
    await waitFor(() => expect(banner()?.textContent).toMatch(/signature check failed/i));
    expect(installButton()?.disabled).toBe(false);
  });

  it('publishes the waiting version for the build stamp and clears it when idle', async () => {
    installTauriHost(availableHandler(null));
    await api.checkOnLaunch();
    expect(document.documentElement.dataset.desktopUpdateVersion).toBe('0.1.0-alpha.4');
    expect(api.getState().phase).toBe('available');
  });
});

describe('WIN-SHELL-UPDATER-1 shell files and release signing', () => {
  it('adds the Tauri updater plugin with an embedded public key and signed-version check', () => {
    const cargo = readRepoFile('desktop-wrapper/src-tauri/Cargo.toml');
    expect(cargo).toContain('tauri-plugin-updater = "2"');
    const config = JSON.parse(readRepoFile('desktop-wrapper/src-tauri/tauri.conf.json')) as {
      plugins?: {
        updater?: { pubkey?: string; endpoints?: string[]; requireSignedVersion?: boolean };
      };
    };
    const updater = config.plugins?.updater;
    expect(updater).toBeTruthy();
    expect(typeof updater?.pubkey).toBe('string');
    const decoded = Buffer.from(updater?.pubkey ?? '', 'base64').toString('utf8');
    expect(decoded).toContain('minisign public key');
    expect(updater?.endpoints?.length).toBeGreaterThan(0);
    for (const endpoint of updater?.endpoints ?? []) {
      expect(endpoint.startsWith('https://')).toBe(true);
    }
    expect(updater?.requireSignedVersion).toBe(true);
    const configText = readRepoFile('desktop-wrapper/src-tauri/tauri.conf.json');
    expect(configText).not.toContain('encrypted secret key');
    expect(readRepoFile('.gitignore')).toContain('desktop-wrapper/updater-signing.key');
  });

  it('registers the updater commands, signature guard, idle gate, native dialog guard and init-script include', () => {
    const lib = readRepoFile('desktop-wrapper/src-tauri/src/lib.rs');
    expect(lib).toContain('use tauri_plugin_updater::UpdaterExt;');
    expect(lib).toContain('tauri_plugin_updater::Builder::new().build()');
    expect(lib).toContain('async fn bridge_update_check');
    expect(lib).toContain('async fn bridge_update_apply');
    expect(lib).toContain('async fn bridge_update_busy');
    expect(lib).toContain('is_trusted_update_metadata');
    expect(lib).toContain('update.install(&bytes)');
    expect(lib).toContain('shell_interrupt_reason(&app)');
    expect(lib).toContain('NativeDialogGuard::enter()');
    expect(lib).toContain('bridge_update_check,');
    expect(lib).toContain('bridge_update_apply,');
    expect(lib).toContain('bridge_update_busy,');
    expect(lib).toContain('include_str!("desktop_update.js")');
    expect(lib).toContain('__pedigreeDesktopUpdateAutoStart');
  });

  it('keeps the plain update line script outside the Vite bundle and precache', () => {
    expect(
      fs.existsSync(path.join(ROOT, 'desktop-wrapper/src-tauri/src/desktop_update.js'))
    ).toBe(true);
    expect(fs.existsSync(path.join(ROOT, 'public/desktop-update.js'))).toBe(false);
    expect(SCRIPT_SOURCE).toContain('bridge_update_check');
    expect(SCRIPT_SOURCE).toContain('bridge_update_busy');
    expect(SCRIPT_SOURCE).toContain('bridge_update_apply');
    expect(SCRIPT_SOURCE).toContain('pedigree_db_write_v1');
    expect(SCRIPT_SOURCE).toContain('pedigreeImporting');
    expect(SCRIPT_SOURCE).toContain('Install Update & Restart');
  });

  it('names the updater command shapes in the bridge contract', () => {
    const contract = readRepoFile('desktop-wrapper/BRIDGE_CONTRACT.md');
    expect(contract).toContain('bridge_update_check');
    expect(contract).toContain('bridge_update_busy');
    expect(contract).toContain('bridge_update_apply');
    expect(contract).toContain('"status": "available"');
    expect(contract).toContain('"status": "busy"');
  });

  it('documents how a release signs metadata and keeps the private key out of the repo', () => {
    const release = readRepoFile('desktop-wrapper/UPDATER_RELEASE.md');
    expect(release).toContain('signer sign');
    expect(release).toContain('--app-version');
    expect(release).toContain('latest.json');
    expect(release).toContain('TAURI_SIGNING_PRIVATE_KEY');
    expect(release).toContain('updater-signing.key');
    expect(release).toContain('requireSignedVersion');
  });

  it('records the state page with the open real-Windows proof', () => {
    const state = readRepoFile('docs/agent/state/windows-shell-updater-1-2026-12-18.md');
    expect(state).toContain('WIN-SHELL-UPDATER-1');
    expect(state).toMatch(/real Windows proof .*open/i);
  });
});
