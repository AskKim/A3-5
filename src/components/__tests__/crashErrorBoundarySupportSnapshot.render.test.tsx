// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The crash screen used to hand back a bare "no data" when it could not read
 * the workspace, so a support bundle looked the same whether there was nothing to send or the read
 * itself failed. These cases force both reads to fail and prove the screen still ships a bundle that
 * says the data was omitted, and why.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `loadBestAvailableSnapshotForSupport` (`src/components/CrashErrorBoundary.tsx`). The adapter is
 * tried first and the rolling backup second; the fallback order is the behaviour under test, so the
 * mocks keep the adapter rejecting and drive the rolling reader. The omission reason is asserted in
 * the artifact the recipient actually receives — `diagnostics/support-report.txt` inside the ZIP.
 */
import { strFromU8, unzipSync } from 'fflate';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  getDiagnosticsPort,
  resetDiagnosticsPort,
  setDiagnosticsPort,
  type DiagnosticsPort,
} from '../../app/ports/diagnostics';
import { buildFullPredefinedSampleSnapshot } from '../../domain/sampleData';
import {
  buildSupportBundleZipArchive,
  type DiagnosticLogEntry,
  type DiagnosticSummary,
} from '../../domain/supportBundle';

const mocks = vi.hoisted(() => ({
  adapterInitialize: vi.fn(),
  listRolling: vi.fn(),
  loadRolling: vi.fn(),
}));

vi.mock('@app/pedigreeAppWiring', () => ({
  createPedigreeDomainStorageAdapter: () => ({ initialize: mocks.adapterInitialize }),
}));

vi.mock('../../app/ports/storageProtection', () => ({
  listRollingSnapshotBackups: mocks.listRolling,
  loadRollingSnapshotBackup: mocks.loadRolling,
}));

import { loadBestAvailableSnapshotForSupport } from '../CrashErrorBoundary';

const SUMMARY: DiagnosticSummary = {
  totalEntries: 1,
  errorCount: 1,
  memoryWarningCount: 0,
  crashCount: 0,
  oldestEntryIso: '2026-12-02T09:00:00.000Z',
  newestEntryIso: '2026-12-02T09:00:00.000Z',
  currentMemory: {
    usedHeapBytes: 12 * 1024 * 1024,
    totalHeapBytes: 24 * 1024 * 1024,
    heapLimitBytes: 1024 * 1024 * 1024,
    heapPercent: 3,
    deviceMemoryGb: 4,
  },
  config: { verboseEnabled: true, retentionDays: 7, supportEmail: '' },
  sessionId: 'sess-snapshot',
  userAgent: 'Vitest',
  platformInfo: '412x915 @2.6x · 8 cores',
};

const ENTRIES: DiagnosticLogEntry[] = [
  {
    id: 'log-snapshot-1',
    timestampIso: '2026-12-02T09:00:00.000Z',
    timestampMs: 1_796_211_600_000,
    sessionId: 'sess-snapshot',
    level: 'error',
    category: 'react',
    route: 'crash',
    message: 'Render crashed while loading the herd',
  },
];

function supportReport(files: string, bytes: Uint8Array): string {
  const member = unzipSync(bytes)[files];
  expect(member, `${files} must be in the bundle`).toBeDefined();
  return strFromU8(member);
}

function installLogSpy(): DiagnosticsPort['logDiagnosticEvent'] {
  const logDiagnosticEvent = vi.fn();
  setDiagnosticsPort({ ...getDiagnosticsPort(), logDiagnosticEvent });
  return logDiagnosticEvent as unknown as DiagnosticsPort['logDiagnosticEvent'];
}

afterEach(() => {
  resetDiagnosticsPort();
  vi.clearAllMocks();
});

describe('crash screen support snapshot', () => {
  it('records a diagnostic and names the omission when the adapter and the rolling backup both fail', async () => {
    const logDiagnosticEvent = installLogSpy();
    mocks.adapterInitialize.mockRejectedValueOnce(new Error('adapter init failed'));
    mocks.listRolling.mockResolvedValueOnce([{ key: 'rolling-1' }]);
    mocks.loadRolling.mockRejectedValueOnce(new Error('rolling read failed'));

    const result = await loadBestAvailableSnapshotForSupport(false);

    expect(result.snapshot).toBeNull();
    expect(result.omissionReason).toBeTruthy();
    expect(logDiagnosticEvent).toHaveBeenCalledWith(
      expect.objectContaining({
        level: 'error',
        category: 'storage',
        message: 'No Backup Copy for the report',
      })
    );

    const bundle = await buildSupportBundleZipArchive({
      entries: ENTRIES,
      summary: SUMMARY,
      snapshot: result.snapshot,
      snapshotOmissionReason: result.omissionReason,
      includeData: true,
      includePhotos: false,
    });
    expect(bundle.includedData).toBe(false);

    const report = supportReport('diagnostics/support-report.txt', bundle.bytes);
    expect(report).toContain('Workspace Data:     Omitted —');
    expect(report).toContain(String(result.omissionReason));
    expect(report).toContain('Render crashed while loading the herd');
  });

  it('says a rolling backup was absent rather than unreadable when the list is empty', async () => {
    const logDiagnosticEvent = installLogSpy();
    mocks.adapterInitialize.mockRejectedValueOnce(new Error('adapter init timed out'));
    mocks.listRolling.mockResolvedValueOnce([]);

    const result = await loadBestAvailableSnapshotForSupport(false);

    expect(result.snapshot).toBeNull();
    expect(result.omissionReason).toBe('there is no Backup Copy to add');
    expect(logDiagnosticEvent).toHaveBeenCalledTimes(1);
  });

  it('calls the newest rolling backup unreadable when it resolves no snapshot', async () => {
    const logDiagnosticEvent = installLogSpy();
    mocks.adapterInitialize.mockRejectedValueOnce(new Error('adapter init timed out'));
    mocks.listRolling.mockResolvedValueOnce([{ key: 'rolling-1' }]);
    mocks.loadRolling.mockResolvedValueOnce(null);

    const result = await loadBestAvailableSnapshotForSupport(false);

    expect(result.snapshot).toBeNull();
    expect(result.omissionReason).toBe('the newest Backup Copy could not be read');
    expect(logDiagnosticEvent).toHaveBeenCalledTimes(1);
  });

  it('returns the rolling backup with no diagnostic and no omission line when it reads', async () => {
    const logDiagnosticEvent = installLogSpy();
    const snapshot = buildFullPredefinedSampleSnapshot();
    mocks.adapterInitialize.mockRejectedValueOnce(new Error('adapter init timed out'));
    mocks.listRolling.mockResolvedValueOnce([{ key: 'rolling-1' }, { key: 'rolling-0' }]);
    mocks.loadRolling.mockResolvedValueOnce(snapshot);

    const result = await loadBestAvailableSnapshotForSupport(true);

    expect(result).toEqual({ snapshot, omissionReason: null });
    expect(mocks.loadRolling).toHaveBeenCalledWith('rolling-1');
    expect(logDiagnosticEvent).not.toHaveBeenCalled();

    const bundle = await buildSupportBundleZipArchive({
      entries: ENTRIES,
      summary: SUMMARY,
      snapshot: result.snapshot,
      snapshotOmissionReason: result.omissionReason,
      includeData: true,
      includePhotos: false,
    });
    expect(bundle.includedData).toBe(true);
    expect(bundle.animalCount).toBe(snapshot.animals.length);

    const report = supportReport('diagnostics/support-report.txt', bundle.bytes);
    expect(report).not.toContain('Workspace Data:     Omitted');
    expect(report).toContain('App State:');
  });
});
