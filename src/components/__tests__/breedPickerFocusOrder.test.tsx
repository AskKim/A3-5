// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * FOCUS-ADD-RABBIT-2: BreedPicker closes its list when focus moves to another control and keeps
 * one listbox open at a time.
 */

import { useState } from 'react';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { BreedPicker } from '../BreedPicker';

const SUGGESTIONS = ['Holland Lop', 'Mini Rex', 'Netherland Dwarf'] as const;

function TwoPickerHarness() {
  const [breed, setBreed] = useState('');
  const [variety, setVariety] = useState('');
  return (
    <div>
      <label htmlFor="other">Other</label>
      <input id="other" />
      <BreedPicker
        baseId="one"
        label="Breed"
        value={breed}
        onChange={setBreed}
        suggestions={SUGGESTIONS}
      />
      <BreedPicker
        baseId="two"
        label="Variety / Color"
        value={variety}
        onChange={setVariety}
        suggestions={SUGGESTIONS}
        idSuffix="variety"
      />
    </div>
  );
}

afterEach(cleanup);

describe('BreedPicker focus order', () => {
  it('closes the first list when focus moves to another control', () => {
    render(<TwoPickerHarness />);
    const breed = screen.getByRole('combobox', { name: 'Breed' });
    const variety = screen.getByRole('combobox', { name: 'Variety / Color' });
    const other = screen.getByLabelText('Other');

    act(() => breed.focus());
    expect(breed.getAttribute('aria-expanded')).toBe('true');
    act(() => variety.focus());
    expect(breed.getAttribute('aria-expanded')).toBe('false');
    expect(variety.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getAllByRole('listbox')).toHaveLength(1);

    act(() => other.focus());
    expect(variety.getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('keeps one listbox open at a time when another picker arrow opens', () => {
    render(<TwoPickerHarness />);
    fireEvent.click(screen.getByTestId('one-breed-toggle'));
    expect(screen.getAllByRole('listbox')).toHaveLength(1);

    fireEvent.click(screen.getByTestId('two-variety-toggle'));
    expect(screen.getAllByRole('listbox')).toHaveLength(1);
    expect(screen.getByRole('combobox', { name: 'Breed' }).getAttribute('aria-expanded')).toBe(
      'false'
    );
    expect(
      screen.getByRole('combobox', { name: 'Variety / Color' }).getAttribute('aria-expanded')
    ).toBe('true');
  });
});
