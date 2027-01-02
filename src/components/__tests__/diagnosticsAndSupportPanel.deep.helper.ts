/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Shared mocks, fixtures and pure render-prop builder for the diagnostics panel deep tests.
 * This helper does not set a test environment or render components.
 */

import { vi } from 'vitest';
import type { ComponentProps } from 'react';
import type { IPlatformBridge } from '@engine/bridge/index';
import type { AnimalPhoto, WorkspaceSnapshot } from '../../domain/models';
import { makeCompactSampleSnapshot } from '../../domain/__tests__/testFixtures';
import type { HealthReport } from '../../domain/dataHealthCheck';
import type { PhotoStorageFootprintReport } from '../../domain/photoMaintenance';
import { DEVICE_CAPABILITY_TIERS } from '../../domain/deviceCapability';
import type { DeviceCapabilityController } from '../../app/ports/deviceCapabilityDetector';
import {
  browserDiagnosticsPort,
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
import type { DiagnosticsAndSupportPanel } from '../DiagnosticsAndSupportPanel';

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

const compactSnapshotTemplate = makeCompactSampleSnapshot();

function snapshotWith(overrides: Partial<WorkspaceSnapshot> = {}): WorkspaceSnapshot {
  return { ...structuredClone(compactSnapshotTemplate), animalPhotos: [animalPhoto()], ...overrides };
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

function buildPanelProps(
  snapshot: WorkspaceSnapshot,
  overrides: Partial<ComponentProps<typeof DiagnosticsAndSupportPanel>> = {}
) {
  const defaults = {
    snapshot,
    onScanDatabaseHealth: async () => healthyReport,
    onRepairDatabaseHealth: vi.fn(async () => null),
    onResetDatabaseConnection: vi.fn(async () => undefined),
    onPurgeCorruptedCaches: vi.fn(async () => ({
      cachesCleared: 2,
      serviceWorkersUnregistered: 1,
      backupFilename: 'pedigree-backup-2026.zip',
      backupFailed: false,
    })),
    onRefreshStorageStatus: vi.fn(async () => undefined),
    onHydrateSnapshotForExport: vi.fn(async () => snapshot),
    onAnalyzePhotoFootprint: vi.fn(async () => footprint()),
    onPruneOrphanPhotos: vi.fn(async () => ({ removedCount: 2, reclaimedBytes: 1024 })),
    onReoptimizeOversizedPhotos: vi.fn(async () => ({
      updatedCount: 1,
      oversizedFound: 1,
      reclaimedBytes: 2048,
    })),
    onPruneFullResPhotoPayloads: vi.fn(async () => ({ prunedCount: 1, reclaimedBytes: 2048 })),
  };
  return { ...defaults, ...overrides } as typeof defaults;
}

function resetDiagnosticsTestState(): void {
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
}

export {
  mocks,
  diagnosticsPort,
  logEntry,
  deferred,
  animalPhoto,
  snapshotWith,
  healthyReport,
  unhealthyReport,
  footprint,
  tierOneController,
  buildPanelProps,
  resetDiagnosticsTestState,
};
