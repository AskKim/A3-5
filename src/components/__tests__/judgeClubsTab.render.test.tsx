// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * JudgeClubsTab: the host-club contact register with its search and per-row actions.
 */

import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderJudge } from './support/judgeFixture';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('JudgeClubsTab', () => {
  it('lists the host clubs and offers the add-contact action', () => {
    renderJudge();
    fireEvent.click(screen.getByRole('tab', { name: 'Club Contacts (1)' }));
    expect(screen.getByText('Tri-County Club')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Add Club Contact' })).toBeTruthy();
  });

  it('filters the register from the search box', () => {
    renderJudge();
    fireEvent.click(screen.getByRole('tab', { name: 'Club Contacts (1)' }));
    fireEvent.change(screen.getByLabelText('Search host clubs'), { target: { value: 'zzz' } });
    expect(screen.queryByText('Tri-County Club')).toBeNull();
  });

  it('asks for a two-step confirmation before deleting a contact', () => {
    renderJudge();
    fireEvent.click(screen.getByRole('tab', { name: 'Club Contacts (1)' }));
    fireEvent.click(screen.getByRole('button', { name: 'Delete Tri-County Club' }));
    expect(screen.getByRole('button', { name: 'Yes, delete' })).toBeTruthy();
    expect(screen.getByRole('alert').textContent).toContain('This cannot be undone.');
  });
});
