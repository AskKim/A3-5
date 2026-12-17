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

  it('fills every field from a linked club and saves the completed assignment', async () => {
    const harness = renderJudge();
    fireEvent.click(screen.getByRole('button', { name: 'Add Show / Bid' }));

    fireEvent.change(screen.getByLabelText('Show / Convention Name *'), {
      target: { value: 'County Fair Open' },
    });
    fireEvent.change(screen.getByLabelText('Show Start Date'), {
      target: { value: '2026-12-20' },
    });
    fireEvent.change(screen.getByLabelText('Club Contact Directory'), {
      target: { value: 'club-1' },
    });
    expect((screen.getByLabelText('Host Club Name') as HTMLInputElement).value).toBe(
      'Tri-County Club'
    );
    expect((screen.getByLabelText('Sanctioning Body') as HTMLInputElement).value).toBe('ARBA');
    expect((screen.getByLabelText('City / State') as HTMLInputElement).value).toBe(
      'Springfield, IL'
    );
    expect((screen.getByLabelText('Venue / Fairgrounds Address') as HTMLInputElement).value).toBe(
      'Fairgrounds Hall'
    );

    fireEvent.change(screen.getByLabelText('Club Contact Directory'), {
      target: { value: '' },
    });
    expect((screen.getByLabelText('Host Club Name') as HTMLInputElement).value).toBe(
      'Tri-County Club'
    );

    fireEvent.change(screen.getByLabelText('Assignment Role'), { target: { value: 'Judge' } });
    fireEvent.change(screen.getByLabelText('Show End Date (if multi-day)'), {
      target: { value: '2026-12-21' },
    });
    fireEvent.change(screen.getByLabelText('Breeds / Specialties Assigned'), {
      target: { value: 'Holland Lop' },
    });
    fireEvent.change(screen.getByLabelText('Bid Status'), { target: { value: 'Bid Submitted' } });
    fireEvent.change(screen.getByLabelText('Contract Status'), {
      target: { value: 'Sent to Club' },
    });
    fireEvent.change(screen.getByLabelText('Bid Submitted Date'), {
      target: { value: '2026-09-01' },
    });
    fireEvent.change(screen.getByLabelText('Bid Response Due'), {
      target: { value: '2026-09-15' },
    });
    fireEvent.change(screen.getByLabelText('Contract / Agreement #'), {
      target: { value: 'AG-77' },
    });
    fireEvent.change(screen.getByLabelText('Contract Signed Date'), {
      target: { value: '2026-09-10' },
    });
    fireEvent.change(screen.getByLabelText(/^Judging Fee \(/), { target: { value: '500' } });
    fireEvent.change(screen.getByLabelText(/^Per Diem/), { target: { value: '100' } });
    fireEvent.change(screen.getByLabelText('Estimated Round-Trip Miles'), {
      target: { value: '120' },
    });
    fireEvent.change(screen.getByLabelText('Actual Miles Driven'), {
      target: { value: '118' },
    });
    fireEvent.change(screen.getByLabelText('Mileage Rate (cents / mile)'), {
      target: { value: '67' },
    });
    fireEvent.change(screen.getByLabelText('Linked Mileage Tax Trip'), {
      target: { value: '' },
    });
    fireEvent.click(screen.getByRole('checkbox', { name: 'Hotel / Lodging Provided by Host Club' }));
    fireEvent.click(screen.getByRole('checkbox', { name: 'Judging Fee Paid' }));
    fireEvent.change(screen.getByLabelText('Fee paid date'), { target: { value: '2026-12-01' } });
    fireEvent.change(screen.getByLabelText('Contract Terms & Provisions'), {
      target: { value: 'Mileage capped' },
    });
    fireEvent.change(screen.getByLabelText('Private Judge Notes'), {
      target: { value: 'Arrive early' },
    });

    fireEvent.click(screen.getByRole('button', { name: 'Save Assignment' }));
    await waitFor(() => expect(harness.onSaveJudgeAssignment).toHaveBeenCalledTimes(1));
  });
});
