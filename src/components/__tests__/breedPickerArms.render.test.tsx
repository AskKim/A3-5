// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Behaviour coverage for the BreedPicker arms behind COVERAGE-WEAK-COMPONENTS-4: an empty list,
 * clearing the filter, keyboard and pointer handling, keyboard-inset placement and the list
 * re-measuring when the viewport changes.
 */

import { useState } from 'react';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { BreedPicker } from '../BreedPicker';

const SUGGESTIONS = ['Holland Lop', 'Mini Rex', 'Netherland Dwarf'] as const;

function Harness({ initial = '', suggestions = SUGGESTIONS }: {
  initial?: string;
  suggestions?: readonly string[];
}) {
  const [value, setValue] = useState(initial);
  return (
    <div>
      <BreedPicker
        baseId="breed"
        label="Breed"
        value={value}
        onChange={setValue}
        suggestions={suggestions}
      />
      <output data-testid="value">{value}</output>
    </div>
  );
}

function box(top: number, bottom: number): DOMRect {
  return {
    top,
    bottom,
    height: bottom - top,
    left: 0,
    right: 300,
    width: 300,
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

describe('BreedPicker arms', () => {
  it('shows the empty sentence for no suggestions, restores all on clear and ignores Enter with no highlight', () => {
    const onChange = vi.fn();
    render(
      <BreedPicker
        baseId="empty"
        label="Breed"
        value="Rex"
        onChange={onChange}
        suggestions={[]}
      />
    );
    const emptyInput = screen.getByRole('combobox', { name: 'Breed' });
    fireEvent.focus(emptyInput);
    expect(screen.getByText(/No matching breed\. Keep Rex as typed/)).toBeTruthy();
    expect(screen.queryAllByRole('option')).toHaveLength(0);

    cleanup();
    render(<Harness />);
    const input = screen.getByRole('combobox', { name: 'Breed' });
    fireEvent.change(input, { target: { value: 'net' } });
    expect(screen.getAllByRole('option')).toHaveLength(1);
    fireEvent.change(input, { target: { value: '' } });
    expect(screen.getAllByRole('option')).toHaveLength(3);

    fireEvent.keyDown(input, { key: 'Enter' });
    expect(screen.getByTestId('value').textContent).toBe('');
    expect(screen.getByRole('listbox')).toBeTruthy();

    fireEvent.click(input);
    fireEvent.pointerDown(input);
    expect(screen.getByRole('listbox')).toBeTruthy();
  });

  it('opens upward when the keyboard inset or footer leaves no room below the field', () => {
    const observerListeners = new Map<string, EventListener[]>();
    const visualViewport = {
      height: 800,
      offsetTop: 0,
      addEventListener: vi.fn((type: string, listener: EventListener) => {
        observerListeners.set(type, [...(observerListeners.get(type) ?? []), listener]);
      }),
      removeEventListener: vi.fn(),
    };
    Object.defineProperty(window, 'visualViewport', {
      configurable: true,
      value: visualViewport,
    });
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: 800 });

    const view = render(
      <div role="dialog" aria-label="Editor">
        <div data-dialog-footer="" />
        <Harness />
      </div>
    );
    document.documentElement.style.setProperty('--kb-inset', '200px');
    try {
      const input = screen.getByRole('combobox', { name: 'Breed' });
      const field = input.parentElement as HTMLElement;
      const footer = view.container.querySelector('[data-dialog-footer]') as HTMLElement;
      Object.defineProperty(field, 'getBoundingClientRect', {
        configurable: true,
        value: () => box(700, 744),
      });
      Object.defineProperty(footer, 'getBoundingClientRect', {
        configurable: true,
        value: () => box(760, 800),
      });

      fireEvent.focus(input);

      const listbox = screen.getByRole('listbox');
      expect(listbox.getAttribute('data-placement')).toBe('top');
      expect(Number.parseFloat((listbox as HTMLElement).style.maxHeight)).toBeGreaterThan(0);
      expect(Number.parseFloat((listbox as HTMLElement).style.maxHeight)).toBeLessThanOrEqual(222);
    } finally {
      document.documentElement.style.removeProperty('--kb-inset');
    }
  });

  it('ignores stale visual viewport numbers after the keyboard closes and keeps the list anchored below its field (VARIETY-LIST-KEYBOARD-JUMP-1)', () => {
    const viewport = {
      height: 504,
      offsetTop: 0,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    };
    Object.defineProperty(window, 'visualViewport', { configurable: true, value: viewport });
    const originalInnerHeight = window.innerHeight;
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: 844 });
    try {
      const view = render(
        <div role="dialog" aria-label="Editor">
          <div data-testid="scroller" style={{ overflowY: 'auto' }}>
            <Harness />
          </div>
          <div data-dialog-footer="" />
        </div>
      );
      const input = screen.getByRole('combobox', { name: 'Breed' });
      const field = input.parentElement as HTMLElement;
      const scroller = screen.getByTestId('scroller');
      const footer = view.container.querySelector('[data-dialog-footer]') as HTMLElement;
      Object.defineProperty(field, 'getBoundingClientRect', {
        configurable: true,
        value: () => box(300, 342),
      });
      Object.defineProperty(scroller, 'getBoundingClientRect', {
        configurable: true,
        value: () => box(100, 700),
      });
      Object.defineProperty(footer, 'getBoundingClientRect', {
        configurable: true,
        value: () => box(700, 740),
      });

      fireEvent.focus(input);
      const listbox = screen.getByRole('listbox');
      expect(listbox.getAttribute('data-placement')).toBe('bottom');
      expect(listbox.style.maxHeight).toBe('222px');
      expect(listbox.className).toContain('top-full');
    } finally {
      Reflect.deleteProperty(window, 'visualViewport');
      Object.defineProperty(window, 'innerHeight', {
        configurable: true,
        value: originalInnerHeight,
      });
    }
  });

  it('re-measures on resize and scroll, and tolerates an engine that refuses scrollIntoView', () => {
    let resizeCallback: ResizeObserverCallback | null = null;
    class MockResizeObserver {
      constructor(callback: ResizeObserverCallback) {
        resizeCallback = callback;
      }
      observe() {}
      unobserve() {}
      disconnect() {}
    }
    vi.stubGlobal('ResizeObserver', MockResizeObserver);
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
      callback(0);
      return 0;
    });
    vi.stubGlobal('cancelAnimationFrame', () => undefined);
    const scrollSpy = vi.fn(() => {
      throw new Error('scrollIntoView rejects options here');
    });
    const hadScrollIntoView = Object.prototype.hasOwnProperty.call(
      HTMLElement.prototype,
      'scrollIntoView'
    );
    Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', {
      configurable: true,
      value: scrollSpy,
    });
    try {
      render(
        <div data-testid="scroller" style={{ overflowY: 'auto' }}>
          <Harness />
        </div>
      );
      const input = screen.getByRole('combobox', { name: 'Breed' });
      const field = input.parentElement as HTMLElement;
      const scroller = screen.getByTestId('scroller');
      Object.defineProperty(scroller, 'getBoundingClientRect', {
        configurable: true,
        value: () => box(0, 800),
      });
      Object.defineProperty(field, 'getBoundingClientRect', {
        configurable: true,
        value: () => box(100, 144),
      });

      fireEvent.focus(input);
      expect(screen.getByRole('listbox').getAttribute('data-placement')).toBe('bottom');

      Object.defineProperty(field, 'getBoundingClientRect', {
        configurable: true,
        value: () => box(700, 744),
      });
      act(() => resizeCallback?.([], {} as ResizeObserver));
      expect(screen.getByRole('listbox').getAttribute('data-placement')).toBe('top');
      expect(scrollSpy).toHaveBeenCalled();
      fireEvent.scroll(scroller);
      expect(screen.getByRole('listbox').getAttribute('data-placement')).toBe('top');
    } finally {
      if (hadScrollIntoView) {
        Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', {
          configurable: true,
          value: undefined,
        });
      } else {
        Reflect.deleteProperty(HTMLElement.prototype, 'scrollIntoView');
      }
    }
  });
});
