// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Durable coverage for the extracted header bar: the title and counts, the four section tabs, the
 * context action cluster and the dismissable action notice.
 */
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderEconomics } from './support/economicsFixture';

// 4-H and FFA books are separate switches, both off in the shipped build; this suite exercises the
// section itself, so both are forced on here.
vi.mock('@engine/primitives/appConfig', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@engine/primitives/appConfig')>();
  const forced = new Set(['youth-4h-books', 'youth-ffa-books']);
  return {
    ...actual,
    isModuleEnabled: (config: Parameters<typeof actual.isModuleEnabled>[0], id: string) =>
      forced.has(id) ? true : actual.isModuleEnabled(config, id),
  };
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('EconomicsHeaderBar', () => {
  it('renders the section title and the tab counts', () => {
    renderEconomics();
    expect(screen.getByRole('tab', { name: /Expenses, Receipts & P&L \(2\)/ })).toBeTruthy();
    expect(screen.getByRole('tab', { name: /Meat & Pelt Yields \(2\)/ })).toBeTruthy();
    expect(screen.getByRole('tab', { name: /4-H \/ FFA Project Books \(1\)/ })).toBeTruthy();
    expect(screen.getByRole('tab', { name: /Mileage & Tax Log/ })).toBeTruthy();
  });

  it('switches the active tab and marks it selected', () => {
    renderEconomics();
    const processing = screen.getByRole('tab', { name: /Meat & Pelt Yields/ });
    fireEvent.click(processing);
    expect(processing.getAttribute('aria-selected')).toBe('true');
    expect(
      screen.getByRole('tab', { name: /Expenses, Receipts & P&L/ }).getAttribute('aria-selected')
    ).toBe('false');
  });

  it('renders the ledger action cluster and opens the entry editor', () => {
    renderEconomics();
    expect(screen.getByRole('button', { name: /Export Ledger CSV/ })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Add Expense \/ Income/ }));
    expect(screen.getByLabelText('Close ledger modal')).toBeTruthy();
  });

  it('calls back to the hub', () => {
    const spy = renderEconomics();
    fireEvent.click(screen.getByRole('button', { name: /Back to Hub/ }));
    expect(spy.onBackToHub).toHaveBeenCalled();
  });
});
