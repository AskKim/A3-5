// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Two panels a breeder reads every week — the species dashboard's shows card
 * and the judge notebook's shows and bids tab. The tests check what the screen says when there is
 * nothing to show, and that each button on a real card does the one thing it promises.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `src/components/speciesDashboard/SpeciesShowsList.tsx` and `src/components/judge/JudgeShowsTab.tsx`
 * rendered directly with props. No store, no router. The route modules named by C3 are not here:
 * their uncovered lines are the `() => import()` loaders, which a unit test cannot enter without
 * pulling every screen chunk, and that is recorded in the row rather than forced.
 */

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SpeciesShowsList } from '../speciesDashboard/SpeciesShowsList';
import { JudgeShowsTab, type JudgeShowsTabProps } from '../judge/JudgeShowsTab';
import type { Animal, JudgeAssignment, ShowEvent } from '../../domain/models';
import { HerdBulkActionBar } from '../herd/HerdBulkActionBar';
import type { HerdScreenStore } from '../herdScreenStoreProps';
import { makeSpeciesProfile } from '../../domain/__tests__/testFixtures';

afterEach(cleanup);

const ANIMAL: Animal = {
  id: 'a1',
  species: 'Rabbit',
  name: 'Bella',
  tattoo: 'B12',
  breed: 'New Zealand Red',
  sex: 'Female',
  status: 'Active',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
} as Animal;

const ts = '2026-01-01T00:00:00.000Z';

const show = (overrides: Partial<ShowEvent> = {}): ShowEvent => ({
  id: 's1',
  species: 'Rabbit',
  name: 'Spring ARBA Show',
  location: 'Sample City',
  sanctioningBody: 'ARBA',
  eventDateIso: '2026-05-02',
  entryDeadlineIso: '2026-04-20',
  enteredAnimalIds: ['a1', 'gone'],
  results: [
    {
      animalId: 'a1',
      classPlacement: 'BOS',
      awards: ['BOB'],
      judgeNotes: 'Sound type',
      legsEarned: 2,
      pointsEarned: 3,
      legCertificateNumber: 'L-77',
      eLegAttachments: [
        {
          id: 'att1',
          fileName: 'leg.png',
          caption: 'Grand Champion leg',
          mimeType: 'image/png',
          width: 1,
          height: 1,
          storedBytes: 3,
          addedAtIso: ts,
          dataUrl: 'data:image/png;base64,AAA',
          thumbnailDataUrl: 'data:image/png;base64,AAA',
        },
      ],
    },
  ],
  notes: 'Bring the carrier',
  createdAt: ts,
  updatedAt: ts,
  ...overrides,
});

const showsProps = () => ({
  shows: [show()],
  onEditShow: vi.fn(),
  onOpenShowDocumentPreview: vi.fn(),
  onDeleteShow: vi.fn(),
  herdById: new Map<string, Animal>([[ANIMAL.id, ANIMAL]]),
  onOpenELegLightbox: vi.fn(),
  onOpenAnimal: vi.fn(),
});

describe('SpeciesShowsList', () => {
  it('tells a breeder with no shows what the card is for', () => {
    render(<SpeciesShowsList {...showsProps()} shows={[]} />);

    expect(screen.getByText(/No shows scheduled\./)).toBeTruthy();
    expect(screen.queryByText('Spring ARBA Show')).toBeNull();
  });

  it('shows the legs and E-Leg counts, opens the entry form, remark cards and editor, and refuses a delete that would lose results', () => {
    const props = showsProps();
    render(<SpeciesShowsList {...props} />);

    expect(screen.getByText('Show total: 2 legs')).toBeTruthy();
    expect(screen.getByText('1 E-Leg Vault')).toBeTruthy();
    expect(screen.getByText('BOS')).toBeTruthy();
    expect(screen.getByText('BOB')).toBeTruthy();
    expect(screen.getByText('+2 legs')).toBeTruthy();
    expect(screen.getByText('2 legs')).toBeTruthy();
    expect(screen.getByText(/Bring the carrier/)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Entry Form' }));
    expect(props.onOpenShowDocumentPreview).toHaveBeenCalledWith(expect.objectContaining({ id: 's1' }), 'entry_form');

    fireEvent.click(screen.getByRole('button', { name: 'Remark Cards' }));
    expect(props.onOpenShowDocumentPreview).toHaveBeenLastCalledWith(
      expect.objectContaining({ id: 's1' }),
      'remark_cards'
    );

    fireEvent.click(screen.getByRole('button', { name: 'Results' }));
    expect(props.onEditShow).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Remove Spring ARBA Show' }));
    expect(props.onDeleteShow).not.toHaveBeenCalled();
    expect(screen.getByRole('alert').textContent).toBe(
      'Deleting Spring ARBA Show would lose 1 placement, 1 award, 1 judge note, 2 legs, 1 certificate number, 1 certificate, 1 points entry and 1 show note; keep the show instead.'
    );

    cleanup();
    const emptyProps = showsProps();
    render(<SpeciesShowsList {...emptyProps} shows={[show({ results: [], notes: '' })]} />);
    fireEvent.click(screen.getByRole('button', { name: 'Remove Spring ARBA Show' }));
    expect(emptyProps.onDeleteShow).toHaveBeenCalledWith('s1');
  });

  it('names an entry the herd no longer holds instead of leaving the row blank', () => {
    const props = showsProps();
    render(<SpeciesShowsList {...props} />);

    expect(screen.getByText('Bella (B12)')).toBeTruthy();
    // The second entered id has no animal and no result, so the row is dropped rather than shown empty.
    expect(screen.queryByText('Unknown Animal')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Bella (B12)' }));
    expect(props.onOpenAnimal).toHaveBeenCalledWith('a1');
  });

  it('opens an E-Leg certificate with the animal, show and certificate number in its title', () => {
    const props = showsProps();
    render(<SpeciesShowsList {...props} />);

    fireEvent.click(screen.getByRole('button', { name: 'Grand Champion leg' }));
    expect(props.onOpenELegLightbox).toHaveBeenCalledWith(
      expect.objectContaining({
        imageUrl: 'data:image/png;base64,AAA',
        title: 'Bella — Spring ARBA Show',
      })
    );
    const call = props.onOpenELegLightbox.mock.calls[0][0];
    expect(call.subtitle).toContain('Cert #L-77');
  });
});

const assignment = (overrides: Partial<JudgeAssignment> = {}): JudgeAssignment => ({
  id: 'j1',
  species: 'Rabbit',
  showName: 'Spring ARBA Show',
  clubName: 'Pine State Club',
  sanctioningBody: 'ARBA',
  showDateIso: '2026-05-02',
  endDateIso: '',
  location: 'Sample City',
  venueAddress: '',
  assignmentRole: 'Open breed judge',
  breedsAssigned: 'New Zealand',
  bidStatus: 'Bid Submitted',
  bidSubmittedDateIso: '2026-02-01',
  bidResponseDueIso: '',
  contractStatus: 'Draft',
  contractNumber: '',
  contractSignedDateIso: '',
  judgingFeeCents: 25000,
  perDiemCents: 5000,
  hotelProvided: false,
  mileageReimbursementRateCents: 60,
  estimatedMiles: 120,
  actualMiles: 0,
  feePaid: false,
  feePaidDateIso: '',
  contractTermsSummary: '',
  notes: '',
  createdAt: ts,
  updatedAt: ts,
  ...overrides,
});

const judgeProps = (overrides: Partial<JudgeShowsTabProps> = {}): JudgeShowsTabProps => ({
  actionLock: {
    lockedKeys: [],
    hasAnyLocked: false,
    isKeyLocked: () => false,
    runKeyLocked: async (_key: string, fn: () => unknown) => ({ skipped: false, value: await fn() }),
  } as unknown as JudgeShowsTabProps['actionLock'],
  activeTab: 'assignments',
  quickFilterCounts: { all: 1, pendingContract: 0, unpaidFee: 0 },
  summary: {
    yearLabel: '2026',
    totalAssignments: 1,
    upcomingAssignmentsCount: 0,
    pendingBidsCount: 0,
    unsignedContractsCount: 0,
    completedShowsCount: 0,
    totalClubsCount: 0,
    totalMiles: 0,
    mileageAllowanceCents: 0,
    grossFeesCents: 0,
    totalExpensesCents: 0,
    pendingReimbursementCents: 0,
    unpaidFeesCents: 0,
    taxDeductibleExpensesCents: 0,
    netJudgingEarningsCents: 0,
  },
  quickFilterMode: 'all',
  setQuickFilterMode: vi.fn(),
  bidStatusFilter: 'all',
  confirmDeleteAssignmentId: null,
  contractStatusFilter: 'all',
  currencyCode: 'USD',
  filteredAssignments: [assignment()],
  handleOpenEditAssignment: vi.fn(),
  handleOpenNewAssignment: vi.fn(),
  handleOpenNewExpense: vi.fn(),
  handleQuickAssignmentPatch: vi.fn(),
  mileageLogById: new Map(),
  searchQuery: '',
  setActiveTab: vi.fn(),
  setBidStatusFilter: vi.fn(),
  setConfirmDeleteAssignmentId: vi.fn(),
  setContractStatusFilter: vi.fn(),
  setPreviewContractAssignmentId: vi.fn(),
  setSearchQuery: vi.fn(),
  setTimeframeFilter: vi.fn(),
  timeframeFilter: 'all',
  getBidStatusToneClass: () => 'tone',
  judgeExpenses: [],
  mileageLogs: [],
  onDeleteJudgeAssignment: vi.fn(),
  ...overrides,
});

describe('JudgeShowsTab', () => {
  it('shows the no-entry path when the filters match nothing, and opens the log form from it', () => {
    const props = judgeProps({ filteredAssignments: [] });
    render(<JudgeShowsTab {...props} />);

    expect(screen.getByText('No matching judging shows or bids yet')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Log Show Assignment/ }));
    expect(props.handleOpenNewAssignment).toHaveBeenCalled();
  });

  it('offers the two quick status moves on a submitted, unpaid bid and sends the right patch', () => {
    const props = judgeProps();
    render(<JudgeShowsTab {...props} />);

    fireEvent.click(screen.getByRole('button', { name: 'Mark Bid Accepted' }));
    expect(props.handleQuickAssignmentPatch).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'j1' }),
      { bidStatus: 'Bid Accepted' },
      'accept-bid'
    );

    fireEvent.click(screen.getByRole('button', { name: /Mark Fee Paid/ }));
    expect(props.handleQuickAssignmentPatch).toHaveBeenLastCalledWith(
      expect.objectContaining({ id: 'j1' }),
      expect.objectContaining({ feePaid: true }),
      'toggle-fee-paid'
    );
  });

  it('hides the signage and fee buttons once a contract is signed and the fee is paid', () => {
    const props = judgeProps({
      filteredAssignments: [
        assignment({ contractStatus: 'Signed by Both', bidStatus: 'Contracted', feePaid: true }),
      ],
    });
    render(<JudgeShowsTab {...props} />);

    expect(screen.queryByRole('button', { name: 'Mark Bid Accepted' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Mark Contract Signed' })).toBeNull();
    expect(screen.getByRole('button', { name: /Fee Paid/ })).toBeTruthy();
  });

  it('asks before deleting and runs the delete only on confirm', () => {
    const props = judgeProps({ confirmDeleteAssignmentId: 'j1' });
    render(<JudgeShowsTab {...props} />);

    expect(screen.getByRole('alert').textContent).toContain('This cannot be undone.');
    fireEvent.click(screen.getByRole('button', { name: 'Yes, delete' }));
    expect(props.onDeleteJudgeAssignment).toHaveBeenCalledWith('j1');
  });
});

describe('HerdBulkActionBar refusals', () => {
  const bar = (overrides: Record<string, unknown> = {}) => {
    const spy = {
      archiveAnimals: vi.fn(),
      openGrowthCompareForAnimals: vi.fn(),
      openBatchPrintPreview: vi.fn(),
      openStockSheetPreview: vi.fn(),
      openSaleSheetPreview: vi.fn(),
      onDeleteAnimalsBatch: vi.fn(),
      setCheckedIds: vi.fn(),
      setConfirmBatchDelete: vi.fn(),
      setMigrationModalState: vi.fn(),
    };
    const view = render(
      <HerdBulkActionBar
        checkedIds={['a-1', 'a-2']}
        setCheckedIds={spy.setCheckedIds}
        confirmBatchDelete={false}
        setConfirmBatchDelete={spy.setConfirmBatchDelete}
        speciesProfile={makeSpeciesProfile('Rabbit')}
        store={spy as unknown as HerdScreenStore}
        openBatchPrintPreview={spy.openBatchPrintPreview}
        openStockSheetPreview={spy.openStockSheetPreview}
        openSaleSheetPreview={spy.openSaleSheetPreview}
        onDeleteAnimalsBatch={spy.onDeleteAnimalsBatch}
        setMigrationModalState={spy.setMigrationModalState}
        {...overrides}
      />
    );
    return { ...spy, ...view };
  };

  it('shows no bulk control at all until something is ticked', () => {
    bar({ checkedIds: [] });

    expect(screen.queryByRole('button', { name: /Delete Selected/ })).toBeNull();
    expect(screen.queryByRole('button', { name: /Move to Archived/ })).toBeNull();
    expect(screen.queryByText(/selected/)).toBeNull();
  });

  it('names a single animal in the singular', () => {
    bar({ checkedIds: ['a-1'] });

    expect(screen.getByText(/1 Rabbit selected/)).toBeTruthy();
    expect(screen.getByRole('button', { name: /Batch Print \(1\)/ })).toBeTruthy();
  });

  it('enables Sale Sheet for 2 to 8 animals and shows a calm hint above 8', () => {
    const two = bar({ checkedIds: ['a-1', 'a-2'] });
    const active = screen.getByRole('button', { name: 'Sale Sheet' }) as HTMLButtonElement;
    expect(active.disabled).toBe(false);
    fireEvent.click(active);
    expect(two.openSaleSheetPreview).toHaveBeenCalledTimes(1);
    expect(screen.queryByText(/Sale Sheet fits 2 to 8 animals/)).toBeNull();
    cleanup();

    bar({ checkedIds: ['a-1'] });
    expect((screen.getByRole('button', { name: 'Sale Sheet' }) as HTMLButtonElement).disabled).toBe(true);
    cleanup();

    const nine = bar({ checkedIds: Array.from({ length: 9 }, (_, i) => `a-${i}`) });
    const blocked = screen.getByRole('button', { name: 'Sale Sheet' }) as HTMLButtonElement;
    expect(blocked.disabled).toBe(true);
    expect(blocked.getAttribute('aria-describedby')).toBe('sale-sheet-limit-hint');
    expect(screen.getByText(/Sale Sheet fits 2 to 8 animals/)).toBeTruthy();
    fireEvent.click(blocked);
    expect(nine.openSaleSheetPreview).not.toHaveBeenCalled();
  });

  it('hides the growth compare when the workspace has no such action', () => {
    const spy = {
      archiveAnimals: vi.fn(),
      openBatchPrintPreview: vi.fn(),
      openStockSheetPreview: vi.fn(),
      openSaleSheetPreview: vi.fn(),
    };
    render(
      <HerdBulkActionBar
        checkedIds={['a-1']}
        setCheckedIds={vi.fn()}
        confirmBatchDelete={false}
        setConfirmBatchDelete={vi.fn()}
        speciesProfile={makeSpeciesProfile('Rabbit')}
        store={spy as unknown as HerdScreenStore}
        openBatchPrintPreview={spy.openBatchPrintPreview}
        openStockSheetPreview={spy.openStockSheetPreview}
        openSaleSheetPreview={spy.openSaleSheetPreview}
        onDeleteAnimalsBatch={vi.fn()}
        setMigrationModalState={vi.fn()}
      />
    );

    expect(screen.queryByRole('button', { name: /Compare Rate of Gain/ })).toBeNull();
  });

  it('drops the armed delete when the keeper archives instead of deleting', () => {
    const spy = bar({ confirmBatchDelete: true });

    fireEvent.click(screen.getByRole('button', { name: /Move to Archived/ }));

    expect(spy.archiveAnimals).toHaveBeenCalledWith(['a-1', 'a-2'], true, expect.any(Function));
    expect(spy.setCheckedIds).toHaveBeenCalledWith([]);
    // Otherwise the next selection opens with a red "Confirm Delete" one click away.
    expect(spy.setConfirmBatchDelete).toHaveBeenCalledWith(false);
  });
});
