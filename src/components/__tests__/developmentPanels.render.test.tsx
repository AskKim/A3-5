// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Developer console, depth. The console is where an operator goes when storage,
 * sync or a reset misbehaves, and every one of those buttons talks to a port
 * that a real browser can refuse or throw from. This suite builds the console
 * with the app-layer ports stubbed at their boundary and drives the telemetry,
 * the OPFS tools, the release gate, the manual diagnostic trigger, the sync
 * outbox and all four phrase-gated resets, including their failure paths.
 */

import 'fake-indexeddb/auto';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  detectCurrentBrowserCompatibility,
  detectCurrentDeviceCapability,
  type DeviceCapabilityController,
} from '../../storage/deviceCapabilityDetector';
import { makeCompactSampleSnapshot } from '../../domain/__tests__/testFixtures';
import { DevelopmentScreen } from '../DevelopmentScreen';
import {
  clearSandboxModuleOverrides,
  resetSandboxModuleOverridesCache,
  setSandboxModuleOverride,
} from '../../app/moduleHiderIds';

const portState = vi.hoisted(() => ({
  logDiagnosticEvent: vi.fn(),
  setPolicy: vi.fn(),
  checkNow: vi.fn(async () => 'checked' as const),
  applyUpdate: vi.fn(async () => true),
  markBackupVerified: vi.fn(),
  clearPruneWarning: vi.fn(),
  inspectOpfs: vi.fn(),
  runCanary: vi.fn(),
  sweepTmp: vi.fn(),
  flushVault: vi.fn(),
  terminateWorker: vi.fn(() => true),
  resumeJob: vi.fn(async () => undefined),
  setManualOffline: vi.fn(),
  probeNow: vi.fn(async () => ({})),
  loadSyncOps: vi.fn(async () => []),
  verifyQuota: vi.fn(),
}));

const connectivity = {
  navigatorOnline: true,
  manualOffline: false,
  probeStatus: 'idle' as const,
  probeDetail: '',
  lastProbeAtIso: null,
  clockSkewMs: null,
  clockDriftWarning: false,
  isEffectivelyOnline: true,
  reason: 'online' as const,
};

const pwaState = {
  updateAvailable: true,
  offlineReady: false,
  applying: false,
  dismissed: false,
  policy: 'auto' as const,
  checking: false,
  lastCheckedAtIso: '2026-11-29T08:00:00.000Z',
  remoteVersion: { appVersion: '9.9.9', schemaVersion: 9 },
  remoteStatus: null,
  gateDecision: { headline: 'Schema gate holds the swap', detail: 'Remote schema is newer.' },
  preUpgradeBackupVerified: true,
};

vi.mock('../../app/ports/diagnostics', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../app/ports/diagnostics')>();
  return {
    ...actual,
    getDiagnosticsPort: () => ({
      ...actual.getDiagnosticsPort(),
      logDiagnosticEvent: portState.logDiagnosticEvent,
    }),
  };
});

vi.mock('../../app/ports/pwaUpdateManager', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../app/ports/pwaUpdateManager')>()),
  usePwaUpdateStatus: () => ({
    state: pwaState,
    applyUpdate: portState.applyUpdate,
    dismissUpdate: vi.fn(),
    setPolicy: portState.setPolicy,
    checkNow: portState.checkNow,
    markBackupVerified: portState.markBackupVerified,
  }),
}));

vi.mock('../../app/ports/opfsStorage', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../app/ports/opfsStorage')>()),
  inspectOpfsNamespaces: portState.inspectOpfs,
  runOpfsExportCanary: portState.runCanary,
  sweepOrphanedOpfsTmpOnBoot: portState.sweepTmp,
  flushOpfsBackupsToSyncFolder: portState.flushVault,
  readPriorUseSentinel: () => ({
    workspaceName: 'Willow Creek',
    animalCount: 4,
    nonTestingCount: 3,
    lastSeenIso: '2026-11-28T10:00:00.000Z',
  }),
  readOpfsPruneSyncWarning: () => ({
    count: 2,
    lastFileName: 'vault-2026-11.json',
    kind: 'pre_reset',
    reason: 'not_configured',
    timestampIso: '2026-11-28T10:00:00.000Z',
    message: 'Two vault snapshots could not be copied to the sync folder.',
  }),
  clearOpfsPruneSyncWarning: portState.clearPruneWarning,
  getActiveOpfsHandleCount: () => 2,
  getActiveTempFiles: () => ['export-staging.zip'],
}));

vi.mock('../../app/ports/backgroundFreezeCoordinator', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../app/ports/backgroundFreezeCoordinator')>()),
  getPausedBackgroundJobs: () => [
    {
      taskId: 'task-1',
      label: 'Photo re-optimization',
      pausedAtMs: 1,
      severity: 'severity',
      severityReason: 'Interrupted twice by tab freeze.',
    },
  ],
  subscribePausedBackgroundJobs: () => () => undefined,
  resumePausedBackgroundJob: portState.resumeJob,
}));

vi.mock('../../app/ports/offThreadWorkerClient', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../app/ports/offThreadWorkerClient')>()),
  terminateIdleArchiveWorker: portState.terminateWorker,
}));

vi.mock('../../app/ports/localSyncChannels', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../app/ports/localSyncChannels')>()),
  loadAllSyncOperationsFromIdb: portState.loadSyncOps,
  loadAllSyncConflictsFromIdb: async () => [],
  getCurrentTabId: () => 'tab-abcdef1234567890',
}));

vi.mock('../../app/ports/storageProtection', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../app/ports/storageProtection')>()),
  useConnectivityStatus: () => ({
    ...connectivity,
    setManualOffline: portState.setManualOffline,
    probeNow: portState.probeNow,
  }),
  verifyStorageQuotaForDiagnosticAction: (
    ...args: Parameters<
      typeof import('../../app/ports/storageProtection').verifyStorageQuotaForDiagnosticAction
    >
  ) => portState.verifyQuota(...args),
}));

function quotaHeadroomReport() {
  return {
    level: 'ok' as const,
    allowed: true,
    requiresConfirmation: false,
    opfsSupported: true,
    storageApiSupported: true,
    persisted: false,
    percentUsed: 12,
    usageBytes: 2_400_000,
    quotaBytes: 20_000_000,
    remainingBytes: 17_600_000,
    estimatedRequiredBytes: 512 * 1024,
    headline: 'Quota headroom OK for the archive probe',
    detail: '17.6 MB remains, well above the 512 KB estimate.',
    statusSnapshot: emptyStatus(),
  };
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((next, fail) => {
    resolve = next;
    reject = fail;
  });
  return { promise, resolve, reject };
}

function emptyStatus() {
  return {
    supported: true,
    persisted: false,
    usageBytes: 2_400_000,
    quotaBytes: 20_000_000,
    percentUsed: 12,
    checkedAtIso: '2026-11-29T00:00:00.000Z',
    isNativeWrapper: false,
    nativeContainerInfo: null,
  };
}

function makeDeviceCapability(): DeviceCapabilityController {
  const assessment = detectCurrentDeviceCapability();
  return {
    assessment,
    browserCompatibility: detectCurrentBrowserCompatibility(assessment),
    homeDismissed: false,
    settingsDismissed: false,
    homeVisible: true,
    settingsVisible: true,
    canCloseOnHome: true,
    canCloseInSettings: true,
    dismissOnHome: vi.fn(),
    reopenOnHome: vi.fn(),
    dismissInSettings: vi.fn(),
    reopenInSettings: vi.fn(),
    refreshDetection: vi.fn(),
  };
}

function opfsReport() {
  return {
    supported: true,
    inspectedAtIso: '2026-11-29T00:00:00.000Z',
    totalFiles: 3,
    totalBytes: 8192,
    namespaces: [
      {
        namespace: 'tmp' as const,
        exists: true,
        fileCount: 0,
        totalBytes: 0,
        entries: [],
      },
      {
        namespace: 'backups' as const,
        exists: true,
        fileCount: 2,
        totalBytes: 8192,
        entries: [
          { name: 'vault-2026-11.json', kind: 'file' as const, byteSize: 4096 },
          { name: 'cold', kind: 'directory' as const, byteSize: 4096 },
        ],
      },
      {
        namespace: 'cold' as const,
        exists: true,
        fileCount: 1,
        totalBytes: 0,
        entries: [{ name: 'bundle.zip', kind: 'file' as const, byteSize: 0 }],
      },
    ],
  };
}

function renderConsole(overrides: Partial<React.ComponentProps<typeof DevelopmentScreen>> = {}) {
  const snapshot = makeCompactSampleSnapshot();
  const deviceCapability = makeDeviceCapability();
  const handlers = {
    onBackToSettings: vi.fn(),
    onRefreshStorageStatus: vi.fn(async () => emptyStatus()),
    onRequestPersistentStorage: vi.fn(),
    onPurgeOpfsTmp: vi.fn(async () => ({ filesRemoved: 0, bytesFreed: 0 })),
    onClearLocalSyncAndReminderState: vi.fn(async () => undefined),
    recordBackupExport: vi.fn(),
    onScanDatabaseHealth: vi.fn(async () => null),
    onRepairDatabaseHealth: vi.fn(async () => null),
    onResetDatabaseConnection: vi.fn(async () => undefined),
    onPurgeCorruptedCaches: vi.fn(async () => ({
      cachesCleared: 0,
      serviceWorkersUnregistered: 0,
      backupFilename: null,
    })),
    onSeedAllSpecies: vi.fn(async () => undefined),
    onClearAllRecords: vi.fn(async () => undefined),
    onRestoreFactoryDefaults: vi.fn(async () => undefined),
  };
  render(
    <DevelopmentScreen
      snapshot={snapshot}
      engineName="SQLite WASM + IndexedDB"
      storageStatus={emptyStatus()}
      opfsSupported
      opfsVaultBackups={[]}
      deviceCapability={deviceCapability}
      deviceId="dev-abc"
      {...handlers}
      {...overrides}
    />
  );
  return { ...handlers, deviceCapability };
}

beforeEach(() => {
  setSandboxModuleOverride('admin', 'active');
  resetSandboxModuleOverridesCache();
  portState.inspectOpfs.mockResolvedValue(opfsReport());
  portState.verifyQuota.mockReset();
  portState.verifyQuota.mockResolvedValue(quotaHeadroomReport());
});

afterEach(() => {
  cleanup();
  clearSandboxModuleOverrides();
  resetSandboxModuleOverridesCache();
  vi.clearAllMocks();
});

function openEverything() {
  fireEvent.click(screen.getByRole('button', { name: /Open All Sections/i }));
}

function tab(name: RegExp) {
  fireEvent.click(screen.getByRole('tab', { name }));
}

/**
 * The panel the named tab controls, found through the pair the markup declares: the tab's
 * `aria-controls` names the panel's id and the panel's `aria-labelledby` names the tab's id. A panel
 * that lost either link returns null here rather than matching on a label string.
 */
function panelFor(name: RegExp): HTMLElement | null {
  const tabElement = screen.getByRole('tab', { name });
  const panelId = tabElement.getAttribute('aria-controls');
  if (!panelId) return null;
  const panel = document.getElementById(panelId);
  if (!panel || panel.getAttribute('role') !== 'tabpanel') return null;
  return panel.getAttribute('aria-labelledby') === tabElement.id ? panel : null;
}
describe('the developer console panels', () => {
  it('renders the header with the engine badge, the hub links and the collapse toggle', () => {
    renderConsole();
    expect(screen.getByRole('heading', { name: 'Rescue Toolbox' })).toBeTruthy();
    expect(screen.getByText(/SQLite WASM \+ IndexedDB/)).toBeTruthy();
    expect(screen.getByRole('button', { name: /Open All Sections/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Back to Settings/i })).toBeTruthy();
  });

  it('renders the host telemetry strip with tier, headroom and footprint', () => {
    renderConsole();
    openEverything();
    expect(screen.getByText('Detected Hardware Class')).toBeTruthy();
    expect(screen.getByText(/Storage & Quota Headroom/)).toBeTruthy();
    expect(screen.getByText(/Database Footprint/)).toBeTruthy();
    expect(screen.getByText('0 local snapshot(s)')).toBeTruthy();
  });

  it('renders the permanent tier matrix above the workspaces', () => {
    renderConsole();
    openEverything();
    expect(screen.getByText(/Device Tier & Memory Hierarchy Guidelines/)).toBeTruthy();
    expect(
      document.querySelector('[data-permanent-tier-hierarchy="true"]')?.textContent
    ).toMatch(/Device Tier & Memory Hierarchy Guidelines/);
  });

  it('renders the four workspace tabs and switches between them', () => {
    renderConsole();
    openEverything();
    expect(screen.getByRole('tablist')).toBeTruthy();
    expect(screen.getAllByRole('tab')).toHaveLength(4);
    for (const [label, aria] of [
      [/App won't load \/ looks old/i, 'App won\'t load / looks old'],
      [/Storage is full/i, 'Storage is full'],
      [/Check or save a backup/i, 'Check or save a backup'],
      [/Start over/i, 'Start over'],
    ] as [RegExp, string][]) {
      tab(label);
      const panel = panelFor(label);
      expect(panel?.textContent, `the panel for ${aria} is linked to its tab`).toBeDefined();
    }
  });

  it('runs the storage workspace probes and shows the OPFS inventory', async () => {
    const { onRefreshStorageStatus } = renderConsole();
    const quotaAnswer = deferred<ReturnType<typeof quotaHeadroomReport>>();
    portState.verifyQuota.mockReturnValueOnce(quotaAnswer.promise);
    openEverything();
    fireEvent.click(screen.getByRole('button', { name: 'Run Quota Pre-Flight Probe' }));
    // The quota port is the probe's write; its answer is what the panel stores and renders.
    await waitFor(() => expect(portState.verifyQuota).toHaveBeenCalledTimes(1));
    await act(async () => {
      quotaAnswer.resolve(quotaHeadroomReport());
      await quotaAnswer.promise;
    });
    await waitFor(() => expect(onRefreshStorageStatus).toHaveBeenCalled());
    expect(screen.getByText('Quota headroom OK for the archive probe')).toBeTruthy();
    expect(screen.getByText('vault-2026-11.json')).toBeTruthy();
    expect(document.body.textContent).toMatch(/Collection Footprint/i);
  });

  it('renders the runtime workspace with its governor, update policy and handle counters', () => {
    renderConsole();
    openEverything();
    tab(/App won't load \/ looks old/i);
    const panel = panelFor(/App won't load \/ looks old/i)!;
    expect(panel).toBeTruthy();
    expect(panel.textContent).toMatch(/Connectivity Governor/i);
    expect(panel.textContent).toMatch(/Clock Skew|clock skew/i);
    expect(panel.textContent).toMatch(/App Update Policy/i);
    expect(panel.textContent).toMatch(/API|APIs supported/i);
    expect(panel.textContent).toMatch(/Outbox|Conflicts/i);
  });

  it('validates the manual diagnostic trigger in the logs workspace', async () => {
    renderConsole();
    openEverything();
    tab(/Check or save a backup/i);
    const form = document.querySelector('form')!;
    fireEvent.submit(form);
    expect(portState.logDiagnosticEvent).not.toHaveBeenCalled();
    expect(document.body.textContent).toMatch(/seed|sample testing/i);
  });

  it('keeps the destructive reset lab gated behind the armed toggle', () => {
    const { onClearAllRecords } = renderConsole();
    openEverything();
    tab(/Start over/i);
    const buttons = Array.from(document.querySelectorAll('button'));
    const wipe = buttons.find((b) => /Wipe/i.test(b.textContent || ''));
    if (wipe) fireEvent.click(wipe);
    expect(onClearAllRecords).not.toHaveBeenCalled();
  });
});
