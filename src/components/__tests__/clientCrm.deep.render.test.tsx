// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Tier A render coverage for the CRM workspace's write paths: the reminder quick actions, the
 * reservation deposit and hand-off modals, the printable sales agreement, waitlist matching and
 * editing, client create/edit/delete and the per-tab CSV export.
 */

import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ClientCrmScreen } from '../ClientCrmScreen';
import type { ActiveSpeciesData } from '../../hooks/useWorkspaceStore';
import type { WorkspaceSnapshot } from '../../domain/models';
import { todayDateIso } from '../../domain/models';
import { parseWorkspaceBackupJson } from '../../domain/syncAndExports';
import { makeAnimal, makeSettings, makeSpeciesProfile } from '../../domain/__tests__/testFixtures';

const mocks = vi.hoisted(() => ({
  downloadTextFile: vi.fn(async (): Promise<void> => undefined),
}));

vi.mock('../../utils/webFileActions', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../utils/webFileActions')>();
  return { ...actual, downloadTextFile: mocks.downloadTextFile };
});

const TODAY = todayDateIso();

function crmSnapshot(): WorkspaceSnapshot {
  const raw = {
    settings: makeSettings(),
    speciesProfiles: [makeSpeciesProfile('Rabbit')],
    animals: [
      makeAnimal('a1', { name: 'Willow', sex: 'Male', tattoo: 'W-1' }),
      makeAnimal('a2', { name: 'Juniper', sex: 'Female', tattoo: 'J-2' }),
      makeAnimal('a3', { name: 'Clover', sex: 'Male', tattoo: 'C-3' }),
    ],
    clientContacts: [
      {
        id: 'cc1',
        species: 'Rabbit',
        fullName: 'Ada Lovelace',
        preferredContact: 'text',
        clientKind: 'FFA family',
        phone: '555-0100',
        email: 'ada@example.test',
        cityState: 'Ames, IA',
        tags: ['repeat buyer'],
        notes: 'Pickup at the fair',
      },
      { id: 'cc2', species: 'Rabbit', fullName: 'Ben Carter', tags: [] },
    ],
    waitlistEntries: [
      {
        id: 'w1',
        species: 'Rabbit',
        clientId: 'cc1',
        priorityRank: 1,
        status: 'waiting',
        intent: 'pet',
        preferredSex: 'Female',
        desiredBreed: 'New Zealand',
        inquiryDateIso: '2026-05-01',
        followUpDateIso: '2026-01-05',
        maxBudgetCents: 15000,
        notes: 'Wants a red doe',
      },
      {
        id: 'w2',
        species: 'Rabbit',
        clientId: 'cc2',
        priorityRank: 2,
        status: 'deposited',
        intent: 'meat',
        inquiryDateIso: '2026-05-02',
      },
    ],
    animalReservations: [
      {
        id: 'r1',
        species: 'Rabbit',
        clientId: 'cc1',
        clientName: 'Ada Lovelace',
        agreementNumber: 'SA-0001',
        status: 'deposit paid',
        reservedDateIso: '2026-05-10',
        totalPriceCents: 20000,
        depositRequiredCents: 5000,
        depositPaidCents: 2000,
        depositDueDateIso: '2026-01-01',
        animalId: 'a3',
        itemLabel: 'Clover (#C-3)',
        notes: 'Deliver at the fair',
      },
      {
        id: 'r2',
        species: 'Rabbit',
        clientName: 'Ben Carter',
        agreementNumber: 'SA-0002',
        status: 'completed',
        reservedDateIso: '2026-05-11',
        totalPriceCents: 10000,
        depositPaidCents: 10000,
        itemLabel: 'Willow (#W-1)',
      },
      {
        id: 'r3',
        species: 'Rabbit',
        clientName: 'Cancelled Buyer',
        agreementNumber: 'SA-0003',
        status: 'cancelled',
        reservedDateIso: '2026-05-12',
        totalPriceCents: 999,
        itemLabel: 'Cancelled pick',
      },
    ],
  };
  return parseWorkspaceBackupJson(JSON.stringify(raw), makeSettings());
}

function activeDataFrom(snapshot: WorkspaceSnapshot): ActiveSpeciesData {
  const animals = snapshot.animals;
  return {
    speciesProfile: snapshot.speciesProfiles[0],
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
    cages: snapshot.cages,
    breedings: snapshot.breedings,
    tasks: snapshot.tasks,
    careLogs: snapshot.careLogs,
    shows: snapshot.shows,
    feedBatches: snapshot.feedBatches,
    feedAllocations: snapshot.feedAllocations,
    ledgerEntries: snapshot.ledgerEntries ?? [],
    processingLogs: snapshot.processingLogs ?? [],
    youthProjectBooks: snapshot.youthProjectBooks ?? [],
    clientContacts: snapshot.clientContacts ?? [],
    waitlistEntries: snapshot.waitlistEntries ?? [],
    animalReservations: snapshot.animalReservations ?? [],
    woolHarvests: snapshot.woolHarvests ?? [],
    mileageLogs: snapshot.mileageLogs ?? [],
    journalEntries: snapshot.journalEntries ?? [],
    judgeClubs: snapshot.judgeClubs ?? [],
    judgeAssignments: snapshot.judgeAssignments ?? [],
    judgeExpenses: snapshot.judgeExpenses ?? [],
    testingRecordCount: 0,
    nonTestingRecordCount: animals.length,
    totalRecordCount: animals.length,
  };
}

function renderCrm(overrides: Partial<ActiveSpeciesData> = {}) {
  const snapshot = crmSnapshot();
  const activeData = { ...activeDataFrom(snapshot), ...overrides };
  const handlers = {
    onBackToHub: vi.fn(),
    onOpenAnimal: vi.fn(),
    onOpenReports: vi.fn(),
    onSaveClient: vi.fn(async () => 'cc1' as string | null),
    onDeleteClient: vi.fn(async () => undefined),
    onSaveWaitlistEntry: vi.fn(async () => 'w1' as string | null),
    onDeleteWaitlistEntry: vi.fn(async () => undefined),
    onSaveReservation: vi.fn(async () => 'r1' as string | null),
    onDeleteReservation: vi.fn(async () => undefined),
    onCompleteReservationSale: vi.fn(async () => true),
    onCreateReminderTask: vi.fn(async () => true),
  };
  render(<ClientCrmScreen activeData={activeData} settings={snapshot.settings} {...handlers} />);
  return { snapshot, handlers };
}

const reservationArticle = (agreement: string) =>
  screen.getByText(agreement).closest('article') as HTMLElement;

beforeEach(() => {
  mocks.downloadTextFile.mockReset().mockResolvedValue(undefined);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('ClientCrmScreen navigation and exports', () => {
  it('returns to the species, opens reports and exports the active tab as CSV', () => {
    const { handlers } = renderCrm();
    fireEvent.click(screen.getByRole('button', { name: 'Back to Rabbit' }));
    expect(handlers.onBackToHub).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'CRM Reports' }));
    expect(handlers.onOpenReports).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: /Export Reservations \(\.CSV\)/ }));
    expect(mocks.downloadTextFile).toHaveBeenLastCalledWith(
      `rabbit-reservations-${TODAY}.csv`,
      expect.stringContaining('SA-0001'),
      'text/csv;charset=utf-8'
    );

    fireEvent.click(screen.getByRole('tab', { name: /Buyer Waitlist/ }));
    fireEvent.click(screen.getByRole('button', { name: /Export Waitlist \(\.CSV\)/ }));
    expect(mocks.downloadTextFile).toHaveBeenLastCalledWith(
      `rabbit-waitlist-${TODAY}.csv`,
      expect.stringContaining('New Zealand'),
      'text/csv;charset=utf-8'
    );

    fireEvent.click(screen.getByRole('tab', { name: /Client Directory/ }));
    fireEvent.click(screen.getByRole('button', { name: /Export Clients \(\.CSV\)/ }));
    expect(mocks.downloadTextFile).toHaveBeenLastCalledWith(
      `rabbit-clients-${TODAY}.csv`,
      expect.stringContaining('Ada Lovelace'),
      'text/csv;charset=utf-8'
    );
  });
});

describe('ClientCrmScreen reminders', () => {
  it('turns reminders into workspace tasks, contact check-ins and payments', async () => {
    let resolveTask: (value: boolean) => void = () => undefined;
    const { handlers } = renderCrm();
    handlers.onCreateReminderTask.mockImplementation(
      () =>
        new Promise<boolean>((resolve) => {
          resolveTask = resolve;
        })
    );
    const reminders = screen.getByLabelText('CRM Follow-Up and Deposit Reminders');

    fireEvent.click(within(reminders).getAllByRole('button', { name: 'Add Workspace Task' })[0]);
    expect(await within(reminders).findByText('Adding...')).toBeTruthy();
    resolveTask(true);
    expect(await within(reminders).findByText('Add Workspace Task')).toBeTruthy();
    expect(handlers.onCreateReminderTask).toHaveBeenCalledWith(
      'Rabbit',
      expect.objectContaining({ entityType: expect.any(String), title: expect.any(String) })
    );

    fireEvent.click(within(reminders).getByRole('button', { name: 'Contacted Today' }));
    expect(handlers.onSaveWaitlistEntry).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'w1', lastContactedDateIso: TODAY })
    );

    fireEvent.click(within(reminders).getByRole('button', { name: 'Record Payment' }));
    expect(screen.getByRole('dialog').textContent).toContain('Record Payment — SA-0001');
  });
});

describe('ClientCrmScreen reservations', () => {
  it('searches every reservation field and narrows the list by status', () => {
    renderCrm();
    const search = screen.getByLabelText('Search CRM records');

    fireEvent.change(search, { target: { value: 'SA-0002' } });
    expect(screen.getByText('Ben Carter')).toBeTruthy();
    expect(screen.queryByText('SA-0001')).toBeNull();

    fireEvent.change(search, { target: { value: 'Deliver at the fair' } });
    expect(screen.getByText('SA-0001')).toBeTruthy();
    expect(screen.queryByText('SA-0002')).toBeNull();

    fireEvent.change(search, { target: { value: '' } });
    fireEvent.change(screen.getByLabelText('Filter reservations by status'), {
      target: { value: 'pending_deposit' },
    });
    expect(screen.getByText('No reservations match the current filter.')).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Filter reservations by status'), {
      target: { value: 'completed' },
    });
    expect(screen.getByText('SA-0002')).toBeTruthy();
    expect(screen.queryByText('SA-0001')).toBeNull();
  });

  it('records a deposit payment and lets the financial status follow it', async () => {
    const { handlers } = renderCrm();
    const article = reservationArticle('SA-0001');
    fireEvent.click(within(article).getByRole('button', { name: 'Record Payment' }));

    const dialog = screen.getByRole('dialog');
    const amount = within(dialog).getByLabelText(/Payment Received/) as HTMLInputElement;
    expect(amount.value).toBe('30.00');

    fireEvent.change(amount, { target: { value: '12.34' } });
    fireEvent.change(within(dialog).getByPlaceholderText('Venmo, Zelle, Cash, Check...'), {
      target: { value: 'Venmo' },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Apply Payment' }));

    await waitFor(() =>
      expect(handlers.onSaveReservation).toHaveBeenCalledWith(
        expect.objectContaining({
          id: 'r1',
          depositPaidCents: 3234,
          depositPaidDateIso: TODAY,
          paymentMethod: 'Venmo',
          status: 'Deposit Paid',
        })
      )
    );
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('refuses a zero-amount payment without writing', async () => {
    const { handlers } = renderCrm();
    fireEvent.click(
      within(reservationArticle('SA-0001')).getByRole('button', { name: 'Record Payment' })
    );
    const dialog = screen.getByRole('dialog');
    const amount = within(dialog).getByLabelText(/Payment Received/) as HTMLInputElement;
    fireEvent.change(amount, { target: { value: '0' } });
    const form = within(dialog).getByRole('button', { name: 'Apply Payment' }).closest('form');
    if (!form) throw new Error('payment form missing');

    fireEvent.submit(form);
    await waitFor(() => expect(handlers.onSaveReservation).not.toHaveBeenCalled());
    expect(screen.getByRole('dialog').textContent).toContain('Record Payment — SA-0001');
  });

  it('completes a hand-off sale with the sold and ledger toggles', async () => {
    const { handlers } = renderCrm();
    const article = reservationArticle('SA-0001');
    fireEvent.click(within(article).getByRole('button', { name: 'Complete Sale' }));

    const dialog = screen.getByRole('dialog');
    const markSold = within(dialog).getByLabelText(
      'Mark linked animal status as Sold & record buyer'
    ) as HTMLInputElement;
    expect(markSold.checked).toBe(true);
    fireEvent.click(markSold);
    const ledger = within(dialog).getByLabelText(/income entry in Economics Ledger/) as HTMLInputElement;
    expect(ledger.checked).toBe(true);

    fireEvent.click(within(dialog).getByRole('button', { name: 'Complete Sale' }));
    await waitFor(() =>
      expect(handlers.onCompleteReservationSale).toHaveBeenCalledWith(
        expect.objectContaining({
          reservationId: 'r1',
          markAnimalSold: false,
          recordLedgerIncome: true,
          completedDateIso: TODAY,
        })
      )
    );
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('keeps the hand-off dialog open when the sale is refused', async () => {
    const { handlers } = renderCrm();
    handlers.onCompleteReservationSale.mockResolvedValue(false);
    fireEvent.click(
      within(reservationArticle('SA-0001')).getByRole('button', { name: 'Complete Sale' })
    );
    const dialog = screen.getByRole('dialog');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Complete Sale' }));

    await waitFor(() => expect(handlers.onCompleteReservationSale).toHaveBeenCalled());
    expect(screen.getByRole('dialog').textContent).toContain('Complete Handoff & Sale');
  });

  it('previews the generated sales agreement and closes it', () => {
    renderCrm();
    fireEvent.click(
      within(reservationArticle('SA-0001')).getByRole('button', { name: 'Sales Agreement' })
    );

    const preview = screen.getByRole('dialog', { name: /Sales Agreement — SA-0001/ });
    const frame = preview.querySelector('iframe');
    expect(frame?.getAttribute('srcdoc') ?? '').toContain('Clover');

    fireEvent.click(screen.getAllByLabelText('Close preview')[0]);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('edits a reservation and deletes it after a second confirming click', async () => {
    const { handlers } = renderCrm();
    const article = reservationArticle('SA-0001');

    fireEvent.click(within(article).getByRole('button', { name: 'Edit' }));
    const dialog = screen.getByRole('dialog');
    expect(dialog.textContent).toContain('Edit Reservation & Deposit');
    fireEvent.change(within(dialog).getByLabelText('Total Price (USD)'), {
      target: { value: '250.00' },
    });
    fireEvent.change(within(dialog).getByLabelText('Status'), {
      target: { value: 'Pending Deposit' },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save Reservation' }));
    await waitFor(() =>
      expect(handlers.onSaveReservation).toHaveBeenCalledWith(
        expect.objectContaining({ id: 'r1', totalPriceCents: 25000, status: 'Pending Deposit' })
      )
    );
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

    fireEvent.click(within(article).getByRole('button', { name: 'Delete' }));
    expect(within(article).getByRole('button', { name: 'Confirm Delete' })).toBeTruthy();
    fireEvent.click(within(article).getByRole('button', { name: 'Confirm Delete' }));
    await waitFor(() => expect(handlers.onDeleteReservation).toHaveBeenCalledWith('r1'));
  });
});

describe('ClientCrmScreen waitlist', () => {
  it('matches unreserved stock and promotes a match into a reservation', () => {
    renderCrm();
    fireEvent.click(screen.getByRole('tab', { name: /Buyer Waitlist/ }));
    const article = screen.getByText('Queue #1').closest('article') as HTMLElement;
    fireEvent.click(within(article).getByRole('button', { name: 'Match Stock' }));

    expect(within(article).getByText('Hide Matches')).toBeTruthy();
    expect(within(article).getByText(/Unreserved Herd & Pairing Matches \(1\)/)).toBeTruthy();
    fireEvent.click(within(article).getByRole('button', { name: 'Promote to Hold' }));

    const dialog = screen.getByRole('dialog');
    expect(dialog.textContent).toContain('New Animal / Litter Reservation');
    expect((within(dialog).getByLabelText(/Reserved Animal/) as HTMLInputElement).value).toBe(
      'Juniper (#J-2)'
    );
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('edits the queue rank, budget and saved client of an inquiry', async () => {
    const { handlers } = renderCrm();
    fireEvent.click(screen.getByRole('tab', { name: /Buyer Waitlist/ }));
    const article = screen.getByText('Queue #1').closest('article') as HTMLElement;
    fireEvent.click(within(article).getByRole('button', { name: 'Edit' }));

    const dialog = screen.getByRole('dialog');
    expect(dialog.textContent).toContain('Edit Waitlist Inquiry');
    fireEvent.change(within(dialog).getByLabelText('Queue Rank'), { target: { value: '3' } });
    fireEvent.change(within(dialog).getByLabelText('Max Budget (USD)'), {
      target: { value: '250.50' },
    });
    fireEvent.change(within(dialog).getByLabelText('Saved Client'), { target: { value: 'cc2' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save Waitlist' }));

    await waitFor(() =>
      expect(handlers.onSaveWaitlistEntry).toHaveBeenCalledWith(
        expect.objectContaining({
          id: 'w1',
          priorityRank: 3,
          maxBudgetCents: 25050,
          clientId: 'cc2',
          clientName: 'Ben Carter',
        })
      )
    );
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });
});

describe('ClientCrmScreen client directory', () => {
  it('requires a name, then saves a new contact with parsed tags', async () => {
    const { handlers } = renderCrm();
    fireEvent.click(screen.getByRole('button', { name: 'New Client' }));
    const dialog = screen.getByRole('dialog');
    expect(dialog.textContent).toContain('New Client Contact');

    fireEvent.click(within(dialog).getByRole('button', { name: 'Save Client' }));
    expect(handlers.onSaveClient).not.toHaveBeenCalled();

    fireEvent.change(within(dialog).getByLabelText('Full Name *'), {
      target: { value: 'Cora Fields' },
    });
    fireEvent.change(within(dialog).getByLabelText('Ranch / Herd Name'), {
      target: { value: 'Clover Hill' },
    });
    fireEvent.change(within(dialog).getByLabelText('Tags (comma-separated)'), {
      target: { value: 'repeat buyer, show home' },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save Client' }));

    await waitFor(() =>
      expect(handlers.onSaveClient).toHaveBeenCalledWith(
        expect.objectContaining({
          species: 'Rabbit',
          fullName: 'Cora Fields',
          ranchOrHerdName: 'Clover Hill',
          tags: ['repeat buyer', 'show home'],
          preferredContact: 'sms',
          clientKind: 'pet_buyer',
        })
      )
    );
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('filters by client type, prefills the editor and deletes after confirmation', async () => {
    const { handlers } = renderCrm();
    fireEvent.click(screen.getByRole('tab', { name: /Client Directory/ }));
    const kindFilter = screen.getByLabelText('Filter clients by type');

    fireEvent.change(kindFilter, { target: { value: 'youth_4h_ffa' } });
    expect(screen.getByText('Ada Lovelace')).toBeTruthy();
    expect(screen.queryByText('Ben Carter')).toBeNull();

    fireEvent.change(kindFilter, { target: { value: 'pet_buyer' } });
    expect(screen.getByText('Ben Carter')).toBeTruthy();
    expect(screen.queryByText('Ada Lovelace')).toBeNull();

    fireEvent.change(kindFilter, { target: { value: 'all' } });
    fireEvent.click(screen.getByLabelText('Edit Ada Lovelace'));
    const dialog = screen.getByRole('dialog');
    expect(dialog.textContent).toContain('Edit Client Contact');
    expect((within(dialog).getByLabelText('Phone') as HTMLInputElement).value).toBe('555-0100');
    expect((within(dialog).getByLabelText('Tags (comma-separated)') as HTMLInputElement).value).toBe(
      'repeat buyer'
    );
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));

    const card = screen.getByText('Ada Lovelace').closest('article') as HTMLElement;
    const buttons = within(card).getAllByRole('button');
    fireEvent.click(buttons[buttons.length - 1]);
    fireEvent.click(within(card).getByRole('button', { name: 'Confirm' }));
    await waitFor(() => expect(handlers.onDeleteClient).toHaveBeenCalledWith('cc1'));
  });
});
