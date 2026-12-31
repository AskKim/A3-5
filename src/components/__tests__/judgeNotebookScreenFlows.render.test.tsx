// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Judge's Notebook residual coverage: the Contracts & Bid Pipeline table, the card's contract and
 * fee actions, the year scope, both printable previews, the CSV hand-offs, the date-overlap banner
 * and the keep-records re-enable banner. The activation gate, KPI strip, filters, editors and
 * deletes are covered by `judgeNotebook.render.test.tsx` and are not repeated here.
 */

import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { JudgeNotebookScreen } from '../JudgeNotebookScreen';
import type { ActiveSpeciesData } from '../../hooks/workspaceStore/storeFacades';
import type {
  WorkspaceSnapshot,
  JudgeAssignment,
  JudgeClubContact,
  JudgeExpense,
} from '../../domain/models';
import {
  makeAnimal,
  makeEmptySnapshot,
  makeSettings,
  makeSpeciesProfile,
} from '../../domain/__tests__/testFixtures';
import { activeDataFrom } from './activeSpeciesDataFixture';
import { DialogShell as RealDialogShell } from '../DialogShell';
import { PrintPreviewModal as RealPrintPreviewModal } from '../PrintPreviewModal';

const mocks = vi.hoisted(() => ({
  download: vi.fn(async (..._args: unknown[]) => undefined),
}));

vi.mock('@utils/webFileActions', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@utils/webFileActions')>();
  // The print preview wires the file bridge from this module, so only the download is replaced.
  return { ...actual, downloadTextFile: mocks.download };
});

vi.mock('@askkim/pedigree-host/ui', () => ({
  usePedigreeHostUi: () => ({
    DialogShell: RealDialogShell,
    HubPageHeader: ({ title }: any) => title,
    PrintPreviewModal: RealPrintPreviewModal,
    downloadTextFile: mocks.download,
    isAppRouteEnabled: () => true,
  }),
  useOptionalPedigreeHostUi: () => null,
  PedigreeHostUiProvider: ({ children }: any) => children,
}));

const TS = '2026-01-15T12:00:00.000Z';

const club = (overrides: Partial<JudgeClubContact> & Pick<JudgeClubContact, 'id'>): JudgeClubContact => ({
  species: 'Rabbit',
  clubName: 'Tri-County Club',
  sanctioningBody: 'ARBA',
  contactPerson: 'Dana Reed',
  roleTitle: 'Show Secretary',
  email: 'dana@example.com',
  phone: '555-0100',
  cityState: 'Anytown, ST',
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
  location: 'Anytown, ST',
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

function renderJudge(
  overrides: {
    judgeAssignments?: JudgeAssignment[];
    judgeClubs?: JudgeClubContact[];
    judgeExpenses?: JudgeExpense[];
    enableJudgeNotebook?: boolean;
    withEconomics?: boolean;
  } = {}
) {
  const settings = makeSettings({
    enableJudgeNotebook: overrides.enableJudgeNotebook ?? true,
  });
  const speciesProfile = makeSpeciesProfile('Rabbit');
  const snapshot: WorkspaceSnapshot = makeEmptySnapshot({
    settings,
    speciesProfiles: [speciesProfile],
    animals: [makeAnimal('a-doe', { name: 'Willow', sex: 'Female' })],
    judgeClubs: overrides.judgeClubs ?? [club({ id: 'club-1' })],
    judgeAssignments: overrides.judgeAssignments ?? [
      assignment({ id: 'a1', clubId: 'club-1', bidResponseDueIso: '2026-09-20' }),
      assignment({
        id: 'a2',
        showName: 'Autumn Harvest Show',
        showDateIso: '2026-10-01',
        endDateIso: '2026-10-02',
        actualMiles: 90,
        bidStatus: 'Completed',
        contractStatus: 'Signed by Both',
        contractNumber: 'ARBA-42',
        contractSignedDateIso: '2026-08-15',
        judgingFeeCents: 40000,
        perDiemCents: 0,
        feePaid: true,
        feePaidDateIso: '2026-10-05',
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
    ],
    judgeExpenses: overrides.judgeExpenses ?? [
      expense({ id: 'e1', assignmentId: 'a2' }),
    ],
  });
  const activeData: ActiveSpeciesData = activeDataFrom(snapshot);
  const spies = {
    onBackToHub: vi.fn(),
    onUpdateSettings: vi.fn(),
    onOpenEconomics: vi.fn(),
    onSaveJudgeClub: vi.fn(async () => true),
    onDeleteJudgeClub: vi.fn(),
    onSaveJudgeAssignment: vi.fn(
      async (
        _draft: Omit<JudgeAssignment, 'createdAt' | 'id' | 'updatedAt'> & { id?: string }
      ) => true
    ),
    onDeleteJudgeAssignment: vi.fn(),
    onSaveJudgeExpense: vi.fn(
      async (_draft: Omit<JudgeExpense, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }) => true
    ),
    onDeleteJudgeExpense: vi.fn(),
  };
  const view = render(
    <JudgeNotebookScreen
      activeData={activeData}
      settings={settings}
      onBackToHub={spies.onBackToHub}
      onUpdateSettings={spies.onUpdateSettings}
      onOpenEconomics={overrides.withEconomics === false ? undefined : spies.onOpenEconomics}
      onSaveJudgeClub={spies.onSaveJudgeClub}
      onDeleteJudgeClub={spies.onDeleteJudgeClub}
      onSaveJudgeAssignment={spies.onSaveJudgeAssignment}
      onDeleteJudgeAssignment={spies.onDeleteJudgeAssignment}
      onSaveJudgeExpense={spies.onSaveJudgeExpense}
      onDeleteJudgeExpense={spies.onDeleteJudgeExpense}
    />
  );
  return { ...spies, ...view, settings };
}

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('JudgeNotebookScreen contracts pipeline', () => {
  it('lists each contract with its number, signature, fee state and unpaid balance', () => {
    renderJudge();
    fireEvent.click(screen.getByRole('tab', { name: /Contracts & Pipeline/ }));

    expect(screen.getByRole('heading', { name: 'Contracts & Bid Response Pipeline' })).toBeTruthy();
    const table = screen.getByRole('table', { name: 'Show contracts' });
    expect(within(table).getByText('Show Date')).toBeTruthy();
    expect(within(table).getByText('Contract # / Status')).toBeTruthy();

    const signed = within(table).getByText('Autumn Harvest Show').closest('tr');
    expect(signed?.textContent).toContain('#ARBA-42');
    expect(signed?.textContent).toContain('Signed 2026-08-15');
    expect(signed?.textContent).toContain('Paid 2026-10-05');

    const pending = within(table).getByText('Tri-County Spring').closest('tr');
    expect(pending?.textContent).toContain('No #');
    expect(pending?.textContent).toContain('Unpaid');
    expect(pending?.textContent).toContain('Due 2026-09-20');

    expect(within(table).getAllByText('View Agreement')).toHaveLength(3);
  });

  it('opens the contract table empty for a scope with no records', () => {
    renderJudge({ judgeAssignments: [] });
    fireEvent.click(screen.getByRole('tab', { name: /Contracts & Pipeline/ }));

    const table = screen.getByRole('table', { name: 'Show contracts' });
    expect(within(table).getByText('No contracts or bids recorded for this scope yet.')).toBeTruthy();
  });

  it('starts a new contract from the pipeline header and opens Terms for an existing one', () => {
    const harness = renderJudge();
    fireEvent.click(screen.getByRole('tab', { name: /Contracts & Pipeline/ }));

    fireEvent.click(screen.getByRole('button', { name: 'New Show Contract' }));
    expect(screen.getByRole('dialog')).toBeTruthy();
    fireEvent.click(screen.getByLabelText('Close show assignment modal'));
    expect(screen.queryByRole('dialog')).toBeNull();

    const row = screen.getByText('Tri-County Spring').closest('tr');
    fireEvent.click(within(row as HTMLElement).getByRole('button', { name: 'Terms' }));
    expect(
      (screen.getByLabelText('Show / Convention Name *') as HTMLInputElement).value
    ).toBe('Tri-County Spring');
    expect(harness.onSaveJudgeAssignment).not.toHaveBeenCalled();
  });

  it('previews and closes a printable judging agreement', () => {
    renderJudge();
    fireEvent.click(screen.getByRole('tab', { name: /Contracts & Pipeline/ }));

    const row = screen.getByText('Autumn Harvest Show').closest('tr');
    fireEvent.click(within(row as HTMLElement).getByRole('button', { name: 'View Agreement' }));

    expect(screen.getByText('Judging Agreement — Autumn Harvest Show')).toBeTruthy();
    fireEvent.click(screen.getAllByLabelText('Close preview')[0]);
    expect(screen.queryByText('Judging Agreement — Autumn Harvest Show')).toBeNull();
  });
});

describe('JudgeNotebookScreen editor details', () => {
  it('saves the contract number, signature, mileage rate and terms from the editor', async () => {
    const harness = renderJudge();
    fireEvent.click(screen.getByRole('button', { name: 'Add Show / Bid' }));

    fireEvent.change(screen.getByLabelText('Show / Convention Name *'), {
      target: { value: 'State Fair Open' },
    });
    fireEvent.change(screen.getByLabelText('Show Start Date'), { target: { value: '2026-11-20' } });
    fireEvent.change(screen.getByLabelText('Breeds / Specialties Assigned'), {
      target: { value: 'Mini Rex, Netherland Dwarf' },
    });
    fireEvent.change(screen.getByLabelText('Contract / Agreement #'), {
      target: { value: 'ARBA-77' },
    });
    fireEvent.change(screen.getByLabelText('Contract Signed Date'), {
      target: { value: '2026-11-01' },
    });
    fireEvent.change(screen.getByLabelText('Mileage Rate (cents / mile)'), {
      target: { value: '70' },
    });
    fireEvent.click(screen.getByRole('checkbox', { name: 'Hotel / Lodging Provided by Host Club' }));
    fireEvent.click(screen.getByRole('checkbox', { name: 'Judging Fee Paid' }));
    fireEvent.change(screen.getByLabelText('Fee Paid Date'), { target: { value: '2026-11-05' } });
    fireEvent.change(screen.getByLabelText('Contract Terms & Provisions'), {
      target: { value: 'Fee net 30 days' },
    });
    fireEvent.change(screen.getByLabelText('Private Judge Notes'), {
      target: { value: 'Bring own table' },
    });
    fireEvent.change(screen.getByLabelText('Judging Fee (USD)'), { target: { value: '450' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save Assignment' }));

    await waitFor(() => expect(harness.onSaveJudgeAssignment).toHaveBeenCalledTimes(1));
    expect(harness.onSaveJudgeAssignment.mock.calls[0][0]).toMatchObject({
      showName: 'State Fair Open',
      showDateIso: '2026-11-20',
      breedsAssigned: 'Mini Rex, Netherland Dwarf',
      contractNumber: 'ARBA-77',
      contractSignedDateIso: '2026-11-01',
      mileageReimbursementRateCents: 70,
      hotelProvided: true,
      feePaid: true,
      feePaidDateIso: '2026-11-05',
      contractTermsSummary: 'Fee net 30 days',
      notes: 'Bring own table',
      judgingFeeCents: 45000,
    });
  });

  it('records the reimbursement date on an expense the club owes', async () => {
    const harness = renderJudge();
    fireEvent.click(screen.getByRole('tab', { name: 'Expenses & Mileage (1)' }));
    fireEvent.click(screen.getByRole('button', { name: 'Edit Hotel stay' }));

    // The seeded expense is already club-reimbursable, so the settled toggle and its date are shown.
    expect(screen.getByLabelText('Linked Show Assignment')).toBeTruthy();
    fireEvent.click(screen.getByRole('checkbox', { name: 'Reimbursed' }));
    fireEvent.change(screen.getByLabelText('Reimbursed date'), {
      target: { value: '2026-10-20' },
    });
    fireEvent.change(screen.getByLabelText('Category'), { target: { value: 'Supplies / Coat' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save Expense' }));

    await waitFor(() => expect(harness.onSaveJudgeExpense).toHaveBeenCalledTimes(1));
    expect(harness.onSaveJudgeExpense.mock.calls[0][0]).toMatchObject({
      id: 'e1',
      assignmentId: 'a2',
      category: 'Supplies / Coat',
      reimbursable: true,
      reimbursed: true,
      reimbursedDateIso: '2026-10-20',
      amountCents: 18000,
    });
  });
});

describe('JudgeNotebookScreen quick contract and fee actions', () => {
  it('marks a bid signed and stamps the signature date on the card', async () => {
    const harness = renderJudge();

    fireEvent.click(screen.getByRole('button', { name: 'Mark Contract Signed' }));
    await waitFor(() => expect(harness.onSaveJudgeAssignment).toHaveBeenCalledTimes(1));
    const saved = harness.onSaveJudgeAssignment.mock.calls[0][0];
    expect(saved).toMatchObject({
      id: 'a1',
      bidStatus: 'Contracted',
      contractStatus: 'Signed by Both',
    });
    expect(saved.contractSignedDateIso).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('toggles the judging fee paid state and its payment date', async () => {
    const harness = renderJudge();

    const springCard = screen.getByText('Tri-County Spring').closest('article') as HTMLElement;
    fireEvent.click(within(springCard).getByRole('button', { name: 'Mark Fee Paid' }));
    await waitFor(() => expect(harness.onSaveJudgeAssignment).toHaveBeenCalledTimes(1));
    const paid = harness.onSaveJudgeAssignment.mock.calls[0][0];
    expect(paid.id).toBe('a1');
    expect(paid.feePaid).toBe(true);
    expect(paid.feePaidDateIso).toMatch(/^\d{4}-\d{2}-\d{2}$/);

    // The store has not re-rendered, so the only paid card is the seeded one; un-paying it clears
    // both the flag and the date.
    const harvestCard = screen.getByText('Autumn Harvest Show').closest('article') as HTMLElement;
    fireEvent.click(within(harvestCard).getByRole('button', { name: 'Fee Paid' }));
    await waitFor(() => expect(harness.onSaveJudgeAssignment).toHaveBeenCalledTimes(2));
    const unpaid = harness.onSaveJudgeAssignment.mock.calls[1][0];
    expect(unpaid.id).toBe('a2');
    expect(unpaid.feePaid).toBe(false);
    expect(unpaid.feePaidDateIso).toBe('');
  });

  it('warns about show dates that overlap another active engagement', () => {
    renderJudge({
      judgeAssignments: [
        assignment({ id: 'a4', showName: 'Winter Classic', showDateIso: '2027-01-10', endDateIso: '2027-01-11', bidStatus: 'Contracted' }),
        assignment({ id: 'a5', showName: 'Winter Double', showDateIso: '2027-01-11', bidStatus: 'Bid Accepted' }),
      ],
    });

    const banner = screen.getByRole('alert');
    expect(banner.textContent).toContain('1 Show Date Overlap Detected');
    expect(banner.textContent).toContain('Winter Classic');
    expect(banner.textContent).toContain('Winter Double');
  });
});

describe('JudgeNotebookScreen year scope, report and exports', () => {
  it('scopes the notebook to a chosen year and names it on the annual report', () => {
    renderJudge();

    const year = screen.getByLabelText('Filter by year') as HTMLSelectElement;
    expect(within(year).getByRole('option', { name: 'All Years' })).toBeTruthy();
    expect(within(year).getByRole('option', { name: '2026' })).toBeTruthy();
    fireEvent.change(year, { target: { value: '2026' } });
    expect(screen.getByText('Tri-County Spring')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Annual Report' }));
    expect(screen.getByText("Judge's Notebook Summary (2026)")).toBeTruthy();
    fireEvent.click(screen.getAllByLabelText('Close preview')[0]);
    expect(screen.queryByText("Judge's Notebook Summary (2026)")).toBeNull();
  });

  it('downloads the filtered shows and expenses as CSV files', async () => {
    renderJudge();

    fireEvent.click(screen.getByRole('button', { name: 'Shows CSV' }));
    expect(mocks.download).toHaveBeenCalledTimes(1);
    const [showFile, showBody, showType] = mocks.download.mock.calls[0];
    expect(String(showFile)).toMatch(/^judge-assignments-rabbit-\d{4}-\d{2}-\d{2}\.csv$/);
    expect(String(showBody)).toContain('Tri-County Spring');
    expect(showType).toBe('text/csv;charset=utf-8');

    fireEvent.click(screen.getByRole('button', { name: 'Expenses CSV' }));
    expect(mocks.download).toHaveBeenCalledTimes(2);
    expect(String(mocks.download.mock.calls[1][0])).toMatch(
      /^judge-expenses-rabbit-\d{4}-\d{2}-\d{2}\.csv$/
    );
    expect(String(mocks.download.mock.calls[1][1])).toContain('Hotel stay');
  });

  it('disables the export that has nothing to write', () => {
    renderJudge({ judgeExpenses: [] });

    expect((screen.getByRole('button', { name: 'Shows CSV' }) as HTMLButtonElement).disabled).toBe(
      false
    );
    expect(
      (screen.getByRole('button', { name: 'Expenses CSV' }) as HTMLButtonElement).disabled
    ).toBe(true);
  });

  it('hands the expenses tab to the mileage tax log', () => {
    const harness = renderJudge();
    fireEvent.click(screen.getByRole('tab', { name: 'Expenses & Mileage (1)' }));

    fireEvent.click(screen.getByRole('button', { name: /Open Mileage Tax Log/ }));
    expect(harness.onOpenEconomics).toHaveBeenCalledTimes(1);
  });

  it('hides the mileage hand-off when the host supplies no economics opener', () => {
    renderJudge({ withEconomics: false });
    fireEvent.click(screen.getByRole('tab', { name: 'Expenses & Mileage (1)' }));

    expect(screen.queryByRole('button', { name: /Open Mileage Tax Log/ })).toBeNull();
    expect(screen.getByRole('heading', { name: /Show Travel Mileage Integration/ })).toBeTruthy();
  });
});

describe('JudgeNotebookScreen re-enable and navigation', () => {
  it('keeps the records visible and re-pins the shortcut when the module is disabled', () => {
    const harness = renderJudge({ enableJudgeNotebook: false });

    expect(
      screen.getByText(/your existing judging records remain preserved here/)
    ).toBeTruthy();
    expect(screen.getByText('Tri-County Spring')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Pin Shortcut to Hub' }));
    expect(harness.onUpdateSettings).toHaveBeenCalledWith({ enableJudgeNotebook: true });
  });

  it('returns to the species hub', () => {
    const harness = renderJudge();
    fireEvent.click(screen.getByRole('button', { name: 'Rabbit Hub' }));
    expect(harness.onBackToHub).toHaveBeenCalledTimes(1);
  });
});
