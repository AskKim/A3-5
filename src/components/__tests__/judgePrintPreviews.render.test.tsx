// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * JudgePrintPreviews: the annual-summary and judging-agreement print previews.
 */

import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderJudge } from './support/judgeFixture';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('JudgePrintPreviews', () => {
  it('opens the annual summary preview from the header', () => {
    renderJudge();
    fireEvent.click(screen.getByRole('button', { name: /Annual Report/ }));
    expect(screen.getByText(/Judge's Notebook Summary \(/)).toBeTruthy();
  });

  it('opens the agreement preview for one contract', () => {
    renderJudge();
    fireEvent.click(screen.getByRole('tab', { name: /Contracts & Pipeline/ }));
    fireEvent.click(screen.getAllByRole('button', { name: 'View Agreement' })[0]);
    expect(screen.getAllByText(/Judging Agreement/).length).toBeGreaterThan(0);
  });
});
