// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The offline paper-pedigree scanner panel (`src/components/PedigreeOcrScannerPanel.tsx`): the
 * upload/camera triggers, the live progress region, every failure alert, the multi-page switcher,
 * the editable 15-slot review grid and the staging hand-off into the import queue. The scanner
 * port is mocked, so no OCR, canvas or PDF work happens here.
 */

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const scannerStub = vi.hoisted(() => ({ scanPedigreeDocumentFile: vi.fn() }));

vi.mock('../../app/ports/pedigreeOcrScanner', () => ({
  scanPedigreeDocumentFile: scannerStub.scanPedigreeDocumentFile,
}));

import {
  createEmptyPedigreeOcrSlots,
  type PedigreeOcrSlotDraft,
  type PedigreeOcrSlotKey,
} from '../../domain/importers/pedigreeOcrParser';
import type {
  PedigreeScanSessionResult,
  ScannedPedigreePageResult,
} from '../../app/ports/pedigreeOcrScanner';
import { makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import { PedigreeOcrScannerPanel } from '../PedigreeOcrScannerPanel';

type PageOverrides = Partial<ScannedPedigreePageResult> & {
  filled?: Array<{ slotKey: PedigreeOcrSlotKey; name: string }>;
};

const slotWith = (
  slots: PedigreeOcrSlotDraft[],
  key: PedigreeOcrSlotKey,
  name: string
): PedigreeOcrSlotDraft[] =>
  slots.map((slot) =>
    slot.slotKey === key
      ? { ...slot, name, included: true, confidence: 91, weightGrams: 0 }
      : slot
  );

const makePage = (overrides: PageOverrides = {}): ScannedPedigreePageResult => {
  const { filled = [], ...rest } = overrides;
  let slots = createEmptyPedigreeOcrSlots('');
  for (const entry of filled) {
    slots = slotWith(slots, entry.slotKey, entry.name);
  }
  if (slots.length > 0) slots[0] = { ...slots[0], included: true };
  return {
    pageIndex: 0,
    sourceLabel: 'Scanned Pedigree Photo',
    engine: 'tesseract-js',
    confidence: 88,
    rawText: 'SUBJECT: Bluebell\nSIRE: Thistle',
    imageWidth: 1200,
    imageHeight: 900,
    previewBlob: new Blob(['preview'], { type: 'image/jpeg' }),
    parseResult: {
      slots,
      detectedSpecies: 'Rabbit',
      detectedBreed: 'Holland Lop',
      sanitizedRawText: 'SUBJECT: Bluebell',
      layoutMode: 'line_heuristic',
      populatedSlotCount: filled.length,
      warnings: [],
    },
    ...rest,
  };
};

const makeSession = (
  pages: ScannedPedigreePageResult[],
  overrides: Partial<PedigreeScanSessionResult> = {}
): PedigreeScanSessionResult => ({
  status: 'detected',
  sourceFileName: 'paper-pedigree.jpg',
  isPdf: false,
  pages,
  recommendedPageIndex: 0,
  warnings: [],
  ...overrides,
});

const uploadInput = (): HTMLInputElement => {
  const input = document.querySelector<HTMLInputElement>('input[type="file"][accept*=".pdf"]');
  if (!input) throw new Error('upload input not found');
  return input;
};

const chooseFile = (name = 'paper.jpg') => {
  const file = new File([new Uint8Array([1, 2, 3])], name, { type: 'image/jpeg' });
  fireEvent.change(uploadInput(), { target: { files: [file] } });
  return file;
};

const stageButton = () => screen.getByRole('button', { name: /Stage .*Import Review Queue|Enter or Check/ });

/** The scan lock keeps the button disabled through its 250 ms post-settle cooldown. */
const stageReady = async () => {
  await waitFor(() => expect(stageButton().hasAttribute('disabled')).toBe(false));
  return stageButton();
};

beforeEach(() => {
  vi.clearAllMocks();
  scannerStub.scanPedigreeDocumentFile.mockReset();
  Object.defineProperty(URL, 'createObjectURL', {
    value: vi.fn(() => 'blob:pedigree-preview'),
    configurable: true,
    writable: true,
  });
  Object.defineProperty(URL, 'revokeObjectURL', {
    value: vi.fn(),
    configurable: true,
    writable: true,
  });
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const renderPanel = (overrides: { constrainedDevice?: boolean } = {}) => {
  const onStage = vi.fn();
  render(
    <PedigreeOcrScannerPanel
      snapshot={makeEmptySnapshot()}
      activeSpeciesName="Rabbit"
      constrainedDevice={overrides.constrainedDevice}
      onStagePreviewToImportQueue={onStage}
    />
  );
  return { onStage };
};

describe('PedigreeOcrScannerPanel — entry points', () => {
  it('renders the heading and the three ways to start a scan', () => {
    renderPanel();

    expect(screen.getByText('Snap Pedigree Photo or Scan PDF')).toBeTruthy();
    expect(screen.getByRole('button', { name: /Take Pedigree Photo/ })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Upload Photo or PDF Scan/ })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Blank 3-Gen Entry/ })).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Clear Scan/ })).toBeNull();
  });

  it('opens the blank manual template with the subject slot ready and staging disabled', () => {
    renderPanel();

    fireEvent.click(screen.getByRole('button', { name: /Blank 3-Gen Entry/ }));

    expect(screen.getByText('Blank 3-Generation Manual Entry')).toBeTruthy();
    expect(screen.getByText(/Manual 3-Generation Entry/)).toBeTruthy();
    expect(stageButton().hasAttribute('disabled')).toBe(true);
    expect(screen.getByText('Enter or Check At Least 1 Pedigree Slot to Stage')).toBeTruthy();
  });

  it('clears a scan back to the empty state', async () => {
    scannerStub.scanPedigreeDocumentFile.mockResolvedValue(
      makeSession([makePage({ filled: [{ slotKey: 'subject', name: 'Bluebell' }] })])
    );
    renderPanel();

    chooseFile();
    await screen.findByText('Scanned Pedigree Photo');
    const clear = screen.getByRole('button', { name: /Clear Scan/ });
    await waitFor(() => expect(clear.hasAttribute('disabled')).toBe(false));
    fireEvent.click(clear);

    await waitFor(() => expect(screen.queryByText('Scanned Pedigree Photo')).toBeNull());
    expect(screen.queryByRole('button', { name: /Clear Scan/ })).toBeNull();
  });
});

describe('PedigreeOcrScannerPanel — scan lifecycle', () => {
  it('shows progress, then the review grid with the scanned photo preview', async () => {
    let resolveScan: ((value: PedigreeScanSessionResult) => void) | undefined;
    scannerStub.scanPedigreeDocumentFile.mockImplementation(
      (_file: File, options: { onProgress?: (label: string, pct?: number) => void }) => {
        options.onProgress?.('Running local OCR on PDF page 1 of 1...', 64);
        return new Promise<PedigreeScanSessionResult>((resolve) => {
          resolveScan = resolve;
        });
      }
    );
    renderPanel();

    chooseFile();

    const progress = await screen.findByRole('status');
    expect(progress.textContent).toContain('Running local OCR on PDF page 1 of 1...');
    expect(progress.textContent).toContain('64%');

    resolveScan?.(
      makeSession([makePage({ filled: [{ slotKey: 'subject', name: 'Bluebell' }] })], {
        warnings: ['Low contrast on the sire row'],
      })
    );

    expect(await screen.findByText('Scanned Pedigree Photo')).toBeTruthy();
    expect(screen.queryByRole('status')).toBeNull();
    expect(screen.getByText('Low contrast on the sire row')).toBeTruthy();
    await waitFor(() =>
      expect(screen.getByRole('img', { name: /Preview of paper-pedigree.jpg/ }).getAttribute('src')).toBe(
        'blob:pedigree-preview'
      )
    );
    expect(screen.getByText(/1\/15 active slots/)).toBeTruthy();
  });

  it('shows the file error for an invalid upload', async () => {
    scannerStub.scanPedigreeDocumentFile.mockResolvedValue({
      ...makeSession([]),
      status: 'invalid_file',
      errorMessage: 'File "paper.jpg" is empty (0 bytes) and cannot be imported.',
    } as PedigreeScanSessionResult);
    renderPanel();

    chooseFile();

    expect((await screen.findByRole('alert')).textContent).toContain('is empty (0 bytes)');
    expect(screen.queryByText('Scanned Pedigree Photo')).toBeNull();
  });

  it('shows the PDF error and still opens the manual page it returned', async () => {
    scannerStub.scanPedigreeDocumentFile.mockResolvedValue(
      makeSession([makePage({ sourceLabel: 'Manual 3-Generation Entry', engine: 'none', confidence: 0 })], {
        status: 'pdf_unsupported',
        isPdf: true,
        errorMessage: 'This PDF is password-protected or encrypted.',
      })
    );
    renderPanel();

    chooseFile('locked.pdf');

    expect((await screen.findByRole('alert')).textContent).toContain('password-protected');
    expect(screen.getByText('Manual 3-Generation Entry')).toBeTruthy();
  });

  it('reports a thrown Error message and a thrown non-Error with its own copy', async () => {
    scannerStub.scanPedigreeDocumentFile.mockRejectedValueOnce(new Error('canvas unavailable'));
    renderPanel();
    chooseFile();
    expect((await screen.findByRole('alert')).textContent).toBe('canvas unavailable');

    cleanup();
    renderPanel();
    scannerStub.scanPedigreeDocumentFile.mockRejectedValueOnce('not-an-error');
    chooseFile();
    expect((await screen.findByRole('alert')).textContent).toBe(
      'Could not scan pedigree document. Try a clearer photo or enter slots manually.'
    );
  });

  it('passes the constrained-device flag and the resolved species/unit to the scanner', async () => {
    scannerStub.scanPedigreeDocumentFile.mockResolvedValue(makeSession([makePage()]));
    renderPanel({ constrainedDevice: true });

    chooseFile();

    await waitFor(() => expect(scannerStub.scanPedigreeDocumentFile).toHaveBeenCalledTimes(1));
    expect(scannerStub.scanPedigreeDocumentFile.mock.calls[0][1]).toEqual(
      expect.objectContaining({ fallbackSpecies: 'Rabbit', constrainedDevice: true })
    );
  });
});

describe('PedigreeOcrScannerPanel — multi-page review', () => {
  it('switches pages and starts on the recommended one', async () => {
    const first = makePage({
      pageIndex: 0,
      sourceLabel: 'PDF Page 1 (Scanned Image)',
      filled: [{ slotKey: 'subject', name: 'Bluebell' }],
    });
    const second = makePage({
      pageIndex: 1,
      sourceLabel: 'PDF Page 2 (Searchable Text)',
      engine: 'pdf-vector-text',
      rawText: 'Second page raw text',
      filled: [
        { slotKey: 'sire', name: 'Thistle' },
        { slotKey: 'dam', name: 'Clover' },
      ],
    });
    scannerStub.scanPedigreeDocumentFile.mockResolvedValue(
      makeSession([first, second], { isPdf: true, recommendedPageIndex: 1 })
    );
    renderPanel();

    chooseFile('two-pages.pdf');

    expect(await screen.findByText('PDF Page 2 (Searchable Text)')).toBeTruthy();
    expect(screen.getByText(/Searchable PDF Vector Text/)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Page 1 \(1 slots\)/ }));

    expect(screen.getByText('PDF Page 1 (Scanned Image)')).toBeTruthy();
    expect(screen.getByText(/On-Device OCR \(bundled engine\)/)).toBeTruthy();
  });

  it('toggles the raw OCR text inspector', async () => {
    scannerStub.scanPedigreeDocumentFile.mockResolvedValue(makeSession([makePage()]));
    renderPanel();

    chooseFile();
    const toggle = await screen.findByRole('button', { name: /Inspect Raw OCR Text/ });
    fireEvent.click(toggle);

    expect(screen.getByText(/SUBJECT: Bluebell/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Hide Raw OCR Text/ }));
    expect(screen.queryByText(/SUBJECT: Bluebell/)).toBeNull();
  });
});

describe('PedigreeOcrScannerPanel — slot editing and staging', () => {
  it('enables staging once a slot has a name and hands a preview to the queue', async () => {
    scannerStub.scanPedigreeDocumentFile.mockResolvedValue(
      makeSession([makePage({ filled: [{ slotKey: 'subject', name: 'Bluebell' }] })])
    );
    const { onStage } = renderPanel();

    chooseFile();
    await screen.findByText('Scanned Pedigree Photo');

    const nameInputs = screen.getAllByPlaceholderText('Animal name...');
    fireEvent.change(nameInputs[0], { target: { value: 'Bluebell' } });
    fireEvent.change(nameInputs[1], { target: { value: 'Thistle' } });

    const stage = await stageReady();
    expect(stage.textContent).toContain('Stage 2 Scanned Animals to Import Review Queue');

    fireEvent.click(stage);

    expect(onStage).toHaveBeenCalledTimes(1);
    const staged = onStage.mock.calls[0][0];
    expect(staged.key).toMatch(/^ocr-\d+-paper-pedigree\.jpg$/);
    expect(staged.preview.animals).toHaveLength(2);
    expect(staged.preview.speciesDetected).toContain('Rabbit');
    expect(await screen.findByText(/Staged 2 pedigree animals/)).toBeTruthy();
  });

  it('stages the typed target species and honours the photo-attach checkbox', async () => {
    const page = makePage({
      filled: [{ slotKey: 'subject', name: 'Bluebell' }],
      attachablePhoto: {
        fileName: 'paper-pedigree.jpg',
        mimeHint: 'image/jpeg',
        bytes: new Uint8Array([7, 8, 9]),
      },
    });
    scannerStub.scanPedigreeDocumentFile.mockResolvedValue(makeSession([page]));
    const { onStage } = renderPanel();

    chooseFile();
    await screen.findByText('Scanned Pedigree Photo');

    const speciesInput = screen.getByPlaceholderText('e.g. Rabbit, Goat, Sheep...');
    fireEvent.change(speciesInput, { target: { value: 'Goat' } });

    const attach = screen.getByRole('checkbox', {
      name: /Attach scanned pedigree photo/,
    }) as HTMLInputElement;
    expect(attach.checked).toBe(true);
    fireEvent.click(attach);
    expect(attach.checked).toBe(false);

    fireEvent.change(screen.getAllByPlaceholderText('Animal name...')[0], {
      target: { value: 'Bluebell' },
    });
    fireEvent.click(await stageReady());

    const preview = onStage.mock.calls[0][0].preview;
    expect(preview.speciesDetected).toContain('Goat');
    expect(preview.stagedPhotos).toHaveLength(0);
  });

  it('drops a slot from the staged count when its include box is unticked', async () => {
    scannerStub.scanPedigreeDocumentFile.mockResolvedValue(
      makeSession([
        makePage({
          filled: [
            { slotKey: 'subject', name: 'Bluebell' },
            { slotKey: 'sire', name: 'Thistle' },
          ],
        }),
      ])
    );
    const { onStage } = renderPanel();

    chooseFile();
    await screen.findByText('Scanned Pedigree Photo');

    const includeBoxes = screen.getAllByRole('checkbox', { name: /Subj|Sire|Dam/ });
    fireEvent.click(includeBoxes[1]);

    await waitFor(() => expect(stageButton().textContent).toContain('Stage 1 Scanned Animal'));

    fireEvent.click(await stageReady());
    expect(onStage.mock.calls[0][0].preview.animals).toHaveLength(1);
  });

  it('expands and collapses generations and toggles the detailed slot fields', async () => {
    scannerStub.scanPedigreeDocumentFile.mockResolvedValue(
      makeSession([makePage({ filled: [{ slotKey: 'subject', name: 'Bluebell' }] })])
    );
    renderPanel();

    chooseFile();
    await screen.findByText('Scanned Pedigree Photo');

    const gen2 = screen.getByRole('button', { name: /Gen 2 · Grandparents/ });
    expect(gen2.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(gen2);
    expect(gen2.getAttribute('aria-expanded')).toBe('true');

    fireEvent.click(screen.getByRole('button', { name: /Expand All Generations/ }));
    expect(gen2.getAttribute('aria-expanded')).toBe('true');

    const moreFields = screen.getAllByRole('button', { name: 'More Fields' })[0];
    fireEvent.click(moreFields);

    expect(screen.getAllByRole('button', { name: 'Compact' }).length).toBeGreaterThan(0);
    fireEvent.change(screen.getAllByPlaceholderText('e.g. Holland Lop')[0], {
      target: { value: 'Mini Lop' },
    });
    fireEvent.change(screen.getAllByPlaceholderText('YYYY-MM-DD')[0], {
      target: { value: '2024-02-02' },
    });
    const sex = screen.getAllByRole('combobox')[0];
    fireEvent.change(sex, { target: { value: 'Female' } });
    fireEvent.change(screen.getAllByPlaceholderText('e.g. OR-101')[0], {
      target: { value: 'OR-101' },
    });
    fireEvent.change(screen.getAllByPlaceholderText('e.g. 4412A')[0], {
      target: { value: '4412A' },
    });
    fireEvent.change(screen.getAllByPlaceholderText('4 lbs 8 oz')[0], {
      target: { value: '4 lbs 8 oz' },
    });
  });
});
