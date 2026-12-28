// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Print preview edge paths: the PDF print warning host, share timeout sentence formats,
 * repeated wheel and iframe-load updates, and repeated/followed print calls that clear the
 * fallback and safety print timers.
 */

import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { IPlatformBridge, PlatformCapabilities } from '@engine/bridge/index';
import {
  PrintPreviewModal,
  formatPrintPreviewFileError,
  guardShareAttempt,
} from '../PrintPreviewModal';
import {
  requestPdfPrintConfirmation,
  resolvePdfPrintWarning,
} from '../../app/pdfPrintWarningStore';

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
    downloadTextFile: vi.fn(async () => undefined),
    shareTextFileOrDownload: vi.fn(async () => ({ ok: true })),
    copyTextWithFallback: vi.fn(async () => 'clipboard'),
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

function renderModal(htmlContent = '<h1>Willow</h1>') {
  return render(
    <PrintPreviewModal
      title="Pedigree Preview"
      filename="willow.htm"
      htmlContent={htmlContent}
      onClose={vi.fn()}
    />
  );
}

afterEach(() => {
  cleanup();
  resolvePdfPrintWarning(false);
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('PrintPreviewModal paths', () => {
  it('shows the PDF print warning dialog when a download requests confirmation', async () => {
    renderModal();
    let answer: Promise<boolean> = Promise.resolve(false);
    await act(async () => {
      answer = requestPdfPrintConfirmation([
        {
          field: 'Dam name',
          value: 'Zoë',
          characters: ['ë'],
          kind: 'unsupported',
        },
      ]);
      await Promise.resolve();
    });
    expect(await screen.findByText('Some characters in this file cannot print')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Go back and fix the name' }));
    await expect(answer).resolves.toBe(false);
    expect(screen.queryByText('Some characters in this file cannot print')).toBeNull();
  });

  it('formats blank filenames for every file action', () => {
    expect(formatPrintPreviewFileError('pdf', '  ', null)).toMatchObject({
      title: 'Could Not Save the PDF',
      detail: expect.stringContaining('document.pdf'),
    });
    expect(formatPrintPreviewFileError('share', '', null)).toMatchObject({
      title: 'Could Not Share This Page',
      detail: expect.stringContaining('document.htm'),
    });
    expect(formatPrintPreviewFileError('download', '', null)).toMatchObject({
      title: 'Could Not Download This Page',
      detail: expect.stringContaining('document.htm'),
    });
  });

  it('spells share timeout waits in seconds, one minute and minutes', async () => {
    vi.useFakeTimers();
    const cases: Array<[number, string]> = [
      [30_000, '30 seconds'],
      [60_000, '1 minute'],
      [120_000, '2 minutes'],
    ];
    for (const [ms, text] of cases) {
      const pending = guardShareAttempt(new Promise<never>(() => undefined), ms);
      const assertion = expect(pending).rejects.toThrow(`within ${text}`);
      await vi.advanceTimersByTimeAsync(ms);
      await assertion;
    }
  });

  it('coalesces repeated ctrl+wheel zooms into the last deferred commit', async () => {
    renderModal();
    const frame = document.querySelector('.print-preview-stage') as HTMLElement;
    frame.dispatchEvent(
      new WheelEvent('wheel', { ctrlKey: true, deltaY: -40, clientX: 5, clientY: 5 })
    );
    frame.dispatchEvent(
      new WheelEvent('wheel', { ctrlKey: true, deltaY: -40, clientX: 5, clientY: 5 })
    );
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: '100%' })).toBeNull()
    );
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 160));
    });
    expect(Number((document.querySelector('iframe') as HTMLIFrameElement).style.transform.replace(/[^0-9.]/g, ''))).toBeGreaterThan(1);
  });

  it('refits a repeated iframe load of the same document', () => {
    renderModal();
    const frame = document.querySelector('iframe') as HTMLIFrameElement;
    fireEvent.load(frame);
    fireEvent.load(frame);
    expect((document.querySelector('.print-preview-stage > div') as HTMLElement).style.width).toBe('240px');
    expect(frame.style.transform).toBe('scale(1)');
  });

  it('clears both print timers on repeated print calls and a late beforeprint', () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const print = vi.spyOn(window, 'print').mockImplementation(() => undefined);
    renderModal();

    fireEvent.click(screen.getByRole('button', { name: 'Print' }));
    fireEvent.click(screen.getByRole('button', { name: 'Print' }));
    fireEvent.click(screen.getByRole('button', { name: 'Print' }));
    window.dispatchEvent(new Event('beforeprint'));
    expect(print).toHaveBeenCalledTimes(3);
    expect(vi.getTimerCount()).toBe(0);

    print.mockImplementation(() => window.dispatchEvent(new Event('beforeprint')));
    fireEvent.click(screen.getByRole('button', { name: 'Print' }));
    expect(vi.getTimerCount()).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole('button', { name: 'Print' }));
    window.dispatchEvent(new Event('afterprint'));
  });
});
