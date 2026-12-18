// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * JudgeAssignmentModal: the show/bid editor, its validation messages and its cancel path.
 */

import { useState } from 'react';
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderJudge } from './support/judgeFixture';
import { club } from './support/judgeFixture';
import { JudgeAssignmentModal } from '../judge/JudgeAssignmentModal';
import type { AssignmentFormState } from '../judge/judgeNotebookTypes';
import type { MileageLog } from '../../domain/models';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function baseForm(overrides: Partial<AssignmentFormState> = {}): AssignmentFormState {
  return {
    showName: 'Tri-County Spring',
    clubId: '',
    clubName: '',
    sanctioningBody: 'ARBA',
    showDateIso: '2026-12-15',
    endDateIso: '',
    location: '',
    venueAddress: '',
    assignmentRole: 'All-Breed Open & Youth',
    breedsAssigned: 'Holland Lop',
    bidStatus: 'Bid Submitted',
    bidSubmittedDateIso: '2026-09-01',
    bidResponseDueIso: '',
    contractStatus: 'Sent to Club',
    contractNumber: '',
    contractSignedDateIso: '',
    judgingFeeDollars: '500',
    perDiemDollars: '100',
    hotelProvided: false,
    mileageReimbursementRateCents: '67',
    estimatedMiles: '120',
    actualMiles: '',
    linkedMileageLogId: '',
    feePaid: false,
    feePaidDateIso: '',
    contractTermsSummary: '',
    notes: '',
    ...overrides,
  };
}

const mileageLogs: MileageLog[] = [
  {
    id: 'm1',
    species: 'Rabbit',
    dateIso: '2026-09-01',
    purpose: 'Show Travel',
    origin: 'Home',
    destination: 'Springfield',
    roundTrip: true,
    miles: 120.5,
    rateCentsPerMile: 67,
    taxDeductible: true,
    notes: '',
    createdAt: '2026-09-01T12:00:00.000Z',
    updatedAt: '2026-09-01T12:00:00.000Z',
  },
  {
    id: 'm2',
    species: 'Rabbit',
    dateIso: '2026-09-02',
    purpose: 'Veterinary',
    origin: 'Home',
    destination: '',
    roundTrip: false,
    miles: 14,
    rateCentsPerMile: 67,
    taxDeductible: true,
    notes: '',
    createdAt: '2026-09-02T12:00:00.000Z',
    updatedAt: '2026-09-02T12:00:00.000Z',
  },
];

function renderModal(initial: AssignmentFormState) {
  const closeAssignmentModal = vi.fn();
  const handleSubmitAssignment = vi.fn(async () => undefined);
  const judgeClubs = [
    club({
      id: 'club-1',
      clubName: 'Tri-County Club',
      sanctioningBody: 'ADGA',
      cityState: 'Springfield, IL',
      venueName: 'Fairgrounds Hall',
    }),
  ];
  const clubById = new Map(judgeClubs.map((c) => [c.id, c]));

  function Harness() {
    const [form, setAssignmentForm] = useState(initial);
    return (
      <JudgeAssignmentModal
        assignmentDialogRef={{ current: null }}
        assignmentError={null}
        assignmentForm={form}
        assignmentModalOpen
        baseId="judge-test"
        closeAssignmentModal={closeAssignmentModal}
        clubById={clubById}
        currencyCode="USD"
        handleSubmitAssignment={handleSubmitAssignment}
        setAssignmentForm={setAssignmentForm}
        submitLock={{
          isSubmitting: false,
          isLockedNow: () => false,
          runLocked: async (fn) => ({ skipped: false, value: await fn() }),
        }}
        judgeClubs={judgeClubs}
        mileageLogs={mileageLogs}
      />
    );
  }

  return { ...render(<Harness />), closeAssignmentModal, handleSubmitAssignment };
}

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

  it('edits the sanctioning body, location, venue, statuses, bid dates, actual miles, rate and mileage link', () => {
    renderModal(baseForm());

    fireEvent.change(screen.getByLabelText('Sanctioning Body'), { target: { value: 'ADGA' } });
    fireEvent.change(screen.getByLabelText('City / State'), { target: { value: 'Springfield, IL' } });
    fireEvent.change(screen.getByLabelText('Venue / Fairgrounds Address'), { target: { value: '100 Fair Way' } });
    fireEvent.change(screen.getByLabelText('Contract Status'), { target: { value: 'Signed by Both' } });
    fireEvent.change(screen.getByLabelText('Bid Submitted Date'), { target: { value: '2026-09-03' } });
    fireEvent.change(screen.getByLabelText('Bid Response Due'), { target: { value: '2026-09-20' } });
    fireEvent.change(screen.getByLabelText('Actual Miles Driven'), { target: { value: '150.5' } });
    fireEvent.change(screen.getByLabelText('Mileage Rate (cents / mile)'), { target: { value: '70' } });

    expect((screen.getByLabelText('Sanctioning Body') as HTMLInputElement).value).toBe('ADGA');
    expect((screen.getByLabelText('City / State') as HTMLInputElement).value).toBe('Springfield, IL');
    expect((screen.getByLabelText('Venue / Fairgrounds Address') as HTMLInputElement).value).toBe('100 Fair Way');
    expect((screen.getByLabelText('Contract Status') as HTMLSelectElement).value).toBe('Signed by Both');
    expect((screen.getByLabelText('Bid Submitted Date') as HTMLInputElement).value).toBe('2026-09-03');
    expect((screen.getByLabelText('Bid Response Due') as HTMLInputElement).value).toBe('2026-09-20');
    expect((screen.getByLabelText('Actual Miles Driven') as HTMLInputElement).value).toBe('150.5');
    expect((screen.getByLabelText('Mileage Rate (cents / mile)') as HTMLInputElement).value).toBe('70');

    const mileage = screen.getByLabelText('Linked Mileage Tax Trip') as HTMLSelectElement;
    expect(screen.getByText('2026-09-01 · Springfield (120.5 mi)')).toBeTruthy();
    expect(screen.getByText('2026-09-02 · Veterinary (14.0 mi)')).toBeTruthy();
    fireEvent.change(mileage, { target: { value: 'm2' } });
    expect(mileage.value).toBe('m2');
  });

  it('fills empty club fields from the directory and keeps typed fields on an unlinked choice', () => {
    renderModal(baseForm());
    const picker = screen.getByLabelText('Club Contact Directory') as HTMLSelectElement;

    fireEvent.change(picker, { target: { value: 'club-1' } });
    expect((screen.getByLabelText('Host Club Name') as HTMLInputElement).value).toBe('Tri-County Club');
    expect((screen.getByLabelText('Sanctioning Body') as HTMLInputElement).value).toBe('ADGA');
    expect((screen.getByLabelText('City / State') as HTMLInputElement).value).toBe('Springfield, IL');
    expect((screen.getByLabelText('Venue / Fairgrounds Address') as HTMLInputElement).value).toBe('Fairgrounds Hall');

    fireEvent.change(screen.getByLabelText('City / State'), { target: { value: 'Typed City, IL' } });
    fireEvent.change(screen.getByLabelText('Venue / Fairgrounds Address'), { target: { value: 'Typed Hall' } });
    fireEvent.change(picker, { target: { value: '' } });
    expect((screen.getByLabelText('Host Club Name') as HTMLInputElement).value).toBe('Tri-County Club');
    expect((screen.getByLabelText('Sanctioning Body') as HTMLInputElement).value).toBe('ADGA');
    expect((screen.getByLabelText('City / State') as HTMLInputElement).value).toBe('Typed City, IL');
    expect((screen.getByLabelText('Venue / Fairgrounds Address') as HTMLInputElement).value).toBe('Typed Hall');

    fireEvent.change(picker, { target: { value: 'club-1' } });
    expect((screen.getByLabelText('City / State') as HTMLInputElement).value).toBe('Typed City, IL');
    expect((screen.getByLabelText('Venue / Fairgrounds Address') as HTMLInputElement).value).toBe('Typed Hall');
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
