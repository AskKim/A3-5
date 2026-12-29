// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Tier A render coverage for the print preview modal's remaining paths: the share sheet, the
 * zoom label and the pinch/wheel gestures, the iframe fit pass, the printable stage the browser
 * actually prints (with its sanitising and its blocked-print fallbacks), the binder/batch toggles
 * nobody had clicked yet, and the copy-summary failure that has to reach diagnostics.
 */

import fs from 'node:fs';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { ComponentProps, useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { IPlatformBridge, PlatformCapabilities, PlatformShellType } from '@engine/bridge/index';
import type { BinderOptions } from '../../domain/binder';
import type { BatchPrintOptions } from '../../domain/batchPrint';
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
import { PrintPreviewModal, SHARE_ANSWER_TIMEOUT_MS } from '../PrintPreviewModal';
import {
  clearSandboxModuleOverrides,
  resetSandboxModuleOverridesCache,
  setSandboxModuleOverride,
} from '../../app/moduleHiderIds';

// `pedigree-cards` (share card & breeder showcase) is off in the shipped build, so this suite forces
// it back on to drive the format button it owns.
const { FORCED_MODULES } = vi.hoisted(() => ({ FORCED_MODULES: new Set<string>(['pedigree-cards']) }));

vi.mock('@engine/primitives/appConfig', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@engine/primitives/appConfig')>();
  return {
    ...actual,
    isModuleEnabled: (config: Parameters<typeof actual.isModuleEnabled>[0], id: string) =>
      FORCED_MODULES.has(id) || actual.isModuleEnabled(config, id),
  };
});

const BASE_HTML =
  '<html><head><title>Willow Docs</title><style>@page { size: letter landscape; } #workspace-print-stage h1 { color: #234; }</style></head><body><h1>Willow</h1></body></html>';

const UNSAFE_HTML =
  '<html><head><title>Willow Docs</title><meta name="workspace-preserve-accent-ink" content="true" /><style>@page { size: A4 portrait; }</style></head><body><h1>Willow</h1><script>window.evil = 1;</script><iframe src="https://example.test"></iframe><a href="javascript:alert(1)" onclick="window.evil = 2">open</a></body></html>';

const LOGO_URL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg==';

type ShareTextFileParams = Parameters<
  (typeof import('@utils/webFileActions'))['shareTextFileOrDownload']
>[0];

const mocks = vi.hoisted(() => {
  const state: { shellType: PlatformShellType; nativeBridge: boolean; printDispatched: boolean } = {
    shellType: 'web-browser',
    nativeBridge: false,
    printDispatched: true,
  };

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
    shareTextFileOrDownload: vi.fn(
      async (_params?: ShareTextFileParams): Promise<{ ok: boolean }> => ({ ok: true })
    ),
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
    id: 'toast-modes',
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
  htmlContent?: string;
  initialPedigree?: PedigreePrintOptions;
  initialBinder?: BinderOptions;
  initialBatch?: BatchPrintOptions;
  modalProps?: Partial<ModalProps>;
  extraToolbarContent?: ModalProps['extraToolbarContent'];
}

function ModalHarness({
  htmlContent = BASE_HTML,
  initialPedigree = { showBreederFooter: true },
  initialBinder = DEFAULT_BINDER,
  initialBatch = DEFAULT_BATCH,
  modalProps,
  extraToolbarContent,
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
      htmlContent={htmlContent}
      onClose={vi.fn()}
      extraToolbarContent={extraToolbarContent}
      {...modalProps}
      pedigreePrintOptions={pedigree}
      onChangePedigreePrintOptions={setPedigree}
      pedigreeDocMode={docMode}
      onChangePedigreeDocMode={setDocMode}
      binderPrintOptions={binder}
      onChangeBinderPrintOptions={setBinder}
      batchPrintOptions={batch}
      onChangeBatchPrintOptions={setBatch}
    />
  );
}

const iframe = () => document.querySelector('iframe') as HTMLIFrameElement;
const viewport = () => iframe().parentElement?.parentElement as HTMLElement;
const sizer = () => iframe().parentElement as HTMLElement;

function deferred<T>() {
  let resolve: (value: T) => void = () => undefined;
  let reject: (reason?: unknown) => void = () => undefined;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function touchEvent(type: string, points: Array<[number, number]>) {
  const event = new Event(type, { bubbles: true, cancelable: true });
  const touches = points.map(([clientX, clientY], index) => ({
    identifier: index,
    clientX,
    clientY,
    target: document.body,
  }));
  Object.defineProperty(event, 'touches', { value: touches });
  return event;
}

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
  // jsdom has no window.focus(); the print path calls it before window.print().
  vi.spyOn(window, 'focus').mockImplementation(() => undefined);
});

afterEach(() => {
  cleanup();
  clearSandboxModuleOverrides();
  resetSandboxModuleOverridesCache();
  resetDiagnosticsPort();
  resetImageOptimizerPort();
  Object.defineProperty(navigator, 'share', { value: undefined, configurable: true });
  Object.defineProperty(navigator, 'canShare', { value: undefined, configurable: true });
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('PrintPreviewModal share sheet', () => {
  it('shares the document when the shell can, and says it is sharing meanwhile', async () => {
    mocks.canShareHtmlDocument.mockReturnValue(true);
    const share = deferred<{ ok: boolean }>();
    mocks.shareTextFileOrDownload.mockReturnValue(share.promise);
    render(<ModalHarness />);

    const shareButton = screen.getByRole('button', { name: 'Share HTML File' });
    expect((shareButton as HTMLButtonElement).disabled).toBe(false);
    fireEvent.click(shareButton);

    expect(await screen.findByRole('button', { name: 'Sharing...' })).toBeTruthy();
    expect(mocks.shareTextFileOrDownload).toHaveBeenCalledWith({
      filename: 'willow.htm',
      content: BASE_HTML,
      mimeType: 'text/html',
      title: 'Pedigree Preview',
      onFallbackDownload: expect.any(Function),
    });

    await act(async () => {
      share.resolve({ ok: true });
    });
    expect(await screen.findByRole('button', { name: 'Share HTML File' })).toBeTruthy();
  });

  it('says why the page downloaded when it is too large to share', async () => {
    mocks.canShareHtmlDocument.mockReturnValue(true);
    mocks.shareTextFileOrDownload.mockImplementationOnce(async (params) => {
      params?.onFallbackDownload?.('too_large');
      return { ok: true };
    });
    render(<ModalHarness />);

    fireEvent.click(screen.getByRole('button', { name: 'Share HTML File' }));

    const status = await screen.findByRole('status');
    expect(status.textContent).toContain('"willow.htm" is larger than 50 MB');
    expect(status.textContent).toContain('downloaded instead of sharing');
    expect(screen.getByRole('button', { name: 'Share HTML File' })).toBeTruthy();
  });

  // F10-2, as a keeper walks it: the browser offers a share sheet, `navigator.share()` never settles,
  // and the dialog used to keep `Sharing...` and both downloads shut for ever. A share attempt must
  // end after the answer wait — succeeded, failed or never answered — and hand the buttons back
  // with a sentence in plain words.
  it('gives the share button and both downloads back when the share never answers', async () => {
    // Only the timer that ends the attempt is faked: the pinch tests below need the real animation
    // frame, and a fake one left the frame queue unflushed for them.
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    mocks.canShareHtmlDocument.mockReturnValue(true);
    const share = deferred<{ ok: boolean }>();
    mocks.shareTextFileOrDownload.mockReturnValue(share.promise);
    render(<ModalHarness modalProps={{ onDownloadPdf: vi.fn(async () => undefined) }} />);

    fireEvent.click(screen.getByRole('button', { name: 'Share HTML File' }));
    await act(async () => undefined);

    expect(screen.getByRole('button', { name: 'Sharing...' })).toBeTruthy();
    expect(
      (screen.getByRole('button', { name: 'Save HTML File' }) as HTMLButtonElement).disabled
    ).toBe(true);
    expect(
      (screen.getByRole('button', { name: 'Save PDF' }) as HTMLButtonElement).disabled
    ).toBe(true);

    // The share promise is still pending here: nothing the keeper did made it settle.
    await act(async () => {
      vi.advanceTimersByTime(SHARE_ANSWER_TIMEOUT_MS + 1_000);
    });

    expect(screen.getByRole('button', { name: 'Share HTML File' })).toBeTruthy();
    expect(
      (screen.getByRole('button', { name: 'Save HTML File' }) as HTMLButtonElement).disabled
    ).toBe(false);
    expect(
      (screen.getByRole('button', { name: 'Save PDF' }) as HTMLButtonElement).disabled
    ).toBe(false);

    const alert = screen.getByRole('alert');
    expect(alert.textContent).toContain('Could Not Share This Page');
    expect(alert.textContent).toContain('willow.htm');
    expect(alert.textContent).toContain('Try Save HTML File or Print');
    expect(alert.textContent).not.toContain('did not answer');
  });

  it('SHARE-TIMEOUT-1 keeps a share that answers after more than 20 seconds as a success', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    mocks.canShareHtmlDocument.mockReturnValue(true);
    const share = deferred<{ ok: boolean }>();
    mocks.shareTextFileOrDownload.mockReturnValue(share.promise);
    render(<ModalHarness modalProps={{ onDownloadPdf: vi.fn(async () => undefined) }} />);

    fireEvent.click(screen.getByRole('button', { name: 'Share HTML File' }));
    await act(async () => undefined);

    // The keeper takes more than 20 seconds to choose an app: that is not a failure.
    await act(async () => {
      vi.advanceTimersByTime(30_000);
    });
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getByRole('button', { name: 'Sharing...' })).toBeTruthy();

    await act(async () => {
      share.resolve({ ok: true });
      await Promise.resolve();
    });

    expect(screen.getByRole('button', { name: 'Share HTML File' })).toBeTruthy();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('SHARE-TIMEOUT-1 says the page was not shared with a way forward when the share never answers', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    mocks.canShareHtmlDocument.mockReturnValue(true);
    const share = deferred<{ ok: boolean }>();
    mocks.shareTextFileOrDownload.mockReturnValue(share.promise);
    render(<ModalHarness modalProps={{ onDownloadPdf: vi.fn(async () => undefined) }} />);

    fireEvent.click(screen.getByRole('button', { name: 'Share HTML File' }));
    await act(async () => undefined);

    await act(async () => {
      vi.advanceTimersByTime(SHARE_ANSWER_TIMEOUT_MS + 1_000);
    });

    const alert = screen.getByRole('alert');
    expect(alert.textContent).toContain('Could Not Share This Page');
    expect(alert.textContent).toContain('willow.htm');
    expect(alert.textContent).toMatch(/was not shared/i);
    expect(alert.textContent).not.toContain('did not answer');
    expect(alert.textContent).toContain('Try Save HTML File or Print');
    expect(alert.textContent).not.toMatch(/was shared successfully|sharing succeeded/i);
    expect(screen.getByRole('button', { name: 'Share HTML File' })).toBeTruthy();
  });

  it('reports a refused share with the file name and a way forward', async () => {
    mocks.canShareHtmlDocument.mockReturnValue(true);
    mocks.shareTextFileOrDownload.mockRejectedValueOnce(new Error('share sheet unavailable'));
    render(<ModalHarness />);

    fireEvent.click(screen.getByRole('button', { name: 'Share HTML File' }));

    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('Could Not Share This Page');
    expect(alert.textContent).toContain('"willow.htm" was not shared');
    expect(alert.textContent).not.toContain('share sheet unavailable');
    expect(alert.textContent).toContain('Try Save HTML File or Print');
    expect(logDiagnosticEvent).toHaveBeenCalledWith(
      expect.objectContaining({ level: 'error', details: { action: 'share', filename: 'willow.htm' } })
    );

    fireEvent.click(screen.getByRole('button', { name: 'Dismiss file export error' }));
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('SHARE-TIMEOUT-1 saves the page and says so when the share sheet cannot be used', async () => {
    render(<ModalHarness />);

    const shareButton = screen.getByRole('button', { name: 'Share HTML File' }) as HTMLButtonElement;
    expect(shareButton.disabled).toBe(false);
    expect(shareButton.getAttribute('title')).toContain('Native file sharing is unavailable');

    fireEvent.click(shareButton);

    await waitFor(() =>
      expect(mocks.downloadTextFile).toHaveBeenCalledWith('willow.htm', BASE_HTML, 'text/html')
    );
    const status = await screen.findByRole('status');
    expect(status.textContent).toContain('saved');
    expect(status.textContent).toContain('share sheet');
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('SHARE-TIMEOUT-1 says one short line when the share path falls back to saving', async () => {
    mocks.canShareHtmlDocument.mockReturnValue(true);
    mocks.shareTextFileOrDownload.mockImplementationOnce(async (params) => {
      params?.onFallbackDownload?.('unavailable');
      return { ok: true };
    });
    render(<ModalHarness />);

    fireEvent.click(screen.getByRole('button', { name: 'Share HTML File' }));

    const status = await screen.findByRole('status');
    expect(status.textContent).toContain('was not shared, so it was saved instead');
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getByRole('button', { name: 'Share HTML File' })).toBeTruthy();
  });

  // Android Chrome can answer false to navigator.canShare({ files }) for an .htm file yet still
  // open its share sheet. The share attempt must run anyway; if it is refused, the page is saved
  // and the keeper sees one clear line saying it was not shared (SHARE-ANDROID-1).
  it('SHARE-ANDROID-1 calls navigator.share when canShare says false, then saves and says so', async () => {
    const share = vi.fn(async (..._args: unknown[]) => {
      throw new Error('share sheet refused');
    });
    Object.defineProperty(navigator, 'share', { value: share, configurable: true });
    Object.defineProperty(navigator, 'canShare', { value: vi.fn(() => false), configurable: true });
    const anchorClick = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => undefined);
    const originalCreate = Object.getOwnPropertyDescriptor(URL, 'createObjectURL');
    const originalRevoke = Object.getOwnPropertyDescriptor(URL, 'revokeObjectURL');
    Object.defineProperty(URL, 'createObjectURL', {
      value: vi.fn(() => 'blob:mock-url'),
      configurable: true,
    });
    Object.defineProperty(URL, 'revokeObjectURL', { value: vi.fn(), configurable: true });
    try {
      const actual = await vi.importActual<typeof import('@utils/webFileActions')>(
        '@utils/webFileActions'
      );
      mocks.canShareHtmlDocument.mockReturnValue(true);
      mocks.shareTextFileOrDownload.mockImplementationOnce(async (params) => {
        await actual.shareTextFileOrDownload(params!);
        return { ok: true };
      });
      render(<ModalHarness />);

      fireEvent.click(screen.getByRole('button', { name: 'Share HTML File' }));

      const status = await screen.findByRole('status');
      expect(share).toHaveBeenCalledTimes(1);
      const payload = share.mock.calls[0][0] as unknown as { files: File[] };
      expect(payload.files).toHaveLength(1);
      expect(payload.files[0].name).toBe('willow.htm');
      expect(payload.files[0].type).toContain('text/html');
      expect(anchorClick).toHaveBeenCalledTimes(1);
      expect(status.textContent).toContain(
        '"willow.htm" was not shared, so it was saved instead.'
      );
      expect(status.textContent).not.toMatch(/was shared|shared successfully/i);
    } finally {
      if (originalCreate) Object.defineProperty(URL, 'createObjectURL', originalCreate);
      else Reflect.deleteProperty(URL, 'createObjectURL');
      if (originalRevoke) Object.defineProperty(URL, 'revokeObjectURL', originalRevoke);
      else Reflect.deleteProperty(URL, 'revokeObjectURL');
    }
  });
});

describe('PrintPreviewModal file doors', () => {
  it('names one clear door for each action on the web page and the PDF', () => {
    render(<ModalHarness modalProps={{ onDownloadPdf: vi.fn(async () => undefined) }} />);
    const dialog = screen.getByRole('dialog', { name: 'Pedigree Preview' });
    const doorNames = [
      'Share .HTM',
      'Download .HTM',
      'Download .PDF',
      'Print / Save PDF',
      'Share HTML File',
      'Save HTML File',
      'Save PDF',
      'Print',
    ];
    const doors = within(dialog)
      .getAllByRole('button')
      .map((button) => (button.textContent ?? '').replace(/\s+/g, ' ').trim())
      .filter((name) => doorNames.includes(name));

    expect(doors).toEqual(['Share HTML File', 'Save HTML File', 'Save PDF', 'Print']);
    expect(screen.queryByRole('button', { name: 'Share .HTM' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Download .HTM' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Download .PDF' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Print / Save PDF' })).toBeNull();
  });
});

describe('PrintPreviewModal phone toolbar', () => {
  it('wraps the toolbar buttons on a phone so Save PDF and Print stay inside the screen', () => {
    render(<ModalHarness modalProps={{ onDownloadPdf: vi.fn(async () => undefined) }} />);

    const savePdf = screen.getByRole('button', { name: 'Save PDF' });
    const printButton = screen.getByRole('button', { name: 'Print' });
    const row = savePdf.parentElement as HTMLElement;
    expect(printButton.parentElement).toBe(row);

    const rowClasses = row.className.split(/\s+/);
    expect(rowClasses).toContain('flex-wrap');
    expect(rowClasses).not.toContain('sm:flex-nowrap');
    expect(rowClasses).not.toContain('w-max');

    const strip = row.parentElement as HTMLElement;
    const stripClasses = strip.className.split(/\s+/);
    expect(stripClasses).not.toContain('overflow-x-auto');
    expect(stripClasses).not.toContain('sm:overflow-x-auto');
  });

  it('NARROW-TASK-PREVIEW-CLOSE-1 keeps Close preview at least 38 px wide and 44 px tall inside a wrapping toolbar', () => {
    render(
      <div className="flex-wrap">
        <ModalHarness modalProps={{ onDownloadPdf: vi.fn(async () => undefined) }} />
      </div>
    );
    const dialog = screen.getByRole('dialog', { name: 'Pedigree Preview' });
    const close = within(dialog).getAllByLabelText('Close preview')[0];
    const classes = close.className.split(/\s+/);
    expect(classes).toContain('min-w-[38px]');
    expect(classes).toContain('min-h-[44px]');
    expect(classes).toContain('shrink-0');
  });

  it('NARROW-PREVIEW-TITLE-1 wraps a long preview title instead of clipping it', () => {
    const longTitle =
      'Breeding Certificate — Copper Creek Firestorm × Copper Creek Crimson Clover';
    render(
      <PrintPreviewModal
        title={longTitle}
        filename="breeding-cert.htm"
        htmlContent={BASE_HTML}
        onClose={vi.fn()}
      />
    );
    const heading = screen.getByRole('heading', { name: longTitle });
    const classes = heading.className.split(/\s+/);
    expect(classes).not.toContain('truncate');
    expect(classes).toContain('break-words');
  });

  it('wraps the primary-photo label and scrolls the panel at high zoom', () => {
    render(
      <PrintPreviewModal
        title="Pedigree Preview"
        filename="pedigree.htm"
        htmlContent={BASE_HTML}
        includePrimaryPhoto
        onToggleIncludePrimaryPhoto={vi.fn()}
        onClose={vi.fn()}
      />
    );
    const label = screen.getByLabelText('Include primary photo').closest('label');
    expect(label?.className).not.toContain('whitespace-nowrap');
    expect(label?.closest('.pp-tb')).not.toBeNull();
    const toolbar = document.querySelector('.pp-tb');
    expect(toolbar?.querySelector('h2')).not.toBeNull();
    expect(toolbar?.querySelector('.flex-wrap')).not.toBeNull();
    const panel = document.querySelector('.print-preview-panel');
    expect(panel?.className).toContain('overflow-auto');
    expect(panel?.className).not.toContain('overflow-hidden');
    const css = fs.readFileSync('src/index.css', 'utf8');
    expect(css).toMatch(/\.print-preview-panel label\s*\{[^}]*white-space:\s*normal/);
  });

  it('ZOOM-DIALOG-PRINT-1 lets the panel scroll both ways and keeps preview buttons 44 px wide', () => {
    render(<ModalHarness modalProps={{ onDownloadPdf: vi.fn(async () => undefined) }} />);
    const panel = document.querySelector('.print-preview-panel');
    expect(panel?.className).toContain('overflow-auto');
    expect(panel?.className).not.toContain('overflow-hidden');
    const css = fs.readFileSync('src/index.css', 'utf8');
    expect(css).toMatch(
      /\.print-preview-panel button,\s*\.print-preview-panel a\s*\{[^}]*min-width:\s*44px/
    );
  });
});

describe('PrintPreviewModal copy summary failures', () => {
  it('logs the clipboard error and tells the owner what to use instead', async () => {
    mocks.copyTextWithFallback.mockRejectedValueOnce(new Error('clipboard locked'));
    render(<ModalHarness modalProps={{ plainTextSummary: 'Willow — 2.5 lb' }} />);

    fireEvent.click(screen.getByRole('button', { name: /Copy Text/ }));

    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('Could Not Copy Summary');
    expect(alert.textContent).toContain('clipboard locked Use Save HTML File or Print');
    expect(logDiagnosticEvent).toHaveBeenCalledWith(
      expect.objectContaining({
        level: 'warn',
        message: 'Could not copy print preview summary: clipboard locked',
      })
    );
  });

  it('falls back to a plain denial sentence when the clipboard error is not an Error', async () => {
    mocks.copyTextWithFallback.mockRejectedValueOnce('denied');
    render(<ModalHarness modalProps={{ plainTextSummary: 'Willow — 2.5 lb' }} />);

    fireEvent.click(screen.getByRole('button', { name: /Copy Text/ }));

    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('Clipboard permission denied.');
  });
});

describe('PrintPreviewModal zoom frame', () => {
  it('fits the loaded document and shows the fitted zoom', () => {
    render(<ModalHarness />);

    fireEvent.load(iframe());

    // jsdom reports a zero-width viewport, so the floor width (240px) wins the fit calculation.
    expect(sizer().style.width).toBe('240px');
    expect(Number.parseInt(sizer().style.height, 10)).toBeGreaterThanOrEqual(640);
    expect(iframe().style.transform).toBe('scale(1)');
    expect(screen.getByRole('button', { name: '100%' })).toBeTruthy();
  });

  it('fits a wide document to the preview width by default', () => {
    render(<ModalHarness />);
    Object.defineProperty(viewport(), 'clientWidth', { configurable: true, value: 1000 });
    const doc = iframe().contentDocument as Document;
    Object.defineProperty(doc.documentElement, 'scrollWidth', { configurable: true, value: 2000 });
    Object.defineProperty(doc.body, 'scrollWidth', { configurable: true, value: 2000 });
    Object.defineProperty(doc.documentElement, 'scrollHeight', {
      configurable: true,
      value: 900,
    });

    fireEvent.load(iframe());

    expect(sizer().style.width).toBe('1000px');
    expect(iframe().style.transform).toBe('scale(0.5)');
    expect(screen.getByRole('button', { name: '50%' })).toBeTruthy();
  });

  it('scrolls the preview box when the wheel turns over the loaded document', () => {
    render(<ModalHarness />);
    fireEvent.load(iframe());
    const frame = viewport();
    frame.scrollTop = 0;

    const doc = iframe().contentDocument as Document;
    doc.dispatchEvent(new WheelEvent('wheel', { deltaY: 120, bubbles: true, cancelable: true }));

    expect(frame.scrollTop).toBe(120);
  });

  it('refits a wide document when the panel width changes until the keeper zooms', () => {
    class MockResizeObserver {
      static callback: ResizeObserverCallback | null = null;
      constructor(callback: ResizeObserverCallback) {
        MockResizeObserver.callback = callback;
      }
      observe() {}
      unobserve() {}
      disconnect() {}
    }
    vi.stubGlobal('ResizeObserver', MockResizeObserver);
    try {
      render(<ModalHarness />);
      const frame = viewport();
      Object.defineProperty(frame, 'clientWidth', { configurable: true, value: 1000 });
      const doc = iframe().contentDocument as Document;
      Object.defineProperty(doc.documentElement, 'scrollWidth', { configurable: true, value: 2000 });
      Object.defineProperty(doc.body, 'scrollWidth', { configurable: true, value: 2000 });
      fireEvent.load(iframe());
      expect(screen.getByRole('button', { name: '50%' })).toBeTruthy();

      Object.defineProperty(frame, 'clientWidth', { configurable: true, value: 500 });
      act(() => MockResizeObserver.callback?.([], {} as ResizeObserver));
      expect(screen.getByRole('button', { name: '25%' })).toBeTruthy();

      fireEvent.click(screen.getByRole('button', { name: 'Zoom in preview' }));
      expect(screen.getByRole('button', { name: '40%' })).toBeTruthy();
      act(() => MockResizeObserver.callback?.([], {} as ResizeObserver));
      expect(screen.getByRole('button', { name: '40%' })).toBeTruthy();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('pinches the preview wider and commits the new percentage when the fingers lift', async () => {
    render(<ModalHarness />);
    const frame = viewport();

    frame.dispatchEvent(touchEvent('touchstart', [[40, 40], [400, 40]]));
    frame.dispatchEvent(touchEvent('touchmove', [[0, 40], [440, 40]]));
    // The pinch frame is flushed on the next animation frame, so wait for the applied transform
    // itself instead of sleeping past it.
    await waitFor(() =>
      expect(Number(iframe().style.transform.replace(/[^0-9.]/g, ''))).toBeGreaterThan(1)
    );
    frame.dispatchEvent(touchEvent('touchend', [[20, 40]]));

    const zoom = Number(iframe().style.transform.replace(/[^0-9.]/g, ''));
    expect(zoom).toBeGreaterThan(1);
    // Lifting the fingers runs the modal's own commit; the label is the committed percentage.
    await waitFor(() =>
      expect(screen.getByRole('button', { name: `${Math.round(zoom * 100)}%` })).toBeTruthy()
    );
  });

  it('ignores a pinch that starts with the fingers already together', () => {
    render(<ModalHarness />);
    const frame = viewport();

    frame.dispatchEvent(touchEvent('touchstart', [[100, 100], [102, 100]]));
    frame.dispatchEvent(touchEvent('touchmove', [[100, 100], [300, 100]]));
    frame.dispatchEvent(touchEvent('touchend', []));

    expect(screen.getByRole('button', { name: '100%' })).toBeTruthy();
  });

  it('zooms with ctrl+wheel and ignores a plain wheel scroll', async () => {
    render(<ModalHarness />);
    const frame = viewport();

    frame.dispatchEvent(new WheelEvent('wheel', { deltaY: 120, clientX: 10, clientY: 10 }));
    expect(screen.getByRole('button', { name: '100%' })).toBeTruthy();

    frame.dispatchEvent(
      new WheelEvent('wheel', { ctrlKey: true, deltaY: -120, clientX: 10, clientY: 10 })
    );
    // The wheel commit is deferred behind the modal's own 120 ms timer; wait for the committed
    // percentage rather than sleeping past it.
    await waitFor(() => expect(screen.queryByRole('button', { name: '100%' })).toBeNull());

    expect(Number(iframe().style.transform.replace(/[^0-9.]/g, ''))).toBeGreaterThan(1);
  });

  it('toggles between the fitted zoom and 100% from the zoom readout', () => {
    render(<ModalHarness />);

    fireEvent.click(screen.getByRole('button', { name: '100%' }));
    expect(screen.getByRole('button', { name: '100%' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Zoom in preview' }));
    expect(screen.getByRole('button', { name: '115%' })).toBeTruthy();
  });
});

describe('PrintPreviewModal printed stage', () => {
  it('prints a sanitised copy, restores the title and removes the stage afterwards', () => {
    const print = vi
      .spyOn(window, 'print')
      .mockImplementation(() => window.dispatchEvent(new Event('beforeprint')));
    render(<ModalHarness htmlContent={UNSAFE_HTML} />);

    fireEvent.click(screen.getByRole('button', { name: 'Print' }));

    const stage = document.querySelector('#workspace-print-stage') as HTMLElement;
    expect(stage).not.toBeNull();
    expect(stage.getAttribute('data-preserve-accent-ink')).toBe('true');
    expect(stage.querySelector('script')).toBeNull();
    expect(stage.querySelector('iframe')).toBeNull();
    const link = stage.querySelector('a') as HTMLAnchorElement;
    expect(link.hasAttribute('onclick')).toBe(false);
    expect(link.hasAttribute('href')).toBe(false);
    expect(stage.textContent).toContain('Willow');
    expect(document.title).toBe('Willow Docs');
    expect(document.querySelector('#workspace-print-stage-style')?.textContent).toContain(
      '@media print'
    );

    window.dispatchEvent(new Event('afterprint'));

    expect(document.querySelector('#workspace-print-stage')).toBeNull();
    expect(document.querySelector('#workspace-print-stage-style')).toBeNull();
    expect(document.title).toBe('');
    expect(print).toHaveBeenCalledTimes(1);
  });

  it('desktop-tauri removes the print stage, style and title as soon as the print call returns', async () => {
    mocks.state.shellType = 'desktop-tauri';
    mocks.state.nativeBridge = true;
    const dispatched = deferred<boolean>();
    mocks.printDocument.mockReturnValueOnce(dispatched.promise);
    render(<ModalHarness />);

    fireEvent.click(screen.getByRole('button', { name: 'Print' }));

    expect(mocks.printDocument).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Willow Docs', orientation: 'landscape' })
    );
    expect(document.querySelector('#workspace-print-stage')).not.toBeNull();
    expect(document.title).toBe('Willow Docs');

    await act(async () => {
      dispatched.resolve(true);
    });

    expect(document.querySelector('#workspace-print-stage')).toBeNull();
    expect(document.querySelector('#workspace-print-stage-style')).toBeNull();
    expect(document.title).toBe('');
  });

  it('desktop-tauri removes the stage and reports a print window that could not open', async () => {
    mocks.state.shellType = 'desktop-tauri';
    mocks.state.nativeBridge = true;
    mocks.printDocument.mockResolvedValueOnce(false);
    render(<ModalHarness />);

    fireEvent.click(screen.getByRole('button', { name: 'Print' }));

    expect((await screen.findByRole('status')).textContent).toContain(
      'Native print could not be started'
    );
    expect(document.querySelector('#workspace-print-stage')).toBeNull();
    expect(document.querySelector('#workspace-print-stage-style')).toBeNull();
    expect(document.title).toBe('');
  });

  it('desktop-tauri removes the stage when the print call rejects', async () => {
    mocks.state.shellType = 'desktop-tauri';
    mocks.state.nativeBridge = true;
    mocks.printDocument.mockRejectedValueOnce(new Error('print window failed'));
    render(<ModalHarness />);

    fireEvent.click(screen.getByRole('button', { name: 'Print' }));

    expect((await screen.findByRole('status')).textContent).toContain(
      'Native print could not be started'
    );
    expect(document.querySelector('#workspace-print-stage')).toBeNull();
    expect(document.querySelector('#workspace-print-stage-style')).toBeNull();
    expect(document.title).toBe('');
  });

  it('keeps the stage mounted for a native print manager and reports a refusal', async () => {
    mocks.state.shellType = 'desktop-electron';
    mocks.state.nativeBridge = true;
    render(<ModalHarness />);

    fireEvent.click(screen.getByRole('button', { name: 'Print' }));

    expect(mocks.printDocument).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Willow Docs', orientation: 'landscape' })
    );
    expect(document.querySelector('#workspace-print-stage')).not.toBeNull();

    mocks.state.printDispatched = false;
    fireEvent.click(screen.getByRole('button', { name: 'Print' }));
    expect((await screen.findByRole('status')).textContent).toContain(
      'Native print could not be started'
    );
    await waitFor(() => expect(document.querySelector('#workspace-print-stage')).toBeNull());
  });

  it('reports a print dialog that never opened instead of leaving the stage behind', () => {
    vi.useFakeTimers();
    vi.spyOn(window, 'print').mockImplementation(() => undefined);
    render(<ModalHarness />);

    fireEvent.click(screen.getByRole('button', { name: 'Print' }));
    expect(document.querySelector('#workspace-print-stage')).not.toBeNull();

    act(() => {
      vi.advanceTimersByTime(500);
    });

    const status = screen.getByRole('status');
    expect(status.textContent).toContain('This embedded preview frame blocked the system print dialog');
    expect(document.querySelector('#workspace-print-stage')).toBeNull();

    fireEvent.click(screen.getAllByRole('button', { name: 'Dismiss print notice' })[0]);
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('clears a previous blocked notice before printing again', () => {
    vi.spyOn(window, 'print').mockImplementation(() => {
      throw new Error('blocked');
    });
    render(<ModalHarness />);

    fireEvent.click(screen.getByRole('button', { name: 'Print' }));
    expect(screen.getByRole('status').textContent).toContain('blocked the print dialog');

    fireEvent.click(screen.getByRole('button', { name: 'Print' }));
    expect(screen.getByRole('status').textContent).toContain('blocked the print dialog');
  });
});

describe('PrintPreviewModal remaining option rails', () => {
  it('returns a shareable card to the formal certificate and back to landscape', () => {
    render(<ModalHarness initialPedigree={{ orientation: 'portrait', showBreederFooter: true }} />);

    fireEvent.click(screen.getByRole('button', { name: 'Shareable Card (.HTML)' }));
    expect(screen.queryByRole('group', { name: 'Page orientation' })).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Formal Certificate' }));
    const orientation = screen.getByRole('group', { name: 'Page orientation' });
    fireEvent.click(within(orientation).getByRole('button', { name: /Landscape/ }));
    expect(
      within(orientation).getByRole('button', { name: /Landscape/ }).getAttribute('aria-pressed')
    ).toBe('true');
  });

  it('toggles the workspace logo and re-opens the picker from Change Logo', () => {
    const onUpdateBreederLogo = vi.fn();
    render(
      <ModalHarness
        initialPedigree={{ breederLogoDataUrl: LOGO_URL, showBreederLogo: true }}
        modalProps={{ onUpdateBreederLogo }}
      />
    );

    const showLogo = screen.getByLabelText('Show Farm Logo') as HTMLInputElement;
    fireEvent.click(showLogo);
    expect(showLogo.checked).toBe(false);
    fireEvent.click(showLogo);
    expect(showLogo.checked).toBe(true);

    const picker = screen.getByLabelText('Upload breeder logo for pedigree header');
    const pickerClick = vi.spyOn(picker as HTMLInputElement, 'click');
    fireEvent.click(screen.getByRole('button', { name: 'Change Logo' }));
    expect(pickerClick).toHaveBeenCalled();
  });

  it('uses the upload button in place of Change/Clear when no logo is set yet', () => {
    render(<ModalHarness modalProps={{ onUpdateBreederLogo: vi.fn() }} />);

    const upload = screen.getByRole('button', { name: 'Upload Farm Logo' });
    const picker = screen.getByLabelText('Upload breeder logo for pedigree header');
    const pickerClick = vi.spyOn(picker as HTMLInputElement, 'click');
    fireEvent.click(upload);
    expect(pickerClick).toHaveBeenCalled();
  });

  it('reports a logo the optimiser could not turn into a usable image', async () => {
    optimizeImageFile.mockResolvedValueOnce({ ...makeOptimizedLogo(new File(['x'], 'x.png')), thumbnailDataUrl: '', dataUrl: '' });
    render(<ModalHarness modalProps={{ onUpdateBreederLogo: vi.fn() }} />);

    fireEvent.change(screen.getByLabelText('Upload breeder logo for pedigree header'), {
      target: { files: [new File(['bad'], 'logo.png', { type: 'image/png' })] },
    });

    expect(await screen.findByText('Could Not Load Farm Logo')).toBeTruthy();
    expect(screen.getByRole('alert').textContent).toContain(
      'Choose a JPG or PNG logo image.'
    );
  });

  it('switches the binder back to colour and toggles every section switch', () => {
    setSandboxModuleOverride('binder', 'active');
    setSandboxModuleOverride('cages', 'active');
    render(<ModalHarness initialBinder={{ ...DEFAULT_BINDER, colorMode: 'ink_saver' }} />);

    const colorMode = screen.getByRole('button', { name: 'Farm Colors (White Paper)' });
    fireEvent.click(colorMode);
    expect(colorMode.getAttribute('aria-pressed')).toBe('true');

    const overview = screen.getByLabelText('Index, Schedule, Cages & Memo') as HTMLInputElement;
    fireEvent.click(overview);
    expect(overview.checked).toBe(false);

    const medical = screen.getByLabelText('Medical & Litters') as HTMLInputElement;
    fireEvent.click(medical);
    expect(medical.checked).toBe(false);

    const shows = screen.getByLabelText('Shows, Reg # & Relatives') as HTMLInputElement;
    fireEvent.click(shows);
    expect(shows.checked).toBe(false);
  });

  it('returns photo cards to the letter sheet and restores its cut guides', () => {
    render(
      <ModalHarness
        initialBatch={{
          ...DEFAULT_BATCH,
          layout: 'photo_cards_4x6',
          photoCardPaperMode: 'photo_4x6',
        }}
      />
    );
    const toolbar = screen.getByRole('group', { name: 'Batch print layout' }).parentElement
      ?.parentElement as HTMLElement;

    expect(within(toolbar).queryByLabelText('Cut Guides')).toBeNull();
    fireEvent.click(within(toolbar).getByRole('button', { name: '2-Up Letter Sheet' }));
    expect(within(toolbar).getByLabelText('Cut Guides')).toBeTruthy();
  });

  it('hides the scannable QR codes toggle on the cage cards sheet when qr-codes is hidden', () => {
    render(<ModalHarness />);
    const toolbar = screen.getByRole('group', { name: 'Batch print layout' }).parentElement
      ?.parentElement as HTMLElement;

    expect(within(toolbar).queryByLabelText('QR Profile Codes')).toBeNull();
  });

  it('adds the breeder footer note and genotypes to a mini pedigree sheet', () => {
    render(
      <ModalHarness
        initialBatch={{
          ...DEFAULT_BATCH,
          layout: 'mini_pedigree_4up',
          showBreederFooter: false,
        }}
      />
    );
    const toolbar = screen.getByRole('group', { name: 'Batch print layout' }).parentElement
      ?.parentElement as HTMLElement;

    const footer = within(toolbar).getByLabelText('Breeder Footer') as HTMLInputElement;
    expect(within(toolbar).queryByLabelText('Optional breeder website or contact footer line')).toBeNull();
    fireEvent.click(footer);
    expect(footer.checked).toBe(true);

    const contact = within(toolbar).getByLabelText(
      'Optional breeder website or contact footer line'
    ) as HTMLInputElement;
    fireEvent.change(contact, { target: { value: 'willow.example' } });
    expect(contact.value).toBe('willow.example');

    expect(
      within(toolbar).queryByLabelText('Include Coat Genotypes (Unverified · Under Dev)')
    ).toBeNull();
  });

  it('shows caller toolbar content, a header notice and the email entry link', () => {
    render(
      <ModalHarness
        extraToolbarContent={<span>Show entry #44</span>}
        modalProps={{
          headerNotice: <span>Draft preview</span>,
          mailtoUrl: 'mailto:judge@example.test?subject=Entry',
        }}
      />
    );

    expect(screen.getByText('Show entry #44')).toBeTruthy();
    expect(screen.getByText('Draft preview')).toBeTruthy();
    const email = screen.getByRole('link', { name: 'Email Entry' });
    expect(email.getAttribute('href')).toContain('mailto:judge@example.test');
  });
});

const ENTITY_HTML =
  '<html><head><title>Willow Docs</title></head><body><h1>Willow</h1><a href="&#106;avascript:alert(1)">open</a></body></html>';

describe('PrintPreviewModal guards and cleanup', () => {
  it('removes an entity-encoded javascript: link the string stripper cannot see', () => {
    vi.spyOn(window, 'print').mockImplementation(() =>
      window.dispatchEvent(new Event('beforeprint'))
    );
    render(<ModalHarness htmlContent={ENTITY_HTML} />);

    fireEvent.click(screen.getByRole('button', { name: 'Print' }));

    const stage = document.querySelector('#workspace-print-stage') as HTMLElement;
    const link = stage.querySelector('a') as HTMLAnchorElement;
    expect(link.hasAttribute('href')).toBe(false);
    expect(stage.textContent).toContain('open');
  });

  it('treats a repeated afterprint as harmless', () => {
    vi.spyOn(window, 'print').mockImplementation(() =>
      window.dispatchEvent(new Event('beforeprint'))
    );
    render(<ModalHarness />);

    fireEvent.click(screen.getByRole('button', { name: 'Print' }));
    window.dispatchEvent(new Event('afterprint'));
    window.dispatchEvent(new Event('afterprint'));

    expect(document.querySelector('#workspace-print-stage')).toBeNull();
    expect(document.title).toBe('');
  });

  it('unmounts after a print without leaving the stage or its timer behind', () => {
    vi.spyOn(window, 'print').mockImplementation(() =>
      window.dispatchEvent(new Event('beforeprint'))
    );
    const view = render(<ModalHarness />);

    fireEvent.click(screen.getByRole('button', { name: 'Print' }));
    expect(document.querySelector('#workspace-print-stage')).not.toBeNull();

    view.unmount();

    expect(document.querySelector('#workspace-print-stage')).toBeNull();
    expect(document.querySelector('#workspace-print-stage-style')).toBeNull();
  });

  it('unmounts while a wheel zoom is still settling', async () => {
    // The commit the unmount races is the modal's own 120 ms `setTimeout`, so fake that timer alone
    // and advance it after unmount, instead of sleeping 150 ms and hoping it had fired.
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    try {
      const view = render(<ModalHarness />);
      viewport().dispatchEvent(
        new WheelEvent('wheel', { ctrlKey: true, deltaY: -40, clientX: 5, clientY: 5 })
      );

      view.unmount();
      await act(async () => {
        vi.advanceTimersByTime(200);
      });

      expect(screen.queryByRole('button', { name: /%/ })).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it('zooms from a ctrl+wheel inside the preview document', async () => {
    render(<ModalHarness />);
    fireEvent.load(iframe());

    const doc = iframe().contentDocument as Document;
    doc.dispatchEvent(new WheelEvent('wheel', { ctrlKey: true, deltaY: -80, clientX: 8, clientY: 8 }));
    await waitFor(() => expect(screen.queryByRole('button', { name: '100%' })).toBeNull());

    const zoom = Number(iframe().style.transform.replace(/[^0-9.]/g, ''));
    expect(zoom).toBeGreaterThan(1);
    await waitFor(() =>
      expect(screen.getByRole('button', { name: `${Math.round(zoom * 100)}%` })).toBeTruthy()
    );
  });

  it('stops at the zoom ceiling instead of overshooting it', () => {
    render(<ModalHarness />);

    for (let i = 0; i < 11; i += 1) {
      fireEvent.click(screen.getByRole('button', { name: 'Zoom in preview' }));
    }
    expect(screen.getByRole('button', { name: '250%' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Zoom in preview' }));
    expect(screen.getByRole('button', { name: '250%' })).toBeTruthy();
  });

  it('zooms out from the toolbar', () => {
    render(<ModalHarness />);

    fireEvent.click(screen.getByRole('button', { name: 'Zoom out preview' }));
    expect(screen.getByRole('button', { name: '85%' })).toBeTruthy();
  });

  it('toggles the primary-photo and cage-card QR overrides', () => {
    const onToggleIncludePrimaryPhoto = vi.fn();
    const onToggleIncludeCageCardQr = vi.fn();
    render(
      <ModalHarness
        modalProps={{ includePrimaryPhoto: false, onToggleIncludePrimaryPhoto, includeCageCardQr: false, onToggleIncludeCageCardQr }}
      />
    );

    fireEvent.click(screen.getByLabelText('Include primary photo'));
    expect(onToggleIncludePrimaryPhoto).toHaveBeenCalledWith(true);

    fireEvent.click(screen.getByLabelText('QR Profile Code'));
    expect(onToggleIncludeCageCardQr).toHaveBeenCalledWith(true);
  });

  it('turns the cage-card cut guides off', () => {
    render(<ModalHarness />);
    const toolbar = screen.getByRole('group', { name: 'Batch print layout' }).parentElement
      ?.parentElement as HTMLElement;

    const cutGuides = within(toolbar).getByLabelText('Cut Guides') as HTMLInputElement;
    fireEvent.click(cutGuides);
    expect(cutGuides.checked).toBe(false);
  });

  it('dismisses the blocked-print notice from the wide-screen control', () => {
    vi.spyOn(window, 'print').mockImplementation(() => {
      throw new Error('blocked');
    });
    render(<ModalHarness />);

    fireEvent.click(screen.getByRole('button', { name: 'Print' }));
    const dismiss = screen.getAllByRole('button', { name: 'Dismiss print notice' });
    expect(dismiss.length).toBeGreaterThan(1);

    fireEvent.click(dismiss[1]);
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('ignores a second file action while one is still in flight', async () => {
    const download = deferred<void>();
    mocks.downloadTextFile.mockReturnValue(download.promise);
    render(<ModalHarness />);

    const button = screen.getByRole('button', { name: /Save HTML File/ });
    fireEvent.click(button);
    fireEvent.click(button);

    expect(mocks.downloadTextFile).toHaveBeenCalledTimes(1);

    await act(async () => {
      download.resolve(undefined);
    });
    expect(await screen.findByRole('button', { name: /Save HTML File/ })).toBeTruthy();
  });

  it('ignores a logo picker that was dismissed without a file', () => {
    render(<ModalHarness modalProps={{ onUpdateBreederLogo: vi.fn() }} />);

    fireEvent.change(screen.getByLabelText('Upload breeder logo for pedigree header'), {
      target: { files: [] },
    });

    expect(optimizeImageFile).not.toHaveBeenCalled();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('re-copies the summary and lets the confirmation expire', async () => {
    // The toolbar's confirmation lives in its own 1,800 ms `window.setTimeout`, so the test advances
    // that timer instead of sleeping through it: same assertion, no 1.9 s of wall clock. Only the
    // timeout pair is faked, so the modal's animation frames still run for real.
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    try {
      render(<ModalHarness modalProps={{ plainTextSummary: 'Willow — 2.5 lb' }} />);

      fireEvent.click(screen.getByRole('button', { name: /Copy Text/ }));
      await act(async () => {
        await vi.advanceTimersByTimeAsync(0);
      });
      expect(screen.getByRole('button', { name: 'Copied Summary' })).toBeTruthy();

      fireEvent.click(screen.getByRole('button', { name: 'Copied Summary' }));
      await act(async () => {
        await vi.advanceTimersByTimeAsync(0);
      });
      expect(mocks.copyTextWithFallback).toHaveBeenCalledTimes(2);

      await act(async () => {
        await vi.advanceTimersByTimeAsync(1800);
      });
      expect(screen.getByRole('button', { name: /Copy Text/ })).toBeTruthy();
    } finally {
      vi.useRealTimers();
    }
  });

  it('abandons a pinch released before its animation frame runs', () => {
    render(<ModalHarness />);
    const frame = viewport();

    frame.dispatchEvent(touchEvent('touchstart', [[40, 40], [400, 40]]));
    frame.dispatchEvent(touchEvent('touchmove', [[0, 40], [440, 40]]));
    frame.dispatchEvent(touchEvent('touchend', []));

    const zoom = Number(iframe().style.transform.replace(/[^0-9.]/g, ''));
    expect(zoom).toBeGreaterThan(1);
  });

  it('clears the pinch state for a one-finger touch', () => {
    render(<ModalHarness />);
    const frame = viewport();

    frame.dispatchEvent(touchEvent('touchstart', [[40, 40], [400, 40]]));
    frame.dispatchEvent(touchEvent('touchstart', [[40, 40]]));
    frame.dispatchEvent(touchEvent('touchmove', [[40, 40]]));

    expect(screen.getByRole('button', { name: '100%' })).toBeTruthy();
  });

  it('cancels a pinch that the browser interrupts', () => {
    render(<ModalHarness />);
    const frame = viewport();

    frame.dispatchEvent(touchEvent('touchstart', [[40, 40], [400, 40]]));
    frame.dispatchEvent(touchEvent('touchmove', [[0, 40], [440, 40]]));
    frame.dispatchEvent(touchEvent('touchcancel', []));

    const zoom = Number(iframe().style.transform.replace(/[^0-9.]/g, ''));
    expect(zoom).toBeGreaterThan(1);
  });
});
