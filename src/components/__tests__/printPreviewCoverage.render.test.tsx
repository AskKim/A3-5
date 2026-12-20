// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Backlog coverage for the print preview modal: the file-error fallbacks, the PDF warning host,
 * the iframe fit and re-load branches, print-stage scrubbing and the print timer cleanup paths.
 * The modal itself is never mocked; the switches sit at its outer edges (platform bridge, web
 * file actions, diagnostics/image ports and DOM objects).
 */

import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ComponentProps } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { IPlatformBridge, PlatformCapabilities, PlatformShellType } from '@engine/bridge';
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
import {
  requestPdfPrintConfirmation,
  resolvePdfPrintWarning,
} from '../../app/pdfPrintWarningStore';
import {
  PrintPreviewModal,
  formatPrintPreviewFileError,
  guardShareAttempt,
  runPrintPreviewFileAction,
} from '../PrintPreviewModal';

const LOGO_URL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg==';

const mocks = vi.hoisted(() => {
  const state: {
    shellType: PlatformShellType;
    nativeBridge: boolean;
    printDispatched: boolean;
    shareAvailable: boolean;
  } = {
    shellType: 'web-browser',
    nativeBridge: false,
    printDispatched: true,
    shareAvailable: false,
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
    canShareHtmlDocument: vi.fn(() => state.shareAvailable),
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

vi.mock('../../utils/webFileActions', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../utils/webFileActions')>();
  return {
    ...actual,
    canShareHtmlDocument: (filename: string, hasNativeBridge: boolean) =>
      mocks.canShareHtmlDocument() || actual.canShareHtmlDocument(filename, hasNativeBridge),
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
    id: 'toast-coverage',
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

type ModalProps = ComponentProps<typeof PrintPreviewModal>;

function renderModal(props: Partial<ModalProps> = {}) {
  return render(
    <PrintPreviewModal
      title="Pedigree Preview"
      filename="willow.htm"
      htmlContent="<h1>Willow</h1>"
      onClose={vi.fn()}
      {...props}
    />
  );
}

const iframe = () => document.querySelector('iframe') as HTMLIFrameElement;
const viewport = () => iframe().parentElement?.parentElement as HTMLElement;

function deferred<T>() {
  let resolve: (value: T) => void = () => undefined;
  let reject: (reason?: unknown) => void = () => undefined;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function addPrintFitMeta(
  doc: Document,
  values: {
    fit?: string;
    box?: string;
    sheet?: string;
    note?: string;
  }
): HTMLElement {
  for (const [name, content] of [
    ['workspace-print-fit', values.fit],
    ['workspace-print-box', values.box],
    ['workspace-print-sheet', values.sheet],
    ['workspace-print-fit-note', values.note],
  ] as const) {
    if (content === undefined) continue;
    const meta = doc.createElement('meta');
    meta.name = name;
    meta.content = content;
    doc.head.appendChild(meta);
  }
  const sheet = doc.createElement('div');
  sheet.className = 'pedigree-frame';
  sheet.innerHTML = '<h1>Willow</h1>';
  doc.body.appendChild(sheet);
  return sheet;
}

beforeEach(() => {
  mocks.state.shellType = 'web-browser';
  mocks.state.nativeBridge = false;
  mocks.state.printDispatched = true;
  mocks.state.shareAvailable = false;
  mocks.printDocument.mockClear();
  mocks.canShareHtmlDocument.mockClear();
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
  vi.spyOn(window, 'focus').mockImplementation(() => undefined);
});

afterEach(() => {
  resolvePdfPrintWarning(false);
  cleanup();
  resetDiagnosticsPort();
  resetImageOptimizerPort();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('PrintPreviewModal helper fallbacks', () => {
  it('uses a plain detail for a non-Error and the pdf default name for a blank file name', () => {
    const generic = formatPrintPreviewFileError('download', 'willow.htm', null);
    expect(generic.detail).toBe(
      'Could not download "willow.htm". Free device storage or try Save PDF.'
    );
    expect(generic.detail).not.toContain('An unexpected file export error occurred.');

    const pdf = formatPrintPreviewFileError('pdf', '   ', new Error('Canvas failed'));
    expect(pdf.detail).toBe(
      'Could not save "document.pdf" as a PDF. Try Print or Save HTML File.'
    );
    expect(pdf.detail).not.toContain('Canvas failed');
  });

  it('names a one-minute share wait in the singular', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const pending = new Promise<string>(() => undefined);
    const attempt = guardShareAttempt(pending, 60_000);
    const assertion = expect(attempt).rejects.toThrow('did not answer within 1 minute');
    vi.advanceTimersByTime(60_000);
    await assertion;
  });

  it('reports a file action error with no toast id when the toast port returns none', async () => {
    const emitNone = vi.fn((): AsyncErrorNotice | undefined => undefined);
    setDiagnosticsPort({
      ...browserDiagnosticsPort,
      logDiagnosticEvent: vi.fn(),
      isMemoryLikeError: vi.fn(() => false),
      emitAsyncErrorToast:
        emitNone as unknown as DiagnosticsPort['emitAsyncErrorToast'],
      dismissAsyncErrorToast: vi.fn(),
    });
    const onError = vi.fn();

    const ok = await runPrintPreviewFileAction({
      action: 'download',
      filename: 'willow.htm',
      task: async () => {
        throw new Error('disk full');
      },
      isMounted: () => true,
      onBeforeStart: () => undefined,
      onError,
      onFinish: () => undefined,
    });

    expect(ok).toBe(false);
    expect(onError).toHaveBeenCalledWith(expect.objectContaining({ action: 'download' }), null);
  });
});

describe('PrintPreviewModal PDF warning host', () => {
  it('shows the PDF print warning dialog while a warning is pending and clears it on answer', async () => {
    renderModal();
    let answer = Promise.resolve(false);

    await act(async () => {
      answer = requestPdfPrintConfirmation([
        {
          field: 'Subject name',
          value: 'Buck',
          characters: ['中'],
          kind: 'unsupported',
        },
      ]);
    });

    expect(screen.getByText('Some characters in this file cannot print')).toBeTruthy();

    await act(async () => {
      resolvePdfPrintWarning(false);
    });

    await expect(answer).resolves.toBe(false);
    expect(screen.queryByText('Some characters in this file cannot print')).toBeNull();
  });
});

describe('PrintPreviewModal iframe fit and reload arms', () => {
  it('ignores a resize before the first load, keeps equal fit, and stops fitting after a manual zoom', () => {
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

    renderModal();
    const frame = viewport();
    Object.defineProperty(frame, 'clientWidth', { configurable: true, value: 1000 });
    const doc = iframe().contentDocument as Document;
    Object.defineProperty(doc.documentElement, 'scrollWidth', {
      configurable: true,
      value: 2000,
    });
    Object.defineProperty(doc.body, 'scrollWidth', { configurable: true, value: 2000 });

    // Before the iframe has loaded, the resize callback returns early.
    act(() => MockResizeObserver.callback?.([], {} as ResizeObserver));
    expect(screen.getByRole('button', { name: '100%' })).toBeTruthy();

    fireEvent.load(iframe());
    expect(screen.getByRole('button', { name: '50%' })).toBeTruthy();

    // Same width computes the same fit zoom, so the previous value is kept.
    act(() => MockResizeObserver.callback?.([], {} as ResizeObserver));
    expect(screen.getByRole('button', { name: '50%' })).toBeTruthy();

    Object.defineProperty(frame, 'clientWidth', { configurable: true, value: 500 });
    act(() => MockResizeObserver.callback?.([], {} as ResizeObserver));
    expect(screen.getByRole('button', { name: '25%' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Zoom in preview' }));
    expect(screen.getByRole('button', { name: '40%' })).toBeTruthy();
    act(() => MockResizeObserver.callback?.([], {} as ResizeObserver));
    expect(screen.getByRole('button', { name: '40%' })).toBeTruthy();
  });

  it('handles a second load of the same content before and after a manual zoom', () => {
    renderModal();

    fireEvent.load(iframe());
    fireEvent.load(iframe());
    expect(screen.getByRole('button', { name: '100%' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Zoom in preview' }));
    expect(screen.getByRole('button', { name: '115%' })).toBeTruthy();

    fireEvent.load(iframe());
    expect(screen.getByRole('button', { name: '115%' })).toBeTruthy();
  });

  it('measures the fallback width when the box and sheet meta are empty', async () => {
    renderModal();
    const doc = iframe().contentDocument as Document;
    addPrintFitMeta(doc, { fit: 'one-page:3', box: '', sheet: '' });

    await act(async () => {
      fireEvent.load(iframe());
    });

    expect(screen.queryByText(/sheet prints at/)).toBeNull();
  });

  it('reports a small but readable fit with no depth and with a custom fit note', async () => {
    renderModal();
    let doc = iframe().contentDocument as Document;
    let sheet = addPrintFitMeta(doc, {
      fit: 'one-page:0',
      box: '760x980',
      sheet: '760',
    });
    Object.defineProperty(sheet, 'getBoundingClientRect', {
      configurable: true,
      value: () => ({ width: 760, height: 1200, top: 0, left: 0, right: 760, bottom: 1200 }),
    });

    await act(async () => {
      fireEvent.load(iframe());
    });

    expect(await screen.findByText(/This sheet prints at \d+% to fit on one page/)).toBeTruthy();
    expect(screen.getByText(/The writing lines are small/)).toBeTruthy();

    cleanup();
    renderModal();
    doc = iframe().contentDocument as Document;
    sheet = addPrintFitMeta(doc, {
      fit: 'one-page:3',
      box: '760x980',
      sheet: '760',
      note: 'Custom fit note',
    });
    Object.defineProperty(sheet, 'getBoundingClientRect', {
      configurable: true,
      value: () => ({ width: 760, height: 1960, top: 0, left: 0, right: 760, bottom: 1960 }),
    });

    await act(async () => {
      fireEvent.load(iframe());
    });

    expect(await screen.findByText('Custom fit note')).toBeTruthy();
  });

  it('prints a fitted document whose sheet was removed after the load pass', async () => {
    vi.spyOn(window, 'print').mockImplementation(() => {
      window.dispatchEvent(new Event('beforeprint'));
    });
    renderModal();
    const doc = iframe().contentDocument as Document;
    const sheet = addPrintFitMeta(doc, {
      fit: 'one-page:3',
      box: '760x980',
      sheet: '760',
    });
    Object.defineProperty(sheet, 'getBoundingClientRect', {
      configurable: true,
      value: () => ({ width: 760, height: 1960, top: 0, left: 0, right: 760, bottom: 1960 }),
    });

    await act(async () => {
      fireEvent.load(iframe());
    });
    await waitFor(() =>
      expect(screen.getByText(/At 3 generations this sheet prints/)).toBeTruthy()
    );

    sheet.remove();
    fireEvent.click(screen.getByRole('button', { name: 'Print' }));

    expect(document.querySelector('#workspace-print-stage')).not.toBeNull();
    expect(document.querySelector('#workspace-print-stage .pedigree-frame')).toBeNull();
    window.dispatchEvent(new Event('afterprint'));
  });

  it('uses the fallback width when the host has no getComputedStyle', async () => {
    const original = window.getComputedStyle;
    renderModal();
    Object.defineProperty(window, 'getComputedStyle', {
      configurable: true,
      value: undefined,
    });
    let error: unknown = null;
    try {
      await act(async () => {
        fireEvent.load(iframe());
      });
    } catch (caught) {
      error = caught;
    } finally {
      Object.defineProperty(window, 'getComputedStyle', {
        configurable: true,
        value: original,
      });
    }
    expect(error).toBeNull();
    expect(screen.getByRole('button', { name: '100%' })).toBeTruthy();
  });

  it('returns early on a load when the iframe has no content document and falls back on print', async () => {
    vi.spyOn(window, 'print').mockImplementation(() => {
      window.dispatchEvent(new Event('beforeprint'));
    });
    renderModal({ htmlContent: '<html><body><h1>Fallback</h1></body></html>' });
    Object.defineProperty(iframe(), 'contentDocument', {
      configurable: true,
      value: null,
    });

    fireEvent.load(iframe());
    fireEvent.click(screen.getByRole('button', { name: 'Print' }));

    const stage = document.querySelector('#workspace-print-stage') as HTMLElement;
    expect(stage.textContent).toContain('Fallback');
    window.dispatchEvent(new Event('afterprint'));
  });
});

describe('PrintPreviewModal print stage and timers', () => {
  it('scrubs an entity-encoded script URL from the printed stage', () => {
    vi.spyOn(window, 'print').mockImplementation(() => {
      window.dispatchEvent(new Event('beforeprint'));
    });
    renderModal({
      htmlContent:
        '<html><head><title>Willow</title></head><body><h1>Willow</h1><a href="java&#9;script:alert(1)">open</a></body></html>',
    });

    fireEvent.click(screen.getByRole('button', { name: 'Print' }));

    const stage = document.querySelector('#workspace-print-stage') as HTMLElement;
    const link = stage.querySelector('a') as HTMLAnchorElement;
    expect(link.hasAttribute('href')).toBe(false);
    window.dispatchEvent(new Event('afterprint'));
  });

  it('uses the stylesheet rules when the source document exposes them and falls back to raw style text', () => {
    const print = vi
      .spyOn(window, 'print')
      .mockImplementation(() => window.dispatchEvent(new Event('beforeprint')));
    renderModal({ htmlContent: '<html><body><h1>Willow</h1></body></html>' });

    const doc = iframe().contentDocument as Document;
    const style = doc.createElement('style');
    style.textContent = '#workspace-print-stage h1 { color: #234; }';
    doc.head.appendChild(style);

    fireEvent.click(screen.getByRole('button', { name: 'Print' }));
    const stageStyle = document.querySelector('#workspace-print-stage-style') as HTMLElement;
    expect(stageStyle.textContent).toContain('#workspace-print-stage h1');
    window.dispatchEvent(new Event('afterprint'));

    cleanup();
    renderModal({
      htmlContent: '<html><head><style></style></head><body><h1>Willow</h1></body></html>',
    });
    fireEvent.click(screen.getByRole('button', { name: 'Print' }));
    expect(document.querySelector('#workspace-print-stage')).not.toBeNull();
    window.dispatchEvent(new Event('afterprint'));
    expect(print).toHaveBeenCalledTimes(2);
  });

  it('prints the empty title fallback without setting the document title', () => {
    vi.spyOn(window, 'print').mockImplementation(() => {
      window.dispatchEvent(new Event('beforeprint'));
    });
    document.title = 'Original';
    renderModal({ title: '', htmlContent: '' });

    fireEvent.click(screen.getByRole('button', { name: 'Print' }));
    expect(document.title).toBe('Original');
    window.dispatchEvent(new Event('afterprint'));
    expect(document.title).toBe('Original');
  });

  it('clears a pending print fallback timer on a repeat print and on beforeprint', () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    vi.spyOn(window, 'print').mockImplementation(() => undefined);
    renderModal();

    fireEvent.click(screen.getByRole('button', { name: 'Print' }));
    fireEvent.click(screen.getByRole('button', { name: 'Print' }));
    window.dispatchEvent(new Event('beforeprint'));
    act(() => {
      vi.advanceTimersByTime(600);
    });

    expect(screen.queryByRole('status')).toBeNull();
    window.dispatchEvent(new Event('afterprint'));
  });

  it('clears a pending wheel zoom commit when another wheel zoom arrives', () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    renderModal();
    const frame = viewport();

    frame.dispatchEvent(
      new WheelEvent('wheel', { ctrlKey: true, deltaY: -40, clientX: 10, clientY: 10 })
    );
    frame.dispatchEvent(
      new WheelEvent('wheel', { ctrlKey: true, deltaY: -40, clientX: 10, clientY: 10 })
    );
    act(() => {
      vi.advanceTimersByTime(130);
    });

    expect(screen.queryByRole('button', { name: '100%' })).toBeNull();
  });

  it('ignores a late native print refusal after the safety cleanup', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    mocks.state.shellType = 'desktop-electron';
    mocks.state.nativeBridge = true;
    const pending = deferred<boolean>();
    mocks.printDocument.mockReturnValueOnce(pending.promise);
    renderModal();

    fireEvent.click(screen.getByRole('button', { name: 'Print' }));
    expect(document.querySelector('#workspace-print-stage')).not.toBeNull();
    act(() => {
      vi.advanceTimersByTime(120_000);
    });
    expect(document.querySelector('#workspace-print-stage')).toBeNull();

    await act(async () => {
      pending.resolve(false);
    });
    expect(screen.getByRole('status').textContent).toContain('Native print could not be started');
  });

  it('reports a successful native Android print without a blocked message', async () => {
    mocks.state.shellType = 'android-webview';
    mocks.state.nativeBridge = true;
    mocks.state.printDispatched = true;
    renderModal();

    fireEvent.click(screen.getByRole('button', { name: 'Print' }));

    await waitFor(() => expect(mocks.printDocument).toHaveBeenCalled());
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('falls back to Date.now when performance is unavailable', () => {
    const original = globalThis.performance;
    vi.spyOn(window, 'print').mockImplementation(() => {
      window.dispatchEvent(new Event('beforeprint'));
    });
    renderModal();
    Object.defineProperty(globalThis, 'performance', {
      configurable: true,
      value: undefined,
    });
    try {
      fireEvent.click(screen.getByRole('button', { name: 'Print' }));
      expect(document.querySelector('#workspace-print-stage')).not.toBeNull();
      window.dispatchEvent(new Event('afterprint'));
    } finally {
      Object.defineProperty(globalThis, 'performance', {
        configurable: true,
        value: original,
      });
    }
  });
});

describe('PrintPreviewModal file action arms', () => {
  it('uses a pdf filename as-is for the PDF export', async () => {
    const onDownloadPdf = vi.fn(async () => undefined);
    renderModal({ filename: 'willow.pdf', onDownloadPdf });

    fireEvent.click(screen.getByRole('button', { name: /Save PDF/ }));

    await waitFor(() => expect(onDownloadPdf).toHaveBeenCalled());
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('settles a logo upload with a non-Error failure while mounted', async () => {
    optimizeImageFile.mockRejectedValueOnce('bad logo file');
    renderModal({
      pedigreePrintOptions: {},
      onChangePedigreePrintOptions: vi.fn(),
      onUpdateBreederLogo: vi.fn(),
    });

    const input = screen.getByLabelText(
      'Upload breeder logo for pedigree header'
    ) as HTMLInputElement;
    fireEvent.change(input, {
      target: { files: [new File(['bad'], 'logo.png', { type: 'image/png' })] },
    });

    expect(await screen.findByText('Could Not Load Farm Logo')).toBeTruthy();
    expect(screen.getByRole('alert').textContent).toContain(
      'Could not use the selected logo image. Choose a JPG, PNG, or WebP image and try again.'
    );
  });

  it('ignores a logo upload rejection and finally state after unmount', async () => {
    const pending = deferred<ReturnType<typeof makeOptimizedLogo>>();
    optimizeImageFile.mockReturnValueOnce(pending.promise);
    const view = renderModal({
      pedigreePrintOptions: {},
      onChangePedigreePrintOptions: vi.fn(),
    });

    const input = screen.getByLabelText(
      'Upload breeder logo for pedigree header'
    ) as HTMLInputElement;
    fireEvent.change(input, {
      target: { files: [new File(['logo'], 'logo.png', { type: 'image/png' })] },
    });
    view.unmount();

    await act(async () => {
      pending.reject(new Error('late logo failure'));
      await Promise.resolve();
    });
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('ignores the share fallback notice when the modal unmounts before the download settles', async () => {
    const pending = deferred<void>();
    mocks.downloadTextFile.mockReturnValueOnce(pending.promise);
    const view = renderModal();

    fireEvent.click(screen.getByRole('button', { name: 'Share HTML File' }));
    await act(async () => undefined);
    view.unmount();

    await act(async () => {
      pending.resolve();
      await Promise.resolve();
    });
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('ignores a second file action while one is already in flight', async () => {
    const pending = deferred<void>();
    mocks.downloadTextFile.mockReturnValueOnce(pending.promise);
    renderModal({ onDownloadPdf: vi.fn(async () => undefined) });

    const saveButton = screen.getByRole('button', { name: /Save HTML File/ }) as HTMLButtonElement;
    await act(async () => {
      saveButton.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      saveButton.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });

    expect(mocks.downloadTextFile).toHaveBeenCalledTimes(1);
    await act(async () => {
      pending.resolve();
    });
  });
});
