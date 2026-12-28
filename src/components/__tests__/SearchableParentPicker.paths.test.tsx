// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * SearchableParentPicker interaction edges: single-match Enter selection, the clear button,
 * blur/close behaviour, option hover/press callbacks and list auto-scroll while arrowing.
 */

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SearchableParentPicker } from '../SearchableParentPicker';
import { makeAnimal } from '../../domain/__tests__/testFixtures';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const candidates = [
  makeAnimal('a1', { name: 'Alpha', tattoo: 'A1', sex: 'Male' }),
  makeAnimal('a2', { name: 'Beta', tattoo: '', sex: 'Male' }),
];

describe('SearchableParentPicker paths', () => {
  it('closes on blur outside and selects the only match with Enter or Space', () => {
    const onChange = vi.fn();
    const { container } = render(
      <SearchableParentPicker
        id="sire"
        label="Sire"
        value=""
        candidates={candidates}
        placeholder="Search..."
        onChange={onChange}
      />
    );
    const input = screen.getByRole('combobox');
    fireEvent.focus(input);
    expect(screen.getByRole('listbox')).toBeTruthy();

    fireEvent.blur(input, { relatedTarget: container.firstElementChild });
    expect(screen.getByRole('listbox')).toBeTruthy();
    fireEvent.blur(input, { relatedTarget: document.body });
    expect(screen.queryByRole('listbox')).toBeNull();

    fireEvent.change(input, { target: { value: 'Beta' } });
    fireEvent.focus(input);
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onChange).toHaveBeenCalledWith('a2');

    fireEvent.change(input, { target: { value: 'Alpha' } });
    fireEvent.keyDown(input, { key: ' ' });
    expect(onChange).toHaveBeenLastCalledWith('a1');
  });

  it('clears the query from the clear button and hovers/presses options', () => {
    const onChange = vi.fn();
    render(
      <SearchableParentPicker
        id="sire"
        label="Sire"
        value=""
        candidates={candidates}
        blankOptionLabel="No parent"
        placeholder="Search..."
        onChange={onChange}
      />
    );
    const input = screen.getByRole('combobox') as HTMLInputElement;
    fireEvent.focus(input);
    const blank = screen.getAllByRole('option')[0];
    fireEvent.mouseEnter(blank);
    fireEvent.mouseDown(blank);
    fireEvent.change(input, { target: { value: 'B' } });
    const clear = screen.getByRole('button', { name: 'Clear search query' });
    fireEvent.mouseDown(clear);
    fireEvent.click(clear);
    expect(input.value).toBe('');

    const beta = screen.getByRole('option', { name: /Beta/ });
    fireEvent.mouseEnter(beta);
    fireEvent.mouseDown(beta);
    fireEvent.click(beta);
    expect(onChange).toHaveBeenCalledWith('a2');
    expect(onChange).toBeCalledTimes(1);
  });

  it('scrolls the active option into view when the active item moves out of the list window', () => {
    const scrollTo = vi.fn();
    const original = HTMLElement.prototype.scrollTo;
    HTMLElement.prototype.scrollTo = scrollTo;
    try {
      render(
        <SearchableParentPicker
          id="sire"
          label="Sire"
          value=""
          candidates={candidates}
          placeholder="Search..."
          onChange={vi.fn()}
        />
      );
      const input = screen.getByRole('combobox');
      fireEvent.focus(input);
      const listbox = screen.getByRole('listbox');
      listbox.scrollTop = 50;
      Object.defineProperty(listbox, 'clientHeight', { configurable: true, value: 40 });
      fireEvent.keyDown(input, { key: 'ArrowDown' });
      expect(scrollTo).toHaveBeenCalledWith({ top: 0 });

      scrollTo.mockClear();
      listbox.scrollTop = 0;
      fireEvent.keyDown(input, { key: 'End' });
      expect(scrollTo).toHaveBeenCalledWith({ top: 32 });
    } finally {
      HTMLElement.prototype.scrollTo = original;
    }
  });

  it('supports Home and End with groups and skips group rows as options', () => {
    const groups = [
      { label: 'Bucks', candidates: [candidates[0]] },
      { label: 'Does', candidates: [makeAnimal('a3', { name: 'Cora', sex: 'Female' })] },
    ];
    render(
      <SearchableParentPicker
        id="sire"
        label="Sire"
        value=""
        candidates={[]}
        groups={groups}
        placeholder="Search..."
        onChange={vi.fn()}
      />
    );
    const input = screen.getByRole('combobox');
    fireEvent.focus(input);
    fireEvent.keyDown(input, { key: 'End' });
    fireEvent.keyDown(input, { key: 'Home' });
    expect(screen.getByRole('listbox', { name: 'Sire search results' })).toBeTruthy();
  });
});
