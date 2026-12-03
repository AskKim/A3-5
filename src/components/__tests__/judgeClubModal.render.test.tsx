// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * JudgeClubModal: the host-club contact editor and its prefilled edit path.
 */

import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderJudge } from './support/judgeFixture';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('JudgeClubModal', () => {
  it('prefills the contact form when editing', () => {
    renderJudge();
    fireEvent.click(screen.getByRole('tab', { name: 'Club Contacts (1)' }));
    fireEvent.click(screen.getByRole('button', { name: 'Edit Tri-County Club' }));
    expect((screen.getByLabelText('Club / Organization Name *') as HTMLInputElement).value).toBe('Tri-County Club');
    expect((screen.getByLabelText('Contact Person') as HTMLInputElement).value).toBe('Dana Reed');
  });

  it('reports a missing club name instead of saving', async () => {
    const harness = renderJudge();
    fireEvent.click(screen.getByRole('tab', { name: 'Club Contacts (1)' }));
    fireEvent.click(screen.getByRole('button', { name: 'Add Club Contact' }));
    fireEvent.click(screen.getByRole('button', { name: 'Save Club Contact' }));
    await waitFor(() => expect(harness.onSaveJudgeClub).not.toHaveBeenCalled());
    expect(screen.getByRole('dialog')).toBeTruthy();
  });
});
