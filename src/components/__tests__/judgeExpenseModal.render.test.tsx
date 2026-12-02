// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * JudgeExpenseModal: the judging-expense editor and its save hand-off.
 */

import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderJudge } from './support/judgeFixture';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('JudgeExpenseModal', () => {
  it('hands a complete expense to the save callback', async () => {
    const harness = renderJudge();
    fireEvent.click(screen.getByRole('tab', { name: 'Expenses & Mileage (2)' }));
    fireEvent.click(screen.getByRole('button', { name: 'Log Judging Expense' }));
    fireEvent.change(screen.getByLabelText('Description *'), { target: { value: 'Parking' } });
    fireEvent.change(screen.getByLabelText('Amount (USD) *'), { target: { value: '25.50' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save Expense' }));
    await waitFor(() => expect(harness.onSaveJudgeExpense).toHaveBeenCalledTimes(1));
  });

  it('prefills the editor when editing an expense', () => {
    renderJudge();
    fireEvent.click(screen.getByRole('tab', { name: 'Expenses & Mileage (2)' }));
    fireEvent.click(screen.getByRole('button', { name: 'Edit Judging coat' }));
    expect((screen.getByLabelText('Description *') as HTMLInputElement).value).toBe('Judging coat');
  });
});
