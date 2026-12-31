// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Remaining interaction paths for `EconomicsModals`: linked select options, receipt attach/remove,
 * every cancel/backdrop/close route, project book field edits and the report preview close.
 */
import React from 'react';
import { useRef, useState } from 'react';
import { DialogShell as RealDialogShell } from '../DialogShell';
import { PrintPreviewModal as RealPrintPreviewModal } from '../PrintPreviewModal';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('@askkim/pedigree-host/ui', () => ({
  usePedigreeHostUi: () => ({
    DialogShell: RealDialogShell,
    HubPageHeader: ({ title }: any) => title,
    PrintPreviewModal: RealPrintPreviewModal,
    downloadTextFile: async () => {},
    isAppRouteEnabled: () => true,
  }),
  useOptionalPedigreeHostUi: () => null,
  PedigreeHostUiProvider: ({ children }: any) => children,
}));

import { EconomicsModals } from '../economics/EconomicsModals';
import {
  makeEmptyLedgerDraft,
  makeEmptyProcessingDraft,
  makeEmptyProjectDraft,
  type LedgerFormDraft,
  type ProcessingFormDraft,
  type YouthProjectFormDraft,
} from '../economics/ledgerDrafts';
import { useAsyncSubmitLock } from '@utils/useAsyncSubmitLock';
import { makeAnimal, makeSpeciesProfile } from '../../domain/__tests__/testFixtures';
import type { BreedingRecord, FeedBatch, LedgerEntry } from '../../domain/models';

const PIXEL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';

const breeding = (id: string, damName: string, sireName: string, bred: string, birth: string): BreedingRecord => ({
  id,
  species: 'Rabbit',
  sireId: 'a-buck',
  damId: 'a-doe',
  sireName,
  damName,
  bredDateIso: bred,
  expectedDueDateIso: '',
  actualBirthDateIso: birth,
  projectedCoiPercent: 0,
  liveCount: 0,
  stillbornCount: 0,
  fosteredCount: 0,
  weanedCount: 0,
  offspringCreated: false,
  status: 'Bred',
  notes: '',
  createdAt: '',
  updatedAt: '',
});

const feedBatch = (id: string): FeedBatch => ({
  id,
  species: 'Rabbit',
  brand: 'Mazuri',
  productName: 'Pellets',
  lotNumber: '',
  millCode: '',
  manufactureDateIso: '',
  purchaseDateIso: '2026-11-01',
  bagCount: 1,
  bagWeightValue: 50,
  bagWeightUnit: 'lbs',
  totalQuantity: 50,
  remainingQuantity: 50,
  lowStockThreshold: 5,
  supplierName: '',
  notes: '',
  createdAt: '',
  updatedAt: '',
});

const entry = (id: string): LedgerEntry => ({
  id,
  species: 'Rabbit',
  dateIso: '2026-11-05',
  entryType: 'expense',
  category: 'feed',
  amountCents: 2500,
  title: 'Pine shavings',
  vendorOrParty: '',
  receiptPhotoDataUrl: PIXEL,
  notes: '',
  createdAt: '',
  updatedAt: '',
});

interface HarnessProps {
  initialLedger?: LedgerFormDraft;
  initialProc?: ProcessingFormDraft;
  initialProject?: YouthProjectFormDraft;
  open?: { ledger?: boolean; proc?: boolean; project?: boolean };
  lightbox?: LedgerEntry | null;
  hydrated?: { entryId: string; dataUrl: string } | null;
  report?: boolean;
}

function Harness({
  initialLedger = makeEmptyLedgerDraft(),
  initialProc = makeEmptyProcessingDraft(),
  initialProject = makeEmptyProjectDraft('Ada'),
  open = {},
  lightbox = null,
  hydrated = null,
  report = false,
}: HarnessProps) {
  const [ledgerDraft, setLedgerDraft] = useState(initialLedger);
  const [procDraft, setProcDraft] = useState(initialProc);
  const [projectDraft, setProjectDraft] = useState(initialProject);
  const [ledgerModalOpen, setLedgerModalOpen] = useState(open.ledger ?? true);
  const [procModalOpen, setProcModalOpen] = useState(open.proc ?? true);
  const [projectModalOpen, setProjectModalOpen] = useState(open.project ?? true);
  const [lightboxEntry, setLightboxEntry] = useState<LedgerEntry | null>(lightbox);
  const [reportPreview, setReportPreview] = useState(
    report
      ? { title: 'Project report', filename: 'report.htm', htmlContent: '<p>Report</p>' }
      : null
  );
  const ledgerDialogRef = useRef<HTMLDivElement | null>(null);
  const lightboxDialogRef = useRef<HTMLDivElement | null>(null);
  const procDialogRef = useRef<HTMLDivElement | null>(null);
  const projectDialogRef = useRef<HTMLDivElement | null>(null);
  const receiptInputRef = useRef<HTMLInputElement | null>(null);
  const ledgerSubmitLock = useAsyncSubmitLock();
  const procSubmitLock = useAsyncSubmitLock();
  const projectSubmitLock = useAsyncSubmitLock();
  const spies = {
    handleReceiptFileChange: vi.fn(async () => undefined),
    handleSubmitLedger: vi.fn(async () => undefined),
    handleSubmitProcessing: vi.fn(async () => undefined),
    handleSubmitProject: vi.fn(async () => undefined),
  };

  return (
    <>
      <EconomicsModals
        animals={[
          makeAnimal('a-doe', { name: 'Willow', tattoo: 'A-9' }),
          makeAnimal('a-buck', { name: 'Cedar' }),
        ]}
        breedings={[
          breeding('b-1', 'Daisy', 'Copper', '2026-10-01', ''),
          breeding('b-2', '', '', '', '2026-10-10'),
        ]}
        currencyCode="USD"
        draftDressOutPreview={50}
        feedBatches={[feedBatch('fb-1')]}
        {...spies}
        hydratedLightboxReceipt={hydrated}
        ledgerDialogRef={ledgerDialogRef}
        ledgerDraft={ledgerDraft}
        ledgerError="ledger failed"
        ledgerModalOpen={ledgerModalOpen}
        ledgerSubmitLock={ledgerSubmitLock}
        lightboxDialogRef={lightboxDialogRef}
        lightboxEntry={lightboxEntry}
        procDialogRef={procDialogRef}
        procDraft={procDraft}
        procError="proc failed"
        procModalOpen={procModalOpen}
        procSubmitLock={procSubmitLock}
        projectDialogRef={projectDialogRef}
        projectDraft={projectDraft}
        projectError="project failed"
        projectModalOpen={projectModalOpen}
        projectSubmitLock={projectSubmitLock}
        receiptBusy={false}
        receiptInputRef={receiptInputRef}
        reportPreview={reportPreview}
        setLedgerDraft={setLedgerDraft}
        setLedgerModalOpen={setLedgerModalOpen}
        setLightboxEntry={setLightboxEntry}
        setProcDraft={setProcDraft}
        setProcModalOpen={setProcModalOpen}
        setProjectDraft={setProjectDraft}
        setProjectModalOpen={setProjectModalOpen}
        setReportPreview={setReportPreview}
        speciesProfile={makeSpeciesProfile('Rabbit')}
        weightUnit="grams"
        youthProjectBooks={[
          {
            id: 'p-4h',
            species: 'Rabbit',
            organization: '4-H',
            projectTitle: 'Market Rabbit',
            memberName: 'Ada',
            clubOrChapter: 'Clover',
            leaderOrAdvisor: 'Ms. Reed',
            projectYear: '2026',
            startDateIso: '',
            endDateIso: '',
            status: 'Active',
            linkedAnimalIds: [],
            linkedBreedingIds: [],
            startingInventoryValueCents: 0,
            endingInventoryValueCents: 0,
            feedLogs: [],
            goalsAndReflection: '',
            showAndCommunityNotes: '',
            notes: '',
            createdAt: '',
            updatedAt: '',
          },
          {
            id: 'p-ffa',
            species: 'Rabbit',
            organization: 'FFA',
            projectTitle: 'SAE Rabbit',
            memberName: 'Ada',
            clubOrChapter: 'Chapter',
            leaderOrAdvisor: 'Mr. Advisor',
            projectYear: '2026',
            startDateIso: '',
            endDateIso: '',
            status: 'Active',
            linkedAnimalIds: [],
            linkedBreedingIds: [],
            startingInventoryValueCents: 0,
            endingInventoryValueCents: 0,
            feedLogs: [],
            goalsAndReflection: '',
            showAndCommunityNotes: '',
            notes: '',
            createdAt: '',
            updatedAt: '',
          },
        ]}
        youth4hBooksEnabled
        youthFfaBooksEnabled
      />
      <button type="button" onClick={() => setLightboxEntry(entry('led-1'))}>
        open receipt
      </button>
    </>
  );
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('EconomicsModals remaining interaction paths', () => {
  it('edits linked selects and saves the chosen project link', async () => {
    const { container } = render(<Harness />);
    const ledger = screen.getByRole('dialog', { name: 'Add Expense or Income' });

    fireEvent.change(within(ledger).getByLabelText('Link to Litter / Breeding (optional)'), {
      target: { value: 'b-2' },
    });
    fireEvent.change(within(ledger).getByLabelText(/Link Feed Lot/), { target: { value: 'fb-1' } });
    fireEvent.change(within(ledger).getByLabelText(/Link .* Project Book/), {
      target: { value: 'p-ffa' },
    });

    expect(ledger.textContent).toContain('Mazuri Pellets');
    expect(ledger.textContent).toContain('Daisy');
    expect(ledger.textContent).toContain('Dam × Sire');
    expect(ledger.textContent).toContain('4-H — Market Rabbit');
    expect(container.querySelector('option[value="b-2"]')).toBeTruthy();
  });

  it('clicks attach receipt, removes a stored receipt, and closes ledger by cancel and backdrop', () => {
    const click = vi.spyOn(HTMLInputElement.prototype, 'click').mockImplementation(() => undefined);
    render(
      <Harness
        initialLedger={{ ...makeEmptyLedgerDraft(), receiptPhotoDataUrl: PIXEL, receiptPhotoBytes: 512 }}
      />
    );
    const ledger = screen.getByRole('dialog', { name: 'Add Expense or Income' });

    fireEvent.click(within(ledger).getByRole('button', { name: /Replace Receipt/ }));
    expect(click).toHaveBeenCalled();
    expect(within(ledger).getByText(/Stored size:/)).toBeTruthy();
    expect(within(ledger).getByText(/512 B/)).toBeTruthy();

    fireEvent.click(within(ledger).getByRole('button', { name: 'Remove' }));
    expect(within(ledger).getByRole('button', { name: /Attach Receipt Photo/ })).toBeTruthy();

    fireEvent.click(within(ledger).getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('dialog', { name: 'Add Expense or Income' })).toBeNull();

    cleanup();
    render(<Harness open={{ ledger: true, proc: false, project: false }} />);
    const dialog = screen.getByRole('dialog', { name: 'Add Expense or Income' });
    fireEvent.click(dialog);
    expect(screen.queryByRole('dialog', { name: 'Add Expense or Income' })).toBeNull();
  });

  it('forwards a receipt file input change and both processing weight unit changes', () => {
    render(<Harness />);
    const ledger = screen.getByRole('dialog', { name: 'Add Expense or Income' });
    const receiptInput = ledger.querySelector('input[type="file"]') as HTMLInputElement;
    fireEvent.change(receiptInput, { target: { files: [] } });

    const proc = screen.getByRole('dialog', { name: 'Log Meat & Pelt Processing' });
    const units = within(proc).getAllByLabelText('Weight unit') as HTMLSelectElement[];
    expect(units).toHaveLength(2);
    fireEvent.change(units[0]!, { target: { value: 'kg' } });
    fireEvent.change(units[1]!, { target: { value: 'lbs' } });
    expect(units[0]!.value).toBe('kg');
    expect(units[1]!.value).toBe('lbs');
  });

  it('uses the compressed size wording when receipt bytes are absent', () => {
    render(
      <Harness
        open={{ ledger: true, proc: false, project: false }}
        initialLedger={{ ...makeEmptyLedgerDraft(), receiptPhotoThumbnailDataUrl: PIXEL }}
      />
    );
    expect(screen.getByText(/Stored size:/).textContent).toContain('Compressed');
  });

  it('shows the receipt lightbox with hydrated and direct images, closes by button and backdrop', () => {
    const lightbox = entry('led-1');
    lightbox.receiptPhotoDataUrl = undefined;
    render(<Harness open={{ ledger: false, proc: false, project: false }} lightbox={lightbox} hydrated={{ entryId: 'led-1', dataUrl: PIXEL }} />);
    const dialog = screen.getByRole('dialog', { name: 'Receipt photo for Pine shavings' });
    expect(within(dialog).getByAltText('Full receipt for Pine shavings')).toBeTruthy();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Close receipt viewer' }));
    expect(screen.queryByRole('dialog', { name: 'Receipt photo for Pine shavings' })).toBeNull();

    cleanup();
    const noImage = entry('led-1');
    noImage.receiptPhotoDataUrl = undefined;
    noImage.receiptPhotoThumbnailDataUrl = undefined;
    render(<Harness open={{ ledger: false, proc: false, project: false }} lightbox={noImage} />);
    expect(screen.getByText('Receipt image unavailable.')).toBeTruthy();
    const emptyDialog = screen.getByRole('dialog', { name: 'Receipt photo for Pine shavings' });
    fireEvent.click(emptyDialog);
    expect(screen.queryByRole('dialog', { name: 'Receipt photo for Pine shavings' })).toBeNull();
  });

  it('edits processing links and notes, then closes by cancel and backdrop', async () => {
    render(<Harness open={{ ledger: false, proc: true, project: false }} />);
    const proc = screen.getByRole('dialog', { name: 'Log Meat & Pelt Processing' });

    fireEvent.change(within(proc).getByLabelText('Link Litter / Breeding (optional)'), {
      target: { value: 'b-1' },
    });
    fireEvent.change(within(proc).getByLabelText('Notes'), { target: { value: 'keep cold' } });
    expect(proc.textContent).toContain('Daisy × Copper');
    expect((within(proc).getByLabelText('Notes') as HTMLTextAreaElement).value).toBe('keep cold');
    expect(within(proc).getByText(/\(50\.0% yield\)/)).toBeTruthy();

    fireEvent.click(within(proc).getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('dialog', { name: 'Log Meat & Pelt Processing' })).toBeNull();

    cleanup();
    render(<Harness open={{ ledger: false, proc: true, project: false }} />);
    fireEvent.click(screen.getByRole('dialog', { name: 'Log Meat & Pelt Processing' }));
    expect(screen.queryByRole('dialog', { name: 'Log Meat & Pelt Processing' })).toBeNull();
  });

  it('edits every project field, toggles enrollment, and closes by cancel, close button and backdrop', () => {
    render(
      <Harness
        open={{ ledger: false, proc: false, project: true }}
        initialProject={{ ...makeEmptyProjectDraft('Ada'), id: 'p-1', linkedAnimalIds: ['a-buck'] }}
      />
    );
    let project = screen.getByRole('dialog', { name: /Edit .* Project Book/ });
    fireEvent.change(within(project).getByLabelText('Youth Organization'), {
      target: { value: 'FFA' },
    });
    fireEvent.change(within(project).getByDisplayValue('2026'), { target: { value: '2027' } });
    fireEvent.change(within(project).getByDisplayValue('Active'), {
      target: { value: 'Completed' },
    });
    fireEvent.change(within(project).getByLabelText('End Date'), {
      target: { value: '2026-12-31' },
    });
    fireEvent.change(within(project).getByLabelText(/Ending Inventory Value/), {
      target: { value: '125.00' },
    });
    fireEvent.change(within(project).getByLabelText(/Fair, Showmanship/), {
      target: { value: 'County fair demo' },
    });
    fireEvent.click(within(project).getByLabelText(/Willow/));
    expect((within(project).getByText(/2 selected/) as HTMLElement)).toBeTruthy();
    fireEvent.click(within(project).getByLabelText(/Cedar/));
    expect((within(project).getByText(/1 selected/) as HTMLElement)).toBeTruthy();

    fireEvent.click(within(project).getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('dialog', { name: /Project Book/ })).toBeNull();

    cleanup();
    render(<Harness open={{ ledger: false, proc: false, project: true }} />);
    project = screen.getByRole('dialog', { name: /Create .* Project Book/ });
    fireEvent.click(within(project).getByLabelText('Close youth project modal'));
    expect(screen.queryByRole('dialog', { name: /Project Book/ })).toBeNull();

    cleanup();
    render(<Harness open={{ ledger: false, proc: false, project: true }} />);
    fireEvent.click(screen.getByRole('dialog', { name: /Create .* Project Book/ }));
    expect(screen.queryByRole('dialog', { name: /Project Book/ })).toBeNull();
  });

  it('opens the report preview and closes it through its modal callback', async () => {
    render(<Harness open={{ ledger: false, proc: false, project: false }} report />);
    expect(await screen.findByText('Project report')).toBeTruthy();
    const close = screen.getAllByRole('button', { name: /Close/i })[0]!;
    fireEvent.click(close);
    await waitFor(() => expect(screen.queryByText('Project report')).toBeNull());
  });
});
