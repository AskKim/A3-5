// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * JudgeShowsTab: the shows and bid pipeline list with its search, status and timeframe filters.
 */

import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderJudge } from './support/judgeFixture';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('JudgeShowsTab', () => {
  it('lists the assignments with their contract state and quick actions', () => {
    renderJudge();
    expect(screen.getByText('Tri-County Spring')).toBeTruthy();
    expect(screen.getByText('Contract: Sent to Club')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Mark Bid Accepted' })).toBeTruthy();
  });

  it('narrows the list from the search box and restores it when cleared', () => {
    renderJudge();
    fireEvent.change(screen.getByLabelText('Search shows and bids'), { target: { value: 'Autumn' } });
    expect(screen.queryByText('Tri-County Spring')).toBeNull();
    expect(screen.getByText('Autumn Harvest Show')).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Search shows and bids'), { target: { value: '' } });
    expect(screen.getByText('Tri-County Spring')).toBeTruthy();
  });

  it('filters by bid status', () => {
    renderJudge();
    fireEvent.change(screen.getByLabelText('Filter by bid status'), { target: { value: 'Completed' } });
    expect(screen.queryByText('Tri-County Spring')).toBeNull();
    expect(screen.getByText('Autumn Harvest Show')).toBeTruthy();
  });
});
