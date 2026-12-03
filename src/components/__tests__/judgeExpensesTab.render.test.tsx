// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * JudgeExpensesTab: the expense and mileage register with its search, category filter and editor entry points.
 */

import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderJudge } from './support/judgeFixture';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('JudgeExpensesTab', () => {
  it('lists the logged expenses with their reimbursement state', () => {
    renderJudge();
    fireEvent.click(screen.getByRole('tab', { name: 'Expenses & Mileage (2)' }));
    expect(screen.getByText('Hotel stay')).toBeTruthy();
    expect(screen.getByText('Judging coat')).toBeTruthy();
    expect(screen.getByText('Reimbursable (Pending)')).toBeTruthy();
  });

  it('filters by search text and expense category', () => {
    renderJudge();
    fireEvent.click(screen.getByRole('tab', { name: 'Expenses & Mileage (2)' }));
    fireEvent.change(screen.getByLabelText('Search judging expenses'), { target: { value: 'coat' } });
    expect(screen.queryByText('Hotel stay')).toBeNull();
    expect(screen.getByText('Judging coat')).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Search judging expenses'), { target: { value: '' } });
    fireEvent.change(screen.getByLabelText('Filter expense category'), { target: { value: 'Supplies / Coat' } });
    expect(screen.queryByText('Hotel stay')).toBeNull();
  });

  it('opens the expense editor from the log button', () => {
    renderJudge();
    fireEvent.click(screen.getByRole('tab', { name: 'Expenses & Mileage (2)' }));
    fireEvent.click(screen.getByRole('button', { name: 'Log Judging Expense' }));
    expect(screen.getByRole('dialog')).toBeTruthy();
    expect(screen.getByLabelText('Description *')).toBeTruthy();
  });
});
