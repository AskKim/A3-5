/**
 * @license
 * SPDX-FileCopyrightText: 2024-2026 AskKim
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Check for row CLOCK-SKEW-UNSEEN-OFFLINE-1, widened to a clock that is slow
 * or fast. With a server `Date` header present and the device clock six hours slow across local
 * midnight, the load-time check must record the skew so the keeper sees the clock warning on the
 * first screen. With no `Date` header the app must stay silent: offline it cannot know the true
 * time. A date the keeper picked on their own device calendar must not be refused. Run it with
 * `npm run check:clock-skew-offline`.
 *
 * PART 2 — FOR AI / DEVELOPERS:
 * STATUS: FIXED — row CLOCK-SKEW-UNSEEN-OFFLINE-1 (online slow/fast clock warning and device-day
 * care date guard). Uses the real loopback HTTP server response `Date` header, the real load-time
 * manifest check the App runs on mount (`checkForPwaUpdateNow`), the real connectivity snapshot the
 * App banner reads, and the real care date guard. Not in `scripts/gates.json` or
 * `docs/agent/known-red-tests.json`.
 */
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  CLOCK_WRONG_WARNING_THRESHOLD_MS,
  getConnectivitySnapshot,
  resetConnectivityStateForTests,
} from '../../src/storage/storageProtection';
import {
  checkForPwaUpdateNow,
  resetPwaUpdateManagerForTests,
} from '../../src/storage/pwaUpdateManager';
import { recordDateRefusalMessage, todayDateIso } from '../../src/domain/models/helpers';

const DEFECT_ID = 'CLOCK-SKEW-UNSEEN-OFFLINE-1';
// Cedar, born 2025-11-20, as in the shape 34 walk workspace.
const CEDAR_BIRTH_DATE = '2025-11-20';

interface ProbeServer {
  readonly baseUrl: string;
  readonly dateHeaders: string[];
  close(): Promise<void>;
}

/** Loopback server that sends the given `Date` header, or no Date header when null. */
function startServer(dateHeader: string | null): Promise<ProbeServer> {
  const dateHeaders: string[] = [];
  const server = http.createServer((_request, response) => {
    if (dateHeader === null) {
      response.sendDate = false;
    } else {
      response.setHeader('date', dateHeader);
    }
    const headerNames = response.getHeaderNames().map((name) => name.toLowerCase());
    if (headerNames.includes('date')) dateHeaders.push('date');
    response.statusCode = 200;
    response.setHeader('content-type', 'application/json');
    response.end(JSON.stringify({ version: 'clock-skew-check' }));
  });
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address() as AddressInfo;
      resolve({
        baseUrl: `http://127.0.0.1:${port}`,
        dateHeaders,
        close: () =>
          new Promise<void>((done) => {
            server.close(() => done());
          }),
      });
    });
  });
}

async function fetchFromServer(dateHeader: string | null): Promise<{
  response: Response;
  dateHeaders: string[];
}> {
  const server = await startServer(dateHeader);
  try {
    const response = await fetch(`${server.baseUrl}/version.json`);
    return { response, dateHeaders: server.dateHeaders };
  } finally {
    await server.close();
  }
}

describe(DEFECT_ID, () => {
  afterEach(() => {
    resetConnectivityStateForTests();
    resetPwaUpdateManagerForTests();
    vi.useRealTimers();
  });

  it('shows the clock warning on load when the device is six hours slow across local midnight with a server Date header', async () => {
    // True time: Sat Dec 26, 2026 04:30 CST (10:30Z). Device clock: Fri Dec 25, 2026 22:30 CST (04:30Z).
    const { response, dateHeaders } = await fetchFromServer('Sat, 26 Dec 2026 10:30:00 GMT');
    expect(dateHeaders.length).toBeGreaterThan(0);
    expect(response.headers.get('date')).toBe('Sat, 26 Dec 2026 10:30:00 GMT');

    resetConnectivityStateForTests();
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-26T04:30:00.000Z'));

    await checkForPwaUpdateNow({ fetchImpl: async () => response.clone() });
    const skewMs = getConnectivitySnapshot().clockSkewMs;
    const snapshot = getConnectivitySnapshot();
    const warningShown =
      snapshot.clockSkewMs !== null &&
      Math.abs(snapshot.clockSkewMs) > CLOCK_WRONG_WARNING_THRESHOLD_MS;

    const line =
      `${DEFECT_ID}: Date headers=${dateHeaders.length}; device clock slow 6h across local midnight; ` +
      `clockSkewMs=${JSON.stringify(snapshot.clockSkewMs)}; clockDriftWarning=${snapshot.clockDriftWarning}; ` +
      `clockWrongWarning=${warningShown}; adjusted today=${todayDateIso()}; ` +
      `device calendar entry refusal=${JSON.stringify(recordDateRefusalMessage('2026-12-25', CEDAR_BIRTH_DATE))}`;
    console.log(line);

    expect(skewMs).toBe(6 * 60 * 60_000);
    expect(snapshot.clockSkewMs).toBe(6 * 60 * 60_000);
    expect(snapshot.clockDriftWarning).toBe(true);
    expect(warningShown, line).toBe(true);
    expect(todayDateIso()).toBe('2026-12-26');

    // The keeper's own device calendar date (Dec 25) and the true date (Dec 26) are both allowed.
    expect(recordDateRefusalMessage('2026-12-25', CEDAR_BIRTH_DATE)).toBeNull();
    expect(recordDateRefusalMessage('2026-12-26', CEDAR_BIRTH_DATE)).toBeNull();
    expect(recordDateRefusalMessage('2026-12-27', CEDAR_BIRTH_DATE)).toBe(
      'That date is after today. Pick today or earlier.'
    );
  });

  it('shows the clock warning on load when the device is six hours fast across local midnight', async () => {
    // True time: Fri Dec 25, 2026 22:30 CST (Dec 26 04:30Z). Device clock: Sat Dec 26, 2026 04:30 CST (10:30Z).
    const { response } = await fetchFromServer('Sat, 26 Dec 2026 04:30:00 GMT');

    resetConnectivityStateForTests();
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-26T10:30:00.000Z'));

    await checkForPwaUpdateNow({ fetchImpl: async () => response.clone() });
    const skewMs = getConnectivitySnapshot().clockSkewMs;
    const snapshot = getConnectivitySnapshot();
    const warningShown =
      snapshot.clockSkewMs !== null &&
      Math.abs(snapshot.clockSkewMs) > CLOCK_WRONG_WARNING_THRESHOLD_MS;

    expect(skewMs).toBe(-6 * 60 * 60_000);
    expect(snapshot.clockSkewMs).toBe(-6 * 60 * 60_000);
    expect(warningShown).toBe(true);
    expect(todayDateIso()).toBe('2026-12-25');

    // A date the keeper picked on their own device calendar (Dec 26) is not refused.
    expect(recordDateRefusalMessage('2026-12-26', CEDAR_BIRTH_DATE)).toBeNull();
    expect(recordDateRefusalMessage('2026-12-27', CEDAR_BIRTH_DATE)).toBe(
      'That date is after today. Pick today or earlier.'
    );
  });

  it('stays silent offline when the response carries no server Date header', async () => {
    const { response, dateHeaders } = await fetchFromServer(null);
    expect(dateHeaders).toHaveLength(0);
    expect(response.headers.get('date')).toBeNull();

    resetConnectivityStateForTests();
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-26T04:30:00.000Z'));

    await checkForPwaUpdateNow({ fetchImpl: async () => response.clone() });
    const skewMs = getConnectivitySnapshot().clockSkewMs;
    const snapshot = getConnectivitySnapshot();
    const warningShown =
      snapshot.clockSkewMs !== null &&
      Math.abs(snapshot.clockSkewMs) > CLOCK_WRONG_WARNING_THRESHOLD_MS;

    expect(skewMs).toBeNull();
    expect(snapshot.clockSkewMs).toBeNull();
    expect(snapshot.clockDriftWarning).toBe(false);
    expect(warningShown).toBe(false);
  });
});
