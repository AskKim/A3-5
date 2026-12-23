/**
 * @license
 * SPDX-FileCopyrightText: 2024-2026 AskKim
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Pending check for defect CLOCK-SKEW-UNSEEN-OFFLINE-1. With no server `Date`
 * header and a device clock one day ahead, a keeper's care-log date must not be accepted with no
 * warning. This check is expected RED on `main` until the fix lands. It is not in
 * `scripts/gates.json` and not in `docs/agent/known-red-tests.json` (that list may only shrink).
 * Run it with `npm run check:clock-skew-offline`.
 *
 * PART 2 — FOR AI / DEVELOPERS:
 * STATUS: PENDING FIX — defect CLOCK-SKEW-UNSEEN-OFFLINE-1 (see
 * docs/agent/findings/CLOCK-SKEW-UNSEEN-OFFLINE-1-2026-12-23.md). Evidence: the shape 34 offline
 * walk, docs/agent/state/SHAPE-34-TIMEZONE-OFFLINE-2026-12-23.md, keeper build base `/`, commit
 * 452db35e. Deterministic and headless: a real loopback HTTP server sends no `Date` header, the
 * device clock is faked one day ahead of the true time in America/Chicago, and the real app
 * functions run: recordAcceptedResponseDateSkew -> getConnectivitySnapshot (the flag App.tsx:1366
 * renders the clock banner on), todayDateIso (HerdScreen.tsx:708 care-log Entry date default) and
 * recordDateRefusalMessage (HerdCareJournal.tsx:253).
 *
 * Pass condition: the wrong device clock must not pass unseen. Either a clock warning shows
 * (`clockDriftWarning` true or a recorded `clockSkewMs`) or the date guard refuses the device-ahead
 * date. Do not weaken this check to make it pass; fix the defect instead.
 */
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  getConnectivitySnapshot,
  recordAcceptedResponseDateSkew,
} from '../../src/storage/storageProtection';
import { recordDateRefusalMessage, todayDateIso } from '../../src/domain/models/helpers';

const DEFECT_ID = 'CLOCK-SKEW-UNSEEN-OFFLINE-1';
// True time: Chicago (America/Chicago), Thu Dec 24, 2026 10:30 AM CST.
const TRUE_UTC = '2026-12-24T16:30:00.000Z';
const TRUE_LOCAL_DAY = '2026-12-24';
// Wrong device clock, one day ahead: Chicago (America/Chicago), Fri Dec 25, 2026 10:30 AM CST.
const DEVICE_UTC = '2026-12-25T16:30:00.000Z';
const DEVICE_LOCAL_DAY = '2026-12-25';
// Cedar, born 2025-11-20, as in the walk workspace.
const CEDAR_BIRTH_DATE = '2025-11-20';

interface ProbeServer {
  readonly baseUrl: string;
  readonly dateHeaders: string[];
  close(): Promise<void>;
}

/** Loopback server with `res.sendDate = false`: no `Date` header at all, as in the walk. */
function startServerWithoutDateHeader(): Promise<ProbeServer> {
  const dateHeaders: string[] = [];
  const server = http.createServer((_request, response) => {
    response.sendDate = false;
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

describe('CLOCK-SKEW-UNSEEN-OFFLINE-1', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('does not accept a wrong device-ahead date unseen with no server Date header', async () => {
    const server = await startServerWithoutDateHeader();
    const responses: Response[] = [];
    try {
      // Two accepted responses, both with no Date header. Do the fetches before fake timers.
      responses.push(await fetch(`${server.baseUrl}/version.json`));
      responses.push(await fetch(`${server.baseUrl}/build.json`));
    } finally {
      await server.close();
    }
    const responsesWithoutDate = responses.filter(
      (response) => response.ok && response.headers.get('date') === null
    ).length;

    vi.useFakeTimers();
    vi.setSystemTime(new Date(DEVICE_UTC));

    // The real response path the app uses when a server manifest is accepted.
    const skewMs = recordAcceptedResponseDateSkew(responses[0]);
    const snapshot = getConnectivitySnapshot();

    // The care-log Entry date default and the guard the form uses on save.
    const entryDate = todayDateIso();
    const refusal = recordDateRefusalMessage(entryDate, CEDAR_BIRTH_DATE);

    const warningShown =
      snapshot.clockDriftWarning === true || snapshot.clockSkewMs !== null || skewMs !== null;
    const dateRefused = refusal !== null;
    const guardsFired = Number(warningShown) + Number(dateRefused);
    const wrongDateAcceptedUnmarked = dateRefused ? 0 : 1;

    const line =
      `${DEFECT_ID}: Date headers=${server.dateHeaders.length} of 2 responses ` +
      `(accepted without Date=${responsesWithoutDate}/2); device clock ahead=1 day ` +
      `(local ${entryDate} vs true ${TRUE_LOCAL_DAY}); clockSkewMs=${JSON.stringify(snapshot.clockSkewMs)}; ` +
      `clockDriftWarning=${snapshot.clockDriftWarning}; care-log Entry date=${entryDate}; ` +
      `refusal=${JSON.stringify(refusal)}; warnings=${Number(warningShown)}/1; ` +
      `wrongDateAcceptedUnmarked=${wrongDateAcceptedUnmarked}/1; guardsFired=${guardsFired}/2`;
    console.log(line);

    expect(server.dateHeaders, `${DEFECT_ID}: server must send no Date header`).toHaveLength(0);
    expect(responsesWithoutDate, `${DEFECT_ID}: both responses must lack a Date header`).toBe(2);
    expect(entryDate, `${DEFECT_ID}: device clock must move the local day`).toBe(DEVICE_LOCAL_DAY);
    expect(entryDate).not.toBe(TRUE_LOCAL_DAY);
    expect(guardsFired, line).toBeGreaterThan(0);
  });
});
