// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Shared mocks, fixtures and helpers for the utils/features/app residual suites. Each focused file
 * imports this helper, and the sample snapshot is built once then cloned per test.
 */
import { vi } from 'vitest';
import { makeCompactSampleSnapshot } from '../../domain/__tests__/testFixtures';
import type { WorkspaceSnapshot } from '../../domain/models';

const calendarMock = vi.hoisted(() => ({
  storeMode: false,
  callback: { handled: false } as { handled: boolean; user?: { email?: string; displayName?: string } },
}));

vi.mock('../../app/pedigreeCalendarClient', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../app/pedigreeCalendarClient')>();
  return {
    ...actual,
    getGoogleCalendarAccessToken: () =>
      calendarMock.storeMode ? 'test-token' : actual.getGoogleCalendarAccessToken(),
    listWritableGoogleCalendars: async (...args: Parameters<typeof actual.listWritableGoogleCalendars>) =>
      calendarMock.storeMode
        ? ([{ id: 'cal-1', summary: 'Farm' }] as unknown as Awaited<
            ReturnType<typeof actual.listWritableGoogleCalendars>
          >)
        : actual.listWritableGoogleCalendars(...args),
    consumeGoogleCalendarOAuthCallback: async (
      ...args: Parameters<typeof actual.consumeGoogleCalendarOAuthCallback>
    ) =>
      calendarMock.storeMode
        ? calendarMock.callback
        : actual.consumeGoogleCalendarOAuthCallback(...args),
  };
});

export { calendarMock };

export const SANDBOX_MODULE_OVERRIDES_STORAGE_KEY = 'pedigree.dev.moduleStatusOverrides.v1';

export type AnyFn = (...args: unknown[]) => unknown;
export const asFn = (value: unknown): AnyFn => value as AnyFn;

export function makeLegacyHost(): Record<string, unknown> {
  const promise = {
    all: (values: Iterable<unknown>) => Promise.all(Array.from(values)),
    resolve: (value: unknown) => Promise.resolve(value),
  };
  const objectCtor = Object.assign(function legacyObject() {}, {});
  const blobCtor = { prototype: {} as Record<string, unknown> };
  const stringCtor = { prototype: {} as Record<string, unknown> };
  const arrayCtor = { prototype: {} as Record<string, unknown> };
  return {
    Promise: promise,
    Object: objectCtor,
    Blob: blobCtor,
    String: stringCtor,
    Array: arrayCtor,
  };
}

export function jsonResponse(body: unknown, status = 200, date: string | null = null) {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: { get: (name: string) => (name === 'date' ? date : null) },
    json: async () => body,
  } as unknown as Response;
}

export const realLocation = window.location;

export function stubLocation(href: string): { assign: ReturnType<typeof vi.fn> } {
  const assign = vi.fn();
  Object.defineProperty(window, 'location', {
    value: {
      href,
      origin: 'https://app.test',
      pathname: '/Pedigree/',
      search: '',
      hash: '',
      assign,
    },
    configurable: true,
    writable: true,
  });
  return { assign };
}

const compactSampleTemplate: WorkspaceSnapshot = makeCompactSampleSnapshot();

/** A fresh clone of the sample snapshot, so a test can edit it without touching the next test. */
export function freshSampleSnapshot(): WorkspaceSnapshot {
  return structuredClone(compactSampleTemplate);
}
