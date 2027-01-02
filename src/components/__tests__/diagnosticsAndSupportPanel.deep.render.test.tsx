/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Diagnostics & support panel deep render tests (part).
 */

// @vitest-environment jsdom

import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetDiagnosticsPort, setDiagnosticsPort } from '../../app/ports/diagnostics';
import type { DiagnosticQuotaPreflightResult, StorageProtectionStatus } from '../../app/ports/storageProtection';
import {
  mocks,
  diagnosticsPort,
  logEntry,
  deferred,
  snapshotWith,
  tierOneController,
  buildPanelProps,
  resetDiagnosticsTestState,
} from './diagnosticsAndSupportPanel.deep.helper';
import { DiagnosticsAndSupportPanel } from '../DiagnosticsAndSupportPanel';

beforeEach(() => {
  resetDiagnosticsTestState();
  setDiagnosticsPort(diagnosticsPort);
});

afterEach(() => {
  cleanup();
  resetDiagnosticsPort();
  vi.clearAllMocks();
});

async function settleRefresh(listCallsBefore: number, summaryCallsBefore: number): Promise<void> {
  await waitFor(() =>
    expect(mocks.listDiagnosticLogs.mock.calls.length).toBeGreaterThan(listCallsBefore)
  );
  await waitFor(() =>
    expect(mocks.getDiagnosticSummary.mock.calls.length).toBeGreaterThan(summaryCallsBefore)
  );
  await act(async () => {
    await Promise.all(
      mocks.listDiagnosticLogs.mock.results
        .slice(listCallsBefore)
        .map((result) => Promise.resolve(result.value))
    );
    await Promise.all(
      mocks.getDiagnosticSummary.mock.results
        .slice(summaryCallsBefore)
        .map((result) => Promise.resolve(result.value))
    );
    await Promise.resolve();
  });
}

function renderPanel(
  overrides: Partial<React.ComponentProps<typeof DiagnosticsAndSupportPanel>> = {}
) {
  const snapshot = overrides.snapshot ?? snapshotWith();
  const props = buildPanelProps(snapshot, overrides);
  const { onHydrateSnapshotForExport } = props;
  const utils = render(<DiagnosticsAndSupportPanel {...props} />);
  return {
    ...utils,
    snapshot,
    onHydrateSnapshotForExport,
    onAnalyzePhotoFootprint: props.onAnalyzePhotoFootprint,
    onPruneOrphanPhotos: props.onPruneOrphanPhotos,
    onReoptimizeOversizedPhotos: props.onReoptimizeOversizedPhotos,
    onPruneFullResPhotoPayloads: props.onPruneFullResPhotoPayloads,
  };
}

describe('DiagnosticsAndSupportPanel log tools', () => {
  it('renders live metrics, filters the viewer and expands a log row', async () => {
    mocks.state.entries = [
      logEntry(),
      logEntry({
        id: 'log-error',
        level: 'error',
        category: 'react',
        message: 'Render crashed',
        stack: 'Error: boom\n    at Component',
        componentStack: 'in <AnimalEditor />',
        details: '{"route":"/herd"}',
      }),
      logEntry({
        id: 'log-memory',
        level: 'warn',
        category: 'memory',
        message: 'Heap pressure',
        memory: {
          usedHeapBytes: 400 * 1024 * 1024,
          totalHeapBytes: 512 * 1024 * 1024,
          heapLimitBytes: 512 * 1024 * 1024,
          heapPercent: 78.1,
          deviceMemoryGb: 8,
        },
      }),
    ];
    renderPanel();

    await waitFor(() =>
      expect(screen.getByRole('button', { name: /Inspect Captured Logs \(3\)/i })).toBeTruthy()
    );
    expect(screen.getByText(/\(10\.2%\)/)).toBeTruthy();
    expect(screen.getByText(/Limit: /)).toBeTruthy();
    expect(screen.getByText('Stored Logs')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Inspect Captured Logs \(3\)/i }));

    expect(screen.getByRole('button', { name: /Errors & Crashes \(1\)/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Memory \(1\)/i })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Memory \(1\)/i }));
    expect(screen.getByText('Heap pressure')).toBeTruthy();
    expect(screen.queryByText('Render crashed')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /Errors & Crashes \(1\)/i }));
    expect(screen.getByText('Render crashed')).toBeTruthy();
    expect(screen.queryByText('App opened cleanly')).toBeNull();

    fireEvent.click(screen.getByText('Render crashed'));
    expect(screen.getByText(/Error: boom/)).toBeTruthy();
    expect(screen.getByText(/in <AnimalEditor \/>/)).toBeTruthy();
    expect(screen.getByText('{"route":"/herd"}')).toBeTruthy();

    fireEvent.click(screen.getByText('Render crashed'));
    expect(screen.queryByText(/Error: boom/)).toBeNull();
  });

  it('toggles verbose logging and changes the retention window', async () => {
    renderPanel();
    await waitFor(() => expect(mocks.listDiagnosticLogs).toHaveBeenCalled());

    fireEvent.click(screen.getByLabelText(/Verbose logging/i));
    await waitFor(() =>
      expect(mocks.updateDiagnosticConfig).toHaveBeenCalledWith({ verboseEnabled: true })
    );
    await waitFor(() =>
      expect(mocks.logDiagnosticEvent).toHaveBeenCalledWith(
        expect.objectContaining({ message: expect.stringMatching(/Verbose diagnostic logging enabled/i) })
      )
    );

    const listCallsBefore = mocks.listDiagnosticLogs.mock.calls.length;
    const summaryCallsBefore = mocks.getDiagnosticSummary.mock.calls.length;
    fireEvent.click(screen.getByRole('button', { name: '3 Days' }));
    await waitFor(() =>
      expect(mocks.updateDiagnosticConfig).toHaveBeenCalledWith({ retentionDays: 3 })
    );
    await settleRefresh(listCallsBefore, summaryCallsBefore);
    expect(screen.getByRole('button', { name: '3 Days' }).getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByText(/low-memory notes for 3 days/i)).toBeTruthy();
  });

  it('records a manual test log and clears the log store only after confirmation', async () => {
    mocks.state.entries = [logEntry()];
    renderPanel();
    await waitFor(() =>
      expect(screen.getByRole('button', { name: /Inspect Captured Logs \(1\)/i })).toBeTruthy()
    );

    const listCallsBeforeTestLog = mocks.listDiagnosticLogs.mock.calls.length;
    const summaryCallsBeforeTestLog = mocks.getDiagnosticSummary.mock.calls.length;
    fireEvent.click(screen.getByRole('button', { name: 'Test Log' }));
    await waitFor(() =>
      expect(mocks.logDiagnosticEvent).toHaveBeenCalledWith(
        expect.objectContaining({ message: expect.stringMatching(/Manual diagnostic test log/i) })
      )
    );
    await settleRefresh(listCallsBeforeTestLog, summaryCallsBeforeTestLog);

    fireEvent.click(screen.getByRole('button', { name: /Clear Logs/i }));
    expect(mocks.clearAllDiagnosticLogs).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(mocks.clearAllDiagnosticLogs).not.toHaveBeenCalled();

    const clearAnswer = deferred<undefined>();
    mocks.clearAllDiagnosticLogs.mockImplementationOnce(() => {
      mocks.state.entries = [];
      return clearAnswer.promise;
    });
    const listCallsBeforeClear = mocks.listDiagnosticLogs.mock.calls.length;
    const summaryCallsBeforeClear = mocks.getDiagnosticSummary.mock.calls.length;
    fireEvent.click(screen.getByRole('button', { name: /Clear Logs/i }));
    fireEvent.click(screen.getByRole('button', { name: /Confirm Clear \(1\)/i }));
    await waitFor(() => expect(mocks.clearAllDiagnosticLogs).toHaveBeenCalledTimes(1));
    expect(mocks.clearAllDiagnosticLogs.mock.results[0]?.value).toBe(clearAnswer.promise);
    await act(async () => {
      clearAnswer.resolve(undefined);
      await clearAnswer.promise;
    });
    await settleRefresh(listCallsBeforeClear, summaryCallsBeforeClear);
    expect(screen.getByRole('button', { name: /Inspect Captured Logs \(0\)/i })).toBeTruthy();
  });

  it('shows the emergency trace banner and opens native wrapper diagnostics', async () => {
    mocks.state.entries = [logEntry(), logEntry({ id: 'log-2' })];
    mocks.state.emergencyCount = 2;
    mocks.state.nativeBridge = true;
    mocks.bridgeState.shellType = 'android-webview';
    renderPanel();

    await waitFor(() =>
      expect(screen.getByText(/Emergency Session Trace Active \(2\)/i)).toBeTruthy()
    );

    fireEvent.click(screen.getByRole('button', { name: /Android Wrapper Diagnostics/i }));
    expect(mocks.bridgeState.devPanelOpened).toBe(1);
  });

  it('reports native container metadata, including an old WebView fallback', () => {
    const nativeStatus: StorageProtectionStatus = {
      supported: true,
      persisted: false,
      usageBytes: 4096,
      quotaBytes: 10 * 1024 * 1024,
      percentUsed: 0.04,
      checkedAtIso: '2026-11-29T10:00:00.000Z',
      isNativeWrapper: true,
      nativeContainerInfo: {
        webViewPackage: 'com.android.webview',
        webViewVersion: '4.0.0',
        webViewMajorVersion: 104,
        opfsSupportedInWebView: false,
        vaultSnapshotCount: 3,
        vaultTotalBytes: 2 * 1024,
        lastVaultBackupAt: '2026-11-28T22:00:00.000Z',
      },
    };
    mocks.bridgeState.shellType = 'android-webview';
    renderPanel({ storageStatus: nativeStatus });

    expect(screen.getByText(/navigator.storage.persisted\(\) = false/i)).toBeTruthy();
    expect(screen.getByText(/Older WebView detected.*Device Storage is limited/i)).toBeTruthy();
    expect(screen.getByText(/Native Backup Vault: 3 snapshot\(s\)/i)).toBeTruthy();
    expect(screen.getByText(/last 2026-11-28T22:00:00.000Z/i)).toBeTruthy();
  });
});

describe('DiagnosticsAndSupportPanel exports', () => {
  it('downloads the TXT and JSON error logs with state context', async () => {
    mocks.state.entries = [logEntry({ level: 'error', message: 'Broken save' })];
    renderPanel();
    await waitFor(() => expect(mocks.listDiagnosticLogs).toHaveBeenCalled());

    const txtAnswer = deferred<undefined>();
    mocks.downloadTextFile.mockReturnValueOnce(txtAnswer.promise);
    fireEvent.click(screen.getByRole('button', { name: /Save Self-Check Report \(\.TXT\)/i }));
    await waitFor(() => expect(mocks.downloadTextFile).toHaveBeenCalledTimes(1));
    expect(mocks.downloadTextFile.mock.results[0]?.value).toBe(txtAnswer.promise);
    const [txtName, txtContent, txtMime] = mocks.downloadTextFile.mock.calls[0];
    expect(txtName).toMatch(/^pedigree-error-logs-.*\.txt$/);
    expect(txtMime).toBe('text/plain');
    expect(txtContent).toContain('Broken save');
    await act(async () => {
      txtAnswer.resolve(undefined);
      await txtAnswer.promise;
    });
    expect(screen.getByRole('status').textContent).toMatch(/Saved .*\.txt/i);

    const jsonAnswer = deferred<undefined>();
    mocks.downloadTextFile.mockReturnValueOnce(jsonAnswer.promise);
    fireEvent.click(screen.getByRole('button', { name: /Save Self-Check Report \(\.JSON\)/i }));
    await waitFor(() => expect(mocks.downloadTextFile).toHaveBeenCalledTimes(2));
    expect(mocks.downloadTextFile.mock.results[1]?.value).toBe(jsonAnswer.promise);
    const [jsonName, jsonContent, jsonMime] = mocks.downloadTextFile.mock.calls[1];
    expect(jsonName).toMatch(/^pedigree-error-logs-.*\.json$/);
    expect(jsonMime).toBe('application/json');
    expect(() => JSON.parse(jsonContent)).not.toThrow();
    await act(async () => {
      jsonAnswer.resolve(undefined);
      await jsonAnswer.promise;
    });
  });

  it('puts the typed keeper action in the TXT, JSON and both ZIP report downloads', async () => {
    mocks.state.entries = [logEntry({ level: 'error', message: 'Broken save' })];
    renderPanel();
    await waitFor(() => expect(mocks.listDiagnosticLogs).toHaveBeenCalled());

    const action = 'Adding a rabbit called Clover';
    const box = screen.getByLabelText(/What were you doing/i) as HTMLTextAreaElement;
    expect(box.required).toBe(false);
    fireEvent.change(box, { target: { value: action } });

    fireEvent.click(screen.getByRole('button', { name: /Save Self-Check Report \(\.TXT\)/i }));
    await waitFor(() => expect(mocks.downloadTextFile).toHaveBeenCalledTimes(1));
    const [, txtContent] = mocks.downloadTextFile.mock.calls[0];
    expect(txtContent).toContain('What you were doing:');
    expect(txtContent).toContain(action);
    await waitFor(() => expect(screen.getByRole('status').textContent).toMatch(/Saved .*\.txt/i));

    fireEvent.click(screen.getByRole('button', { name: /Save Self-Check Report \(\.JSON\)/i }));
    await waitFor(() => expect(mocks.downloadTextFile).toHaveBeenCalledTimes(2));
    const [, jsonContent] = mocks.downloadTextFile.mock.calls[1];
    expect(JSON.parse(jsonContent)).toMatchObject({ whatYouWereDoing: action });
    await waitFor(() => expect(screen.getByRole('status').textContent).toMatch(/Saved .*\.json/i));

    const dataBox = screen.getByLabelText(
      /Include a copy of my herd records and settings/i
    );
    fireEvent.click(dataBox);
    fireEvent.click(screen.getByRole('button', { name: /Save Troubleshooting Pack \+ Data \(\.ZIP\)/i }));
    await waitFor(() =>
      expect(mocks.buildBundle).toHaveBeenCalledWith(
        expect.objectContaining({ includeData: true, keeperAction: action })
      )
    );
    await waitFor(() => expect(mocks.downloadBinaryFile).toHaveBeenCalledTimes(1));

    fireEvent.click(dataBox);
    fireEvent.click(screen.getByRole('button', { name: /Save Troubleshooting Pack \(\.ZIP\)/i }));
    await waitFor(() =>
      expect(mocks.buildBundle).toHaveBeenCalledWith(
        expect.objectContaining({ includeData: false, keeperAction: action })
      )
    );
  });

  it('defaults to a logs-only bug report with workspace data and photos off', async () => {
    const { onHydrateSnapshotForExport } = renderPanel();

    const dataBox = screen.getByLabelText(
      /Include a copy of my herd records and settings/i
    ) as HTMLInputElement;
    expect(dataBox.checked).toBe(false);
    expect(screen.queryByLabelText(/Include photos/i)).toBeNull();
    expect(screen.getByRole('button', { name: /Save Troubleshooting Pack \(\.ZIP\)/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Share Troubleshooting Pack \(\.ZIP\)/i })).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Troubleshooting Pack \+ Data/i })).toBeNull();

    const binaryAnswer = deferred<undefined>();
    mocks.downloadBinaryFile.mockReturnValueOnce(binaryAnswer.promise);
    fireEvent.click(screen.getByRole('button', { name: /Save Troubleshooting Pack \(\.ZIP\)/i }));

    await waitFor(() => expect(mocks.downloadBinaryFile).toHaveBeenCalledTimes(1));
    expect(mocks.buildBundle).toHaveBeenCalledWith(
      expect.objectContaining({ includeData: false, includePhotos: false })
    );
    expect(onHydrateSnapshotForExport).not.toHaveBeenCalled();
    await act(async () => {
      binaryAnswer.resolve(undefined);
      await binaryAnswer.promise;
    });
    expect(screen.getByRole('status').textContent).not.toMatch(/animals/i);
  });

  it('hydrates the export snapshot and downloads a bundle with workspace data and photos after the keeper ticks both boxes', async () => {
    const { onHydrateSnapshotForExport, snapshot } = renderPanel();

    fireEvent.click(
      screen.getByLabelText(/Include a copy of my herd records and settings/i)
    );
    fireEvent.click(screen.getByLabelText(/Include photos/i));
    const binaryAnswer = deferred<undefined>();
    mocks.downloadBinaryFile.mockReturnValueOnce(binaryAnswer.promise);
    fireEvent.click(screen.getByRole('button', { name: /Save Troubleshooting Pack \+ Data \(\.ZIP\)/i }));

    await waitFor(() => expect(mocks.downloadBinaryFile).toHaveBeenCalledTimes(1));
    expect(mocks.downloadBinaryFile.mock.results[0]?.value).toBe(binaryAnswer.promise);
    const [filename, bytes, mime] = mocks.downloadBinaryFile.mock.calls[0];
    expect(filename).toBe('pedigree-support-bundle-2026.zip');
    expect(bytes.byteLength).toBe(2048);
    expect(mime).toBe('application/zip');
    expect(onHydrateSnapshotForExport).toHaveBeenCalledWith(snapshot);
    expect(mocks.buildBundle).toHaveBeenCalledWith(
      expect.objectContaining({ includeData: true, includePhotos: true })
    );

    await act(async () => {
      binaryAnswer.resolve(undefined);
      await binaryAnswer.promise;
    });
    expect(screen.getByRole('status').textContent).toMatch(/Saved .* 4 animals/i);
    expect(screen.queryByRole('link')).toBeNull();

    fireEvent.click(
      screen.getByLabelText(/Include a copy of my herd records and settings/i)
    );
    expect(screen.getByRole('button', { name: /Share Troubleshooting Pack \(\.ZIP\)/i })).toBeTruthy();
    expect(screen.queryByLabelText(/Include photos/i)).toBeNull();
  });

  it('shares the bundle and reports a cancelled share sheet', async () => {
    mocks.state.shareMode = 'shared';
    renderPanel();

    const sharedAnswer = deferred<typeof mocks.state.shareMode>();
    mocks.shareBinaryFileOrDownload.mockReturnValueOnce(sharedAnswer.promise);
    fireEvent.click(screen.getByRole('button', { name: /Share Troubleshooting Pack \(\.ZIP\)/i }));

    await waitFor(() => expect(mocks.shareBinaryFileOrDownload).toHaveBeenCalledTimes(1));
    expect(mocks.shareBinaryFileOrDownload.mock.results[0]?.value).toBe(sharedAnswer.promise);
    await act(async () => {
      sharedAnswer.resolve('shared');
      await sharedAnswer.promise;
    });
    expect(screen.getByRole('status').textContent).toMatch(/Opened Share Sheet with/i);
    expect(mocks.downloadBinaryFile).not.toHaveBeenCalled();

    fireEvent.click(
      screen.getByLabelText(/Include a copy of my herd records and settings/i)
    );
    mocks.state.shareMode = 'cancelled';
    const cancelledAnswer = deferred<typeof mocks.state.shareMode>();
    mocks.shareBinaryFileOrDownload.mockReturnValueOnce(cancelledAnswer.promise);
    fireEvent.click(screen.getByRole('button', { name: /Share Troubleshooting Pack \+ Data \(\.ZIP\)/i }));

    await waitFor(() => expect(mocks.shareBinaryFileOrDownload).toHaveBeenCalledTimes(2));
    expect(mocks.shareBinaryFileOrDownload.mock.results[1]?.value).toBe(cancelledAnswer.promise);
    await act(async () => {
      cancelledAnswer.resolve('cancelled');
      await cancelledAnswer.promise;
    });
    expect(screen.getByRole('status').textContent).toMatch(/Share sheet canceled/i);
  });

  it('confirms a heavy bundle on a tier-1 device and can drop the photos instead', async () => {
    renderPanel({ deviceCapability: tierOneController() });

    fireEvent.click(
      screen.getByLabelText(/Include a copy of my herd records and settings/i)
    );
    fireEvent.click(screen.getByLabelText(/Include photos/i));
    fireEvent.click(screen.getByRole('button', { name: /Save Troubleshooting Pack \+ Data \(\.ZIP\)/i }));
    await waitFor(() => expect(screen.getByText(/Memory Caution for Older or Lower-Memory Device/i)).toBeTruthy());
    expect(mocks.buildBundle).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: /Untick Photos \(Safer \.ZIP\)/i }));
    expect(
      (screen.getByLabelText(/Include photos/i) as HTMLInputElement).checked
    ).toBe(false);

    fireEvent.click(screen.getByRole('button', { name: /Save Troubleshooting Pack \+ Data \(\.ZIP\)/i }));
    await waitFor(() => expect(mocks.downloadBinaryFile).toHaveBeenCalled());
    expect(mocks.buildBundle).toHaveBeenCalledWith(
      expect.objectContaining({ includeData: true, includePhotos: false })
    );
  });

  it('warns before continuing on a tight quota and can cancel or drop photos', async () => {
    mocks.state.quota = 'confirm';
    renderPanel();

    fireEvent.click(
      screen.getByLabelText(/Include a copy of my herd records and settings/i)
    );
    fireEvent.click(screen.getByLabelText(/Include photos/i));
    const firstQuota = deferred<DiagnosticQuotaPreflightResult>();
    mocks.verifyQuota.mockReturnValueOnce(firstQuota.promise);
    fireEvent.click(screen.getByRole('button', { name: /Save Troubleshooting Pack \+ Data \(\.ZIP\)/i }));
    await waitFor(() => expect(mocks.verifyQuota).toHaveBeenCalledTimes(1));
    expect(mocks.verifyQuota.mock.results[0]?.value).toBe(firstQuota.promise);
    await act(async () => {
      firstQuota.resolve(mocks.quotaResult());
      await firstQuota.promise;
    });
    expect(screen.getByText(/Storage is nearly full/i)).toBeTruthy();
    expect(mocks.buildBundle).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByText(/Storage is nearly full/i)).toBeNull();

    const secondQuota = deferred<DiagnosticQuotaPreflightResult>();
    mocks.verifyQuota.mockReturnValueOnce(secondQuota.promise);
    fireEvent.click(screen.getByRole('button', { name: /Save Troubleshooting Pack \+ Data \(\.ZIP\)/i }));
    await waitFor(() => expect(mocks.verifyQuota).toHaveBeenCalledTimes(2));
    expect(mocks.verifyQuota.mock.results[1]?.value).toBe(secondQuota.promise);
    await act(async () => {
      secondQuota.resolve(mocks.quotaResult());
      await secondQuota.promise;
    });
    expect(screen.getByText(/Storage is nearly full/i)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Untick Photos to Save Space/i }));
    expect(
      (screen.getByLabelText(/Include photos/i) as HTMLInputElement).checked
    ).toBe(false);

    const thirdQuota = deferred<DiagnosticQuotaPreflightResult>();
    mocks.verifyQuota.mockReturnValueOnce(thirdQuota.promise);
    fireEvent.click(screen.getByRole('button', { name: /Save Troubleshooting Pack \+ Data \(\.ZIP\)/i }));
    await waitFor(() => expect(mocks.verifyQuota).toHaveBeenCalledTimes(3));
    expect(mocks.verifyQuota.mock.results[2]?.value).toBe(thirdQuota.promise);
    await act(async () => {
      thirdQuota.resolve(mocks.quotaResult());
      await thirdQuota.promise;
    });
    expect(screen.getByText(/Storage is nearly full/i)).toBeTruthy();

    const downloadAnswer = deferred<undefined>();
    mocks.downloadBinaryFile.mockReturnValueOnce(downloadAnswer.promise);
    const fourthQuota = deferred<DiagnosticQuotaPreflightResult>();
    mocks.verifyQuota.mockReturnValueOnce(fourthQuota.promise);
    fireEvent.click(screen.getByRole('button', { name: /Make the File Anyway/i }));
    await waitFor(() => expect(mocks.verifyQuota).toHaveBeenCalledTimes(4));
    expect(mocks.verifyQuota.mock.results[3]?.value).toBe(fourthQuota.promise);
    await act(async () => {
      fourthQuota.resolve(mocks.quotaResult());
      await fourthQuota.promise;
    });
    await waitFor(() => expect(mocks.downloadBinaryFile).toHaveBeenCalledTimes(1));
    expect(mocks.downloadBinaryFile.mock.results[0]?.value).toBe(downloadAnswer.promise);
    await act(async () => {
      downloadAnswer.resolve(undefined);
      await downloadAnswer.promise;
    });
  });

  it('reports a blocked quota and both bundle failure modes', async () => {
    mocks.state.quota = 'blocked';
    renderPanel();

    const blockedQuota = deferred<DiagnosticQuotaPreflightResult>();
    mocks.verifyQuota.mockReturnValueOnce(blockedQuota.promise);
    fireEvent.click(screen.getByRole('button', { name: /Save Troubleshooting Pack \(\.ZIP\)/i }));
    await waitFor(() => expect(mocks.verifyQuota).toHaveBeenCalledTimes(1));
    expect(mocks.verifyQuota.mock.results[0]?.value).toBe(blockedQuota.promise);
    await act(async () => {
      blockedQuota.resolve(mocks.quotaResult());
      await blockedQuota.promise;
    });
    expect(screen.getByRole('status').textContent).toMatch(/Not enough storage for this bundle/i);
    expect(mocks.buildBundle).not.toHaveBeenCalled();

    mocks.state.quota = 'ok';
    mocks.state.bundleError = new Error('Browser storage quota exceeded while zipping');
    const failingBundleCalls = mocks.buildBundle.mock.calls.length;
    fireEvent.click(screen.getByRole('button', { name: /Save Troubleshooting Pack \(\.ZIP\)/i }));
    // The bundle port rejecting is the signal; both status sentences are read after it.
    await waitFor(() =>
      expect(mocks.buildBundle.mock.calls.length).toBe(failingBundleCalls + 1)
    );
    await act(async () => {
      await Promise.resolve(mocks.buildBundle.mock.results[failingBundleCalls]?.value).catch(
        () => undefined
      );
    });
    expect(screen.getByRole('status').textContent).toMatch(/Untick photos or use the smaller self-check report/i);

    mocks.state.bundleError = new Error('Worker unavailable');
    const workerFailureCalls = mocks.buildBundle.mock.calls.length;
    fireEvent.click(screen.getByRole('button', { name: /Save Troubleshooting Pack \(\.ZIP\)/i }));
    await waitFor(() =>
      expect(mocks.buildBundle.mock.calls.length).toBe(workerFailureCalls + 1)
    );
    await act(async () => {
      await Promise.resolve(mocks.buildBundle.mock.results[workerFailureCalls]?.value).catch(
        () => undefined
      );
    });
    expect(screen.getByRole('status').textContent).toContain('Worker unavailable');
    expect(mocks.logDiagnosticEvent).toHaveBeenCalledWith(
      expect.objectContaining({ message: expect.stringMatching(/Failed to create the troubleshooting pack/i) })
    );
  });
});
