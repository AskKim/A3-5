// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * BreedPicker placement and pointer-chrome paths: a short list inside a
 * scrollable dialog nudges the scroller and returns it to the field, pointer
 * defaults on the arrow and options are suppressed, and the resize observers
 * watch the field, scroller and dialog footer.
 */

import { useState } from 'react';
import { cleanup, createEvent, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { BreedPicker } from '../BreedPicker';

const SUGGESTIONS = ['Holland Lop', 'Mini Rex', 'Netherland Dwarf'] as const;

function Harness() {
  const [value, setValue] = useState('');
  return (
    <BreedPicker
      baseId="breed-paths"
      label="Breed"
      value={value}
      onChange={setValue}
      suggestions={SUGGESTIONS}
    />
  );
}

function domRect(top: number, bottom: number): DOMRect {
  return {
    top,
    bottom,
    height: bottom - top,
    left: 0,
    right: 0,
    width: 0,
    x: 0,
    y: top,
    toJSON: () => ({}),
  } as DOMRect;
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('BreedPicker paths', () => {
  it('suppresses pointer defaults on the arrow and options', () => {
    render(<Harness />);
    const input = screen.getByRole('combobox', { name: 'Breed' });
    const toggle = screen.getByTestId('breed-paths-breed-toggle');

    const toggleDown = createEvent.mouseDown(toggle);
    fireEvent(toggle, toggleDown);
    expect(toggleDown.defaultPrevented).toBe(true);
    const togglePointerDown = createEvent.pointerDown(toggle);
    fireEvent(toggle, togglePointerDown);
    expect(togglePointerDown.defaultPrevented).toBe(true);

    fireEvent.click(toggle);
    fireEvent.keyDown(screen.getByRole('listbox'), { key: 'a' });
    expect(screen.getByRole('listbox')).toBeTruthy();
    const option = screen.getByRole('option', { name: 'Mini Rex' });
    const optionMouseDown = createEvent.mouseDown(option);
    fireEvent(option, optionMouseDown);
    expect(optionMouseDown.defaultPrevented).toBe(true);

    const optionPointerDown = createEvent.pointerDown(option);
    fireEvent(option, optionPointerDown);
    expect(optionPointerDown.defaultPrevented).toBe(true);

    expect(screen.getByRole('listbox')).toBeTruthy();
    expect(input.getAttribute('aria-expanded')).toBe('true');
  });

  it('scrolls a low list up inside its scroll parent and measures the dialog footer', () => {
    const observed: Element[] = [];
    class FakeResizeObserver {
      observe(target: Element) {
        observed.push(target);
      }
      unobserve() {}
      disconnect() {}
    }
    vi.stubGlobal('ResizeObserver', FakeResizeObserver);

    const { container } = render(
      <div role="dialog">
        <div data-testid="scroller" style={{ overflowY: 'auto' }}>
          <Harness />
        </div>
        <div data-testid="footer" data-dialog-footer="" />
      </div>
    );
    const scroller = screen.getByTestId('scroller');
    const footer = screen.getByTestId('footer');
    const field = container.querySelector('#breed-paths-breed')?.parentElement as HTMLElement;

    Object.defineProperty(scroller, 'scrollHeight', { configurable: true, value: 300 });
    Object.defineProperty(scroller, 'clientHeight', { configurable: true, value: 200 });
    scroller.scrollTop = 0;
    vi.spyOn(scroller, 'getBoundingClientRect').mockImplementation(() => domRect(0, 200));
    vi.spyOn(footer, 'getBoundingClientRect').mockImplementation(() => domRect(205, 240));
    vi.spyOn(field, 'getBoundingClientRect').mockImplementation(() => {
      const top = 100 - scroller.scrollTop;
      return domRect(top, top + 30);
    });

    const toggle = screen.getByTestId('breed-paths-breed-toggle');
    fireEvent.click(toggle);

    expect(screen.getByRole('listbox')).toBeTruthy();
    expect(scroller.scrollTop).toBe(0);
    expect(observed).toContain(field);
    expect(observed).toContain(scroller);
    expect(observed).toContain(footer);
  });
});
