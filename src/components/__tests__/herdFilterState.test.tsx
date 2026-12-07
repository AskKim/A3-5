// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The herd list's filter, sort and bulk-selection state now lives in `useHerdFilterState`, so the
 * hook owns the defaults and the setters the screen used to get from separate `useState` calls.
 */

import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { useHerdFilterState } from '../herd/useHerdFilterState';

describe('useHerdFilterState', () => {
  it('starts on the default tab passed by the screen, scoped to Active', () => {
    const { result } = renderHook(() => useHerdFilterState('Male'));
    expect(result.current.filterKey).toBe('Male');
    expect(result.current.statusFilter).toBe('Active');
    expect(result.current.query).toBe('');
    expect(result.current.sortBy).toBe('default');
    expect(result.current.carrierFilterMode).toBe('all');
    expect(result.current.carrierTraitQuery).toBe('');
    expect(result.current.checkedIds).toEqual([]);
    expect(result.current.confirmBatchDelete).toBe(false);
  });

  it('opens on all when the workspace is not sample-only', () => {
    const { result } = renderHook(() => useHerdFilterState('all'));
    expect(result.current.filterKey).toBe('all');
  });

  it('moves one concern at a time and leaves the others alone', () => {
    const { result } = renderHook(() => useHerdFilterState('all'));

    act(() => result.current.setQuery('willow'));
    expect(result.current.query).toBe('willow');
    expect(result.current.filterKey).toBe('all');

    act(() => result.current.setStatusFilter('Archived'));
    expect(result.current.statusFilter).toBe('Archived');
    expect(result.current.filterKey).toBe('all');

    act(() => result.current.setFilterKey('ForSale'));
    expect(result.current.filterKey).toBe('ForSale');
    expect(result.current.query).toBe('willow');

    act(() => result.current.setSortBy('name'));
    expect(result.current.sortBy).toBe('name');
    expect(result.current.filterKey).toBe('ForSale');

    act(() => result.current.setCarrierFilterMode('confirmed'));
    expect(result.current.carrierFilterMode).toBe('confirmed');
    expect(result.current.sortBy).toBe('name');
  });

  it('accepts an updater for the bulk selection and the confirm flag', () => {
    const { result } = renderHook(() => useHerdFilterState('all'));

    act(() => result.current.setCheckedIds(['a-doe']));
    act(() => result.current.setCheckedIds((prev) => [...prev, 'a-buck']));
    expect(result.current.checkedIds).toEqual(['a-doe', 'a-buck']);

    act(() => result.current.setCheckedIds((prev) => prev.filter((id) => id !== 'a-doe')));
    expect(result.current.checkedIds).toEqual(['a-buck']);

    act(() => result.current.setConfirmBatchDelete(true));
    expect(result.current.confirmBatchDelete).toBe(true);
  });

  it('keeps its setters stable across renders', () => {
    const { result, rerender } = renderHook(() => useHerdFilterState('all'));
    const first = result.current.setCheckedIds;
    rerender();
    expect(result.current.setCheckedIds).toBe(first);
  });
});
