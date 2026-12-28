// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The ARIA tab-list keyboard helper: Left/Right move and wrap, Home/Up and
 * End/Down jump to the ends, focus follows selection, and keys or elements that are not tabs are
 * left alone.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Direct coverage for `useTabListKeyboard`: the handler ignores unrelated keys, bails out when the
 * event target has no tablist or is not one of its tabs, and otherwise prevents default, selects
 * the next index and focuses that tab.
 */

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useTabListKeyboard } from '../useTabListKeyboard';

function Tabs({ onSelect }: { onSelect?: (index: number) => void }) {
  const handleKeyDown = useTabListKeyboard();
  const [selected, setSelected] = useState(0);
  const labels = ['One', 'Two', 'Three'];
  return (
    <div role="tablist" aria-label="Screens">
      {labels.map((label, index) => (
        <button
          key={label}
          type="button"
          role="tab"
          aria-selected={selected === index}
          onKeyDown={(event) =>
            handleKeyDown(event, (next) => {
              setSelected(next);
              onSelect?.(next);
            })
          }
        >
          {label}
        </button>
      ))}
    </div>
  );
}

afterEach(() => {
  cleanup();
});

describe('useTabListKeyboard', () => {
  it('moves selection and focus with ArrowRight and ArrowLeft, wrapping at both ends', () => {
    const onSelect = vi.fn();
    render(<Tabs onSelect={onSelect} />);
    const one = screen.getByRole('tab', { name: 'One' });
    const two = screen.getByRole('tab', { name: 'Two' });
    const three = screen.getByRole('tab', { name: 'Three' });
    one.focus();

    expect(fireEvent.keyDown(one, { key: 'ArrowRight' })).toBe(false);
    expect(two.getAttribute('aria-selected')).toBe('true');
    expect(document.activeElement).toBe(two);

    fireEvent.keyDown(two, { key: 'ArrowLeft' });
    expect(one.getAttribute('aria-selected')).toBe('true');
    expect(document.activeElement).toBe(one);

    one.focus();
    fireEvent.keyDown(one, { key: 'ArrowLeft' });
    expect(three.getAttribute('aria-selected')).toBe('true');
    expect(document.activeElement).toBe(three);

    fireEvent.keyDown(three, { key: 'ArrowRight' });
    expect(one.getAttribute('aria-selected')).toBe('true');
    expect(onSelect.mock.calls.map((call) => call[0])).toEqual([1, 0, 2, 0]);
  });

  it('jumps to the first tab on Home and ArrowUp and to the last on End and ArrowDown', () => {
    render(<Tabs />);
    const one = screen.getByRole('tab', { name: 'One' });
    const three = screen.getByRole('tab', { name: 'Three' });
    three.focus();

    fireEvent.keyDown(three, { key: 'Home' });
    expect(one.getAttribute('aria-selected')).toBe('true');
    expect(document.activeElement).toBe(one);

    fireEvent.keyDown(one, { key: 'End' });
    expect(three.getAttribute('aria-selected')).toBe('true');
    expect(document.activeElement).toBe(three);

    fireEvent.keyDown(three, { key: 'ArrowUp' });
    expect(one.getAttribute('aria-selected')).toBe('true');

    fireEvent.keyDown(one, { key: 'ArrowDown' });
    expect(three.getAttribute('aria-selected')).toBe('true');
  });

  it('ignores a key that is not a tab-list navigation key', () => {
    const onSelect = vi.fn();
    render(<Tabs onSelect={onSelect} />);
    const one = screen.getByRole('tab', { name: 'One' });

    expect(fireEvent.keyDown(one, { key: 'a' })).toBe(true);
    expect(fireEvent.keyDown(one, { key: ' ' })).toBe(true);
    expect(onSelect).not.toHaveBeenCalled();
    expect(one.getAttribute('aria-selected')).toBe('true');
  });

  it('does nothing when the target is not inside a tablist or is not a tab of that list', () => {
    const onSelect = vi.fn();
    function Loose() {
      const handleKeyDown = useTabListKeyboard();
      return (
        <>
          <button
            type="button"
            role="tab"
            onKeyDown={(event) => handleKeyDown(event, onSelect)}
          >
            Loose
          </button>
          <div role="tablist">
            <span data-testid="header" onKeyDown={(event) => handleKeyDown(event, onSelect)}>
              Header
            </span>
          </div>
        </>
      );
    }
    render(<Loose />);

    expect(
      fireEvent.keyDown(screen.getByRole('tab', { name: 'Loose' }), { key: 'ArrowRight' })
    ).toBe(true);
    expect(fireEvent.keyDown(screen.getByTestId('header'), { key: 'End' })).toBe(true);
    expect(onSelect).not.toHaveBeenCalled();
  });
});
