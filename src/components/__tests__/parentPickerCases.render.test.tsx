// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The shared parent picker names a parent whose id is missing or of the wrong
 * sex, and keeps the archived parent selection it had before.
 * PART 2 — FOR AI / DEVELOPERS: Exercises the labels of `ParentPicker` exported from
 * `SearchableParentPicker.tsx`, the picker the animal editor and the breeding logger both use.
 */

import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ParentPicker, SearchableParentPicker } from '../SearchableParentPicker';
import { makeAnimal } from '../../domain/__tests__/testFixtures';

afterEach(cleanup);

describe('ParentPicker select cases', () => {
  it('names an unlisted sire id and a sex-mismatch dam, and keeps the archived option', () => {
    const archivedDam = makeAnimal('a-archived', {
      name: 'Hazel',
      tattoo: 'HZ1',
      sex: 'Female',
      status: 'Archived',
    });
    const wrongSexDam = makeAnimal('a-buck', { name: 'Atlas', sex: 'Male' });

    const { rerender } = render(
      <ParentPicker
        id="sire"
        label="Sire"
        value="missing-id-1234"
        candidates={[]}
        includeArchivedParents={false}
        placeholder="Search Bucks (incl. archived)..."
        emptyOptionLabel="Select a Buck…"
        missingIdLabel="Sire"
        showBlankTattooParens
        onChange={vi.fn()}
      />
    );
    expect(screen.getByRole('combobox', { name: 'Search Sire' })).toBeTruthy();
    expect(
      screen.getByText(
        '[Unlisted / Missing Sire ID: missing- — select Unknown to unlink]'
      )
    ).toBeTruthy();

    rerender(
      <ParentPicker
        id="dam"
        label="Dam"
        value={wrongSexDam.id}
        candidates={[]}
        includeArchivedParents={false}
        placeholder="Search Does (incl. archived)..."
        emptyOptionLabel="Select a Doe…"
        archivedSelection={archivedDam}
        currentParent={wrongSexDam}
        missingIdLabel="Dam"
        showBlankTattooParens
        onChange={vi.fn()}
      />
    );
    expect(
      screen.getByText('[Sex Mismatch: Atlas (Male) — unlink or change parent sex]')
    ).toBeTruthy();

    rerender(
      <ParentPicker
        id="dam"
        label="Dam"
        value={archivedDam.id}
        candidates={[]}
        includeArchivedParents={false}
        placeholder="Search Does (incl. archived)..."
        emptyOptionLabel="Select a Doe…"
        archivedSelection={archivedDam}
        missingIdLabel="Dam"
        showBlankTattooParens
        onChange={vi.fn()}
      />
    );
    expect(screen.getByText('Hazel (HZ1)')).toBeTruthy();
    expect(screen.getByText('Archived')).toBeTruthy();
  });
});

describe('SearchableParentPicker tab stop', () => {
  it('keeps option buttons out of the Tab order and picks with Space', () => {
    const onChange = vi.fn();
    const candidates = [
      makeAnimal('a1', { name: 'Alpha', tattoo: 'A1', sex: 'Male' }),
      makeAnimal('a2', { name: 'Beta', tattoo: 'B2', sex: 'Male' }),
    ];
    render(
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
    expect(input.tabIndex).toBe(0);
    fireEvent.focus(input);
    const listbox = screen.getByRole('listbox', { name: 'Sire search results' });
    // A scrollable results list is a Tab stop in Chromium unless it is told not to be.
    expect(listbox.getAttribute('tabindex')).toBe('-1');
    const options = screen.getAllByRole('option');
    expect(options.length).toBeGreaterThan(0);
    for (const option of options) {
      expect((option as HTMLButtonElement).tabIndex).toBe(-1);
    }
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    expect(input.getAttribute('aria-activedescendant')).toBe(options[1].id);
    fireEvent.keyDown(input, { key: 'ArrowUp' });
    expect(input.getAttribute('aria-activedescendant')).toBe(options[0].id);
    fireEvent.keyDown(input, { key: ' ' });
    expect(onChange).toHaveBeenCalledWith(candidates[0].id);

    fireEvent.keyDown(input, { key: 'ArrowDown' });
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onChange).toHaveBeenLastCalledWith(candidates[1].id);
  });

  it('announces the match count only after typing pauses', () => {
    vi.useFakeTimers();
    try {
      const candidates = [
        makeAnimal('a1', { name: 'Alpha', tattoo: 'A1', sex: 'Male' }),
        makeAnimal('a2', { name: 'Beta', tattoo: 'B2', sex: 'Male' }),
      ];
      const { container } = render(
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
      const live = container.querySelector('[aria-live="polite"]')!;
      fireEvent.focus(input);
      fireEvent.change(input, { target: { value: 'Alpha' } });
      expect(live.textContent).toBe('');
      act(() => {
        vi.advanceTimersByTime(399);
      });
      expect(live.textContent).toBe('');
      act(() => {
        vi.advanceTimersByTime(1);
      });
      expect(live.textContent).toBe('1 Sire match');
    } finally {
      vi.useRealTimers();
    }
  });
});
