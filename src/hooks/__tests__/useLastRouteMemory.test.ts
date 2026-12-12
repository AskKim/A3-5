/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { describe, expect, it } from 'vitest';
import {
  LAST_ROUTE_STORAGE_KEY,
  readRememberedRoute,
  rememberRoute,
  restoreRememberedRouteFor,
} from '../useLastRouteMemory';

function createStorage(initial: Record<string, string> = {}, throwOnUse = false) {
  const values = new Map(Object.entries(initial));
  return {
    values,
    getItem(key: string): string | null {
      if (throwOnUse) throw new Error('storage blocked');
      return values.get(key) ?? null;
    },
    setItem(key: string, value: string): void {
      if (throwOnUse) throw new Error('storage blocked');
      values.set(key, value);
    },
  };
}

describe('useLastRouteMemory — a reload returns to the last screen', () => {
  it('round-trips a restorable route through storage', () => {
    const storage = createStorage();
    rememberRoute('herd', storage);
    expect(storage.values.get(LAST_ROUTE_STORAGE_KEY)).toBe('herd');
    expect(readRememberedRoute(storage)).toBe('herd');
  });

  it('remembers All Species, so a reload of Home does not jump to another screen', () => {
    // Home has no published path, but it is still the screen the keeper was on: leaving it out of
    // the memory sent a reload of `/` to the last other screen and rewrote the address bar.
    const storage = createStorage();
    rememberRoute('home', storage);
    expect(storage.values.get(LAST_ROUTE_STORAGE_KEY)).toBe('home');
    expect(readRememberedRoute(storage)).toBe('home');
  });

  it('ignores a value this build does not ship, instead of routing somewhere odd', () => {
    expect(readRememberedRoute(createStorage({ [LAST_ROUTE_STORAGE_KEY]: 'not-a-route' }))).toBeNull();
    expect(readRememberedRoute(createStorage({ [LAST_ROUTE_STORAGE_KEY]: '  ' }))).toBeNull();
    expect(readRememberedRoute(createStorage())).toBeNull();

    const storage = createStorage();
    rememberRoute('not-a-route' as never, storage);
    expect(storage.values.size).toBe(0);
  });

  it('never lets a blocked storage turn into a startup failure', () => {
    const blocked = createStorage({}, true);
    expect(() => rememberRoute('herd', blocked)).not.toThrow();
    expect(readRememberedRoute(blocked)).toBeNull();
  });
});

describe('useLastRouteMemory resume decision', () => {
  it('resumes on a refresh, a Back/Forward return and an installed cold start', () => {
    expect(restoreRememberedRouteFor({ standalone: false, navigationType: 'reload' })).toBe(true);
    expect(restoreRememberedRouteFor({ standalone: false, navigationType: 'back_forward' })).toBe(
      true
    );
    expect(restoreRememberedRouteFor({ standalone: true, navigationType: 'navigate' })).toBe(true);
  });

  it('starts on the landing screen when the site is opened from a link', () => {
    // The owner's report: tapping "visit site" opened on Reports, the screen left behind earlier.
    expect(restoreRememberedRouteFor({ standalone: false, navigationType: 'navigate' })).toBe(false);
    expect(restoreRememberedRouteFor({ standalone: false, navigationType: null })).toBe(false);
  });
});
