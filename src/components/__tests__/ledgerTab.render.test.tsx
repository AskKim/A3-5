// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Durable coverage for the extracted ledger tab: the KPI cards, the category breakdown, the filter
 * bar that narrows the table, the two-step row delete and the per-animal/litter margin sections.
 */
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderEconomics } from './support/economicsFixture';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('LedgerTab', () => {
  it('renders the KPIs and both ledger rows', () => {
    renderEconomics();
    expect(screen.getByText('Gross Revenue')).toBeTruthy();
    expect(screen.getByText('Pine shavings')).toBeTruthy();
    expect(screen.getByText('Sale of Clover')).toBeTruthy();
  });

  it('narrows the table by search, type, category and dates', () => {
    renderEconomics();
    fireEvent.change(screen.getByLabelText('Search ledger entries'), { target: { value: 'sale' } });
    expect(screen.queryByText('Pine shavings')).toBeNull();
    expect(screen.getByText('Sale of Clover')).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Filter ledger entry type'), { target: { value: 'expense' } });
    expect(screen.queryByText('Sale of Clover')).toBeNull();

    fireEvent.change(screen.getByLabelText('Filter ledger entry type'), { target: { value: 'all' } });
    fireEvent.change(screen.getByLabelText('Filter ledger category'), { target: { value: 'animal_sale' } });
    expect(screen.getByText('Sale of Clover')).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Filter from date'), { target: { value: '2026-11-30' } });
    fireEvent.change(screen.getByLabelText('Filter to date'), { target: { value: '2026-12-31' } });
    expect(screen.queryByText('Sale of Clover')).toBeNull();
  });

  it('asks for confirmation before deleting a row', () => {
    const spy = renderEconomics();
    fireEvent.click(screen.getByRole('button', { name: 'Delete Pine shavings' }));
    expect(spy.onDeleteLedgerEntry).not.toHaveBeenCalled();
    expect(screen.getByRole('alert').textContent).toMatch(/Delete “Pine shavings”/);
    expect(screen.getByRole('alert').textContent).toMatch(/This cannot be undone\./);
    expect(screen.getByRole('button', { name: 'Yes, delete' })).toBeTruthy();
  });

  it('renders the profit-margin sections for animals and litters', () => {
    renderEconomics();
    expect(screen.getAllByText(/Profit/).length).toBeGreaterThan(0);
  });
});
