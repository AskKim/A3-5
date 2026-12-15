/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The herd screen's filter, sort and bulk-selection state in one place — the
 * search box, the status scope (Active or Archived), the filter tab, the sort order, the carrier
 * filters and the ticked animals.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * IMP-526. One action-typed reducer for the seven pieces of list state that were separate
 * `useState` calls in `HerdScreen`, with the same names, the same initial values and memoised
 * setters that accept a plain value or an updater — the pattern `useAnimalEditorForm` uses.
 */

import { useMemo, useReducer } from 'react';
import { HerdCarrierFilterMode } from '../../domain/carrierGenetics';

/**
 * Which records the herd list is scoped to; the category tabs filter inside it.
 * `Active` is the working herd, `Cull` is the animals waiting to be sold or finished, and
 * `Archived` keeps retired, sold, deceased and pedigree-only records.
 */
export type HerdStatusFilter = 'Active' | 'Cull' | 'Archived';

/**
 * The category tab: `all` means every type within the chosen status, so a click on the pressed
 * category clears back to it.
 */
export type HerdFilterTab =
  | 'all'
  | 'Male'
  | 'Female'
  | 'Kit'
  | 'Junior'
  | 'Adult'
  | 'ForSale'
  | 'Sample'
  | 'Withdrawal'
  | 'NeedsAttention'
  | 'NeedsFix'
  | 'Conflicts';

export type HerdSortOption =
  | 'default'
  | 'conflicts_first'
  | 'withdrawal_soonest'
  | 'name'
  | 'tattoo'
  | 'newest_dob'
  | 'breed';

export interface HerdFilterState {
  query: string;
  statusFilter: HerdStatusFilter;
  filterKey: HerdFilterTab;
  sortBy: HerdSortOption;
  carrierFilterMode: HerdCarrierFilterMode;
  carrierTraitQuery: string;
  checkedIds: string[];
  confirmBatchDelete: boolean;
}

type Setter<T> = (value: T | ((prev: T) => T)) => void;

export type HerdFilterSetters = {
  setQuery: Setter<string>;
  setStatusFilter: Setter<HerdStatusFilter>;
  setFilterKey: Setter<HerdFilterTab>;
  setSortBy: Setter<HerdSortOption>;
  setCarrierFilterMode: Setter<HerdCarrierFilterMode>;
  setCarrierTraitQuery: Setter<string>;
  setCheckedIds: Setter<string[]>;
  setConfirmBatchDelete: Setter<boolean>;
};

export type HerdFilterAction =
  | { type: 'query'; value: string | ((prev: string) => string) }
  | {
      type: 'statusFilter';
      value: HerdStatusFilter | ((prev: HerdStatusFilter) => HerdStatusFilter);
    }
  | { type: 'filterKey'; value: HerdFilterTab | ((prev: HerdFilterTab) => HerdFilterTab) }
  | { type: 'sortBy'; value: HerdSortOption | ((prev: HerdSortOption) => HerdSortOption) }
  | {
      type: 'carrierFilterMode';
      value: HerdCarrierFilterMode | ((prev: HerdCarrierFilterMode) => HerdCarrierFilterMode);
    }
  | { type: 'carrierTraitQuery'; value: string | ((prev: string) => string) }
  | { type: 'checkedIds'; value: string[] | ((prev: string[]) => string[]) }
  | { type: 'confirmBatchDelete'; value: boolean | ((prev: boolean) => boolean) };

function resolve<T>(prev: T, value: T | ((p: T) => T)): T {
  return typeof value === 'function' ? (value as (p: T) => T)(prev) : value;
}

function herdFilterReducer(state: HerdFilterState, action: HerdFilterAction): HerdFilterState {
  switch (action.type) {
    case 'query':
      return { ...state, query: resolve(state.query, action.value) };
    case 'statusFilter':
      return { ...state, statusFilter: resolve(state.statusFilter, action.value) };
    case 'filterKey':
      return { ...state, filterKey: resolve(state.filterKey, action.value) };
    case 'sortBy':
      return { ...state, sortBy: resolve(state.sortBy, action.value) };
    case 'carrierFilterMode':
      return { ...state, carrierFilterMode: resolve(state.carrierFilterMode, action.value) };
    case 'carrierTraitQuery':
      return { ...state, carrierTraitQuery: resolve(state.carrierTraitQuery, action.value) };
    case 'checkedIds':
      return { ...state, checkedIds: resolve(state.checkedIds, action.value) };
    case 'confirmBatchDelete':
      return { ...state, confirmBatchDelete: resolve(state.confirmBatchDelete, action.value) };
  }
}

const INITIAL: HerdFilterState = {
  query: '',
  statusFilter: 'Active',
  filterKey: 'all',
  sortBy: 'default',
  carrierFilterMode: 'all',
  carrierTraitQuery: '',
  checkedIds: [],
  confirmBatchDelete: false,
};

export function useHerdFilterState(
  defaultFilterKey: HerdFilterTab,
  defaultSortBy: HerdSortOption = 'default'
) {
  const [state, dispatch] = useReducer(
    herdFilterReducer,
    { ...INITIAL, filterKey: defaultFilterKey, sortBy: defaultSortBy },
    (init) => init
  );
  const setters = useMemo<HerdFilterSetters>(
    () => ({
      setQuery: (value) => dispatch({ type: 'query', value }),
      setStatusFilter: (value) => dispatch({ type: 'statusFilter', value }),
      setFilterKey: (value) => dispatch({ type: 'filterKey', value }),
      setSortBy: (value) => dispatch({ type: 'sortBy', value }),
      setCarrierFilterMode: (value) => dispatch({ type: 'carrierFilterMode', value }),
      setCarrierTraitQuery: (value) => dispatch({ type: 'carrierTraitQuery', value }),
      setCheckedIds: (value) => dispatch({ type: 'checkedIds', value }),
      setConfirmBatchDelete: (value) => dispatch({ type: 'confirmBatchDelete', value }),
    }),
    [dispatch]
  );
  return { ...state, ...setters };
}
