// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Economics workspace render coverage: the ledger KPIs, breakdown, filters and two-step delete,
 * the entry editor round-trip, the processing-yield schedule and harvest form, and the 4-H / FFA
 * project book with its inline feed log. Handlers are spied; no modal child is opened.
 */

import { act, cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { render } from './support/hostUiRender';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { EconomicsLedgerScreen } from '../EconomicsLedgerScreen';
import type { ActiveSpeciesData } from '../../hooks/workspaceStore/storeFacades';
import type {
  WorkspaceSnapshot,
  LedgerEntry,
  ProcessingLog,
  YouthProjectBook,
} from '../../domain/models';
import {
  addDaysIso,
  resolveSpeciesWeightUnit,
  todayDateIso,
} from '../../domain/models';
import { parseWeightInputToGrams } from '../../domain/models/weightInput';
import { makeAnimal, makeEmptySnapshot, makeSettings, makeSpeciesProfile } from '../../domain/__tests__/testFixtures';
import { activeDataFrom } from './activeSpeciesDataFixture';
import { downloadTextFile } from '@utils/webFileActions';

vi.mock('@utils/webFileActions', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@utils/webFileActions')>()),
  downloadTextFile: vi.fn(async () => undefined),
}));

const optimizerState = vi.hoisted(() => ({
  optimizeImageFile: vi.fn(async () => {
    throw new Error('Could not decode image');
  }),
}));

vi.mock('../../app/ports/imageOptimizer', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../app/ports/imageOptimizer')>();
  return {
    ...actual,
    detectCurrentDeviceTierForPhotos: () => 5,
    getImageOptimizerPort: () => ({ optimizeImageFile: optimizerState.optimizeImageFile }),
  };
});

// 4-H and FFA books are separate switches, both off in the shipped build; this suite exercises the
// screen itself, so both are forced on here.
vi.mock('@engine/primitives/appConfig', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@engine/primitives/appConfig')>();
  const forced = new Set(['youth-4h-books', 'youth-ffa-books']);
  return {
    ...actual,
    isModuleEnabled: (config: Parameters<typeof actual.isModuleEnabled>[0], id: string) =>
      forced.has(id) ? true : actual.isModuleEnabled(config, id),
  };
});

const TS = '2026-01-15T12:00:00.000Z';

function deferAnswer<T>() {
  let resolve!: (value: T | PromiseLike<T>) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((nextResolve, nextReject) => {
    resolve = nextResolve;
    reject = nextReject;
  });
  return { promise, resolve, reject };
}

const ledgerEntry = (overrides: Partial<LedgerEntry> & Pick<LedgerEntry, 'id'>): LedgerEntry => ({
  species: 'Rabbit',
  dateIso: '2026-11-05',
  entryType: 'expense',
  category: 'feed',
  amountCents: 2500,
  title: 'Pine shavings',
  vendorOrParty: 'Tractor Supply',
  notes: '',
  createdAt: TS,
  updatedAt: TS,
  ...overrides,
});

const processingLog = (
  overrides: Partial<ProcessingLog> & Pick<ProcessingLog, 'id'>
): ProcessingLog => ({
  species: 'Rabbit',
  title: 'November Fryers',
  scheduledDateIso: '',
  harvestDateIso: '',
  status: 'Processed',
  animalCount: 4,
  liveWeightGrams: 8000,
  dressedWeightGrams: 4000,
  peltCount: 2,
  peltGrade: 'Prime',
  peltColorNotes: '',
  notes: '',
  createdAt: TS,
  updatedAt: TS,
  ...overrides,
});

const projectBook = (
  overrides: Partial<YouthProjectBook> & Pick<YouthProjectBook, 'id'>
): YouthProjectBook => ({
  species: 'Rabbit',
  organization: '4-H',
  projectTitle: 'Rabbit SAE',
  memberName: 'Ada',
  clubOrChapter: 'Clover Kids',
  leaderOrAdvisor: 'Ms. Reed',
  projectYear: '2026',
  startDateIso: '2026-01-10',
  endDateIso: '',
  status: 'Active',
  linkedAnimalIds: ['a-doe'],
  linkedBreedingIds: [],
  startingInventoryValueCents: 5000,
  endingInventoryValueCents: 0,
  feedLogs: [],
  goalsAndReflection: '',
  showAndCommunityNotes: '',
  notes: '',
  createdAt: TS,
  updatedAt: TS,
  ...overrides,
});

function buildWorkspace(overrides: {
  ledgerEntries?: LedgerEntry[];
  processingLogs?: ProcessingLog[];
  youthProjectBooks?: YouthProjectBook[];
} = {}) {
  const settings = makeSettings({ preferredUnit: 'grams' });
  const speciesProfile = makeSpeciesProfile('Rabbit');
  const willow = makeAnimal('a-doe', { name: 'Willow', sex: 'Female', tattoo: 'A-9' });
  const animals = [willow];
  const ledgerEntries = overrides.ledgerEntries ?? [
    ledgerEntry({ id: 'led-1', linkedAnimalId: 'a-doe' }),
    ledgerEntry({
      id: 'led-2',
      dateIso: '2026-11-20',
      entryType: 'income',
      category: 'animal_sale',
      amountCents: 7500,
      title: 'Sale of Clover',
      vendorOrParty: 'Buyer',
      notes: 'picked up at fair',
    }),
  ];
  const processingLogs = overrides.processingLogs ?? [
    processingLog({
      id: 'proc-1',
      scheduledDateIso: '2026-11-01',
      harvestDateIso: '2026-11-10',
      processingCostCents: 1500,
      meatValueCents: 9000,
      peltValueCents: 2000,
    }),
    processingLog({
      id: 'proc-2',
      title: 'December Fryers',
      status: 'Scheduled',
      scheduledDateIso: addDaysIso(todayDateIso(), -3),
      liveWeightGrams: 0,
      dressedWeightGrams: 0,
      peltCount: 0,
      peltGrade: '',
    }),
  ];
  const youthProjectBooks = overrides.youthProjectBooks ?? [
    projectBook({
      id: 'proj-1',
      feedLogs: [
        { id: 'fl-1', dateIso: '2026-11-02', feedType: 'Pellets', quantity: 5, unit: 'lbs', costCents: 1250 },
      ],
    }),
  ];
  const snapshot: WorkspaceSnapshot = makeEmptySnapshot({
    settings,
    speciesProfiles: [speciesProfile],
    animals,
    ledgerEntries,
    processingLogs,
    youthProjectBooks,
  });
  const activeData: ActiveSpeciesData = activeDataFrom(snapshot);;
  return { activeData, snapshot, settings, speciesProfile, animals };
}

function renderEconomics(
  options: {
    ledgerEntries?: LedgerEntry[];
    processingLogs?: ProcessingLog[];
    youthProjectBooks?: YouthProjectBook[];
    saveLedgerResult?: boolean;
  } = {}
) {
  const { activeData, snapshot, settings, speciesProfile } = buildWorkspace(options);
  const spies = {
    onBackToHub: vi.fn(),
    onOpenAnimal: vi.fn(),
    onSaveLedgerEntry: vi.fn(async () => options.saveLedgerResult ?? true),
    onDeleteLedgerEntry: vi.fn(),
    onSaveProcessingLog: vi.fn(async () => true),
    onDeleteProcessingLog: vi.fn(),
    onSaveYouthProjectBook: vi.fn(async () => true),
    onDeleteYouthProjectBook: vi.fn(),
    onSaveMileageLog: vi.fn(async () => true),
    onDeleteMileageLog: vi.fn(),
  };
  const view = render(
    <EconomicsLedgerScreen
      activeData={activeData}
      settings={settings}
      onBackToHub={spies.onBackToHub}
      onOpenAnimal={spies.onOpenAnimal}
      onSaveLedgerEntry={spies.onSaveLedgerEntry}
      onDeleteLedgerEntry={spies.onDeleteLedgerEntry}
      onSaveProcessingLog={spies.onSaveProcessingLog}
      onDeleteProcessingLog={spies.onDeleteProcessingLog}
      onSaveYouthProjectBook={spies.onSaveYouthProjectBook}
      onDeleteYouthProjectBook={spies.onDeleteYouthProjectBook}
      onSaveMileageLog={spies.onSaveMileageLog}
      onDeleteMileageLog={spies.onDeleteMileageLog}
    />
  );
  return { ...spies, ...view, settings, speciesProfile };
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('EconomicsLedgerScreen ledger tab', () => {
  it('renders the KPIs, category breakdown and ledger rows', () => {
    const harness = renderEconomics();

    expect(screen.getByText('Gross Revenue')).toBeTruthy();
    expect(screen.getByText('General Facility Ledger (2)')).toBeTruthy();
    expect(screen.getByText('Pine shavings')).toBeTruthy();
    expect(screen.getByText('Expense · Feed & Supplements')).toBeTruthy();
    expect(screen.getByText('Income · Animal / Offspring Sale')).toBeTruthy();
    expect(screen.getByText(/Expense Breakdown by Category/)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Willow' }));
    expect(harness.onOpenAnimal).toHaveBeenCalledWith('a-doe');
  });

  it('filters by search, type, category and date, then clears', () => {
    renderEconomics();
    const search = screen.getByLabelText('Search ledger entries');

    fireEvent.change(search, { target: { value: 'hay' } });
    expect(screen.getByText('General Facility Ledger (0)')).toBeTruthy();
    expect(screen.getByText(/No ledger entries match the current filter/)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
    expect(screen.getByText('General Facility Ledger (2)')).toBeTruthy();

    fireEvent.change(search, { target: { value: 'buyer' } });
    expect(screen.getByText('General Facility Ledger (1)')).toBeTruthy();
    expect(screen.getByText('Sale of Clover')).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Filter ledger entry type'), {
      target: { value: 'expense' },
    });
    expect(screen.getByText('General Facility Ledger (0)')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
    fireEvent.change(screen.getByLabelText('Filter ledger category'), {
      target: { value: 'animal_sale' },
    });
    expect(screen.getByText('General Facility Ledger (1)')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
    fireEvent.change(screen.getByLabelText('Filter from date'), { target: { value: '2026-11-10' } });
    expect(screen.getByText('General Facility Ledger (1)')).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Filter to date'), { target: { value: '2026-11-15' } });
    expect(screen.getByText('General Facility Ledger (0)')).toBeTruthy();
  });

  it('rejects a blank title, then saves a trimmed entry', async () => {
    const harness = renderEconomics();
    fireEvent.click(screen.getByRole('button', { name: /Add Expense \/ Income/ }));

    const dialog = screen.getByRole('dialog');
    fireEvent.change(screen.getByLabelText('Title / Description *'), {
      target: { value: '   ' },
    });
    fireEvent.change(screen.getByLabelText('Amount (USD) *'), { target: { value: '45.50' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save Entry' }));
    expect(screen.getByRole('alert').textContent).toContain(
      'Please enter a description or item title.'
    );

    fireEvent.change(screen.getByLabelText('Title / Description *'), {
      target: { value: '  Vet visit  ' },
    });
    fireEvent.change(screen.getByLabelText('Vendor / Buyer / Payee'), {
      target: { value: ' Dr. Kim ' },
    });
    fireEvent.change(dialog.querySelector('textarea')!, { target: { value: ' checkup ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save Entry' }));

    await waitFor(() => expect(harness.onSaveLedgerEntry).toHaveBeenCalledTimes(1));
    expect(harness.onSaveLedgerEntry).toHaveBeenCalledWith(
      expect.objectContaining({
        species: 'Rabbit',
        entryType: 'expense',
        category: 'feed',
        amountCents: 4550,
        title: 'Vet visit',
        vendorOrParty: 'Dr. Kim',
        notes: 'checkup',
      })
    );
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('edits an existing entry and confirms its deletion', async () => {
    const harness = renderEconomics();

    fireEvent.click(screen.getByRole('button', { name: 'Edit Sale of Clover' }));
    expect((screen.getByLabelText('Title / Description *') as HTMLInputElement).value).toBe(
      'Sale of Clover'
    );
    expect((screen.getByLabelText('Amount (USD) *') as HTMLInputElement).value).toBe('75.00');
    fireEvent.change(screen.getByLabelText('Amount (USD) *'), { target: { value: '80' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save Entry' }));
    await waitFor(() => expect(harness.onSaveLedgerEntry).toHaveBeenCalledTimes(1));
    expect(harness.onSaveLedgerEntry).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'led-2', amountCents: 8000, entryType: 'income' })
    );

    fireEvent.click(screen.getByRole('button', { name: 'Delete Pine shavings' }));
    fireEvent.click(screen.getByRole('button', { name: 'Keep' }));
    expect(screen.queryByRole('button', { name: 'Yes, delete' })).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Delete Pine shavings' }));
    fireEvent.click(screen.getByRole('button', { name: 'Yes, delete' }));
    await waitFor(() => expect(harness.onDeleteLedgerEntry).toHaveBeenCalledWith('led-1'));
  });

  it('exports the ledger and the yields as CSV files', async () => {
    renderEconomics();
    const ledgerExport = deferAnswer<void>();
    vi.mocked(downloadTextFile).mockReturnValueOnce(ledgerExport.promise);

    fireEvent.click(screen.getByRole('button', { name: /Export Ledger CSV/ }));
    await waitFor(() => expect(downloadTextFile).toHaveBeenCalledTimes(1));
    const ledgerPortAnswer = vi.mocked(downloadTextFile).mock.results[0]?.value;
    expect(ledgerPortAnswer).toBe(ledgerExport.promise);
    await act(async () => {
      ledgerExport.resolve();
      await ledgerPortAnswer;
    });
    expect(vi.mocked(downloadTextFile).mock.calls[0][0]).toMatch(/-economic-ledger-.*\.csv$/);

    fireEvent.click(screen.getByRole('tab', { name: /Meat & Pelt Yields/ }));
    const yieldsExport = deferAnswer<void>();
    vi.mocked(downloadTextFile).mockReturnValueOnce(yieldsExport.promise);
    fireEvent.click(screen.getByRole('button', { name: /Export Yields CSV/ }));
    await waitFor(() => expect(downloadTextFile).toHaveBeenCalledTimes(2));
    const yieldsPortAnswer = vi.mocked(downloadTextFile).mock.results[1]?.value;
    expect(yieldsPortAnswer).toBe(yieldsExport.promise);
    await act(async () => {
      yieldsExport.resolve();
      await yieldsPortAnswer;
    });
    expect(vi.mocked(downloadTextFile).mock.calls[1][0]).toMatch(/-processing-yields-.*\.csv$/);
    expect(screen.getByText('Exported 2 processing logs to CSV.')).toBeTruthy();
  });

  it('refuses an amount of zero and keeps the editor open when the save fails', async () => {
    const harness = renderEconomics({ saveLedgerResult: false });
    fireEvent.click(screen.getByRole('button', { name: /Add Expense \/ Income/ }));

    fireEvent.change(screen.getByLabelText('Title / Description *'), {
      target: { value: 'Feed run' },
    });
    // Submit the form itself: a native min="0.01" would block the click before the screen's guard.
    const form = screen.getByRole('dialog').querySelector('form') as HTMLFormElement;
    fireEvent.change(screen.getByLabelText('Amount (USD) *'), { target: { value: '0' } });
    fireEvent.submit(form);
    expect(screen.getByRole('alert').textContent).toContain('Please enter an amount greater than 0.');

    fireEvent.change(screen.getByLabelText('Amount (USD) *'), { target: { value: '12' } });
    fireEvent.submit(form);

    await waitFor(() => expect(harness.onSaveLedgerEntry).toHaveBeenCalledTimes(1));
    // A refused save leaves every typed entry on screen instead of closing over them.
    expect(screen.getByRole('dialog')).toBeTruthy();
  });

  it('filters a non-image receipt before the optimizer', async () => {
    renderEconomics();
    fireEvent.click(screen.getByRole('button', { name: /Add Expense \/ Income/ }));
    const fileInput = screen.getByRole('dialog').querySelector('input[type="file"]') as HTMLInputElement;
    const before = optimizerState.optimizeImageFile.mock.calls.length;

    fireEvent.change(fileInput, {
      target: { files: [new File(['notes'], 'notes.txt', { type: 'text/plain' })] },
    });

    expect(screen.getByRole('alert').textContent).toContain(
      'Please choose a receipt image (JPG, PNG, or WebP).'
    );
    expect(optimizerState.optimizeImageFile.mock.calls.length).toBe(before);
  });

  it('reports a receipt photo it cannot compress', async () => {
    renderEconomics();
    fireEvent.click(screen.getByRole('button', { name: /Add Expense \/ Income/ }));

    const fileInput = screen.getByRole('dialog').querySelector('input[type="file"]') as HTMLInputElement;
    const file = new File([new Uint8Array([0xff, 0xd8])], 'receipt.jpg', { type: 'image/jpeg' });
    const receiptAnswer = deferAnswer<never>();
    optimizerState.optimizeImageFile.mockReturnValueOnce(receiptAnswer.promise);
    fireEvent.change(fileInput, { target: { files: [file] } });

    await waitFor(() => expect(optimizerState.optimizeImageFile).toHaveBeenCalledTimes(1));
    const receiptPortAnswer = optimizerState.optimizeImageFile.mock.results[0]?.value;
    expect(receiptPortAnswer).toBe(receiptAnswer.promise);
    await act(async () => {
      receiptAnswer.reject(new Error('Could not decode image'));
      await expect(receiptPortAnswer).rejects.toThrow('Could not decode image');
    });
    expect(screen.getByRole('alert').textContent).toContain('Could not prepare that receipt photo. Try another image file.');
  });
});

describe('EconomicsLedgerScreen processing tab', () => {
  it('shows the butcher schedule, yield KPIs, status filter and delete', async () => {
    const harness = renderEconomics();
    fireEvent.click(screen.getByRole('tab', { name: /Meat & Pelt Yields/ }));

    expect(screen.getByLabelText('Scheduled butcher dates')).toBeTruthy();
    expect(screen.getByText(/Butcher Schedule: 1 overdue/)).toBeTruthy();
    expect(screen.getByText('Processed Head')).toBeTruthy();
    expect(screen.getByText('Weighted Dress-Out %')).toBeTruthy();
    expect(screen.getByText('50.0%')).toBeTruthy();
    expect(screen.getByText('Pelts Saved')).toBeTruthy();

    expect(screen.getByText('Meat & Pelt Processing Logs (2)')).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Filter processing status'), {
      target: { value: 'Processed' },
    });
    expect(screen.getByText('Meat & Pelt Processing Logs (1)')).toBeTruthy();
    expect(screen.queryByText('December Fryers')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Delete November Fryers' }));
    fireEvent.click(screen.getByRole('button', { name: 'Yes, delete' }));
    await waitFor(() => expect(harness.onDeleteProcessingLog).toHaveBeenCalledWith('proc-1'));
  });

  it('requires a butcher date for a scheduled entry, then saves a harvested yield', async () => {
    const harness = renderEconomics();
    fireEvent.click(screen.getByRole('tab', { name: /Meat & Pelt Yields/ }));
    fireEvent.click(screen.getByRole('button', { name: /Log Butcher \/ Harvest/ }));

    fireEvent.change(screen.getByLabelText('Batch or Animal Title *'), {
      target: { value: 'Thanksgiving Pen' },
    });
    fireEvent.change(screen.getByLabelText('Status'), { target: { value: 'Scheduled' } });
    fireEvent.change(screen.getByLabelText('Scheduled Butcher Date'), { target: { value: '' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save Processing Log' }));
    expect(screen.getByRole('alert').textContent).toContain(
      'Scheduled processing entries require a scheduled butcher date.'
    );

    fireEvent.change(screen.getByLabelText('Status'), { target: { value: 'Processed' } });
    fireEvent.change(screen.getByLabelText('Scheduled Butcher Date'), {
      target: { value: '2026-11-20' },
    });
    fireEvent.change(screen.getByLabelText('Actual Harvest Date'), {
      target: { value: '2026-11-21' },
    });
    fireEvent.change(screen.getByLabelText(/^Live Weight \(/), { target: { value: '4' } });
    fireEvent.change(screen.getByLabelText(/^Dressed Carcass Weight \(/), {
      target: { value: '2' },
    });
    expect(screen.getByText(/\(50.0% yield\)/)).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Pelts Saved Count'), { target: { value: '3' } });
    fireEvent.change(screen.getByLabelText('Processing Cost (USD)'), {
      target: { value: '12.00' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save Processing Log' }));

    await waitFor(() => expect(harness.onSaveProcessingLog).toHaveBeenCalledTimes(1));
    const unit = resolveSpeciesWeightUnit(harness.speciesProfile, harness.settings);
    expect(harness.onSaveProcessingLog).toHaveBeenCalledWith(
      expect.objectContaining({
        species: 'Rabbit',
        title: 'Thanksgiving Pen',
        status: 'Processed',
        harvestDateIso: '2026-11-21',
        animalCount: 1,
        liveWeightGrams: parseWeightInputToGrams('4', unit),
        dressedWeightGrams: parseWeightInputToGrams('2', unit),
        dressOutPercent: 50,
        peltCount: 3,
        processingCostCents: 1200,
      })
    );
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('keeps the saved grams when the processing weight units change', async () => {
    const harness = renderEconomics();
    fireEvent.click(screen.getByRole('tab', { name: /Meat & Pelt Yields/ }));
    fireEvent.click(screen.getByRole('button', { name: /Log Butcher \/ Harvest/ }));
    fireEvent.change(screen.getByLabelText('Batch or Animal Title *'), {
      target: { value: 'Unit Change Pen' },
    });
    fireEvent.change(screen.getByLabelText(/^Live Weight/), { target: { value: '4000' } });
    fireEvent.change(screen.getByLabelText(/^Dressed Carcass Weight/), { target: { value: '2000' } });
    const unitSelects = screen.getAllByLabelText('Weight unit');
    fireEvent.change(unitSelects[0], { target: { value: 'kg' } });
    fireEvent.change(unitSelects[1], { target: { value: 'kg' } });

    expect((screen.getByLabelText(/^Live Weight/) as HTMLInputElement).value).toBe('4.00');
    expect((screen.getByLabelText(/^Dressed Carcass Weight/) as HTMLInputElement).value).toBe(
      '2.00'
    );
    expect(screen.getByText(/\(50.0% yield\)/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Save Processing Log' }));

    await waitFor(() => expect(harness.onSaveProcessingLog).toHaveBeenCalledTimes(1));
    expect(harness.onSaveProcessingLog).toHaveBeenCalledWith(
      expect.objectContaining({
        liveWeightGrams: 4000,
        dressedWeightGrams: 2000,
        dressOutPercent: 50,
      })
    );
  });
});

describe('EconomicsLedgerScreen youth project tab', () => {
  it('creates a project book after rejecting a blank title', async () => {
    const harness = renderEconomics({ youthProjectBooks: [] });
    fireEvent.click(screen.getByRole('tab', { name: /4-H \/ FFA Project Books/ }));

    expect(screen.getByText(/No 4-H \/ FFA Project Record Books Yet/)).toBeTruthy();
    expect(screen.getByRole('button', { name: /New Project Book/ })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /New Project Book/ }));

    fireEvent.change(screen.getByLabelText('Project Title *'), { target: { value: '  ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save Project Book' }));
    expect(screen.getByRole('alert').textContent).toContain('Please enter a project title.');

    fireEvent.change(screen.getByLabelText('Project Title *'), {
      target: { value: 'Market Pen SAE' },
    });
    fireEvent.change(screen.getByLabelText('Youth Member Name'), {
      target: { value: ' Ada ' },
    });
    fireEvent.change(screen.getByLabelText('Starting Inventory Value (USD)'), {
      target: { value: '25' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save Project Book' }));

    await waitFor(() => expect(harness.onSaveYouthProjectBook).toHaveBeenCalledTimes(1));
    expect(harness.onSaveYouthProjectBook).toHaveBeenCalledWith(
      expect.objectContaining({
        species: 'Rabbit',
        projectTitle: 'Market Pen SAE',
        memberName: 'Ada',
        startingInventoryValueCents: 2500,
        feedLogs: [],
      })
    );
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('opens the feed log, appends a ration and removes a logged ration', async () => {
    const harness = renderEconomics();
    fireEvent.click(screen.getByRole('tab', { name: /4-H \/ FFA Project Books/ }));

    expect(screen.getByText('Rabbit SAE')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Feed Log (1)' }));

    fireEvent.change(screen.getByLabelText('Feed / Ration *'), {
      target: { value: ' Timothy Hay ' },
    });
    fireEvent.change(screen.getByLabelText('Qty & Unit'), { target: { value: '12' } });
    fireEvent.change(screen.getByLabelText('Feed unit'), { target: { value: 'lbs' } });
    fireEvent.change(screen.getByLabelText('Cost (USD)'), { target: { value: '18.75' } });
    fireEvent.click(screen.getByRole('button', { name: '+ Log Feed' }));

    await waitFor(() => expect(harness.onSaveYouthProjectBook).toHaveBeenCalledTimes(1));
    expect(harness.onSaveYouthProjectBook).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 'proj-1',
        feedLogs: expect.arrayContaining([
          expect.objectContaining({
            feedType: 'Timothy Hay',
            quantity: 12,
            costCents: 1875,
          }),
        ]),
      })
    );

    fireEvent.click(screen.getByRole('button', { name: 'Remove Pellets log' }));
    await waitFor(() => expect(harness.onSaveYouthProjectBook).toHaveBeenCalledTimes(2));
    expect(harness.onSaveYouthProjectBook).toHaveBeenLastCalledWith(
      expect.objectContaining({ id: 'proj-1', feedLogs: [] })
    );
  });

  it('asks for a feed description before logging a project ration', async () => {
    renderEconomics();
    fireEvent.click(screen.getByRole('tab', { name: /4-H \/ FFA Project Books/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Feed Log (1)' }));

    fireEvent.change(screen.getByLabelText('Feed / Ration *'), { target: { value: '' } });
    fireEvent.click(screen.getByRole('button', { name: '+ Log Feed' }));

    await waitFor(() =>
      expect(
        screen.getByText(
          'Please enter a feed or ration description for the project feed log.'
        )
      ).toBeTruthy()
    );
  });

  it('confirms project deletion and renders the mileage tab', async () => {
    const harness = renderEconomics();
    fireEvent.click(screen.getByRole('tab', { name: /4-H \/ FFA Project Books/ }));

    fireEvent.click(screen.getByRole('button', { name: 'Delete Rabbit SAE' }));
    fireEvent.click(screen.getByRole('button', { name: 'Yes, delete' }));
    await waitFor(() => expect(harness.onDeleteYouthProjectBook).toHaveBeenCalledWith('proj-1'));

    const mileageTab = screen.getByRole('tab', { name: /Mileage & Tax Log/ });
    fireEvent.click(mileageTab);
    expect(mileageTab.getAttribute('aria-selected')).toBe('true');
  });
});

describe('EconomicsLedgerScreen empty states', () => {
  it('gives empty ledger and margin panels their own no-filter sentence', () => {
    renderEconomics({ ledgerEntries: [] });
    expect(
      screen.getByText(
        'No ledger entries yet. Record bedding, vet bills, equipment, show entries, or sales with compressed receipt photos.'
      )
    ).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Per Litter (0)' }));
    expect(
      screen.getByText(
        'No breeding or litter records in this date window yet. Log a breeding in Breeding Record to see its margin.'
      )
    ).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Per Animal (0)' }));
    expect(
      screen.getByText(
        'No animal has revenue or expenses in this window yet. Link a ledger entry to an animal or record a sale or purchase in Herd to see its margin.'
      )
    ).toBeTruthy();
  });
});
