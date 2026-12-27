// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Arrow keys, Home and End move between tabs, wrap at both ends, and skip
 * nothing in the DOM tab order. These tests drive the hook with real tab elements and key events.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Behaviour suite for `src/hooks/useTabListKeyboard.ts`: every key branch, wrap-around, Home/End,
 * Up/Down aliases, a non-tab target, an empty tab list, a detached target and a single-tab list.
 */

import { cleanup, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { KeyboardEvent } from 'react';
import { useTabListKeyboard } from '../useTabListKeyboard';

function setupTabList(count = 3) {
  const list = document.createElement('div');
  list.setAttribute('role', 'tablist');
  const tabs = Array.from({ length: count }, (_, index) => {
    const tab = document.createElement('button');
    tab.setAttribute('role', 'tab');
    tab.textContent = `Tab ${index}`;
    list.appendChild(tab);
    return tab;
  });
  document.body.appendChild(list);
  return { list, tabs };
}

function keyboardEvent(
  target: HTMLElement,
  key: string
): { event: KeyboardEvent<HTMLElement>; preventDefault: ReturnType<typeof vi.fn> } {
  const preventDefault = vi.fn();
  return {
    event: { key, currentTarget: target, preventDefault } as unknown as KeyboardEvent<HTMLElement>,
    preventDefault,
  };
}

afterEach(() => {
  cleanup();
  document.body.innerHTML = '';
  vi.restoreAllMocks();
});

describe('useTabListKeyboard', () => {
  it('returns one stable handler', () => {
    const { result, rerender } = renderHook(() => useTabListKeyboard());
    const first = result.current;
    rerender();
    expect(result.current).toBe(first);
  });

  it('moves right and left with wrap-around and focuses the target tab', () => {
    const { tabs } = setupTabList(3);
    const { result } = renderHook(() => useTabListKeyboard());
    const focus = tabs.map((tab) => vi.spyOn(tab, 'focus'));
    const select = vi.fn();

    const right = keyboardEvent(tabs[0], 'ArrowRight');
    result.current(right.event, select);
    expect(select).toHaveBeenLastCalledWith(1);
    expect(right.preventDefault).toHaveBeenCalled();
    expect(focus[1]).toHaveBeenCalled();

    const wrapLeft = keyboardEvent(tabs[0], 'ArrowLeft');
    result.current(wrapLeft.event, select);
    expect(select).toHaveBeenLastCalledWith(2);
    expect(focus[2]).toHaveBeenCalled();

    const wrapRight = keyboardEvent(tabs[2], 'ArrowRight');
    result.current(wrapRight.event, select);
    expect(select).toHaveBeenLastCalledWith(0);
    expect(focus[0]).toHaveBeenCalled();
  });

  it('maps Home and ArrowUp to the first tab and End and ArrowDown to the last', () => {
    const { tabs } = setupTabList(4);
    const { result } = renderHook(() => useTabListKeyboard());
    const focus = tabs.map((tab) => vi.spyOn(tab, 'focus'));
    const select = vi.fn();

    for (const key of ['Home', 'ArrowUp']) {
      const { event } = keyboardEvent(tabs[2], key);
      result.current(event, select);
      expect(select).toHaveBeenLastCalledWith(0);
      expect(focus[0]).toHaveBeenCalled();
      select.mockClear();
    }
    for (const key of ['End', 'ArrowDown']) {
      const { event } = keyboardEvent(tabs[1], key);
      result.current(event, select);
      expect(select).toHaveBeenLastCalledWith(3);
      expect(focus[3]).toHaveBeenCalled();
      select.mockClear();
    }
  });

  it('includes a disabled tab in the DOM order instead of skipping it', () => {
    const { tabs } = setupTabList(2);
    (tabs[1] as HTMLButtonElement).disabled = true;
    tabs[1].setAttribute('aria-disabled', 'true');
    const { result } = renderHook(() => useTabListKeyboard());
    const focus = vi.spyOn(tabs[1], 'focus');
    const select = vi.fn();

    const { event } = keyboardEvent(tabs[0], 'ArrowRight');
    result.current(event, select);
    expect(select).toHaveBeenCalledWith(1);
    expect(focus).toHaveBeenCalled();
  });

  it('wraps within a single-tab list', () => {
    const { tabs } = setupTabList(1);
    const { result } = renderHook(() => useTabListKeyboard());
    const select = vi.fn();
    const { event } = keyboardEvent(tabs[0], 'ArrowRight');
    result.current(event, select);
    expect(select).toHaveBeenCalledWith(0);
  });

  it('ignores unrelated keys without preventing default', () => {
    const { tabs } = setupTabList(3);
    const { result } = renderHook(() => useTabListKeyboard());
    const select = vi.fn();
    for (const key of ['Enter', ' ', 'Tab', 'Escape', 'a']) {
      const { event, preventDefault } = keyboardEvent(tabs[1], key);
      result.current(event, select);
      expect(preventDefault).not.toHaveBeenCalled();
    }
    expect(select).not.toHaveBeenCalled();
  });

  it('ignores a handler target outside a tablist', () => {
    const outside = document.createElement('button');
    document.body.appendChild(outside);
    const { result } = renderHook(() => useTabListKeyboard());
    const select = vi.fn();
    const { event, preventDefault } = keyboardEvent(outside, 'ArrowRight');
    result.current(event, select);
    expect(select).not.toHaveBeenCalled();
    expect(preventDefault).not.toHaveBeenCalled();
  });

  it('ignores a target that is not one of the tablist tabs and an empty tablist', () => {
    const { list, tabs } = setupTabList(3);
    const spacer = document.createElement('span');
    list.appendChild(spacer);
    const { result } = renderHook(() => useTabListKeyboard());
    const select = vi.fn();

    const nonTab = keyboardEvent(spacer, 'End');
    result.current(nonTab.event, select);
    expect(select).not.toHaveBeenCalled();

    while (list.firstChild) list.removeChild(list.firstChild);
    document.body.appendChild(tabs[0]);
    const emptyList = keyboardEvent(tabs[0], 'End');
    result.current(emptyList.event, select);
    expect(select).not.toHaveBeenCalled();
  });
});
