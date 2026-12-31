// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * HealthReferencePanel paths: preview URL cleanup on unmount and preview switch,
 * subscription callbacks, refresh/download failures, the picked-file picker and
 * the modal's bridge/download adapters.
 */

import { act, cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { render } from './support/hostUiRender';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildFullPredefinedSampleSnapshot } from '../../domain/sampleData';
import type {
  PreferredWikiSource,
  RestrictedWikiSource,
  VetDocsBackupReminderEvaluation,
  VetDocsFolderMeta,
} from '@askkim/health-reference/healthReference';
import { HealthReferenceModal, HealthReferencePanel } from '../HealthReferencePanel';
import type { HealthReferenceVetDocsPort } from '../HealthReferencePanelPluginProps';

const speciesName = buildFullPredefinedSampleSnapshot().speciesProfiles[0].name;

const modalMocks = vi.hoisted(() => {
  const meta: VetDocsFolderMeta = {
    folderName: null,
    folderLocationNote: '',
    configuredAtIso: null,
    pdfCount: null,
    lastScannedAtIso: null,
    lastBackedUpAtIso: '2026-11-20T10:00:00.000Z',
    reminderIntervalDays: 30,
    snoozedUntilMs: 0,
  };
  const reminder: VetDocsBackupReminderEvaluation = {
    level: 'up_to_date',
    isConfigured: true,
    needsReminder: false,
    showBanner: false,
    ageDays: 9,
    nextDueAtIso: '2026-12-20T10:00:00.000Z',
    headline: 'External vet PDFs are backed up',
    detail: 'Last copied to your external folder 9 days ago.',
  };
  return {
    status: {
      supported: false,
      hasDirectoryHandle: false,
      permissionState: 'prompt' as const,
      meta,
      reminder,
    },
    downloadBlobDirect: vi.fn(async (_name: string, _blob: Blob) => undefined),
    openExternalUrl: vi.fn(async (_url: string, _purpose?: string) => true),
  };
});

vi.mock('@app/PlatformBridgeContext', () => ({
  usePlatformBridge: () => ({ openExternalUrl: modalMocks.openExternalUrl }),
}));

vi.mock('@utils/webFileActions', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@utils/webFileActions')>();
  return {
    ...actual,
    downloadBlobDirect: (name: string, blob: Blob) => modalMocks.downloadBlobDirect(name, blob),
  };
});

vi.mock('../../app/ports/vetDocsFolder', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../app/ports/vetDocsFolder')>();
  return {
    ...actual,
    getVetDocsFolderStatus: vi.fn(async () => modalMocks.status),
    connectVetDocsFolder: vi.fn(),
    reauthorizeVetDocsFolder: vi.fn(),
    refreshVetDocsFolderScan: vi.fn(async () => ({ status: modalMocks.status, scan: null })),
    disconnectVetDocsFolder: vi.fn(),
    saveVetDocsLocationNote: vi.fn(() => modalMocks.status.meta),
    markVetDocsBackedUpNow: vi.fn(() => modalMocks.status.meta),
    snoozeVetDocsBackupReminder: vi.fn(() => modalMocks.status.meta),
    setVetDocsReminderIntervalDays: vi.fn(() => modalMocks.status.meta),
    readVetPdfFromHandle: vi.fn(),
    subscribeVetDocsMetaChange: () => () => undefined,
    subscribeRestrictedWikiSourcesChange: () => () => undefined,
    subscribePreferredWikiSourcesChange: () => () => undefined,
    subscribeAllowedWikiLanguagesChange: () => () => undefined,
    readAllowedWikiLanguages: () => ['en-US', 'en'],
    readPreferredWikiSources: () => [],
    readRestrictedWikiSources: () => [],
    addCustomRestrictedWikiSource: vi.fn(),
    removeCustomRestrictedWikiSource: vi.fn(),
    addCustomPreferredWikiSource: vi.fn(),
    removeCustomPreferredWikiSource: vi.fn(),
  };
});

function baseMeta(): VetDocsFolderMeta {
  return {
    folderName: null,
    folderLocationNote: '',
    configuredAtIso: null,
    pdfCount: null,
    lastScannedAtIso: null,
    lastBackedUpAtIso: '2026-11-20T10:00:00.000Z',
    reminderIntervalDays: 30,
    snoozedUntilMs: 0,
  };
}

function baseReminder(): VetDocsBackupReminderEvaluation {
  return {
    level: 'up_to_date',
    isConfigured: true,
    needsReminder: false,
    showBanner: false,
    ageDays: 9,
    nextDueAtIso: '2026-12-20T10:00:00.000Z',
    headline: 'External vet PDFs are backed up',
    detail: 'Last copied to your external folder 9 days ago.',
  };
}

interface StatusShape {
  supported: boolean;
  hasDirectoryHandle: boolean;
  permissionState: 'granted' | 'prompt' | 'denied';
  meta: VetDocsFolderMeta;
  reminder: VetDocsBackupReminderEvaluation;
}

function makeStatus(overrides: Partial<StatusShape> = {}): StatusShape {
  return {
    supported: true,
    hasDirectoryHandle: false,
    permissionState: 'prompt' as const,
    meta: baseMeta(),
    reminder: baseReminder(),
    ...overrides,
  };
}

function pdfFile(name: string, bytes = '%PDF-1.4 sample'): File {
  return new File([bytes], name, {
    type: 'application/pdf',
    lastModified: 1_700_000_000_000,
  });
}

function defer<T>() {
  let resolve!: (value: T | PromiseLike<T>) => void;
  const promise = new Promise<T>((next) => {
    resolve = next;
  });
  return { promise, resolve };
}

function makePort(overrides: Partial<HealthReferenceVetDocsPort> = {}) {
  const unsub = vi.fn();
  const port: HealthReferenceVetDocsPort = {
    getVetDocsFolderStatus: vi.fn(async () => makeStatus()),
    connectVetDocsFolder: vi.fn(),
    reauthorizeVetDocsFolder: vi.fn(),
    refreshVetDocsFolderScan: vi.fn(async () => ({ status: makeStatus(), scan: null })),
    disconnectVetDocsFolder: vi.fn(),
    saveVetDocsLocationNote: vi.fn(() => baseMeta()),
    markVetDocsBackedUpNow: vi.fn(() => baseMeta()),
    snoozeVetDocsBackupReminder: vi.fn(() => baseMeta()),
    setVetDocsReminderIntervalDays: vi.fn(() => baseMeta()),
    readVetPdfFromHandle: vi.fn(),
    subscribeVetDocsMetaChange: vi.fn(() => unsub),
    subscribeRestrictedWikiSourcesChange: vi.fn(() => unsub),
    subscribePreferredWikiSourcesChange: vi.fn(() => unsub),
    subscribeAllowedWikiLanguagesChange: vi.fn(() => unsub),
    readAllowedWikiLanguages: () => ['en-US', 'en'],
    readPreferredWikiSources: () => [],
    readRestrictedWikiSources: () => [],
    addCustomRestrictedWikiSource: vi.fn(() => []),
    removeCustomRestrictedWikiSource: vi.fn(() => []),
    addCustomPreferredWikiSource: vi.fn(() => []),
    removeCustomPreferredWikiSource: vi.fn(() => []),
    ...overrides,
  };
  return { port, unsub };
}

function panelProps(port: HealthReferenceVetDocsPort) {
  return {
    speciesName,
    isOnline: true,
    offlineLinkMessage: 'Turn off Manual Offline Mode to open links.',
    vetDocs: port,
    openExternalUrl: vi.fn(() => true),
    downloadPdf: vi.fn(async () => undefined),
  };
}

beforeEach(() => {
  Object.defineProperty(URL, 'createObjectURL', {
    configurable: true,
    writable: true,
    value: vi.fn(() => 'blob:vet-preview'),
  });
  Object.defineProperty(URL, 'revokeObjectURL', {
    configurable: true,
    writable: true,
    value: vi.fn(),
  });
  modalMocks.downloadBlobDirect.mockClear();
  modalMocks.openExternalUrl.mockClear();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('HealthReferencePanel paths', () => {
  it('revokes an open preview URL when the panel unmounts', async () => {
    const { port } = makePort();
    const { unmount } = render(<HealthReferencePanel {...panelProps(port)} />);

    const input = screen.getByLabelText('Open local veterinary PDF files directly');
    fireEvent.change(input, { target: { files: [pdfFile('one.pdf')] } });
    await waitFor(() => expect(screen.getByRole('button', { name: 'Open PDF' })).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: 'Open PDF' }));
    expect(await screen.findByTitle('PDF preview: one.pdf')).toBeTruthy();

    unmount();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:vet-preview');
  });

  it('applies folder-meta and source subscriptions before and after the first status', async () => {
    const status = defer<ReturnType<typeof makeStatus>>();
    const metaListener = vi.fn();
    const restrictedListener = vi.fn();
    const preferredListener = vi.fn();
    const languageListener = vi.fn();
    const { port, unsub } = makePort({
      getVetDocsFolderStatus: vi.fn(() => status.promise),
      subscribeVetDocsMetaChange: vi.fn((listener: (meta: VetDocsFolderMeta) => void) => {
        metaListener.mockImplementation(listener);
        return unsub;
      }),
      subscribeRestrictedWikiSourcesChange: vi.fn(
        (listener: (sources: RestrictedWikiSource[]) => void) => {
          restrictedListener.mockImplementation(listener);
          return unsub;
        }
      ),
      subscribePreferredWikiSourcesChange: vi.fn(
        (listener: (sources: PreferredWikiSource[]) => void) => {
          preferredListener.mockImplementation(listener);
          return unsub;
        }
      ),
      subscribeAllowedWikiLanguagesChange: vi.fn((listener: (langs: string[]) => void) => {
        languageListener.mockImplementation(listener);
        return unsub;
      }),
    });
    const { unmount } = render(<HealthReferencePanel {...panelProps(port)} />);

    act(() => metaListener(baseMeta()));
    await act(async () => {
      status.resolve(makeStatus());
      await status.promise;
    });

    const updatedMeta = { ...baseMeta(), folderLocationNote: 'D:\\Vet' };
    act(() => {
      metaListener(updatedMeta);
      restrictedListener([]);
      preferredListener([]);
      languageListener(['en-US', 'en']);
    });
    expect(metaListener).toHaveBeenCalledWith(updatedMeta);
    expect(screen.getByText('Mark Backed Up Today')).toBeTruthy();

    unmount();
    expect(unsub).toHaveBeenCalledTimes(4);
  });

  it('surfaces refresh and download failures, including non-Error rejections', async () => {
    const granted = () =>
      makeStatus({ hasDirectoryHandle: true, permissionState: 'granted' as const });
    const refresh = vi.fn(async () => ({ status: granted(), scan: null }));
    const { port } = makePort({
      getVetDocsFolderStatus: vi.fn(async () => granted()),
      refreshVetDocsFolderScan: refresh,
    });
    render(<HealthReferencePanel {...panelProps(port)} />);
    await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));

    refresh.mockRejectedValueOnce(new Error('Refresh broke'));
    fireEvent.click(screen.getByRole('button', { name: 'Refresh List' }));
    expect(
      await screen.findByText(
        'Could not refresh the vet PDF folder list. Try again, or open PDF files directly.'
      )
    ).toBeTruthy();

    refresh.mockRejectedValueOnce('plain refresh failure');
    fireEvent.click(screen.getByRole('button', { name: 'Refresh List' }));
    expect(
      await screen.findByText(
        'Could not refresh the vet PDF folder list. Try again, or open PDF files directly.'
      )
    ).toBeTruthy();
    cleanup();

    const downloadPdf = vi.fn(async () => {
      throw 'plain download failure';
    });
    const second = makePort();
    render(<HealthReferencePanel {...panelProps(second.port)} downloadPdf={downloadPdf} />);
    const input = screen.getByLabelText('Open local veterinary PDF files directly');
    fireEvent.change(input, { target: { files: [pdfFile('download.pdf')] } });
    await waitFor(() => expect(screen.getByRole('button', { name: 'Open PDF' })).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: 'Open PDF' }));
    await screen.findByTitle('PDF preview: download.pdf');
    fireEvent.click(screen.getByRole('button', { name: 'Save / Share Copy' }));
    expect(
      await screen.findByText(
        'Could not save a copy of this PDF. Try again, or use your browser save option.'
      )
    ).toBeTruthy();
  });

  it('switches previews, revoking the first object URL, and opens the file picker', async () => {
    let nextUrl = 0;
    Object.defineProperty(URL, 'createObjectURL', {
      configurable: true,
      writable: true,
      value: vi.fn(() => `blob:switch-${++nextUrl}`),
    });
    const clickSpy = vi.spyOn(HTMLInputElement.prototype, 'click').mockImplementation(() => {});
    const { port } = makePort();
    render(<HealthReferencePanel {...panelProps(port)} />);

    const input = screen.getByLabelText('Open local veterinary PDF files directly');
    fireEvent.change(input, {
      target: { files: [pdfFile('first.pdf'), pdfFile('second.pdf')] },
    });
    await waitFor(() => expect(screen.getAllByRole('button', { name: 'Open PDF' })).toHaveLength(2));

    fireEvent.click(screen.getByRole('button', { name: 'Open PDF File(s)' }));
    expect(clickSpy).toHaveBeenCalled();

    const openButtons = screen.getAllByRole('button', { name: 'Open PDF' });
    fireEvent.click(openButtons[0]);
    expect(await screen.findByTitle('PDF preview: first.pdf')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Open PDF' }));
    expect(await screen.findByTitle('PDF preview: second.pdf')).toBeTruthy();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:switch-1');

    // Re-picking an already listed file and a duplicate in one batch exercises both dedupe checks.
    fireEvent.change(input, {
      target: { files: [pdfFile('second.pdf'), pdfFile('third.pdf'), pdfFile('third.pdf')] },
    });
    await waitFor(() => expect(screen.getByText('Showing 3 PDFs')).toBeTruthy());
  });

  it('re-enables the location note save after the short guard timer clears', async () => {
    const { port } = makePort({
      saveVetDocsLocationNote: vi.fn((note: string) => ({
        ...baseMeta(),
        folderLocationNote: note,
      })),
    });
    render(<HealthReferencePanel {...panelProps(port)} />);
    await screen.findByText(/Point Pedigree to a local device folder holding/);
    fireEvent.change(
      screen.getByLabelText('Device Folder Path / Location Note (cross-browser reference)'),
      { target: { value: 'D:\\Vet Notes' } }
    );
    const save = screen.getByRole('button', { name: 'Save Path Note' }) as HTMLButtonElement;
    fireEvent.click(save);
    expect(save.disabled).toBe(true);
    await waitFor(() => expect(save.disabled).toBe(false));
  });

  it('routes the modal external-link and PDF download adapters', async () => {
    render(<HealthReferenceModal speciesName={speciesName} onClose={vi.fn()} />);
    fireEvent.click(screen.getAllByRole('button', { name: /Open Guide/ })[0]);
    expect(modalMocks.openExternalUrl).toHaveBeenCalledWith(
      expect.stringContaining('merckvetmanual.com'),
      'health_wiki'
    );

    const input = screen.getByLabelText('Open local veterinary PDF files directly');
    fireEvent.change(input, { target: { files: [pdfFile('modal.pdf')] } });
    await waitFor(() => expect(screen.getByRole('button', { name: 'Open PDF' })).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: 'Open PDF' }));
    await screen.findByTitle('PDF preview: modal.pdf');
    fireEvent.click(screen.getByRole('button', { name: 'Save / Share Copy' }));
    await waitFor(() => expect(modalMocks.downloadBlobDirect).toHaveBeenCalled());
    expect(modalMocks.downloadBlobDirect.mock.calls[0][0]).toBe('modal.pdf');
  });
});
