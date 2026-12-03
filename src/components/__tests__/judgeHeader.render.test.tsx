// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * JudgeHeader: the KPI strip, the four section tabs and the year filter, rendered by the screen shell.
 */

import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderJudge } from './support/judgeFixture';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('JudgeHeader', () => {
  it('renders the overview metrics and the four section tabs', () => {
    renderJudge();
    expect(screen.getByLabelText('Judging overview metrics')).toBeTruthy();
    expect(screen.getByText('Shows & Bid Pipeline')).toBeTruthy();
    expect(screen.getByText('Net Judging Earnings')).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'Shows & Bids (3)' })).toBeTruthy();
    expect(screen.getByRole('tab', { name: /Contracts & Pipeline/ })).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'Expenses & Mileage (2)' })).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'Club Contacts (1)' })).toBeTruthy();
  });

  it('moves the selected section when a tab is clicked', () => {
    renderJudge();
    fireEvent.click(screen.getByRole('tab', { name: 'Club Contacts (1)' }));
    expect(screen.getByRole('tab', { name: 'Club Contacts (1)' }).getAttribute('aria-selected')).toBe('true');
    fireEvent.click(screen.getByRole('tab', { name: 'Shows & Bids (3)' }));
    expect(screen.getByRole('tab', { name: 'Shows & Bids (3)' }).getAttribute('aria-selected')).toBe('true');
  });
});
