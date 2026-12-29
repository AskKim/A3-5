// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useDefaultDateIso, useTodayDateIso } from '../useTodayDateIso';
import {
  recordServerDateHeaderSkew,
  resetConnectivityStateForTests,
} from '../../storage/storageProtection';
import { todayDateIso } from '../../domain/models';

afterEach(() => {
  cleanup();
  resetConnectivityStateForTests();
  vi.useRealTimers();
});

describe('useTodayDateIso', () => {
  it('moves to the new local date at midnight', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 5, 1, 23, 59, 30));
    const { result } = renderHook(() => useTodayDateIso());
    expect(result.current).toBe('2026-06-01');

    act(() => {
      vi.advanceTimersByTime(31_000);
    });

    expect(result.current).toBe('2026-06-02');
  });

  it('checks the date again when the tab becomes visible', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 5, 1, 12, 0, 0));
    const { result } = renderHook(() => useTodayDateIso());
    expect(result.current).toBe('2026-06-01');

    vi.setSystemTime(new Date(2026, 5, 2, 9, 0, 0));
    act(() => {
      Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'visible' });
      document.dispatchEvent(new Event('visibilitychange'));
    });

    expect(result.current).toBe('2026-06-02');
  });

  it('moves a form default to the corrected day when the load-time clock check records a skew', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 25, 23, 30, 0));
    const formDefault = renderHook(() => {
      const today = useTodayDateIso();
      return useDefaultDateIso(today);
    });
    expect(formDefault.result.current[0]).toBe('2026-12-25');

    act(() => {
      recordServerDateHeaderSkew(new Date(Date.now() + 60 * 60_000).toUTCString());
    });

    expect(todayDateIso()).toBe('2026-12-26');
    expect(formDefault.result.current[0]).toBe('2026-12-26');
  });
});
