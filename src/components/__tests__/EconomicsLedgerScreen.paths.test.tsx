// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Remaining EconomicsLedgerScreen paths: dialog Escape closes, receipt lightbox hydration and
 * cancellation, export failures, safe receipt encoding, project money validation, editing an
 * existing project and project feed-log money validation.
 */

import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { EconomicsLedgerScreen } from '../EconomicsLedgerScreen';
import type { ActiveSpeciesData } from '../../hooks/workspaceStore/storeFacades';
import type {
  LedgerEntry,
  ProcessingLog,
  WorkspaceSnapshot,
  YouthProjectBook,
} from '../../domain/models';
import { makeAnimal, makeEmptySnapshot, makeSettings, makeSpeciesProfile } from '../../domain/__tests__/testFixtures';
import { activeDataFrom } from './activeSpeciesDataFixture';
import { downloadTextFile } from '@utils/webFileActions';

const PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

vi.mock('@utils/webFileActions', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@utils/webFileActions')>()),
  downloadTextFile: vi.fn(async () => undefined),
}));

const optimizerState = vi.hoisted(() => ({
  optimizeImageFile: vi.fn(async () => ({
    originalFileName: 'receipt.png',
    mimeType: 'image/png',
    width: 10,
    height: 10,
    storedBytes: 1234,
    thumbnailDataUrl:
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
    dataUrl:
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  })),
}));

vi.mock('../../app/ports/imageOptimizer', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../app/ports/imageOptimizer')>();
  return {
    ...actual,
    detectCurrentDeviceTierForPhotos: () => 5,
    getImageOptimizerPort: () => ({ optimizeImageFile: optimizerState.optimizeImageFile }),
  };
});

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

const ledger = (id: string, overrides: Partial<LedgerEntry> = {}): LedgerEntry => ({
  species: 'Rabbit',
  dateIso: '2026-11-05',
  entryType: 'expense',
  category: 'feed',
  amountCents: 2500,
  title: `Entry ${id}`,
  vendorOrParty: 'Store',
  notes: '',
  createdAt: TS,
  updatedAt: TS,
  ...overrides,
  id,
});

const project = (id: string): YouthProjectBook => ({
  id,
  species: 'Rabbit',
  organization: '4-H',
  projectTitle: 'Rabbit SAE',
  memberName: 'Ada',
  clubOrChapter: 'Club',
  leaderOrAdvisor: 'Leader',
  projectYear: '2026',
  startDateIso: '2026-01-10',
  endDateIso: '',
  status: 'Active',
  linkedAnimalIds: [],
  linkedBreedingIds: [],
  startingInventoryValueCents: 5000,
  endingInventoryValueCents: 0,
  feedLogs: [
    { id: 'fl-1', dateIso: '2026-11-02', feedType: 'Pellets', quantity: 5, unit: 'lbs', costCents: 1250 },
  ],
  goalsAndReflection: '',
  showAndCommunityNotes: '',
  notes: '',
  createdAt: TS,
  updatedAt: TS,
});

function buildSnapshot(overrides: {
  ledgerEntries?: LedgerEntry[];
  processingLogs?: ProcessingLog[];
  youthProjectBooks?: YouthProjectBook[];
} = {}): WorkspaceSnapshot {
  const settings = makeSettings({ preferredUnit: 'grams' });
  const speciesProfile = makeSpeciesProfile('Rabbit');
  const animals = [makeAnimal('a-doe', { name: 'Willow', sex: 'Female' })];
  return makeEmptySnapshot({
    settings,
    speciesProfiles: [speciesProfile],
    animals,
    ledgerEntries: overrides.ledgerEntries ?? [ledger('led-1')],
    processingLogs: overrides.processingLogs ?? [],
    youthProjectBooks: overrides.youthProjectBooks ?? [project('proj-1')],
  });
}

function renderScreen(overrides: {
  snapshot?: WorkspaceSnapshot;
  onLoadFullReceiptPhoto?: (entryId: string) => Promise<string | null>;
} = {}) {
  const snapshot = overrides.snapshot ?? buildSnapshot();
  const activeData: ActiveSpeciesData = activeDataFrom(snapshot);
  const spies = {
    onBackToHub: vi.fn(),
    onOpenAnimal: vi.fn(),
    onSaveLedgerEntry: vi.fn(async () => true),
    onDeleteLedgerEntry: vi.fn(),
    onSaveProcessingLog: vi.fn(async () => true),
    onDeleteProcessingLog: vi.fn(),
    onSaveYouthProjectBook: vi.fn(async () => true),
    onDeleteYouthProjectBook: vi.fn(),
    onSaveMileageLog: vi.fn(async () => true),
    onDeleteMileageLog: vi.fn(),
    onLoadFullReceiptPhoto: overrides.onLoadFullReceiptPhoto,
  };
  const view = render(
    <EconomicsLedgerScreen
      activeData={activeData}
      settings={snapshot.settings}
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
      onLoadFullReceiptPhoto={spies.onLoadFullReceiptPhoto}
    />
  );
  return { ...view, ...spies };
}

function defer<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

beforeEach(() => {
  optimizerState.optimizeImageFile.mockResolvedValue({
    originalFileName: 'receipt.png',
    mimeType: 'image/png',
    width: 10,
    height: 10,
    storedBytes: 1234,
    thumbnailDataUrl: PNG,
    dataUrl: PNG,
  });
  vi.mocked(downloadTextFile).mockResolvedValue(undefined);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('EconomicsLedgerScreen paths', () => {
  it('closes the ledger, processing and project dialogs on Escape and Cancel', () => {
    renderScreen();
    fireEvent.click(screen.getByRole('button', { name: /Add Expense \/ Income/ }));
    expect(screen.getByRole('dialog')).toBeTruthy();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();

    fireEvent.click(screen.getByRole('tab', { name: /Meat & Pelt Yields/ }));
    fireEvent.click(screen.getByRole('button', { name: /Log Butcher \/ Harvest/ }));
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();

    fireEvent.click(screen.getByRole('tab', { name: /4-H \/ FFA Project Books/ }));
    fireEvent.click(screen.getByRole('button', { name: /New Project Book/ }));
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('hydrates a lightbox receipt once, handles misses and closes on Escape', async () => {
    const onLoadFullReceiptPhoto = vi
      .fn<(id: string) => Promise<string | null>>()
      .mockResolvedValueOnce(PNG)
      .mockResolvedValueOnce(null);
    const snapshot = buildSnapshot({
      ledgerEntries: [
        ledger('led-1', {
          title: 'Thumb only',
          receiptPhotoThumbnailDataUrl: PNG,
        }),
      ],
    });
    renderScreen({ snapshot, onLoadFullReceiptPhoto });

    fireEvent.click(screen.getByRole('button', { name: 'View receipt photo for Thumb only' }));
    expect(screen.getByRole('dialog', { name: 'Receipt photo for Thumb only' })).toBeTruthy();
    await waitFor(() =>
      expect(screen.getByRole('img', { name: 'Full receipt for Thumb only' }).getAttribute('src')).toBe(
        PNG
      )
    );
    expect(onLoadFullReceiptPhoto).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
    cleanup();

    const missSnapshot = buildSnapshot({
      ledgerEntries: [
        ledger('led-2', { title: 'Missing', receiptPhotoThumbnailDataUrl: PNG }),
      ],
    });
    renderScreen({ snapshot: missSnapshot, onLoadFullReceiptPhoto });
    fireEvent.click(screen.getByRole('button', { name: 'View receipt photo for Missing' }));
    await waitFor(() => expect(onLoadFullReceiptPhoto).toHaveBeenCalledTimes(2));
    expect(screen.getByRole('dialog', { name: 'Receipt photo for Missing' })).toBeTruthy();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('cancels a pending lightbox hydration when the viewer closes', async () => {
    const answer = defer<string | null>();
    const onLoadFullReceiptPhoto = vi.fn(() => answer.promise);
    renderScreen({
      snapshot: buildSnapshot({
        ledgerEntries: [
          ledger('led-1', { title: 'Pending', receiptPhotoThumbnailDataUrl: PNG }),
        ],
      }),
      onLoadFullReceiptPhoto,
    });
    fireEvent.click(screen.getByRole('button', { name: 'View receipt photo for Pending' }));
    await waitFor(() => expect(onLoadFullReceiptPhoto).toHaveBeenCalledTimes(1));
    fireEvent.keyDown(document, { key: 'Escape' });
    await act(async () => {
      answer.resolve(PNG);
      await answer.promise;
    });
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('reports export errors for Error and non-Error rejections', async () => {
    renderScreen();
    vi.mocked(downloadTextFile).mockRejectedValueOnce(new Error('disk full'));
    fireEvent.click(screen.getByRole('button', { name: 'Export Ledger CSV' }));
    expect(await screen.findByText('disk full')).toBeTruthy();

    vi.mocked(downloadTextFile).mockRejectedValueOnce('raw failure');
    fireEvent.click(screen.getByRole('button', { name: 'Export Ledger CSV' }));
    expect(await screen.findByText('Could not export CSV file.')).toBeTruthy();

    fireEvent.click(screen.getByRole('tab', { name: /Meat & Pelt Yields/ }));
    vi.mocked(downloadTextFile).mockRejectedValueOnce(new Error('yield failure'));
    fireEvent.click(screen.getByRole('button', { name: 'Export Yields CSV' }));
    expect(await screen.findByText('yield failure')).toBeTruthy();

    vi.mocked(downloadTextFile).mockRejectedValueOnce('plain');
    fireEvent.click(screen.getByRole('button', { name: 'Export Yields CSV' }));
    expect(await screen.findByText('Could not export CSV file.')).toBeTruthy();
  });

  it('stores a safe optimized receipt and reports unsafe or non-Error failures', async () => {
    renderScreen();
    fireEvent.click(screen.getByRole('button', { name: /Add Expense \/ Income/ }));
    const fileInput = screen
      .getByRole('dialog')
      .querySelector('input[type="file"]') as HTMLInputElement;
    fireEvent.change(fileInput, {
      target: { files: [new File(['img'], 'receipt.png', { type: 'image/png' })] },
    });
    await waitFor(() =>
      expect(screen.getByRole('dialog').querySelector('img')).toBeTruthy()
    );
    expect(screen.getByRole('button', { name: /Replace Receipt/ })).toBeTruthy();

    optimizerState.optimizeImageFile.mockResolvedValueOnce({
      originalFileName: 'bad.png',
      mimeType: 'image/png',
      width: 10,
      height: 10,
      storedBytes: 1,
      thumbnailDataUrl: 'not-a-safe-url',
      dataUrl: 'not-a-safe-url',
    });
    fireEvent.change(fileInput, {
      target: { files: [new File(['img'], 'bad.png', { type: 'image/png' })] },
    });
    expect(
      await screen.findByText(
        'This photo could not be prepared on this browser. Choose a JPG or PNG photo, or try a smaller one.'
      )
    ).toBeTruthy();

    optimizerState.optimizeImageFile.mockRejectedValueOnce('plain failure');
    fireEvent.change(fileInput, {
      target: { files: [new File(['img'], 'fail.png', { type: 'image/png' })] },
    });
    expect(
      await screen.findByText(
        'This photo could not be prepared on this browser. Choose a JPG or PNG photo, or try a smaller one.'
      )
    ).toBeTruthy();
  });

  it('rejects bad money input on processing, projects and project feed logs', async () => {
    renderScreen();
    fireEvent.click(screen.getByRole('tab', { name: /Meat & Pelt Yields/ }));
    fireEvent.click(screen.getByRole('button', { name: /Log Butcher \/ Harvest/ }));
    fireEvent.change(screen.getByLabelText('Batch or Animal Title *'), {
      target: { value: 'Batch' },
    });
    fireEvent.change(screen.getByLabelText('Processing Cost (USD)'), {
      target: { value: '-5' },
    });
    const procForm = screen.getByRole('dialog').querySelector('form') as HTMLFormElement;
    fireEvent.submit(procForm);
    expect(screen.getByRole('alert').textContent).toMatch(/amount|valid|positive/i);
    fireEvent.keyDown(document, { key: 'Escape' });

    fireEvent.click(screen.getByRole('tab', { name: /4-H \/ FFA Project Books/ }));
    fireEvent.click(screen.getByRole('button', { name: /New Project Book/ }));
    fireEvent.change(screen.getByLabelText('Project Title *'), { target: { value: 'SAE' } });
    fireEvent.change(screen.getByLabelText('Starting Inventory Value (USD)'), {
      target: { value: '-5' },
    });
    fireEvent.submit(screen.getByRole('dialog').querySelector('form') as HTMLFormElement);
    expect(screen.getByRole('alert').textContent).toMatch(/amount|valid|positive/i);
    fireEvent.keyDown(document, { key: 'Escape' });

    fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
    fireEvent.change(screen.getByLabelText('Project Title *'), {
      target: { value: 'Updated SAE' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save Project Book' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

    fireEvent.click(screen.getByRole('button', { name: /Feed Log \(1\)/ }));
    fireEvent.change(screen.getByLabelText('Feed / Ration *'), {
      target: { value: 'Hay' },
    });
    fireEvent.change(screen.getByLabelText('Cost (USD)'), { target: { value: '-3' } });
    fireEvent.submit(
      screen.getByRole('button', { name: '+ Log Feed' }).closest('form') as HTMLFormElement
    );
    expect(
      screen
        .getAllByRole('status')
        .map((el) => el.textContent ?? '')
        .join(' ')
    ).toMatch(/amount|valid|positive/i);
  });
});
