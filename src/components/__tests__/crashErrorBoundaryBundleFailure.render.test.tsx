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
import { Component, createRef, type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  browserDiagnosticsPort,
  resetDiagnosticsPort,
  setDiagnosticsPort,
  type DiagnosticsPort,
} from '../../app/ports/diagnostics';
import { CrashErrorBoundary } from '../CrashErrorBoundary';

const realLocation = window.location;
const CRASH_RESET_OFFLINE_MESSAGE =
  'This reset needs the network and the records on this device are safe, so reconnect and try again.';

function setOnline(online: boolean): void {
  Object.defineProperty(navigator, 'onLine', { configurable: true, value: online });
}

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

vi.mock('@utils/webFileActions', () => ({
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

/** Renders the crashed boundary and returns its ref so tests can wait on the boundary's state. */
function renderBoundary(children: ReactNode) {
  const ref = createRef<CrashErrorBoundary>();
  render(<CrashErrorBoundary ref={ref}>{children}</CrashErrorBoundary>);
  return ref;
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
  setOnline(true);
  setDiagnosticsPort(diagnosticsPort);
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
});

afterEach(() => {
  cleanup();
  setOnline(true);
  Object.defineProperty(window, 'location', {
    value: realLocation,
    configurable: true,
    writable: true,
  });
  resetDiagnosticsPort();
  vi.restoreAllMocks();
});

describe('CrashErrorBoundary — bug report packaging failure', () => {
  it('tells the owner packaging failed instead of staying silent', async () => {
    const boundary = renderBoundary(<Thrower />);

    const includeData = screen.getByRole('checkbox', {
      name: /Include a copy of my offline herd/i,
    }) as HTMLInputElement;
    if (includeData.checked) fireEvent.click(includeData);

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Download Report \(\.ZIP\)/ }));
    });

    await waitFor(() => expect(mocks.buildSupportBundleZipOffThread).toHaveBeenCalled());
    await waitFor(() =>
      expect(boundary.current?.state.feedback).toBe('the ZIP builder ran out of memory')
    );
    expect(screen.getByText('the ZIP builder ran out of memory')).toBeTruthy();
    expect(screen.queryByText(/^Saved pedigree-crash-logs/)).toBeNull();
  });
});

describe('CrashErrorBoundary — recovery controls and a successful export', () => {
  it('shows the error, reveals the stack on demand and recovers the screen', async () => {
    const boundary = renderBoundary(<OneShotThrower />);

    expect(screen.getByText('Something interrupted this screen')).toBeTruthy();
    expect(screen.getByText('This screen stopped. Reload the page to continue.')).toBeTruthy();
    expect(screen.getByRole('button', { name: /Reload App/ })).toBeTruthy();

    fireEvent.click(
      screen.getByRole('button', { name: /Show technical details/ })
    );
    const details = screen.getByRole('region', { name: 'Technical crash details' });
    expect(details.textContent).toContain('render blew up');

    fireEvent.click(screen.getByRole('button', { name: /Hide technical details/ }));
    expect(screen.queryByRole('region', { name: 'Technical crash details' })).toBeNull();

    shouldThrow = false;
    fireEvent.click(screen.getByRole('button', { name: /Try Recovering Screen/ }));
    await waitFor(() => expect(boundary.current?.state.hasError).toBe(false));
    expect(screen.getByText('Recovered screen content')).toBeTruthy();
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
      fireEvent.click(screen.getByRole('button', { name: /Clear Cache and Reset/ }));
    });

    await waitFor(() => expect(mocks.purgeStaleBrowserCaches).toHaveBeenCalledTimes(1));
    expect(mocks.markCleanSessionExit).toHaveBeenCalledTimes(1);
  });

  it('keeps the worker and caches and shows the network sentence when offline', async () => {
    const boundary = renderBoundary(<Thrower />);
    const location = { href: '', pathname: '/herd/', hash: '', search: '' };
    Object.defineProperty(window, 'location', {
      value: location,
      configurable: true,
      writable: true,
    });
    setOnline(false);

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Clear Cache and Reset/ }));
    });

    await waitFor(() => expect(boundary.current?.state.feedback).toBe(CRASH_RESET_OFFLINE_MESSAGE));
    expect(mocks.purgeStaleBrowserCaches).not.toHaveBeenCalled();
    expect(mocks.markCleanSessionExit).not.toHaveBeenCalled();
    expect(location.href).toBe('');
    expect(screen.getByText(CRASH_RESET_OFFLINE_MESSAGE)).toBeTruthy();
    expect(screen.getByRole('button', { name: /Clear Cache and Reset/ })).toBeTruthy();
  });

  it('navigates to the emergency reset card after an online press', async () => {
    const boundary = renderBoundary(<Thrower />);
    const location = { href: '', pathname: '/herd/', hash: '', search: '' };
    Object.defineProperty(window, 'location', {
      value: location,
      configurable: true,
      writable: true,
    });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Clear Cache and Reset/ }));
    });

    await waitFor(() => expect(mocks.purgeStaleBrowserCaches).toHaveBeenCalledTimes(1));
    expect(mocks.markCleanSessionExit).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(location.href).toBe('/herd/?emergency_reset=true'));
    expect(boundary.current?.state.feedback).toBeNull();
  });

  it('shows the network sentence if navigation fails after an online press', async () => {
    const boundary = renderBoundary(<Thrower />);
    const location = {
      pathname: '/herd/',
      get href() {
        return '';
      },
      set href(_value: string) {
        throw new Error('navigation blocked');
      },
    };
    Object.defineProperty(window, 'location', {
      value: location,
      configurable: true,
      writable: true,
    });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Clear Cache and Reset/ }));
    });

    await waitFor(() => expect(boundary.current?.state.feedback).toBe(CRASH_RESET_OFFLINE_MESSAGE));
    expect(mocks.purgeStaleBrowserCaches).toHaveBeenCalledTimes(1);
    expect(mocks.markCleanSessionExit).toHaveBeenCalledTimes(1);
    expect(screen.getByText(CRASH_RESET_OFFLINE_MESSAGE)).toBeTruthy();
  });

  it('stays on the crash screen with the network sentence if the network drops during purge', async () => {
    const boundary = renderBoundary(<Thrower />);
    const location = { href: '', pathname: '/herd/', hash: '', search: '' };
    Object.defineProperty(window, 'location', {
      value: location,
      configurable: true,
      writable: true,
    });
    mocks.purgeStaleBrowserCaches.mockImplementation(async () => {
      setOnline(false);
    });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Clear Cache and Reset/ }));
    });

    await waitFor(() => expect(boundary.current?.state.feedback).toBe(CRASH_RESET_OFFLINE_MESSAGE));
    expect(location.href).toBe('');
    expect(mocks.markCleanSessionExit).not.toHaveBeenCalled();
    expect(screen.getByText(CRASH_RESET_OFFLINE_MESSAGE)).toBeTruthy();
  });

  it('starts with no data or photos attached and says so beside each box', async () => {
    const boundary = renderBoundary(<Thrower />);

    const dataBox = screen.getByRole('checkbox', {
      name: /Include a copy of my offline herd/i,
    }) as HTMLInputElement;
    expect(dataBox.checked).toBe(false);
    expect(screen.queryByRole('checkbox', { name: /Include animal photos/ })).toBeNull();
    expect(screen.getByRole('button', { name: /Send Bug Report \(\.ZIP\)/ })).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Send Bug Report \+ Data/ })).toBeNull();
    expect(screen.getByText(/optional, off by default/i)).toBeTruthy();
    expect(screen.getByText(/Records and photos are added only if you tick/i)).toBeTruthy();

    mocks.buildSupportBundleZipOffThread.mockResolvedValue({
      filename: 'pedigree-error-logs-test.zip',
      bytes: new Uint8Array([1, 2, 3]),
      logCount: 2,
      animalCount: 0,
      includedData: false,
      includedPhotos: false,
    });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Download Report \(\.ZIP\)/ }));
    });

    await waitFor(() => expect(mocks.buildSupportBundleZipOffThread).toHaveBeenCalled());
    expect(mocks.buildSupportBundleZipOffThread).toHaveBeenCalledWith(
      expect.objectContaining({ includeData: false, includePhotos: false })
    );
    await waitFor(() =>
      expect(boundary.current?.state.feedback).toBe(
        'Saved pedigree-error-logs-test.zip (2 log entries).'
      )
    );
  });

  it('keeps photos off by default when the crash looks like memory pressure', () => {
    mocks.isMemoryLikeError.mockReturnValue(true);

    render(
      <CrashErrorBoundary>
        <Thrower />
      </CrashErrorBoundary>
    );

    expect(screen.getByText(/Low memory/)).toBeTruthy();
    const dataBox = screen.getByRole('checkbox', {
      name: /Include a copy of my offline herd/i,
    }) as HTMLInputElement;
    expect(dataBox.checked).toBe(false);
    fireEvent.click(dataBox);
    const photos = screen.getByRole('checkbox', {
      name: /Include animal photos/,
    }) as HTMLInputElement;
    expect(photos.checked).toBe(false);
    fireEvent.click(photos);
    expect(photos.checked).toBe(true);
    fireEvent.click(dataBox);
    expect(screen.queryByRole('checkbox', { name: /Include animal photos/ })).toBeNull();
  });

  it('names the exported bundle and offers an addressed email draft', async () => {
    const boundary = renderBoundary(<Thrower />);
    mocks.buildSupportBundleZipOffThread.mockResolvedValue({
      filename: 'pedigree-error-logs-test.zip',
      bytes: new Uint8Array([1, 2, 3]),
      logCount: 2,
      animalCount: 0,
      includedData: false,
      includedPhotos: false,
    });

    const includeData = screen.getByRole('checkbox', {
      name: /Include a copy of my offline herd/i,
    }) as HTMLInputElement;
    if (includeData.checked) fireEvent.click(includeData);
    fireEvent.change(screen.getByLabelText(/Recipient Email/), {
      target: { value: 'owner@example.test' },
    });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Download Report \(\.ZIP\)/ }));
    });

    await waitFor(() =>
      expect(boundary.current?.state.feedback).toBe('Saved pedigree-error-logs-test.zip (2 log entries).')
    );
    expect(screen.getByText('Saved pedigree-error-logs-test.zip (2 log entries).')).toBeTruthy();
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
    const boundary = renderBoundary(<Thrower />);
    mocks.shareBinaryFileOrDownload.mockResolvedValue('shared');
    mocks.buildSupportBundleZipOffThread.mockResolvedValue({
      filename: 'pedigree-error-logs-test.zip',
      bytes: new Uint8Array([1, 2, 3]),
      logCount: 2,
      animalCount: 0,
      includedData: true,
      includedPhotos: true,
    });

    fireEvent.change(screen.getByLabelText(/Recipient Email/), {
      target: { value: 'owner@example.test' },
    });
    fireEvent.click(
      screen.getByRole('checkbox', { name: /Include a copy of my offline herd/i })
    );

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Send Bug Report \+ Data/ }));
    });

    await waitFor(() =>
      expect(boundary.current?.state.feedback).toBe(
        'Opened share sheet with pedigree-error-logs-test.zip. You can send the bug report directly to owner@example.test.'
      )
    );
    expect(
      screen.getByText(
        'Opened share sheet with pedigree-error-logs-test.zip. You can send the bug report directly to owner@example.test.'
      )
    ).toBeTruthy();
    expect(mocks.shareBinaryFileOrDownload).toHaveBeenCalledWith(
      expect.objectContaining({
        text: 'Bug report logs and herd data for owner@example.test',
      })
    );
  });

  it('says the share sheet was cancelled and that no file was saved', async () => {
    const boundary = renderBoundary(<Thrower />);
    mocks.shareBinaryFileOrDownload.mockResolvedValue('cancelled');
    mocks.buildSupportBundleZipOffThread.mockResolvedValue({
      filename: 'pedigree-error-logs-test.zip',
      bytes: new Uint8Array([1, 2, 3]),
      logCount: 2,
      animalCount: 0,
      includedData: false,
      includedPhotos: false,
    });

    const includeData = screen.getByRole('checkbox', {
      name: /Include a copy of my offline herd/i,
    }) as HTMLInputElement;
    if (includeData.checked) fireEvent.click(includeData);

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Download Report \(\.ZIP\)/ }));
    });

    await waitFor(() =>
      expect(boundary.current?.state.feedback).toBe('Share sheet canceled — no file was saved.')
    );
    expect(screen.getByText('Share sheet canceled — no file was saved.')).toBeTruthy();
  });

  it('says why the text log could not be written', async () => {
    const boundary = renderBoundary(<Thrower />);
    mocks.downloadTextFile.mockRejectedValue(new Error('the download was blocked'));

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Logs Only \(\.TXT\)/ }));
    });

    await waitFor(() => expect(boundary.current?.state.feedback).toBe('the download was blocked'));
    expect(screen.getByText('the download was blocked')).toBeTruthy();
  });

  it('downloads the text log file and names it in the feedback', async () => {
    const boundary = renderBoundary(<Thrower />);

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
    await waitFor(() =>
      expect(boundary.current?.state.feedback).toMatch(
        new RegExp(`^Saved ${filename.replace(/\./g, '\\.')}`)
      )
    );
    expect(
      screen.getByText(new RegExp(`Saved ${filename.replace(/\./g, '\\.')}`))
    ).toBeTruthy();
  });

  it('CRASH-REPORT-6: keeps the typed keeper action in the crash TXT report and ZIP request', async () => {
    renderBoundary(<Thrower />);
    mocks.buildSupportBundleZipOffThread.mockResolvedValue({
      filename: 'pedigree-error-logs-test.zip',
      bytes: new Uint8Array([1, 2, 3]),
      logCount: 2,
      animalCount: 0,
      includedData: false,
      includedPhotos: false,
    });

    const actionBox = await screen.findByLabelText(/What were you doing\?/i);
    expect(screen.getByText(/Optional\. Type what you did\. It goes in the report\./)).toBeTruthy();
    fireEvent.change(actionBox, {
      target: { value: 'I tapped Save animal when the screen went blank.' },
    });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Logs Only \(\.TXT\)/ }));
    });
    await waitFor(() => expect(mocks.downloadTextFile).toHaveBeenCalledTimes(1));
    const txt = mocks.downloadTextFile.mock.calls[0][1] as string;
    expect(txt).toContain('What you were doing: I tapped Save animal when the screen went blank.');

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Download Report \(\.ZIP\)/ }));
    });
    await waitFor(() => expect(mocks.buildSupportBundleZipOffThread).toHaveBeenCalled());
    expect(mocks.buildSupportBundleZipOffThread).toHaveBeenCalledWith(
      expect.objectContaining({ keeperAction: 'I tapped Save animal when the screen went blank.' })
    );
  });
});
