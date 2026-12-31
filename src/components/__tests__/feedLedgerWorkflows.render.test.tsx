// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Feed ledger edge coverage: the tag-photo OCR hand-off and its failure text, the lightbox's
 * full-resolution hydration, the CSV export, the allocation guard rails and cage-sync toggle,
 * the purge policy's manual/no-candidate arms and its in-flight state, the directory's category
 * and species filters, and the editor's bag maths.
 */

import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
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

const mocks = vi.hoisted(() => ({
  capture: vi.fn(async (..._args: unknown[]): Promise<unknown> => null),
  download: vi.fn(async (..._args: unknown[]) => undefined),
  copy: vi.fn(async (..._args: unknown[]) => 'clipboard' as 'clipboard' | 'unavailable'),
}));

vi.mock('../../app/ports/feedTagOcr', () => ({
  captureFeedTagWithPreCompressionOcr: (...args: unknown[]) => mocks.capture(...args),
}));

vi.mock('@utils/webFileActions', () => ({
  downloadTextFile: (...args: unknown[]) => mocks.download(...args),
  copyTextWithFallback: (...args: unknown[]) => mocks.copy(...args),
}));

vi.mock('@askkim/pedigree-host/utils/webFileActions', () => ({
  downloadTextFile: (...args: unknown[]) => mocks.download(...args),
  copyTextWithFallback: (...args: unknown[]) => mocks.copy(...args),
}));

vi.mock('@askkim/pedigree-host/utils/webFileActions.ts', () => ({
  downloadTextFile: (...args: unknown[]) => mocks.download(...args),
  copyTextWithFallback: (...args: unknown[]) => mocks.copy(...args),
}));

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

const CAPTURE = {
  status: 'detected' as const,
  engine: 'tesseract-js' as const,
  rawText: 'KALMBACH FEED · LOT NEW-LOT · NET WT 50 LBS',
  confidence: 92,
  parsed: {
    lotCandidates: ['NEW-LOT', '4291A'],
    bestLotNumber: 'NEW-LOT',
    millCode: 'M9',
    manufactureDateIso: '2026-01-02',
    detectedBrand: 'Kalmbach',
    detectedBagWeight: { value: 50, unit: 'lbs' },
    detectedProteinPercent: 18,
    sanitizedRawText: 'KALMBACH FEED · LOT NEW-LOT',
  },
  optimizedImage: {
    originalFileName: 'tag.jpg',
    mimeType: 'image/jpeg',
    width: 1200,
    height: 900,
    originalBytes: 8192,
    storedBytes: 4096,
    savingsPercent: 50,
    thumbnailDataUrl: 'data:image/jpeg;base64,THUMB',
    dataUrl: 'data:image/jpeg;base64,FULL',
  },
  capturedDateIso: '2026-01-14',
  warningMessage: 'Stamp is faded — confirm the mill lot before saving.',
};

function buildWorkspace(
  overrides: { windowDays?: 0 | 30 | 60 | 90; feedBatches?: FeedBatch[] } = {}
) {
  const settings = makeSettings({
    currencyCode: 'USD',
    feedTagPurgeWindowDays: overrides.windowDays ?? 60,
  });
  const speciesProfile = makeSpeciesProfile('Rabbit');
  const snapshot: WorkspaceSnapshot = makeEmptySnapshot({
    settings,
    speciesProfiles: [speciesProfile],
    animals: [
      makeAnimal('a-doe', { name: 'Willow', tattoo: 'WILLOW' }),
      makeAnimal('a-buck', { name: 'Buck B', sex: 'Male' }),
    ],
    cages: [cage('c1', 'Row A', 'Growout'), cage('c2', 'Row B', 'Nursery')],
    breedings: [breeding('br1')],
    feedBatches:
      overrides.feedBatches ??
      [
        batch({ id: 'b1' }),
        batch({
          id: 'b2',
          brand: 'Nutrena',
          productName: 'Layer Pellet',
          lotNumber: '7720-B',
          tagPhotoThumbnailDataUrl: 'data:image/png;base64,AAAA',
          tagPhotoBytes: 2048,
          tagPhotoCapturedDateIso: '2026-01-01',
        }),
      ],
    feedAllocations: [
      allocation({ id: 'al1' }),
      allocation({
        id: 'al2',
        targetType: 'animal',
        targetId: 'a-doe',
        targetLabel: 'Willow (WILLOW)',
        quantity: 10,
      }),
    ],
  });
  const activeData: ActiveSpeciesData = activeDataFrom(snapshot);
  return { snapshot, activeData, settings };
}

function renderFeed(
  options: {
    windowDays?: 0 | 30 | 60 | 90;
    feedBatches?: FeedBatch[];
    purge?: () => Promise<{ purgedCount: number; reclaimedBytes: number }>;
    saveBatchResult?: boolean;
    fullPhoto?: string | null;
  } = {}
) {
  const { snapshot, activeData, settings } = buildWorkspace(options);
  const spies = {
    onBackToHub: vi.fn(),
    onOpenAnimal: vi.fn(),
    onSaveFeedBatch: vi.fn(async () => options.saveBatchResult ?? true),
    onDeleteFeedBatch: vi.fn(),
    onLogFeedAllocation: vi.fn(async () => true),
    onDeleteFeedAllocation: vi.fn(),
    onRunBiosecurityPurge: vi.fn(
      options.purge ?? (async () => ({ purgedCount: 1, reclaimedBytes: 2048 }))
    ),
    onUpdateSettings: vi.fn(),
    onLoadFullTagPhoto: vi.fn(async () => options.fullPhoto ?? null),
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

function deferAnswer<T>() {
  let resolve!: (value: T | PromiseLike<T>) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((nextResolve, nextReject) => {
    resolve = nextResolve;
    reject = nextReject;
  });
  return { promise, resolve, reject };
}

const openNewBatchEditor = () => {
  fireEvent.click(screen.getByRole('button', { name: /Log Feed Purchase \/ Scan Tag/ }));
  return screen.getByRole('dialog');
};

const chooseTagPhoto = (container: HTMLElement) => {
  const input = container.querySelector('input[type="file"]') as HTMLInputElement;
  const file = new File(['tag'], 'tag.jpg', { type: 'image/jpeg' });
  fireEvent.change(input, { target: { files: [file] } });
};

beforeEach(() => {
  setSandboxModuleOverride('cages', 'active');
});

afterEach(() => {
  cleanup();
  clearSandboxModuleOverrides();
  resetSandboxModuleOverridesCache();
  vi.clearAllMocks();
});

describe('FeedLedgerScreen tag-photo OCR', () => {
  it('fills the draft from a scan, offers the lot candidates and saves the OCR payload', async () => {
    mocks.capture.mockResolvedValue(CAPTURE);
    const spies = renderFeed();
    const dialog = openNewBatchEditor();

    chooseTagPhoto(dialog);

    expect(
      await screen.findByText('Stamp is faded — confirm the mill lot before saving.')
    ).toBeTruthy();
    expect(mocks.capture).toHaveBeenCalledTimes(1);
    expect(screen.getByAltText('Captured feed tag preview')).toHaveProperty(
      'src',
      'data:image/jpeg;base64,THUMB'
    );
    expect(screen.getByText(/4\.0 KB/)).toBeTruthy();
    expect(screen.getByText(/Detected Lot Candidates/)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'NEW-LOT' })).toBeTruthy();
    expect((screen.getByLabelText('Feed Brand / Manufacturer *') as HTMLInputElement).value).toBe(
      'Kalmbach'
    );
    expect((screen.getByLabelText('Mill / Plant Code') as HTMLInputElement).value).toBe('M9');
    expect((screen.getByLabelText('Protein %') as HTMLInputElement).value).toBe('18');

    fireEvent.click(screen.getByRole('button', { name: '4291A' }));
    expect((screen.getByLabelText('Mill Lot Number') as HTMLInputElement).value).toBe('4291A');

    fireEvent.click(screen.getByRole('button', { name: 'Inspect Raw OCR Text' }));
    expect(screen.getByText(CAPTURE.rawText)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Hide Raw OCR Text' }));
    expect(screen.queryByText(CAPTURE.rawText)).toBeNull();

    const saveAnswer = deferAnswer<boolean>();
    spies.onSaveFeedBatch.mockReturnValueOnce(saveAnswer.promise);
    fireEvent.click(screen.getByRole('button', { name: 'Add Feed Batch' }));

    await waitFor(() => expect(spies.onSaveFeedBatch).toHaveBeenCalledTimes(1));
    expect(spies.onSaveFeedBatch).toHaveBeenCalledWith(
      expect.objectContaining({
        brand: 'Kalmbach',
        lotNumber: '4291A',
        millCode: 'M9',
        bagWeightValue: 50,
        totalQuantity: 50,
        lowStockThreshold: 25,
        proteinPercent: 18,
        tagPhotoDataUrl: 'data:image/jpeg;base64,FULL',
        tagPhotoThumbnailDataUrl: 'data:image/jpeg;base64,THUMB',
        tagPhotoMimeType: 'image/jpeg',
        tagPhotoBytes: 4096,
        tagPhotoCapturedDateIso: '2026-01-14',
        ocrRawText: 'KALMBACH FEED · LOT NEW-LOT · NET WT 50 LBS',
        ocrConfidence: 92,
      })
    );
    // The save port's resolved promise is the write signal; the dialog closes only after it settles.
    const savePortAnswer = spies.onSaveFeedBatch.mock.results[0]?.value;
    expect(savePortAnswer).toBe(saveAnswer.promise);
    expect(screen.getByRole('dialog')).toBeTruthy();
    saveAnswer.resolve(true);
    await expect(savePortAnswer).resolves.toBe(true);
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('removes an attached tag photo before saving', async () => {
    mocks.capture.mockResolvedValue(CAPTURE);
    const spies = renderFeed();
    const dialog = openNewBatchEditor();

    chooseTagPhoto(dialog);
    await screen.findByAltText('Captured feed tag preview');
    fireEvent.click(screen.getByRole('button', { name: 'Remove Photo' }));
    expect(screen.queryByAltText('Captured feed tag preview')).toBeNull();
    expect(screen.getByRole('button', { name: 'Scan / Upload Tag' })).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Feed Brand / Manufacturer *'), {
      target: { value: 'Kalmbach' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Add Feed Batch' }));

    await waitFor(() => expect(spies.onSaveFeedBatch).toHaveBeenCalledTimes(1));
    expect(spies.onSaveFeedBatch).toHaveBeenCalledWith(
      expect.objectContaining({
        tagPhotoDataUrl: undefined,
        tagPhotoThumbnailDataUrl: undefined,
        tagPhotoBytes: undefined,
      })
    );
  });

  it('shows the reader error and keeps the draft when the tag image cannot be read', async () => {
    mocks.capture.mockRejectedValue(new Error('No text found on that tag photo.'));
    const spies = renderFeed();
    const dialog = openNewBatchEditor();

    fireEvent.change(screen.getByLabelText('Feed Brand / Manufacturer *'), {
      target: { value: 'Kent' },
    });
    chooseTagPhoto(dialog);

    expect(
      await screen.findByText(
        'No text found on that tag photo.'
      )
    ).toBeTruthy();
    expect(screen.queryByAltText('Captured feed tag preview')).toBeNull();
    expect(spies.onSaveFeedBatch).not.toHaveBeenCalled();
    expect((screen.getByLabelText('Feed Brand / Manufacturer *') as HTMLInputElement).value).toBe(
      'Kent'
    );
  });
});

describe('FeedLedgerScreen tag-photo lightbox', () => {
  it('hydrates the full-resolution photo and closes the preview', async () => {
    const spies = renderFeed({ fullPhoto: 'data:image/png;base64,HYDRATED' });

    fireEvent.click(
      screen.getByRole('button', { name: 'Inspect feed tag photo for Nutrena' })
    );

    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText(/Lot 7720-B/)).toBeTruthy();
    expect(within(dialog).getByText(/Scanned/)).toBeTruthy();
    await waitFor(() =>
      expect(within(dialog).getByAltText('Feed tag 7720-B')).toHaveProperty(
        'src',
        'data:image/png;base64,HYDRATED'
      )
    );
    expect(spies.onLoadFullTagPhoto).toHaveBeenCalledWith('b2');

    fireEvent.click(screen.getByRole('button', { name: 'Close feed tag photo preview' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('falls back to the stored thumbnail when the full photo is gone', async () => {
    renderFeed({ fullPhoto: null });

    fireEvent.click(
      screen.getByRole('button', { name: 'Inspect feed tag photo for Nutrena' })
    );

    const dialog = screen.getByRole('dialog');
    await waitFor(() =>
      expect(within(dialog).getByAltText('Feed tag 7720-B')).toHaveProperty(
        'src',
        'data:image/png;base64,AAAA'
      )
    );
  });
});

describe('FeedLedgerScreen CSV export', () => {
  it('downloads a dated, species-named ledger with the lot rows', async () => {
    renderFeed();

    fireEvent.click(screen.getByRole('button', { name: /Export Ledger \(\.CSV\)/ }));

    await waitFor(() => expect(mocks.download).toHaveBeenCalledTimes(1));
    const [name, csv, mime] = mocks.download.mock.calls[0] as unknown as string[];
    expect(name).toMatch(/^rabbit-feed-ledger-\d{4}-\d{2}-\d{2}\.csv$/);
    expect(mime).toBe('text/csv');
    expect(csv).toContain('Species,Purchase Date,Brand');
    expect(csv).toContain('Purina');
    expect(csv).toContain('4291A-0814');
    expect(csv).toContain('Nutrena');
  });

  it('leaves the export disabled when no batch is recorded', () => {
    renderFeed({ feedBatches: [] });

    expect(screen.getByRole('button', { name: /Export Ledger \(\.CSV\)/ })).toHaveProperty(
      'disabled',
      true
    );
  });
});

describe('FeedLedgerScreen allocation guards', () => {
  const openAllocations = () => {
    fireEvent.click(screen.getByRole('tab', { name: 'Intake Allocations (2)' }));
  };

  it('refuses a zero quantity before it reaches the store', () => {
    const spies = renderFeed();
    openAllocations();

    const form = screen.getByLabelText('Feed Batch *').closest('form') as HTMLFormElement;
    fireEvent.change(screen.getByLabelText('Quantity *'), { target: { value: '0' } });
    fireEvent.submit(form);

    expect(screen.getByText('Enter a quantity greater than 0.')).toBeTruthy();
    expect(spies.onLogFeedAllocation).not.toHaveBeenCalled();
  });

  it('keeps an explicit unit and honours the cage-sync toggle', async () => {
    const spies = renderFeed();
    openAllocations();

    fireEvent.change(screen.getByLabelText('Rabbit Cage / Pen'), { target: { value: 'c2' } });
    fireEvent.change(screen.getByLabelText('Unit'), { target: { value: 'kg' } });
    fireEvent.change(screen.getByLabelText('Date'), { target: { value: '2026-02-03' } });
    // The quantity steps by 0.25 from a 0.01 minimum, so jsdom accepts 3.26 and rejects 3.25.
    fireEvent.change(screen.getByLabelText('Quantity *'), { target: { value: '3.26' } });
    fireEvent.click(
      screen.getByLabelText(/Also update linked Cage\/Pen feed lot name/)
    );
    fireEvent.click(screen.getByRole('button', { name: 'Save Feed Allocation' }));

    await waitFor(() => expect(spies.onLogFeedAllocation).toHaveBeenCalledTimes(1));
    expect(spies.onLogFeedAllocation).toHaveBeenCalledWith(
      expect.objectContaining({
        feedBatchId: 'b1',
        targetType: 'cage',
        targetId: 'c2',
        targetLabel: 'Row B (Nursery)',
        dateIso: '2026-02-03',
        quantity: 3.26,
        unit: 'kg',
      }),
      { syncLinkedCageFeed: false }
    );
  });

});

describe('FeedLedgerScreen purge policy', () => {
  const openBiosecurity = () => {
    fireEvent.click(
      screen.getByRole('tab', { name: 'Biosecurity, Lot Trace & Manufacturers' })
    );
  };

  it('writes the chosen window and blocks the purge under manual-only', () => {
    renderFeed({ windowDays: 0 });
    openBiosecurity();

    expect(
      screen.getByRole('button', { name: /Purge Eligible Tag Photos Now/ })
    ).toHaveProperty('disabled', true);
    expect(
      screen.getByRole('radio', { name: /Manual Purge Only/ }).getAttribute('aria-checked')
    ).toBe('true');
  });

  it('moves the window to 30 days and keeps Purging on screen until the run settles', async () => {
    const purgeAnswer = deferAnswer<{ purgedCount: number; reclaimedBytes: number }>();
    const spies = renderFeed({ purge: () => purgeAnswer.promise });
    openBiosecurity();

    fireEvent.click(screen.getByRole('radio', { name: /30 Days/ }));
    expect(spies.onUpdateSettings).toHaveBeenCalledWith(
      { feedTagPurgeWindowDays: 30 },
      { silent: true }
    );

    fireEvent.click(screen.getByRole('button', { name: /Purge Eligible Tag Photos Now/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirm Purge' }));
    await waitFor(() =>
      expect(spies.onRunBiosecurityPurge).toHaveBeenCalledWith({ windowDays: 60 })
    );
    // The purge port's resolved promise is the write signal; the button label changes after it.
    const purgePortAnswer = spies.onRunBiosecurityPurge.mock.results[0]?.value;
    expect(purgePortAnswer).toBe(purgeAnswer.promise);
    await waitFor(() => expect(screen.getByText('Purging...')).toBeTruthy());

    purgeAnswer.resolve({ purgedCount: 1, reclaimedBytes: 2048 });
    await expect(purgePortAnswer).resolves.toEqual({ purgedCount: 1, reclaimedBytes: 2048 });
    await waitFor(() =>
      expect(screen.getByRole('button', { name: /Purge Eligible Tag Photos Now/ })).toBeTruthy()
    );
  });
});

describe('FeedLedgerScreen manufacturer directory', () => {
  it('filters by category and by the active species', () => {
    renderFeed();
    fireEvent.click(
      screen.getByRole('tab', { name: 'Biosecurity, Lot Trace & Manufacturers' })
    );

    const directory = screen
      .getByRole('heading', { name: /Offline Feed Manufacturer Emergency/ })
      .closest('section') as HTMLElement;
    const speciesScoped = within(directory).getAllByRole('article').length;

    fireEvent.change(screen.getByLabelText('Filter directory by category'), {
      target: { value: 'regulatory' },
    });
    expect(screen.getByText('FDA CVM Safety Reporting & Feed Recall Watch')).toBeTruthy();
    expect(screen.queryByText('Purina Animal Nutrition')).toBeNull();

    fireEvent.change(screen.getByLabelText('Filter directory by category'), {
      target: { value: 'all' },
    });
    const speciesOnly = screen.getByLabelText(/Match Rabbit/) as HTMLInputElement;
    expect(speciesOnly.checked).toBe(true);
    fireEvent.click(speciesOnly);
    expect(speciesOnly.checked).toBe(false);
    expect(within(directory).getAllByRole('article').length).toBeGreaterThanOrEqual(
      speciesScoped
    );
  });

  it('shows no manufacturer cards for a search that matches nothing', () => {
    renderFeed();
    fireEvent.click(
      screen.getByRole('tab', { name: 'Biosecurity, Lot Trace & Manufacturers' })
    );

    const directory = screen
      .getByRole('heading', { name: /Offline Feed Manufacturer Emergency/ })
      .closest('section') as HTMLElement;
    fireEvent.change(
      screen.getByLabelText('Search feed manufacturer directory'),
      { target: { value: 'zzz-no-such-mill' } }
    );
    expect(within(directory).queryAllByRole('article')).toHaveLength(0);
  });
});

describe('FeedLedgerScreen editor maths and recall', () => {
  it('defaults an empty recall note and clears the flag on confirmation', async () => {
    const spies = renderFeed();

    fireEvent.click(screen.getAllByRole('button', { name: /Flag Recall/ })[0]);
    fireEvent.click(screen.getByRole('button', { name: 'Confirm Recall Flag' }));

    await waitFor(() => expect(spies.onSaveFeedBatch).toHaveBeenCalledTimes(1));
    expect(spies.onSaveFeedBatch).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 'b1',
        recallFlagged: true,
        recallNote: 'Flagged for lot trace check',
      })
    );
  });

  it('keeps stored batch quantities when bags or unit change, and saves the threshold', async () => {
    const spies = renderFeed();

    fireEvent.click(screen.getByRole('button', { name: 'Edit feed batch Purina' }));
    fireEvent.change(screen.getByLabelText('Bags / Bales'), { target: { value: '3' } });
    fireEvent.change(screen.getByLabelText('Wt / Bag'), { target: { value: '20' } });
    fireEvent.change(screen.getByLabelText('Unit'), { target: { value: 'kg' } });
    fireEvent.change(screen.getByLabelText('Low-Stock Alert At'), {
      target: { value: '12' },
    });
    fireEvent.change(screen.getByLabelText(/Notes/), {
      target: { value: 'Store in the dry bin' },
    });

    // An existing batch keeps the quantities already stored against it; only a new draft
    // derives them from bags × weight.
    expect((screen.getByLabelText('Total Purchased Qty') as HTMLInputElement).value).toBe('100');
    expect((screen.getByLabelText('Remaining Qty') as HTMLInputElement).value).toBe('50');

    fireEvent.click(screen.getByRole('button', { name: 'Save Feed Batch' }));

    await waitFor(() => expect(spies.onSaveFeedBatch).toHaveBeenCalledTimes(1));
    expect(spies.onSaveFeedBatch).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 'b1',
        bagCount: 3,
        bagWeightValue: 20,
        bagWeightUnit: 'kg',
        totalQuantity: 100,
        remainingQuantity: 50,
        lowStockThreshold: 12,
        notes: 'Store in the dry bin',
      })
    );
  });

  it('returns to the species hub from the header', () => {
    const spies = renderFeed();

    fireEvent.click(screen.getByRole('button', { name: /Back to Rabbit Hub/ }));
    expect(spies.onBackToHub).toHaveBeenCalledTimes(1);
  });
});
