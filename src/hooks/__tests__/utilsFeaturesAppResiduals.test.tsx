// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Google Calendar client, CSV parser and print-stage presenter residual arms.
 */
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import {
  configureGoogleCalendarClient,
  consumeGoogleCalendarOAuthCallback,
  fetchUpcomingGoogleCalendarEvents,
  getCurrentGoogleCalendarUser,
  getGoogleCalendarAccessToken,
  hasShippedGoogleCalendarClientId,
  listWritableGoogleCalendars,
  pushGenericTasksToGoogleCalendar,
  resetGoogleCalendarClientConfiguration,
  resolveGoogleCalendarClientId,
  setGoogleCalendarAccessToken,
  shouldTrySilentGoogleCalendarAuth,
  signOutGoogleCalendar,
  startGoogleCalendarOAuthRedirect,
} from '@app/pedigreeCalendarClient';
import { normalizeColumnKey } from '@engine/codecs/archiveAndCsvUtils';
import {
  decodeCsvInput,
  isSafeHeaderKey,
  normalizeDateStringIso,
  parseCsvNumber,
  parseCsvTable,
} from '@features/csv-importer/csvParser';
import {
  clampPreviewZoom,
  detectDocumentPrintOrientation,
  extractScopedPrintCssFromRawCss,
  extractScopedPrintCssFromRules,
  isPrintPreviewAbortError,
  isUnsafePrintStageUrlAttribute,
  sanitizePrintStageHtml,
  scopePrintSelectorList,
} from '@features/document-export/printStagePresenters';
import {
  getRecordedClockSkewMs,
  recordServerDateHeaderSkew,
  resetConnectivityStateForTests,
} from '../../storage/storageProtection';
import { jsonResponse, realLocation, stubLocation } from './utilsFeaturesAppResiduals.helper';

describe('googleCalendarClient', () => {
  beforeEach(() => {
    resetGoogleCalendarClientConfiguration();
    window.sessionStorage.clear();
    Object.defineProperty(window, 'location', {
      value: realLocation,
      configurable: true,
      writable: true,
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    resetGoogleCalendarClientConfiguration();
    Object.defineProperty(window, 'location', {
      value: realLocation,
      configurable: true,
      writable: true,
    });
  });

  it('lists writable calendars, drops entries without an id and names the primary one', async () => {
    const fetchMock = vi.fn(async () =>
      jsonResponse({
        items: [
          { id: 'a', summary: 'Work', primary: false, timeZone: 'UTC' },
          { id: 'b', primary: true },
          { summary: 'no id' },
        ],
      })
    );
    vi.stubGlobal('fetch', fetchMock);
    const options = await listWritableGoogleCalendars('token');
    expect(options).toEqual([
      { id: 'a', summary: 'Work', primary: false, timeZone: 'UTC' },
      { id: 'b', summary: 'Primary Calendar', primary: true, timeZone: undefined },
    ]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('clears the token and reports an expired session on 401 and 403', async () => {
    setGoogleCalendarAccessToken('token');
    vi.stubGlobal('fetch', vi.fn(async () => jsonResponse({}, 401)));
    await expect(listWritableGoogleCalendars('token')).rejects.toThrow('GOOGLE_AUTH_EXPIRED');
    expect(getGoogleCalendarAccessToken()).toBeNull();

    vi.stubGlobal('fetch', vi.fn(async () => jsonResponse({}, 403)));
    await expect(listWritableGoogleCalendars('token')).rejects.toThrow('GOOGLE_AUTH_EXPIRED');
  });

  it('reports a failed calendar list with its status', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => jsonResponse({}, 500)));
    await expect(listWritableGoogleCalendars('token')).rejects.toThrow(
      'Could not load Google calendars (500).'
    );
  });

  it('pushes dated tasks, updates a 409 in place and collects html links', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({}, 409))
      .mockResolvedValueOnce(jsonResponse({ htmlLink: 'https://cal/1' }));
    vi.stubGlobal('fetch', fetchMock);
    const result = await pushGenericTasksToGoogleCalendar({
      accessToken: 'token',
      calendarId: 'primary',
      tasks: [{ dueDateIso: '2026-01-02' }, { dueDateIso: 'not-a-date' }],
      config: {},
      calendarLabel: 'Herd',
      buildPayload: (task: { dueDateIso: string }) => ({ id: `evt-${task.dueDateIso}` }),
    });
    expect(result).toEqual({
      createdCount: 1,
      failedCount: 0,
      htmlLinks: ['https://cal/1'],
      authExpired: false,
      errorMessage: undefined,
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect((fetchMock.mock.calls[1] as unknown[])[1]).toMatchObject({ method: 'PUT' });
  });

  it('skips a task whose payload builder returns null', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const result = await pushGenericTasksToGoogleCalendar({
      accessToken: 'token',
      calendarId: 'primary',
      tasks: [{ dueDateIso: '2026-01-02' }],
      config: {},
      calendarLabel: 'Herd',
      buildPayload: () => null,
    });
    expect(result.createdCount).toBe(0);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('stops the push on an expired session and counts the remaining tasks as failed', async () => {
    setGoogleCalendarAccessToken('token');
    vi.stubGlobal('fetch', vi.fn(async () => jsonResponse({}, 401)));
    const result = await pushGenericTasksToGoogleCalendar({
      accessToken: 'token',
      calendarId: 'primary',
      tasks: [{ dueDateIso: '2026-01-02' }, { dueDateIso: '2026-01-03' }],
      config: {},
      calendarLabel: 'Herd',
      buildPayload: () => ({}),
    });
    expect(result.authExpired).toBe(true);
    expect(result.failedCount).toBe(2);
    expect(result.errorMessage).toBe('Google Calendar session expired. Please sign in again.');
    expect(getGoogleCalendarAccessToken()).toBeNull();
  });

  it('counts a rejected event and keeps going, then stops on a network error', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({}, 500))
      .mockRejectedValueOnce(new Error('offline'));
    vi.stubGlobal('fetch', fetchMock);
    const result = await pushGenericTasksToGoogleCalendar({
      accessToken: 'token',
      calendarId: 'primary',
      tasks: [{ dueDateIso: '2026-01-02' }, { dueDateIso: '2026-01-03' }],
      config: {},
      calendarLabel: 'Herd',
      buildPayload: () => ({}),
    });
    expect(result.createdCount).toBe(0);
    expect(result.failedCount).toBe(2);
    expect(result.errorMessage).toBe('offline');
  });

  it('reads upcoming events, clamps the window and drops entries without an id', async () => {
    const fetchMock = vi.fn(async () =>
      jsonResponse({
        items: [
          {
            id: 'e1',
            summary: 'Shearing',
            start: { date: '2026-01-02' },
            end: { date: '2026-01-03' },
            htmlLink: 'https://cal/e1',
          },
          { id: 'e2', start: { dateTime: '2026-01-02T10:00:00Z' } },
          { summary: 'no id' },
        ],
      })
    );
    vi.stubGlobal('fetch', fetchMock);
    const events = await fetchUpcomingGoogleCalendarEvents({
      accessToken: 'token',
      calendarId: 'primary',
      days: 0,
      maxResults: 999,
      timeMinIso: 'not-a-date',
    });
    expect(events).toHaveLength(2);
    expect(events[0]).toMatchObject({ id: 'e1', allDay: true, summary: 'Shearing' });
    expect(events[1]).toMatchObject({ id: 'e2', allDay: false, summary: '(no title)' });
    const url = String((fetchMock.mock.calls[0] as unknown[])[0]);
    expect(url).toContain('maxResults=250');
  });

  it('reports an expired session and a failed event read', async () => {
    setGoogleCalendarAccessToken('token');
    vi.stubGlobal('fetch', vi.fn(async () => jsonResponse({}, 403)));
    await expect(
      fetchUpcomingGoogleCalendarEvents({ accessToken: 'token', calendarId: 'primary' })
    ).rejects.toThrow('GOOGLE_AUTH_EXPIRED');
    expect(getGoogleCalendarAccessToken()).toBeNull();

    vi.stubGlobal('fetch', vi.fn(async () => jsonResponse({}, 500)));
    await expect(
      fetchUpcomingGoogleCalendarEvents({ accessToken: 'token', calendarId: 'primary' })
    ).rejects.toThrow('Could not read Google Calendar events (500).');
  });

  it('ignores a callback when no redirect is pending', async () => {
    await expect(consumeGoogleCalendarOAuthCallback()).resolves.toEqual({ handled: false });
  });

  it('ignores a callback whose state is missing or foreign', async () => {
    window.sessionStorage.setItem('app.calendarPkcePending.v1', JSON.stringify({ state: 'cpcal_x' }));
    stubLocation('https://app.test/Pedigree/?code=abc');
    await expect(consumeGoogleCalendarOAuthCallback()).resolves.toEqual({ handled: false });

    stubLocation('https://app.test/Pedigree/?state=other&code=abc');
    await expect(consumeGoogleCalendarOAuthCallback()).resolves.toEqual({ handled: false });
  });

  it('turns a refused silent attempt into a needs-interaction answer', async () => {
    window.sessionStorage.setItem(
      'app.calendarPkcePending.v1',
      JSON.stringify({ state: 'cpcal_x', prompt: 'none', clientId: 'c', codeVerifier: 'v' })
    );
    stubLocation('https://app.test/Pedigree/?state=cpcal_x&error=access_denied');
    await expect(consumeGoogleCalendarOAuthCallback()).resolves.toEqual({
      handled: true,
      needsInteraction: true,
    });
    expect(shouldTrySilentGoogleCalendarAuth()).toBe(false);
  });

  it('reports a refused interactive attempt and a mismatched response', async () => {
    window.sessionStorage.setItem(
      'app.calendarPkcePending.v1',
      JSON.stringify({ state: 'cpcal_x', clientId: 'c', codeVerifier: 'v' })
    );
    stubLocation('https://app.test/Pedigree/?state=cpcal_x&error=access_denied');
    await expect(consumeGoogleCalendarOAuthCallback()).resolves.toEqual({
      handled: true,
      error: 'Google sign-in was cancelled. Press Connect to try again.',
    });

    window.sessionStorage.setItem(
      'app.calendarPkcePending.v1',
      JSON.stringify({ state: 'cpcal_other', clientId: 'c', codeVerifier: 'v' })
    );
    stubLocation('https://app.test/Pedigree/?state=cpcal_x&code=abc');
    await expect(consumeGoogleCalendarOAuthCallback()).resolves.toEqual({
      handled: true,
      error: 'The Google sign-in response did not match this device. Press Connect to try again.',
    });
  });

  it('reports an unreadable saved request', async () => {
    window.sessionStorage.setItem('app.calendarPkcePending.v1', '{not json');
    stubLocation('https://app.test/Pedigree/?state=cpcal_x&code=abc');
    await expect(consumeGoogleCalendarOAuthCallback()).resolves.toEqual({
      handled: true,
      error: 'The saved Google sign-in request could not be read. Press Connect to try again.',
    });
  });

  it('exchanges the code and names the account from the id_token', async () => {
    const claims = Buffer.from(
      JSON.stringify({ sub: 'u1', email: 'a@b.test', name: 'Kim' })
    ).toString('base64url');
    window.sessionStorage.setItem(
      'app.calendarPkcePending.v1',
      JSON.stringify({ state: 'cpcal_x', clientId: 'c', codeVerifier: 'v', redirectUri: 'https://app.test/' })
    );
    stubLocation('https://app.test/Pedigree/?state=cpcal_x&code=abc');
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => jsonResponse({ access_token: 'tok', id_token: `h.${claims}.s` }))
    );
    const result = await consumeGoogleCalendarOAuthCallback();
    expect(result.handled).toBe(true);
    expect(result.user).toEqual({ uid: 'u1', email: 'a@b.test', displayName: 'Kim' });
    expect(getGoogleCalendarAccessToken()).toBe('tok');
    expect(getCurrentGoogleCalendarUser()).toEqual(result.user);
    expect(shouldTrySilentGoogleCalendarAuth()).toBe(true);
  });

  it('reports a failed token exchange and a missing access token', async () => {
    window.sessionStorage.setItem(
      'app.calendarPkcePending.v1',
      JSON.stringify({ state: 'cpcal_x', clientId: 'c', codeVerifier: 'v' })
    );
    stubLocation('https://app.test/Pedigree/?state=cpcal_x&code=abc');
    vi.stubGlobal('fetch', vi.fn(async () => jsonResponse({}, 400)));
    await expect(consumeGoogleCalendarOAuthCallback()).resolves.toEqual({
      handled: true,
      error: 'Google refused the token exchange (400).',
    });

    window.sessionStorage.setItem(
      'app.calendarPkcePending.v1',
      JSON.stringify({ state: 'cpcal_x', clientId: 'c', codeVerifier: 'v' })
    );
    vi.stubGlobal('fetch', vi.fn(async () => jsonResponse({})));
    await expect(consumeGoogleCalendarOAuthCallback()).resolves.toEqual({
      handled: true,
      error: 'Google returned no access token.',
    });
  });

  it('refuses to start a redirect without a client id, WebCrypto or session storage', async () => {
    await expect(startGoogleCalendarOAuthRedirect('  ')).rejects.toThrow(
      'This build has no Google OAuth Client ID.'
    );

    vi.stubGlobal('crypto', {});
    await expect(startGoogleCalendarOAuthRedirect('client')).rejects.toThrow(
      'WebCrypto PKCE is unavailable here; paste an access token instead.'
    );
    vi.unstubAllGlobals();

    const realStorage = window.sessionStorage;
    Object.defineProperty(window, 'sessionStorage', {
      value: {
        getItem: () => null,
        setItem: () => {
          throw new Error('blocked');
        },
        removeItem: () => {},
      },
      configurable: true,
    });
    await expect(startGoogleCalendarOAuthRedirect('client')).rejects.toThrow(
      'This browser blocks sign-in memory. Allow site storage or download .ICS.'
    );
    Object.defineProperty(window, 'sessionStorage', { value: realStorage, configurable: true });
  });

  it('opens the consent URL with the calendar scopes and an optional prompt', async () => {
    const { assign } = stubLocation('https://app.test/Pedigree/');
    await startGoogleCalendarOAuthRedirect('client', { prompt: 'none' });
    expect(assign).toHaveBeenCalledTimes(1);
    const url = String(assign.mock.calls[0][0]);
    expect(url).toContain('client_id=client');
    expect(url).toContain('prompt=none');
    expect(url).toContain('code_challenge_method=S256');
    expect(url).toContain(encodeURIComponent('calendar.events'));
  });

  it('resolves the shipped and typed client ids', () => {
    expect(hasShippedGoogleCalendarClientId()).toBe(false);
    expect(resolveGoogleCalendarClientId(' typed ')).toBe('typed');
    expect(resolveGoogleCalendarClientId(null)).toBe('');
  });

  it('accepts a pasted token and refuses a blank one', () => {
    expect(() => setGoogleCalendarAccessToken('  ')).toThrow('Paste a Google OAuth access token first.');
    setGoogleCalendarAccessToken(' pasted ');
    expect(getGoogleCalendarAccessToken()).toBe('pasted');
  });

  it('clears the session on sign-out', async () => {
    setGoogleCalendarAccessToken('tok');
    await signOutGoogleCalendar();
    expect(getGoogleCalendarAccessToken()).toBeNull();
    expect(getCurrentGoogleCalendarUser()).toBeNull();
  });

  it('passes the server date header to the configured hook', async () => {
    const onServerDateHeader = vi.fn();
    configureGoogleCalendarClient({ onServerDateHeader });
    vi.stubGlobal('fetch', vi.fn(async () => jsonResponse({ items: [] }, 200, 'Thu, 01 Jan 2026')));
    await listWritableGoogleCalendars('token');
    expect(onServerDateHeader).toHaveBeenCalledWith('Thu, 01 Jan 2026');
  });

  it('does not pass the Date header for an error response (NETWORK-GAIN-LOSS-1-X)', async () => {
    resetConnectivityStateForTests();
    try {
      configureGoogleCalendarClient({
        onServerDateHeader: (dateHeader) => recordServerDateHeaderSkew(dateHeader),
      });
      const skewed = new Date(Date.now() + 26 * 60_000).toUTCString();
      vi.stubGlobal('fetch', vi.fn(async () => jsonResponse({ error: 'unavailable' }, 503, skewed)));
      await expect(listWritableGoogleCalendars('token')).rejects.toThrow(
        'Could not load Google calendars (503).'
      );
      expect(getRecordedClockSkewMs()).toBeNull();
    } finally {
      resetConnectivityStateForTests();
    }
  });
});

/* -------------------------------------------------------------------------------------------- *
 * csvParser
 * -------------------------------------------------------------------------------------------- */

describe('csvParser', () => {
  it('decodes BOM-prefixed strings and byte arrays', () => {
    expect(decodeCsvInput('\uFEFFa,b')).toBe('a,b');
    expect(decodeCsvInput(new Uint8Array([0xef, 0xbb, 0xbf, 0x61]))).toBe('a');
    expect(decodeCsvInput(new Uint8Array([0x61]))).toBe('a');
  });

  it('normalizes and validates header keys', () => {
    expect(normalizeColumnKey('Ear #Tag')).toBe('earnumbertag');
    expect(isSafeHeaderKey('name')).toBe(true);
    expect(isSafeHeaderKey('__proto__')).toBe(false);
    expect(isSafeHeaderKey('')).toBe(false);
  });

  it('returns empty tables for blank input and reads a forced separator', () => {
    expect(parseCsvTable('   ')).toEqual({
      headers: [],
      rows: [],
      warnings: [],
      blankRowCount: 0,
      truncations: [],
      truncatedCellCount: 0,
      truncatedHeaderCount: 0,
      refusedOverflowRowCount: 0,
      droppedOverflowCellCount: 0,
    });
    const table = parseCsvTable('sep=;\na;b\n1;2');
    expect(table.headers).toEqual(['a', 'b']);
    expect(table.rows).toEqual([{ a: '1', b: '2' }]);
  });

  it('detects tab, pipe and semicolon separators', () => {
    expect(parseCsvTable('a\tb\n1\t2').headers).toEqual(['a', 'b']);
    expect(parseCsvTable('a|b\n1|2').headers).toEqual(['a', 'b']);
    expect(parseCsvTable('a;b\n1;2').headers).toEqual(['a', 'b']);
  });

  it('keeps quoted delimiters, escaped quotes and embedded newlines', () => {
    const table = parseCsvTable('a,b\n"x,y","line\nbreak"\n"say ""hi"""');
    expect(table.rows[0]).toEqual({ a: 'x,y', b: 'line\nbreak' });
    expect(table.rows[1]).toEqual({ a: 'say "hi"', b: '' });
  });

  it('refuses a file that ends inside a quoted field', () => {
    expect(() => parseCsvTable('a,b\n"open,2')).toThrow(
      'CSV ends inside a quoted field opened on row 2'
    );
  });

  it('enforces the byte and row limits', () => {
    expect(() => parseCsvTable(new Uint8Array(20), { maxBytes: 4 })).toThrow(
      'CSV payload exceeds maximum byte limit (4)'
    );
    expect(() => parseCsvTable('abcdefgh', { maxBytes: 4 })).toThrow(
      'CSV text exceeds maximum byte limit (4)'
    );
    expect(() => parseCsvTable('a\n1\n2', { maxRows: 1 })).toThrow(
      'CSV table exceeds maximum row limit (1)'
    );
  });

  it('renames duplicate and dangerous headers and drops blank rows', () => {
    const table = parseCsvTable('name,name,__proto__\nA,B,C\n,,\nD,E,F');
    expect(table.headers).toEqual(['name', 'name (2)', 'column_3']);
    expect(table.rows).toHaveLength(2);
    expect(table.rows[1]).toEqual({ name: 'D', 'name (2)': 'E', column_3: 'F' });
  });

  it('strips NUL characters from cells', () => {
    const table = parseCsvTable('a\nx\u0000y');
    expect(table.rows[0].a).toBe('xy');
  });

  it('parses numbers without rescaling them', () => {
    expect(parseCsvNumber('')).toBeNaN();
    expect(parseCsvNumber('1,234')).toBe(1234);
    expect(parseCsvNumber('1.234,56')).toBe(1234.56);
    expect(parseCsvNumber('1.234.567')).toBe(1234567);
    expect(parseCsvNumber('12,5')).toBe(12.5);
    expect(parseCsvNumber(' 42 ')).toBe(42);
  });

  it('normalizes ISO, serial and numeric dates and rejects impossible ones', () => {
    expect(normalizeDateStringIso('')).toBe('');
    expect(normalizeDateStringIso('2026-1-2')).toBe('2026-01-02');
    expect(normalizeDateStringIso('45000')).toBe('2023-03-15');
    expect(normalizeDateStringIso('02/01/2026')).toBe('2026-02-01');
    expect(normalizeDateStringIso('13/01/26')).toBe('2026-01-13');
    expect(normalizeDateStringIso('31/02/2026')).toBe('');
    expect(normalizeDateStringIso('2026-13-01')).toBe('');
    expect(normalizeDateStringIso('not a date')).toBe('');
  });
});

/* -------------------------------------------------------------------------------------------- *
 * printStagePresenters
 * -------------------------------------------------------------------------------------------- */

describe('printStagePresenters', () => {
  it('clamps the preview zoom', () => {
    expect(clampPreviewZoom(0)).toBe(0.2);
    expect(clampPreviewZoom(9)).toBe(2.5);
    expect(clampPreviewZoom(1)).toBe(1);
  });

  it('scopes selectors, mapping html and body onto the stage', () => {
    expect(scopePrintSelectorList('html, body, .a', '#stage')).toBe(
      '#stage, #stage, #stage .a'
    );
    expect(scopePrintSelectorList('html .a, body > .b', '#stage')).toBe(
      '#stage .a, #stage > .b'
    );
    expect(scopePrintSelectorList(' , ', '#stage')).toBe('');
  });

  it('collects page, style and media rules from a CSSRuleList', () => {
    const styleRule = {
      type: 1,
      cssText: '.a { color: red }',
      selectorText: '.a',
      style: { cssText: 'color: red' },
    } as unknown as CSSRule;
    const pageRule = { type: 6, cssText: '@page { size: A4 }' } as unknown as CSSRule;
    const screenRule = {
      type: 4,
      cssText: '@media screen { .b { color: blue } }',
      media: { mediaText: 'screen' },
      cssRules: [styleRule],
    } as unknown as CSSRule;
    const printRule = {
      type: 4,
      cssText: '@media print { .c { color: green } }',
      media: { mediaText: 'print' },
      cssRules: [styleRule],
    } as unknown as CSSRule;
    const otherRule = {
      type: 4,
      cssText: '@media (min-width: 10px) { .d { color: black } }',
      media: { mediaText: '(min-width: 10px)' },
      cssRules: [styleRule],
    } as unknown as CSSRule;
    const emptyMedia = {
      type: 4,
      cssText: '@media print { }',
      media: { mediaText: 'print' },
      cssRules: [],
    } as unknown as CSSRule;
    const pageRules: string[] = [];
    const scopedRules: string[] = [];
    extractScopedPrintCssFromRules(
      [null, pageRule, styleRule, screenRule, printRule, otherRule, emptyMedia] as unknown as ArrayLike<CSSRule>,
      pageRules,
      scopedRules,
      '#stage'
    );
    expect(pageRules).toEqual(['@page { size: A4 }']);
    expect(scopedRules[0]).toBe('#stage .a { color: red }');
    expect(scopedRules).toContain('@media (min-width: 10px) {\n#stage .a { color: red }\n}');
    expect(scopedRules.join('\n')).not.toContain('screen');
  });

  it('extracts page and media blocks from raw CSS and rewrites html/body', () => {
    const result = extractScopedPrintCssFromRawCss(
      '@page { size: A4 } body { color: red } @media screen { .x { color: blue } } @media print { .y { color: green } }',
      '#stage'
    );
    expect(result.pageRules).toEqual(['@page { size: A4 }']);
    expect(result.scopedRules.join('\n')).toContain('#stage { color: red }');
    expect(result.scopedRules.join('\n')).toContain('.y { color: green }');
    expect(result.scopedRules.join('\n')).not.toContain('.x');
  });

  it('keeps an unbalanced at-rule as plain text', () => {
    const result = extractScopedPrintCssFromRawCss('@page { size: A4', '#stage');
    expect(result.pageRules).toEqual([]);
    expect(result.scopedRules[0]).toContain('@page { size: A4');
  });

  it('detects landscape orientation from page rules or the body', () => {
    expect(detectDocumentPrintOrientation(['@page { size: landscape }'], '')).toBe('landscape');
    expect(detectDocumentPrintOrientation([], '<style>@page { size: landscape }</style>')).toBe(
      'landscape'
    );
    expect(detectDocumentPrintOrientation(['@page { size: A4 }'], '')).toBe('portrait');
  });

  it('strips executable markup and keeps ordinary markup', () => {
    expect(sanitizePrintStageHtml('')).toBe('');
    expect(sanitizePrintStageHtml('<p>ok</p>')).toBe('<p>ok</p>');
    expect(sanitizePrintStageHtml('<script>alert(1)</script><p>x</p>')).toBe('<p>x</p>');
    expect(sanitizePrintStageHtml('<iframe src="x"></iframe><embed src="y">')).toBe('');
    expect(sanitizePrintStageHtml('<p onclick="x()">a</p>')).toBe('<p>a</p>');
    expect(sanitizePrintStageHtml('<a href="javascript:alert(1)">a</a>')).toBe('<a>a</a>');
  });

  it('strips a spliced tag that a single pass would leave behind', () => {
    expect(sanitizePrintStageHtml('<scr<script>alert(1)</script>ipt>alert(1)</script>')).toBe(
      'alert(1)'
    );
  });

  it('judges URL attributes by scheme and attribute name', () => {
    expect(isUnsafePrintStageUrlAttribute('href', 'javascript:alert(1)')).toBe(true);
    expect(isUnsafePrintStageUrlAttribute('href', 'java\tscript:alert(1)')).toBe(true);
    expect(isUnsafePrintStageUrlAttribute('href', 'vbscript:x')).toBe(true);
    expect(isUnsafePrintStageUrlAttribute('src', 'data:image/png;base64,xx')).toBe(false);
    expect(isUnsafePrintStageUrlAttribute('src', 'data:text/html,x')).toBe(true);
    expect(isUnsafePrintStageUrlAttribute('href', 'data:image/png;base64,xx')).toBe(true);
    expect(isUnsafePrintStageUrlAttribute('href', '   ')).toBe(false);
    expect(isUnsafePrintStageUrlAttribute('href', 'https://x.test')).toBe(false);
  });

  it('recognises an abort error only by name', () => {
    expect(isPrintPreviewAbortError({ name: 'AbortError' })).toBe(true);
    expect(isPrintPreviewAbortError(new Error('x'))).toBe(false);
    expect(isPrintPreviewAbortError(null)).toBe(false);
    expect(isPrintPreviewAbortError('AbortError')).toBe(false);
  });
});
