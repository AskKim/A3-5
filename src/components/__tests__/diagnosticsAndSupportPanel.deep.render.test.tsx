// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Diagnostics & support panel, depth. The existing suites cover the health scan's happy path and
 * one deferred refresh; this one drives the operator loop the panel exists for: retention and
 * verbose switches, the live log viewer and its filters, every export (TXT, JSON, support .ZIP),
 * the heavy-bundle and quota cautions, the photo/cache/database recovery actions with their
 * confirmation gates.
 */

import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { IPlatformBridge } from '@engine/bridge/index';
import type { AnimalPhoto, WorkspaceSnapshot } from '../../domain/models';
import { makeCompactSampleSnapshot } from '../../domain/__tests__/testFixtures';
import type { HealthReport } from '../../domain/dataHealthCheck';
import type { PhotoStorageFootprintReport } from '../../domain/photoMaintenance';
import { DEVICE_CAPABILITY_TIERS } from '../../domain/deviceCapability';
import { DESTRUCTIVE_CONFIRM_PHRASES } from '../../domain/developmentGuardrails';
import type { DeviceCapabilityController } from '../../app/ports/deviceCapabilityDetector';
import {
  browserDiagnosticsPort,
  resetDiagnosticsPort,
  setDiagnosticsPort,
  type DiagnosticLogEntry,
  type DiagnosticSummary,
  type DiagnosticsPort,
  type LogRetentionDays,
} from '../../app/ports/diagnostics';
import type { DiagnosticConfig } from '../../domain/supportBundle';
import type {
  DiagnosticQuotaPreflightResult,
  StorageProtectionStatus,
} from '../../app/ports/storageProtection';
import { DiagnosticsAndSupportPanel } from '../DiagnosticsAndSupportPanel';

const mocks = vi.hoisted(() => {
  const state = {
    config: { verboseEnabled: false, retentionDays: 7 as LogRetentionDays, supportEmail: '' },
    entries: [] as DiagnosticLogEntry[],
    emergencyCount: 0,
    quota: 'ok' as 'ok' | 'confirm' | 'blocked',
    copyMode: 'clipboard' as 'clipboard' | 'execCommand' | 'unsupported',
    shareMode: 'shared' as 'shared' | 'cancelled' | 'downloaded' | 'unsupported',
    nativeBridge: false,
    bundleError: null as Error | null,
  };

  const statusSnapshot: StorageProtectionStatus = {
    supported: true,
    persisted: true,
    usageBytes: 1024,
    quotaBytes: 1024 * 1024,
    percentUsed: 0.1,
    checkedAtIso: '2026-11-29T10:00:00.000Z',
    isNativeWrapper: false,
    nativeContainerInfo: null,
  };

  const buildSummary = (): DiagnosticSummary => ({
    totalEntries: state.entries.length,
    errorCount: state.entries.filter(
      (entry) => entry.level === 'error' || entry.level === 'fatal' || entry.category === 'react'
    ).length,
    memoryWarningCount: state.entries.filter((entry) => entry.category === 'memory').length,
    crashCount: state.entries.filter((entry) => entry.level === 'fatal').length,
    oldestEntryIso: null,
    newestEntryIso: null,
    currentMemory: {
      usedHeapBytes: 52 * 1024 * 1024,
      totalHeapBytes: 96 * 1024 * 1024,
      heapLimitBytes: 512 * 1024 * 1024,
      heapPercent: 10.2,
      deviceMemoryGb: 8,
      storageUsageBytes: 1024,
      storageQuotaBytes: 1024 * 1024,
    },
    config: state.config,
    sessionId: 'session-test',
    userAgent: 'jsdom',
    platformInfo: 'test platform',
  });

  const quotaResult = (): DiagnosticQuotaPreflightResult => {
    const base = {
      opfsSupported: true,
      storageApiSupported: true,
      persisted: true,
      percentUsed: 0.1,
      usageBytes: 1024,
      quotaBytes: 1024 * 1024,
      remainingBytes: 1024 * 1024 - 1024,
      estimatedRequiredBytes: 2048,
      statusSnapshot,
    };
    if (state.quota === 'blocked') {
      return {
        ...base,
        level: 'blocked',
        allowed: false,
        requiresConfirmation: false,
        headline: 'Not enough storage for this bundle',
        detail: 'Free up space or export the TXT report instead.',
      };
    }
    if (state.quota === 'confirm') {
      return {
        ...base,
        level: 'warn',
        allowed: true,
        requiresConfirmation: true,
        headline: 'Storage is nearly full',
        detail: 'This bundle needs about 2 MB of temporary space.',
      };
    }
    return {
      ...base,
      level: 'ok',
      allowed: true,
      requiresConfirmation: false,
      headline: 'Storage looks healthy',
      detail: 'Plenty of room for this bundle.',
    };
  };

  const bridgeState = {
    shellType: 'web-browser' as 'web-browser' | 'android-webview',
    devPanelOpened: 0,
  };

  const capabilities = () => ({
    shell: bridgeState.shellType,
    hasNativeBridge: state.nativeBridge,
    hasPersistentStorage: true,
    requiresIosStorageBridge: false,
    supportsOpfs: true,
    supportsIndexedDb: true,
    supportsWebSqlite: true,
    supportsWebWorkers: true,
    canPrintDirect: false,
    canShareBinary: false,
    canAccessFileSystem: false,
    hasHardwareBackNavigation: false,
    hasNfc: false,
  });

  const bridge: IPlatformBridge = {
    get shellType() {
      return bridgeState.shellType;
    },
    detectCapabilities: async () => capabilities(),
    getCapabilities: () => capabilities(),
    exportBinary: async () => ({ ok: true, handledBy: 'web-download' }),
    printDocument: async () => true,
    registerBackHandler: () => () => true,
    logDiagnostic: () => undefined,
    openDevPanel: () => {
      bridgeState.devPanelOpened += 1;
      return true;
    },
    openExternalUrl: async () => true,
  };

  return {
    state,
    statusSnapshot,
    bridgeState,
    bridge,
    buildSummary,
    quotaResult,
    listDiagnosticLogs: vi.fn(async () => state.entries),
    getDiagnosticSummary: vi.fn(async () => buildSummary()),
    getDiagnosticConfig: vi.fn(() => state.config),
    updateDiagnosticConfig: vi.fn((patch: Partial<DiagnosticConfig>) => {
      state.config = { ...state.config, ...patch };
      return state.config;
    }),
    subscribeDiagnosticLogs: vi.fn(() => () => undefined),
    readEmergencySessionTrace: vi.fn(() => state.entries.slice(0, state.emergencyCount)),
    clearAllDiagnosticLogs: vi.fn(async () => {
      state.entries = [];
    }),
    logDiagnosticEvent: vi.fn(),
    verifyQuota: vi.fn(async () => quotaResult()),
    buildBundle: vi.fn(async (params: { includeData: boolean; includePhotos: boolean }) => {
      if (state.bundleError) throw state.bundleError;
      return {
        bytes: new Uint8Array(2048),
        filename: 'pedigree-support-bundle-2026.zip',
        logCount: state.entries.length,
        includedData: params.includeData,
        includedPhotos: params.includePhotos,
        animalCount: 4,
        photoCount: params.includePhotos ? 1 : 0,
      };
    }),
    downloadTextFile: vi.fn(async (_name: string, _content: string, _mime?: string) => undefined),
    downloadBinaryFile: vi.fn(async (_name: string, _bytes: Uint8Array, _mime?: string) => undefined),
    shareBinaryFileOrDownload: vi.fn(async (_params: unknown) => state.shareMode),
    copyTextWithFallback: vi.fn(async (_text: string) => state.copyMode),
    checkStorageStatus: vi.fn(async () => statusSnapshot),
  };
});

vi.mock('@app/PlatformBridgeContext', () => ({
  usePlatformBridge: () => mocks.bridge,
}));

vi.mock('@utils/webFileActions', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@utils/webFileActions')>();
  return {
    ...actual,
    downloadTextFile: (...args: Parameters<typeof actual.downloadTextFile>) =>
      mocks.downloadTextFile(...args),
    downloadBinaryFile: (...args: Parameters<typeof actual.downloadBinaryFile>) =>
      mocks.downloadBinaryFile(...args),
    shareBinaryFileOrDownload: (...args: Parameters<typeof actual.shareBinaryFileOrDownload>) =>
      mocks.shareBinaryFileOrDownload(...args),
    copyTextWithFallback: (...args: Parameters<typeof actual.copyTextWithFallback>) =>
      mocks.copyTextWithFallback(...args),
  };
});

vi.mock('../../app/ports/storageProtection', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../app/ports/storageProtection')>();
  return {
    ...actual,
    checkStorageStatus: (...args: Parameters<typeof actual.checkStorageStatus>) =>
      mocks.checkStorageStatus(...args),
    verifyStorageQuotaForDiagnosticAction: (
      ..._args: Parameters<typeof actual.verifyStorageQuotaForDiagnosticAction>
    ) => mocks.verifyQuota(),
    isQuotaExceededError: (err: unknown) =>
      err instanceof Error && /quota/i.test(err.message),
  };
});

const diagnosticsPort: DiagnosticsPort = {
  ...browserDiagnosticsPort,
  getDiagnosticConfig: mocks.getDiagnosticConfig,
  updateDiagnosticConfig: mocks.updateDiagnosticConfig,
  listDiagnosticLogs: mocks.listDiagnosticLogs,
  getDiagnosticSummary: mocks.getDiagnosticSummary,
  subscribeDiagnosticLogs: mocks.subscribeDiagnosticLogs,
  readEmergencySessionTrace: mocks.readEmergencySessionTrace,
  clearAllDiagnosticLogs: mocks.clearAllDiagnosticLogs,
  logDiagnosticEvent: mocks.logDiagnosticEvent,
  buildSupportBundleZipOffThread: mocks.buildBundle,
};

beforeEach(() => {
  mocks.state.config = { verboseEnabled: false, retentionDays: 7, supportEmail: '' };
  mocks.state.entries = [];
  mocks.state.emergencyCount = 0;
  mocks.state.quota = 'ok';
  mocks.state.copyMode = 'clipboard';
  mocks.state.shareMode = 'shared';
  mocks.state.nativeBridge = false;
  mocks.state.bundleError = null;
  mocks.bridgeState.shellType = 'web-browser';
  mocks.bridgeState.devPanelOpened = 0;
  setDiagnosticsPort(diagnosticsPort);
});

afterEach(() => {
  cleanup();
  resetDiagnosticsPort();
  vi.clearAllMocks();
});

function logEntry(overrides: Partial<DiagnosticLogEntry> = {}): DiagnosticLogEntry {
  return {
    id: 'log-1',
    timestampIso: '2026-11-29T10:00:00.000Z',
    timestampMs: Date.parse('2026-11-29T10:00:00.000Z'),
    sessionId: 'session-test',
    level: 'info',
    category: 'lifecycle',
    route: '/development',
    message: 'App opened cleanly',
    ...overrides,
  };
}

interface Deferred<T> {
  promise: Promise<T>;
  resolve: (value: T) => void;
  reject: (reason?: unknown) => void;
}

function deferred<T>(): Deferred<T> {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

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

function animalPhoto(): AnimalPhoto {
  return {
    id: 'photo-1',
    species: 'Rabbit',
    animalId: 'animal-1',
    isPrimary: true,
    sortOrder: 0,
    caption: '',
    originalFileName: 'photo.jpg',
    mimeType: 'image/webp',
    width: 960,
    height: 960,
    originalBytes: 2048,
    storedBytes: 1024,
    thumbnailDataUrl: 'data:image/webp;base64,AA',
    dataUrl: 'data:image/webp;base64,AA',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  };
}

function snapshotWith(overrides: Partial<WorkspaceSnapshot> = {}): WorkspaceSnapshot {
  return { ...makeCompactSampleSnapshot(), animalPhotos: [animalPhoto()], ...overrides };
}

const healthyReport: HealthReport = {
  scannedAtIso: '2026-11-29T10:00:00.000Z',
  healthy: true,
  autoRepairableCount: 0,
  totalIssueCount: 0,
  issues: [],
};

const unhealthyReport: HealthReport = {
  scannedAtIso: '2026-11-29T10:00:00.000Z',
  healthy: false,
  autoRepairableCount: 2,
  totalIssueCount: 3,
  issues: [
    {
      code: 'DUPLICATE_SPECIES_TATTOO',
      severity: 'warn',
      autoRepairable: true,
      count: 2,
      title: 'Duplicate tattoo in the same species',
      detail: 'Two rabbits share tag A1.',
    },
  ],
};

function footprint(overrides: Partial<PhotoStorageFootprintReport> = {}): PhotoStorageFootprintReport {
  return {
    analyzedAtIso: '2026-11-29T10:00:00.000Z',
    activePresetId: 'balanced',
    activePresetMaxDimension: 1280,
    totalPhotoCount: 3,
    totalStoredBytes: 3 * 1024,
    totalThumbnailBytes: 512,
    orphanPhotoIds: ['orphan-1'],
    orphanBytes: 1024,
    oversizedPhotoIds: ['big-1'],
    oversizedBytes: 4096,
    fullResPrunableIds: ['big-1'],
    estimatedReclaimableFullResBytes: 2048,
    speciesBreakdown: [
      {
        species: 'Rabbit',
        photoCount: 3,
        storedBytes: 3 * 1024,
        thumbnailBytes: 512,
        orphanCount: 1,
        oversizedCount: 1,
        fullResPrunableCount: 1,
      },
    ],
    ...overrides,
  };
}

function tierOneController(): DeviceCapabilityController {
  return {
    assessment: {
      tier: 1,
      definition: DEVICE_CAPABILITY_TIERS[1],
      formFactor: 'phone',
      confidence: 'estimated',
      signalSummary: 'test device',
      signals: {
        deviceMemoryGb: 1,
        hardwareConcurrency: 2,
        jsHeapLimitBytes: null,
        usedHeapBytes: null,
        userAgent: 'test',
        maxTouchPoints: 5,
        coarsePointer: true,
        screenWidthPx: 360,
        screenHeightPx: 640,
        devicePixelRatio: 2,
      },
      shouldApplyLowMemoryHandling: true,
    },
    browserCompatibility: {
      isOutdatedBrowser: false,
      outdatedReasons: [],
      wasmFallbackActive: false,
      shouldConfirmHeavyZipExport: false,
      heavyZipCautionReason: null,
      signals: {
        userAgent: 'test',
        promiseSupported: true,
        indexedDbSupported: true,
        wasmSupported: true,
        moduleWorkerSupported: true,
        opfsSupported: true,
        directoryPickerSupported: true,
        persistStorageSupported: true,
        clipboardWriteSupported: true,
        webShareFilesSupported: true,
        webpEncodeSupported: true,
        createImageBitmapSupported: true,
      },
      unavailableFeatures: [],
    },
    homeDismissed: false,
    settingsDismissed: false,
    homeVisible: true,
    settingsVisible: true,
    canCloseOnHome: true,
    canCloseInSettings: true,
    dismissOnHome: () => undefined,
    reopenOnHome: () => undefined,
    dismissInSettings: () => undefined,
    reopenInSettings: () => undefined,
    refreshDetection: () => undefined,
  };
}

function renderPanel(
  overrides: Partial<React.ComponentProps<typeof DiagnosticsAndSupportPanel>> = {}
) {
  const snapshot = overrides.snapshot ?? snapshotWith();
  const onHydrateSnapshotForExport = vi.fn(async () => snapshot);
  const onAnalyzePhotoFootprint = vi.fn(async () => footprint());
  const onPruneOrphanPhotos = vi.fn(async () => ({ removedCount: 2, reclaimedBytes: 1024 }));
  const onReoptimizeOversizedPhotos = vi.fn(async () => ({
    updatedCount: 1,
    oversizedFound: 1,
    reclaimedBytes: 2048,
  }));
  const onPruneFullResPhotoPayloads = vi.fn(async () => ({ prunedCount: 1, reclaimedBytes: 2048 }));
  const utils = render(
    <DiagnosticsAndSupportPanel
      snapshot={snapshot}
      onScanDatabaseHealth={async () => healthyReport}
      onRepairDatabaseHealth={vi.fn(async () => null)}
      onResetDatabaseConnection={vi.fn(async () => undefined)}
      onPurgeCorruptedCaches={vi.fn(async () => ({
        cachesCleared: 2,
        serviceWorkersUnregistered: 1,
        backupFilename: 'pedigree-backup-2026.zip',
        backupFailed: false,
      }))}
      onRefreshStorageStatus={vi.fn(async () => undefined)}
      onHydrateSnapshotForExport={onHydrateSnapshotForExport}
      onAnalyzePhotoFootprint={onAnalyzePhotoFootprint}
      onPruneOrphanPhotos={onPruneOrphanPhotos}
      onReoptimizeOversizedPhotos={onReoptimizeOversizedPhotos}
      onPruneFullResPhotoPayloads={onPruneFullResPhotoPayloads}
      {...overrides}
    />
  );
  return {
    ...utils,
    snapshot,
    onHydrateSnapshotForExport,
    onAnalyzePhotoFootprint,
    onPruneOrphanPhotos,
    onReoptimizeOversizedPhotos,
    onPruneFullResPhotoPayloads,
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
    fireEvent.click(screen.getByRole('button', { name: /Download Error Logs \(\.TXT\)/i }));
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
    expect(screen.getByRole('status').textContent).toMatch(/Downloaded .*\.txt/i);

    const jsonAnswer = deferred<undefined>();
    mocks.downloadTextFile.mockReturnValueOnce(jsonAnswer.promise);
    fireEvent.click(screen.getByRole('button', { name: /Download Error Logs \(\.JSON\)/i }));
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

    fireEvent.click(screen.getByRole('button', { name: /Download Error Logs \(\.TXT\)/i }));
    await waitFor(() => expect(mocks.downloadTextFile).toHaveBeenCalledTimes(1));
    const [, txtContent] = mocks.downloadTextFile.mock.calls[0];
    expect(txtContent).toContain('What you were doing:');
    expect(txtContent).toContain(action);
    await waitFor(() => expect(screen.getByRole('status').textContent).toMatch(/Downloaded .*\.txt/i));

    fireEvent.click(screen.getByRole('button', { name: /Download Error Logs \(\.JSON\)/i }));
    await waitFor(() => expect(mocks.downloadTextFile).toHaveBeenCalledTimes(2));
    const [, jsonContent] = mocks.downloadTextFile.mock.calls[1];
    expect(JSON.parse(jsonContent)).toMatchObject({ whatYouWereDoing: action });
    await waitFor(() => expect(screen.getByRole('status').textContent).toMatch(/Downloaded .*\.json/i));

    const dataBox = screen.getByLabelText(
      /Include a copy of my herd records and settings/i
    );
    fireEvent.click(dataBox);
    fireEvent.click(screen.getByRole('button', { name: /Download Bug Report \+ Data \(\.ZIP\)/i }));
    await waitFor(() =>
      expect(mocks.buildBundle).toHaveBeenCalledWith(
        expect.objectContaining({ includeData: true, keeperAction: action })
      )
    );
    await waitFor(() => expect(mocks.downloadBinaryFile).toHaveBeenCalledTimes(1));

    fireEvent.click(dataBox);
    fireEvent.click(screen.getByRole('button', { name: /Download Bug Report \(\.ZIP\)/i }));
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
    expect(screen.getByRole('button', { name: /Download Bug Report \(\.ZIP\)/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Send Bug Report \(\.ZIP\)/i })).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Bug Report \+ Data/i })).toBeNull();

    const binaryAnswer = deferred<undefined>();
    mocks.downloadBinaryFile.mockReturnValueOnce(binaryAnswer.promise);
    fireEvent.click(screen.getByRole('button', { name: /Download Bug Report \(\.ZIP\)/i }));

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

  it('rejects an invalid recipient before building a bundle', async () => {
    renderPanel();

    fireEvent.change(screen.getByLabelText(/Recipient Email/i), {
      target: { value: 'not-an-email' },
    });
    expect(screen.getByRole('alert').textContent).toMatch(/email/i);

    fireEvent.click(screen.getByRole('button', { name: /Download Bug Report \(\.ZIP\)/i }));

    await waitFor(() => expect(screen.getByRole('alert').textContent).toMatch(/email/i));
    expect(mocks.buildBundle).not.toHaveBeenCalled();
    expect(mocks.downloadBinaryFile).not.toHaveBeenCalled();
  });

  it('hydrates the export snapshot and downloads a bundle with workspace data and photos after the keeper ticks both boxes', async () => {
    const { onHydrateSnapshotForExport, snapshot } = renderPanel();

    fireEvent.click(
      screen.getByLabelText(/Include a copy of my herd records and settings/i)
    );
    fireEvent.click(screen.getByLabelText(/Include photos/i));
    fireEvent.change(screen.getByLabelText(/Recipient Email/i), {
      target: { value: 'support@example.com' },
    });
    const binaryAnswer = deferred<undefined>();
    mocks.downloadBinaryFile.mockReturnValueOnce(binaryAnswer.promise);
    fireEvent.click(screen.getByRole('button', { name: /Download Bug Report \+ Data \(\.ZIP\)/i }));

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
    expect(screen.getByRole('status').textContent).toMatch(/Downloaded .* 4 animals/i);
    expect(
      screen.getByRole('link', { name: /Open Email Draft \(support@example\.com\)/i })
    ).toBeTruthy();

    fireEvent.click(
      screen.getByLabelText(/Include a copy of my herd records and settings/i)
    );
    expect(screen.getByRole('button', { name: /Send Bug Report \(\.ZIP\)/i })).toBeTruthy();
    expect(screen.queryByLabelText(/Include photos/i)).toBeNull();
  });

  it('shares the bundle and reports a cancelled share sheet', async () => {
    mocks.state.shareMode = 'shared';
    renderPanel();

    fireEvent.change(screen.getByLabelText(/Recipient Email/i), {
      target: { value: 'support@example.com' },
    });
    const sharedAnswer = deferred<typeof mocks.state.shareMode>();
    mocks.shareBinaryFileOrDownload.mockReturnValueOnce(sharedAnswer.promise);
    fireEvent.click(screen.getByRole('button', { name: /Send Bug Report \(\.ZIP\)/i }));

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
    fireEvent.click(screen.getByRole('button', { name: /Send Bug Report \+ Data \(\.ZIP\)/i }));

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
    fireEvent.click(screen.getByRole('button', { name: /Download Bug Report \+ Data \(\.ZIP\)/i }));
    await waitFor(() => expect(screen.getByText(/Memory Caution for Older or Lower-Memory Device/i)).toBeTruthy());
    expect(mocks.buildBundle).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: /Untick Photos \(Safer \.ZIP\)/i }));
    expect(
      (screen.getByLabelText(/Include photos/i) as HTMLInputElement).checked
    ).toBe(false);

    fireEvent.click(screen.getByRole('button', { name: /Download Bug Report \+ Data \(\.ZIP\)/i }));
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
    fireEvent.click(screen.getByRole('button', { name: /Download Bug Report \+ Data \(\.ZIP\)/i }));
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
    fireEvent.click(screen.getByRole('button', { name: /Download Bug Report \+ Data \(\.ZIP\)/i }));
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
    fireEvent.click(screen.getByRole('button', { name: /Download Bug Report \+ Data \(\.ZIP\)/i }));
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
    fireEvent.click(screen.getByRole('button', { name: /Download Bug Report \(\.ZIP\)/i }));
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
    fireEvent.click(screen.getByRole('button', { name: /Download Bug Report \(\.ZIP\)/i }));
    // The bundle port rejecting is the signal; both status sentences are read after it.
    await waitFor(() =>
      expect(mocks.buildBundle.mock.calls.length).toBe(failingBundleCalls + 1)
    );
    await act(async () => {
      await Promise.resolve(mocks.buildBundle.mock.results[failingBundleCalls]?.value).catch(
        () => undefined
      );
    });
    expect(screen.getByRole('status').textContent).toMatch(/Uncheck photos or use lightweight/i);

    mocks.state.bundleError = new Error('Worker unavailable');
    const workerFailureCalls = mocks.buildBundle.mock.calls.length;
    fireEvent.click(screen.getByRole('button', { name: /Download Bug Report \(\.ZIP\)/i }));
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
      expect.objectContaining({ message: expect.stringMatching(/Failed to create bug report/i) })
    );
  });

  it('copies the support text report and falls back to a selectable box', async () => {
    renderPanel();

    const txtAnswer = deferred<undefined>();
    mocks.downloadTextFile.mockReturnValueOnce(txtAnswer.promise);
    fireEvent.click(screen.getByRole('button', { name: /Download Error Logs \(\.TXT\)/i }));
    await waitFor(() => expect(mocks.downloadTextFile).toHaveBeenCalledTimes(1));
    expect(mocks.downloadTextFile.mock.results[0]?.value).toBe(txtAnswer.promise);
    await act(async () => {
      txtAnswer.resolve(undefined);
      await txtAnswer.promise;
    });
    expect(screen.getByRole('button', { name: /Copy Text Report/i })).toBeTruthy();

    const copyAnswer = deferred<typeof mocks.state.copyMode>();
    mocks.copyTextWithFallback.mockReturnValueOnce(copyAnswer.promise);
    fireEvent.click(screen.getByRole('button', { name: /Copy Text Report/i }));
    await waitFor(() => expect(mocks.copyTextWithFallback).toHaveBeenCalledTimes(1));
    expect(mocks.copyTextWithFallback.mock.results[0]?.value).toBe(copyAnswer.promise);
    await act(async () => {
      copyAnswer.resolve('clipboard');
      await copyAnswer.promise;
    });
    expect(screen.getByRole('button', { name: /Copied Report/i })).toBeTruthy();
    expect(mocks.copyTextWithFallback).toHaveBeenCalledTimes(1);

    mocks.state.copyMode = 'unsupported';
    const unsupportedAnswer = deferred<typeof mocks.state.copyMode>();
    mocks.copyTextWithFallback.mockReturnValueOnce(unsupportedAnswer.promise);
    fireEvent.click(screen.getByRole('button', { name: /Copied Report/i }));
    await waitFor(() => expect(mocks.copyTextWithFallback).toHaveBeenCalledTimes(2));
    expect(mocks.copyTextWithFallback.mock.results[1]?.value).toBe(unsupportedAnswer.promise);
    await act(async () => {
      unsupportedAnswer.resolve('unsupported');
      await unsupportedAnswer.promise;
    });
    expect(screen.getByLabelText(/Selectable Support Text Report/i)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Hide box/i }));
    expect(screen.queryByLabelText(/Selectable Support Text Report/i)).toBeNull();
  });
});

describe('DiagnosticsAndSupportPanel maintenance', () => {
  it('analyzes photo storage, prunes orphans and re-optimizes oversized photos', async () => {
    const { onAnalyzePhotoFootprint, onPruneOrphanPhotos, onReoptimizeOversizedPhotos } =
      renderPanel();

    const analyzeAnswer = deferred<Awaited<ReturnType<typeof onAnalyzePhotoFootprint>>>();
    onAnalyzePhotoFootprint.mockReturnValueOnce(analyzeAnswer.promise);
    fireEvent.click(screen.getByRole('button', { name: /Analyze Photo Space/i }));

    await waitFor(() => expect(onAnalyzePhotoFootprint).toHaveBeenCalledTimes(1));
    expect(onAnalyzePhotoFootprint.mock.results[0]?.value).toBe(analyzeAnswer.promise);
    await act(async () => {
      analyzeAnswer.resolve(footprint());
      await analyzeAnswer.promise;
    });
    expect(screen.getByText(/Scanned 3 photo\(s\).*1 orphan\(s\), 1 oversized/i)).toBeTruthy();
    expect(screen.getByText(/Per-Species Photo Breakdown/i)).toBeTruthy();
    expect(screen.getByText(/1 orphan · 1 oversized/i)).toBeTruthy();

    const pruneAnswer = deferred<Awaited<ReturnType<typeof onPruneOrphanPhotos>>>();
    onPruneOrphanPhotos.mockReturnValueOnce(pruneAnswer.promise);
    fireEvent.click(screen.getByRole('button', { name: /Remove Orphan Photos \(1\)/i }));
    await waitFor(() => expect(onPruneOrphanPhotos).toHaveBeenCalledTimes(1));
    expect(onPruneOrphanPhotos.mock.results[0]?.value).toBe(pruneAnswer.promise);
    await act(async () => {
      pruneAnswer.resolve({ removedCount: 2, reclaimedBytes: 1024 });
      await pruneAnswer.promise;
    });
    await waitFor(() => expect(onAnalyzePhotoFootprint).toHaveBeenCalledTimes(2));
    await act(async () => {
      await Promise.resolve(onAnalyzePhotoFootprint.mock.results[1]?.value);
      await Promise.resolve();
    });
    expect(screen.getByRole('status').textContent).toMatch(/Removed 2 orphan photo\(s\)/i);

    const reoptAnswer = deferred<Awaited<ReturnType<typeof onReoptimizeOversizedPhotos>>>();
    onReoptimizeOversizedPhotos.mockReturnValueOnce(reoptAnswer.promise);
    fireEvent.click(screen.getByRole('button', { name: /Re-Optimize Oversized \(1\)/i }));
    await waitFor(() => expect(onReoptimizeOversizedPhotos).toHaveBeenCalledTimes(1));
    expect(onReoptimizeOversizedPhotos.mock.results[0]?.value).toBe(reoptAnswer.promise);
    await act(async () => {
      reoptAnswer.resolve({ updatedCount: 1, oversizedFound: 1, reclaimedBytes: 2048 });
      await reoptAnswer.promise;
    });
    await waitFor(() => expect(onAnalyzePhotoFootprint).toHaveBeenCalledTimes(3));
    await act(async () => {
      await Promise.resolve(onAnalyzePhotoFootprint.mock.results[2]?.value);
      await Promise.resolve();
    });
    expect(screen.getByRole('status').textContent).toMatch(/Re-optimized 1 of 1/i);
  });

  it('blocks re-optimization when the quota preflight refuses and cancels a full-res compaction', async () => {
    const { onAnalyzePhotoFootprint, onReoptimizeOversizedPhotos, onPruneFullResPhotoPayloads } =
      renderPanel();

    const analyzeAnswer = deferred<Awaited<ReturnType<typeof onAnalyzePhotoFootprint>>>();
    onAnalyzePhotoFootprint.mockReturnValueOnce(analyzeAnswer.promise);
    fireEvent.click(screen.getByRole('button', { name: /Analyze Photo Space/i }));
    await waitFor(() => expect(onAnalyzePhotoFootprint).toHaveBeenCalledTimes(1));
    expect(onAnalyzePhotoFootprint.mock.results[0]?.value).toBe(analyzeAnswer.promise);
    await act(async () => {
      analyzeAnswer.resolve(footprint());
      await analyzeAnswer.promise;
    });
    expect(screen.getByText(/Per-Species Photo Breakdown/i)).toBeTruthy();

    mocks.state.quota = 'blocked';
    const blockedQuota = deferred<DiagnosticQuotaPreflightResult>();
    mocks.verifyQuota.mockReturnValueOnce(blockedQuota.promise);
    fireEvent.click(screen.getByRole('button', { name: /Re-Optimize Oversized \(1\)/i }));
    await waitFor(() => expect(mocks.verifyQuota).toHaveBeenCalledTimes(1));
    expect(mocks.verifyQuota.mock.results[0]?.value).toBe(blockedQuota.promise);
    await act(async () => {
      blockedQuota.resolve(mocks.quotaResult());
      await blockedQuota.promise;
    });
    expect(screen.getByRole('status').textContent).toMatch(/Not enough storage/i);
    expect(onReoptimizeOversizedPhotos).not.toHaveBeenCalled();

    mocks.state.quota = 'ok';
    fireEvent.click(screen.getByRole('button', { name: /Preview Full-Res Compaction/i }));
    expect(screen.getByRole('alert').textContent).toMatch(/Backup Copy/i);
    fireEvent.click(screen.getByRole('button', { name: /Cancel/ }));
    expect(screen.queryByRole('alert')).toBeNull();

    const compactAnswer = deferred<Awaited<ReturnType<typeof onPruneFullResPhotoPayloads>>>();
    onPruneFullResPhotoPayloads.mockReturnValueOnce(compactAnswer.promise);
    fireEvent.click(screen.getByRole('button', { name: /Preview Full-Res Compaction/i }));
    fireEvent.click(screen.getByRole('button', { name: /Confirm Compact to Thumbnails/i }));
    await waitFor(() => expect(onPruneFullResPhotoPayloads).toHaveBeenCalledTimes(1));
    expect(onPruneFullResPhotoPayloads.mock.results[0]?.value).toBe(compactAnswer.promise);
    await act(async () => {
      compactAnswer.resolve({ prunedCount: 1, reclaimedBytes: 2048 });
      await compactAnswer.promise;
    });
    await waitFor(() => expect(onAnalyzePhotoFootprint).toHaveBeenCalledTimes(2));
    await act(async () => {
      await Promise.resolve(onAnalyzePhotoFootprint.mock.results[1]?.value);
      await Promise.resolve();
    });
    expect(screen.getByRole('status').textContent).toMatch(/Compacted 1 full-res/i);
  });

  it('previews full-res compaction with MB estimates, guards quota, and blocks Escape or cancel during a write', async () => {
    const onAnalyzePhotoFootprint = vi.fn(async () =>
      footprint({
        totalStoredBytes: 3 * 1024 * 1024,
        totalThumbnailBytes: 1024 * 1024,
        estimatedReclaimableFullResBytes: 2 * 1024 * 1024,
      })
    );
    const onPruneFullResPhotoPayloads = vi.fn(async () => ({
      prunedCount: 1,
      reclaimedBytes: 2 * 1024 * 1024,
    }));
    renderPanel({ onAnalyzePhotoFootprint, onPruneFullResPhotoPayloads });
    fireEvent.click(screen.getByRole('button', { name: /Analyze Photo Space/i }));
    await waitFor(() => expect(screen.getByText(/Scanned 3 photo/)).toBeTruthy());

    fireEvent.click(screen.getByRole('button', { name: /Preview Full-Res Compaction/i }));
    const preview = screen.getByRole('alert');
    expect(preview.textContent).toMatch(/3\.00 MB before, 1\.00 MB after/i);
    expect(preview.textContent).toMatch(/Storage check and Backup Copy run first/i);
    expect(preview.textContent).toMatch(/undo/i);
    expect(onPruneFullResPhotoPayloads).not.toHaveBeenCalled();
    expect(mocks.verifyQuota).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: /Cancel/ }));
    expect(screen.queryByRole('alert')).toBeNull();
    expect(onPruneFullResPhotoPayloads).not.toHaveBeenCalled();

    mocks.state.quota = 'blocked';
    fireEvent.click(screen.getByRole('button', { name: /Preview Full-Res Compaction/i }));
    fireEvent.click(screen.getByRole('button', { name: /Confirm Compact to Thumbnails/i }));
    await waitFor(() => expect(mocks.verifyQuota).toHaveBeenCalledTimes(1));
    await waitFor(() =>
      expect(screen.getByRole('status').textContent).toMatch(/Not enough storage/i)
    );
    expect(onPruneFullResPhotoPayloads).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toBeTruthy();

    mocks.state.quota = 'ok';
    const compactAnswer = deferred<Awaited<ReturnType<typeof onPruneFullResPhotoPayloads>>>();
    onPruneFullResPhotoPayloads.mockReturnValueOnce(compactAnswer.promise);
    fireEvent.click(screen.getByRole('button', { name: /Confirm Compact to Thumbnails/i }));
    await waitFor(() => expect(onPruneFullResPhotoPayloads).toHaveBeenCalledTimes(1));
    const cancelBtn = screen.getByRole('button', { name: /Cancel/ }) as HTMLButtonElement;
    const confirmBtn = screen.getByRole('button', {
      name: /Confirm Compact to Thumbnails/i,
    }) as HTMLButtonElement;
    expect(cancelBtn.disabled).toBe(true);
    expect(confirmBtn.disabled).toBe(true);
    fireEvent.keyDown(window, { key: 'Escape' });
    fireEvent.click(cancelBtn);
    fireEvent.click(document.body);
    expect(screen.getByRole('alert')).toBeTruthy();
    expect(screen.getByRole('status').textContent).toMatch(/Not enough storage/i);
    await act(async () => {
      compactAnswer.resolve({ prunedCount: 1, reclaimedBytes: 2 * 1024 * 1024 });
      await compactAnswer.promise;
    });
    await waitFor(() =>
      expect(screen.getByRole('status').textContent).toMatch(/Backup Copy saved first/i)
    );
    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull());
    expect(onPruneFullResPhotoPayloads).toHaveBeenCalledTimes(1);
  });

  it('reports the health scan, repairs and locates conflicts', async () => {
    const onScanDatabaseHealth = vi.fn(async () => unhealthyReport);
    const onRepairDatabaseHealth = vi.fn(async () => ({
      nextSnapshot: snapshotWith(),
      repairsApplied: ['Relinked two orphaned parents', 'Cleared a circular sire link'],
      reportBefore: unhealthyReport,
      reportAfter: healthyReport,
    }));
    const onLocateConflicts = vi.fn();
    renderPanel({
      onScanDatabaseHealth,
      onRepairDatabaseHealth,
      onLocateConflicts,
    });

    const scanAnswer = deferred<HealthReport>();
    onScanDatabaseHealth.mockReturnValueOnce(scanAnswer.promise);
    fireEvent.click(screen.getByRole('button', { name: /Check Herd Health/i }));
    await waitFor(() => expect(onScanDatabaseHealth).toHaveBeenCalledTimes(1));
    expect(onScanDatabaseHealth.mock.results[0]?.value).toBe(scanAnswer.promise);
    await act(async () => {
      scanAnswer.resolve(unhealthyReport);
      await scanAnswer.promise;
    });
    expect(screen.getByText(/Found 3 structural issue\(s\)/i)).toBeTruthy();
    expect(screen.getByText(/Two rabbits share tag A1/i)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Locate Conflicts in Herd/i }));
    expect(onLocateConflicts).toHaveBeenCalledTimes(1);

    const repairAnswer = deferred<Awaited<ReturnType<typeof onRepairDatabaseHealth>>>();
    onRepairDatabaseHealth.mockReturnValueOnce(repairAnswer.promise);
    fireEvent.click(screen.getByRole('button', { name: /Auto-Repair \(Zero Data Loss\)/i }));
    await waitFor(() => expect(onRepairDatabaseHealth).toHaveBeenCalledTimes(1));
    expect(onRepairDatabaseHealth.mock.results[0]?.value).toBe(repairAnswer.promise);
    await act(async () => {
      repairAnswer.resolve({
        nextSnapshot: snapshotWith(),
        repairsApplied: ['Relinked two orphaned parents', 'Cleared a circular sire link'],
        reportBefore: unhealthyReport,
        reportAfter: healthyReport,
      });
      await repairAnswer.promise;
    });
    expect(screen.getByText(/All Clear/i)).toBeTruthy();
    expect(screen.getByText(/Applied 2 safe repair\(s\)/i)).toBeTruthy();
    expect(screen.getByText(/Relinked two orphaned parents/i)).toBeTruthy();
  });

  it('runs rung 1 and rung 2 safe actions and reports failures without a success line', async () => {
    const onPurgeCorruptedCaches = vi.fn<
      (options: { downloadBackupFirst: boolean; rebuildLocalDb: boolean }) => Promise<{
        cachesCleared: number;
        serviceWorkersUnregistered: number;
        backupFilename: string | null;
        backupFailed?: boolean;
      }>
    >(async () => ({
      cachesCleared: 2,
      serviceWorkersUnregistered: 1,
      backupFilename: 'pedigree-backup-2026.zip',
      backupFailed: false,
    }));
    renderPanel({ onPurgeCorruptedCaches });

    const rungTitles = screen.getAllByText(/^Rung [1-4] —/).map((el) => el.textContent?.slice(0, 6));
    expect(rungTitles).toEqual(['Rung 1', 'Rung 2', 'Rung 3', 'Rung 4']);
    expect(screen.getByRole('button', { name: /Clear old app files/i }).className).toContain(
      'min-h-[44px]'
    );
    expect(screen.getByRole('button', { name: /Clear caches/i }).className).toContain(
      'min-h-[44px]'
    );

    const purgeAnswer = deferred<Awaited<ReturnType<typeof onPurgeCorruptedCaches>>>();
    onPurgeCorruptedCaches.mockReturnValueOnce(purgeAnswer.promise);
    fireEvent.click(screen.getByRole('button', { name: /Clear caches/i }));
    await waitFor(() =>
      expect(onPurgeCorruptedCaches).toHaveBeenCalledWith({
        downloadBackupFirst: true,
        rebuildLocalDb: false,
      })
    );
    await act(async () => {
      purgeAnswer.resolve({
        cachesCleared: 2,
        serviceWorkersUnregistered: 1,
        backupFilename: 'pedigree-backup-2026.zip',
        backupFailed: false,
      });
      await purgeAnswer.promise;
    });
    await waitFor(() =>
      expect(screen.getByRole('status').textContent).toMatch(
        /Cleared 2 cache\(s\).*Backup: pedigree-backup-2026\.zip/i
      )
    );

    mocks.state.quota = 'blocked';
    fireEvent.click(screen.getByRole('button', { name: /Clear caches/i }));
    await waitFor(() => expect(screen.getByRole('alert').textContent).toMatch(/Low space|Free space is too low/i));
    expect(onPurgeCorruptedCaches).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('status')).toBeNull();

    mocks.state.quota = 'ok';
    onPurgeCorruptedCaches.mockResolvedValueOnce({
      cachesCleared: 1,
      serviceWorkersUnregistered: 0,
      backupFilename: null,
      backupFailed: true,
    });
    fireEvent.click(screen.getByRole('button', { name: /Clear caches/i }));
    await waitFor(() => expect(screen.getByRole('alert').textContent).toMatch(/safety copy failed/i));
    expect(screen.queryByRole('status')).toBeNull();

    onPurgeCorruptedCaches.mockRejectedValueOnce(new Error('Cache purge failed.'));
    fireEvent.click(screen.getByRole('button', { name: /Clear caches/i }));
    await waitFor(() => expect(screen.getByRole('alert').textContent).toContain('Cache purge failed.'));
  });

  it('never shows a rung 1 success banner when old app files clear without a safety copy', async () => {
    const onPurgeCorruptedCaches = vi.fn(async () => ({
      cachesCleared: 2,
      serviceWorkersUnregistered: 1,
      backupFilename: null,
      backupFailed: true,
    }));
    renderPanel({ onPurgeCorruptedCaches });
    fireEvent.click(screen.getByRole('button', { name: /Clear old app files/i }));
    await waitFor(() => expect(screen.getByRole('alert').textContent).toMatch(/safety copy failed/i));
    expect(screen.queryByRole('status')).toBeNull();
    expect(screen.queryByText(/Old app files cleared\./i)).toBeNull();
  });

  it('blocks Rung 3 without a verified backup, and never shows success when the backup step fails', async () => {
    const onPurgeCorruptedCaches = vi.fn(async () => ({
      cachesCleared: 3,
      serviceWorkersUnregistered: 1,
      backupFilename: null,
      backupFailed: false,
    }));
    const onCreateVerifiedPreUpgradeBackup = vi.fn<
      () => Promise<{ verified: boolean; checksumSha256: string; fileName: string } | null>
    >(async () => ({
      verified: true,
      checksumSha256: 'a'.repeat(64),
      fileName: 'pedigree-pre-upgrade-backup-test.json',
    }));
    renderPanel({ onPurgeCorruptedCaches, onCreateVerifiedPreUpgradeBackup });

    const phraseInput = screen.getByLabelText(/Type REBUILD DB to confirm/i);
    expect(phraseInput.getAttribute('autoCorrect')).toBe('off');
    expect(phraseInput.getAttribute('autoCapitalize')).toBe('none');
    expect(phraseInput.getAttribute('spellCheck')).toBe('false');
    expect(phraseInput.className).toContain('min-h-[44px]');

    const rebuildButton = screen.getByRole('button', { name: /Rebuild local database/i });
    fireEvent.change(phraseInput, {
      target: { value: DESTRUCTIVE_CONFIRM_PHRASES.rebuild_local_db },
    });
    expect(rebuildButton.hasAttribute('disabled')).toBe(true);
    fireEvent.click(rebuildButton);
    expect(onPurgeCorruptedCaches).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: /Create & verify backup/i }));
    await waitFor(() => expect(onCreateVerifiedPreUpgradeBackup).toHaveBeenCalledTimes(1));
    await waitFor(() =>
      expect(screen.getByRole('status').textContent).toMatch(
        /Verified backup: pedigree-pre-upgrade-backup-test\.json/i
      )
    );
    expect(rebuildButton.hasAttribute('disabled')).toBe(false);
    fireEvent.click(rebuildButton);
    await waitFor(() =>
      expect(onPurgeCorruptedCaches).toHaveBeenCalledWith({
        downloadBackupFirst: false,
        rebuildLocalDb: true,
      })
    );
    await waitFor(() =>
      expect(screen.getByRole('status').textContent).toMatch(
        /Local database rebuilt\. Verified backup: pedigree-pre-upgrade-backup-test\.json/i
      )
    );
    expect(screen.queryByRole('alert')).toBeNull();

    onCreateVerifiedPreUpgradeBackup.mockResolvedValueOnce(null);
    fireEvent.click(screen.getByRole('button', { name: /Create & verify backup/i }));
    await waitFor(() => expect(screen.getByRole('alert').textContent).toMatch(/Backup not verified/i));
    fireEvent.change(phraseInput, {
      target: { value: DESTRUCTIVE_CONFIRM_PHRASES.rebuild_local_db },
    });
    expect(rebuildButton.hasAttribute('disabled')).toBe(true);
    fireEvent.click(screen.getByRole('checkbox', { name: /I have no verified backup/i }));
    expect(rebuildButton.hasAttribute('disabled')).toBe(false);
    onPurgeCorruptedCaches.mockResolvedValueOnce({
      cachesCleared: 3,
      serviceWorkersUnregistered: 1,
      backupFilename: null,
      backupFailed: true,
    });
    fireEvent.click(rebuildButton);
    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toMatch(/safety backup failed/i)
    );
    expect(screen.queryByRole('status')).toBeNull();
    expect(screen.queryByText(/Retained /)).toBeNull();
  });

  it('stops a Rung 3 rebuild when space is short unless the keeper also chooses no backup copy', async () => {
    const onPurgeCorruptedCaches = vi.fn(async () => ({
      cachesCleared: 2,
      serviceWorkersUnregistered: 1,
      backupFilename: null,
      backupFailed: false,
    }));
    renderPanel({
      onPurgeCorruptedCaches,
      onCreateVerifiedPreUpgradeBackup: vi.fn<
        () => Promise<{ verified: boolean; checksumSha256: string; fileName: string } | null>
      >(async () => null),
    });
    mocks.state.quota = 'blocked';
    fireEvent.change(screen.getByLabelText(/Type REBUILD DB to confirm/i), {
      target: { value: DESTRUCTIVE_CONFIRM_PHRASES.rebuild_local_db },
    });
    fireEvent.click(screen.getByRole('checkbox', { name: /I have no verified backup/i }));
    const rebuildButton = screen.getByRole('button', { name: /Rebuild local database/i });
    expect(rebuildButton.hasAttribute('disabled')).toBe(false);
    fireEvent.click(rebuildButton);
    await waitFor(() => expect(screen.getByRole('alert').textContent).toMatch(/Low space|Free space is too low/i));
    expect(onPurgeCorruptedCaches).not.toHaveBeenCalled();
    expect(screen.queryByRole('status')).toBeNull();

    fireEvent.click(screen.getByRole('checkbox', { name: /Proceed without a backup copy/i }));
    fireEvent.click(rebuildButton);
    await waitFor(() =>
      expect(onPurgeCorruptedCaches).toHaveBeenCalledWith({
        downloadBackupFirst: false,
        rebuildLocalDb: true,
      })
    );
    await waitFor(() =>
      expect(screen.getByRole('status').textContent).toMatch(/rebuilt without a backup copy/i)
    );
  });

  it('keeps Rung 3 blocked when a verified backup check is not available', async () => {
    const onPurgeCorruptedCaches = vi.fn(async () => ({
      cachesCleared: 3,
      serviceWorkersUnregistered: 1,
      backupFilename: null,
    }));
    renderPanel({ onPurgeCorruptedCaches });
    fireEvent.click(screen.getByRole('button', { name: /Create & verify backup/i }));
    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toMatch(/No verified backup check/i)
    );
    fireEvent.change(screen.getByLabelText(/Type REBUILD DB to confirm/i), {
      target: { value: DESTRUCTIVE_CONFIRM_PHRASES.rebuild_local_db },
    });
    expect(
      screen.getByRole('button', { name: /Rebuild local database/i }).hasAttribute('disabled')
    ).toBe(true);
    expect(onPurgeCorruptedCaches).not.toHaveBeenCalled();
  });

  it('places Rung 4 start-over with a plain typed confirmation', async () => {
    renderPanel();
    expect(screen.getByText('Rung 4 — Start over (factory reset)')).toBeTruthy();
    await screen.findByTestId('maintenance-factory-reset');
    fireEvent.click(screen.getByRole('button', { name: /Erase everything in this browser/i }));
    const input = screen.getByPlaceholderText(DESTRUCTIVE_CONFIRM_PHRASES.erase_everything);
    expect(input.getAttribute('autoCorrect')).toBe('off');
    expect(input.getAttribute('autoCapitalize')).toBe('none');
    expect(input.getAttribute('spellCheck')).toBe('false');
    expect(input.className).toContain('min-h-[44px]');
  });

  it('honours the visibleSections and collapsible props', () => {
    const onToggleExpanded = vi.fn();
    const { rerender } = renderPanel({
      visibleSections: 'maintenance',
      collapsible: true,
      expanded: false,
      onToggleExpanded,
    });

    expect(screen.queryByRole('button', { name: /Inspect Captured Logs/i })).toBeNull();
    expect(screen.getByText(/Device Storage, Photo Space & Cache Recovery/i)).toBeTruthy();

    const toggle = screen.getByRole('button', { expanded: false });
    fireEvent.click(toggle);
    expect(onToggleExpanded).toHaveBeenCalledTimes(1);

    rerender(
      <DiagnosticsAndSupportPanel
        snapshot={snapshotWith()}
        onScanDatabaseHealth={async () => healthyReport}
        onRepairDatabaseHealth={vi.fn(async () => null)}
        onResetDatabaseConnection={vi.fn(async () => undefined)}
        onPurgeCorruptedCaches={vi.fn(async () => ({
          cachesCleared: 0,
          serviceWorkersUnregistered: 0,
          backupFilename: null,
        }))}
        visibleSections="logs-and-support"
        collapsible={false}
      />
    );

    expect(screen.getByRole('button', { name: /Inspect Captured Logs/i })).toBeTruthy();
    expect(screen.queryByText(/Photo Space & Orphan Attachment Pruner/i)).toBeNull();
  });
});
