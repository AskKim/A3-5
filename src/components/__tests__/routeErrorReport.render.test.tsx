// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: On the route error screen a keeper can download a report file with the app
 * version and running build, and the report carries no workspace data or animal photos.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `RouteErrorBoundary` report action with the diagnostics port and file actions mocked; exercises
 * the real shared builder through `runRecoveryReportAction` registered by `CrashErrorBoundary`.
 */

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { DiagnosticLogEntry, DiagnosticSummary } from '../../app/ports/diagnostics';
import { CURRENT_APP_VERSION } from '../../domain/upgradeGate';

const diagnostics = vi.hoisted(() => ({
  listDiagnosticLogs: vi.fn(),
  getDiagnosticSummary: vi.fn(),
}));

vi.mock('../../app/ports/diagnostics', () => ({
  getDiagnosticsPort: () => diagnostics,
}));

const files = vi.hoisted(() => ({
  downloadTextFile: vi.fn(async () => undefined),
}));

vi.mock('@utils/webFileActions', () => files);

import { RouteChunkError, RouteErrorBoundary } from '@utils/lazyRoute';
import '../CrashErrorBoundary';
const ENTRY: DiagnosticLogEntry = {
  id: 'entry-1',
  timestampIso: '2026-12-19T06:00:00.000Z',
  timestampMs: 1,
  sessionId: 'route-session',
  level: 'error',
  category: 'runtime',
  route: 'herd',
  message: 'Could not render the herd screen',
};

const SUMMARY: DiagnosticSummary = {
  totalEntries: 1,
  errorCount: 1,
  memoryWarningCount: 0,
  crashCount: 0,
  oldestEntryIso: ENTRY.timestampIso,
  newestEntryIso: ENTRY.timestampIso,
  currentMemory: {
    usedHeapBytes: null,
    totalHeapBytes: null,
    heapLimitBytes: null,
    heapPercent: null,
    deviceMemoryGb: null,
  },
  config: { verboseEnabled: true, retentionDays: 7, supportEmail: '' },
  sessionId: 'route-session',
  userAgent: 'vitest',
  platformInfo: 'jsdom',
};

function PlainBoom(): never {
  throw new Error('TypeError: Cannot read properties of null');
}

function ChunkBoom(): never {
  throw new RouteChunkError('Herd', 'HerdScreen-old.js', true);
}

function assertNoWorkspaceData(text: string): void {
  expect(text).not.toContain('App State:');
  expect(text).not.toContain('pedigree-backup');
  expect(text).not.toContain('photos/');
  expect(text).not.toContain('animalPhotos');
  expect(text).not.toContain('Willow Warrening');
}

beforeEach(() => {
  diagnostics.listDiagnosticLogs.mockResolvedValue([ENTRY]);
  diagnostics.getDiagnosticSummary.mockResolvedValue(SUMMARY);
  files.downloadTextFile.mockClear();
  vi.stubEnv('VITE_BUILD_COMMIT', 'abc123def');
  const script = document.createElement('script');
  script.type = 'module';
  script.src = '/assets/index-RouteTest.js';
  document.head.appendChild(script);
});

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
  document.head.querySelectorAll('script[type="module"]').forEach((node) => node.remove());
  vi.restoreAllMocks();
});

describe('RouteErrorBoundary report actions', () => {
  it('downloads a TXT report with app version and running build, and no workspace data', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const onNavigateHome = vi.fn();
    render(
      <RouteErrorBoundary routeLabel="Herd" routeKey="herd" onNavigateHome={onNavigateHome}>
        <PlainBoom />
      </RouteErrorBoundary>
    );

    expect(screen.getByText('Retry Screen')).toBeTruthy();
    expect(screen.getByText('Back to Home')).toBeTruthy();
    expect(screen.getByRole('button', { name: /Download Error Logs \(\.TXT\)/ })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Download Error Logs \(\.TXT\)/ }));
    await waitFor(() => expect(files.downloadTextFile).toHaveBeenCalledTimes(1));
    const [txtName, txtContent, txtMime] = files.downloadTextFile.mock.calls[0] as unknown as [
      string,
      string,
      string,
    ];
    expect(txtName).toMatch(/^pedigree-route-error-.*\.txt$/);
    expect(txtMime).toBe('text/plain');
    expect(txtContent).toContain(`App Version:        ${CURRENT_APP_VERSION}`);
    expect(txtContent).toContain('Build Stamp:        commit=abc123def · entry=index-RouteTest.js');
    assertNoWorkspaceData(txtContent);
  });

  it('offers the same report action on the chunk update notice and keeps Reload to update', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    render(
      <RouteErrorBoundary routeLabel="Herd" routeKey="herd">
        <ChunkBoom />
      </RouteErrorBoundary>
    );

    expect(screen.getByText('Reload to update')).toBeTruthy();
    expect(screen.getByRole('button', { name: /Download Error Logs \(\.TXT\)/ })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Download Error Logs \(\.TXT\)/ }));
    await waitFor(() => expect(files.downloadTextFile).toHaveBeenCalledTimes(1));
    const [, content] = files.downloadTextFile.mock.calls[0] as unknown as [string, string, string];
    expect(content).toContain(`App Version:        ${CURRENT_APP_VERSION}`);
    expect(content).toContain('Build Stamp:        commit=abc123def · entry=index-RouteTest.js');
    assertNoWorkspaceData(content);
  });

  it('CRASH-REPORT-6: puts the typed keeper action in the route error TXT report on both variants', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    render(
      <RouteErrorBoundary routeLabel="Herd" routeKey="herd">
        <PlainBoom />
      </RouteErrorBoundary>
    );

    const actionBox = await screen.findByLabelText(/What were you doing\?/i);
    expect(screen.getByText(/Optional\. Type what you did\. It goes in the report\./)).toBeTruthy();
    fireEvent.change(actionBox, { target: { value: 'I opened the herd screen.' } });
    fireEvent.click(screen.getByRole('button', { name: /Download Error Logs \(\.TXT\)/ }));
    await waitFor(() => expect(files.downloadTextFile).toHaveBeenCalledTimes(1));
    const [, ordinaryContent] = files.downloadTextFile.mock.calls[0] as unknown as [
      string,
      string,
      string,
    ];
    expect(ordinaryContent).toContain('What you were doing: I opened the herd screen.');

    cleanup();
    files.downloadTextFile.mockClear();
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    render(
      <RouteErrorBoundary routeLabel="Herd" routeKey="herd">
        <ChunkBoom />
      </RouteErrorBoundary>
    );

    const chunkActionBox = await screen.findByLabelText(/What were you doing\?/i);
    fireEvent.change(chunkActionBox, { target: { value: 'The app updated while I was browsing.' } });
    fireEvent.click(screen.getByRole('button', { name: /Download Error Logs \(\.TXT\)/ }));
    await waitFor(() => expect(files.downloadTextFile).toHaveBeenCalledTimes(1));
    const [, chunkContent] = files.downloadTextFile.mock.calls[0] as unknown as [
      string,
      string,
      string,
    ];
    expect(chunkContent).toContain('What you were doing: The app updated while I was browsing.');
  });
});
