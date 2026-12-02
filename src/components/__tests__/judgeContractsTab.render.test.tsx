// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * JudgeContractsTab: the contract pipeline table and the agreement preview it opens.
 */

import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderJudge } from './support/judgeFixture';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('JudgeContractsTab', () => {
  it('shows the contract table for the pipeline', () => {
    renderJudge();
    fireEvent.click(screen.getByRole('tab', { name: /Contracts & Pipeline/ }));
    expect(screen.getByLabelText('Show contracts')).toBeTruthy();
    expect(screen.getAllByRole('button', { name: 'View Agreement' }).length).toBeGreaterThan(0);
  });

  it('opens the printable agreement preview from a row', () => {
    renderJudge();
    fireEvent.click(screen.getByRole('tab', { name: /Contracts & Pipeline/ }));
    fireEvent.click(screen.getAllByRole('button', { name: 'View Agreement' })[0]);
    expect(screen.getByText(/Judging Agreement —/)).toBeTruthy();
  });
});
