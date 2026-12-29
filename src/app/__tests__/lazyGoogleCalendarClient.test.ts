/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { beforeEach, describe, expect, it, vi } from 'vitest';

describe('googleCalendarClient Firebase-free offline behavior', () => {
  beforeEach(() => {
    vi.resetModules();
  });

  it('starts disconnected with no user or access token and clears the session on sign-out', async () => {
    const client = await import('../pedigreeCalendarClient');

    expect(client.getCurrentGoogleCalendarUser()).toBeNull();
    expect(client.getGoogleCalendarAccessToken()).toBeNull();

    client.setGoogleCalendarAccessToken('pasted-token');
    expect(client.getGoogleCalendarAccessToken()).toBe('pasted-token');

    await client.signOutGoogleCalendar();
    expect(client.getGoogleCalendarAccessToken()).toBeNull();
    expect(client.getCurrentGoogleCalendarUser()).toBeNull();
  });

  it('no longer exports the retired Firebase-era auth entry points', async () => {
    const client = await import('../pedigreeCalendarClient');

    expect('initGoogleCalendarAuth' in client).toBe(false);
    expect('signInGoogleCalendar' in client).toBe(false);
  });

  it('resets configured diagnostic hooks cleanly via resetGoogleCalendarClientConfiguration', async () => {
    const client = await import('../pedigreeCalendarClient');
    const onServerDateHeader = vi.fn();
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response(JSON.stringify({ items: [] }), {
          status: 200,
          headers: { 'content-type': 'application/json', date: 'Thu, 01 Jan 2026 00:00:00 GMT' },
        })
      )
    );
    try {
      client.configureGoogleCalendarClient({ onServerDateHeader });
      await client.listWritableGoogleCalendars('token');
      expect(onServerDateHeader).toHaveBeenCalledTimes(1);

      onServerDateHeader.mockClear();
      client.resetGoogleCalendarClientConfiguration();
      await client.listWritableGoogleCalendars('token');
      expect(onServerDateHeader).not.toHaveBeenCalled();
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
