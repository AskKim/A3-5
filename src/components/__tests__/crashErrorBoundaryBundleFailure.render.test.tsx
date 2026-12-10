// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: When the crash screen cannot package a bug report, the button used to do
 * nothing visible. These cases make the packaging fail, and also prove the recovery buttons, the
 * technical details, the memory warning and a successful export do what the screen promises.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `CrashErrorBoundary` (`src/components/CrashErrorBoundary.tsx`) — the render, its recovery
 * controls and `handleExportOrSendBundle` / `handleDownloadLogsTxt`. The boundary is put into its
 * crashed state by a child that throws; the off-thread ZIP builder, the file actions and the
 * storage ports are mocked so the assertions stay on the visible feedback the owner actually reads.
 */

import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Component, type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  browserDiagnosticsPort,
  resetDiagnosticsPort,
  setDiagnosticsPort,
  type DiagnosticsPort,
} from '../../app/ports/diagnostics';
import { CrashErrorBoundary } from '../CrashErrorBoundary';

const mocks = vi.hoisted(() => ({
  buildSupportBundleZipOffThread: vi.fn(),
  listDiagnosticLogs: vi.fn(),
  getDiagnosticSummary: vi.fn(),
  markCleanSessionExit: vi.fn(),
  logDiagnosticEvent: vi.fn(),
  isMemoryLikeError: vi.fn(() => false),
  downloadTextFile: vi.fn(),
  shareBinaryFileOrDownload: vi.fn(),
  purgeStaleBrowserCaches: vi.fn(),
  adapterInitialize: vi.fn(),
}));

vi.mock('../../utils/webFileActions', () => ({
  downloadTextFile: mocks.downloadTextFile,
  shareBinaryFileOrDownload: mocks.shareBinaryFileOrDownload,
}));

vi.mock('../../app/ports/webSqliteMaintenance', () => ({
  purgeStaleBrowserCaches: mocks.purgeStaleBrowserCaches,
}));

vi.mock('@app/pedigreeAppWiring', () => ({
  createPedigreeDomainStorageAdapter: () => ({ initialize: mocks.adapterInitialize }),
}));

class Thrower extends Component<{ children?: ReactNode }> {
  render(): ReactNode {
    throw new Error('render blew up');
  }
}

let shouldThrow = true;

/** Crashes on the first render and recovers once the boundary resets its state. */
function OneShotThrower(): ReactNode {
  if (shouldThrow) throw new Error('render blew up');
  return <p>Recovered screen content</p>;
}

const diagnosticsPort: DiagnosticsPort = {
  ...browserDiagnosticsPort,
  buildSupportBundleZipOffThread: mocks.buildSupportBundleZipOffThread,
  listDiagnosticLogs: mocks.listDiagnosticLogs,
  getDiagnosticSummary: mocks.getDiagnosticSummary,
  isMemoryLikeError: mocks.isMemoryLikeError,
  recordReactCrash: vi.fn(),
  markCleanSessionExit: mocks.markCleanSessionExit,
  logDiagnosticEvent: mocks.logDiagnosticEvent,
};

beforeEach(() => {
  mocks.listDiagnosticLogs.mockResolvedValue([]);
  mocks.getDiagnosticSummary.mockResolvedValue({
    totalEntries: 0,
    errorCount: 0,
    memoryWarningCount: 0,
    crashCount: 1,
    oldestEntryIso: null,
    newestEntryIso: null,
    currentMemory: {
      usedHeapBytes: 1,
      totalHeapBytes: 2,
      heapLimitBytes: 3,
      heapPercent: 1,
      deviceMemoryGb: 4,
    },
    config: { verboseEnabled: false, retentionDays: 7, supportEmail: '' },
    sessionId: 'sess-bundle',
    userAgent: 'Vitest',
    platformInfo: 'jsdom',
  });
  mocks.buildSupportBundleZipOffThread
    .mockReset()
    .mockRejectedValue(new Error('the ZIP builder ran out of memory'));
  mocks.isMemoryLikeError.mockReset().mockReturnValue(false);
  mocks.markCleanSessionExit.mockReset();
  mocks.logDiagnosticEvent.mockReset();
  mocks.downloadTextFile.mockReset().mockResolvedValue('downloaded');
  mocks.shareBinaryFileOrDownload.mockReset().mockResolvedValue('downloaded');
  mocks.purgeStaleBrowserCaches.mockReset().mockResolvedValue(undefined);
  mocks.adapterInitialize.mockReset().mockResolvedValue(null);
  shouldThrow = true;
  setDiagnosticsPort(diagnosticsPort);
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
});

afterEach(() => {
  cleanup();
  resetDiagnosticsPort();
  vi.restoreAllMocks();
});

describe('CrashErrorBoundary — bug report packaging failure', () => {
  it('tells the owner packaging failed instead of staying silent', async () => {
    render(
      <CrashErrorBoundary>
        <Thrower />
      </CrashErrorBoundary>
    );

    const includeData = screen.getByRole('checkbox', {
      name: /Include a copy of my offline herd/i,
    }) as HTMLInputElement;
    if (includeData.checked) fireEvent.click(includeData);

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Download \.ZIP/ }));
    });

    await waitFor(() => expect(mocks.buildSupportBundleZipOffThread).toHaveBeenCalled());
    expect(await screen.findByText('the ZIP builder ran out of memory')).toBeTruthy();
    expect(screen.queryByText(/^Saved pedigree-crash-logs/)).toBeNull();
  });
});

describe('CrashErrorBoundary — recovery controls and a successful export', () => {
  it('shows the error, reveals the stack on demand and recovers the screen', async () => {
    render(
      <CrashErrorBoundary>
        <OneShotThrower />
      </CrashErrorBoundary>
    );

    expect(screen.getByText('Something interrupted this screen')).toBeTruthy();
    expect(screen.getByText('Error: render blew up')).toBeTruthy();
    expect(screen.getByRole('button', { name: /Reload App/ })).toBeTruthy();

    fireEvent.click(
      screen.getByRole('button', { name: /Show stack trace & component details/ })
    );
    const details = screen.getByRole('region', { name: 'Technical crash details' });
    expect(details.textContent).toContain('render blew up');

    fireEvent.click(screen.getByRole('button', { name: /Hide technical details/ }));
    expect(screen.queryByRole('region', { name: 'Technical crash details' })).toBeNull();

    shouldThrow = false;
    fireEvent.click(screen.getByRole('button', { name: /Try Recovering Screen/ }));
    expect(await screen.findByText('Recovered screen content')).toBeTruthy();
  });

  it('marks a clean exit when the owner reloads the app', () => {
    render(
      <CrashErrorBoundary>
        <Thrower />
      </CrashErrorBoundary>
    );

    fireEvent.click(screen.getByRole('button', { name: /Reload App/ }));
    expect(mocks.markCleanSessionExit).toHaveBeenCalledTimes(1);
  });

  it('purges stale caches before the emergency reset', async () => {
    render(
      <CrashErrorBoundary>
        <Thrower />
      </CrashErrorBoundary>
    );

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Purge Caches & Safe Reset/ }));
    });

    await waitFor(() => expect(mocks.purgeStaleBrowserCaches).toHaveBeenCalledTimes(1));
    expect(mocks.markCleanSessionExit).toHaveBeenCalledTimes(1);
  });

  it('says why photos start unchecked when the crash looks like memory pressure', () => {
    mocks.isMemoryLikeError.mockReturnValue(true);

    render(
      <CrashErrorBoundary>
        <Thrower />
      </CrashErrorBoundary>
    );

    expect(screen.getByText(/Memory pressure detected/)).toBeTruthy();
    const photos = screen.getByRole('checkbox', {
      name: /Include animal photos/,
    }) as HTMLInputElement;
    expect(photos.checked).toBe(false);
    fireEvent.click(photos);
    expect(photos.checked).toBe(true);
  });

  it('names the exported bundle and offers an addressed email draft', async () => {
    mocks.buildSupportBundleZipOffThread.mockResolvedValue({
      filename: 'pedigree-error-logs-test.zip',
      bytes: new Uint8Array([1, 2, 3]),
      logCount: 2,
      animalCount: 0,
      includedData: false,
      includedPhotos: false,
    });

    render(
      <CrashErrorBoundary>
        <Thrower />
      </CrashErrorBoundary>
    );

    const includeData = screen.getByRole('checkbox', {
      name: /Include a copy of my offline herd/i,
    }) as HTMLInputElement;
    if (includeData.checked) fireEvent.click(includeData);
    fireEvent.change(screen.getByLabelText(/Recipient Email/), {
      target: { value: 'owner@example.test' },
    });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Download \.ZIP/ }));
    });

    expect(await screen.findByText('Exported pedigree-error-logs-test.zip (2 logs).')).toBeTruthy();
    expect(mocks.shareBinaryFileOrDownload).toHaveBeenCalledWith(
      expect.objectContaining({
        filename: 'pedigree-error-logs-test.zip',
        mimeType: 'application/zip',
      })
    );

    const link = screen.getByRole('link', { name: /Open Email Draft to owner@example\.test/ });
    const href = decodeURIComponent(link.getAttribute('href') ?? '');
    expect(href.startsWith('mailto:owner@example.test?subject=')).toBe(true);
    expect(href).toContain('pedigree-error-logs-test.zip');
  });

  it('sends through the share sheet and names the recipient it is for', async () => {
    mocks.shareBinaryFileOrDownload.mockResolvedValue('shared');
    mocks.buildSupportBundleZipOffThread.mockResolvedValue({
      filename: 'pedigree-error-logs-test.zip',
      bytes: new Uint8Array([1, 2, 3]),
      logCount: 2,
      animalCount: 0,
      includedData: true,
      includedPhotos: true,
    });

    render(
      <CrashErrorBoundary>
        <Thrower />
      </CrashErrorBoundary>
    );

    fireEvent.change(screen.getByLabelText(/Recipient Email/), {
      target: { value: 'owner@example.test' },
    });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Send Bug Report \+ Data/ }));
    });

    expect(
      await screen.findByText(
        'Opened share sheet with pedigree-error-logs-test.zip. You can send the bug report directly to owner@example.test.'
      )
    ).toBeTruthy();
    expect(mocks.shareBinaryFileOrDownload).toHaveBeenCalledWith(
      expect.objectContaining({
        text: 'Bug report logs & data bundle for owner@example.test',
      })
    );
  });

  it('says the share sheet was cancelled and that no file was saved', async () => {
    mocks.shareBinaryFileOrDownload.mockResolvedValue('cancelled');
    mocks.buildSupportBundleZipOffThread.mockResolvedValue({
      filename: 'pedigree-error-logs-test.zip',
      bytes: new Uint8Array([1, 2, 3]),
      logCount: 2,
      animalCount: 0,
      includedData: false,
      includedPhotos: false,
    });

    render(
      <CrashErrorBoundary>
        <Thrower />
      </CrashErrorBoundary>
    );

    const includeData = screen.getByRole('checkbox', {
      name: /Include a copy of my offline herd/i,
    }) as HTMLInputElement;
    if (includeData.checked) fireEvent.click(includeData);

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Download \.ZIP/ }));
    });

    expect(await screen.findByText('Share sheet cancelled — no file was saved.')).toBeTruthy();
  });

  it('says why the text log could not be written', async () => {
    mocks.downloadTextFile.mockRejectedValue(new Error('the download was blocked'));

    render(
      <CrashErrorBoundary>
        <Thrower />
      </CrashErrorBoundary>
    );

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Logs Only \(\.TXT\)/ }));
    });

    expect(await screen.findByText('the download was blocked')).toBeTruthy();
  });

  it('downloads the text log file and names it in the feedback', async () => {
    render(
      <CrashErrorBoundary>
        <Thrower />
      </CrashErrorBoundary>
    );

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Logs Only \(\.TXT\)/ }));
    });

    await waitFor(() => expect(mocks.downloadTextFile).toHaveBeenCalledTimes(1));
    const filename = mocks.downloadTextFile.mock.calls[0][0] as string;
    expect(filename).toMatch(/^pedigree-crash-logs-.+\.txt$/);
    expect(mocks.downloadTextFile).toHaveBeenCalledWith(
      filename,
      expect.any(String),
      'text/plain'
    );
    expect(
      await screen.findByText(new RegExp(`Downloaded ${filename.replace(/\./g, '\\.')}`))
    ).toBeTruthy();
  });
});
