// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The no-Firebase Google sign-in — the redirect it opens, the exchange that
 * comes back, and the read-only event fetch — checked without ever talking to Google.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Every assertion here protects a consequence the owner would only notice later: a redirect missing
 * its PKCE challenge or its calendar scopes, a token exchange that quietly sends a client secret or
 * skips the verifier, a state value accepted from another tab, a 401 that leaves a dead token in
 * memory, or a fetch that asks for the wrong window.
 */
import { webcrypto } from 'node:crypto';
import { afterEach, beforeEach, describe, expect, it, vi, type Mock } from 'vitest';
import {
  configureGoogleCalendarClient,
  consumeGoogleCalendarOAuthCallback,
  fetchUpcomingGoogleCalendarEvents,
  getCurrentGoogleCalendarUser,
  getGoogleCalendarAccessToken,
  hasShippedGoogleCalendarClientId,
  resetGoogleCalendarClientConfiguration,
  resolveGoogleCalendarClientId,
  setGoogleCalendarAccessToken,
  shouldTrySilentGoogleCalendarAuth,
  startGoogleCalendarOAuthRedirect,
} from '../googleCalendarClient';

const ORIGIN = 'https://app.test';
const PATH = '/Pedigree/';
const PENDING_KEY = 'app.calendarPkcePending.v1';
const realLocation = window.location;

let assignMock: Mock;

function stubLocation(href: string): void {
  assignMock = vi.fn();
  const parsed = new URL(href);
  Object.defineProperty(window, 'location', {
    value: {
      href,
      origin: parsed.origin,
      pathname: parsed.pathname,
      search: parsed.search,
      hash: parsed.hash,
      assign: assignMock,
    },
    configurable: true,
    writable: true,
  });
}

/** Minimal fetch stand-in: only what the client reads (ok/status/headers/json). */
function jsonResponse(body: unknown, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: { get: () => null },
    json: async () => body,
  } as unknown as Response;
}

function makeIdToken(claims: Record<string, unknown>): string {
  const payload = Buffer.from(JSON.stringify(claims)).toString('base64url');
  return `header.${payload}.signature`;
}

function queuePending(state: string, overrides: Record<string, unknown> = {}): void {
  window.sessionStorage.setItem(
    PENDING_KEY,
    JSON.stringify({
      clientId: 'client-123.apps.googleusercontent.com',
      codeVerifier: 'verifier-abc',
      state,
      redirectUri: `${ORIGIN}${PATH}`,
      ...overrides,
    })
  );
}

beforeEach(() => {
  Object.defineProperty(window, 'crypto', { value: webcrypto, configurable: true });
  window.sessionStorage.clear();
  resetGoogleCalendarClientConfiguration();
  vi.stubEnv('BASE_URL', PATH);
  stubLocation(`${ORIGIN}${PATH}`);
});

afterEach(() => {
  delete (window as unknown as { pedigreeNative?: unknown }).pedigreeNative;
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  Object.defineProperty(window, 'location', {
    value: realLocation,
    configurable: true,
    writable: true,
  });
});

describe('startGoogleCalendarOAuthRedirect', () => {
  it('opens a PKCE authorization-code redirect with the calendar scopes and no secret', async () => {
    await startGoogleCalendarOAuthRedirect('client-123.apps.googleusercontent.com');

    expect(assignMock).toHaveBeenCalledTimes(1);
    const target = new URL(String(assignMock.mock.calls[0][0]));
    expect(target.origin).toBe('https://accounts.google.com');
    expect(target.searchParams.get('client_id')).toBe('client-123.apps.googleusercontent.com');
    expect(target.searchParams.get('redirect_uri')).toBe(`${ORIGIN}${PATH}`);
    expect(target.searchParams.get('response_type')).toBe('code');
    expect(target.searchParams.get('code_challenge_method')).toBe('S256');
    expect(target.searchParams.get('code_challenge')).toBeTruthy();
    expect(target.searchParams.get('access_type')).toBe('online');
    expect(target.searchParams.get('client_secret')).toBeNull();

    const scope = target.searchParams.get('scope') || '';
    expect(scope).toContain('https://www.googleapis.com/auth/calendar.events');
    expect(scope).toContain('https://www.googleapis.com/auth/calendar.events.readonly');
    expect(scope).toContain('https://www.googleapis.com/auth/calendar.calendarlist.readonly');

    const pending = JSON.parse(window.sessionStorage.getItem(PENDING_KEY) || '{}');
    expect(pending.clientId).toBe('client-123.apps.googleusercontent.com');
    expect(pending.codeVerifier).toEqual(expect.any(String));
    expect(pending.state).toBe(target.searchParams.get('state'));
  });

  it('OAUTH-REDIRECT-BASE-1: sends the build base when sign-in starts from a nested screen', async () => {
    for (const [origin, base, startPath] of [
      ['https://askkim.github.io', '/Pedigree/', '/Pedigree/settings/'],
      ['https://askkim.github.io', '/A3-5/', '/A3-5/settings/'],
    ] as const) {
      vi.stubEnv('BASE_URL', base);
      stubLocation(`${origin}${startPath}`);
      await startGoogleCalendarOAuthRedirect('client-123.apps.googleusercontent.com');
      const target = new URL(String(assignMock.mock.calls[0][0]));
      expect(target.searchParams.get('redirect_uri')).toBe(`${origin}${base}`);
      const pending = JSON.parse(window.sessionStorage.getItem(PENDING_KEY) || '{}');
      expect(pending.redirectUri).toBe(`${origin}${base}`);
    }
  });

  it('returns through the Android wrapper scheme when app wiring resolves the native redirect URI', async () => {
    configureGoogleCalendarClient({
      resolveOAuthRedirectUri: (webRedirectUri) =>
        webRedirectUri === `${ORIGIN}${PATH}`
          ? 'org.askkim.wrapper.oauth:/oauth2redirect'
          : webRedirectUri,
    });

    await startGoogleCalendarOAuthRedirect('client-123.apps.googleusercontent.com');

    const target = new URL(String(assignMock.mock.calls[0][0]));
    expect(target.searchParams.get('redirect_uri')).toBe('org.askkim.wrapper.oauth:/oauth2redirect');
    const pending = JSON.parse(window.sessionStorage.getItem(PENDING_KEY) || '{}');
    expect(pending.redirectUri).toBe('org.askkim.wrapper.oauth:/oauth2redirect');
  });

  it('uses the desktop shell loopback redirect URI from configuration when available', async () => {
    const desktopStart = vi.fn(async (_url: string, _pendingKey: string) => true);
    vi.stubGlobal('__TAURI_INTERNALS__', { invoke: vi.fn() });
    (window as unknown as { __pOAuth?: unknown }).__pOAuth = desktopStart;
    (
      window as unknown as { __PEDIGREE_DESKTOP_CONFIG__?: { oauthLoopbackRedirectUri?: string } }
    ).__PEDIGREE_DESKTOP_CONFIG__ = {
      oauthLoopbackRedirectUri: 'http://127.0.0.1:45871/oauth/callback',
    };
    try {
      await startGoogleCalendarOAuthRedirect('client-123.apps.googleusercontent.com');
      expect(assignMock).not.toHaveBeenCalled();
      expect(desktopStart).toHaveBeenCalledWith(expect.any(String), PENDING_KEY);
      const target = new URL(String(desktopStart.mock.calls[0][0]));
      expect(target.searchParams.get('redirect_uri')).toBe(
        'http://127.0.0.1:45871/oauth/callback'
      );
      const pending = JSON.parse(window.sessionStorage.getItem(PENDING_KEY) || '{}');
      expect(pending.redirectUri).toBe('http://127.0.0.1:45871/oauth/callback');
    } finally {
      delete (window as unknown as { __pOAuth?: unknown }).__pOAuth;
      delete (
        window as unknown as {
          __PEDIGREE_DESKTOP_CONFIG__?: { oauthLoopbackRedirectUri?: string };
        }
      ).__PEDIGREE_DESKTOP_CONFIG__;
    }
  });

  it('ignores a non-loopback desktop redirect configuration and keeps this page URI', async () => {
    const desktopStart = vi.fn(async (_url: string, _pendingKey: string) => true);
    vi.stubGlobal('__TAURI_INTERNALS__', { invoke: vi.fn() });
    (window as unknown as { __pOAuth?: unknown }).__pOAuth = desktopStart;
    (
      window as unknown as { __PEDIGREE_DESKTOP_CONFIG__?: { oauthLoopbackRedirectUri?: string } }
    ).__PEDIGREE_DESKTOP_CONFIG__ = {
      oauthLoopbackRedirectUri: 'https://evil.example/callback',
    };
    try {
      await startGoogleCalendarOAuthRedirect('client-123.apps.googleusercontent.com');
      expect(assignMock).not.toHaveBeenCalled();
      expect(desktopStart).toHaveBeenCalledWith(expect.any(String), PENDING_KEY);
      const target = new URL(String(desktopStart.mock.calls[0][0]));
      expect(target.searchParams.get('redirect_uri')).toBe(`${ORIGIN}${PATH}`);
    } finally {
      delete (window as unknown as { __pOAuth?: unknown }).__pOAuth;
      delete (
        window as unknown as {
          __PEDIGREE_DESKTOP_CONFIG__?: { oauthLoopbackRedirectUri?: string };
        }
      ).__PEDIGREE_DESKTOP_CONFIG__;
    }
  });

  it('refuses to start without a client ID at all', async () => {
    await expect(startGoogleCalendarOAuthRedirect('   ')).rejects.toThrow(/Client ID/);
    expect(assignMock).not.toHaveBeenCalled();
  });

  it('leaves the consent screen to Google unless a silent retry is asked for', async () => {
    await startGoogleCalendarOAuthRedirect('client-123.apps.googleusercontent.com');
    expect(new URL(String(assignMock.mock.calls[0][0])).searchParams.get('prompt')).toBeNull();

    await startGoogleCalendarOAuthRedirect('client-123.apps.googleusercontent.com', {
      prompt: 'none',
    });
    const silent = new URL(String(assignMock.mock.calls[1][0]));
    expect(silent.searchParams.get('prompt')).toBe('none');
    expect(JSON.parse(window.sessionStorage.getItem(PENDING_KEY) || '{}').prompt).toBe('none');
  });

  it('falls back to this page when the desktop OAuth start declines', async () => {
    const desktopStart = vi.fn(async (_url: string, _pendingKey: string) => false);
    vi.stubGlobal('__TAURI_INTERNALS__', { invoke: vi.fn() });
    (window as unknown as { __pOAuth?: unknown }).__pOAuth = desktopStart;
    (
      window as unknown as { __PEDIGREE_DESKTOP_CONFIG__?: { oauthLoopbackRedirectUri?: string } }
    ).__PEDIGREE_DESKTOP_CONFIG__ = {
      oauthLoopbackRedirectUri: 'http://127.0.0.1:45871/oauth/callback',
    };
    try {
      await startGoogleCalendarOAuthRedirect('client-123.apps.googleusercontent.com');
      expect(desktopStart).toHaveBeenCalledWith(expect.any(String), PENDING_KEY);
      expect(assignMock).toHaveBeenCalledTimes(1);
      const target = new URL(String(assignMock.mock.calls[0][0]));
      expect(target.searchParams.get('redirect_uri')).toBe(
        'http://127.0.0.1:45871/oauth/callback'
      );
    } finally {
      delete (window as unknown as { __pOAuth?: unknown }).__pOAuth;
      delete (
        window as unknown as {
          __PEDIGREE_DESKTOP_CONFIG__?: { oauthLoopbackRedirectUri?: string };
        }
      ).__PEDIGREE_DESKTOP_CONFIG__;
    }
  });

  it('ignores desktop redirect configurations that are not a valid 127.0.0.1 loopback port', async () => {
    vi.stubGlobal('__TAURI_INTERNALS__', { invoke: vi.fn() });
    const badUris = [
      'http://localhost:45871/oauth/callback',
      'http://127.0.0.1:0/oauth/callback',
      'http://127.0.0.1:99999/oauth/callback',
      'not a uri',
    ];
    try {
      for (const uri of badUris) {
        assignMock.mockClear();
        (
          window as unknown as {
            __PEDIGREE_DESKTOP_CONFIG__?: { oauthLoopbackRedirectUri?: string };
          }
        ).__PEDIGREE_DESKTOP_CONFIG__ = { oauthLoopbackRedirectUri: uri };
        await startGoogleCalendarOAuthRedirect('client-123.apps.googleusercontent.com');
        expect(assignMock).toHaveBeenCalledTimes(1);
        const target = new URL(String(assignMock.mock.calls[0][0]));
        expect(target.searchParams.get('redirect_uri')).toBe(`${ORIGIN}${PATH}`);
      }
    } finally {
      delete (
        window as unknown as {
          __PEDIGREE_DESKTOP_CONFIG__?: { oauthLoopbackRedirectUri?: string };
        }
      ).__PEDIGREE_DESKTOP_CONFIG__;
    }
  });
});

describe('shipped client ID', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('falls back to the build-time client so an end user needs no key', () => {
    vi.stubEnv('VITE_GOOGLE_CALENDAR_OAUTH_CLIENT_ID', ' shipped.apps.googleusercontent.com ');
    expect(hasShippedGoogleCalendarClientId()).toBe(true);
    expect(resolveGoogleCalendarClientId('')).toBe('shipped.apps.googleusercontent.com');
    expect(resolveGoogleCalendarClientId('  ')).toBe('shipped.apps.googleusercontent.com');
  });

  it('prefers the ID saved in settings, which self-hosted builds use', () => {
    vi.stubEnv('VITE_GOOGLE_CALENDAR_OAUTH_CLIENT_ID', 'shipped.apps.googleusercontent.com');
    expect(resolveGoogleCalendarClientId(' own.apps.googleusercontent.com ')).toBe(
      'own.apps.googleusercontent.com'
    );
  });

  it('has no shipped client when the build did not set one', () => {
    vi.stubEnv('VITE_GOOGLE_CALENDAR_OAUTH_CLIENT_ID', '');
    expect(hasShippedGoogleCalendarClientId()).toBe(false);
    expect(resolveGoogleCalendarClientId(undefined)).toBe('');
  });
});

describe('silent retry', () => {
  it('reports a refused silent attempt as needing interaction, not as an error', async () => {
    queuePending('cpcal_state', { prompt: 'none' });
    stubLocation(`${ORIGIN}${PATH}?state=cpcal_state&error=interaction_required`);
    vi.spyOn(window.history, 'replaceState').mockImplementation(() => {});

    const result = await consumeGoogleCalendarOAuthCallback();

    expect(result.handled).toBe(true);
    expect(result.needsInteraction).toBe(true);
    expect(result.error).toBeUndefined();
    expect(shouldTrySilentGoogleCalendarAuth()).toBe(false);
  });

  it('still reports a refusal the user must see when the attempt was interactive', async () => {
    queuePending('cpcal_state', {});
    stubLocation(`${ORIGIN}${PATH}?state=cpcal_state&error=access_denied`);
    vi.spyOn(window.history, 'replaceState').mockImplementation(() => {});

    const result = await consumeGoogleCalendarOAuthCallback();

    expect(result.needsInteraction).toBeUndefined();
    expect(result.error).toMatch(/cancelled/);
    expect(result.error).toMatch(/Press Connect/);
  });

  it('arms the silent retry only after this tab finished a consent', async () => {
    expect(shouldTrySilentGoogleCalendarAuth()).toBe(false);
    queuePending('cpcal_state', {});
    stubLocation(`${ORIGIN}${PATH}?state=cpcal_state&code=auth-code`);
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => jsonResponse({ access_token: 'tok-1', id_token: makeIdToken({}) }))
    );
    vi.spyOn(window.history, 'replaceState').mockImplementation(() => {});

    await consumeGoogleCalendarOAuthCallback();

    expect(shouldTrySilentGoogleCalendarAuth()).toBe(true);
  });
});

describe('consumeGoogleCalendarOAuthCallback', () => {
  it('exchanges the code with the verifier, keeps the token in memory, and names the account', async () => {
    queuePending('cpcal_state', {});
    stubLocation(`${ORIGIN}${PATH}?state=cpcal_state&code=auth-code&scope=calendar`);
    const fetchMock = vi.fn(async () =>
      jsonResponse({
        access_token: 'tok-1',
        id_token: makeIdToken({ sub: 'user-1', email: 'keeper@example.com' }),
      })
    );
    vi.stubGlobal('fetch', fetchMock);
    vi.spyOn(window.history, 'replaceState').mockImplementation(() => {});

    const result = await consumeGoogleCalendarOAuthCallback();

    expect(result.handled).toBe(true);
    expect(result.error).toBeUndefined();
    expect(result.user?.email).toBe('keeper@example.com');
    expect(getGoogleCalendarAccessToken()).toBe('tok-1');
    expect(getCurrentGoogleCalendarUser()?.uid).toBe('user-1');
    expect(window.sessionStorage.getItem(PENDING_KEY)).toBeNull();

    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://oauth2.googleapis.com/token');
    const body = new URLSearchParams(String(init.body));
    expect(body.get('grant_type')).toBe('authorization_code');
    expect(body.get('code')).toBe('auth-code');
    expect(body.get('code_verifier')).toBe('verifier-abc');
    expect(body.get('client_id')).toBe('client-123.apps.googleusercontent.com');
    expect(body.get('client_secret')).toBeNull();
  });

  it('rejects a callback whose state does not match the pending request', async () => {
    queuePending('cpcal_other', {});
    stubLocation(`${ORIGIN}${PATH}?state=cpcal_state&code=auth-code`);
    const fetchMock = vi.fn(async () => jsonResponse({ access_token: 'tok-1' }));
    vi.stubGlobal('fetch', fetchMock);
    vi.spyOn(window.history, 'replaceState').mockImplementation(() => {});

    const result = await consumeGoogleCalendarOAuthCallback();

    expect(result.handled).toBe(true);
    expect(result.error).toMatch(/did not match/);
    expect(result.error).toMatch(/Press Connect/);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(getGoogleCalendarAccessToken()).toBeNull();
    expect(window.sessionStorage.getItem(PENDING_KEY)).toBeNull();
  });

  it('ignores a Google Calendar native result that belongs to the Cloud Sync flow', async () => {
    expect(
      await consumeGoogleCalendarOAuthCallback({
        outcome: 'code',
        code: 'auth-code',
        state: 'cpcloud_cloud-state',
      })
    ).toEqual({ handled: false });

    queuePending('cpcal_state');
    expect(
      await consumeGoogleCalendarOAuthCallback({
        outcome: 'code',
        code: 'auth-code',
        state: 'cpcloud_cloud-state',
      })
    ).toEqual({ handled: false });
    expect(window.sessionStorage.getItem(PENDING_KEY)).toBeTruthy();
  });

  it('ignores a Google Calendar web callback whose state belongs to the Cloud Sync flow', async () => {
    queuePending('cpcal_state');
    stubLocation(`${ORIGIN}${PATH}?state=cpcloud_x&code=auth-code`);
    expect(await consumeGoogleCalendarOAuthCallback()).toEqual({ handled: false });
    expect(window.sessionStorage.getItem(PENDING_KEY)).toBeTruthy();
  });

  it('still reports an expired native result that carries the Google Calendar prefix', async () => {
    expect(
      await consumeGoogleCalendarOAuthCallback({
        outcome: 'code',
        code: 'auth-code',
        state: 'cpcal_state',
      })
    ).toEqual({
      handled: true,
      error: 'Google sign-in expired or was already used. Press Connect to try again.',
    });
  });

  it('finishes a native bridge result with the PKCE verifier and native redirect URI', async () => {
    queuePending('cpcal_state', { redirectUri: 'org.askkim.wrapper.oauth:/oauth2redirect' });
    stubLocation(`${ORIGIN}${PATH}`);
    const fetchMock = vi.fn(async () => jsonResponse({ access_token: 'tok-1' }));
    vi.stubGlobal('fetch', fetchMock);

    const result = await consumeGoogleCalendarOAuthCallback({
      outcome: 'code',
      code: 'auth-code',
      state: 'cpcal_state',
    });

    expect(result.handled).toBe(true);
    expect(result.user?.email).toBeNull();
    expect(getGoogleCalendarAccessToken()).toBe('tok-1');
    expect(window.sessionStorage.getItem(PENDING_KEY)).toBeNull();
    const [, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    const body = new URLSearchParams(String(init.body));
    expect(body.get('code')).toBe('auth-code');
    expect(body.get('code_verifier')).toBe('verifier-abc');
    expect(body.get('redirect_uri')).toBe('org.askkim.wrapper.oauth:/oauth2redirect');
  });

  it('clears the pending record and explains a native cancel, mismatch or expiry', async () => {
    queuePending('cpcal_state', {});
    expect(
      await consumeGoogleCalendarOAuthCallback({
        outcome: 'cancelled',
        state: 'cpcal_state',
        error: 'access_denied',
      })
    ).toEqual({ handled: true, error: 'Google sign-in was cancelled. Press Connect to try again.' });
    expect(window.sessionStorage.getItem(PENDING_KEY)).toBeNull();

    queuePending('cpcal_state', {});
    const mismatch = await consumeGoogleCalendarOAuthCallback({
      outcome: 'code',
      code: 'auth-code',
      state: 'cpcal_other',
    });
    expect(mismatch.handled).toBe(true);
    expect(mismatch.error).toMatch(/did not match/);
    expect(mismatch.error).toMatch(/Press Connect/);
    expect(window.sessionStorage.getItem(PENDING_KEY)).toBeNull();

    queuePending('cpcal_state', {});
    const rejected = await consumeGoogleCalendarOAuthCallback({
      outcome: 'error',
      error: 'state_mismatch',
    });
    expect(rejected.error).toMatch(/did not match/);
    expect(window.sessionStorage.getItem(PENDING_KEY)).toBeNull();

    const expired = await consumeGoogleCalendarOAuthCallback({
      outcome: 'code',
      code: 'auth-code',
      state: 'cpcal_state',
    });
    expect(expired.handled).toBe(true);
    expect(expired.error).toMatch(/expired/);
    expect(expired.error).toMatch(/Press Connect/);
  });

  it('ignores a native result for the Cloud Sync flow and keeps a pending calendar sign-in', async () => {
    stubLocation(`${ORIGIN}${PATH}`);
    expect(
      await consumeGoogleCalendarOAuthCallback({
        outcome: 'code',
        code: 'auth-code',
        state: 'cpcloud_1',
      })
    ).toEqual({ handled: false });

    queuePending('cpcal_state', {});
    expect(
      await consumeGoogleCalendarOAuthCallback({
        outcome: 'code',
        code: 'auth-code',
        state: 'cpcloud_1',
      })
    ).toEqual({ handled: false });
    expect(window.sessionStorage.getItem(PENDING_KEY)).toBeTruthy();
  });

  it('ignores a browser callback for the Cloud Sync flow and keeps a pending calendar sign-in', async () => {
    stubLocation(`${ORIGIN}${PATH}?state=cpcloud_1&code=auth-code`);
    expect(await consumeGoogleCalendarOAuthCallback()).toEqual({ handled: false });

    queuePending('cpcal_state', {});
    stubLocation(`${ORIGIN}${PATH}?state=cpcloud_1&code=auth-code`);
    expect(await consumeGoogleCalendarOAuthCallback()).toEqual({ handled: false });
    expect(window.sessionStorage.getItem(PENDING_KEY)).toBeTruthy();
  });

  it('does nothing when the URL is not a sign-in callback', async () => {
    const result = await consumeGoogleCalendarOAuthCallback();
    expect(result.handled).toBe(false);
  });

  it('maps native sign-in failures to the right message or a silent retry flag', async () => {
    queuePending('cpcal_state', { prompt: 'none' });
    expect(
      await consumeGoogleCalendarOAuthCallback({ outcome: 'error', error: 'interaction_required' })
    ).toEqual({ handled: true, needsInteraction: true });

    queuePending('cpcal_state', { prompt: 'none' });
    expect(
      await consumeGoogleCalendarOAuthCallback({
        outcome: 'cancelled',
        state: 'cpcal_state',
        error: 'access_denied',
      })
    ).toEqual({ handled: true, needsInteraction: true });

    queuePending('cpcal_state', {});
    const expired = await consumeGoogleCalendarOAuthCallback({
      outcome: 'error',
      error: 'sign_in_expired',
    });
    expect(expired.error).toMatch(/expired/);

    queuePending('cpcal_state', {});
    const missing = await consumeGoogleCalendarOAuthCallback({
      outcome: 'error',
      error: 'missing_code',
    });
    expect(missing.error).toMatch(/did not return a code/);

    queuePending('cpcal_state', {});
    const generic = await consumeGoogleCalendarOAuthCallback({
      outcome: 'error',
      error: 'server_error',
    });
    expect(generic.error).toBe('Google sign-in could not be completed. Press Connect to try again.');

    queuePending('cpcal_state', {});
    const mismatchCancel = await consumeGoogleCalendarOAuthCallback({
      outcome: 'cancelled',
      state: 'cpcal_other',
    });
    expect(mismatchCancel.error).toMatch(/did not match/);
  });

  it('reports a refused browser callback, a corrupt pending request and token-exchange failures', async () => {
    queuePending('cpcal_state', {});
    stubLocation(`${ORIGIN}${PATH}?state=cpcal_state&error=server_error`);
    vi.spyOn(window.history, 'replaceState').mockImplementation(() => {});
    const refused = await consumeGoogleCalendarOAuthCallback();
    expect(refused.error).toBe('Google sign-in was refused (server_error).');

    window.sessionStorage.setItem(PENDING_KEY, '{not-json');
    stubLocation(`${ORIGIN}${PATH}?state=cpcal_state&code=auth-code`);
    const corrupt = await consumeGoogleCalendarOAuthCallback();
    expect(corrupt).toEqual({
      handled: true,
      error: 'The saved Google sign-in request could not be read. Press Connect to try again.',
    });

    queuePending('cpcal_state', {});
    stubLocation(`${ORIGIN}${PATH}?state=cpcal_state&code=auth-code`);
    vi.stubGlobal('fetch', vi.fn(async () => jsonResponse({ error: 'bad' }, 400)));
    const refusedExchange = await consumeGoogleCalendarOAuthCallback();
    expect(refusedExchange.error).toBe('Google refused the token exchange (400).');

    queuePending('cpcal_state', {});
    stubLocation(`${ORIGIN}${PATH}?state=cpcal_state&code=auth-code`);
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => jsonResponse({ id_token: makeIdToken({ sub: 'user-1' }) }))
    );
    const noToken = await consumeGoogleCalendarOAuthCallback();
    expect(noToken.error).toBe('Google returned no access token.');
  });

  it('rejects a blank pasted token and ignores an unreadable account label', async () => {
    expect(() => setGoogleCalendarAccessToken('   ')).toThrow(
      'Paste a Google OAuth access token first.'
    );

    queuePending('cpcal_state', {});
    stubLocation(`${ORIGIN}${PATH}?state=cpcal_state&code=auth-code`);
    vi.spyOn(window.history, 'replaceState').mockImplementation(() => {});
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => jsonResponse({ access_token: 'tok-2', id_token: 'header.%%%.sig' }))
    );
    const result = await consumeGoogleCalendarOAuthCallback();
    expect(result.user).toEqual({ uid: undefined, email: null, displayName: null });
    expect(getGoogleCalendarAccessToken()).toBe('tok-2');
  });
});

describe('fetchUpcomingGoogleCalendarEvents', () => {
  it('reads a dated window and maps timed and all-day events', async () => {
    setGoogleCalendarAccessToken('tok-1');
    const fetchMock = vi.fn(async () =>
      jsonResponse({
        items: [
          {
            id: 'event-1',
            summary: 'Vet visit',
            start: { dateTime: '2026-12-03T09:00:00Z' },
            end: { dateTime: '2026-12-03T10:00:00Z' },
            htmlLink: 'https://calendar.google.com/e/1',
          },
          { id: 'event-2', start: { date: '2026-12-04' }, end: { date: '2026-12-05' } },
          { id: '', summary: 'dropped' },
        ],
      })
    );
    vi.stubGlobal('fetch', fetchMock);

    const events = await fetchUpcomingGoogleCalendarEvents({
      accessToken: 'tok-1',
      calendarId: 'primary',
      days: 7,
      timeMinIso: '2026-12-01T00:00:00.000Z',
    });

    expect(events).toHaveLength(2);
    expect(events[0].summary).toBe('Vet visit');
    expect(events[0].allDay).toBe(false);
    expect(events[1].allDay).toBe(true);
    expect(events[1].summary).toBe('(no title)');

    const requested = new URL(String((fetchMock.mock.calls[0] as unknown[])[0]));
    expect(requested.pathname).toBe('/calendar/v3/calendars/primary/events');
    expect(requested.searchParams.get('singleEvents')).toBe('true');
    expect(requested.searchParams.get('orderBy')).toBe('startTime');
    expect(requested.searchParams.get('maxResults')).toBe('25');
    expect(requested.searchParams.get('timeMin')).toBe('2026-12-01T00:00:00.000Z');
    expect(requested.searchParams.get('timeMax')).toBe('2026-12-08T00:00:00.000Z');
  });

  it('drops the cached token when Google reports it expired', async () => {
    setGoogleCalendarAccessToken('tok-1');
    vi.stubGlobal('fetch', vi.fn(async () => jsonResponse({}, 401)));

    await expect(
      fetchUpcomingGoogleCalendarEvents({ accessToken: 'tok-1', calendarId: 'primary' })
    ).rejects.toThrow('GOOGLE_AUTH_EXPIRED');
    expect(getGoogleCalendarAccessToken()).toBeNull();
  });
});
