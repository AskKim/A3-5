/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
// @vitest-environment jsdom

import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useSpeciesReset } from '../useSpeciesReset';

describe('useSpeciesReset', () => {
  it('runs the reset on mount, as the copied effects it replaced did', () => {
    const reset = vi.fn();

    renderHook(() => useSpeciesReset('Cattle', reset));

    expect(reset).toHaveBeenCalledTimes(1);
  });

  it('runs the reset again only when the species changes', () => {
    const reset = vi.fn();
    const { rerender } = renderHook(({ species }) => useSpeciesReset(species, reset), {
      initialProps: { species: 'Cattle' },
    });
    expect(reset).toHaveBeenCalledTimes(1);

    rerender({ species: 'Cattle' });
    expect(reset).toHaveBeenCalledTimes(1);

    rerender({ species: 'Sheep' });
    expect(reset).toHaveBeenCalledTimes(2);
  });

  it('calls the callback from the current render, so an inline reset needs no dependency entry', () => {
    const calls: string[] = [];
    const { rerender } = renderHook(
      ({ species, label }) =>
        useSpeciesReset(species, () => {
          calls.push(label);
        }),
      { initialProps: { species: 'Cattle', label: 'first' } }
    );
    expect(calls).toEqual(['first']);

    rerender({ species: 'Cattle', label: 'second' });
    expect(calls).toEqual(['first']);

    rerender({ species: 'Sheep', label: 'second' });
    expect(calls).toEqual(['first', 'second']);
  });
});
