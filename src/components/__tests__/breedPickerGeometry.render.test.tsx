// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Tests for the Breed picker's list placement: it opens upward when there is
 * no room below, respects the published keyboard inset and a dialog footer, and moves back below
 * when the window changes.
 * PART 2 — FOR AI / DEVELOPERS: Exercises `BreedPicker`'s placement measurement, visible band and
 * resize schedule with measured rectangles.
 */

import { useState } from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BreedPicker } from '../BreedPicker';

const SUGGESTIONS = ['Holland Lop', 'Mini Rex', 'Netherland Dwarf'] as const;

function Harness({ inDialog = false }: { inDialog?: boolean }) {
  const [value, setValue] = useState('');
  const picker = (
    <BreedPicker
      baseId="breed"
      label="Breed"
      value={value}
      onChange={setValue}
      suggestions={SUGGESTIONS}
    />
  );
  return (
    <div>
      {inDialog ? (
        <div role="dialog" aria-label="Editor">
          {picker}
          <div data-dialog-footer="" />
        </div>
      ) : (
        picker
      )}
      <output data-testid="value">{value}</output>
    </div>
  );
}

function rect(top: number, bottom: number, left = 0, right = 200): DOMRect {
  return {
    x: left,
    y: top,
    top,
    bottom,
    left,
    right,
    width: right - left,
    height: bottom - top,
    toJSON: () => ({}),
  } as DOMRect;
}

beforeEach(() => {
  Object.defineProperty(window, 'innerHeight', { configurable: true, writable: true, value: 400 });
  Object.defineProperty(window, 'innerWidth', { configurable: true, writable: true, value: 390 });
  document.documentElement.style.removeProperty('--kb-inset');
  document.documentElement.style.removeProperty('--kb-offset-top');
  delete document.documentElement.dataset.kbOpen;
});

afterEach(() => {
  cleanup();
  delete document.documentElement.dataset.kbOpen;
});

describe('BreedPicker list placement', () => {
  it('opens upward when there is more room above than below and back below after a resize', async () => {
    render(<Harness />);
    const input = screen.getByRole('combobox', { name: 'Breed' });
    const field = input.parentElement as HTMLElement;
    const fieldRect = vi
      .fn<() => DOMRect>()
      .mockReturnValue(rect(320, 360))
      .mockReturnValueOnce(rect(320, 360));
    field.getBoundingClientRect = fieldRect;
    let current = rect(320, 360);
    field.getBoundingClientRect = () => current;

    fireEvent.click(screen.getByTestId('breed-breed-toggle'));
    expect(screen.getByRole('listbox').getAttribute('data-placement')).toBe('top');

    current = rect(40, 80);
    fireEvent(window, new Event('resize'));
    await waitFor(() =>
      expect(screen.getByRole('listbox').getAttribute('data-placement')).toBe('bottom')
    );
  });

  it('treats the published keyboard inset as the visible band bottom', () => {
    render(<Harness />);
    const input = screen.getByRole('combobox', { name: 'Breed' });
    const field = input.parentElement as HTMLElement;
    field.getBoundingClientRect = () => rect(120, 160);
    document.documentElement.dataset.kbOpen = 'true';
    document.documentElement.style.setProperty('--kb-inset', '260px');
    document.documentElement.style.setProperty('--kb-offset-top', '0px');

    fireEvent.click(screen.getByTestId('breed-breed-toggle'));
    expect(screen.getByRole('listbox').getAttribute('data-placement')).toBe('top');
  });

  it('caps the list above a dialog footer', () => {
    render(<Harness inDialog />);
    const input = screen.getByRole('combobox', { name: 'Breed' });
    const field = input.parentElement as HTMLElement;
    field.getBoundingClientRect = () => rect(100, 140);
    const footer = document.querySelector('[data-dialog-footer]') as HTMLElement;
    footer.getBoundingClientRect = () => rect(150, 190);

    fireEvent.click(screen.getByTestId('breed-breed-toggle'));
    expect(screen.getByRole('listbox').getAttribute('data-placement')).toBe('top');
  });

  it('uses the nearest scroll container as part of the visible band', () => {
    render(
      <div data-testid="scroller" style={{ overflowY: 'auto' }}>
        <Harness />
      </div>
    );
    const scroller = screen.getByTestId('scroller');
    scroller.getBoundingClientRect = () => rect(0, 200);
    Object.defineProperty(scroller, 'clientHeight', { configurable: true, value: 200 });
    Object.defineProperty(scroller, 'scrollHeight', { configurable: true, value: 600 });
    const input = screen.getByRole('combobox', { name: 'Breed' });
    const field = input.parentElement as HTMLElement;
    field.getBoundingClientRect = () => rect(150, 190);

    fireEvent.click(screen.getByTestId('breed-breed-toggle'));
    expect(screen.getByRole('listbox').getAttribute('data-placement')).toBe('top');
  });

  it('closes on blur when focus moves outside the picker', () => {
    render(
      <>
        <Harness />
        <button type="button">outside</button>
      </>
    );
    const input = screen.getByRole('combobox', { name: 'Breed' });
    fireEvent.focus(input);
    expect(screen.getByRole('listbox')).toBeTruthy();
    fireEvent.blur(input, { relatedTarget: screen.getByRole('button', { name: 'outside' }) });
    expect(screen.queryByRole('listbox')).toBeNull();

    fireEvent.focus(input);
    const option = screen.getByRole('option', { name: 'Mini Rex' });
    fireEvent.blur(input, { relatedTarget: option });
    expect(screen.getByRole('listbox')).toBeTruthy();
  });
});
