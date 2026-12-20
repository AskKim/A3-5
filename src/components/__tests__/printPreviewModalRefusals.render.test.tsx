// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Behaviour coverage for the print preview refusals and fallbacks behind
 * COVERAGE-WEAK-COMPONENTS-1: the share timeout, close and backdrop paths, an empty preview,
 * a share fallback after unmount, pending timer cleanup and a blank-template print fit.
 */

import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { IPlatformBridge, PlatformCapabilities } from '@engine/bridge';
import {
  browserDiagnosticsPort,
  resetDiagnosticsPort,
  setDiagnosticsPort,
  type AsyncErrorNotice,
  type DiagnosticsPort,
} from '../../app/ports/diagnostics';
import { PrintPreviewModal, guardShareAttempt } from '../PrintPreviewModal';

const mocks = vi.hoisted(() => {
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

  const bridge: IPlatformBridge = {
    shellType: 'web-browser',
    detectCapabilities: async () => capabilities,
    getCapabilities: () => capabilities,
    exportBinary: async () => ({ ok: true, handledBy: 'web-download' }),
    printDocument: async () => true,
    registerBackHandler: () => () => undefined,
    logDiagnostic: () => undefined,
  };

  return {
    bridge,
    canShareHtmlDocument: vi.fn(() => false),
    downloadTextFile: vi.fn(async (): Promise<void> => undefined),
    shareTextFileOrDownload: vi.fn(
      async (_params?: { onFallbackDownload?: (reason: string) => void }) => ({ ok: true })
    ),
    copyTextWithFallback: vi.fn(async (): Promise<'clipboard'> => 'clipboard'),
  };
});

vi.mock('@app/PlatformBridgeContext', () => ({
  usePlatformBridge: () => mocks.bridge,
}));

vi.mock('../../utils/webFileActions', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../utils/webFileActions')>();
  return {
    ...actual,
    canShareHtmlDocument: mocks.canShareHtmlDocument,
    downloadTextFile: mocks.downloadTextFile,
    shareTextFileOrDownload: mocks.shareTextFileOrDownload,
    copyTextWithFallback: mocks.copyTextWithFallback,
  };
});

const logDiagnosticEvent = vi.fn();
const emitAsyncErrorToast = vi.fn(
  (params: Parameters<DiagnosticsPort['emitAsyncErrorToast']>[0]): AsyncErrorNotice => ({
    ...params,
    category: params.category ?? 'storage',
    sticky: params.sticky ?? false,
    id: 'toast-refusals',
    timestampMs: 0,
  })
);

const diagnosticsPort: DiagnosticsPort = {
  ...browserDiagnosticsPort,
  logDiagnosticEvent,
  isMemoryLikeError: vi.fn(() => false),
  emitAsyncErrorToast,
  dismissAsyncErrorToast: vi.fn(),
};

function deferred<T>() {
  let resolve: (value: T) => void = () => undefined;
  let reject: (reason?: unknown) => void = () => undefined;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

beforeEach(() => {
  mocks.canShareHtmlDocument.mockReset().mockReturnValue(false);
  mocks.downloadTextFile.mockReset().mockResolvedValue(undefined);
  mocks.shareTextFileOrDownload.mockReset().mockResolvedValue({ ok: true });
  logDiagnosticEvent.mockClear();
  emitAsyncErrorToast.mockClear();
  setDiagnosticsPort(diagnosticsPort);
  vi.spyOn(window, 'focus').mockImplementation(() => undefined);
});

afterEach(() => {
  cleanup();
  resetDiagnosticsPort();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('guardShareAttempt', () => {
  it('returns the share result and passes a share rejection through unchanged', async () => {
    await expect(guardShareAttempt(Promise.resolve('shared'), 1_000)).resolves.toBe('shared');

    const failure = new Error('share sheet failed');
    await expect(guardShareAttempt(Promise.reject(failure), 1_000)).rejects.toBe(failure);
  });

  it('fails a share that never answers and ignores a late answer or late error', async () => {
    const slow = deferred<string>();
    const timedOut = guardShareAttempt(slow.promise, 15);

    await expect(timedOut).rejects.toThrow('the share sheet did not answer within 0 seconds');
    await act(async () => {
      slow.resolve('too late');
      await Promise.resolve();
    });

    const failedLater = deferred<string>();
    const timedOutFailure = guardShareAttempt(failedLater.promise, 15);
    await expect(timedOutFailure).rejects.toThrow('did not answer');
    await act(async () => {
      failedLater.reject(new Error('late failure'));
      await Promise.resolve();
    });
  });
});

describe('PrintPreviewModal refusals', () => {
  it('closes from the backdrop and from the close button', () => {
    const onClose = vi.fn();
    render(
      <PrintPreviewModal
        title="Pedigree Preview"
        filename="willow.htm"
        htmlContent="<h1>Willow</h1>"
        onClose={onClose}
      />
    );

    fireEvent.click(screen.getByRole('dialog', { name: 'Pedigree Preview' }));
    expect(onClose).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getAllByLabelText('Close preview')[0]);
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it('prints an empty preview with the dialog title as its document title', () => {
    vi.spyOn(window, 'print').mockImplementation(() => {
      window.dispatchEvent(new Event('beforeprint'));
    });
    render(
      <PrintPreviewModal
        title="Empty Preview"
        filename="empty.htm"
        htmlContent=""
        onClose={vi.fn()}
      />
    );

    expect(document.querySelector('iframe')?.getAttribute('srcdoc')).toBe('');
    fireEvent.click(screen.getByRole('button', { name: 'Print' }));

    expect(window.print).toHaveBeenCalledTimes(1);
    expect(document.title).toBe('Empty Preview');
    window.dispatchEvent(new Event('afterprint'));
    expect(document.title).toBe('');
    expect(document.querySelector('#workspace-print-stage')).toBeNull();
  });

  it('uses the generic page label when the share fallback has a blank file name', async () => {
    mocks.canShareHtmlDocument.mockReturnValue(true);
    mocks.shareTextFileOrDownload.mockImplementationOnce(async (params) => {
      params?.onFallbackDownload?.('unavailable');
      return { ok: true };
    });
    render(
      <PrintPreviewModal
        title="Pedigree Preview"
        filename="   "
        htmlContent="<h1>Willow</h1>"
        onClose={vi.fn()}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Share HTML File' }));

    const status = await screen.findByRole('status');
    expect(status.textContent).toContain('This page was not shared, so it was saved instead.');
  });

  it('ignores a share fallback that arrives after the modal has closed', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    mocks.canShareHtmlDocument.mockReturnValue(true);
    const share = deferred<{ ok: boolean }>();
    let fallback: ((reason: string) => void) | undefined;
    mocks.shareTextFileOrDownload.mockImplementationOnce((params) => {
      fallback = params?.onFallbackDownload as ((reason: string) => void) | undefined;
      return share.promise;
    });
    const view = render(
      <PrintPreviewModal
        title="Pedigree Preview"
        filename="willow.htm"
        htmlContent="<h1>Willow</h1>"
        onClose={vi.fn()}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Share HTML File' }));
    await act(async () => undefined);
    view.unmount();

    expect(() => fallback?.('unavailable')).not.toThrow();
    expect(screen.queryByRole('status')).toBeNull();
    await act(async () => {
      share.resolve({ ok: true });
      await Promise.resolve();
    });
    expect(vi.getTimerCount()).toBe(0);
  });

  it('clears the pending print fallback timer when the modal unmounts', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    vi.spyOn(window, 'print').mockImplementation(() => undefined);
    const view = render(
      <PrintPreviewModal
        title="Pedigree Preview"
        filename="willow.htm"
        htmlContent="<h1>Willow</h1>"
        onClose={vi.fn()}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Print' }));
    expect(vi.getTimerCount()).toBeGreaterThan(0);
    view.unmount();
    expect(vi.getTimerCount()).toBe(0);

    await act(async () => {
      vi.advanceTimersByTime(600);
    });
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('measures a one-page blank template and scales its sheet when printing', async () => {
    vi.spyOn(window, 'print').mockImplementation(() => {
      window.dispatchEvent(new Event('beforeprint'));
    });
    render(
      <PrintPreviewModal
        title="Blank Template"
        filename="blank.htm"
        htmlContent="<h1>Blank</h1>"
        onClose={vi.fn()}
      />
    );

    const frame = document.querySelector('iframe') as HTMLIFrameElement;
    const doc = frame.contentDocument as Document;
    for (const [name, content] of [
      ['workspace-print-fit', 'one-page:3'],
      ['workspace-print-box', '760x980'],
      ['workspace-print-sheet', '760'],
    ]) {
      const meta = doc.createElement('meta');
      meta.name = name;
      meta.content = content;
      doc.head.appendChild(meta);
    }
    const sheet = doc.createElement('div');
    sheet.className = 'pedigree-frame';
    sheet.innerHTML = '<h1>Willow</h1>';
    doc.body.appendChild(sheet);
    Object.defineProperty(sheet, 'getBoundingClientRect', {
      configurable: true,
      value: () => ({ width: 760, height: 1960, top: 0, left: 0, right: 760, bottom: 1960 }),
    });

    await act(async () => {
      fireEvent.load(frame);
    });
    await waitFor(() =>
      expect(screen.getByText(/At 3 generations this sheet prints at \d+% to fit on one page/)).toBeTruthy()
    );

    fireEvent.click(screen.getByRole('button', { name: 'Print' }));
    const stageSheet = document.querySelector('#workspace-print-stage .pedigree-frame') as HTMLElement;
    expect(stageSheet.style.width).toBe('760px');
    expect(stageSheet.style.maxWidth).toBe('none');
    expect(Number.parseFloat(stageSheet.style.zoom)).toBeGreaterThan(0);
    expect(Number.parseFloat(stageSheet.style.zoom)).toBeLessThan(1);
  });
});
