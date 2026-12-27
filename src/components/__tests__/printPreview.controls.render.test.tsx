// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Tier A render coverage for the print preview modal's option rails and file actions: the
 * pedigree style presets, the binder and batch layout switches, workspace-logo upload, and the
 * busy / error / blocked states around download, PDF export, copy and printing. The summary-copy
 * rejection case is folded in from `printPreviewCopyFailure.render.test.tsx`, unchanged.
 */

import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { ComponentProps, useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { IPlatformBridge, PlatformCapabilities, PlatformShellType } from '@engine/bridge/index';
import type { BinderOptions } from '../../domain/binder';
import type { BatchPrintOptions } from '../../domain/batchPrint';
import {
  PEDIGREE_BORDER_STYLES,
  PEDIGREE_COLOR_PRESETS,
  PEDIGREE_LAYOUT_PRESETS,
  PEDIGREE_QUICK_STYLE_PRESETS,
} from '../../domain/pedigreePrintStyles';
import type { PedigreePrintOptions } from '../../domain/syncAndExports';
import {
  browserDiagnosticsPort,
  resetDiagnosticsPort,
  setDiagnosticsPort,
  type AsyncErrorNotice,
  type DiagnosticsPort,
} from '../../app/ports/diagnostics';
import {
  browserImageOptimizerPort,
  resetImageOptimizerPort,
  setImageOptimizerPort,
  type ImageOptimizerPort,
} from '../../app/ports/imageOptimizer';
import { PrintPreviewModal } from '../PrintPreviewModal';
import { BatchPrintPanel } from '../print-preview/BatchPrintPanel';
import {
  clearSandboxModuleOverrides,
  resetSandboxModuleOverridesCache,
  setSandboxModuleOverride,
} from '../../app/moduleHiderIds';

// `pedigree-cards` (share card & breeder showcase) is off in the shipped build, so this suite forces
// it back on to drive the format button it owns.
const { FORCED_MODULES, HIDDEN_MODULES } = vi.hoisted(() => ({
  FORCED_MODULES: new Set<string>(['pedigree-cards', 'cage-cards']),
  HIDDEN_MODULES: new Set<string>(),
}));

vi.mock('@engine/primitives/appConfig', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@engine/primitives/appConfig')>();
  return {
    ...actual,
    isModuleEnabled: (config: Parameters<typeof actual.isModuleEnabled>[0], id: string) =>
      HIDDEN_MODULES.has(id) ? false : FORCED_MODULES.has(id) || actual.isModuleEnabled(config, id),
  };
});

const LOGO_URL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg==';

const BASE_HTML =
  '<html><head><title>Willow</title><style>@page { size: letter landscape; }</style></head><body><h1>Willow</h1></body></html>';

const mocks = vi.hoisted(() => {
  const state: {
    shellType: PlatformShellType;
    nativeBridge: boolean;
    printDispatched: boolean;
  } = { shellType: 'web-browser', nativeBridge: false, printDispatched: true };

  const capabilities: PlatformCapabilities = {
    shell: 'web-browser',
    hasNativeBridge: false,
    hasPersistentStorage: true,
    requiresIosStorageBridge: false,
    supportsOpfs: true,
    supportsIndexedDb: true,
    supportsWebSqlite: true,
    supportsWebWorkers: true,
    canPrintDirect: true,
    canShareBinary: false,
    canAccessFileSystem: true,
    hasHardwareBackNavigation: false,
    hasNfc: false,
  };

  const printDocument = vi.fn(async () => state.printDispatched);

  const bridge: IPlatformBridge = {
    get shellType() {
      return state.shellType;
    },
    detectCapabilities: async () => ({
      ...capabilities,
      shell: state.shellType,
      hasNativeBridge: state.nativeBridge,
    }),
    getCapabilities: () => ({
      ...capabilities,
      shell: state.shellType,
      hasNativeBridge: state.nativeBridge,
    }),
    exportBinary: async () => ({ ok: true, handledBy: 'web-download' }),
    printDocument,
    registerBackHandler: () => () => undefined,
    logDiagnostic: () => undefined,
  };

  return {
    state,
    bridge,
    printDocument,
    canShareHtmlDocument: vi.fn(() => false),
    downloadTextFile: vi.fn(async (): Promise<void> => undefined),
    shareTextFileOrDownload: vi.fn(async () => ({ ok: true })),
    copyTextWithFallback: vi.fn(
      async (): Promise<'clipboard' | 'execCommand' | 'unsupported'> => 'clipboard'
    ),
  };
});

vi.mock('@app/PlatformBridgeContext', () => ({
  usePlatformBridge: () => mocks.bridge,
}));

vi.mock('@utils/webFileActions', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@utils/webFileActions')>();
  return {
    ...actual,
    canShareHtmlDocument: mocks.canShareHtmlDocument,
    downloadTextFile: mocks.downloadTextFile,
    shareTextFileOrDownload: mocks.shareTextFileOrDownload,
    copyTextWithFallback: mocks.copyTextWithFallback,
  };
});

const logDiagnosticEvent = vi.fn();
const isMemoryLikeError = vi.fn(() => false);
const dismissAsyncErrorToast = vi.fn();
const emitAsyncErrorToast = vi.fn(
  (params: Parameters<DiagnosticsPort['emitAsyncErrorToast']>[0]): AsyncErrorNotice => ({
    ...params,
    category: params.category ?? 'storage',
    sticky: params.sticky ?? false,
    id: 'toast-1',
    timestampMs: 0,
  })
);

const diagnosticsPort: DiagnosticsPort = {
  ...browserDiagnosticsPort,
  logDiagnosticEvent,
  isMemoryLikeError,
  emitAsyncErrorToast,
  dismissAsyncErrorToast,
};

const makeOptimizedLogo = (file: File) => ({
  originalFileName: file.name,
  mimeType: 'image/png',
  width: 120,
  height: 80,
  originalBytes: 1200,
  storedBytes: 600,
  savingsPercent: 50,
  thumbnailDataUrl: LOGO_URL,
  dataUrl: LOGO_URL,
});

const optimizeImageFile = vi.fn(async (file: File) => makeOptimizedLogo(file));

const optimizerPort: ImageOptimizerPort = {
  ...browserImageOptimizerPort,
  optimizeImageFile,
};

const DEFAULT_BINDER: BinderOptions = {
  colorMode: 'color',
  includeArchived: false,
  generations: 3,
  includePhotos: true,
  includeCoverAndSignature: false,
  includeSpeciesOverview: true,
  includeHealthAndLitters: true,
  includeShowsAndKinship: true,
  breederTransferNote: '',
};

const DEFAULT_BATCH: BatchPrintOptions = {
  layout: 'cage_cards',
  generations: 3,
  includePhotos: true,
  showWeights: true,
  showGenotypes: false,
  showBreederFooter: false,
  breederContactLine: '',
  includeCutLines: true,
  includeQrCodes: false,
  photoCardPaperMode: 'letter_2up',
};

type ModalProps = ComponentProps<typeof PrintPreviewModal>;

interface HarnessProps {
  initialPedigree?: PedigreePrintOptions;
  initialBinder?: BinderOptions;
  initialBatch?: BatchPrintOptions;
  batchCounts?: { animals: number; pages: number; hydrating?: boolean };
  binderArchivedCount?: number;
  modalProps?: Partial<ModalProps>;
}

function ModalHarness({
  initialPedigree = {},
  initialBinder = DEFAULT_BINDER,
  initialBatch = DEFAULT_BATCH,
  batchCounts,
  binderArchivedCount = 0,
  modalProps,
}: HarnessProps) {
  const [pedigree, setPedigree] = useState<PedigreePrintOptions>(initialPedigree);
  const [docMode, setDocMode] =
    useState<NonNullable<ModalProps['pedigreeDocMode']>>('formal_certificate');
  const [binder, setBinder] = useState<BinderOptions>(initialBinder);
  const [batch, setBatch] = useState<BatchPrintOptions>(initialBatch);

  return (
    <PrintPreviewModal
      title="Pedigree Preview"
      filename="willow.htm"
      htmlContent={BASE_HTML}
      onClose={vi.fn()}
      {...modalProps}
      pedigreePrintOptions={pedigree}
      onChangePedigreePrintOptions={setPedigree}
      pedigreeDocMode={docMode}
      onChangePedigreeDocMode={setDocMode}
      binderPrintOptions={binder}
      onChangeBinderPrintOptions={setBinder}
      binderArchivedCount={binderArchivedCount}
      batchPrintOptions={batch}
      onChangeBatchPrintOptions={setBatch}
      batchAnimalCount={batchCounts?.animals ?? 0}
      batchPageCount={batchCounts?.pages ?? 0}
      batchPhotoHydrating={batchCounts?.hydrating ?? false}
    />
  );
}

const pedigreeToolbar = () =>
  screen.getByRole('group', { name: 'Pedigree export format' }).parentElement as HTMLElement;

const batchToolbar = () =>
  screen.getByRole('group', { name: 'Batch print layout' }).parentElement
    ?.parentElement as HTMLElement;

beforeEach(() => {
  mocks.state.shellType = 'web-browser';
  mocks.state.nativeBridge = false;
  mocks.state.printDispatched = true;
  mocks.printDocument.mockClear();
  mocks.canShareHtmlDocument.mockReset().mockReturnValue(false);
  mocks.downloadTextFile.mockReset().mockResolvedValue(undefined);
  mocks.shareTextFileOrDownload.mockReset().mockResolvedValue({ ok: true });
  mocks.copyTextWithFallback.mockReset().mockResolvedValue('clipboard');
  optimizeImageFile.mockReset().mockImplementation(async (file: File) => makeOptimizedLogo(file));
  isMemoryLikeError.mockReset().mockReturnValue(false);
  logDiagnosticEvent.mockClear();
  emitAsyncErrorToast.mockClear();
  dismissAsyncErrorToast.mockClear();
  setDiagnosticsPort(diagnosticsPort);
  setImageOptimizerPort(optimizerPort);
});

afterEach(() => {
  cleanup();
  clearSandboxModuleOverrides();
  resetSandboxModuleOverridesCache();
  resetDiagnosticsPort();
  resetImageOptimizerPort();
  vi.restoreAllMocks();
});

describe('PrintPreviewModal option rails', () => {
  it('drives orientation, style selects, quick presets and the weight toggles', () => {
    render(<ModalHarness initialPedigree={{ orientation: 'landscape', showWeights: true }} />);
    const toolbar = pedigreeToolbar();

    fireEvent.click(within(toolbar).getByRole('button', { name: /Portrait/ }));
    expect(
      within(toolbar).getByRole('button', { name: /Portrait/ }).getAttribute('aria-pressed')
    ).toBe('true');

    const colorSelect = within(toolbar).getByLabelText(
      'Pedigree print color preset'
    ) as HTMLSelectElement;
    const altColor =
      PEDIGREE_COLOR_PRESETS.find((preset) => preset.id !== 'classic_sage') ??
      PEDIGREE_COLOR_PRESETS[0];
    fireEvent.change(colorSelect, { target: { value: altColor.id } });
    expect(colorSelect.value).toBe(altColor.id);

    const borderSelect = within(toolbar).getByLabelText(
      'Pedigree border style'
    ) as HTMLSelectElement;
    const altBorder =
      PEDIGREE_BORDER_STYLES.find((style) => style.id !== 'classic_rule') ??
      PEDIGREE_BORDER_STYLES[0];
    fireEvent.change(borderSelect, { target: { value: altBorder.id } });
    expect(borderSelect.value).toBe(altBorder.id);

    const layoutSelect = within(toolbar).getByLabelText(
      'Pedigree layout preset'
    ) as HTMLSelectElement;
    const altLayout =
      PEDIGREE_LAYOUT_PRESETS.find((layout) => layout.id !== 'classic_standard') ??
      PEDIGREE_LAYOUT_PRESETS[0];
    fireEvent.change(layoutSelect, { target: { value: altLayout.id } });
    expect(layoutSelect.value).toBe(altLayout.id);

    const quickPreset = PEDIGREE_QUICK_STYLE_PRESETS[1] ?? PEDIGREE_QUICK_STYLE_PRESETS[0];
    fireEvent.click(within(toolbar).getByRole('button', { name: quickPreset.label }));
    expect(colorSelect.value).toBe(quickPreset.colorPreset);
    expect(borderSelect.value).toBe(quickPreset.borderStyle);
    expect(layoutSelect.value).toBe(quickPreset.layoutPreset);

    fireEvent.click(within(toolbar).getByLabelText('Show Weights'));
    expect(within(toolbar).queryByLabelText('Pounds & ounces (10.04)')).toBeNull();
    fireEvent.click(within(toolbar).getByLabelText('Show Weights'));

    const arbaToggle = within(toolbar).getByLabelText(
      'Pounds & ounces (10.04)'
    ) as HTMLInputElement;
    fireEvent.click(arbaToggle);
    expect(arbaToggle.checked).toBe(true);

    fireEvent.click(within(toolbar).getByRole('button', { name: 'Shareable Card (.HTML)' }));
    expect(screen.queryByRole('group', { name: 'Page orientation' })).toBeNull();
    expect(within(pedigreeToolbar()).queryByLabelText('Pedigree layout preset')).toBeNull();
    expect(within(pedigreeToolbar()).getByLabelText('Pedigree print color preset')).toBeTruthy();
  });

  it('toggles genotypes, the breeder footer and its contact line', () => {
    render(<ModalHarness initialPedigree={{ showGenotypes: false, showWeights: false }} />);
    const toolbar = pedigreeToolbar();

    expect(
      within(toolbar).queryByLabelText('Include Coat Genotypes (Unverified · Under Dev)')
    ).toBeNull();
    expect(screen.queryByRole('note')).toBeNull();

    fireEvent.click(within(toolbar).getByLabelText('Breeder Signature Footer'));
    expect(
      within(toolbar).queryByLabelText('Optional breeder website or contact footer line')
    ).toBeNull();
    fireEvent.click(within(toolbar).getByLabelText('Breeder Signature Footer'));

    const contactInput = within(toolbar).getByLabelText(
      'Optional breeder website or contact footer line'
    ) as HTMLInputElement;
    fireEvent.change(contactInput, { target: { value: 'willowworkspace.example' } });
    expect(contactInput.value).toBe('willowworkspace.example');
  });

  it('uploads a workspace logo through the optimiser port', async () => {
    const onUpdateBreederLogo = vi.fn();
    render(<ModalHarness modalProps={{ onUpdateBreederLogo }} />);

    expect(screen.getByRole('button', { name: 'Upload Farm Logo' })).toBeTruthy();
    const fileInput = screen.getByLabelText(
      'Upload breeder logo for pedigree header'
    ) as HTMLInputElement;
    const file = new File(['logo'], 'logo.png', { type: 'image/png' });
    fireEvent.change(fileInput, { target: { files: [file] } });

    await waitFor(() => expect(onUpdateBreederLogo).toHaveBeenCalledWith(LOGO_URL));
    expect(optimizeImageFile).toHaveBeenCalledWith(file, 'compact');
    expect(await screen.findByRole('button', { name: 'Change Logo' })).toBeTruthy();
  });

  it('filters a non-image logo before the optimizer', async () => {
    render(<ModalHarness modalProps={{ onUpdateBreederLogo: vi.fn() }} />);
    const fileInput = screen.getByLabelText(
      'Upload breeder logo for pedigree header'
    ) as HTMLInputElement;

    fireEvent.change(fileInput, {
      target: { files: [new File(['notes'], 'notes.txt', { type: 'text/plain' })] },
    });

    expect(await screen.findByText('Could Not Load Farm Logo')).toBeTruthy();
    expect(optimizeImageFile).not.toHaveBeenCalled();
  });

  it('reports a logo that cannot be processed and dismisses the banner', async () => {
    optimizeImageFile.mockRejectedValueOnce(new Error('Unsupported logo image'));
    render(<ModalHarness modalProps={{ onUpdateBreederLogo: vi.fn() }} />);

    const fileInput = screen.getByLabelText(
      'Upload breeder logo for pedigree header'
    ) as HTMLInputElement;
    fireEvent.change(fileInput, {
      target: { files: [new File(['bad'], 'logo.svg', { type: 'image/svg+xml' })] },
    });

    expect(await screen.findByText('Could Not Load Farm Logo')).toBeTruthy();
    expect(screen.getByRole('alert').textContent).toContain(
      'Choose a JPG or PNG logo image.'
    );
    expect(screen.getByRole('alert').textContent).not.toContain('Unsupported logo image');

    fireEvent.click(screen.getByRole('button', { name: 'Dismiss file export error' }));
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('clears an existing logo and falls back to the upload button', () => {
    const onUpdateBreederLogo = vi.fn();
    render(
      <ModalHarness
        initialPedigree={{ breederLogoDataUrl: LOGO_URL, showBreederLogo: true }}
        modalProps={{ onUpdateBreederLogo }}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Remove farm logo' }));
    expect(onUpdateBreederLogo).toHaveBeenCalledWith(undefined);
    expect(screen.getByRole('button', { name: 'Upload Farm Logo' })).toBeTruthy();
  });

  it('switches the binder colour mode, archive scope, depth and sections', () => {
    setSandboxModuleOverride('binder', 'active');
    render(<ModalHarness binderArchivedCount={4} />);

    const inkSaver = screen.getByRole('button', { name: 'Ink Saver (B&W)' });
    fireEvent.click(inkSaver);
    expect(inkSaver.getAttribute('aria-pressed')).toBe('true');

    const archived = screen.getByLabelText(
      'Include Archived / Sold / Deceased (4)'
    ) as HTMLInputElement;
    fireEvent.click(archived);
    expect(archived.checked).toBe(true);

    const depthGroup = screen.getByRole('group', { name: 'Binder pedigree depth' });
    fireEvent.click(within(depthGroup).getByRole('button', { name: '4G' }));
    expect(
      within(depthGroup).getByRole('button', { name: '4G' }).getAttribute('aria-pressed')
    ).toBe('true');

    fireEvent.click(screen.getByLabelText('Photos & Captions'));
    expect((screen.getByLabelText('Photos & Captions') as HTMLInputElement).checked).toBe(false);

    fireEvent.click(screen.getByLabelText('Cover & Signature Page'));
    const transferNote = screen.getByLabelText(
      'Optional breeder contact or sale transfer note'
    ) as HTMLInputElement;
    fireEvent.change(transferNote, { target: { value: 'Pickup at the county fair' } });
    expect(transferNote.value).toBe('Pickup at the county fair');
  });

  it('re-lays the batch sheet: counts, depth, paper mode and cut guides', () => {
    render(
      <ModalHarness batchCounts={{ animals: 2, pages: 3, hydrating: true }} />
    );
    const toolbar = batchToolbar();

    expect(screen.getByText(/2 animals/).textContent).toContain('3 pages');
    expect(screen.getByText('Loading photos...')).toBeTruthy();
    expect(within(toolbar).getByLabelText('Cut Guides')).toBeTruthy();
    expect(within(toolbar).queryByLabelText('QR Profile Codes')).toBeNull();

    fireEvent.click(within(toolbar).getByRole('button', { name: 'Stacked Pedigrees' }));
    expect(screen.getByRole('group', { name: 'Batch pedigree depth' })).toBeTruthy();
    expect(within(toolbar).queryByLabelText('Cut Guides')).toBeNull();
    expect(within(toolbar).queryByLabelText('QR Profile Codes')).toBeNull();

    const depthGroup = screen.getByRole('group', { name: 'Batch pedigree depth' });
    fireEvent.click(within(depthGroup).getByRole('button', { name: '4G' }));
    expect(
      within(depthGroup).getByRole('button', { name: '4G' }).getAttribute('aria-pressed')
    ).toBe('true');

    fireEvent.click(within(toolbar).getByRole('button', { name: /4×6 Photo Cards/ }));
    const paperGroup = screen.getByRole('group', { name: '4x6 photo card paper layout' });
    fireEvent.click(within(paperGroup).getByRole('button', { name: 'Direct 4×6 Paper' }));
    expect(within(toolbar).queryByLabelText('Cut Guides')).toBeNull();
  });

  it('toggles batch content options and the breeder footer note', () => {
    render(
      <ModalHarness
        initialBatch={{ ...DEFAULT_BATCH, layout: 'stacked_pedigrees' }}
        batchCounts={{ animals: 1, pages: 1 }}
      />
    );
    const toolbar = batchToolbar();

    expect(screen.getByText(/1 animal/).textContent).toContain('1 page');

    fireEvent.click(within(toolbar).getByLabelText('Include Photos'));
    fireEvent.click(within(toolbar).getByLabelText('Show Weights'));
    expect(
      within(toolbar).queryByLabelText('Include Coat Genotypes (Unverified · Under Dev)')
    ).toBeNull();

    fireEvent.click(within(toolbar).getByLabelText('Breeder Footer'));
    const contactInput = within(toolbar).getByLabelText(
      'Optional breeder website or contact footer line'
    ) as HTMLInputElement;
    fireEvent.change(contactInput, { target: { value: 'workspace.example' } });
    expect(contactInput.value).toBe('workspace.example');
  });
});

describe('PrintPreviewModal file actions', () => {
  it('shows the download busy state, then reports and dismisses a failure', async () => {
    let resolveDownload: () => void = () => undefined;
    mocks.downloadTextFile.mockImplementation(
      () =>
        new Promise<void>((resolve) => {
          resolveDownload = resolve;
        })
    );
    render(<ModalHarness />);

    fireEvent.click(screen.getByRole('button', { name: /Save HTML File/ }));
    expect(await screen.findByText('Saving...')).toBeTruthy();
    expect((screen.getByRole('button', { name: /Saving/ }) as HTMLButtonElement).disabled).toBe(
      true
    );

    await act(async () => {
      resolveDownload();
    });
    expect(await screen.findByRole('button', { name: /Save HTML File/ })).toBeTruthy();

    mocks.downloadTextFile.mockRejectedValueOnce(new Error('disk is full'));
    fireEvent.click(screen.getByRole('button', { name: /Save HTML File/ }));
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('Could Not Download This Page');
    expect(alert.textContent).toContain('Free device storage or try Save PDF');
    expect(alert.textContent).not.toContain('disk is full');
    expect(logDiagnosticEvent).toHaveBeenCalledWith(
      expect.objectContaining({ level: 'error', category: 'storage' })
    );
    expect(emitAsyncErrorToast).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Could Not Download This Page', sticky: true })
    );

    fireEvent.click(screen.getByRole('button', { name: 'Dismiss file export error' }));
    expect(screen.queryByRole('alert')).toBeNull();
    expect(dismissAsyncErrorToast).toHaveBeenCalledWith('toast-1');

    const abortError = Object.assign(new Error('cancelled'), { name: 'AbortError' });
    mocks.downloadTextFile.mockRejectedValueOnce(abortError);
    fireEvent.click(screen.getByRole('button', { name: /Save HTML File/ }));
    await waitFor(() =>
      expect(screen.getByRole('button', { name: /Save HTML File/ })).toBeTruthy()
    );
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('shows the PDF build state and classes a memory-like failure', async () => {
    let rejectPdf: (err: unknown) => void = () => undefined;
    const onDownloadPdf = vi.fn(
      () =>
        new Promise<void>((_resolve, reject) => {
          rejectPdf = reject;
        })
    );
    render(<ModalHarness modalProps={{ onDownloadPdf }} />);

    fireEvent.click(screen.getByRole('button', { name: /Save PDF/ }));
    expect(await screen.findByText('Building PDF...')).toBeTruthy();
    expect(
      (screen.getByRole('button', { name: /Building PDF/ }) as HTMLButtonElement).disabled
    ).toBe(true);

    isMemoryLikeError.mockReturnValue(true);
    await act(async () => {
      rejectPdf(new Error('out of memory'));
    });
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('Could Not Save the PDF');
    expect(alert.textContent).toContain('willow.pdf');
    expect(alert.textContent).toContain('Try Print or Save HTML File');
    expect(logDiagnosticEvent).toHaveBeenCalledWith(
      expect.objectContaining({ category: 'memory' })
    );
  });

  it('copies the plain-text summary and confirms it', async () => {
    render(<ModalHarness modalProps={{ plainTextSummary: 'Willow — 2.5 lb' }} />);

    fireEvent.click(screen.getByRole('button', { name: /Copy Text/ }));
    expect(await screen.findByText('Copied Summary')).toBeTruthy();
    expect(mocks.copyTextWithFallback).toHaveBeenCalledWith('Willow — 2.5 lb');
  });

  it('explains when the clipboard is unavailable', async () => {
    mocks.copyTextWithFallback.mockResolvedValue('unsupported');
    render(<ModalHarness modalProps={{ plainTextSummary: 'Willow — 2.5 lb' }} />);

    fireEvent.click(screen.getByRole('button', { name: /Copy Text/ }));
    expect(await screen.findByText('Could Not Copy Summary')).toBeTruthy();
    expect(screen.getByRole('alert').textContent).toContain(
      'Clipboard access is blocked or unavailable'
    );
  });

  it('blocks print safely on both a throwing browser and a refusing native shell', async () => {
    vi.spyOn(window, 'print').mockImplementation(() => {
      throw new Error('print blocked');
    });
    render(<ModalHarness />);

    fireEvent.click(screen.getByRole('button', { name: 'Print' }));
    expect((await screen.findByRole('status')).textContent).toContain(
      'blocked the print dialog'
    );
    expect(document.querySelector('#workspace-print-stage')).toBeNull();

    cleanup();
    mocks.state.shellType = 'android-webview';
    mocks.state.nativeBridge = true;
    mocks.state.printDispatched = false;
    render(<ModalHarness />);

    fireEvent.click(screen.getByRole('button', { name: 'Print' }));
    expect((await screen.findByRole('status')).textContent).toContain(
      'Native print could not be started'
    );
    expect(mocks.printDocument).toHaveBeenCalledWith(
      expect.objectContaining({ title: expect.any(String) })
    );
  });
});

function batchModuleOn(id: string, defaultOn = false): boolean {
  return !HIDDEN_MODULES.has(id) && (FORCED_MODULES.has(id) || defaultOn);
}

function renderBatchPanel() {
  return render(
    <BatchPrintPanel
      batchAnimalCount={1}
      batchPageCount={1}
      batchPhotoHydrating={false}
      batchPrintOptions={DEFAULT_BATCH}
      onChangeBatchPrintOptions={vi.fn()}
      cageCardsEnabled={batchModuleOn('cage-cards')}
      qrCodesEnabled={batchModuleOn('qr-codes')}
    />
  );
}

describe('BatchPrintPanel module gates', () => {
  it('drops the cage-card layout with cage-cards', () => {
    HIDDEN_MODULES.add('cage-cards');
    try {
      renderBatchPanel();
      expect(screen.queryByRole('button', { name: 'Cage Cards (8-Up)' })).toBeNull();
      expect(screen.getByRole('button', { name: 'Stacked Pedigrees' })).toBeTruthy();
    } finally {
      HIDDEN_MODULES.delete('cage-cards');
      cleanup();
    }
  });

  it('drops the QR toggle with qr-codes, keeping the cage-card layout', () => {
    HIDDEN_MODULES.add('qr-codes');
    try {
      renderBatchPanel();
      expect(screen.getByRole('button', { name: 'Cage Cards (8-Up)' })).toBeTruthy();
      expect(screen.queryByLabelText('QR Profile Codes')).toBeNull();
    } finally {
      HIDDEN_MODULES.delete('qr-codes');
    }
  });

  it('opens the QR sheet with cage-cards hidden, with no QR toggle to turn it off', () => {
    FORCED_MODULES.delete('cage-cards');
    FORCED_MODULES.add('qr-codes');
    try {
      render(
        <BatchPrintPanel
          batchAnimalCount={2}
          batchPageCount={1}
          batchPhotoHydrating={false}
          batchPrintOptions={{ ...DEFAULT_BATCH, layout: 'qr_cards', includeQrCodes: true }}
          onChangeBatchPrintOptions={vi.fn()}
          cageCardsEnabled={batchModuleOn('cage-cards')}
          qrCodesEnabled={batchModuleOn('qr-codes')}
        />
      );
      const qrSheet = screen.getByRole('button', { name: 'QR Cards (8-Up)' });
      expect(qrSheet.getAttribute('aria-pressed')).toBe('true');
      expect(screen.queryByRole('button', { name: 'Cage Cards (8-Up)' })).toBeNull();
      expect(screen.queryByLabelText('QR Profile Codes')).toBeNull();
    } finally {
      FORCED_MODULES.delete('qr-codes');
      FORCED_MODULES.add('cage-cards');
      cleanup();
    }
  });
});

describe('PrintPreviewModal — pedigree style disclosure', () => {
  const originalMatchMedia = window.matchMedia;

  const stubWidth = (isDesktop: boolean) => {
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      value: (query: string) => ({
        matches: isDesktop,
        media: query,
        onchange: null,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
        addListener: () => undefined,
        removeListener: () => undefined,
        dispatchEvent: () => false,
      }),
    });
  };

  afterEach(() => {
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      value: originalMatchMedia,
    });
  });

  it('starts collapsed at phone width and opens every control from the summary row', () => {
    stubWidth(false);
    render(<ModalHarness initialPedigree={{ orientation: 'landscape', showWeights: true }} />);

    const toggle = screen.getByRole('button', { name: /Style/ });
    // A hidden region is out of the a11y tree, so resolve it by the id the button controls.
    const region = document.getElementById(toggle.getAttribute('aria-controls')!) as HTMLElement;
    expect(region.getAttribute('aria-label')).toBe('Pedigree print style options');
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(region.hidden).toBe(true);
    expect(screen.queryByRole('group', { name: 'Page orientation' })).toBeNull();
    // The summary states the live format, orientation, layout and active preset.
    expect(toggle.textContent).toContain('Formal Certificate');
    expect(toggle.textContent).toContain('Landscape');
    const defaultLayout = PEDIGREE_LAYOUT_PRESETS.find((l) => l.id === 'classic_standard');
    if (defaultLayout) expect(toggle.textContent).toContain(defaultLayout.label);
    const defaultPreset = PEDIGREE_QUICK_STYLE_PRESETS.find(
      (qp) =>
        qp.colorPreset === 'classic_sage' &&
        qp.borderStyle === 'classic_rule' &&
        qp.layoutPreset === 'classic_standard'
    );
    expect(toggle.textContent).toContain(defaultPreset ? defaultPreset.label : 'Custom Style');

    fireEvent.click(toggle);
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(region.hidden).toBe(false);
    const toolbar = pedigreeToolbar();
    fireEvent.click(within(toolbar).getByRole('button', { name: /Portrait/ }));
    expect(
      within(toolbar).getByRole('button', { name: /Portrait/ }).getAttribute('aria-pressed')
    ).toBe('true');
    expect(toggle.textContent).toContain('Portrait');
  });

  it('starts open at desktop width and closes from the same summary row', () => {
    stubWidth(true);
    render(<ModalHarness initialPedigree={{}} />);

    const toggle = screen.getByRole('button', { name: /Style/ });
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(within(pedigreeToolbar()).getByLabelText('Pedigree layout preset')).toBeTruthy();

    fireEvent.click(toggle);
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(
      (document.getElementById(toggle.getAttribute('aria-controls')!) as HTMLElement).hidden
    ).toBe(true);
  });
});

describe('PrintPreviewModal — summary copy rejection', () => {
  it('reports a clipboard error instead of confirming the copy', async () => {
    mocks.copyTextWithFallback.mockRejectedValue(new Error('Clipboard permission denied'));
    render(<ModalHarness modalProps={{ plainTextSummary: 'Willow — 2.5 lb' }} />);

    fireEvent.click(screen.getByRole('button', { name: /Copy Text/ }));

    expect(await screen.findByText('Could Not Copy Summary')).toBeTruthy();
    const alert = screen.getByRole('alert');
    expect(alert.textContent).toContain('Clipboard permission denied');
    expect(alert.textContent).toContain('Use Save HTML File or Print instead.');
    expect(screen.queryByText('Copied Summary')).toBeNull();
    expect(logDiagnosticEvent).toHaveBeenCalledWith(
      expect.objectContaining({
        level: 'warn',
        message: 'Could not copy print preview summary: Clipboard permission denied',
      })
    );
  });
});
