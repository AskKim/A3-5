// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: When the developer panel crashes, this boundary traps the fault, offers a
 * retry, an exit and a crash-log download, and never takes the herd down with it.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `DevelopmentErrorBoundary` render/catch paths with the diagnostics port swapped for a fake:
 * child passthrough, the caught-fault screen, stack-trace toggle, retry, both exit buttons and the
 * crash-log export success and failure feedback.
 */

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';

const diagnostics = vi.hoisted(() => ({
  recordReactCrash: vi.fn(),
  listDiagnosticLogs: vi.fn(async () => []),
  getDiagnosticSummary: vi.fn(async () => ({
    totalEntries: 0,
    errorCount: 0,
    memoryWarningCount: 0,
    crashCount: 0,
    oldestEntryIso: null,
    newestEntryIso: null,
    currentMemory: {
      usedHeapBytes: null,
      totalHeapBytes: null,
      heapLimitBytes: null,
      heapPercent: null,
      deviceMemoryGb: null,
    },
    config: { verboseEnabled: true, retentionDays: 7, supportEmail: '' },
    sessionId: 'boundary-test',
    userAgent: 'vitest',
    platformInfo: 'jsdom',
  })),
}));

vi.mock('../../app/ports/diagnostics', () => ({
  getDiagnosticsPort: () => diagnostics,
}));

vi.mock('../../utils/webFileActions', () => ({
  downloadTextFile: vi.fn(async () => undefined),
}));

import { DevelopmentErrorBoundary } from '../DevelopmentErrorBoundary';
import { downloadTextFile } from '../../utils/webFileActions';

let shouldThrow = false;

function MaybeBoom(): ReactNode {
  if (shouldThrow) throw new Error('kaboom in developer tools');
  return <p>developer panel ready</p>;
}

function renderBoundary() {
  const onExitToSettings = vi.fn();
  const onExitToHome = vi.fn();
  const view = render(
    <DevelopmentErrorBoundary
      onExitToSettings={onExitToSettings}
      onExitToHome={onExitToHome}
    >
      <MaybeBoom />
    </DevelopmentErrorBoundary>
  );
  return { ...view, onExitToSettings, onExitToHome };
}

afterEach(() => {
  cleanup();
  shouldThrow = false;
  vi.restoreAllMocks();
  vi.clearAllMocks();
});

describe('DevelopmentErrorBoundary', () => {
  it('renders its children while nothing has failed', () => {
    renderBoundary();
    expect(screen.getByText('developer panel ready')).toBeTruthy();
    expect(diagnostics.recordReactCrash).not.toHaveBeenCalled();
  });

  it('traps a child fault, records it and shows the recovery screen', () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    shouldThrow = true;
    renderBoundary();

    expect(screen.getByRole('alert')).toBeTruthy();
    expect(screen.getByText('kaboom in developer tools')).toBeTruthy();
    expect(screen.getByText(/Isolated Error/)).toBeTruthy();
    expect(diagnostics.recordReactCrash).toHaveBeenCalledTimes(1);
    expect(diagnostics.recordReactCrash.mock.calls[0][0]).toBeInstanceOf(Error);
    consoleError.mockRestore();
  });

  it('toggles the technical stack trace and exits to settings or home', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    shouldThrow = true;
    const harness = renderBoundary();

    fireEvent.click(screen.getByRole('button', { name: /Show Technical Stack Trace/ }));
    expect(screen.getByRole('button', { name: /Hide Technical Stack Trace/ })).toBeTruthy();
    expect(screen.getAllByText(/kaboom in developer tools/).length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole('button', { name: /Back to Settings/ }));
    expect(harness.onExitToSettings).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: /All Species Home/ }));
    expect(harness.onExitToHome).toHaveBeenCalledTimes(1);
  });

  it('retries the panel and renders the children again once the fault is gone', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    shouldThrow = true;
    renderBoundary();

    shouldThrow = false;
    fireEvent.click(screen.getByRole('button', { name: /Retry Developer Panel/ }));

    expect(screen.getByText('developer panel ready')).toBeTruthy();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('downloads the crash log through webFileActions and reports the entry count', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    shouldThrow = true;
    renderBoundary();

    fireEvent.click(screen.getByRole('button', { name: /Download Crash Logs/ }));

    await waitFor(() =>
      expect(downloadTextFile).toHaveBeenCalledWith(
        expect.stringMatching(/^pedigree-development-fault-.*\.txt$/),
        expect.any(String),
        'text/plain'
      )
    );
    expect((await screen.findByRole('status')).textContent).toMatch(
      /Downloaded pedigree-development-fault-/
    );
  });

  it('reports the failure message when the crash log cannot be exported', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    shouldThrow = true;
    vi.mocked(downloadTextFile).mockRejectedValueOnce(new Error('disk is full'));
    renderBoundary();

    fireEvent.click(screen.getByRole('button', { name: /Download Crash Logs/ }));

    expect((await screen.findByRole('status')).textContent).toBe('disk is full');
  });
});
