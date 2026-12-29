/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Tests for the read-only Rescue Bundle collector: every piece lands in the
 * zip with an honest manifest status, one broken piece never stops the others, nothing is saved or
 * deleted, and diagnostics text is redacted before it enters the bundle.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Covers `src/app/ports/rescueBundle.ts`. Storage protection and diagnostics are swapped for
 * recording fakes so every try/catch, missing/unreadable path and read-only option can be driven;
 * the zip, manifest and redaction helpers stay real.
 */

import { strFromU8, unzipSync } from 'fflate';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { WorkspaceSnapshot } from '../../../domain/models';
import type { DiagnosticLogEntry, DiagnosticSummary } from '../../../domain/supportBundleText';
import type { RollingBackupMeta, StorageProtectionStatus } from '../../../storage/storageProtection';
import { makeEmptySnapshot } from '../../../domain/__tests__/testFixtures';

const mocks = vi.hoisted(() => ({
  readImage: vi.fn(async (): Promise<Uint8Array | null> => new Uint8Array([1, 2, 3, 4])),
  readLane: vi.fn(() => ({ lane: 'opfs' as const, laneLabel: 'OPFS /db', writeEpoch: 7 })),
  listRolling: vi.fn(
    async (_options: { createIfMissing?: boolean } = {}): Promise<RollingBackupMeta[]> => []
  ),
  loadRolling: vi.fn(
    async (
      _key: string,
      _options: { createIfMissing?: boolean } = {}
    ): Promise<WorkspaceSnapshot | null> => null
  ),
  checkStatus: vi.fn(async (): Promise<StorageProtectionStatus> => ({
    supported: true,
    persisted: true,
    usageBytes: 2048,
    quotaBytes: 4096,
    percentUsed: 50,
    checkedAtIso: '2026-12-27T12:00:00.000Z',
    isNativeWrapper: false,
    nativeContainerInfo: null,
  })),
  listLogs: vi.fn(async (): Promise<DiagnosticLogEntry[]> => []),
  getSummary: vi.fn(
    async (_entries: DiagnosticLogEntry[]): Promise<DiagnosticSummary> => ({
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
      config: { verboseEnabled: false, retentionDays: 7, supportEmail: '' },
      sessionId: 'sess-test',
      userAgent: 'Vitest',
      platformInfo: 'test',
    })
  ),
  exportJson: vi.fn((snapshot: WorkspaceSnapshot) => JSON.stringify(snapshot)),
  forbiddenWrite: vi.fn(),
}));

vi.mock('../storageProtection', () => ({
  checkStorageStatus: (...args: Parameters<typeof mocks.checkStatus>) => mocks.checkStatus(...args),
  listRollingSnapshotBackups: (...args: Parameters<typeof mocks.listRolling>) =>
    mocks.listRolling(...args),
  loadRollingSnapshotBackup: (...args: Parameters<typeof mocks.loadRolling>) =>
    mocks.loadRolling(...args),
  readRescueDatabaseImageBytes: (...args: Parameters<typeof mocks.readImage>) =>
    mocks.readImage(...args),
  readRescueDatabaseLaneSummary: (...args: Parameters<typeof mocks.readLane>) =>
    mocks.readLane(...args),
  saveRollingBackup: (...args: Parameters<typeof mocks.forbiddenWrite>) =>
    mocks.forbiddenWrite(...args),
  deleteRollingSnapshotBackup: (...args: Parameters<typeof mocks.forbiddenWrite>) =>
    mocks.forbiddenWrite(...args),
}));

vi.mock('../diagnostics', () => ({
  getDiagnosticsPort: () => ({
    listDiagnosticLogs: (...args: Parameters<typeof mocks.listLogs>) => mocks.listLogs(...args),
    getDiagnosticSummary: (...args: Parameters<typeof mocks.getSummary>) =>
      mocks.getSummary(...args),
  }),
}));

vi.mock('../../../domain/syncAndExports', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../domain/syncAndExports')>();
  return {
    ...actual,
    exportWorkspaceBackupJson: (snapshot: WorkspaceSnapshot) => mocks.exportJson(snapshot),
  };
});

import { collectRescueBundle } from '../rescueBundle';

const SECRET_TOKEN = 'ghp_abcdefghijklmnopqrstuvwxyz0123456789';

function entry(overrides: Partial<DiagnosticLogEntry> = {}): DiagnosticLogEntry {
  return {
    id: 'log-1',
    timestampIso: '2026-12-27T11:00:00.000Z',
    timestampMs: 1798378800000,
    sessionId: 'sess-test',
    level: 'error',
    category: 'storage',
    route: 'settings',
    message: `A diagnostic line with token ${SECRET_TOKEN}`,
    ...overrides,
  };
}

function status(overrides: Partial<StorageProtectionStatus> = {}): StorageProtectionStatus {
  return {
    supported: true,
    persisted: true,
    usageBytes: 2048,
    quotaBytes: 4096,
    percentUsed: 50,
    checkedAtIso: '2026-12-27T12:00:00.000Z',
    isNativeWrapper: false,
    nativeContainerInfo: null,
    ...overrides,
  };
}

function meta(key: string, savedAtIso = '2026-12-27T11:30:00.000Z'): RollingBackupMeta {
  return { key, savedAtIso, animalCount: 0, photoCount: 0, speciesCount: 0, byteSize: 100 };
}

function zipText(result: { bytes: Uint8Array }, path: string): string {
  const files = unzipSync(result.bytes);
  const bytes = files[path];
  expect(bytes, `zip entry ${path}`).toBeDefined();
  return strFromU8(bytes);
}

function manifestItems(result: { bytes: Uint8Array }) {
  return (
    JSON.parse(zipText(result, 'diagnostics/rescue-summary.json')) as {
      items: Array<{ id: string; status: string; reason: string | null; archivePath: string }>;
    }
  ).items;
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.readImage.mockResolvedValue(new Uint8Array([1, 2, 3, 4]));
  mocks.readLane.mockReturnValue({ lane: 'opfs', laneLabel: 'OPFS /db', writeEpoch: 7 });
  mocks.listRolling.mockResolvedValue([]);
  mocks.loadRolling.mockResolvedValue(null);
  mocks.checkStatus.mockResolvedValue(status());
  mocks.listLogs.mockResolvedValue([]);
  mocks.exportJson.mockImplementation((snapshot: WorkspaceSnapshot) => JSON.stringify(snapshot));
  mocks.forbiddenWrite.mockClear();
});

describe('collectRescueBundle', () => {
  it('collects every piece into the zip with a redacted diagnostics report and honest manifest', async () => {
    const snapshot = makeEmptySnapshot();
    const rollingSnapshot = makeEmptySnapshot();
    const before = JSON.stringify(snapshot);
    mocks.listRolling.mockResolvedValue([
      meta('rolling-a'),
      meta('bad/key name!', ''),
      meta(''),
    ]);
    mocks.loadRolling.mockImplementation(async (key) => {
      if (key === 'rolling-a') return rollingSnapshot;
      if (key === 'bad/key name!') return null;
      throw new Error('corrupt copy');
    });
    mocks.listLogs.mockResolvedValue([entry()]);
    mocks.getSummary.mockResolvedValue({
      ...(await mocks.getSummary.getMockImplementation()!([])),
      totalEntries: 1,
      errorCount: 1,
    });

    const result = await collectRescueBundle({
      snapshot,
      storageStatus: null,
      engineName: '  Custom Engine  ',
      buildInfo: { appVersion: ' 1.2.3 ', commit: ' abc1234 ', entry: ' main.js ' },
    });

    expect(result.filename).toMatch(/^pedigree-rescue-bundle-.+\.zip$/);
    expect(result.includedCount).toBe(6);
    expect(result.missingCount).toBe(0);
    expect(result.unreadableCount).toBe(2);

    const items = manifestItems(result);
    expect(items.map((item) => [item.id, item.status])).toEqual([
      ['database-image', 'included'],
      ['diagnostics-report', 'included'],
      ['recent-error-log', 'included'],
      ['rolling-copy-01', 'included'],
      ['rolling-copy-02', 'unreadable'],
      ['rolling-copy-03', 'unreadable'],
      ['storage-lane-summary', 'included'],
      ['workspace-mirror', 'included'],
    ]);
    expect(items.find((item) => item.id === 'rolling-copy-01')?.archivePath).toBe(
      'rescue/rolling-copies/rolling-a.json'
    );
    expect(items.find((item) => item.id === 'rolling-copy-02')?.archivePath).toBe(
      'rescue/rolling-copies/bad-key-name-.json'
    );
    expect(items.find((item) => item.id === 'rolling-copy-03')?.archivePath).toBe(
      'rescue/rolling-copies/03.json'
    );

    // Diagnostics text is redacted before it enters either file in the zip.
    const report = zipText(result, 'diagnostics/support-report.txt');
    const errorLog = zipText(result, 'diagnostics/error-logs.json');
    for (const text of [report, errorLog]) {
      expect(text).not.toContain(SECRET_TOKEN);
      expect(text).toContain('[secret redacted]');
    }
    expect(report).toContain('1.2.3');
    expect(zipText(result, 'rescue/workspace-mirror.json')).toBe(JSON.stringify(snapshot));

    // The storage summary keeps the host name, version and probe facts.
    const laneSummary = JSON.parse(zipText(result, 'diagnostics/storage-lane-summary.json')) as {
      lane: string;
      engineName: string;
      appVersion: string;
      persisted: boolean | null;
      usageBytes: number | null;
      quotaBytes: number | null;
      storageCheckedAtIso: string | null;
    };
    expect(laneSummary).toMatchObject({
      lane: 'opfs',
      engineName: 'Custom Engine',
      appVersion: '1.2.3',
      persisted: true,
      usageBytes: 2048,
      quotaBytes: 4096,
      storageCheckedAtIso: '2026-12-27T12:00:00.000Z',
    });

    // Read-only: the snapshot is untouched, every rolling read asked for no store creation, and
    // no save or delete helper ran.
    expect(JSON.stringify(snapshot)).toBe(before);
    expect(mocks.checkStatus).toHaveBeenCalledTimes(1);
    expect(mocks.listRolling).toHaveBeenCalledWith({ createIfMissing: false });
    expect(mocks.loadRolling).toHaveBeenCalledWith('rolling-a', { createIfMissing: false });
    expect(mocks.loadRolling).toHaveBeenCalledWith('bad/key name!', { createIfMissing: false });
    expect(mocks.loadRolling).toHaveBeenCalledWith('', { createIfMissing: false });
    expect(mocks.exportJson).toHaveBeenCalledWith(snapshot);
    expect(mocks.exportJson).toHaveBeenCalledWith(rollingSnapshot);
    expect(mocks.forbiddenWrite).not.toHaveBeenCalled();
  });

  it('records a missing database image and empty rolling list as missing, then still builds', async () => {
    mocks.readImage.mockResolvedValue(null);

    const result = await collectRescueBundle({
      snapshot: makeEmptySnapshot(),
      storageStatus: status({ supported: false, persisted: false }),
      engineName: '   ',
      buildInfo: { appVersion: '   ', commit: '  ', entry: '  ' },
    });

    const items = manifestItems(result);
    expect(items.find((item) => item.id === 'database-image')).toMatchObject({
      status: 'missing',
      reason: 'No readable database image is open in this browser yet. Open the app data and try again.',
    });
    expect(items.find((item) => item.id === 'rolling-copies')).toMatchObject({
      status: 'missing',
      reason: 'No rolling safety copies are stored in this browser.',
    });
    expect(items.find((item) => item.id === 'recent-error-log')?.reason).toBe(
      'No error log entries are stored in this browser.'
    );
    const laneSummary = JSON.parse(zipText(result, 'diagnostics/storage-lane-summary.json')) as {
      engineName: string;
      persisted: boolean | null;
      usageBytes: number | null;
      quotaBytes: number | null;
    };
    expect(laneSummary).toMatchObject({
      engineName: 'Unknown',
      persisted: false,
      usageBytes: null,
      quotaBytes: null,
    });
    expect(mocks.checkStatus).not.toHaveBeenCalled();
  });

  it('records the database image as unreadable when its read throws and keeps the other pieces', async () => {
    mocks.readImage.mockRejectedValue(new Error('image read failed'));

    const result = await collectRescueBundle({
      snapshot: makeEmptySnapshot(),
      storageStatus: status(),
    });

    const items = manifestItems(result);
    expect(items.find((item) => item.id === 'database-image')).toMatchObject({
      status: 'unreadable',
      reason:
        'The database image could not be read from this browser. The other items are still in this bundle.',
    });
    expect(items.find((item) => item.id === 'workspace-mirror')?.status).toBe('included');
    expect(items.find((item) => item.id === 'storage-lane-summary')?.status).toBe('included');
  });

  it('records the workspace mirror as unreadable when the backup builder throws', async () => {
    mocks.exportJson.mockImplementation(() => {
      throw new Error('snapshot is not serializable');
    });

    const result = await collectRescueBundle({
      snapshot: makeEmptySnapshot(),
      storageStatus: status(),
    });

    expect(manifestItems(result).find((item) => item.id === 'workspace-mirror')).toMatchObject({
      status: 'unreadable',
      reason:
        'The JSON mirror could not be made from the current workspace. Try again, or use the other items in this bundle.',
    });
    expect(manifestItems(result).find((item) => item.id === 'database-image')?.status).toBe(
      'included'
    );
  });

  it('records the rolling-copy group as unreadable when listing throws', async () => {
    mocks.listRolling.mockRejectedValue(new Error('rolling store failed'));

    const result = await collectRescueBundle({
      snapshot: makeEmptySnapshot(),
      storageStatus: status(),
    });

    expect(manifestItems(result).find((item) => item.id === 'rolling-copies')).toMatchObject({
      status: 'unreadable',
      reason:
        'The rolling safety copies could not be read from this browser. The other items are still in this bundle.',
    });
    expect(manifestItems(result).find((item) => item.id === 'workspace-mirror')?.status).toBe(
      'included'
    );
  });

  it('records both diagnostics items as unreadable when the diagnostic log read throws', async () => {
    mocks.listLogs.mockRejectedValue(new Error('diagnostics unavailable'));

    const result = await collectRescueBundle({
      snapshot: makeEmptySnapshot(),
      storageStatus: status(),
    });

    const items = manifestItems(result);
    for (const id of ['diagnostics-report', 'recent-error-log']) {
      expect(items.find((item) => item.id === id)).toMatchObject({
        status: 'unreadable',
        reason:
          'The diagnostic log could not be read from this browser. The other items are still in this bundle.',
      });
    }
    expect(items.find((item) => item.id === 'database-image')?.status).toBe('included');
    expect(items.find((item) => item.id === 'workspace-mirror')?.status).toBe('included');
  });

  it('keeps a storage probe failure as Not reported and still collects the bundle', async () => {
    mocks.checkStatus.mockRejectedValue(new Error('quota probe blocked'));

    const result = await collectRescueBundle({
      snapshot: makeEmptySnapshot(),
      storageStatus: null,
    });

    const laneSummary = JSON.parse(zipText(result, 'diagnostics/storage-lane-summary.json')) as {
      persisted: boolean | null;
      usageBytes: number | null;
      quotaBytes: number | null;
      storageCheckedAtIso: string | null;
    };
    expect(laneSummary).toMatchObject({
      persisted: null,
      usageBytes: null,
      quotaBytes: null,
      storageCheckedAtIso: null,
    });
    expect(manifestItems(result).find((item) => item.id === 'database-image')?.status).toBe(
      'included'
    );
  });

  it('leaves buildCommit null when the build stamp is unknown', async () => {
    const result = await collectRescueBundle({
      snapshot: makeEmptySnapshot(),
      storageStatus: status(),
      buildInfo: { commit: '   ' },
    });

    expect(result.summary.buildCommit).toBeNull();
  });
});
