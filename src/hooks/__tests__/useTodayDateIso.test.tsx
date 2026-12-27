// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useTodayDateIso } from '../useTodayDateIso';

afterEach(() => {
  cleanup();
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
});
