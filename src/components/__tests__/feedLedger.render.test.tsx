// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Feed ledger render coverage: the inventory KPIs and lot cards, search plus stock filters,
 * the recall-watch and delete flows, the purchase editor, intake allocation validation and
 * targets, and the biosecurity tab's purge policy, lot trace and manufacturer directory.
 */

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FeedLedgerScreen } from '../FeedLedgerScreen';
import {
  clearSandboxModuleOverrides,
  resetSandboxModuleOverridesCache,
  setSandboxModuleOverride,
} from '../../app/moduleHiderIds';
import type { ActiveSpeciesData } from '../../hooks/workspaceStore/storeFacades';
import type {
  WorkspaceSnapshot,
  BreedingRecord,
  CageLocation,
  FeedAllocation,
  FeedBatch,
} from '../../domain/models';
import {
  makeAnimal,
  makeEmptySnapshot,
  makeSettings,
  makeSpeciesProfile,
} from '../../domain/__tests__/testFixtures';
import { activeDataFrom } from './activeSpeciesDataFixture';

const TS = '2026-01-15T12:00:00.000Z';

const batch = (overrides: Partial<FeedBatch> & Pick<FeedBatch, 'id'>): FeedBatch => ({
  species: 'Rabbit',
  brand: 'Purina',
  productName: 'Show Hutch 17%',
  lotNumber: '4291A-0814',
  millCode: 'P12',
  manufactureDateIso: '2026-01-05',
  purchaseDateIso: '2026-01-10',
  bagCount: 4,
  bagWeightValue: 25,
  bagWeightUnit: 'lbs',
  totalQuantity: 100,
  remainingQuantity: 50,
  lowStockThreshold: 10,
  totalCostCents: 4650,
  supplierName: 'Valley Co-op',
  proteinPercent: 17,
  notes: '',
  createdAt: TS,
  updatedAt: TS,
  ...overrides,
});

const allocation = (
  overrides: Partial<FeedAllocation> & Pick<FeedAllocation, 'id'>
): FeedAllocation => ({
  species: 'Rabbit',
  feedBatchId: 'b1',
  targetType: 'cage',
  targetId: 'c1',
  targetLabel: 'Row A (Growout)',
  dateIso: '2026-02-01',
  quantity: 25,
  unit: 'lbs',
  notes: '',
  createdAt: TS,
  updatedAt: TS,
  ...overrides,
});

const cage = (id: string, label: string, section: string): CageLocation => ({
  id,
  species: 'Rabbit',
  label,
  section,
  capacity: 2,
  notes: '',
  createdAt: TS,
  updatedAt: TS,
});

const breeding = (id: string): BreedingRecord => ({
  id,
  species: 'Rabbit',
  sireId: 'a-buck',
  damId: 'a-doe',
  sireName: 'Buck B',
  damName: 'Doe A',
  bredDateIso: '2026-03-01',
  expectedDueDateIso: '2026-04-01',
  actualBirthDateIso: '',
  projectedCoiPercent: 0,
  liveCount: 0,
  stillbornCount: 0,
  fosteredCount: 0,
  weanedCount: 0,
  offspringCreated: false,
  status: 'Bred',
  notes: '',
  createdAt: TS,
  updatedAt: TS,
});

function buildWorkspace(
  overrides: {
    feedBatches?: FeedBatch[];
    feedAllocations?: FeedAllocation[];
    windowDays?: 0 | 30 | 60 | 90;
  } = {}
) {
  const settings = makeSettings({
    currencyCode: 'USD',
    feedTagPurgeWindowDays: overrides.windowDays ?? 60,
  });
  const speciesProfile = makeSpeciesProfile('Rabbit');
  const animals = [
    makeAnimal('a-doe', { name: 'Willow', tattoo: 'WILLOW' }),
    makeAnimal('a-buck', { name: 'Buck B', sex: 'Male' }),
  ];
  const cages = [cage('c1', 'Row A', 'Growout'), cage('c2', 'Row B', 'Nursery')];
  const breedings = [breeding('br1')];
  const feedBatches =
    overrides.feedBatches ??
    [
      batch({ id: 'b1' }),
      batch({
        id: 'b2',
        brand: 'Nutrena',
        productName: 'Layer Pellet',
        lotNumber: '7720-B',
        bagCount: 2,
        bagWeightValue: 50,
        totalQuantity: 100,
        remainingQuantity: 5,
        totalCostCents: 3200,
        proteinPercent: 16,
        recallFlagged: true,
        recallNote: 'Mold odor reported',
        tagPhotoThumbnailDataUrl: 'data:image/png;base64,AAAA',
        tagPhotoBytes: 2048,
        tagPhotoCapturedDateIso: '2026-01-01',
      }),
      batch({
        id: 'b3',
        brand: 'Kent',
        productName: 'Grower Crumble',
        lotNumber: '',
        millCode: '',
        totalQuantity: 50,
        remainingQuantity: 0,
        totalCostCents: 0,
        proteinPercent: undefined,
        supplierName: '',
        tagPhotoPurgedAtIso: '2026-02-01T00:00:00.000Z',
        tagPhotoBytesReclaimed: 4096,
        notes: 'Second cut pallet',
      }),
    ];
  const feedAllocations = overrides.feedAllocations ?? [
    allocation({ id: 'al1', targetType: 'cage', targetId: 'c1', targetLabel: 'Row A (Growout)' }),
    allocation({
      id: 'al2',
      targetType: 'animal',
      targetId: 'a-doe',
      targetLabel: 'Willow (WILLOW)',
      quantity: 10,
      notes: 'Morning scoop',
    }),
  ];
  const snapshot: WorkspaceSnapshot = makeEmptySnapshot({
    settings,
    speciesProfiles: [speciesProfile],
    animals,
    cages,
    breedings,
    feedBatches,
    feedAllocations,
  });
  const activeData: ActiveSpeciesData = activeDataFrom(snapshot);;
  return { activeData, snapshot, settings };
}

function renderFeed(
  options: {
    feedBatches?: FeedBatch[];
    feedAllocations?: FeedAllocation[];
    windowDays?: 0 | 30 | 60 | 90;
    saveBatchResult?: boolean;
    saveAllocationResult?: boolean;
  } = {}
) {
  const { activeData, snapshot, settings } = buildWorkspace(options);
  const spies = {
    onBackToHub: vi.fn(),
    onOpenAnimal: vi.fn(),
    onSaveFeedBatch: vi.fn(async () => options.saveBatchResult ?? true),
    onDeleteFeedBatch: vi.fn(),
    onLogFeedAllocation: vi.fn(async () => options.saveAllocationResult ?? true),
    onDeleteFeedAllocation: vi.fn(),
    onRunBiosecurityPurge: vi.fn(async () => ({ purgedCount: 1, reclaimedBytes: 2048 })),
    onUpdateSettings: vi.fn(),
    onLoadFullTagPhoto: vi.fn(async () => null),
  };
  const utils = render(
    <FeedLedgerScreen
      snapshot={snapshot}
      activeData={activeData}
      settings={settings}
      {...spies}
    />
  );
  return { ...spies, ...utils };
}

beforeEach(() => {
  setSandboxModuleOverride('cages', 'active');
});

afterEach(() => {
  cleanup();
  clearSandboxModuleOverrides();
  resetSandboxModuleOverridesCache();
  vi.restoreAllMocks();
});

describe('FeedLedgerScreen inventory', () => {
  it('leaves out cage and pen controls and copy while cages are hidden', () => {
    clearSandboxModuleOverrides();
    resetSandboxModuleOverridesCache();
    renderFeed();

    expect(document.body.textContent).not.toMatch(/\bcages?\b|\bpens?\b/i);
    fireEvent.click(screen.getByRole('tab', { name: 'Intake Allocations (2)' }));
    expect(document.body.textContent).not.toMatch(/\bcages?\b|\bpens?\b/i);
    expect(screen.queryByRole('option', { name: /Cage/i })).toBeNull();
    fireEvent.click(
      screen.getByRole('tab', { name: 'Biosecurity, Lot Trace & Manufacturers' })
    );
    expect(document.body.textContent).not.toMatch(/\bcages?\b/i);
    expect(screen.queryByText(/Cage \/ Pen|Cages \/ Pens|Trace Exposed Pens/)).toBeNull();
  });

  it('renders the empty ledger with zeroed KPIs and no export', () => {
    renderFeed({ feedBatches: [], feedAllocations: [] });

    expect(screen.getByRole('heading', { name: /Rabbit Feed Inventory & Lot Ledger/ })).toBeTruthy();
    expect(screen.getByText('0 lbs')).toBeTruthy();
    expect(screen.getByText('0 batches recorded')).toBeTruthy();
    expect(screen.getByText('0 Lots · 0 Feeds')).toBeTruthy();
    expect(screen.getByText(/No Rabbit feed batches logged yet/)).toBeTruthy();
    expect(screen.getByRole('button', { name: /Export Ledger \(\.CSV\)/ })).toHaveProperty(
      'disabled',
      true
    );
    expect(screen.getByRole('tab', { name: 'Inventory & Lots (0)' })).toBeTruthy();

    fireEvent.click(screen.getByRole('tab', { name: 'Intake Allocations (0)' }));
    expect(screen.getByText(/Add a purchased feed batch first/)).toBeTruthy();
  });

  it('renders the KPI strip, recall banner, lot cards and tab counts', () => {
    renderFeed();

    expect(screen.getByText('55 lbs')).toBeTruthy();
    expect(screen.getByText('2 active · 1 finished')).toBeTruthy();
    expect(screen.getByText('$78.50')).toBeTruthy();
    expect(screen.getByText('3 batches recorded')).toBeTruthy();
    expect(screen.getByText('2 Lots · 2 Feeds')).toBeTruthy();
    expect(screen.getByText('1 batch low stock')).toBeTruthy();
    expect(screen.getByText(/1 kept \(/)).toBeTruthy();
    expect(screen.getByText('1 ready for auto-purge')).toBeTruthy();

    expect(screen.getByRole('alert')).toBeTruthy();
    expect(screen.getByText(/1 Flagged Feed Lot Under Biosecurity Watch/)).toBeTruthy();
    expect(screen.getByText(/Nutrena \(Lot 7720-B\)/)).toBeTruthy();

    expect(screen.getByText('Purina · Show Hutch 17%')).toBeTruthy();
    expect(screen.getByText('4291A-0814')).toBeTruthy();
    expect(screen.getByText(/50 \/ 100 lbs left/)).toBeTruthy();
    expect(screen.getByText(/4 × 25 lbs · 2 allocations/)).toBeTruthy();
    expect(screen.getAllByText('Low Stock').length).toBeGreaterThan(0);
    expect(screen.getByText('Depleted')).toBeTruthy();
    expect(screen.getByText(/Mold odor reported/)).toBeTruthy();
    expect(screen.getByText(/Tag photo biosecurity-purged on/)).toBeTruthy();

    expect(screen.getByRole('tab', { name: 'Inventory & Lots (3)' })).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'Intake Allocations (2)' })).toBeTruthy();
  });

  it('filters batches by search, stock state, recall and photo', () => {
    renderFeed();

    fireEvent.change(
      screen.getByLabelText('Search feed batches by brand, product, lot number, or supplier'),
      { target: { value: '7720' } }
    );
    expect(screen.getByText('Nutrena · Layer Pellet')).toBeTruthy();
    expect(screen.queryByText('Purina · Show Hutch 17%')).toBeNull();

    fireEvent.change(
      screen.getByLabelText('Search feed batches by brand, product, lot number, or supplier'),
      { target: { value: 'nothing here' } }
    );
    expect(screen.getByText('No feed batches match your filter')).toBeTruthy();

    fireEvent.change(
      screen.getByLabelText('Search feed batches by brand, product, lot number, or supplier'),
      { target: { value: '' } }
    );

    fireEvent.click(screen.getByRole('button', { name: 'Low Stock' }));
    expect(screen.getByText('Nutrena · Layer Pellet')).toBeTruthy();
    expect(screen.queryByText('Purina · Show Hutch 17%')).toBeNull();
    // The KPI counts 1 low-stock lot; the depleted lot is badged Depleted, so the filter must not list it.
    expect(screen.getByText('1 batch low stock')).toBeTruthy();
    expect(screen.queryByText('Kent · Grower Crumble')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Recall Flagged' }));
    expect(screen.getByText('Nutrena · Layer Pellet')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Tag Photo Kept' }));
    expect(screen.getByText('Nutrena · Layer Pellet')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'In Stock' }));
    expect(screen.getByText('Purina · Show Hutch 17%')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'All' }));
    expect(screen.getByText('Kent · Grower Crumble')).toBeTruthy();
  });

  it('flags a batch with a note and clears a flagged batch', async () => {
    const spies = renderFeed();

    fireEvent.click(screen.getAllByRole('button', { name: /Flag Recall/ })[0]);
    const note = screen.getByPlaceholderText(/Mold odor, feed refusal/);
    fireEvent.change(note, { target: { value: 'Feed refusal' } });
    fireEvent.click(screen.getByRole('button', { name: 'Confirm Recall Flag' }));

    await waitFor(() => expect(spies.onSaveFeedBatch).toHaveBeenCalledTimes(1));
    expect(spies.onSaveFeedBatch).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 'b1',
        recallFlagged: true,
        recallNote: 'Feed refusal',
      })
    );

    fireEvent.click(screen.getByRole('button', { name: 'Clear Recall Flag' }));
    await waitFor(() => expect(spies.onSaveFeedBatch).toHaveBeenCalledTimes(2));
    expect(spies.onSaveFeedBatch).toHaveBeenLastCalledWith(
      expect.objectContaining({ id: 'b2', recallFlagged: false })
    );
  });

  it('deletes a batch only after the inline confirmation names it', async () => {
    const spies = renderFeed();

    fireEvent.click(screen.getByRole('button', { name: 'Delete feed batch Purina' }));
    expect(
      screen
        .getAllByRole('alert')
        .some((node) =>
          /Delete the feed batch “Purina[^”]*”.*This cannot be undone\./.test(
            node.textContent || ''
          )
        )
    ).toBe(true);
    expect(spies.onDeleteFeedBatch).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Keep' }));
    expect(screen.queryByRole('button', { name: 'Yes, delete' })).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Delete feed batch Purina' }));
    fireEvent.click(screen.getByRole('button', { name: 'Yes, delete' }));

    await waitFor(() => expect(spies.onDeleteFeedBatch).toHaveBeenCalledWith('b1'));
  });

  it('opened from a card, the editor creates a batch with cents, protein and bag math', async () => {
    const spies = renderFeed();

    fireEvent.click(screen.getByRole('button', { name: /Log Feed Purchase \/ Scan Tag/ }));
    expect(screen.getByRole('dialog')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Add Feed Batch' }));
    expect(screen.getByText('Enter a feed brand or product name before saving.')).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Feed Brand / Manufacturer *'), {
      target: { value: 'Kalmbach' },
    });
    fireEvent.change(screen.getByLabelText('Formula / Product Name'), {
      target: { value: 'Show Pellets' },
    });
    fireEvent.change(screen.getByLabelText('Mill Lot Number'), { target: { value: 'XYZ-1' } });
    fireEvent.change(screen.getByLabelText('Bags / Bales'), { target: { value: '2' } });
    fireEvent.change(screen.getByLabelText('Wt / Bag'), { target: { value: '25' } });
    fireEvent.change(screen.getByLabelText('Total Cost (USD)'), { target: { value: '46.5' } });
    fireEvent.change(screen.getByLabelText('Protein %'), { target: { value: '17.4' } });
    fireEvent.change(screen.getByLabelText('Supplier / Feed Store'), {
      target: { value: 'Mill Co' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Add Feed Batch' }));

    await waitFor(() => expect(spies.onSaveFeedBatch).toHaveBeenCalledTimes(1));
    expect(spies.onSaveFeedBatch).toHaveBeenCalledWith(
      expect.objectContaining({
        species: 'Rabbit',
        brand: 'Kalmbach',
        productName: 'Show Pellets',
        lotNumber: 'XYZ-1',
        bagCount: 2,
        bagWeightValue: 25,
        totalQuantity: 50,
        totalCostCents: 4650,
        proteinPercent: 17.4,
        supplierName: 'Mill Co',
      })
    );
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('keeps the editor open and the draft intact when the save is refused', async () => {
    renderFeed({ saveBatchResult: false });

    fireEvent.click(screen.getByRole('button', { name: /Log Feed Purchase \/ Scan Tag/ }));
    fireEvent.change(screen.getByLabelText('Feed Brand / Manufacturer *'), {
      target: { value: 'Kalmbach' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Add Feed Batch' }));

    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: 'Add Feed Batch' })
      ).toBeTruthy()
    );
    expect(screen.getByRole('dialog')).toBeTruthy();
    expect((screen.getByLabelText('Feed Brand / Manufacturer *') as HTMLInputElement).value).toBe(
      'Kalmbach'
    );
  });

  it('edits an existing batch and keeps its id', async () => {
    const spies = renderFeed();

    fireEvent.click(screen.getByRole('button', { name: 'Edit feed batch Purina' }));
    expect(screen.getByText('Edit Feed Batch & Lot Record')).toBeTruthy();
    expect((screen.getByLabelText('Feed Brand / Manufacturer *') as HTMLInputElement).value).toBe(
      'Purina'
    );

    fireEvent.change(screen.getByLabelText('Remaining Qty'), { target: { value: '30' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save Feed Batch' }));

    await waitFor(() => expect(spies.onSaveFeedBatch).toHaveBeenCalledTimes(1));
    expect(spies.onSaveFeedBatch).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'b1', brand: 'Purina', remainingQuantity: 30 })
    );
  });
});

describe('FeedLedgerScreen allocations', () => {
  it('validates the batch and quantity, then logs a cage allocation', async () => {
    const spies = renderFeed();

    fireEvent.click(screen.getByRole('tab', { name: 'Intake Allocations (2)' }));
    // The form preselects the first batch with stock left, so only the target and quantity are open.
    expect((screen.getByLabelText('Feed Batch *') as HTMLSelectElement).value).toBe('b1');

    fireEvent.change(screen.getByLabelText('Rabbit Cage / Pen'), { target: { value: 'c1' } });
    fireEvent.change(screen.getByLabelText('Quantity *'), { target: { value: '25' } });
    fireEvent.change(screen.getByLabelText('Notes (Optional)'), {
      target: { value: 'Morning refill' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save Feed Allocation' }));

    await waitFor(() => expect(spies.onLogFeedAllocation).toHaveBeenCalledTimes(1));
    expect(spies.onLogFeedAllocation).toHaveBeenCalledWith(
      expect.objectContaining({
        feedBatchId: 'b1',
        targetType: 'cage',
        targetId: 'c1',
        targetLabel: 'Row A (Growout)',
        quantity: 25,
        unit: 'lbs',
        notes: 'Morning refill',
      }),
      { syncLinkedCageFeed: true }
    );
    await waitFor(() => expect((screen.getByLabelText('Quantity *') as HTMLInputElement).value).toBe(''));
  });

  it('accepts the whole-number quantity its placeholder offers, without a step mismatch', () => {
    renderFeed();

    fireEvent.click(screen.getByRole('tab', { name: 'Intake Allocations (2)' }));
    const qty = screen.getByLabelText('Quantity *') as HTMLInputElement;
    expect(qty.placeholder).toBe('e.g. 25');
    expect(qty.getAttribute('step')).toBe('any');

    for (const value of ['25', '5', '0.5', '10.01']) {
      fireEvent.change(qty, { target: { value } });
      expect(qty.validity.stepMismatch, `value ${value}`).toBe(false);
      expect(qty.checkValidity(), `value ${value}`).toBe(true);
    }
  });

  it('allocates to a litter label and to a free-text workspace group', async () => {
    const spies = renderFeed();

    fireEvent.click(screen.getByRole('tab', { name: 'Intake Allocations (2)' }));
    fireEvent.change(screen.getByLabelText('Feed Batch *'), { target: { value: 'b1' } });
    fireEvent.change(screen.getByLabelText('Target Type'), { target: { value: 'litter' } });
    fireEvent.change(screen.getByLabelText('Active Litter / Breeding Record'), {
      target: { value: 'br1' },
    });
    fireEvent.change(screen.getByLabelText('Quantity *'), { target: { value: '4.01' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save Feed Allocation' }));

    await waitFor(() => expect(spies.onLogFeedAllocation).toHaveBeenCalledTimes(1));
    expect(spies.onLogFeedAllocation).toHaveBeenLastCalledWith(
      expect.objectContaining({
        targetType: 'litter',
        targetId: 'br1',
        targetLabel: 'Willow × Buck B (Bred · 2026-03-01)',
      }),
      { syncLinkedCageFeed: false }
    );

    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Save Feed Allocation' })).toBeTruthy()
    );
    fireEvent.change(screen.getByLabelText('Target Type'), { target: { value: 'general' } });
    fireEvent.change(screen.getByLabelText('Group / Section Label'), {
      target: { value: 'Growout Row B' },
    });
    fireEvent.change(screen.getByLabelText('Quantity *'), { target: { value: '6.01' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save Feed Allocation' }));

    await waitFor(() => expect(spies.onLogFeedAllocation).toHaveBeenCalledTimes(2));
    expect(spies.onLogFeedAllocation).toHaveBeenLastCalledWith(
      expect.objectContaining({ targetType: 'general', targetLabel: 'Growout Row B' }),
      { syncLinkedCageFeed: false }
    );
  });

  it('opens an animal from an allocation row and deletes one after confirmation', async () => {
    const spies = renderFeed();

    fireEvent.click(screen.getByRole('tab', { name: 'Intake Allocations (2)' }));
    fireEvent.click(screen.getByRole('button', { name: 'Willow (WILLOW)' }));
    expect(spies.onOpenAnimal).toHaveBeenCalledWith('a-doe');

    fireEvent.click(screen.getAllByRole('button', { name: 'Remove' })[0]);
    fireEvent.click(screen.getByRole('button', { name: /Restore & delete/ }));

    await waitFor(() => expect(spies.onDeleteFeedAllocation).toHaveBeenCalledWith('al1'));
  });
});

describe('FeedLedgerScreen biosecurity tab', () => {
  it('changes the purge window and runs the purge', async () => {
    const spies = renderFeed();

    fireEvent.click(
      screen.getByRole('tab', { name: 'Biosecurity, Lot Trace & Manufacturers' })
    );
    expect(screen.getByText('1 indexed photo', { exact: false })).toBeTruthy();

    fireEvent.click(screen.getByRole('radio', { name: /90 Days/ }));
    expect(spies.onUpdateSettings).toHaveBeenCalledWith(
      { feedTagPurgeWindowDays: 90 },
      { silent: true }
    );

    fireEvent.click(screen.getByRole('button', { name: /Purge Eligible Tag Photos Now \(1\)/ }));
    expect(spies.onRunBiosecurityPurge).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Confirm Purge' }));
    await waitFor(() =>
      expect(spies.onRunBiosecurityPurge).toHaveBeenCalledWith({ windowDays: 60 })
    );
  });

  it('traces a lot to its pens and animals, and searches the manufacturer directory', async () => {
    const spies = renderFeed();
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: vi.fn(async () => undefined) },
    });

    fireEvent.click(
      screen.getByRole('tab', { name: 'Biosecurity, Lot Trace & Manufacturers' })
    );

    fireEvent.change(screen.getByLabelText('Trace feed lot number or mill code'), {
      target: { value: 'zzz' },
    });
    expect(screen.getByText(/No batches matched "zzz"/)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: '4291A-0814' }));
    expect(screen.getByText(/Lot 4291A-0814/)).toBeTruthy();
    expect(screen.getByText('Cages / Pens (1)')).toBeTruthy();
    expect(screen.getByText('Row A (Growout)')).toBeTruthy();
    expect(screen.getByText('Litters / Pairings (0)')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Willow' }));
    expect(spies.onOpenAnimal).toHaveBeenCalledWith('a-doe');

    fireEvent.change(screen.getByLabelText('Search feed manufacturer directory'), {
      target: { value: 'Purina' },
    });
    expect(screen.getAllByRole('article').length).toBeGreaterThan(0);
    fireEvent.click(screen.getAllByRole('button', { name: /Copy #/ })[0]);
    await waitFor(() =>
      expect(navigator.clipboard.writeText).toHaveBeenCalled()
    );
    await waitFor(() => expect(screen.getByRole('button', { name: /Copied/ })).toBeTruthy());
  });
});
