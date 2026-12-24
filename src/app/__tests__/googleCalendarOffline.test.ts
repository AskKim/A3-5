// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * MANUAL-OFFLINE-CLICKS-1: the Google Calendar client is held only when the browser is offline
 * (`navigatorOnline` false), never by Manual Offline Mode alone. With the switch on and the
 * browser online, the four read paths and the pending sign-in token exchange still make their one
 * fetch call. With the browser offline they make no fetch call and report the old sentence.
 * With Manual Offline Mode off and the browser online, they still work.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  configureGoogleCalendarClient,
  consumeGoogleCalendarOAuthCallback,
  fetchAllGoogleCalendarData,
  fetchUpcomingGoogleCalendarEvents,
  listGoogleCalendars,
  listWritableGoogleCalendars,
  resetGoogleCalendarClientConfiguration,
} from '../pedigreeCalendarClient';
import {
  getBrowserOnlineStatus,
  resetConnectivityStateForTests,
  setManualOfflineMode,
} from '../../storage/storageProtection';

const PENDING_KEY = 'app.calendarPkcePending.v1';
const ORIGIN = 'https://app.example.test';
const PATH = '/pedigree/';
const OFFLINE_SENTENCE = 'Turn off Manual Offline Mode to sync Calendar.';
const width = (window as unknown as { innerWidth?: number }).innerWidth;
const height = (window as unknown as { innerHeight?: number }).innerHeight;
const realLocation = window.location;

function jsonResponse(body: unknown, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: { get: () => null },
    json: async () => body,
  } as unknown as Response;
}

function stubLocation(href: string) {
  const url = new URL(href);
  const location = {
    href,
    origin: url.origin,
    pathname: url.pathname,
    search: url.search,
    hash: url.hash,
  };
  Object.defineProperty(window, 'location', {
    value: location,
    configurable: true,
    writable: true,
  });
}

function queuePendingSignIn() {
  const state = 'cpcal_offline_test';
  window.sessionStorage.setItem(
    PENDING_KEY,
    JSON.stringify({
      clientId: 'client-123.apps.googleusercontent.com',
      codeVerifier: 'verifier-123',
      state,
      redirectUri: `${ORIGIN}${PATH}`,
    })
  );
  stubLocation(`${ORIGIN}${PATH}?state=${state}&code=code-123`);
  return state;
}

/** Wires the real app hook: the client asks `getBrowserOnlineStatus`, not the manual switch. */
function setBrowserOnline(online: boolean) {
  Object.defineProperty(navigator, 'onLine', { configurable: true, value: online });
  configureGoogleCalendarClient({ isOnline: getBrowserOnlineStatus } as never);
}

beforeEach(() => {
  Object.defineProperty(window, 'crypto', { value: crypto, configurable: true });
  Object.defineProperty(window, 'innerWidth', { value: width, configurable: true, writable: true });
  Object.defineProperty(window, 'innerHeight', { value: height, configurable: true, writable: true });
  Object.defineProperty(navigator, 'onLine', { configurable: true, value: true });
  window.sessionStorage.clear();
  resetConnectivityStateForTests();
  resetGoogleCalendarClientConfiguration();
});

afterEach(() => {
  delete (window as unknown as { pedigreeNative?: unknown }).pedigreeNative;
  resetConnectivityStateForTests();
  resetGoogleCalendarClientConfiguration();
  Object.defineProperty(navigator, 'onLine', { configurable: true, value: true });
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  window.sessionStorage.clear();
  Object.defineProperty(window, 'location', {
    value: realLocation,
    configurable: true,
    writable: true,
  });
});

describe('Google Calendar reads while Manual Offline Mode is on and the browser is online', () => {
  it('still calls fetch for all four read paths while Manual Offline Mode is on', async () => {
    setManualOfflineMode(true);
    setBrowserOnline(true);
    vi.stubGlobal('fetch', vi.fn(async () => jsonResponse({ items: [] })));

    await listWritableGoogleCalendars('tok-1');
    expect(fetch).toHaveBeenCalledTimes(1);

    await fetchUpcomingGoogleCalendarEvents({ accessToken: 'tok-1', calendarId: 'primary' });
    expect(fetch).toHaveBeenCalledTimes(2);

    await listGoogleCalendars('tok-1');
    expect(fetch).toHaveBeenCalledTimes(3);

    await fetchAllGoogleCalendarData({ accessToken: 'tok-1' });
    expect(fetch).toHaveBeenCalledTimes(4);
  });

  it('still exchanges the pending sign-in code for a token while Manual Offline Mode is on', async () => {
    setManualOfflineMode(true);
    setBrowserOnline(true);
    queuePendingSignIn();
    const fetchMock = vi.fn(async (..._args: unknown[]) =>
      jsonResponse({ access_token: 'tok-online', id_token: 'eyJhbGciOiJub25lIn0.eyJzdWIiOiJ1MSJ9.' })
    );
    vi.stubGlobal('fetch', fetchMock);
    vi.spyOn(window.history, 'replaceState').mockImplementation(() => undefined);

    const result = await consumeGoogleCalendarOAuthCallback();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(String(fetchMock.mock.calls[0]?.[0])).toBe('https://oauth2.googleapis.com/token');
    expect(result.handled).toBe(true);
    expect(result.error).toBeUndefined();
    expect(result.user?.uid).toBe('u1');
  });
});

describe('Google Calendar while the browser is offline', () => {
  it('refuses listWritableGoogleCalendars without calling fetch', async () => {
    const fetchMock = vi.fn(async () => jsonResponse({ items: [] }));
    vi.stubGlobal('fetch', fetchMock);
    setManualOfflineMode(true);
    setBrowserOnline(false);

    await expect(listWritableGoogleCalendars('tok-1')).rejects.toThrow(OFFLINE_SENTENCE);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('refuses fetchUpcomingGoogleCalendarEvents without calling fetch', async () => {
    const fetchMock = vi.fn(async () => jsonResponse({ items: [] }));
    vi.stubGlobal('fetch', fetchMock);
    setManualOfflineMode(true);
    setBrowserOnline(false);

    await expect(
      fetchUpcomingGoogleCalendarEvents({ accessToken: 'tok-1', calendarId: 'primary' })
    ).rejects.toThrow(OFFLINE_SENTENCE);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('refuses listGoogleCalendars without calling fetch', async () => {
    const fetchMock = vi.fn(async () => jsonResponse({ items: [] }));
    vi.stubGlobal('fetch', fetchMock);
    setManualOfflineMode(true);
    setBrowserOnline(false);

    await expect(listGoogleCalendars('tok-1')).rejects.toThrow(OFFLINE_SENTENCE);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('refuses fetchAllGoogleCalendarData without calling fetch, even with calendars supplied', async () => {
    const fetchMock = vi.fn(async () => jsonResponse({ items: [] }));
    vi.stubGlobal('fetch', fetchMock);
    setManualOfflineMode(true);
    setBrowserOnline(false);

    await expect(fetchAllGoogleCalendarData({ accessToken: 'tok-1' })).rejects.toThrow(
      OFFLINE_SENTENCE
    );
    await expect(
      fetchAllGoogleCalendarData({
        accessToken: 'tok-1',
        calendars: [{ id: 'primary', summary: 'Primary Calendar', primary: true }],
      })
    ).rejects.toThrow(OFFLINE_SENTENCE);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('refuses the pending callback without calling fetch and returns the handled error shape', async () => {
    queuePendingSignIn();
    const fetchMock = vi.fn(async () => jsonResponse({ access_token: 'tok' }));
    vi.stubGlobal('fetch', fetchMock);
    vi.spyOn(window.history, 'replaceState').mockImplementation(() => undefined);
    setManualOfflineMode(true);
    setBrowserOnline(false);

    const result = await consumeGoogleCalendarOAuthCallback();

    expect(fetchMock).not.toHaveBeenCalled();
    expect(result.handled).toBe(true);
    expect(result.error).toBe(OFFLINE_SENTENCE);
    expect(result.user).toBeUndefined();
  });
});

describe('Google Calendar reads and token exchange while Manual Offline Mode is off', () => {
  it('still calls fetch for all four read paths while Manual Offline Mode is off', async () => {
    setBrowserOnline(true);
    vi.stubGlobal('fetch', vi.fn(async () => jsonResponse({ items: [] })));

    await listWritableGoogleCalendars('tok-1');
    expect(fetch).toHaveBeenCalledTimes(1);

    await fetchUpcomingGoogleCalendarEvents({ accessToken: 'tok-1', calendarId: 'primary' });
    expect(fetch).toHaveBeenCalledTimes(2);

    await listGoogleCalendars('tok-1');
    expect(fetch).toHaveBeenCalledTimes(3);

    await fetchAllGoogleCalendarData({ accessToken: 'tok-1' });
    expect(fetch).toHaveBeenCalledTimes(4);
  });

  it('still exchanges the pending sign-in code for a token while Manual Offline Mode is off', async () => {
    queuePendingSignIn();
    const fetchMock = vi.fn(async (..._args: unknown[]) =>
      jsonResponse({ access_token: 'tok-online', id_token: 'eyJhbGciOiJub25lIn0.eyJzdWIiOiJ1MSJ9.' })
    );
    vi.stubGlobal('fetch', fetchMock);
    vi.spyOn(window.history, 'replaceState').mockImplementation(() => undefined);
    setBrowserOnline(true);

    const result = await consumeGoogleCalendarOAuthCallback();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(String(fetchMock.mock.calls[0]?.[0])).toBe('https://oauth2.googleapis.com/token');
    expect(result.handled).toBe(true);
    expect(result.error).toBeUndefined();
    expect(result.user?.uid).toBe('u1');
  });
});
