// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Checks the reusable Google Calendar engine on its own: the sign-in redirect
 * it builds, the state it hands to the caller, and the token exchange. All host state is supplied
 * by the test, so this suite runs without the app layer.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Focused transport tests for `@features/google-calendar/googleCalendarTransport.ts`: exact OAuth
 * scopes, PKCE challenge, caller-supplied state prefix and storage, redirect URI resolution, and
 * callback token exchange through injected callbacks. The full app binding suite lives in
 * `src/app/__tests__/googleCalendarOAuth.test.ts`.
 */
import { webcrypto } from 'node:crypto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  createGoogleCalendarTransport,
  GOOGLE_CALENDAR_OAUTH_SCOPES,
  GOOGLE_CALENDAR_SCOPES,
} from '@features/google-calendar';

const ORIGIN = 'https://app.test';
const PATH = '/base/';
const PENDING_KEY = 'test.calendarPkcePending.v1';

function makeHarness(overrides: Partial<Parameters<typeof createGoogleCalendarTransport>[0]> = {}) {
  const session = new Map<string, string>();
  const state = { token: null as string | null, href: `${ORIGIN}${PATH}`, assigned: null as string | null, replaced: null as string | null };
  const transport = createGoogleCalendarTransport({
    oauthStatePrefix: 'cpcal_',
    pendingSessionKey: PENDING_KEY,
    consentedSessionKey: 'test.calendarConsented.v1',
    silentFailedSessionKey: 'test.calendarSilentAuthFailed.v1',
    readSessionItem: (key) => session.get(key) ?? null,
    writeSessionItem: (key, value) => session.set(key, value),
    removeSessionItem: (key) => session.delete(key),
    readLocationHref: () => state.href,
    replaceLocationUrl: (nextUrl) => {
      state.replaced = nextUrl;
    },
    assignLocation: (url) => {
      state.assigned = url;
    },
    resolveRedirectUri: () => `${ORIGIN}${PATH}`,
    setAccessToken: (token) => {
      state.token = token;
    },
    ...overrides,
  });
  return { transport, session, state };
}

beforeEach(() => {
  Object.defineProperty(globalThis, 'crypto', { value: webcrypto, configurable: true });
  window.sessionStorage.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('google-calendar transport', () => {
  it('keeps the exact OAuth scopes', () => {
    expect(GOOGLE_CALENDAR_SCOPES).toEqual([
      'https://www.googleapis.com/auth/calendar.events',
      'https://www.googleapis.com/auth/calendar.events.readonly',
      'https://www.googleapis.com/auth/calendar.calendarlist.readonly',
    ]);
    expect(GOOGLE_CALENDAR_OAUTH_SCOPES).toEqual([
      ...GOOGLE_CALENDAR_SCOPES,
      'openid',
      'email',
    ]);
  });

  it('starts a PKCE redirect with the caller-supplied prefix, session and redirect URI', async () => {
    const { transport, session, state } = makeHarness();

    await transport.startGoogleCalendarOAuthRedirect('client-123.apps.googleusercontent.com');

    expect(state.assigned).toBeTruthy();
    const target = new URL(String(state.assigned));
    expect(target.origin).toBe('https://accounts.google.com');
    expect(target.searchParams.get('redirect_uri')).toBe(`${ORIGIN}${PATH}`);
    expect(target.searchParams.get('code_challenge_method')).toBe('S256');
    expect(target.searchParams.get('code_challenge')).toBeTruthy();
    expect(target.searchParams.get('access_type')).toBe('online');
    expect(target.searchParams.get('client_secret')).toBeNull();
    const scope = target.searchParams.get('scope') || '';
    for (const entry of GOOGLE_CALENDAR_SCOPES) expect(scope).toContain(entry);

    const pending = JSON.parse(session.get(PENDING_KEY) || '{}');
    expect(pending.clientId).toBe('client-123.apps.googleusercontent.com');
    expect(pending.codeVerifier).toEqual(expect.any(String));
    expect(pending.redirectUri).toBe(`${ORIGIN}${PATH}`);
    expect(pending.state.startsWith('cpcal_')).toBe(true);
    expect(pending.state).toBe(target.searchParams.get('state'));
  });

  it('exchanges the callback code through injected state and reports the token to the caller', async () => {
    const { transport, session, state } = makeHarness();
    const idToken = `header.${Buffer.from(JSON.stringify({ email: 'user@example.test' })).toString(
      'base64url'
    )}.signature`;
    session.set(
      PENDING_KEY,
      JSON.stringify({
        clientId: 'client-123.apps.googleusercontent.com',
        codeVerifier: 'verifier-abc',
        state: 'cpcal_state',
        redirectUri: `${ORIGIN}${PATH}`,
      })
    );
    state.href = `${ORIGIN}${PATH}?state=cpcal_state&code=auth-code`;
    const fetchMock = vi.fn(async () => ({
      ok: true,
      status: 200,
      headers: { get: () => null },
      json: async () => ({ access_token: 'tok-1', id_token: idToken }),
    }));
    vi.stubGlobal('fetch', fetchMock);

    const result = await transport.consumeGoogleCalendarOAuthCallback();

    expect(result.handled).toBe(true);
    expect(result.user?.email).toBe('user@example.test');
    expect(state.token).toBe('tok-1');
    expect(session.has(PENDING_KEY)).toBe(false);
    expect(state.replaced).toBe(PATH);
    const [, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    const body = new URLSearchParams(String(init.body));
    expect(body.get('code')).toBe('auth-code');
    expect(body.get('code_verifier')).toBe('verifier-abc');
    expect(body.get('redirect_uri')).toBe(`${ORIGIN}${PATH}`);
  });

  it('ignores a callback whose state belongs to another flow', async () => {
    const { transport, state } = makeHarness();
    const result = await transport.consumeGoogleCalendarOAuthCallback({
      outcome: 'code',
      code: 'auth-code',
      state: 'cpcloud_other',
    });
    expect(result).toEqual({ handled: false });
    expect(state.token).toBeNull();
  });
});
