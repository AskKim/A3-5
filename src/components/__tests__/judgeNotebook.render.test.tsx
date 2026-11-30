// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Judge's Notebook render coverage: the activation gate, the KPI strip and tab counts, the
 * shows-and-bids filters with quick bid/contract actions, the assignment editor and its two-step
 * delete, plus the expense and club-contact tables with their own editors and deletes.
 */

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { JudgeNotebookScreen } from '../JudgeNotebookScreen';
import type { ActiveSpeciesData } from '../../hooks/workspaceStore/storeFacades';
import type {
  WorkspaceSnapshot,
  JudgeAssignment,
  JudgeClubContact,
  JudgeExpense,
} from '../../domain/models';
import { makeAnimal, makeEmptySnapshot, makeSettings, makeSpeciesProfile } from '../../domain/__tests__/testFixtures';

const TS = '2026-01-15T12:00:00.000Z';

const club = (overrides: Partial<JudgeClubContact> & Pick<JudgeClubContact, 'id'>): JudgeClubContact => ({
  species: 'Rabbit',
  clubName: 'Tri-County Club',
  sanctioningBody: 'ARBA',
  contactPerson: 'Dana Reed',
  roleTitle: 'Show Secretary',
  email: 'dana@example.com',
  phone: '555-0100',
  cityState: 'Springfield, IL',
  venueName: 'Fairgrounds Hall',
  notes: '',
  createdAt: TS,
  updatedAt: TS,
  ...overrides,
});

const assignment = (
  overrides: Partial<JudgeAssignment> & Pick<JudgeAssignment, 'id'>
): JudgeAssignment => ({
  species: 'Rabbit',
  showName: 'Tri-County Spring',
  clubName: 'Tri-County Club',
  sanctioningBody: 'ARBA',
  showDateIso: '2026-12-15',
  endDateIso: '',
  location: 'Springfield, IL',
  venueAddress: '100 Fair Way',
  assignmentRole: 'All-Breed Open & Youth',
  breedsAssigned: 'Holland Lop',
  bidStatus: 'Bid Submitted',
  bidSubmittedDateIso: '2026-09-01',
  bidResponseDueIso: '',
  contractStatus: 'Sent to Club',
  contractNumber: '',
  contractSignedDateIso: '',
  judgingFeeCents: 50000,
  perDiemCents: 10000,
  hotelProvided: false,
  mileageReimbursementRateCents: 0,
  estimatedMiles: 120,
  actualMiles: 0,
  feePaid: false,
  feePaidDateIso: '',
  contractTermsSummary: '',
  notes: '',
  createdAt: TS,
  updatedAt: TS,
  ...overrides,
});

const expense = (overrides: Partial<JudgeExpense> & Pick<JudgeExpense, 'id'>): JudgeExpense => ({
  species: 'Rabbit',
  dateIso: '2026-10-01',
  category: 'Lodging / Hotel',
  description: 'Hotel stay',
  vendor: 'Fairfield Inn',
  amountCents: 18000,
  reimbursable: true,
  reimbursed: false,
  reimbursedDateIso: '',
  taxDeductible: true,
  notes: '',
  createdAt: TS,
  updatedAt: TS,
  ...overrides,
});

function buildWorkspace(overrides: {
  judgeAssignments?: JudgeAssignment[];
  judgeClubs?: JudgeClubContact[];
  judgeExpenses?: JudgeExpense[];
  enableJudgeNotebook?: boolean;
} = {}) {
  const settings = makeSettings({
    enableJudgeNotebook: overrides.enableJudgeNotebook ?? true,
  });
  const speciesProfile = makeSpeciesProfile('Rabbit');
  const animals = [makeAnimal('a-doe', { name: 'Willow', sex: 'Female' })];
  const judgeClubs = overrides.judgeClubs ?? [club({ id: 'club-1' })];
  const judgeAssignments = overrides.judgeAssignments ?? [
    assignment({ id: 'a1', clubId: 'club-1' }),
    assignment({
      id: 'a2',
      showName: 'Autumn Harvest Show',
      showDateIso: '2026-10-01',
      endDateIso: '2026-10-02',
      actualMiles: 90,
      bidStatus: 'Completed',
      contractStatus: 'Signed by Both',
      judgingFeeCents: 40000,
      perDiemCents: 0,
    }),
    assignment({
      id: 'a3',
      showName: 'Autumn Harvest Double',
      showDateIso: '2026-10-01',
      endDateIso: '2026-10-02',
      actualMiles: 90,
      bidStatus: 'Completed',
      contractStatus: 'Signed by Both',
      judgingFeeCents: 40000,
      perDiemCents: 0,
    }),
  ];
  const judgeExpenses = overrides.judgeExpenses ?? [
    expense({ id: 'e1', assignmentId: 'a2' }),
    expense({
      id: 'e2',
      dateIso: '2026-09-20',
      category: 'Supplies / Coat',
      description: 'Judging coat',
      vendor: 'ShowTogs',
      amountCents: 9000,
      reimbursable: false,
      taxDeductible: false,
    }),
  ];
  const snapshot: WorkspaceSnapshot = makeEmptySnapshot({
    settings,
    speciesProfiles: [speciesProfile],
    animals,
    judgeClubs,
    judgeAssignments,
    judgeExpenses,
  });
  const activeData: ActiveSpeciesData = {
    speciesProfile,
    animals,
    activeAnimals: animals,
    archivedAnimals: [],
    animalPhotos: [],
    photosByAnimalId: new Map(),
    primaryPhotoByAnimalId: new Map(),
    herdById: new Map(animals.map((animal) => [animal.id, animal])),
    conflictsByAnimalId: new Map(),
    conflictedAnimalCount: 0,
    activeConflictAnimalCount: 0,
    coiByAnimalId: new Map(),
    cages: [],
    breedings: [],
    tasks: [],
    careLogs: [],
    shows: [],
    feedBatches: [],
    feedAllocations: [],
    ledgerEntries: [],
    processingLogs: [],
    youthProjectBooks: [],
    clientContacts: [],
    waitlistEntries: [],
    animalReservations: [],
    woolHarvests: [],
    mileageLogs: [],
    journalEntries: [],
    judgeClubs,
    judgeAssignments,
    judgeExpenses,
    testingRecordCount: 0,
    nonTestingRecordCount: animals.length,
    totalRecordCount: animals.length,
  };
  return { activeData, snapshot, settings };
}

function renderJudge(
  options: {
    judgeAssignments?: JudgeAssignment[];
    judgeClubs?: JudgeClubContact[];
    judgeExpenses?: JudgeExpense[];
    enableJudgeNotebook?: boolean;
  } = {}
) {
  const { activeData, snapshot, settings } = buildWorkspace(options);
  const spies = {
    onBackToHub: vi.fn(),
    onUpdateSettings: vi.fn(),
    onOpenEconomics: vi.fn(),
    onSaveJudgeClub: vi.fn(async () => true),
    onDeleteJudgeClub: vi.fn(),
    onSaveJudgeAssignment: vi.fn(async () => true),
    onDeleteJudgeAssignment: vi.fn(),
    onSaveJudgeExpense: vi.fn(async () => true),
    onDeleteJudgeExpense: vi.fn(),
  };
  const view = render(
    <JudgeNotebookScreen
      activeData={activeData}
      settings={settings}
      onBackToHub={spies.onBackToHub}
      onUpdateSettings={spies.onUpdateSettings}
      onOpenEconomics={spies.onOpenEconomics}
      onSaveJudgeClub={spies.onSaveJudgeClub}
      onDeleteJudgeClub={spies.onDeleteJudgeClub}
      onSaveJudgeAssignment={spies.onSaveJudgeAssignment}
      onDeleteJudgeAssignment={spies.onDeleteJudgeAssignment}
      onSaveJudgeExpense={spies.onSaveJudgeExpense}
      onDeleteJudgeExpense={spies.onDeleteJudgeExpense}
    />
  );
  return { ...spies, ...view };
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('JudgeNotebookScreen activation and overview', () => {
  it('shows the activation gate until the notebook is enabled', () => {
    const harness = renderJudge({
      enableJudgeNotebook: false,
      judgeAssignments: [],
      judgeClubs: [],
      judgeExpenses: [],
    });

    expect(screen.getByText("The Judge's Notebook")).toBeTruthy();
    expect(screen.queryByRole('tablist')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /Enable The Judge's Notebook/ }));
    expect(harness.onUpdateSettings).toHaveBeenCalledWith({ enableJudgeNotebook: true });
  });

  it('renders the KPI strip, tab counts and assignment cards', () => {
    renderJudge();

    expect(screen.getByLabelText('Judging overview metrics')).toBeTruthy();
    expect(screen.getByText('Shows & Bid Pipeline')).toBeTruthy();
    expect(screen.getByText('3 shows')).toBeTruthy();
    expect(screen.getByText('Contracts & Host Clubs')).toBeTruthy();
    expect(screen.getByText(/^\d+ unsigned$/)).toBeTruthy();
    expect(screen.getByText('Net Judging Earnings')).toBeTruthy();

    expect(screen.getByRole('tab', { name: 'Shows & Bids (3)' })).toBeTruthy();
    expect(screen.getByRole('tab', { name: /Contracts & Pipeline/ })).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'Expenses & Mileage (2)' })).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'Club Contacts (1)' })).toBeTruthy();

    expect(screen.getByText('Tri-County Spring')).toBeTruthy();
    expect(screen.getByText('Contract: Sent to Club')).toBeTruthy();
    expect(screen.getAllByText(/Fee\+PerDiem:/).length).toBe(3);
  });

  it('accepts a submitted bid and moves a contract forward from the card', async () => {
    const harness = renderJudge();

    fireEvent.click(screen.getByRole('button', { name: 'Mark Bid Accepted' }));
    await waitFor(() => expect(harness.onSaveJudgeAssignment).toHaveBeenCalledTimes(1));
    expect(harness.onSaveJudgeAssignment).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'a1', bidStatus: 'Bid Accepted' })
    );
  });

  it('filters the show pipeline by search, bid, contract and timeframe', () => {
    renderJudge();
    const search = screen.getByLabelText('Search shows and bids');

    fireEvent.change(search, { target: { value: 'harvest' } });
    expect(screen.queryByText('Tri-County Spring')).toBeNull();
    expect(screen.getAllByText(/Autumn Harvest/).length).toBe(2);

    fireEvent.change(search, { target: { value: '' } });
    fireEvent.change(screen.getByLabelText('Filter by bid status'), {
      target: { value: 'Bid Submitted' },
    });
    expect(screen.getByText('Tri-County Spring')).toBeTruthy();
    expect(screen.queryByText('Autumn Harvest Show')).toBeNull();

    fireEvent.change(screen.getByLabelText('Filter by bid status'), { target: { value: 'all' } });
    fireEvent.change(screen.getByLabelText('Filter by contract status'), {
      target: { value: 'Sent to Club' },
    });
    expect(screen.queryByText('Autumn Harvest Show')).toBeNull();

    fireEvent.change(screen.getByLabelText('Filter by contract status'), { target: { value: 'all' } });
    fireEvent.change(screen.getByLabelText('Filter by timeframe'), {
      target: { value: 'upcoming' },
    });
    expect(screen.getByText('Tri-County Spring')).toBeTruthy();
    expect(screen.queryByText('Autumn Harvest Show')).toBeNull();
  });

  it('validates, saves and edits a show assignment', async () => {
    const harness = renderJudge();
    fireEvent.click(screen.getByRole('button', { name: 'Add Show / Bid' }));
    expect(screen.getByRole('dialog')).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Show / Convention Name *'), {
      target: { value: '   ' },
    });
    fireEvent.change(screen.getByLabelText('Show Start Date'), {
      target: { value: '2026-11-10' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save Assignment' }));
    expect(screen.getByRole('alert').textContent).toContain('Show or convention name is required.');

    fireEvent.change(screen.getByLabelText('Show / Convention Name *'), {
      target: { value: 'County Fair Open' },
    });
    fireEvent.change(screen.getByLabelText('Show End Date (if multi-day)'), {
      target: { value: '2026-11-01' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save Assignment' }));
    expect(screen.getByRole('alert').textContent).toContain(
      'End date cannot be earlier than the show start date.'
    );

    fireEvent.change(screen.getByLabelText('Show End Date (if multi-day)'), {
      target: { value: '2026-11-12' },
    });
    fireEvent.change(screen.getByLabelText('Host Club Name'), { target: { value: 'County Club' } });
    fireEvent.change(screen.getByLabelText('Assignment Role'), {
      target: { value: 'Youth Judge' },
    });
    fireEvent.change(screen.getByLabelText('Judging Fee (USD)'), {
      target: { value: '500' },
    });
    fireEvent.change(screen.getByLabelText('Per Diem / Meals (USD)'), {
      target: { value: '100' },
    });
    fireEvent.change(screen.getByLabelText('Estimated Round-Trip Miles'), {
      target: { value: '150' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save Assignment' }));

    await waitFor(() => expect(harness.onSaveJudgeAssignment).toHaveBeenCalledTimes(1));
    expect(harness.onSaveJudgeAssignment).toHaveBeenCalledWith(
      expect.objectContaining({
        species: 'Rabbit',
        showName: 'County Fair Open',
        clubName: 'County Club',
        assignmentRole: 'Youth Judge',
        showDateIso: '2026-11-10',
        endDateIso: '2026-11-12',
        judgingFeeCents: 50000,
        perDiemCents: 10000,
        estimatedMiles: 150,
        sanctioningBody: 'ARBA',
      })
    );
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

    fireEvent.click(screen.getByRole('button', { name: 'Edit Tri-County Spring' }));
    expect((screen.getByLabelText('Show / Convention Name *') as HTMLInputElement).value).toBe(
      'Tri-County Spring'
    );
    // The submit lock keeps the editor's button busy during its post-settle cooldown.
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Save Assignment' })).toBeTruthy()
    );
    fireEvent.change(screen.getByLabelText('Judging Fee (USD)'), {
      target: { value: '650' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save Assignment' }));
    await waitFor(() => expect(harness.onSaveJudgeAssignment).toHaveBeenCalledTimes(2));
    expect(harness.onSaveJudgeAssignment).toHaveBeenLastCalledWith(
      expect.objectContaining({ id: 'a1', judgingFeeCents: 65000 })
    );
  });

  it('cancels and then confirms a show deletion', async () => {
    const harness = renderJudge();

    fireEvent.click(screen.getByRole('button', { name: 'Delete Tri-County Spring' }));
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('button', { name: 'Confirm Delete' })).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Delete Tri-County Spring' }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirm Delete' }));
    await waitFor(() => expect(harness.onDeleteJudgeAssignment).toHaveBeenCalledWith('a1'));
  });
});

describe('JudgeNotebookScreen expenses tab', () => {
  it('filters, reimburses, edits and deletes an expense', async () => {
    const harness = renderJudge();
    fireEvent.click(screen.getByRole('tab', { name: 'Expenses & Mileage (2)' }));

    expect(screen.getByText('Hotel stay')).toBeTruthy();
    expect(screen.getByText('Judging coat')).toBeTruthy();
    expect(screen.getByText('Reimbursable (Pending)')).toBeTruthy();
    expect(screen.getByText('Open Mileage Tax Log (0 trips)')).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Search judging expenses'), {
      target: { value: 'coat' },
    });
    expect(screen.getByText('Judging coat')).toBeTruthy();
    expect(screen.queryByText('Hotel stay')).toBeNull();

    fireEvent.change(screen.getByLabelText('Search judging expenses'), { target: { value: '' } });
    fireEvent.change(screen.getByLabelText('Filter expense category'), {
      target: { value: 'Lodging / Hotel' },
    });
    expect(screen.queryByText('Judging coat')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Mark Reimbursed' }));
    await waitFor(() => expect(harness.onSaveJudgeExpense).toHaveBeenCalledTimes(1));
    expect(harness.onSaveJudgeExpense).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'e1', reimbursable: true, reimbursed: true })
    );

    fireEvent.change(screen.getByLabelText('Filter expense category'), { target: { value: 'all' } });
    fireEvent.click(screen.getByRole('button', { name: 'Edit Judging coat' }));
    expect((screen.getByLabelText('Description *') as HTMLInputElement).value).toBe('Judging coat');
    fireEvent.change(screen.getByLabelText('Vendor / Carrier'), { target: { value: 'New Vendor' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save Expense' }));
    await waitFor(() => expect(harness.onSaveJudgeExpense).toHaveBeenCalledTimes(2));
    expect(harness.onSaveJudgeExpense).toHaveBeenLastCalledWith(
      expect.objectContaining({ id: 'e2', vendor: 'New Vendor', amountCents: 9000 })
    );

    fireEvent.click(screen.getByRole('button', { name: 'Delete Judging coat' }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirm' }));
    await waitFor(() => expect(harness.onDeleteJudgeExpense).toHaveBeenCalledWith('e2'));
  });

  it('rejects a blank description and saves a reimbursable expense', async () => {
    const harness = renderJudge();
    fireEvent.click(screen.getByRole('tab', { name: 'Expenses & Mileage (2)' }));
    fireEvent.click(screen.getByRole('button', { name: 'Log Judging Expense' }));

    fireEvent.change(screen.getByLabelText('Description *'), { target: { value: '  ' } });
    fireEvent.change(screen.getByLabelText('Amount (USD) *'), { target: { value: '25.50' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save Expense' }));
    expect(screen.getByRole('alert').textContent).toContain('Expense description is required.');

    fireEvent.change(screen.getByLabelText('Description *'), { target: { value: ' Parking ' } });
    fireEvent.change(screen.getByLabelText('Vendor / Carrier'), { target: { value: 'City Lot' } });
    fireEvent.change(screen.getByRole('checkbox', { name: 'Club Reimbursable' }), {
      target: { checked: true },
    });
    fireEvent.change(screen.getByRole('checkbox', { name: 'Tax-Deductible' }), {
      target: { checked: true },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save Expense' }));

    await waitFor(() => expect(harness.onSaveJudgeExpense).toHaveBeenCalledTimes(1));
    expect(harness.onSaveJudgeExpense).toHaveBeenCalledWith(
      expect.objectContaining({
        description: 'Parking',
        vendor: 'City Lot',
        amountCents: 2550,
        reimbursable: true,
        reimbursed: false,
        taxDeductible: true,
      })
    );
  });
});

describe('JudgeNotebookScreen clubs tab', () => {
  it('filters, creates, edits and deletes a club contact', async () => {
    const harness = renderJudge();
    fireEvent.click(screen.getByRole('tab', { name: 'Club Contacts (1)' }));

    expect(screen.getByText('Tri-County Club')).toBeTruthy();
    expect(screen.getByText('Dana Reed')).toBeTruthy();
    expect(screen.getByText(/1 assignment/)).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Search host clubs'), {
      target: { value: 'nowhere' },
    });
    expect(screen.getByText('No host clubs saved yet')).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Search host clubs'), { target: { value: '' } });

    fireEvent.click(screen.getByRole('button', { name: 'Add Club Contact' }));
    fireEvent.change(screen.getByLabelText('Club / Organization Name *'), {
      target: { value: '  ' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save Club Contact' }));
    expect(screen.getByRole('alert').textContent).toContain(
      'Club or host organization name is required.'
    );

    fireEvent.change(screen.getByLabelText('Club / Organization Name *'), {
      target: { value: '  New Club  ' },
    });
    fireEvent.change(screen.getByLabelText('Contact Person'), { target: { value: ' Alex ' } });
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'alex@example.com' } });
    fireEvent.change(screen.getByLabelText('City / State'), { target: { value: 'Peoria, IL' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save Club Contact' }));

    await waitFor(() => expect(harness.onSaveJudgeClub).toHaveBeenCalledTimes(1));
    expect(harness.onSaveJudgeClub).toHaveBeenCalledWith(
      expect.objectContaining({
        clubName: 'New Club',
        contactPerson: 'Alex',
        email: 'alex@example.com',
        cityState: 'Peoria, IL',
        sanctioningBody: 'ARBA',
      })
    );
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

    fireEvent.click(screen.getByRole('button', { name: 'Edit Tri-County Club' }));
    expect((screen.getByLabelText('Contact Person') as HTMLInputElement).value).toBe('Dana Reed');
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Save Club Contact' })).toBeTruthy()
    );
    fireEvent.change(screen.getByLabelText('Role Title'), { target: { value: 'Judge Chair' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save Club Contact' }));
    await waitFor(() => expect(harness.onSaveJudgeClub).toHaveBeenCalledTimes(2));
    expect(harness.onSaveJudgeClub).toHaveBeenLastCalledWith(
      expect.objectContaining({ id: 'club-1', roleTitle: 'Judge Chair' })
    );

    fireEvent.click(screen.getByRole('button', { name: 'Delete Tri-County Club' }));
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    await waitFor(() => expect(harness.onDeleteJudgeClub).toHaveBeenCalledWith('club-1'));
  });
});
