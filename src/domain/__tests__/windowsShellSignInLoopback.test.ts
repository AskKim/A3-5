// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Pins the Windows shell sign-in path: sign-in opens in the system browser,
 * the app window stays on the app, and the loopback result finishes the existing token exchange.
 * PART 2 — FOR AI / DEVELOPERS: Named tests for WIN-SIGNIN-LOOPBACK-1. They fail before the fix
 * because the desktop shell used to call `window.location.assign(authUrl)` in the main webview.
 */

import fs from 'node:fs';
import path from 'node:path';
import { webcrypto } from 'node:crypto';
import { afterEach, beforeEach, describe, expect, it, vi, type Mock } from 'vitest';
import {
  consumeGoogleCalendarOAuthCallback,
  getGoogleCalendarAccessToken,
  resetGoogleCalendarClientConfiguration,
  startGoogleCalendarOAuthRedirect,
} from '../../utils/googleCalendarClient';
import {
  clearAllCloudSyncState,
  consumeCloudOAuthPkceCallback,
  getCloudSyncMemoryToken,
  startCloudOAuthPkceRedirect,
} from '../../storage/cloudAppFolderSync';
import {
  subscribeOAuthRedirect,
  type NativeOAuthRedirectResult,
} from '../../app/ports/oauthRedirect';

const ROOT = process.cwd();
const realLocation = window.location;
let assignMock: Mock<(url: string) => void>;

function readRepoFile(relPath: string): string {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

function jsonResponse(body: unknown, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: { get: () => null },
    json: async () => body,
  } as unknown as Response;
}

function stubLocation(): void {
  assignMock = vi.fn<(url: string) => void>();
  Object.defineProperty(window, 'location', {
    value: {
      href: 'https://app.test/Pedigree/',
      origin: 'https://app.test',
      pathname: '/Pedigree/',
      search: '',
      hash: '',
      assign: assignMock,
    },
    configurable: true,
    writable: true,
  });
}

function setDesktopHost(
  desktopStart: Mock<(url: string, pendingKey: string) => Promise<boolean>>
): void {
  (window as unknown as { __TAURI_INTERNALS__?: unknown }).__TAURI_INTERNALS__ = {
    invoke: vi.fn(),
  };
  (window as unknown as { __pOAuth?: unknown }).__pOAuth = desktopStart;
  (
    window as unknown as { __PEDIGREE_DESKTOP_CONFIG__?: unknown }
  ).__PEDIGREE_DESKTOP_CONFIG__ = {
    oauthLoopbackRedirectUri: 'http://127.0.0.1:45871/oauth/callback',
  };
}

function failingDesktopStart(message: string) {
  return vi.fn(async (_url: string, pendingKey: string) => {
    window.sessionStorage.removeItem(pendingKey);
    throw new Error(message);
  });
}

beforeEach(() => {
  Object.defineProperty(window, 'crypto', { value: webcrypto, configurable: true });
  window.sessionStorage.clear();
  window.localStorage.clear();
  resetGoogleCalendarClientConfiguration();
  clearAllCloudSyncState();
  stubLocation();
  delete (window as unknown as { __pOAuth?: unknown }).__pOAuth;
  delete (window as unknown as { __TAURI_INTERNALS__?: unknown }).__TAURI_INTERNALS__;
  delete (window as unknown as { __PEDIGREE_DESKTOP_CONFIG__?: unknown })
    .__PEDIGREE_DESKTOP_CONFIG__;
});

afterEach(() => {
  clearAllCloudSyncState();
  resetGoogleCalendarClientConfiguration();
  delete (window as unknown as { __pOAuth?: unknown }).__pOAuth;
  delete (window as unknown as { __TAURI_INTERNALS__?: unknown }).__TAURI_INTERNALS__;
  delete (window as unknown as { __PEDIGREE_DESKTOP_CONFIG__?: unknown })
    .__PEDIGREE_DESKTOP_CONFIG__;
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  Object.defineProperty(window, 'location', {
    value: realLocation,
    configurable: true,
    writable: true,
  });
});

describe('WIN-SIGNIN-LOOPBACK-1 desktop sign-in starts in the system browser', () => {
  it('WIN-SIGNIN-LOOPBACK-1 Google Calendar sign-in opens the system browser and keeps the app window', async () => {
    const desktopStart = vi.fn(async (_url: string, _pendingKey: string) => true);
    setDesktopHost(desktopStart);

    await startGoogleCalendarOAuthRedirect('client-123.apps.googleusercontent.com');

    expect(assignMock).not.toHaveBeenCalled();
    expect(desktopStart).toHaveBeenCalledWith(expect.any(String), 'app.calendarPkcePending.v1');
    const authUrl = new URL(String(desktopStart.mock.calls[0][0]));
    expect(authUrl.origin).toBe('https://accounts.google.com');
    expect(authUrl.searchParams.get('redirect_uri')).toBe(
      'http://127.0.0.1:45871/oauth/callback'
    );
    const pending = JSON.parse(
      window.sessionStorage.getItem('app.calendarPkcePending.v1') || '{}'
    );
    expect(pending.state).toBe(authUrl.searchParams.get('state'));
    expect(pending.redirectUri).toBe('http://127.0.0.1:45871/oauth/callback');
  });

  it('WIN-SIGNIN-LOOPBACK-1 Google Calendar sign-in reports a busy port and clears the pending request', async () => {
    const desktopStart = failingDesktopStart('Port 45871 is already in use or cannot be opened.');
    setDesktopHost(desktopStart);

    await expect(
      startGoogleCalendarOAuthRedirect('client-123.apps.googleusercontent.com')
    ).rejects.toThrow('Port 45871 is already in use or cannot be opened.');
    expect(assignMock).not.toHaveBeenCalled();
    expect(window.sessionStorage.getItem('app.calendarPkcePending.v1')).toBeNull();
  });

  it('WIN-SIGNIN-LOOPBACK-1 Google Drive folder sign-in opens the system browser and keeps the app window', async () => {
    const desktopStart = vi.fn(async (_url: string, _pendingKey: string) => true);
    setDesktopHost(desktopStart);

    await startCloudOAuthPkceRedirect('google_drive', 'client-abc');

    expect(assignMock).not.toHaveBeenCalled();
    expect(desktopStart).toHaveBeenCalledWith(expect.any(String), 'pedigree.cloudPkcePending.v1');
    const authUrl = new URL(String(desktopStart.mock.calls[0][0]));
    expect(authUrl.origin).toBe('https://accounts.google.com');
    expect(authUrl.searchParams.get('redirect_uri')).toBe(
      'http://127.0.0.1:45871/oauth/callback'
    );
    const pending = JSON.parse(
      window.sessionStorage.getItem('pedigree.cloudPkcePending.v1') || '{}'
    );
    expect(pending.provider).toBe('google_drive');
    expect(pending.redirectUri).toBe('http://127.0.0.1:45871/oauth/callback');
  });

  it('WIN-SIGNIN-LOOPBACK-1 OneDrive folder sign-in opens the system browser with the shared loopback URI', async () => {
    const desktopStart = vi.fn(async (_url: string, _pendingKey: string) => true);
    setDesktopHost(desktopStart);

    await startCloudOAuthPkceRedirect('onedrive', 'client-od');

    expect(assignMock).not.toHaveBeenCalled();
    const authUrl = new URL(String(desktopStart.mock.calls[0][0]));
    expect(authUrl.origin).toBe('https://login.microsoftonline.com');
    expect(authUrl.searchParams.get('redirect_uri')).toBe(
      'http://127.0.0.1:45871/oauth/callback'
    );
  });

  it('WIN-SIGNIN-LOOPBACK-1 cloud folder sign-in reports a busy port and clears the pending request', async () => {
    const desktopStart = failingDesktopStart('Port 45871 is already in use or cannot be opened.');
    setDesktopHost(desktopStart);

    await expect(startCloudOAuthPkceRedirect('onedrive', 'client-od')).rejects.toThrow(
      'Port 45871 is already in use or cannot be opened.'
    );
    expect(assignMock).not.toHaveBeenCalled();
    expect(window.sessionStorage.getItem('pedigree.cloudPkcePending.v1')).toBeNull();
  });
});

describe('WIN-SIGNIN-LOOPBACK-1 desktop callback result finishes sign-in', () => {
  it('WIN-SIGNIN-LOOPBACK-1 desktop callback result finishes Google Calendar sign-in after state check', async () => {
    const desktopStart = vi.fn(async (_url: string, _pendingKey: string) => true);
    setDesktopHost(desktopStart);

    await startGoogleCalendarOAuthRedirect('client-123.apps.googleusercontent.com');
    const pending = JSON.parse(
      window.sessionStorage.getItem('app.calendarPkcePending.v1') || '{}'
    );
    const fetchMock = vi.fn(async () => jsonResponse({ access_token: 'tok-1' }));
    vi.stubGlobal('fetch', fetchMock);

    const results: NativeOAuthRedirectResult[] = [];
    const stop = subscribeOAuthRedirect((result) => results.push(result));
    const receive = (
      window as unknown as { __pedigreeBridgeReceive?: (message: unknown) => void }
    ).__pedigreeBridgeReceive;
    expect(typeof receive).toBe('function');
    receive?.({
      type: 'OAUTH_RESULT',
      payload: { outcome: 'code', code: 'auth-code', state: pending.state },
    });
    expect(results).toEqual([
      { outcome: 'code', code: 'auth-code', state: pending.state },
    ]);

    const result = await consumeGoogleCalendarOAuthCallback(results[0]);
    expect(result.handled).toBe(true);
    expect(result.error).toBeUndefined();
    expect(getGoogleCalendarAccessToken()).toBe('tok-1');
    const [, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    const body = new URLSearchParams(String(init.body));
    expect(body.get('code')).toBe('auth-code');
    expect(body.get('redirect_uri')).toBe('http://127.0.0.1:45871/oauth/callback');
    stop();
  });

  it('WIN-SIGNIN-LOOPBACK-1 desktop callback result with a wrong state is refused', async () => {
    const desktopStart = vi.fn(async (_url: string, _pendingKey: string) => true);
    setDesktopHost(desktopStart);
    await startGoogleCalendarOAuthRedirect('client-123.apps.googleusercontent.com');
    const fetchMock = vi.fn(async () => jsonResponse({ access_token: 'tok-1' }));
    vi.stubGlobal('fetch', fetchMock);

    const result = await consumeGoogleCalendarOAuthCallback({
      outcome: 'code',
      code: 'auth-code',
      state: 'cpcal_wrong',
    });

    expect(result.handled).toBe(true);
    expect(result.error).toMatch(/did not match/);
    expect(getGoogleCalendarAccessToken()).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('WIN-SIGNIN-LOOPBACK-1 desktop callback result finishes cloud folder sign-in after state check', async () => {
    const desktopStart = vi.fn(async (_url: string, _pendingKey: string) => true);
    setDesktopHost(desktopStart);
    await startCloudOAuthPkceRedirect('google_drive', 'client-abc');
    const pending = JSON.parse(
      window.sessionStorage.getItem('pedigree.cloudPkcePending.v1') || '{}'
    );
    const fetchMock = vi.fn(
      async () => new Response(JSON.stringify({ access_token: 'ya29-token' }), { status: 200 })
    );
    vi.stubGlobal('fetch', fetchMock);

    const result = await consumeCloudOAuthPkceCallback({
      outcome: 'code',
      code: 'auth-code',
      state: pending.state,
    });

    expect(result).toEqual({ handled: true, provider: 'google_drive' });
    expect(getCloudSyncMemoryToken('google_drive')).toBe('ya29-token');
    const [tokenUrl, tokenInit] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(tokenUrl).toBe('https://oauth2.googleapis.com/token');
    const body = new URLSearchParams(String(tokenInit.body));
    expect(body.get('redirect_uri')).toBe('http://127.0.0.1:45871/oauth/callback');
  });

  it('WIN-SIGNIN-LOOPBACK-1 desktop callback result reports a cancelled sign-in honestly', async () => {
    const desktopStart = vi.fn(async (_url: string, _pendingKey: string) => true);
    setDesktopHost(desktopStart);
    await startCloudOAuthPkceRedirect('onedrive', 'client-od');
    const pending = JSON.parse(
      window.sessionStorage.getItem('pedigree.cloudPkcePending.v1') || '{}'
    );

    const result = await consumeCloudOAuthPkceCallback({
      outcome: 'cancelled',
      state: pending.state,
      error: 'access_denied',
    });

    expect(result).toEqual({
      handled: true,
      provider: 'onedrive',
      error: 'Sign-in was cancelled. Press Connect to try again.',
    });
    expect(getCloudSyncMemoryToken('onedrive')).toBeNull();
  });
});

describe('WIN-SIGNIN-LOOPBACK-1 shell and contract wiring', () => {
  it('WIN-SIGNIN-LOOPBACK-1 shell binds the loopback listener, emits the callback and names the contract', () => {
    const lib = readRepoFile('desktop-wrapper/src-tauri/src/lib.rs');
    const loopback = readRepoFile('desktop-wrapper/src-tauri/src/oauth_loopback.rs');
    const contract = readRepoFile('desktop-wrapper/BRIDGE_CONTRACT.md');
    const readme = readRepoFile('desktop-wrapper/README.md');

    expect(lib).toContain('mod oauth_loopback;');
    expect(lib).toContain('bridge_oauth_start');
    expect(lib).toContain('TcpListener::bind(OAUTH_LOOPBACK_ADDR)');
    expect(lib).toContain('app://oauth-callback');
    expect(lib).toContain('emit_to(');
    expect(lib).toContain('OAUTH_LOOPBACK_TIMEOUT_SECS');
    expect(lib).toContain('window.__pOAuth = function');
    expect(lib).toContain('__pedigreeBridgeReceive');
    expect(lib).toContain("type: 'OAUTH_RESULT'");
    expect(loopback).toContain('127.0.0.1:45871');
    expect(loopback).toContain('/oauth/callback');
    expect(contract).toContain('bridge_oauth_start');
    expect(contract).toContain('app://oauth-callback');
    expect(contract).toContain('"status": "started"');
    expect(contract).toContain('"status": "failed"');
    expect(readme).toContain('system browser');
    expect(readme).toContain('app://oauth-callback');
  });
});
