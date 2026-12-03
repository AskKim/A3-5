// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * JudgeAssignmentModal: the show/bid editor, its validation messages and its cancel path.
 */

import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderJudge } from './support/judgeFixture';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('JudgeAssignmentModal', () => {
  it('reports a missing show name instead of saving', async () => {
    const harness = renderJudge();
    fireEvent.click(screen.getByRole('button', { name: 'Add Show / Bid' }));
    fireEvent.change(screen.getByLabelText('Show / Convention Name *'), { target: { value: '   ' } });
    fireEvent.change(screen.getByLabelText('Show Start Date'), { target: { value: '2026-11-10' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save Assignment' }));
    await waitFor(() => expect(screen.getByRole('alert').textContent).toContain('Show or convention name is required.'));
    expect(harness.onSaveJudgeAssignment).not.toHaveBeenCalled();
  });

  it('prefills the form when editing an existing show', () => {
    renderJudge();
    fireEvent.click(screen.getByRole('button', { name: 'Edit Tri-County Spring' }));
    expect((screen.getByLabelText('Show / Convention Name *') as HTMLInputElement).value).toBe('Tri-County Spring');
  });

  it('closes without saving on cancel', () => {
    const harness = renderJudge();
    fireEvent.click(screen.getByRole('button', { name: 'Add Show / Bid' }));
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(harness.onSaveJudgeAssignment).not.toHaveBeenCalled();
  });
});
