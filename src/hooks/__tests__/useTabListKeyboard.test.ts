// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { renderHook } from '@testing-library/react';
import type { KeyboardEvent } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { useTabListKeyboard } from '../useTabListKeyboard';

function makeTabList(count: number) {
  const list = document.createElement('div');
  list.setAttribute('role', 'tablist');
  const tabs = Array.from({ length: count }, () => {
    const tab = document.createElement('button');
    tab.setAttribute('role', 'tab');
    list.appendChild(tab);
    return tab;
  });
  document.body.appendChild(list);
  return { list, tabs };
}

function keyEvent(currentTarget: HTMLElement, key: string) {
  const preventDefault = vi.fn();
  const event = { key, currentTarget, preventDefault } as unknown as KeyboardEvent<HTMLElement>;
  return { event, preventDefault };
}

describe('useTabListKeyboard', () => {
  it('moves, wraps, and jumps between tabs while keeping focus on the selected tab', () => {
    const { tabs } = makeTabList(3);
    const { result } = renderHook(() => useTabListKeyboard());
    const select = vi.fn();

    const right = keyEvent(tabs[2], 'ArrowRight');
    result.current(right.event, select);
    expect(right.preventDefault).toHaveBeenCalled();
    expect(select).toHaveBeenLastCalledWith(0);
    expect(document.activeElement).toBe(tabs[0]);

    const left = keyEvent(tabs[0], 'ArrowLeft');
    result.current(left.event, select);
    expect(select).toHaveBeenLastCalledWith(2);
    expect(document.activeElement).toBe(tabs[2]);

    const home = keyEvent(tabs[2], 'Home');
    result.current(home.event, select);
    expect(select).toHaveBeenLastCalledWith(0);

    const up = keyEvent(tabs[2], 'ArrowUp');
    result.current(up.event, select);
    expect(select).toHaveBeenLastCalledWith(0);

    const end = keyEvent(tabs[0], 'End');
    result.current(end.event, select);
    expect(select).toHaveBeenLastCalledWith(2);

    const down = keyEvent(tabs[0], 'ArrowDown');
    result.current(down.event, select);
    expect(select).toHaveBeenLastCalledWith(2);
  });

  it('ignores unrelated keys, detached targets, non-tab targets, and empty tab lists', () => {
    const { list, tabs } = makeTabList(2);
    const { result } = renderHook(() => useTabListKeyboard());
    const select = vi.fn();

    const otherKey = keyEvent(tabs[0], 'Tab');
    result.current(otherKey.event, select);
    expect(otherKey.preventDefault).not.toHaveBeenCalled();

    const detached = document.createElement('button');
    detached.setAttribute('role', 'tab');
    const noList = keyEvent(detached, 'ArrowRight');
    result.current(noList.event, select);
    expect(noList.preventDefault).not.toHaveBeenCalled();

    const notATab = document.createElement('span');
    list.appendChild(notATab);
    const nonTab = keyEvent(notATab, 'ArrowRight');
    result.current(nonTab.event, select);
    expect(nonTab.preventDefault).not.toHaveBeenCalled();

    const empty = document.createElement('div');
    empty.setAttribute('role', 'tablist');
    const marker = document.createElement('span');
    empty.appendChild(marker);
    document.body.appendChild(empty);
    const emptyList = keyEvent(marker, 'ArrowRight');
    result.current(emptyList.event, select);
    expect(emptyList.preventDefault).not.toHaveBeenCalled();

    expect(select).not.toHaveBeenCalled();
  });
});
