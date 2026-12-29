// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The typeable Breed picker: opens on focus, the arrow or typing, filters the
 * list, moves through the options from the keyboard and closes on select, Escape or an outside tap.
 * PART 2 — FOR AI / DEVELOPERS: Exercises the real `BreedPicker` combobox handlers, listbox states
 * and outside-pointer dismissal.
 */

import { useState } from 'react';
import { act, cleanup, createEvent, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { BreedPicker } from '../BreedPicker';

const SUGGESTIONS = ['Holland Lop', 'Mini Rex', 'Netherland Dwarf'] as const;

function Harness({
  initial = '',
  suggestions = SUGGESTIONS,
}: {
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

afterEach(cleanup);

describe('BreedPicker', () => {
  it('keeps one combobox and gives the arrow a keyboard button of its own', () => {
    const { container } = render(<Harness />);
    const input = screen.getByRole('combobox', { name: 'Breed' });
    const toggle = screen.getByRole('button', { name: 'Show Breed choices' });

    expect(within(container).getAllByRole('combobox')).toHaveLength(1);
    expect(within(container).queryByRole('button', { name: /Breed options/ })).toBeNull();
    expect(toggle.tabIndex).toBe(0);
    expect(input.getAttribute('aria-expanded')).toBe('false');

    fireEvent.focus(input);
    expect(input.getAttribute('aria-expanded')).toBe('true');
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
  });

  it('opens and closes from the input and the pointer arrow, and marks the current breed selected', () => {
    render(<Harness initial="Mini Rex" />);
    const input = screen.getByRole('combobox', { name: 'Breed' });

    expect(input.getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByRole('listbox')).toBeNull();

    fireEvent.focus(input);
    expect(input.getAttribute('aria-expanded')).toBe('true');
    expect(input.getAttribute('aria-controls')).toBe('breed-breed-listbox');
    expect(screen.getByRole('option', { name: 'Mini Rex' }).getAttribute('aria-selected')).toBe(
      'true'
    );

    fireEvent.click(input);
    expect(screen.getByRole('listbox')).toBeTruthy();

    fireEvent.click(screen.getByTestId('breed-breed-toggle'));
    expect(screen.queryByRole('listbox')).toBeNull();

    fireEvent.click(screen.getByTestId('breed-breed-toggle'));
    expect(screen.getByRole('listbox')).toBeTruthy();
  });

  it('moves through options with the arrow keys, Home and End, and picks the highlighted breed on Enter', () => {
    render(<Harness />);
    const input = screen.getByRole('combobox', { name: 'Breed' });

    fireEvent.keyDown(input, { key: 'ArrowDown' });
    expect(screen.getByRole('listbox')).toBeTruthy();
    expect(input.getAttribute('aria-activedescendant')).toBe('breed-breed-listbox-opt-0');

    fireEvent.keyDown(input, { key: 'End' });
    expect(input.getAttribute('aria-activedescendant')).toBe('breed-breed-listbox-opt-2');

    fireEvent.keyDown(input, { key: 'Home' });
    expect(input.getAttribute('aria-activedescendant')).toBe('breed-breed-listbox-opt-0');

    fireEvent.mouseEnter(screen.getByRole('option', { name: 'Mini Rex' }));
    expect(input.getAttribute('aria-activedescendant')).toBe('breed-breed-listbox-opt-1');

    fireEvent.keyDown(input, { key: 'ArrowUp' });
    expect(input.getAttribute('aria-activedescendant')).toBe('breed-breed-listbox-opt-0');

    fireEvent.mouseEnter(screen.getByRole('option', { name: 'Mini Rex' }));
    fireEvent.keyDown(input, { key: 'Enter' });

    expect(screen.getByTestId('value').textContent).toBe('Mini Rex');
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('chooses the only filtered match on Enter and prevents the form from submitting (WALK-BEHAVIOUR-1)', () => {
    render(<Harness />);
    const input = screen.getByRole('combobox', { name: 'Breed' });

    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: 'net' } });
    expect(screen.getAllByRole('option')).toHaveLength(1);

    const enter = createEvent.keyDown(input, { key: 'Enter' });
    fireEvent(input, enter);

    expect(enter.defaultPrevented).toBe(true);
    expect(screen.getByTestId('value').textContent).toBe('Netherland Dwarf');
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('chooses the exact match on Enter even when other options also match (WALK-BEHAVIOUR-1)', () => {
    render(<Harness suggestions={['New Zealand', 'New Zealand Red', 'Mini Rex']} />);
    const input = screen.getByRole('combobox', { name: 'Breed' });

    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: 'New Zealand' } });
    expect(screen.getAllByRole('option')).toHaveLength(2);

    const enter = createEvent.keyDown(input, { key: 'Enter' });
    fireEvent(input, enter);

    expect(enter.defaultPrevented).toBe(true);
    expect(screen.getByTestId('value').textContent).toBe('New Zealand');
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('keeps the form open on Enter with several matches and no highlight, and leaves an empty picker as it was (WALK-BEHAVIOUR-1)', () => {
    render(<Harness suggestions={['New Zealand', 'New Zealand Red', 'Mini Rex']} />);
    const input = screen.getByRole('combobox', { name: 'Breed' });

    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: 'New' } });
    expect(screen.getAllByRole('option')).toHaveLength(2);

    const ambiguous = createEvent.keyDown(input, { key: 'Enter' });
    fireEvent(input, ambiguous);
    expect(ambiguous.defaultPrevented).toBe(true);
    expect(screen.getByTestId('value').textContent).toBe('New');
    expect(screen.getByRole('listbox')).toBeTruthy();

    cleanup();
    render(<Harness />);
    const emptyInput = screen.getByRole('combobox', { name: 'Breed' });
    fireEvent.focus(emptyInput);
    const empty = createEvent.keyDown(emptyInput, { key: 'Enter' });
    fireEvent(emptyInput, empty);
    expect(empty.defaultPrevented).toBe(false);
    expect(screen.getByTestId('value').textContent).toBe('');
    expect(screen.getByRole('listbox')).toBeTruthy();
  });

  it('filters while typing, shows the empty state, selects an option and closes on Escape or outside tap', () => {
    render(<Harness />);
    const input = screen.getByRole('combobox', { name: 'Breed' });

    fireEvent.change(input, { target: { value: 'net' } });
    expect(screen.getAllByRole('option')).toHaveLength(1);
    fireEvent.click(screen.getByRole('option', { name: 'Netherland Dwarf' }));
    expect(screen.getByTestId('value').textContent).toBe('Netherland Dwarf');
    expect(screen.queryByRole('listbox')).toBeNull();

    fireEvent.change(input, { target: { value: 'zzz' } });
    expect(screen.getByText(/No matching breed\. Keep zzz as typed/)).toBeTruthy();
    fireEvent.keyDown(screen.getByRole('listbox'), { key: 'Escape' });
    expect(screen.queryByRole('listbox')).toBeNull();

    fireEvent.click(screen.getByTestId('breed-breed-toggle'));
    expect(screen.getByRole('listbox')).toBeTruthy();
    fireEvent.click(screen.getByTestId('breed-breed-toggle'));
    expect(screen.queryByRole('listbox')).toBeNull();

    fireEvent.focus(input);
    expect(screen.getByRole('listbox')).toBeTruthy();
    fireEvent.keyDown(input, { key: 'Escape' });
    expect(screen.queryByRole('listbox')).toBeNull();

    fireEvent.focus(input);
    expect(screen.getByRole('listbox')).toBeTruthy();
    fireEvent.pointerDown(document.body);
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('announces the match count only after typing pauses', () => {
    vi.useFakeTimers();
    try {
      const { container } = render(<Harness />);
      const input = screen.getByRole('combobox', { name: 'Breed' });
      const live = container.querySelector('[aria-live="polite"]')!;
      fireEvent.focus(input);
      fireEvent.change(input, { target: { value: 'net' } });
      expect(live.textContent).toBe('');
      act(() => {
        vi.advanceTimersByTime(399);
      });
      expect(live.textContent).toBe('');
      act(() => {
        vi.advanceTimersByTime(1);
      });
      expect(live.textContent).toBe('1 breed match');
      fireEvent.keyDown(input, { key: 'Escape' });
      expect(live.textContent).toBe('');
    } finally {
      vi.useRealTimers();
    }
  });
});
