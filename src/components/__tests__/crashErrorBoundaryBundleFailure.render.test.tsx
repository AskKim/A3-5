// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: When the crash screen cannot package a bug report, the button used to do
 * nothing visible. This case makes the packaging fail and proves the screen says it failed and why.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `CrashErrorBoundary` (`src/components/CrashErrorBoundary.tsx`) — the catch in
 * `handleExportOrSendBundle`. The boundary is put into its crashed state by a child that throws, the
 * data-inclusion box is turned off so the flow goes straight to packaging, and the off-thread ZIP
 * builder is made to reject. The assertion is on the visible feedback the owner actually reads.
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
}));

class Thrower extends Component<{ children?: ReactNode }> {
  render(): ReactNode {
    throw new Error('render blew up');
  }
}

const diagnosticsPort: DiagnosticsPort = {
  ...browserDiagnosticsPort,
  buildSupportBundleZipOffThread: mocks.buildSupportBundleZipOffThread,
  listDiagnosticLogs: mocks.listDiagnosticLogs,
  getDiagnosticSummary: mocks.getDiagnosticSummary,
  isMemoryLikeError: () => false,
  recordReactCrash: vi.fn(),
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
