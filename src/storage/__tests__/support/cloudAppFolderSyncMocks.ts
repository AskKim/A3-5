/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Light mocks for the cloud app-folder sync suite: crash logging, the storage/connectivity
 * port and the cross-tab channel helpers. Each keeps the contract the suite depends on,
 * without loading the crash-log store, rolling backups, PWA install or IndexedDB folder sync.
 */
import { vi } from 'vitest';

export function stubFetchJson(body: unknown, status = 200) {
  const mock = vi.fn(
    async (..._args: [string, RequestInit | undefined]) =>
      new Response(JSON.stringify(body), {
        status,
        headers: { 'content-type': 'application/json' },
      })
  );
  vi.stubGlobal('fetch', mock);
  return mock;
}

export function createCrashLoggerMock() {
  return {
    logDiagnosticEvent: vi.fn(),
    emitAsyncErrorToast: vi.fn(),
  };
}

export function createStorageProtectionMock() {
  let clockSkewMs: number | null = null;
  const nowIso = () =>
    new Date(Date.now() + (clockSkewMs !== null && Number.isFinite(clockSkewMs) ? clockSkewMs : 0)).toISOString();
  return {
    getRecordedClockSkewMs: () => clockSkewMs,
    resetConnectivityStateForTests: () => {
      clockSkewMs = null;
    },
    recordAcceptedResponseDateSkew: (response?: { ok?: boolean; headers?: { get?: (name: string) => string | null } }) => {
      if (!response?.ok) return null;
      const header = response.headers?.get?.('date');
      if (!header) {
        clockSkewMs = null;
        return null;
      }
      const serverMs = Date.parse(header);
      if (!Number.isFinite(serverMs)) {
        clockSkewMs = null;
        return null;
      }
      clockSkewMs = serverMs - Date.now();
      return clockSkewMs;
    },
    getAdjustedNowIsoUtc: nowIso,
    getAdjustedNowMs: () => Date.now() + (clockSkewMs !== null && Number.isFinite(clockSkewMs) ? clockSkewMs : 0),
    getEffectiveOnlineStatus: () => true,
    checkStorageStatus: async () => ({
      supported: false,
      persisted: false,
      usageBytes: 0,
      quotaBytes: 0,
      percentUsed: 0,
      checkedAtIso: nowIso(),
      isNativeWrapper: false,
      nativeContainerInfo: null,
    }),
    clearStorageFullKnown: () => undefined,
    reportStorageWriteFailure: () => undefined,
    isQuotaExceededError: (error: unknown) =>
      Boolean(error && typeof error === 'object' && (error as { name?: string }).name === 'QuotaExceededError'),
  };
}

export function createLocalSyncChannelsMock() {
  let tail: Promise<unknown> = Promise.resolve();
  return {
    utf8ByteLength: (text: string) => new TextEncoder().encode(text).length,
    withCrossTabLock: <T,>(_lockName: string, task: () => Promise<T>): Promise<T> => {
      const run = tail.then(task, task);
      tail = run.then(
        () => undefined,
        () => undefined
      );
      return run;
    },
  };
}
