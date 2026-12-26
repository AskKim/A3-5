// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The wiped-storage recovery dialog lets a keeper download a report before
 * choosing any recovery action. The report has the app version and running build, and no workspace
 * data or animal photos. The dialog still cannot be dismissed.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `WipedStorageRecoveryModal` report action with the diagnostics port and file actions mocked.
 */

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { DiagnosticLogEntry, DiagnosticSummary } from '../../app/ports/diagnostics';
import type { VaultBackupMetadata } from '../../domain/backupVault';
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

import { WipedStorageRecoveryModal } from '../WipedStorageRecoveryModal';
import '../CrashErrorBoundary';
const ENTRY: DiagnosticLogEntry = {
  id: 'recovery-1',
  timestampIso: '2026-12-19T06:10:00.000Z',
  timestampMs: 1,
  sessionId: 'recovery-session',
  level: 'error',
  category: 'storage',
  route: 'startup',
  message: 'Primary local database appears empty',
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
  sessionId: 'recovery-session',
  userAgent: 'vitest',
  platformInfo: 'jsdom',
};

const LATEST_BACKUP: VaultBackupMetadata = {
  key: 'manual-2026-12-18-a1b2c3.json',
  fileName: 'manual-2026-12-18-a1b2c3.json',
  kind: 'manual',
  schemaVersion: 6,
  createdAtIso: '2026-12-18T09:00:00.000Z',
  createdByAppVersion: '0.1.0-alpha.3',
  workspaceName: 'Willow Warrening',
  animalCount: 12,
  photoCount: 3,
  speciesCount: 2,
  byteSize: 4096,
  checksumSha256: 'deadbeef',
  source: 'opfs',
  compressed: false,
};

function makeHandlers() {
  return {
    onRestoreLatestOpfs: vi.fn(async () => undefined),
    onImportJsonReplace: vi.fn(async () => undefined),
    onImportArchiveReplace: vi.fn(async () => undefined),
    onImportSqlite: vi.fn(async () => undefined),
    onReloadSampleData: vi.fn(async () => undefined),
    onStartOverEmpty: vi.fn(async () => undefined),
  };
}

function renderWiped(handlers = makeHandlers()) {
  render(
    <WipedStorageRecoveryModal
      context={{
        detected: true,
        reason: 'opfs_backups',
        sentinel: {
          workspaceName: 'Willow Warrening',
          animalCount: 12,
          nonTestingCount: 12,
          lastSeenIso: '2026-12-18T00:00:00.000Z',
        },
        latestOpfsBackup: LATEST_BACKUP,
        opfsBackupsCount: 1,
        opfsColdCount: 0,
        rollingBackupsCount: 0,
      }}
      {...handlers}
    />
  );
  return handlers;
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

describe('WipedStorageRecoveryModal report actions', () => {
  it('downloads a TXT report before any recovery choice, with version/build and no workspace data', async () => {
    const handlers = renderWiped();

    expect(
      screen.getByLabelText('Choose a backup file to recover from').getAttribute('accept')
    ).toBe('.json,.zip,.sqlite,.db,.sqlite3,application/json,application/zip');
    expect(screen.getByText(/Browser Storage Cleared/i)).toBeTruthy();
    expect(screen.getByRole('button', { name: /Download Error Logs \(\.TXT\)/ })).toBeTruthy();
    expect(screen.getByText(/No workspace data or animal photos are included/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: /close/i })).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /Download Error Logs \(\.TXT\)/ }));
    await waitFor(() => expect(files.downloadTextFile).toHaveBeenCalledTimes(1));
    const [filename, content, mime] = files.downloadTextFile.mock.calls[0] as unknown as [
      string,
      string,
      string,
    ];
    expect(filename).toMatch(/^pedigree-storage-recovery-.*\.txt$/);
    expect(mime).toBe('text/plain');
    expect(content).toContain(`App Version:        ${CURRENT_APP_VERSION}`);
    expect(content).toContain('Build Stamp:        commit=abc123def · entry=index-RouteTest.js');
    assertNoWorkspaceData(content);

    expect(handlers.onRestoreLatestOpfs).not.toHaveBeenCalled();
    expect(handlers.onReloadSampleData).not.toHaveBeenCalled();
    expect(handlers.onStartOverEmpty).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: /Restore Latest Local Backup/ })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Start Over with an Empty App/ })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Reload Sample Data/ })).toBeTruthy();

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.getByRole('dialog')).toBeTruthy();
    expect(screen.getByText(/Browser Storage Cleared/i)).toBeTruthy();
  });

  it('CRASH-REPORT-6: puts the typed keeper action in the wiped-storage recovery TXT report', async () => {
    renderWiped();

    const actionBox = await screen.findByLabelText(/What were you doing\?/i);
    expect(screen.getByText(/Optional\. Type what you did\. It goes in the report\./)).toBeTruthy();
    fireEvent.change(actionBox, { target: { value: 'I opened the app and my herd was gone.' } });
    fireEvent.click(screen.getByRole('button', { name: /Download Error Logs \(\.TXT\)/ }));

    await waitFor(() => expect(files.downloadTextFile).toHaveBeenCalledTimes(1));
    const [, content] = files.downloadTextFile.mock.calls[0] as unknown as [
      string,
      string,
      string,
    ];
    expect(content).toContain('What you were doing: I opened the app and my herd was gone.');
    expect(screen.getByRole('dialog')).toBeTruthy();
  });
});
