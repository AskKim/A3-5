// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Tier A render coverage for the CRM's remaining surface: every field of the client, waitlist and
 * reservation writers (including the prefills each entry point supplies and the refused-save
 * paths), the queue/status filters and contact searches behind the three tabs, the empty-state
 * openers, the payment date/method the breeder records, and the litter agreement's sire/dam and
 * active-withdrawal disclosure.
 */

import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { render } from './support/hostUiRender';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ClientCrmScreen } from '../ClientCrmScreen';
import type { ActiveSpeciesData } from '../../hooks/workspaceStore/storeFacades';
import type { WorkspaceSnapshot } from '../../domain/models';
import { todayDateIso } from '../../domain/models';
import { parseWorkspaceBackupJson } from '../../domain/syncAndExports';
import { makeAnimal, makeSettings, makeSpeciesProfile } from '../../domain/__tests__/testFixtures';
import { activeDataFrom } from './activeSpeciesDataFixture';

const mocks = vi.hoisted(() => ({
  downloadTextFile: vi.fn(async (): Promise<void> => undefined),
}));

vi.mock('@utils/webFileActions', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@utils/webFileActions')>();
  return { ...actual, downloadTextFile: mocks.downloadTextFile };
});

// Pin the calendar date the screen defaults to. The suite compares persisted dates against TODAY, so a
// run that crosses midnight between the module load and a render would otherwise compare two days.
// Only `Date` is faked: timers stay real, so the dialog waits and `findBy` queries behave as usual.
// Faked per test and restored after each one, so the suite never leaks fake timers into later files.
let TODAY = '';

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-12-10T12:00:00.000Z'));
  TODAY = todayDateIso();
});

function crmSnapshot(): WorkspaceSnapshot {
  const raw = {
    settings: makeSettings(),
    speciesProfiles: [makeSpeciesProfile('Rabbit')],
    animals: [
      makeAnimal('a1', { name: 'Riley', sex: 'Male', tattoo: 'R-1' }),
      makeAnimal('a2', { name: 'Daisy', sex: 'Female', tattoo: 'D-2' }),
      makeAnimal('a3', { name: 'Clover', sex: 'Male', tattoo: 'C-3' }),
      makeAnimal('a8', { name: 'Old Retired', status: 'Archived', tattoo: 'OLD-8' }),
      makeAnimal('a9', { name: 'Ghost Sold', status: 'Sold', tattoo: 'S-9' }),
    ],
    breedings: [
      {
        id: 'b1',
        species: 'Rabbit',
        sireId: 'a1',
        damId: 'a2',
        sireName: 'Riley',
        damName: 'Daisy',
        bredDateIso: '2026-04-01',
        expectedDueDateIso: '2026-05-01',
        actualBirthDateIso: '',
        status: 'Active',
        notes: 'Spring litter',
      },
      {
        id: 'b2',
        species: 'Rabbit',
        sireId: 'a3',
        damId: 'a2',
        sireName: 'Clover',
        damName: 'Daisy',
        bredDateIso: '2026-01-01',
        expectedDueDateIso: '2026-02-01',
        actualBirthDateIso: '2026-02-01',
        status: 'Weaned',
        notes: 'Winter litter',
      },
    ],
    careLogs: [
      {
        id: 'cl1',
        species: 'Rabbit',
        animalId: 'a3',
        dateIso: '2026-11-01',
        type: 'Health / Vet',
        title: 'Respiratory treatment',
        weightGrams: 0,
        showLegEarned: false,
        medicationName: 'Oxytetracycline',
        dosage: '1 ml',
        withdrawalDays: 30,
        withdrawalClearDateIso: '2099-01-01',
        notes: 'Keep out of the meat pen',
      },
    ],
    clientContacts: [
      {
        id: 'cc1',
        species: 'Rabbit',
        fullName: 'Ada Lovelace',
        ranchOrHerdName: 'Lovelace Acres',
        preferredContact: 'text',
        clientKind: 'FFA family',
        phone: '555-0100',
        email: 'ada@example.test',
        cityState: 'Anytown, ST',
        tags: ['repeat buyer'],
        notes: 'Pickup at the fair',
      },
      { id: 'cc2', species: 'Rabbit', fullName: 'Ben Carter', tags: [] },
      {
        id: 'cc3',
        species: 'Rabbit',
        fullName: 'Dana Show',
        preferredContact: 'phone',
        clientKind: 'Show & Breeding Program',
        tags: [],
      },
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
        desiredVariety: 'Red',
        preferredBreedingId: 'b1',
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
      {
        id: 'w3',
        species: 'Rabbit',
        clientId: 'cc1',
        priorityRank: 3,
        status: 'fulfilled',
        intent: 'pet',
        inquiryDateIso: '2026-05-03',
      },
      {
        id: 'w4',
        species: 'Rabbit',
        clientId: 'cc2',
        priorityRank: 4,
        status: 'paused',
        intent: 'pet',
        inquiryDateIso: '2026-05-04',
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
      {
        id: 'r4',
        species: 'Rabbit',
        clientId: 'cc1',
        clientName: 'Ada Lovelace',
        agreementNumber: 'SA-0004',
        status: 'deposit paid',
        reservedDateIso: '2026-05-13',
        totalPriceCents: 18000,
        depositRequiredCents: 4000,
        depositPaidCents: 4000,
        breedingId: 'b1',
        pickOrder: 2,
        itemLabel: '1st Pick Buck from Spring Litter',
      },
      {
        id: 'r5',
        species: 'Rabbit',
        clientId: 'cc2',
        clientName: 'Ben Carter',
        agreementNumber: 'SA-0005',
        status: 'paid in full',
        reservedDateIso: '2026-05-14',
        totalPriceCents: 12000,
        depositPaidCents: 12000,
        paymentMethod: 'Venmo',
        itemLabel: 'Willow Pending Pickup',
      },
    ],
  };
  return parseWorkspaceBackupJson(JSON.stringify(raw), makeSettings());
}

function renderCrm(overrides: Partial<ActiveSpeciesData> = {}) {
  const snapshot = crmSnapshot();
  const activeData = { ...activeDataFrom(snapshot), ...overrides };
  const handlers = {
    onBackToHub: vi.fn(),
    onOpenAnimal: vi.fn(),
    onOpenReports: vi.fn(),
    onSaveClient: vi.fn(async () => 'new-client' as string | null),
    onDeleteClient: vi.fn(async () => undefined),
    onSaveWaitlistEntry: vi.fn(async () => 'new-waitlist' as string | null),
    onDeleteWaitlistEntry: vi.fn(async () => undefined),
    onSaveReservation: vi.fn(async () => 'new-reservation' as string | null),
    onDeleteReservation: vi.fn(async () => undefined),
    onCompleteReservationSale: vi.fn(async () => true),
    onCreateReminderTask: vi.fn(async () => true),
  };
  render(<ClientCrmScreen activeData={activeData} settings={snapshot.settings} {...handlers} />);
  return { snapshot, handlers };
}

const reservationArticle = (agreement: string) =>
  screen.getByText(agreement).closest('article') as HTMLElement;

const waitlistArticle = (rank: string) =>
  screen.getByText(`Queue #${rank}`).closest('article') as HTMLElement;

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  mocks.downloadTextFile.mockReset().mockResolvedValue(undefined);
});

describe('ClientCrmScreen client writer', () => {
  it('saves every contact field of a new client', async () => {
    const { handlers } = renderCrm();
    fireEvent.click(screen.getByRole('button', { name: 'New Client' }));

    const dialog = screen.getByRole('dialog');
    expect(dialog.textContent).toContain('New Client Contact');
    fireEvent.change(within(dialog).getByLabelText('Full Name *'), {
      target: { value: 'Cora Fields' },
    });
    fireEvent.change(within(dialog).getByLabelText('Ranch / Herd Name'), {
      target: { value: 'Clover Hill' },
    });
    fireEvent.change(within(dialog).getByLabelText('Client Type'), {
      target: { value: 'show_breeder' },
    });
    fireEvent.change(within(dialog).getByLabelText('Phone'), {
      target: { value: '555-0199' },
    });
    fireEvent.change(within(dialog).getByLabelText('Email'), {
      target: { value: 'cora@example.test' },
    });
    fireEvent.change(within(dialog).getByLabelText('Preferred Contact'), {
      target: { value: 'email' },
    });
    fireEvent.change(within(dialog).getByLabelText('City / State'), {
      target: { value: 'Sampleton, ST' },
    });
    fireEvent.change(within(dialog).getByLabelText('Pickup / Shipping Address'), {
      target: { value: '12 County Road' },
    });
    fireEvent.change(within(dialog).getByLabelText('Tags (comma-separated)'), {
      target: { value: 'repeat buyer, transport' },
    });
    fireEvent.change(within(dialog).getByLabelText('Notes'), {
      target: { value: 'Prefers Saturday pickup' },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save Client' }));

    await waitFor(() =>
      expect(handlers.onSaveClient).toHaveBeenCalledWith(
        expect.objectContaining({
          id: undefined,
          species: 'Rabbit',
          fullName: 'Cora Fields',
          ranchOrHerdName: 'Clover Hill',
          clientKind: 'show_breeder',
          phone: '555-0199',
          email: 'cora@example.test',
          preferredContact: 'email',
          cityState: 'Sampleton, ST',
          shippingAddress: '12 County Road',
          tags: ['repeat buyer', 'transport'],
          notes: 'Prefers Saturday pickup',
        })
      )
    );
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('prefills an edit, keeps the identifier and saves the changed contact preferences', async () => {
    const { handlers } = renderCrm();
    fireEvent.click(screen.getByRole('tab', { name: /Client Directory/ }));
    fireEvent.click(screen.getByLabelText('Edit Ada Lovelace'));

    const dialog = screen.getByRole('dialog');
    expect(dialog.textContent).toContain('Edit Client Contact');
    fireEvent.change(within(dialog).getByLabelText('Ranch / Herd Name'), {
      target: { value: 'Lovelace Show Barn' },
    });
    fireEvent.change(within(dialog).getByLabelText('Preferred Contact'), {
      target: { value: 'in_person' },
    });
    fireEvent.change(within(dialog).getByLabelText('City / State'), {
      target: { value: 'Exampleville, ST' },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save Client' }));

    await waitFor(() =>
      expect(handlers.onSaveClient).toHaveBeenCalledWith(
        expect.objectContaining({
          id: 'cc1',
          ranchOrHerdName: 'Lovelace Show Barn',
          preferredContact: 'in_person',
          cityState: 'Exampleville, ST',
          phone: '555-0100',
          email: 'ada@example.test',
          tags: ['repeat buyer'],
        })
      )
    );
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('shows the save in progress and keeps the form open when the writer refuses', async () => {
    let resolveSave: (value: string | null) => void = () => undefined;
    const { handlers } = renderCrm();
    handlers.onSaveClient.mockImplementation(
      () =>
        new Promise<string | null>((resolve) => {
          resolveSave = resolve;
        })
    );
    fireEvent.click(screen.getByRole('button', { name: 'New Client' }));
    const dialog = screen.getByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText('Full Name *'), {
      target: { value: 'Unlucky Writer' },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save Client' }));

    expect(await within(dialog).findByText('Saving...')).toBeTruthy();
    resolveSave(null);
    expect(await within(dialog).findByText('Save Client')).toBeTruthy();
    expect(screen.getByRole('dialog').textContent).toContain('New Client Contact');
  });
});

describe('ClientCrmScreen waitlist writer', () => {
  it('prefills a show-breeder inquiry and saves every matching criterion', async () => {
    const { handlers } = renderCrm();
    fireEvent.click(screen.getByRole('tab', { name: /Client Directory/ }));
    const card = screen.getByText('Dana Show').closest('article') as HTMLElement;
    fireEvent.click(within(card).getByRole('button', { name: '+ Waitlist' }));

    const dialog = screen.getByRole('dialog');
    expect(dialog.textContent).toContain('New Buyer Waitlist Inquiry');
    expect((within(dialog).getByLabelText('Buyer Name *') as HTMLInputElement).value).toBe(
      'Dana Show'
    );
    expect((within(dialog).getByLabelText('Buyer Intent') as HTMLSelectElement).value).toBe(
      'Show / Breeding'
    );
    expect((within(dialog).getByLabelText('Queue Rank') as HTMLInputElement).value).toBe('5');
    expect((within(dialog).getByLabelText('Inquiry Date') as HTMLInputElement).value).toBe(TODAY);

    fireEvent.change(within(dialog).getByLabelText('Status'), {
      target: { value: 'Matched' },
    });
    fireEvent.change(within(dialog).getByLabelText('Preferred Sex'), {
      target: { value: 'Female' },
    });
    fireEvent.change(within(dialog).getByLabelText('Desired Breed'), {
      target: { value: 'Californian' },
    });
    fireEvent.change(within(dialog).getByLabelText('Desired Variety / Color'), {
      target: { value: 'Himalayan' },
    });
    fireEvent.change(within(dialog).getByLabelText('Preferred Pairing / Litter'), {
      target: { value: 'b1' },
    });
    fireEvent.change(within(dialog).getByLabelText('Follow-Up Reminder Date'), {
      target: { value: '2027-02-01' },
    });
    fireEvent.change(within(dialog).getByLabelText('Needed By Date'), {
      target: { value: '2027-03-01' },
    });
    fireEvent.change(within(dialog).getByLabelText('Max Budget (USD)'), {
      target: { value: '500' },
    });
    fireEvent.change(within(dialog).getByLabelText('Notes'), {
      target: { value: 'Wants a broken-pattern doe' },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save Waitlist' }));

    await waitFor(() =>
      expect(handlers.onSaveWaitlistEntry).toHaveBeenCalledWith(
        expect.objectContaining({
          id: undefined,
          species: 'Rabbit',
          clientId: 'cc3',
          clientName: 'Dana Show',
          priorityRank: 5,
          status: 'Matched',
          intent: 'Show / Breeding',
          preferredSex: 'Female',
          desiredBreed: 'Californian',
          desiredVariety: 'Himalayan',
          preferredBreedingId: 'b1',
          requestedByDateIso: '2027-03-01',
          inquiryDateIso: TODAY,
          followUpDateIso: '2027-02-01',
          lastContactedDateIso: TODAY,
          maxBudgetCents: 50000,
          notes: 'Wants a broken-pattern doe',
        })
      )
    );
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('turns a waiting inquiry into a reservation that keeps its pick description and budget', async () => {
    const { handlers } = renderCrm();
    fireEvent.click(screen.getByRole('tab', { name: /Buyer Waitlist/ }));
    fireEvent.click(within(waitlistArticle('1')).getByRole('button', { name: 'Reserve' }));

    const dialog = screen.getByRole('dialog');
    expect(dialog.textContent).toContain('New Animal / Litter Reservation');
    expect((within(dialog).getByLabelText('Buyer Name *') as HTMLInputElement).value).toBe(
      'Ada Lovelace'
    );
    expect(
      (within(dialog).getByLabelText('Reserved Animal / Litter Pick Description *') as HTMLInputElement)
        .value
    ).toBe('New Zealand Red Female Pick');
    expect((within(dialog).getByLabelText('Total Price (USD)') as HTMLInputElement).value).toBe(
      '150.00'
    );
    expect((within(dialog).getByLabelText('Linked Pairing / Litter') as HTMLSelectElement).value).toBe(
      'b1'
    );
    expect((within(dialog).getByLabelText('Notes') as HTMLTextAreaElement).value).toBe(
      'Wants a red doe'
    );

    fireEvent.change(within(dialog).getByLabelText('Status'), {
      target: { value: 'Ready for Pickup' },
    });
    fireEvent.change(within(dialog).getByLabelText('Deposit Required (USD)'), {
      target: { value: '25.00' },
    });
    fireEvent.change(within(dialog).getByLabelText('Deposit / Payments Paid (USD)'), {
      target: { value: '10.00' },
    });
    fireEvent.change(within(dialog).getByLabelText('Payment Method'), {
      target: { value: 'Venmo' },
    });
    fireEvent.change(within(dialog).getByLabelText('Deposit Due Date'), {
      target: { value: '2027-01-15' },
    });
    fireEvent.change(within(dialog).getByLabelText('Hold Expires Date'), {
      target: { value: '2027-01-20' },
    });
    fireEvent.change(within(dialog).getByLabelText('Balance Reminder Date'), {
      target: { value: '2027-01-25' },
    });
    fireEvent.change(within(dialog).getByLabelText('Scheduled Pickup Date'), {
      target: { value: '2027-02-01' },
    });
    fireEvent.change(within(dialog).getByLabelText('Custom Deposit Terms (Optional)'), {
      target: { value: 'Non-refundable after 30 days.' },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save Reservation' }));

    await waitFor(() =>
      expect(handlers.onSaveReservation).toHaveBeenCalledWith(
        expect.objectContaining({
          id: undefined,
          waitlistEntryId: 'w1',
          clientId: 'cc1',
          clientName: 'Ada Lovelace',
          breedingId: 'b1',
          status: 'Ready for Pickup',
          reservedDateIso: TODAY,
          totalPriceCents: 15000,
          depositRequiredCents: 2500,
          depositPaidCents: 1000,
          paymentMethod: 'Venmo',
          depositDueDateIso: '2027-01-15',
          holdExpiresDateIso: '2027-01-20',
          balanceReminderDateIso: '2027-01-25',
          pickupScheduledDateIso: '2027-02-01',
          termsSummary: 'Non-refundable after 30 days.',
          completedDateIso: '',
        })
      )
    );
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('keeps the inquiry form open when its writer refuses', async () => {
    const { handlers } = renderCrm();
    handlers.onSaveWaitlistEntry.mockResolvedValue(null);
    fireEvent.click(screen.getByRole('button', { name: 'Add Waitlist' }));
    const dialog = screen.getByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText('Buyer Name *'), {
      target: { value: 'Refused Buyer' },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save Waitlist' }));

    await waitFor(() => expect(handlers.onSaveWaitlistEntry).toHaveBeenCalled());
    expect(screen.getByRole('dialog').textContent).toContain('New Buyer Waitlist Inquiry');
  });
});

describe('ClientCrmScreen reservation writer', () => {
  it('opens a blank reservation with the next agreement number and only sellable stock', async () => {
    renderCrm();
    fireEvent.click(screen.getByRole('button', { name: 'New Reservation' }));

    const dialog = screen.getByRole('dialog');
    expect(dialog.textContent).toContain('New Animal / Litter Reservation');
    expect((within(dialog).getByLabelText('Agreement #') as HTMLInputElement).value).toBe(
      'SA-0006'
    );
    const stock = within(dialog).getByLabelText('Linked Animal');
    expect(within(stock).queryByRole('option', { name: /Ghost Sold/ })).toBeNull();
    expect(within(stock).queryByRole('option', { name: /Old Retired/ })).toBeNull();
    expect(within(stock).getByRole('option', { name: /Clover/ })).toBeTruthy();
    expect(within(stock).queryByRole('option', { name: /Daisy/ })).toBeTruthy();

    const pairings = within(dialog).getByLabelText('Linked Pairing / Litter');
    expect(within(pairings).getByRole('option', { name: /Riley × Daisy \(Bred\)/ })).toBeTruthy();
    expect(within(pairings).getByRole('option', { name: /Clover × Daisy \(Weaned\)/ })).toBeTruthy();
  });

  it('writes an animal-linked reservation with parsed money and a completion date', async () => {
    const { handlers } = renderCrm();
    fireEvent.click(screen.getByRole('button', { name: 'New Reservation' }));
    const dialog = screen.getByRole('dialog');

    fireEvent.change(within(dialog).getByLabelText('Saved Client'), {
      target: { value: 'cc2' },
    });
    expect((within(dialog).getByLabelText('Buyer Name *') as HTMLInputElement).value).toBe(
      'Ben Carter'
    );
    fireEvent.change(within(dialog).getByLabelText('Linked Animal'), {
      target: { value: 'a2' },
    });
    expect(
      (within(dialog).getByLabelText('Reserved Animal / Litter Pick Description *') as HTMLInputElement)
        .value
    ).toBe('Daisy (#D-2)');
    fireEvent.change(within(dialog).getByLabelText('Status'), {
      target: { value: 'Picked Up / Completed' },
    });
    fireEvent.change(within(dialog).getByLabelText('Total Price (USD)'), {
      target: { value: '250.00' },
    });
    fireEvent.change(within(dialog).getByLabelText('Deposit Required (USD)'), {
      target: { value: '50.00' },
    });
    fireEvent.change(within(dialog).getByLabelText('Deposit / Payments Paid (USD)'), {
      target: { value: '75.50' },
    });
    fireEvent.change(within(dialog).getByLabelText('Payment Method'), {
      target: { value: 'Check' },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save Reservation' }));

    await waitFor(() =>
      expect(handlers.onSaveReservation).toHaveBeenCalledWith(
        expect.objectContaining({
          clientId: 'cc2',
          clientName: 'Ben Carter',
          animalId: 'a2',
          itemLabel: 'Daisy (#D-2)',
          status: 'Picked Up / Completed',
          completedDateIso: TODAY,
          reservedDateIso: TODAY,
          totalPriceCents: 25000,
          depositRequiredCents: 5000,
          depositPaidCents: 7550,
          paymentMethod: 'Check',
        })
      )
    );
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('keeps the reservation form open when its writer refuses', async () => {
    const { handlers } = renderCrm();
    handlers.onSaveReservation.mockResolvedValue(null);
    fireEvent.click(screen.getByRole('button', { name: 'New Reservation' }));
    const dialog = screen.getByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText('Buyer Name *'), {
      target: { value: 'Refused Reservation' },
    });
    fireEvent.change(
      within(dialog).getByLabelText('Reserved Animal / Litter Pick Description *'),
      { target: { value: 'Pick #9' } }
    );
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save Reservation' }));

    await waitFor(() => expect(handlers.onSaveReservation).toHaveBeenCalled());
    expect(screen.getByRole('dialog').textContent).toContain('New Animal / Litter Reservation');
  });

  it('prints a litter agreement with the pairing sire and dam', async () => {
    renderCrm();
    fireEvent.click(
      within(reservationArticle('SA-0004')).getByRole('button', { name: 'Sales Agreement' })
    );

    const preview = await screen.findByRole('dialog', { name: /Sales Agreement — SA-0004/ });
    const html = preview.querySelector('iframe')?.getAttribute('srcdoc') ?? '';
    expect(html).toContain('Riley');
    expect(html).toContain('Daisy');
    expect(html).not.toContain('ACTIVE MEDICATION WITHDRAWAL DISCLOSURE');

    fireEvent.click(screen.getAllByLabelText('Close preview')[0]);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('discloses an active medication withdrawal on the agreement and the sale form', async () => {
    renderCrm();
    fireEvent.click(
      within(reservationArticle('SA-0001')).getByRole('button', { name: 'Sales Agreement' })
    );
    const preview = await screen.findByRole('dialog', { name: /Sales Agreement — SA-0001/ });
    const html = preview.querySelector('iframe')?.getAttribute('srcdoc') ?? '';
    expect(html).toContain('ACTIVE MEDICATION WITHDRAWAL DISCLOSURE');
    expect(html).toContain('Oxytetracycline');
    fireEvent.click(screen.getAllByLabelText('Close preview')[0]);

    fireEvent.click(
      within(reservationArticle('SA-0001')).getByRole('button', { name: 'Complete Sale' })
    );
    const dialog = screen.getByRole('dialog');
    expect(dialog.textContent).toContain('Active Medication Withdrawal');
    expect(dialog.textContent).toContain('Oxytetracycline');
  });

  it('records a payment on the breeder-chosen date and method', async () => {
    const { handlers } = renderCrm();
    fireEvent.click(
      within(reservationArticle('SA-0001')).getByRole('button', { name: 'Record Payment' })
    );
    const dialog = screen.getByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText('Payment Date'), {
      target: { value: '2026-11-20' },
    });
    fireEvent.change(within(dialog).getByLabelText('Payment Method'), {
      target: { value: 'Check' },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Apply Payment' }));

    await waitFor(() =>
      expect(handlers.onSaveReservation).toHaveBeenCalledWith(
        expect.objectContaining({
          id: 'r1',
          depositPaidCents: 5000,
          depositPaidDateIso: '2026-11-20',
          paymentMethod: 'Check',
          status: 'Deposit Paid',
        })
      )
    );
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('saves a reservation whose pick order came from the stored litter hold', async () => {
    const { handlers } = renderCrm();
    fireEvent.click(within(reservationArticle('SA-0004')).getByRole('button', { name: 'Edit' }));
    const dialog = screen.getByRole('dialog');
    expect(dialog.textContent).toContain('Edit Reservation & Deposit');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save Reservation' }));

    await waitFor(() =>
      expect(handlers.onSaveReservation).toHaveBeenCalledWith(
        expect.objectContaining({ id: 'r4', breedingId: 'b1', pickOrder: 2 })
      )
    );
  });
});

describe('ClientCrmScreen dialog controls', () => {
  it('closes each dialog from its own control', () => {
    renderCrm();

    fireEvent.click(screen.getByRole('button', { name: 'New Client' }));
    fireEvent.click(screen.getByLabelText('Close client modal'));
    expect(screen.queryByRole('dialog')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Add Waitlist' }));
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('dialog')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'New Reservation' }));
    fireEvent.click(screen.getByLabelText('Close reservation modal'));
    expect(screen.queryByRole('dialog')).toBeNull();

    fireEvent.click(
      within(reservationArticle('SA-0001')).getByRole('button', { name: 'Record Payment' })
    );
    fireEvent.click(screen.getByLabelText('Close payment modal'));
    expect(screen.queryByRole('dialog')).toBeNull();

    fireEvent.click(
      within(reservationArticle('SA-0001')).getByRole('button', { name: 'Complete Sale' })
    );
    fireEvent.click(screen.getByLabelText('Close complete sale modal'));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('opens the linked animal and deletes an inquiry after confirmation', async () => {
    const { handlers, snapshot } = renderCrm();
    fireEvent.click(
      within(reservationArticle('SA-0001')).getByRole('button', { name: 'Clover' })
    );
    expect(handlers.onOpenAnimal).toHaveBeenCalledWith('a3');

    fireEvent.click(screen.getByRole('tab', { name: /Buyer Waitlist/ }));
    const ben = waitlistArticle('2');
    fireEvent.click(within(ben).getByRole('button', { name: 'Delete' }));
    expect(within(ben).getByRole('button', { name: 'Confirm Delete' })).toBeTruthy();
    fireEvent.click(within(ben).getByRole('button', { name: 'Confirm Delete' }));
    await waitFor(() => expect(handlers.onDeleteWaitlistEntry).toHaveBeenCalledWith('w2'));
    expect(snapshot.waitlistEntries?.length).toBe(4);
  });

  it('reseats an inquiry and a reservation on a different saved client', async () => {
    const { handlers } = renderCrm();
    fireEvent.click(screen.getByRole('tab', { name: /Buyer Waitlist/ }));
    fireEvent.click(within(waitlistArticle('1')).getByRole('button', { name: 'Edit' }));
    const inquiry = screen.getByRole('dialog');
    fireEvent.change(within(inquiry).getByLabelText('Saved Client'), {
      target: { value: 'cc2' },
    });
    expect((within(inquiry).getByLabelText('Buyer Name *') as HTMLInputElement).value).toBe(
      'Ben Carter'
    );
    fireEvent.click(within(inquiry).getByRole('button', { name: 'Save Waitlist' }));
    await waitFor(() =>
      expect(handlers.onSaveWaitlistEntry).toHaveBeenCalledWith(
        expect.objectContaining({ id: 'w1', clientId: 'cc2', clientName: 'Ben Carter' })
      )
    );

    fireEvent.click(screen.getByRole('tab', { name: /Reservations & Deposits/ }));
    fireEvent.click(within(reservationArticle('SA-0004')).getByRole('button', { name: 'Edit' }));
    const reservation = screen.getByRole('dialog');
    fireEvent.change(within(reservation).getByLabelText('Saved Client'), {
      target: { value: 'cc3' },
    });
    expect((within(reservation).getByLabelText('Buyer Name *') as HTMLInputElement).value).toBe(
      'Dana Show'
    );
    fireEvent.change(within(reservation).getByLabelText('Notes'), {
      target: { value: 'Ship with the spring litter paperwork' },
    });
    fireEvent.click(within(reservation).getByRole('button', { name: 'Save Reservation' }));
    await waitFor(() =>
      expect(handlers.onSaveReservation).toHaveBeenCalledWith(
        expect.objectContaining({
          id: 'r4',
          clientId: 'cc3',
          clientName: 'Dana Show',
          notes: 'Ship with the spring litter paperwork',
        })
      )
    );
  });

  it('takes the completion date and ledger choice from the hand-off form', async () => {
    const { handlers } = renderCrm();
    fireEvent.click(
      within(reservationArticle('SA-0001')).getByRole('button', { name: 'Complete Sale' })
    );
    const dialog = screen.getByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText('Pickup / Completion Date'), {
      target: { value: '2026-11-30' },
    });
    fireEvent.click(
      within(dialog).getByLabelText(/income entry in Economics Ledger/) as HTMLInputElement
    );
    fireEvent.click(within(dialog).getByRole('button', { name: 'Complete Sale' }));

    await waitFor(() =>
      expect(handlers.onCompleteReservationSale).toHaveBeenCalledWith(
        expect.objectContaining({
          reservationId: 'r1',
          completedDateIso: '2026-11-30',
          recordLedgerIncome: false,
        })
      )
    );
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('starts a payment at an empty amount when nothing is outstanding', async () => {
    const { handlers } = renderCrm();
    fireEvent.click(
      within(reservationArticle('SA-0005')).getByRole('button', { name: 'Record Payment' })
    );
    const dialog = screen.getByRole('dialog');
    expect((within(dialog).getByLabelText(/Payment Received/) as HTMLInputElement).value).toBe('');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Apply Payment' }));
    await waitFor(() => expect(handlers.onSaveReservation).not.toHaveBeenCalled());
    expect(screen.getByRole('dialog').textContent).toContain('Record Payment — SA-0005');
  });
});

describe('ClientCrmScreen filters and empty states', () => {
  it('filters each queue status and finds inquiries through the saved client contact', () => {
    renderCrm();
    fireEvent.click(screen.getByRole('tab', { name: /Buyer Waitlist/ }));
    const status = screen.getByLabelText('Filter waitlist by status');

    fireEvent.change(status, { target: { value: 'deposited' } });
    expect(screen.getByText('Queue #2')).toBeTruthy();
    expect(screen.queryByText('Queue #1')).toBeNull();

    fireEvent.change(status, { target: { value: 'fulfilled' } });
    expect(screen.getByText('Queue #3')).toBeTruthy();
    expect(screen.queryByText('Queue #2')).toBeNull();

    fireEvent.change(status, { target: { value: 'paused_cancelled' } });
    expect(screen.getByText('Queue #4')).toBeTruthy();

    fireEvent.change(status, { target: { value: 'active_matched' } });
    expect(screen.getByText('Queue #1')).toBeTruthy();
    expect(screen.queryByText('Queue #4')).toBeNull();

    fireEvent.change(screen.getByLabelText('Search CRM records'), {
      target: { value: '555-0100' },
    });
    expect(screen.getByText('Queue #1')).toBeTruthy();
    expect(screen.queryByText('Queue #2')).toBeNull();
  });

  it('filters reservations by hold state and searches by the recorded payment method', () => {
    renderCrm();
    const status = screen.getByLabelText('Filter reservations by status');

    fireEvent.change(status, { target: { value: 'active' } });
    expect(screen.getByText('SA-0001')).toBeTruthy();
    expect(screen.queryByText('SA-0002')).toBeNull();
    expect(screen.queryByText('SA-0003')).toBeNull();

    fireEvent.change(status, { target: { value: 'paid_ready' } });
    expect(screen.getByText('SA-0005')).toBeTruthy();
    expect(screen.getByText('SA-0004')).toBeTruthy();
    expect(screen.queryByText('SA-0002')).toBeNull();

    fireEvent.change(status, { target: { value: 'all' } });
    fireEvent.change(screen.getByLabelText('Search CRM records'), {
      target: { value: 'venmo' },
    });
    expect(screen.getByText('SA-0005')).toBeTruthy();
    expect(screen.queryByText('SA-0001')).toBeNull();
  });

  it('filters the directory by type, tag and city and shows the empty state', () => {
    renderCrm();
    fireEvent.click(screen.getByRole('tab', { name: /Client Directory/ }));
    const kind = screen.getByLabelText('Filter clients by type');

    fireEvent.change(kind, { target: { value: 'commercial_meat' } });
    expect(screen.getByText('No buyer contacts match the current filter.')).toBeTruthy();

    fireEvent.change(kind, { target: { value: 'all' } });
    const search = screen.getByLabelText('Search CRM records');
    fireEvent.change(search, { target: { value: 'repeat buyer' } });
    expect(screen.getByText('Ada Lovelace')).toBeTruthy();
    expect(screen.queryByText('Dana Show')).toBeNull();

    fireEvent.change(search, { target: { value: 'Anytown' } });
    expect(screen.getByText('Ada Lovelace')).toBeTruthy();
    expect(screen.queryByText('Ben Carter')).toBeNull();
  });

  it('opens a first record from the reservations empty state', () => {
    renderCrm({ animalReservations: [] });
    expect(screen.getByText('No reservations yet.')).toBeTruthy();
    expect(screen.queryByText(/No reservations match the current filter/)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Create First Reservation' }));
    expect(screen.getByRole('dialog').textContent).toContain('New Animal / Litter Reservation');
  });

  it('opens a first record from the waitlist empty state', () => {
    renderCrm({ waitlistEntries: [] });
    fireEvent.click(screen.getByRole('tab', { name: /Buyer Waitlist/ }));
    expect(screen.getByText('No waitlist inquiries yet.')).toBeTruthy();
    expect(screen.queryByText(/No waitlist inquiries match the current filter/)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Add First Waitlist Inquiry' }));
    expect(screen.getByRole('dialog').textContent).toContain('New Buyer Waitlist Inquiry');
  });

  it('opens a first record from the client directory empty state', () => {
    renderCrm({ clientContacts: [] });
    fireEvent.click(screen.getByRole('tab', { name: /Client Directory/ }));
    expect(screen.getByText('No buyer contacts yet.')).toBeTruthy();
    expect(screen.queryByText(/No buyer contacts match the current filter/)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Add First Client' }));
    expect(screen.getByRole('dialog').textContent).toContain('New Client Contact');
  });
});
