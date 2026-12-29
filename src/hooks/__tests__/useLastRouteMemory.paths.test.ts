// @vitest-environment jsdom
import { cleanup, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  LAST_ROUTE_STORAGE_KEY,
  readRememberedRoute,
  rememberRoute,
  shouldRestoreRememberedRoute,
  useLastRouteMemory,
} from '../useLastRouteMemory';

const storageDescriptor = Object.getOwnPropertyDescriptor(window, 'localStorage');
const matchMediaDescriptor = Object.getOwnPropertyDescriptor(window, 'matchMedia');

afterEach(() => {
  cleanup();
  if (storageDescriptor) Object.defineProperty(window, 'localStorage', storageDescriptor);
  if (matchMediaDescriptor) Object.defineProperty(window, 'matchMedia', matchMediaDescriptor);
  else Reflect.deleteProperty(window, 'matchMedia');
  window.localStorage.clear();
  vi.restoreAllMocks();
});

describe('last-route memory capability guards', () => {
  it('treats a missing storage object as nothing remembered and nothing to write', () => {
    expect(readRememberedRoute(null)).toBeNull();
    expect(() => rememberRoute('herd', null)).not.toThrow();
  });

  it('survives a blocked localStorage getter', () => {
    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      get() {
        throw new Error('storage blocked');
      },
    });

    expect(readRememberedRoute()).toBeNull();
    expect(() => rememberRoute('herd')).not.toThrow();
  });

  it('falls back when matchMedia and navigation timing probes throw', () => {
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      value: () => {
        throw new Error('matchMedia unavailable');
      },
    });
    vi.spyOn(performance, 'getEntriesByType').mockImplementation(() => {
      throw new Error('navigation timing unavailable');
    });

    expect(shouldRestoreRememberedRoute()).toBe(false);
  });

  it('restores when matchMedia reports standalone mode', () => {
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      value: () => ({ matches: true }),
    });
    vi.spyOn(performance, 'getEntriesByType').mockReturnValue([] as never);

    expect(shouldRestoreRememberedRoute()).toBe(true);
  });

  it('remembers the route through the hook and ignores an unshippable route', () => {
    renderHook(() => useLastRouteMemory('herd'));
    expect(window.localStorage.getItem(LAST_ROUTE_STORAGE_KEY)).toBe('herd');

    rememberRoute('home');
    expect(window.localStorage.getItem(LAST_ROUTE_STORAGE_KEY)).toBe('home');

    rememberRoute('not-a-route' as never);
    expect(window.localStorage.getItem(LAST_ROUTE_STORAGE_KEY)).toBe('home');
  });
});
