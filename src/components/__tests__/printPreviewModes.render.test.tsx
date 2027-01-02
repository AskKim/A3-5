/** @license SPDX-License-Identifier: AGPL-3.0-or-later */
// share sheet, file doors, phone toolbar and zoom frame

// @vitest-environment jsdom

import fs from 'node:fs';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { ComponentProps, useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  BASE_HTML,
  DEFAULT_BATCH,
  DEFAULT_BINDER,
  PrintPreviewModal,
  SHARE_ANSWER_TIMEOUT_MS,
  clearSandboxModuleOverrides,
  diagnosticsPort,
  dismissAsyncErrorToast,
  emitAsyncErrorToast,
  isMemoryLikeError,
  logDiagnosticEvent,
  makeOptimizedLogo,
  mocks,
  optimizeImageFile,
  optimizerPort,
  resetDiagnosticsPort,
  resetImageOptimizerPort,
  resetSandboxModuleOverridesCache,
  setDiagnosticsPort,
  setImageOptimizerPort,
} from './printPreviewModes.render.helper';
import type { BatchPrintOptions, BinderOptions, PedigreePrintOptions } from './printPreviewModes.render.helper';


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
