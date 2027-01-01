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
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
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

// Every icon in the console and its child workspaces is decorative and no test asserts the SVG
// artwork. Stubbing the icon components keeps the same labels, roles and DOM hooks without
// rebuilding icon trees on every console open and re-render.
vi.mock('lucide-react', () => {
  const Icon = () => null;
  const names = [
    'Activity', 'AlertTriangle', 'Archive', 'ArchiveRestore', 'ArrowLeftRight', 'BookOpen',
    'Bug', 'Calendar', 'Camera', 'Check', 'CheckCircle2', 'ChevronDown', 'ChevronUp', 'Clock',
    'Cloud', 'CloudOff', 'Copy', 'Cpu', 'Database', 'Download', 'Eye', 'EyeOff', 'FileArchive',
    'FileCode2', 'FileJson2', 'FileSpreadsheet', 'FileText', 'FileUp', 'FolderSearch', 'FolderSync',
    'FolderUp', 'HardDrive', 'HelpCircle', 'Image', 'Images', 'Info', 'KeyRound', 'Layers',
    'Lightbulb', 'ListOrdered', 'Loader2', 'Lock', 'Mail', 'Plus', 'Radio', 'RefreshCw',
    'RotateCcw', 'ScanText', 'Search', 'Share2', 'ShieldAlert', 'ShieldCheck', 'Sparkles', 'Tag',
    'Terminal', 'Trash2', 'Unlock', 'Upload', 'Wifi', 'WifiOff', 'Wrench', 'X', 'Zap',
  ];
  return Object.fromEntries(names.map((name) => [name, Icon]));
});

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
  syncCommitHandlers: [] as Array<() => void>,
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
  subscribeCrossTabDbCommits: (handler: () => void) => {
    portState.syncCommitHandlers.push(handler);
    return () => {
      const index = portState.syncCommitHandlers.indexOf(handler);
      if (index >= 0) portState.syncCommitHandlers.splice(index, 1);
    };
  },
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

function quotaProbeResult() {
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

// The console only reads the compact snapshot; build it once for all 17 renders in this file.
const sharedSampleSnapshot = makeCompactSampleSnapshot();

function renderConsole(overrides: Partial<React.ComponentProps<typeof DevelopmentScreen>> = {}) {
  const snapshot = sharedSampleSnapshot;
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

/**
 * Opens one workspace and every section inside it. `Open All Sections` mounts all four workspaces at
 * once, so a test that only drives storage paid for runtime, logs and maintenance too; this keeps the
 * same assertions on a third of the tree. The section expanders are the buttons that own a
 * `-panel` region, so the loop stops at the last one instead of guessing how many a workspace has.
 */
function openWorkspace(tab: RegExp) {
  fireEvent.click(screen.getByRole('tab', { name: tab }));
  for (;;) {
    const collapsed = screen
      .getAllByRole('button')
      .filter(
        (element) =>
          element.getAttribute('aria-expanded') === 'false' &&
          (element.getAttribute('aria-controls') ?? '').endsWith('-panel')
      );
    if (collapsed.length === 0) return;
    fireEvent.click(collapsed[0]);
  }
}

function openEverything() {
  fireEvent.click(screen.getByRole('button', { name: /Open All Sections/i }));
}

afterEach(() => {
  cleanup();
  clearSandboxModuleOverrides();
  resetSandboxModuleOverridesCache();
  vi.clearAllMocks();
  portState.verifyQuota.mockReset();
  portState.inspectOpfs.mockResolvedValue(opfsReport());
  portState.runCanary.mockResolvedValue({ ok: true, skipped: false, skippedHeavyZip: false });
  portState.sweepTmp.mockResolvedValue({ filesRemoved: 2, bytesFreed: 4096 });
  portState.flushVault.mockResolvedValue({ pushed: 1, skippedReason: null });
});

beforeEach(() => {
  setSandboxModuleOverride('admin', 'active');
  resetSandboxModuleOverridesCache();
  portState.syncCommitHandlers.length = 0;
  portState.loadSyncOps.mockReset();
  portState.loadSyncOps.mockResolvedValue([]);
  portState.verifyQuota.mockReset();
  portState.verifyQuota.mockResolvedValue(quotaProbeResult());
  portState.inspectOpfs.mockResolvedValue(opfsReport());
  portState.runCanary.mockResolvedValue({ ok: true, skipped: false, skippedHeavyZip: false });
  portState.sweepTmp.mockResolvedValue({ filesRemoved: 2, bytesFreed: 4096 });
  portState.flushVault.mockResolvedValue({ pushed: 1, skippedReason: null });
  Object.defineProperty(URL, 'createObjectURL', {
    configurable: true,
    value: vi.fn(() => 'blob:development-screen'),
  });
  Object.defineProperty(URL, 'revokeObjectURL', { configurable: true, value: vi.fn() });
});

describe('DevelopmentScreen storage workspaces', () => {
  it('renders host telemetry, the quota probe verdict and the OPFS namespace inventory', async () => {
    const { onRefreshStorageStatus } = renderConsole();
    openWorkspace(/Storage is full/);

    expect(screen.getByText('Detected Hardware Class')).toBeTruthy();
    expect(screen.getByText(/Storage & Quota Headroom/)).toBeTruthy();
    expect(screen.getByText('0 local snapshot(s)')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Run Quota Pre-Flight Probe' }));
    // The quota port's recorded call and settled answer are the write signal; the verdict is read after it.
    await waitFor(() => expect(portState.verifyQuota).toHaveBeenCalledTimes(1));
    await expect(portState.verifyQuota.mock.results[0]?.value).resolves.toEqual(quotaProbeResult());
    await waitFor(() =>
      expect(screen.getByText('Quota headroom OK for the archive probe')).toBeTruthy()
    );
    expect(screen.getByText(/17.6 MB remains/)).toBeTruthy();
    expect(onRefreshStorageStatus).toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Refresh Quota Status' }));
    await waitFor(() => expect(onRefreshStorageStatus).toHaveBeenCalledTimes(2));

    expect(screen.getAllByText('/backups').length).toBeGreaterThan(0);
    expect(screen.getByText('vault-2026-11.json')).toBeTruthy();
    expect(screen.getByText('DIR')).toBeTruthy();

    const namespaceButton = (path: string) => {
      const button = screen
        .getAllByRole('button')
        .find((el) => (el.textContent ?? '').startsWith(path));
      if (!button) throw new Error(`No OPFS namespace button for ${path}`);
      return button;
    };
    fireEvent.click(namespaceButton('/tmp'));
    expect(document.body.textContent).toMatch(/is currently empty/);
    fireEvent.click(namespaceButton('/cold'));
    expect(screen.getByText('bundle.zip')).toBeTruthy();
  });

  it('runs the canary, sweeps orphan temp files and flushes vaults to the sync folder', async () => {
    renderConsole();
    openWorkspace(/Storage is full/);

    fireEvent.click(screen.getByRole('button', { name: /Run Export Canary Probe/i }));
    // Each OPFS action writes through its port; wait on the call and its settled answer, then read the feedback.
    await waitFor(() => expect(portState.runCanary).toHaveBeenCalledTimes(1));
    await expect(portState.runCanary.mock.results[0]?.value).resolves.toMatchObject({ ok: true });
    await waitFor(() =>
      expect(screen.getByText(/OPFS \/tmp round-trip canary passed cleanly/)).toBeTruthy()
    );

    fireEvent.click(screen.getByRole('button', { name: /Sweep Orphan \/tmp/i }));
    await waitFor(() => expect(portState.sweepTmp).toHaveBeenCalledTimes(1));
    await expect(portState.sweepTmp.mock.results[0]?.value).resolves.toEqual({
      filesRemoved: 2,
      bytesFreed: 4096,
    });
    await waitFor(() =>
      expect(screen.getByText(/Swept 2 stale \/tmp file\(s\)/)).toBeTruthy()
    );

    fireEvent.click(screen.getByRole('button', { name: /Flush Vault to Sync Folder/i }));
    await waitFor(() => expect(portState.flushVault).toHaveBeenCalledTimes(1));
    await expect(portState.flushVault.mock.results[0]?.value).resolves.toEqual({
      pushed: 1,
      skippedReason: null,
    });
    await waitFor(() =>
      expect(screen.getByText(/Pushed 1 OPFS vault snapshot\(s\)/)).toBeTruthy()
    );
    expect(portState.flushVault).toHaveBeenCalled();
  });

  it('reports a skipped or failed canary instead of claiming success', async () => {
    portState.runCanary
      .mockResolvedValueOnce({ ok: false, skipped: true, reason: 'tab hidden' })
      .mockResolvedValueOnce({ ok: false, skipped: false, reason: 'checksum mismatch' });
    renderConsole();
    openWorkspace(/Storage is full/);

    fireEvent.click(screen.getByRole('button', { name: /Run Export Canary Probe/i }));
    await waitFor(() => expect(portState.runCanary).toHaveBeenCalledTimes(1));
    await expect(portState.runCanary.mock.results[0]?.value).resolves.toMatchObject({
      ok: false,
      skipped: true,
      reason: 'tab hidden',
    });
    await waitFor(() =>
      expect(screen.getByText(/Export canary skipped \(OPFS unavailable or browser tab hidden\)/)).toBeTruthy()
    );

    fireEvent.click(screen.getByRole('button', { name: /Run Export Canary Probe/i }));
    await waitFor(() => expect(portState.runCanary).toHaveBeenCalledTimes(2));
    await expect(portState.runCanary.mock.results[1]?.value).resolves.toMatchObject({
      ok: false,
      skipped: false,
      reason: 'checksum mismatch',
    });
    await waitFor(() =>
      expect(screen.getByText(/OPFS canary failed: checksum mismatch/)).toBeTruthy()
    );
  });

  it('dismisses the prune offload notice and honours the pre-upgrade backup tools', async () => {
    const onCreateVerifiedPreUpgradeBackup = vi.fn(async () => ({
      verified: true,
      checksumSha256: 'abcdef1234567890abcdef',
      fileName: 'pre-upgrade.json',
    }));
    const onSaveManualOpfsVaultBackup = vi.fn(async () => undefined);
    renderConsole({ onCreateVerifiedPreUpgradeBackup, onSaveManualOpfsVaultBackup });
    openWorkspace(/Storage is full/);

    expect(screen.getByText(/OPFS Prune Offload Notice \(not_configured\)/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss Warning' }));
    expect(portState.clearPruneWarning).toHaveBeenCalled();
    expect(screen.queryByText(/OPFS Prune Offload Notice/)).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Create & Verify Pre-Upgrade Backup' }));
    // The backup handler prop is the write; wait on its call and settled answer before reading the status.
    await waitFor(() => expect(onCreateVerifiedPreUpgradeBackup).toHaveBeenCalledTimes(1));
    await expect(onCreateVerifiedPreUpgradeBackup.mock.results[0]?.value).resolves.toMatchObject({
      verified: true,
      fileName: 'pre-upgrade.json',
    });
    await waitFor(() =>
      expect(screen.getByText(/Verified OPFS snapshot pre-upgrade\.json \(SHA-256 abcdef123456\.\.\.\)/)).toBeTruthy()
    );
    expect(portState.markBackupVerified).toHaveBeenCalledWith(true);

    fireEvent.click(screen.getByRole('button', { name: 'Save Manual OPFS Snapshot' }));
    await waitFor(() => expect(onSaveManualOpfsVaultBackup).toHaveBeenCalledTimes(1));
    await expect(onSaveManualOpfsVaultBackup.mock.results[0]?.value).resolves.toBeUndefined();
    await waitFor(() =>
      expect(screen.getByText('Saved manual OPFS Vault snapshot.')).toBeTruthy()
    );
    expect(onSaveManualOpfsVaultBackup).toHaveBeenCalledWith('Manual Development Vault snapshot');
  });

  it('surfaces a failed pre-upgrade verification as feedback rather than a silent no-op', async () => {
    const onCreateVerifiedPreUpgradeBackup = vi.fn(async () => null);
    renderConsole({ onCreateVerifiedPreUpgradeBackup });
    openWorkspace(/Storage is full/);
    fireEvent.click(screen.getByRole('button', { name: 'Create & Verify Pre-Upgrade Backup' }));
    await waitFor(() => expect(onCreateVerifiedPreUpgradeBackup).toHaveBeenCalledTimes(1));
    await expect(onCreateVerifiedPreUpgradeBackup.mock.results[0]?.value).resolves.toBeNull();
    await waitFor(() =>
      expect(
        screen.getByText(/Pre-upgrade snapshot could not be SHA-256 verified in this browser/)
      ).toBeTruthy()
    );
    expect(portState.markBackupVerified).not.toHaveBeenCalled();
  });
});

describe('DevelopmentScreen runtime workspaces', () => {
  it('drives the update policy, release-gate check and the apply action', async () => {
    renderConsole();
    openWorkspace(/App won't load \/ looks old/);

    expect(screen.getByText(/v9\.9\.9/)).toBeTruthy();
    expect(screen.getByText(/Gate Decision: Schema gate holds the swap/)).toBeTruthy();
    expect(screen.getByText('Verified')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Check Release Manifest Now' }));
    // The release-gate port's call and settled answer drive the feedback; read the feedback after them.
    await waitFor(() => expect(portState.checkNow).toHaveBeenCalledTimes(1));
    await expect(portState.checkNow.mock.results[0]?.value).resolves.toBe('checked');
    await waitFor(() =>
      expect(screen.getByText('Verified remote version.json & status.json manifests.')).toBeTruthy()
    );
    expect(portState.checkNow).toHaveBeenCalledWith(true);

    fireEvent.click(screen.getByRole('button', { name: 'Apply Available Update' }));
    expect(portState.applyUpdate).toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: /Pinned Hold/ }));
    expect(portState.setPolicy).toHaveBeenCalledWith('pinned');
    expect(screen.getByText('Update policy set to "pinned".')).toBeTruthy();
  });

  it('toggles manual offline, probes reachability and reclaims the idle worker', async () => {
    const { deviceCapability } = renderConsole();
    openWorkspace(/App won't load \/ looks old/);

    fireEvent.click(screen.getByRole('button', { name: 'Enable Manual Offline Mode' }));
    expect(portState.setManualOffline).toHaveBeenCalledWith(true);

    fireEvent.click(screen.getByRole('button', { name: 'Test Live Reachability & Time' }));
    expect(portState.probeNow).toHaveBeenCalledWith({ timeoutMs: 3500 });

    expect(screen.getByText('WebAssembly (SQLite)')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Re-probe Hardware' }));
    expect(deviceCapability.refreshDetection).toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Terminate Idle Archive Worker' }));
    expect(screen.getByText(/Terminated idle Archive\/Import Web Worker/)).toBeTruthy();
    expect(deviceCapability.refreshDetection).toHaveBeenCalledTimes(2);
  });

  it('says at the switch what can still use the network under Manual Offline Mode', () => {
    renderConsole();
    openWorkspace(/App won't load \/ looks old/);

    const notice = within(
      screen.getByRole('note', { name: 'What Manual Offline Mode does not hold back' })
    );
    expect(
      notice.getByText(
        /Manual Offline Mode holds the app's own checks\. These can still use the network while it is on:/
      )
    ).toBeTruthy();
    expect(notice.getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      'With a newer build, the browser still downloads the new offline helper.',
      'The app shows a notice after that download.',
    ]);
    expect(notice.getByText('Use airplane mode when nothing may leave the phone.')).toBeTruthy();
  });

  it('lists the paused freeze queue, resumes a job and reloads the sync counters', async () => {
    const onOpenImportExportHub = vi.fn();
    renderConsole({ onOpenImportExportHub });
    openWorkspace(/App won't load \/ looks old/);

    expect(screen.getByText(/Photo re-optimization/)).toBeTruthy();
    expect(screen.getByText(/Interrupted twice by tab freeze/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Resume' }));
    expect(portState.resumeJob).toHaveBeenCalledWith('task-1');

    expect(screen.getByText('dev-abc')).toBeTruthy();
    expect(screen.getByText('Not connected')).toBeTruthy();
    const before = portState.loadSyncOps.mock.calls.length;
    fireEvent.click(screen.getByRole('button', { name: 'Reload Sync Outbox State' }));
    await waitFor(() =>
      expect(portState.loadSyncOps.mock.calls.length).toBeGreaterThan(before)
    );
    expect(screen.getByText(/No native WebView bridge events recorded in this session/)).toBeTruthy();

    const openHub = screen.getByRole('button', { name: 'Open Import/Export Hub' });
    expect(screen.queryByRole('button', { name: /Open Sync & Delta Channel UI/ })).toBeNull();
    fireEvent.click(openHub);
    expect(onOpenImportExportHub).toHaveBeenCalledWith('sync');
  });

  it('loads queued outbox ops on open and refreshes when a save commits', async () => {
    const queued = [{ op_id: 'op-1' }, { op_id: 'op-2' }] as never;
    portState.loadSyncOps.mockResolvedValue(queued);
    renderConsole({ syncOperations: [] });
    openWorkspace(/App won't load \/ looks old/);

    await waitFor(() =>
      expect(screen.getAllByText(/2 ops · 0 conflicts/).length).toBeGreaterThan(0)
    );
    portState.loadSyncOps.mockResolvedValue([
      { op_id: 'op-1' },
      { op_id: 'op-2' },
      { op_id: 'op-3' },
    ] as never);
    act(() => {
      for (const handler of [...portState.syncCommitHandlers]) handler();
    });
    await waitFor(() =>
      expect(screen.getAllByText(/3 ops · 0 conflicts/).length).toBeGreaterThan(0)
    );
  });

  it('rejects a short diagnostic message and then records a validated event', async () => {
    renderConsole();
    openWorkspace(/Check or save a backup/);

    const message = screen.getByPlaceholderText('Manual heap / storage verification breadcrumb');
    fireEvent.change(message, { target: { value: 'no' } });
    fireEvent.click(screen.getByRole('button', { name: 'Record Validated Event' }));
    expect(screen.getByRole('alert').textContent).toMatch(
      /Diagnostic message must be at least 3 printable characters/
    );
    expect(portState.logDiagnosticEvent).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText('Level'), { target: { value: 'warn' } });
    fireEvent.change(screen.getByLabelText('Category'), { target: { value: 'storage' } });
    fireEvent.change(message, { target: { value: 'Heap checked after photo prune' } });
    fireEvent.change(
      screen.getByPlaceholderText('Observed behavior or reproduction context...'),
      { target: { value: 'Ran after the 507 breaker tripped.' } }
    );
    fireEvent.click(screen.getByRole('button', { name: 'Record Validated Event' }));

    expect(portState.logDiagnosticEvent).toHaveBeenCalledTimes(1);
    const event = portState.logDiagnosticEvent.mock.calls[0][0];
    expect(event.level).toBe('warn');
    expect(event.category).toBe('storage');
    expect(event.message).toBe('Heap checked after photo prune');
    expect(event.details.note).toBe('Ran after the 507 breaker tripped.');
    expect(
      screen.getByText(/Recorded validated \[warn\/storage\] event into diagnostic log/)
    ).toBeTruthy();
    expect((message as HTMLInputElement).value).toBe('');
  });

  it('seeds sample testing herds without arming the destructive lab', async () => {
    const { onSeedAllSpecies } = renderConsole();
    openWorkspace(/Check or save a backup/);
    expect(
      screen.getByRole('heading', { level: 2, name: 'Testing Fixture Generator' })
    ).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Seed Sample Testing Data' }));
    await waitFor(() => expect(onSeedAllSpecies).toHaveBeenCalledTimes(1));
    await expect(onSeedAllSpecies.mock.results[0]?.value).resolves.toBeUndefined();
    expect(
      await screen.findByText('Seeded sample testing animals across predefined species.')
    ).toBeTruthy();
  });
});

/**
 * The reset lab's own budget. Every reset is one long write behind a painted note, and under a
 * loaded full-suite run the frame before the write plus the settle after it can outlast vitest's
 * 15 s default. `routeTable` got the same 180 s for the same reason: a test's own budget must cover
 * the work it does, or a slow clock reads as a broken screen.
 */
const RESET_LAB_TIMEOUT_MS = 180_000;

describe('DevelopmentScreen maintenance resets', { timeout: RESET_LAB_TIMEOUT_MS }, () => {
  it('downloads a pre-reset JSON snapshot and records the export', async () => {
    const onHydrateSnapshotForExport = vi.fn(async () => makeCompactSampleSnapshot());
    const { recordBackupExport } = renderConsole({ onHydrateSnapshotForExport });
    openWorkspace(/Start over/);

    fireEvent.click(screen.getByRole('button', { name: 'Download Pre-Reset JSON' }));
    // The snapshot export port's call and settled snapshot are the write signal; the status is read after it.
    await waitFor(() => expect(onHydrateSnapshotForExport).toHaveBeenCalledTimes(1));
    await expect(onHydrateSnapshotForExport.mock.results[0]?.value).resolves.toBeDefined();
    await waitFor(() =>
      expect(screen.getByText(/Saved pre-reset JSON backup pedigree-full-backup-/)).toBeTruthy()
    );
    expect(recordBackupExport).toHaveBeenCalledWith('json', expect.stringMatching(/\.json$/));
    expect(onHydrateSnapshotForExport).toHaveBeenCalledTimes(1);
  });

  it('runs the sync-outbox, wipe and factory resets only after the exact phrase', async () => {
    const {
      onClearLocalSyncAndReminderState,
      onClearAllRecords,
      onRestoreFactoryDefaults,
    } = renderConsole();
    openEverything();

    fireEvent.click(screen.getByRole('button', { name: /Arm Destructive Controls/i }));
    expect(screen.getAllByText(/Safety Armed/i).length).toBeGreaterThan(0);

    fireEvent.change(screen.getByPlaceholderText('RESET SYNC'), {
      target: { value: 'reset sync' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Reset Sync Outbox' }));
    // Each reset handler prop is the write; wait on its call and settled promise, then read the feedback.
    await waitFor(() => expect(onClearLocalSyncAndReminderState).toHaveBeenCalledTimes(1));
    await expect(
      onClearLocalSyncAndReminderState.mock.results[0]?.value
    ).resolves.toBeUndefined();
    await waitFor(() =>
      expect(
        screen.getByText(/Cleared local delta sync outbox queue, conflict log, and reminder snooze/)
      ).toBeTruthy()
    );
    expect(portState.logDiagnosticEvent).toHaveBeenCalledWith(
      expect.objectContaining({ level: 'warn', category: 'storage' })
    );

    fireEvent.change(screen.getByPlaceholderText('WIPE RECORDS'), {
      target: { value: 'WIPE RECORDS' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Wipe All Records' }));
    await waitFor(() => expect(onClearAllRecords).toHaveBeenCalledTimes(1));
    await expect(onClearAllRecords.mock.results[0]?.value).resolves.toBeUndefined();
    await waitFor(() =>
      expect(
        screen.getByText('All animal, breeding, cage, task, care log, and show records cleared.')
      ).toBeTruthy()
    );

    fireEvent.change(screen.getByPlaceholderText('FACTORY RESET'), {
      target: { value: 'FACTORY RESET' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Factory Reset App' }));
    await waitFor(() => expect(onRestoreFactoryDefaults).toHaveBeenCalledTimes(1));
    await expect(onRestoreFactoryDefaults.mock.results[0]?.value).resolves.toBeUndefined();
    await waitFor(() =>
      expect(
        screen.getByText('App restored to factory defaults and sample herds reloaded.')
      ).toBeTruthy()
    );
  });

  it('names the sample-herd seed while it is in flight', async () => {
    let release: () => void = () => undefined;
    const onSeedAllSpecies = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          release = resolve;
        })
    );
    renderConsole({ onSeedAllSpecies });
    openEverything();

    fireEvent.click(screen.getByRole('button', { name: /Seed Sample Testing Data/i }));

    // The screen paints its in-flight note one frame before it calls the seed, so the note alone does
    // not say the write has started. Waiting for the call makes `release` the write's own resolver;
    // calling the placeholder ran while the promise was still pending, and it never settled — that
    // race, not the wording, is what changed the failing test's name from run to run.
    await waitFor(() => expect(onSeedAllSpecies).toHaveBeenCalledTimes(1));
    expect(
      screen.getByText(/Seeding sample herds for every predefined species\. This can take/)
    ).toBeTruthy();

    release();
    await expect(onSeedAllSpecies.mock.results[0]?.value).resolves.toBeUndefined();

    // The handler clears the in-flight note in `finally`, after the write resolves, so the note going
    // away is a settle signal the screen publishes. The finished wording only appears once React has
    // painted the settled state, so waiting on that wording was a guess about the clock.
    await waitFor(() =>
      expect(
        screen.queryByText(/Seeding sample herds for every predefined species\. This can take/)
      ).toBeNull()
    );
    expect(
      screen.getByText('Seeded sample testing animals across predefined species.')
    ).toBeTruthy();
  });

  it('names the wipe and the factory reset while each write is in flight', async () => {
    let releaseWipe: () => void = () => undefined;
    let releaseFactory: () => void = () => undefined;
    const onClearAllRecords = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          releaseWipe = resolve;
        })
    );
    const onRestoreFactoryDefaults = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          releaseFactory = resolve;
        })
    );
    renderConsole({ onClearAllRecords, onRestoreFactoryDefaults });
    openEverything();
    fireEvent.click(screen.getByRole('button', { name: /Arm Destructive Controls/i }));

    fireEvent.change(screen.getByPlaceholderText('WIPE RECORDS'), {
      target: { value: 'WIPE RECORDS' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Wipe All Records' }));
    // Release only once the wipe port has been called, so the resolver is the write's own and not the
    // pending-placeholder no-op. See the seed test for the race this removes.
    await waitFor(() => expect(onClearAllRecords).toHaveBeenCalledTimes(1));
    expect(
      screen.getByText(/Clearing [\d,]+ records\. This can take a few seconds/)
    ).toBeTruthy();
    releaseWipe();
    await expect(onClearAllRecords.mock.results[0]?.value).resolves.toBeUndefined();
    await waitFor(() =>
      expect(
        screen.queryByText(/Clearing [\d,]+ records\. This can take a few seconds/)
      ).toBeNull()
    );
    expect(
      screen.getByText('All animal, breeding, cage, task, care log, and show records cleared.')
    ).toBeTruthy();

    fireEvent.change(screen.getByPlaceholderText('FACTORY RESET'), {
      target: { value: 'FACTORY RESET' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Factory Reset App' }));
    await waitFor(() => expect(onRestoreFactoryDefaults).toHaveBeenCalledTimes(1));
    expect(
      screen.getByText(/Resetting the workspace and loading the sample herds\. This can take/)
    ).toBeTruthy();
    releaseFactory();
    await expect(onRestoreFactoryDefaults.mock.results[0]?.value).resolves.toBeUndefined();
    await waitFor(() =>
      expect(
        screen.queryByText(/Resetting the workspace and loading the sample herds\. This can take/)
      ).toBeNull()
    );
    expect(
      screen.getByText('App restored to factory defaults and sample herds reloaded.')
    ).toBeTruthy();
  });

  it('shows the thrown message when a reset fails and leaves the phrase gate closed', async () => {
    const onClearAllRecords = vi.fn(async () => {
      throw new Error('SQLite handle is locked by another tab.');
    });
    renderConsole({ onClearAllRecords });
    openWorkspace(/Start over/);

    fireEvent.click(screen.getByRole('button', { name: /Arm Destructive Controls/i }));
    fireEvent.change(screen.getByPlaceholderText('WIPE RECORDS'), {
      target: { value: 'WIPE RECORDS' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Wipe All Records' }));
    // The rejected reset port is the write signal; the alert is read after it settles.
    await waitFor(() => expect(onClearAllRecords).toHaveBeenCalledTimes(1));
    await expect(onClearAllRecords.mock.results[0]?.value).rejects.toThrow(
      'SQLite handle is locked by another tab.'
    );
    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toMatch(
        /SQLite handle is locked by another tab/
      )
    );
    expect((screen.getByPlaceholderText('WIPE RECORDS') as HTMLInputElement).value).toBe(
      'WIPE RECORDS'
    );
  });
});
