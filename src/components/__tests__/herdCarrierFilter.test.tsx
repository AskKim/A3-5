// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Durable coverage for the extracted carrier finder: the mode select, the trait search, the match
 * count that only appears once a filter is live, and the one-click clear.
 */
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { HerdCarrierFilter } from '../herd/HerdCarrierFilter';
import { makeAnimal } from '../../domain/__tests__/testFixtures';

function renderStrip(
  overrides: Partial<{
    carrierFilterMode: 'all' | 'any_risk' | 'cleared';
    carrierTraitQuery: string;
    filteredAnimals: ReturnType<typeof makeAnimal>[];
  }> = {}
) {
  const setCarrierFilterMode = vi.fn();
  const setCarrierTraitQuery = vi.fn();
  render(
    <HerdCarrierFilter
      carrierFilterMode={overrides.carrierFilterMode ?? 'all'}
      setCarrierFilterMode={setCarrierFilterMode}
      carrierTraitQuery={overrides.carrierTraitQuery ?? ''}
      setCarrierTraitQuery={setCarrierTraitQuery}
      carrierSuggestions={['Dilute', 'ww', 'cc']}
      filteredAnimals={
        overrides.filteredAnimals ?? [makeAnimal('a-1', { name: 'Willow' }), makeAnimal('a-2', { name: 'Cedar' })]
      }
    />
  );
  return { setCarrierFilterMode, setCarrierTraitQuery };
}

afterEach(() => cleanup());

describe('HerdCarrierFilter', () => {
  it('offers every disclosure mode and passes the chosen one back', () => {
    const spy = renderStrip();
    const select = screen.getByLabelText('Carrier disclosure filter mode') as HTMLSelectElement;
    expect(select.value).toBe('all');
    expect(select.options).toHaveLength(6);
    fireEvent.change(select, { target: { value: 'cleared' } });
    expect(spy.setCarrierFilterMode).toHaveBeenCalledWith('cleared');
  });

  it('passes the trait query back and lists trait suggestions', () => {
    const spy = renderStrip();
    fireEvent.change(screen.getByLabelText('Filter by carrier trait'), { target: { value: 'Dilute' } });
    expect(spy.setCarrierTraitQuery).toHaveBeenCalledWith('Dilute');
    const options = Array.from(document.querySelectorAll('#herd-carrier-trait-list option')).map(
      (o) => (o as HTMLOptionElement).value
    );
    expect(options).toEqual(['Dilute', 'ww', 'cc']);
  });

  it('hides the match count while no filter is live', () => {
    renderStrip();
    expect(screen.queryByText(/matching/)).toBeNull();
    expect(screen.queryByRole('button', { name: /Clear Filter/ })).toBeNull();
  });

  it('shows the match count for an active mode and clears both filters', () => {
    const spy = renderStrip({ carrierFilterMode: 'any_risk' });
    expect(screen.getByText('2 matching')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Clear Filter/ }));
    expect(spy.setCarrierFilterMode).toHaveBeenCalledWith('all');
    expect(spy.setCarrierTraitQuery).toHaveBeenCalledWith('');
  });

  it('treats a whitespace-only trait query as no filter', () => {
    renderStrip({ carrierTraitQuery: '   ' });
    expect(screen.queryByText(/matching/)).toBeNull();
  });
});
