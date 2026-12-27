/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Keyboard support for tab lists: arrow keys move between tabs, Home and End
 * jump to the first or last tab, and the selected tab takes focus.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `useTabListKeyboard` returns one key handler for `role="tablist"` controls (ARIA tabs pattern),
 * wrapping Left/Right and mapping Home/Up and End/Down.
 */
import { useCallback, type KeyboardEvent } from 'react';

/**
 * Keyboard behavior for a tab list: Left/Right move and wrap, Home/Up go to the first tab,
 * End/Down go to the last, focus moves to the target tab, and selection follows focus.
 */
export function useTabListKeyboard() {
  return useCallback((event: KeyboardEvent<HTMLElement>, select: (index: number) => void) => {
    const { key } = event;
    if (
      key !== 'ArrowLeft' &&
      key !== 'ArrowRight' &&
      key !== 'ArrowUp' &&
      key !== 'ArrowDown' &&
      key !== 'Home' &&
      key !== 'End'
    ) {
      return;
    }
    const tabList = event.currentTarget.closest('[role="tablist"]');
    if (!tabList) return;
    const tabs = Array.from(tabList.querySelectorAll<HTMLElement>('[role="tab"]'));
    const currentIndex = tabs.indexOf(event.currentTarget);
    if (currentIndex < 0 || tabs.length === 0) return;
    let nextIndex: number;
    if (key === 'ArrowRight') nextIndex = (currentIndex + 1) % tabs.length;
    else if (key === 'ArrowLeft') nextIndex = (currentIndex - 1 + tabs.length) % tabs.length;
    else if (key === 'Home' || key === 'ArrowUp') nextIndex = 0;
    else nextIndex = tabs.length - 1;
    event.preventDefault();
    select(nextIndex);
    tabs[nextIndex]?.focus();
  }, []);
}
