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

import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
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

vi.mock('@utils/webFileActions', () => ({
  downloadTextFile: vi.fn(async () => undefined),
}));

import { DevelopmentErrorBoundary } from '../DevelopmentErrorBoundary';
import { downloadTextFile } from '@utils/webFileActions';
import {
  RouteChunkError,
  RouteErrorBoundary,
  configureLazyRouteDefaults,
  resetFailedRouteChunksForTests,
  resetLazyRouteDefaults,
} from '@utils/lazyRoute';

let shouldThrow = false;

function MaybeBoom(): ReactNode {
  if (shouldThrow) throw new Error('kaboom in developer tools');
  return <p>developer panel ready</p>;
}

async function renderBoundary() {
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
  await act(async () => {
    await import('../DevelopmentErrorBoundaryImpl');
  });
  return { ...view, onExitToSettings, onExitToHome };
}

afterEach(() => {
  cleanup();
  shouldThrow = false;
  resetLazyRouteDefaults();
  resetFailedRouteChunksForTests();
  vi.restoreAllMocks();
  vi.clearAllMocks();
});

describe('DevelopmentErrorBoundary', () => {
  it('renders its children while nothing has failed', async () => {
    await renderBoundary();
    expect(screen.getByText('developer panel ready')).toBeTruthy();
    expect(diagnostics.recordReactCrash).not.toHaveBeenCalled();
  });

  it('traps a child fault, records it and shows the recovery screen', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    shouldThrow = true;
    await renderBoundary();

    expect(screen.getByRole('alert')).toBeTruthy();
    expect(screen.getByText('kaboom in developer tools')).toBeTruthy();
    expect(screen.getByText(/Isolated Error/)).toBeTruthy();
    expect(diagnostics.recordReactCrash).toHaveBeenCalledTimes(1);
    expect(diagnostics.recordReactCrash.mock.calls[0][0]).toBeInstanceOf(Error);
    consoleError.mockRestore();
  });

  it('passes a route chunk update failure to the outer refresh notice instead of the crash panel', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const onReactCrash = vi.fn();
    configureLazyRouteDefaults({ onReactCrash });
    const MissingAdminChunk = () => {
      throw new RouteChunkError('Admin', 'AdminScreen-uVPd_qko.js', true);
    };

    await act(async () => {
      render(
        <RouteErrorBoundary routeLabel="Admin" routeKey="admin">
          <DevelopmentErrorBoundary onExitToSettings={vi.fn()} onExitToHome={vi.fn()}>
            <MissingAdminChunk />
          </DevelopmentErrorBoundary>
        </RouteErrorBoundary>
      );
      await import('../DevelopmentErrorBoundaryImpl');
    });

    expect(screen.getByRole('status')).toBeTruthy();
    expect(screen.getByText(/Admin could not open/i)).toBeTruthy();
    expect(screen.getByText(/could not load because the app has been updated/i)).toBeTruthy();
    expect(screen.getByText('Reload to update')).toBeTruthy();
    expect(screen.queryByText(/Diagnostic Panel Hit an Isolated Error/i)).toBeNull();
    expect(diagnostics.recordReactCrash).not.toHaveBeenCalled();
    expect(onReactCrash).not.toHaveBeenCalled();
  });

  it('toggles the technical stack trace and exits to settings or home', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    shouldThrow = true;
    const harness = await renderBoundary();

    fireEvent.click(screen.getByRole('button', { name: /Show Technical Stack Trace/ }));
    expect(screen.getByRole('button', { name: /Hide Technical Stack Trace/ })).toBeTruthy();
    expect(screen.getAllByText(/kaboom in developer tools/).length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole('button', { name: /Back to Settings/ }));
    expect(harness.onExitToSettings).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: /All Species Home/ }));
    expect(harness.onExitToHome).toHaveBeenCalledTimes(1);
  });

  it('retries the panel and renders the children again once the fault is gone', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    shouldThrow = true;
    await renderBoundary();

    shouldThrow = false;
    fireEvent.click(screen.getByRole('button', { name: /Retry Developer Panel/ }));

    expect(screen.getByText('developer panel ready')).toBeTruthy();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('downloads the crash log through webFileActions and reports the entry count', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    shouldThrow = true;
    await renderBoundary();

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

  it('CRASH-REPORT-6: puts the typed keeper action in the Developer crash TXT report', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    shouldThrow = true;
    await renderBoundary();

    const actionBox = await screen.findByLabelText(/What were you doing\?/i);
    expect(screen.getByText(/Optional\. Type what you did\. It goes in the report\./)).toBeTruthy();
    fireEvent.change(actionBox, { target: { value: 'I opened Self-Check Reports.' } });
    fireEvent.click(screen.getByRole('button', { name: /Download Crash Logs/ }));

    await waitFor(() => expect(downloadTextFile).toHaveBeenCalled());
    const content = vi.mocked(downloadTextFile).mock.calls.at(-1)?.[1] as string;
    expect(content).toContain('What you were doing: I opened Self-Check Reports.');
  });
});
