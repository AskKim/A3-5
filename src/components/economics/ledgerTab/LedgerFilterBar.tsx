/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The search, category filter and Add Entry button at the top of the economics ledger.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Renders the ledger filter bar from `LedgerTabProps`; state stays in `LedgerTab`.
 */

import type { LedgerTabProps } from './shared';
import { Search, Plus } from 'lucide-react';
import { LEDGER_CATEGORY_OPTIONS } from '../../../domain/models';

export function LedgerFilterBar(props: LedgerTabProps) {
  const {
    filteredLedgerEntries,
    ledgerSearch,
    setLedgerSearch,
    ledgerTypeFilter,
    setLedgerTypeFilter,
    ledgerCategoryFilter,
    setLedgerCategoryFilter,
    dateFromIso,
    setDateFromIso,
    dateToIso,
    setDateToIso,
    setLedgerDraft,
    setLedgerError,
    setLedgerModalOpen,
  } = props;

  // ledgerFilterActive is derived in host; recompute here to keep part self-contained.
  return (
    <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
      <h2 className="text-sm font-bold text-[var(--workspace-ink)]">
        General Facility Ledger ({filteredLedgerEntries.length})
      </h2>
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative">
          <Search
            className="w-3.5 h-3.5 text-[var(--workspace-muted)] absolute left-2.5 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            type="search"
            value={ledgerSearch}
            onChange={(e) => setLedgerSearch(e.target.value)}
            placeholder="Search title, vendor, animal..."
            aria-label="Search ledger entries"
            className="min-h-[36px] pl-8 pr-3 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs"
          />
        </div>

        <select
          aria-label="Filter ledger entry type"
          value={ledgerTypeFilter}
          onChange={(e) => setLedgerTypeFilter(e.target.value as 'all' | 'expense' | 'income')}
          className="min-h-[36px] px-2.5 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs"
        >
          <option value="all">All Types</option>
          <option value="expense">Expenses Only</option>
          <option value="income">Income Only</option>
        </select>

        <select
          aria-label="Filter ledger category"
          value={ledgerCategoryFilter}
          onChange={(e) => setLedgerCategoryFilter(e.target.value)}
          className="min-h-[36px] px-2.5 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs"
        >
          <option value="all">All Categories</option>
          {LEDGER_CATEGORY_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>

        <input
          type="date"
          aria-label="Filter from date"
          value={dateFromIso}
          onChange={(e) => setDateFromIso(e.target.value)}
          className="min-h-[36px] px-2.5 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs"
        />
        <input
          type="date"
          aria-label="Filter to date"
          value={dateToIso}
          onChange={(e) => setDateToIso(e.target.value)}
          className="min-h-[36px] px-2.5 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs"
        />
        {(dateFromIso || dateToIso || ledgerSearch || ledgerTypeFilter !== 'all' || ledgerCategoryFilter !== 'all') && (
          <button
            type="button"
            onClick={() => {
              setLedgerSearch('');
              setLedgerTypeFilter('all');
              setLedgerCategoryFilter('all');
              setDateFromIso('');
              setDateToIso('');
            }}
            className="min-h-[36px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] text-xs hover:bg-[var(--workspace-subtle)]"
          >
            Clear
          </button>
        )}
      </div>
    </div>
  );
}
