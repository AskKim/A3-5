// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The species pulse strip's two opened tiles: Open Chores goes to the tasks screen and Cages / Shows
 * to the shows screen, and each disappears only when its own route is off.
 */

import type { ComponentProps } from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SpeciesPulseStrip } from '../speciesDashboard/SpeciesPulseStrip';
import { evaluateFeedInventorySummary } from '@askkim/pedigree-feed/feedInventory';
import { evaluateCrmFollowUpReminders } from '@askkim/pedigree-crm/clientCrm';
import type {
  AnimalReservation,
  FeedBatch,
  JournalEntry,
  JudgeAssignment,
  JudgeClubContact,
} from '../../domain/models';
import { makeCompactSampleSnapshot, makeSettings } from '../../domain/__tests__/testFixtures';
import { activeDataFrom } from './activeSpeciesDataFixture';

const { ENABLED_ROUTES } = vi.hoisted(() => ({
  ENABLED_ROUTES: new Set<string>(['tasks', 'shows']),
}));

vi.mock('@app/ModuleHider', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@app/ModuleHider')>();
  return {
    ...actual,
    isAppRouteEnabled: (id: string) => ENABLED_ROUTES.has(id),
  };
});

const snapshot = makeCompactSampleSnapshot();
const speciesProfile = snapshot.speciesProfiles[0];
const activeData = activeDataFrom(snapshot, speciesProfile.name);
const feedSummary = evaluateFeedInventorySummary({
  batches: snapshot.feedBatches ?? [],
  allocations: snapshot.feedAllocations ?? [],
  speciesName: speciesProfile.name,
  purgeWindowDays: 30,
  todayIso: '2026-12-11',
});
const crmSummary = evaluateCrmFollowUpReminders({
  clients: snapshot.clientContacts ?? [],
  waitlistEntries: snapshot.waitlistEntries ?? [],
  reservations: snapshot.animalReservations ?? [],
  todayIso: '2026-12-11',
});

const ALL_ROUTES = [
  'herd',
  'breeding',
  'tasks',
  'shows',
  'cages',
  'bench',
  'memo',
  'journal',
  'feed',
  'economics',
  'crm',
  'judge',
  'healthReference',
];

const TS = '2026-12-01T12:00:00.000Z';

function makeFeedBatch(id: string, overrides: Partial<FeedBatch> = {}): FeedBatch {
  return {
    id,
    species: speciesProfile.name,
    brand: 'Purina',
    productName: 'Show Hutch 17%',
    lotNumber: `LOT-${id}`,
    millCode: 'P12',
    manufactureDateIso: '2026-11-10',
    purchaseDateIso: '2026-11-15',
    bagCount: 2,
    bagWeightValue: 50,
    bagWeightUnit: 'lbs',
    totalQuantity: 100,
    remainingQuantity: 80,
    lowStockThreshold: 10,
    totalCostCents: 4800,
    supplierName: 'Valley Feed Co-op',
    proteinPercent: 17,
    notes: '',
    createdAt: TS,
    updatedAt: TS,
    ...overrides,
  };
}

function makeReservation(overrides: Partial<AnimalReservation> = {}): AnimalReservation {
  return {
    id: 'res-1',
    species: speciesProfile.name,
    agreementNumber: 'SA-0001',
    clientId: 'cli-1',
    clientName: 'Alice Walker',
    itemLabel: 'Maple',
    status: 'Pending Deposit',
    reservedDateIso: '2026-12-01',
    holdExpiresDateIso: '',
    totalPriceCents: 15000,
    depositRequiredCents: 5000,
    depositPaidCents: 0,
    depositDueDateIso: '2026-12-08',
    depositPaidDateIso: '',
    pickupScheduledDateIso: '',
    completedDateIso: '',
    balanceReminderDateIso: '',
    paymentMethod: 'Cash',
    termsSummary: '',
    healthGuaranteeNotes: '',
    notes: '',
    createdAt: TS,
    updatedAt: TS,
    ...overrides,
  };
}

function makeJournalEntry(id: string): JournalEntry {
  return {
    id,
    species: speciesProfile.name,
    entryDateIso: '2026-12-01',
    title: 'Notes',
    body: 'Body',
    colorCategory: 'sage',
    starRating: 0,
    tags: [],
    pinned: false,
    linkedAnimalIds: [],
    createdAt: TS,
    updatedAt: TS,
  };
}

function makeJudgeAssignment(id: string): JudgeAssignment {
  return {
    id,
    species: speciesProfile.name,
    showName: 'Tri-County Spring',
    clubName: 'Tri-County Club',
    sanctioningBody: 'ARBA',
    showDateIso: '2026-12-15',
    endDateIso: '',
    location: 'Anytown, ST',
    venueAddress: '100 Fair Way',
    assignmentRole: 'All-Breed Open',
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
  };
}

function makeJudgeClub(id: string): JudgeClubContact {
  return {
    id,
    species: speciesProfile.name,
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
  };
}

function feedSummaryFor(batches: FeedBatch[]) {
  return evaluateFeedInventorySummary({
    batches,
    allocations: [],
    speciesName: speciesProfile.name,
    purgeWindowDays: 30,
    todayIso: '2026-12-11',
  });
}

function crmSummaryFor(reservations: AnimalReservation[]) {
  return evaluateCrmFollowUpReminders({
    clients: [],
    waitlistEntries: [],
    reservations,
    todayIso: '2026-12-11',
  });
}

function renderStrip(
  onNavigate = vi.fn(),
  overrides: Partial<ComponentProps<typeof SpeciesPulseStrip>> = {}
) {
  const props: ComponentProps<typeof SpeciesPulseStrip> = {
    onNavigate,
    speciesProfile,
    animals: [],
    activeHerdCount: 0,
    activeGestations: [],
    openTasksCount: 3,
    cages: [],
    upcomingShows: [],
    feedSummary,
    crmSummary,
    activeData,
    settings: makeSettings(),
    ...overrides,
  };
  const utils = render(<SpeciesPulseStrip {...props} />);
  return { ...utils, onNavigate: props.onNavigate };
}

afterEach(() => {
  cleanup();
  ENABLED_ROUTES.clear();
  ENABLED_ROUTES.add('tasks');
  ENABLED_ROUTES.add('shows');
});

describe('SpeciesPulseStrip shortcut tiles', () => {
  it('opens the chores screen from its tile', () => {
    const { onNavigate } = renderStrip();
    fireEvent.click(screen.getByRole('button', { name: /Open Tasks/ }));
    expect(onNavigate).toHaveBeenCalledWith('tasks');
  });

  it('opens the shows screen from the Shows tile while cages are hidden', () => {
    const { onNavigate } = renderStrip();
    expect(screen.queryByText('Cages / Shows')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /^Shows/ }));
    expect(onNavigate).toHaveBeenCalledWith('shows');
  });

  it('shows the combined Cages / Shows tile when cages are on', () => {
    ENABLED_ROUTES.add('cages');
    const { onNavigate } = renderStrip();
    fireEvent.click(screen.getByRole('button', { name: /Cages \/ Shows/ }));
    expect(onNavigate).toHaveBeenCalledWith('shows');
  });

  it('shows the judge tile under default settings when its route is on', () => {
    ENABLED_ROUTES.add('judge');
    const { onNavigate } = renderStrip();
    expect(makeSettings().enableJudgeNotebook).toBeFalsy();
    const judge = screen.getByRole('button', { name: /Judge's Notebook/ });
    fireEvent.click(judge);
    expect(onNavigate).toHaveBeenCalledWith('judge');
  });

  it('hides only the tile whose route is off', () => {
    ENABLED_ROUTES.delete('tasks');
    renderStrip();

    expect(screen.queryByText('Open Tasks')).toBeNull();
    expect(screen.getByRole('button', { name: /^Shows/ })).toBeTruthy();

    cleanup();
    ENABLED_ROUTES.add('tasks');
    ENABLED_ROUTES.delete('shows');
    renderStrip();

    expect(screen.getByRole('button', { name: /Open Tasks/ })).toBeTruthy();
    expect(screen.queryByText('Cages / Shows')).toBeNull();
  });
});

describe('SpeciesPulseStrip all route-gated tiles and counters', () => {
  function enableAllRoutes() {
    for (const route of ALL_ROUTES) ENABLED_ROUTES.add(route);
  }

  it('shows every shortcut tile, its zero or single counter and drives each callback', () => {
    enableAllRoutes();
    const onNavigate = vi.fn();
    const onOpenHealthReference = vi.fn();
    const openBinder = vi.fn();
    const emptyTotals = activeDataFrom(snapshot, speciesProfile.name, {
      ledgerEntries: [],
      processingLogs: [],
      youthProjectBooks: [],
      journalEntries: [],
      judgeAssignments: [],
      judgeClubs: [],
    });
    renderStrip(onNavigate, {
      feedSummary: feedSummaryFor([makeFeedBatch('fb-1'), makeFeedBatch('fb-2')]),
      crmSummary: crmSummaryFor([]),
      activeData: emptyTotals,
      onOpenHealthReference,
      openBinder,
      openTasksCount: 2,
    });

    expect(screen.getByText('0 (0 active)')).toBeTruthy();
    expect(screen.getByText('0 active')).toBeTruthy();
    expect(screen.getByText('2')).toBeTruthy();
    expect(screen.getByText('2 active lots')).toBeTruthy();
    expect(screen.getByText('0 waitlist · 0 holds')).toBeTruthy();
    expect(screen.getByText('0 entries')).toBeTruthy();
    expect(screen.getByText('0 shows · 0 clubs')).toBeTruthy();
    expect(screen.getByText('0 ledger · 0 yield')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: new RegExp(`${speciesProfile.name} Herd`) }));
    fireEvent.click(screen.getByRole('button', { name: new RegExp(`${speciesProfile.birthEventLabel}s`) }));
    fireEvent.click(screen.getByRole('button', { name: /Clipboard/ }));
    fireEvent.click(screen.getByRole('button', { name: /Memo Pad/ }));
    fireEvent.click(screen.getByRole('button', { name: /Personal Journal/ }));
    fireEvent.click(screen.getByRole('button', { name: /Feed & Lot Ledger/ }));
    fireEvent.click(screen.getByRole('button', { name: /Economics & Yields/ }));
    fireEvent.click(screen.getByRole('button', { name: /Client CRM & Deposits/ }));
    fireEvent.click(screen.getByRole('button', { name: /Judge's Notebook/ }));
    fireEvent.click(screen.getByRole('button', { name: /Printable Binder/ }));
    fireEvent.click(screen.getByRole('button', { name: /Health Wikis & Vet PDFs/ }));

    expect(onNavigate.mock.calls.map(([route]) => route)).toEqual([
      'herd',
      'breeding',
      'bench',
      'memo',
      'journal',
      'feed',
      'economics',
      'crm',
      'judge',
    ]);
    expect(openBinder).toHaveBeenCalledTimes(1);
    expect(onOpenHealthReference).toHaveBeenCalledWith('all');
  });

  it('shows singular counters, a flagged feed lot and a due reminder', () => {
    enableAllRoutes();
    const richData = activeDataFrom(snapshot, speciesProfile.name, {
      journalEntries: [makeJournalEntry('je-1')],
      judgeAssignments: [makeJudgeAssignment('ja-1')],
      judgeClubs: [makeJudgeClub('jc-1')],
    });
    renderStrip(vi.fn(), {
      feedSummary: feedSummaryFor([
        makeFeedBatch('fb-1', { remainingQuantity: 0 }),
        makeFeedBatch('fb-2', { recallFlagged: true, recallNote: 'Watch lot' }),
      ]),
      crmSummary: crmSummaryFor([makeReservation()]),
      activeData: richData,
      onOpenHealthReference: vi.fn(),
      openBinder: vi.fn(),
    });

    expect(screen.getByText('1 active lot · 1 flagged')).toBeTruthy();
    expect(screen.getByText('0 waitlist · 1 holds · 1 due')).toBeTruthy();
    expect(screen.getByText('1 entry')).toBeTruthy();
    expect(screen.getByText('1 show · 1 club')).toBeTruthy();
  });

  it('always shows the summary strip and renders no Hide strip control', () => {
    enableAllRoutes();
    const onNavigate = vi.fn();
    const onOpenHealthReference = vi.fn();
    const openBinder = vi.fn();
    const emptyTotals = activeDataFrom(snapshot, speciesProfile.name, {
      ledgerEntries: [],
      youthProjectBooks: [],
      journalEntries: [],
      judgeAssignments: [],
    });
    renderStrip(onNavigate, {
      feedSummary: feedSummaryFor([makeFeedBatch('fb-1')]),
      crmSummary: crmSummaryFor([]),
      activeData: emptyTotals,
      onOpenHealthReference,
      openBinder,
    });

    expect(screen.queryByRole('button', { name: 'Hide strip' })).toBeNull();
    expect(screen.getByText('1 active lot')).toBeTruthy();
    expect(screen.getByText('0 waitlist · 0 holds')).toBeTruthy();
    expect(screen.getByText('0 entries')).toBeTruthy();
    expect(screen.getByText('0 shows · 0 clubs')).toBeTruthy();
    expect(screen.getByText('0 ledger · 0 yield')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Clipboard/ }));
    fireEvent.click(screen.getByRole('button', { name: /Feed & Lot Ledger/ }));
    fireEvent.click(screen.getByRole('button', { name: /Economics & Yields/ }));
    fireEvent.click(screen.getByRole('button', { name: /Client CRM & Deposits/ }));
    fireEvent.click(screen.getByRole('button', { name: /Printable Binder/ }));
    fireEvent.click(screen.getByRole('button', { name: /Memo Pad/ }));
    fireEvent.click(screen.getByRole('button', { name: /Personal Journal/ }));
    fireEvent.click(screen.getByRole('button', { name: /Judge's Notebook/ }));
    fireEvent.click(screen.getByRole('button', { name: /Health Wikis & Vet PDFs/ }));

    expect(onNavigate.mock.calls.map(([route]) => route)).toEqual([
      'bench',
      'feed',
      'economics',
      'crm',
      'memo',
      'journal',
      'judge',
    ]);
    expect(openBinder).toHaveBeenCalledTimes(1);
    expect(onOpenHealthReference).toHaveBeenCalledWith('all');
  });

  it('shows singular counters and due reminder in the always-visible strip', () => {
    enableAllRoutes();
    const richData = activeDataFrom(snapshot, speciesProfile.name, {
      journalEntries: [makeJournalEntry('je-1')],
      judgeAssignments: [makeJudgeAssignment('ja-1')],
    });
    renderStrip(vi.fn(), {
      feedSummary: feedSummaryFor([
        makeFeedBatch('fb-1'),
        makeFeedBatch('fb-2', { recallFlagged: true, recallNote: 'Watch lot' }),
      ]),
      crmSummary: crmSummaryFor([makeReservation()]),
      activeData: richData,
      onOpenHealthReference: vi.fn(),
      openBinder: vi.fn(),
    });

    expect(screen.queryByRole('button', { name: 'Hide strip' })).toBeNull();
    expect(screen.getByText('2 active lots · 1 flagged')).toBeTruthy();
    expect(screen.getByText('0 waitlist · 1 holds · 1 due')).toBeTruthy();
    expect(screen.getByText('1 entry')).toBeTruthy();
    expect(screen.getByText('1 show · 0 clubs')).toBeTruthy();
  });

  it('lets the summary tiles share the row without clipping the count at desktop width', () => {
    ENABLED_ROUTES.add('herd');
    ENABLED_ROUTES.add('breeding');
    renderStrip();
    const herd = screen.getByRole('button', { name: new RegExp(`${speciesProfile.name} Herd`) });
    const grid = herd.parentElement;
    expect(grid?.className).toContain('auto-fit');
    expect(grid?.className).toContain('minmax(10.5rem,1fr)');
    expect(grid?.className).not.toContain('sm:grid-cols-4');
  });

  it('names the youth project book count and label only while a youth module is on', () => {
    enableAllRoutes();
    renderStrip(vi.fn(), { activeData: activeDataFrom(snapshot, speciesProfile.name) });
    expect(screen.getByRole('button', { name: /Economics & Yields/ })).toBeTruthy();
    expect(document.body.textContent).not.toMatch(/4-H|FFA/);
    cleanup();

    ENABLED_ROUTES.add('youth-4h-books');
    renderStrip(vi.fn(), { activeData: activeDataFrom(snapshot, speciesProfile.name) });
    expect(screen.getByRole('button', { name: /Economics & 4-H Ledger/ })).toBeTruthy();
    expect(screen.getByText(/ledger · \d+ yield · \d+ 4-H$/)).toBeTruthy();
    expect(document.body.textContent).not.toMatch(/FFA/);
    ENABLED_ROUTES.delete('youth-4h-books');
  });

  it('hides the health tile when its route is off or its callback is absent', () => {
    enableAllRoutes();
    ENABLED_ROUTES.delete('healthReference');
    renderStrip(vi.fn(), { onOpenHealthReference: vi.fn() });
    expect(screen.queryByRole('button', { name: /Health Wikis & Vet PDFs/ })).toBeNull();
    cleanup();

    enableAllRoutes();
    renderStrip(vi.fn());
    expect(screen.queryByRole('button', { name: /Health Wikis & Vet PDFs/ })).toBeNull();
  });
});

describe('SpeciesPulseStrip mobile labels and targets', () => {
  it('uses clear Clipboard wording, one bold Memo Pad title, 44px controls, and a grouped shortcut grid', () => {
    ENABLED_ROUTES.add('bench');
    ENABLED_ROUTES.add('memo');
    const { container } = renderStrip(vi.fn(), {
      onOpenHealthReference: vi.fn(),
      openBinder: vi.fn(),
    });

    const bench = screen.getByRole('button', { name: /Clipboard/ });
    expect(screen.queryByRole('button', { name: /Bench Mode/ })).toBeNull();
    expect(bench.textContent).toContain('body condition scores');
    expect(bench.textContent).not.toMatch(/\bBCS\b/);

    const memo = screen.getByRole('button', { name: /Memo Pad/ });
    expect(memo.querySelectorAll('.font-bold').length).toBe(1);
    expect(memo.textContent).toContain('Open the permanent Memo Pad');

    for (const button of container.querySelectorAll('button')) {
      expect(button.className).toContain('min-h-[44px]');
    }
    const shortcut = screen.getByRole('button', { name: /Printable Binder/ });
    expect(shortcut.parentElement?.className).toMatch(/\bgrid\b/);
  });
});
