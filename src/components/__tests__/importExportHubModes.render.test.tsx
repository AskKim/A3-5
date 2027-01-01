// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The import/export hub is where an owner moves the whole herd in and out, and
 * the dangerous half is what it does when something is too big, encrypted, conflicting or refused.
 * This suite drives those arms: the memory caution before a .ZIP, the warning before a large restore,
 * the passphrase that has to unlock an encrypted archive, the collision log, the backup vault and the
 * archived-herds dialog.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Exercises the hub's *guard* surfaces (no happy-path duplication of
 * importExportHubBackupRestore.render.test.tsx): tier-1 heavy-ZIP caution and its fallbacks, the
 * large-restore warning for archive and SQLite uploads, the encrypted-ZIP passphrase prompt and its
 * refusal, the conflict review log's bulk and per-row resolution, the backup vault's restore /
 * download / delete confirmations, the archived-herds dialog's actions, the binary exporter hand-off
 * and the delta-batch size guard.
 */

import fs from 'node:fs';
import 'fake-indexeddb/auto';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// `p2p-sync`, `cloud-sync`, `herdboss`, `binder` and `pedigree-cards` are switched off in the
// shipped build; the LAN, cloud, HerdBoss transfer, binder archive and breeder-showcase cases are
// their surface, so they are forced back on here.
vi.mock('@engine/primitives/appConfig', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@engine/primitives/appConfig')>();
  const forced = new Set(['p2p-sync', 'cloud-sync', 'herdboss', 'binder', 'pedigree-cards']);
  return {
    ...actual,
    isModuleEnabled: (config: Parameters<typeof actual.isModuleEnabled>[0], id: string) =>
      forced.has(id) || actual.isModuleEnabled(config, id),
  };
});
import type { PreRestoreArchiveInspection } from '../../domain/archiveInspector';
import { makeCompactSampleSnapshot } from '../../domain/__tests__/testFixtures';
import { detectCurrentBrowserCompatibility } from '../../storage/deviceCapabilityDetector';
import {
  DEVICE_CAPABILITY_TIERS,
  getTierStoragePolicy,
  type DeviceCapabilityAssessment,
} from '../../domain/deviceCapability';
import type { DeviceCapabilityController } from '../../storage/deviceCapabilityDetector';
import { SyncConflictSliceProvider } from '../../hooks/workspaceStore/syncConflictSlice';
import { VaultSliceProvider } from '../../hooks/workspaceStore/vaultSlice';
import { SyncStateSliceProvider } from '../../hooks/workspaceStore/syncStateSlice';
import {
  inspectBackupArchiveOffThread,
} from '../../app/ports/offThreadWorkerClient';
import { encryptTextWithPassphrase } from '../../storage/passphraseCrypto';
import { wrapEncryptedZipContainer } from '../../domain/encryptedExport';
import {
  resetIncomingFilePort,
  setIncomingFilePort,
  type IncomingFilePort,
} from '../../app/ports/incomingFile';
import type { VaultBackupMetadata } from '../../domain/backupVault';
import type { RollingBackupMeta } from '../../storage/storageProtection';
import type { ColdStoreIndexEntry } from '../../domain/backupVault';
import type { IPlatformBridge } from '@engine/bridge/index';
import { ImportExportHubScreen } from '../ImportExportHubScreen';

// Every icon in the hub and its child panels is decorative and the cases assert text, roles,
// filenames and counts, never the SVG artwork. Stubbing the icon components keeps the same DOM
// hooks while avoiding icon trees rebuilt on every hub render.
vi.mock('lucide-react', () => {
  const Icon = () => null;
  const names = [
    'Activity', 'AlertCircle', 'AlertTriangle', 'Archive', 'ArchiveRestore', 'ArrowDown',
    'ArrowDownUp', 'ArrowLeft', 'ArrowLeftRight', 'ArrowRight', 'ArrowRightLeft', 'ArrowUp',
    'ArrowUpRight', 'ArrowUpToLine', 'Award', 'Baby', 'BarChart3', 'Bell', 'BellRing', 'Bold',
    'BookOpen', 'Bug', 'Building2', 'Calculator', 'Calendar', 'CalendarCheck', 'CalendarClock',
    'CalendarDays', 'CalendarPlus', 'Camera', 'Car', 'Check', 'CheckCircle2', 'CheckSquare',
    'ChevronDown', 'ChevronLeft', 'ChevronRight', 'ChevronUp', 'Circle', 'ClipboardCheck',
    'ClipboardList', 'Clock', 'Cloud', 'CloudOff', 'CloudSun', 'Code2', 'Columns2', 'Compass',
    'Copy', 'CornerDownLeft', 'Cpu', 'Database', 'Dna', 'DollarSign', 'Download', 'Edit3',
    'ExternalLink', 'Eye', 'EyeOff', 'FileArchive', 'FileBarChart2', 'FileCode2', 'FileDown',
    'FileJson2', 'FilePlus2', 'FileSpreadsheet', 'FileText', 'FileUp', 'Flag', 'FolderInput',
    'FolderOpen', 'FolderSearch', 'FolderSync', 'FolderUp', 'GanttChart', 'Gavel', 'GitBranch',
    'GitFork', 'Globe', 'GraduationCap', 'GripVertical', 'HardDrive', 'Hash', 'Heading2', 'Heart',
    'HeartPulse', 'HelpCircle', 'Home', 'Image', 'ImageOff', 'Images', 'Info', 'Italic',
    'KeyRound', 'Keyboard', 'Layers', 'LayoutGrid', 'Lightbulb', 'Link2', 'List', 'ListChecks',
    'ListFilter', 'ListOrdered', 'Loader2', 'Lock', 'LogOut', 'Mail', 'MapPin', 'Maximize2',
    'Menu', 'Monitor', 'Moon', 'Package', 'Palette', 'PawPrint', 'Pencil', 'Phone', 'Pin', 'Plus',
    'Printer', 'QrCode', 'Radio', 'Receipt', 'RefreshCw', 'RotateCcw', 'Save', 'Scale', 'ScanText',
    'Scissors', 'Search', 'Send', 'Settings', 'Share2', 'ShieldAlert', 'ShieldBan', 'ShieldCheck',
    'SkipForward', 'Sliders', 'SlidersHorizontal', 'Smartphone', 'Smile', 'Sparkles', 'Sprout',
    'Square', 'Star', 'Stethoscope', 'StickyNote', 'Sun', 'Tablet', 'Tag', 'Terminal', 'Trash2',
    'TrendingDown', 'TrendingUp', 'Trophy', 'Undo2', 'Unlock', 'Upload', 'UserPlus', 'Users',
    'Wifi', 'WifiOff', 'Wrench', 'X', 'Zap', 'ZoomIn', 'ZoomOut',
  ];
  return Object.fromEntries(names.map((name) => [name, Icon]));
});

// The compact sample snapshot is only read by the hub; build it once for all cases in this file.
const sharedSnapshot = makeCompactSampleSnapshot();

const downloads = {
  binary: [] as unknown[],
  temp: [] as unknown[],
  text: [] as unknown[],
  failText: false,
};

const hubBridge = vi.hoisted(() => {
  const state = { canShareBinary: false };
  const capabilities = () => ({
    shell: 'web-browser' as const,
    hasNativeBridge: state.canShareBinary,
    hasPersistentStorage: true,
    requiresIosStorageBridge: false,
    supportsOpfs: true,
    supportsIndexedDb: true,
    supportsWebSqlite: true,
    supportsWebWorkers: true,
    canPrintDirect: true,
    canShareBinary: state.canShareBinary,
    canAccessFileSystem: false,
    hasHardwareBackNavigation: false,
    hasNfc: false,
  });
  const bridge: IPlatformBridge = {
    get shellType() {
      return state.canShareBinary ? 'android-webview' : 'web-browser';
    },
    detectCapabilities: async () => capabilities(),
    getCapabilities: () => capabilities(),
    exportBinary: async () => ({ ok: true, handledBy: 'web-download' }),
    printDocument: async () => true,
    registerBackHandler: () => () => undefined,
    logDiagnostic: () => undefined,
  };
  return { state, bridge };
});

vi.mock('@app/PlatformBridgeContext', () => ({
  usePlatformBridge: () => hubBridge.bridge,
}));

// The hub holds every export button disabled for a 300ms post-settle cooldown after each submit.
// These tests check the guard dialogs, not that pause, so the cooldown is zero here; the lock still
// blocks a click while the async submit runs, and every test still waits for the button to re-enable.
vi.mock('@utils/useAsyncSubmitLock', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@utils/useAsyncSubmitLock')>();
  return {
    ...actual,
    useAsyncSubmitLock: (options?: { postSettleCooldownMs?: number }) =>
      actual.useAsyncSubmitLock({ ...options, postSettleCooldownMs: 0 }),
  };
});

vi.mock('@utils/webFileActions', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@utils/webFileActions')>();
  return {
    ...actual,
    downloadTextFile: async (...args: unknown[]) => {
      downloads.text.push(args);
    },
    downloadTextChunks: async (...args: unknown[]) => {
      if (downloads.failText) throw new Error('the browser blocked the download');
      downloads.text.push(args);
    },
    downloadBinaryFile: async (...args: unknown[]) => {
      downloads.binary.push(args);
      return undefined as never;
    },
    downloadTempOpfsExport: async (...args: unknown[]) => {
      downloads.temp.push(args);
      return undefined as never;
    },
  };
});

let inspectionOverride: PreRestoreArchiveInspection | null = null;

const inspection: PreRestoreArchiveInspection = {
  fileName: 'pedigree-full-backup-2026-11-28.json',
  sourceFormat: 'json',
  isPhotosOnly: false,
  encrypted: false,
  schemaVersion: 3,
  workspaceName: 'Willow Creek Rabbitry',
  updatedAtIso: '2026-11-28T10:00:00.000Z',
  animalCount: 12,
  activeAnimalCount: 10,
  archivedAnimalCount: 2,
  breedingCount: 3,
  taskCount: 4,
  cageCount: 2,
  careLogCount: 30,
  showCount: 1,
  feedBatchCount: 0,
  feedAllocationCount: 0,
  ledgerEntryCount: 0,
  processingLogCount: 0,
  youthProjectBookCount: 0,
  photoCount: 5,
  photoBytes: 250_000,
  speciesBreakdown: [{ species: 'Rabbit', animalCount: 12, photoCount: 5, photoBytes: 250_000 }],
  duplicateTattooCount: 0,
  parentSexMismatchCount: 0,
  healthIssueCount: 1,
  preBirthDateWarnings: [],
  replaceImpact: {
    currentAnimalCount: 12,
    currentActiveAnimalCount: 10,
    currentArchivedAnimalCount: 2,
    currentPhotoCount: 5,
    netAnimalDelta: 0,
    currentAnimalsNotInIncoming: 0,
    droppedAnimals: [],
  },
  mergeImpact: {
    newAnimalsToAdd: 0,
    existingAnimalsMatched: 12,
    newPhotosToAdd: 0,
    existingPhotosMatched: 5,
  },
};

vi.mock('../../app/ports/offThreadWorkerClient', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../app/ports/offThreadWorkerClient')>();
  return {
    ...actual,
    inspectBackupArchiveOffThread: vi.fn(async (_bytes: Uint8Array, fileName: string) => ({
      inspection: inspectionOverride ?? { ...inspection, fileName },
    })),
    buildCompleteBackupZipToOpfsTmpOffThread: vi.fn(async () => ({
      bytes: new Uint8Array([1, 2, 3]),
      byteSize: 3,
      animalCount: 12,
      photoCount: 5,
      binderCount: 1,
    })),
    buildPhotosOnlyZipToOpfsTmpOffThread: vi.fn(async () => ({
      bytes: new Uint8Array([80, 75, 3, 4]),
      byteSize: 4,
      animalCount: 1,
      photoCount: 1,
    })),
    buildPhotosOnlyZipOffThread: vi.fn(async () => ({
      bytes: new Uint8Array([80, 75, 3, 4]),
      animalCount: 1,
      photoCount: 1,
    })),
    buildCompleteBackupZipOffThread: vi.fn(async () => ({
      bytes: new Uint8Array([80, 75, 3, 4]),
      animalCount: 12,
      photoCount: 5,
      binderCount: 1,
    })),
  };
});

function installLocalStorageShim() {
  const store = new Map<string, string>();
  Object.defineProperty(globalThis, 'localStorage', {
    value: {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => store.set(key, String(value)),
      removeItem: (key: string) => store.delete(key),
      clear: () => store.clear(),
    },
    configurable: true,
    writable: true,
  });
}

function tierOneDevice(): DeviceCapabilityController {
  const assessment: DeviceCapabilityAssessment = {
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
  };
  return {
    assessment,
    browserCompatibility: detectCurrentBrowserCompatibility(assessment),
    homeDismissed: false,
    settingsDismissed: false,
    homeVisible: false,
    settingsVisible: false,
    canCloseOnHome: true,
    canCloseInSettings: true,
    dismissOnHome: vi.fn(),
    reopenOnHome: vi.fn(),
    dismissInSettings: vi.fn(),
    reopenInSettings: vi.fn(),
    refreshDetection: vi.fn(),
  };
}

const CONFLICTS = [
  {
    conflict_id: 'conflict-1',
    entity_type: 'animal' as const,
    entity_uuid: 'animal-1',
    entity_label: 'Bramble',
    field_name: 'name',
    winning_device_id: 'device-a',
    winning_value: 'Bramble',
    winning_timestamp: '2026-12-01T10:00:00.000Z',
    losing_device_id: 'device-b',
    losing_value: 'Bramble II',
    losing_timestamp: '2026-12-01T09:00:00.000Z',
    detected_at: '2026-12-01T10:00:00.000Z',
    resolved: false,
  },
  {
    conflict_id: 'conflict-2',
    entity_type: 'animal' as const,
    entity_uuid: 'animal-2',
    entity_label: 'Clover',
    field_name: 'tattoo',
    winning_device_id: 'device-a',
    winning_value: 'CLV1',
    winning_timestamp: '2026-12-01T11:00:00.000Z',
    losing_device_id: 'device-b',
    losing_value: 'CLV2',
    losing_timestamp: '2026-12-01T10:00:00.000Z',
    detected_at: '2026-12-01T11:00:00.000Z',
    resolved: false,
  },
];

function opfsBackup(key: string): VaultBackupMetadata {
  return {
    key,
    fileName: `${key}.json`,
    kind: 'manual',
    schemaVersion: 3,
    createdAtIso: '2026-12-01T09:00:00.000Z',
    createdByAppVersion: '0.1.0-alpha.3',
    workspaceName: 'Willow Creek Rabbitry',
    animalCount: 12,
    photoCount: 5,
    speciesCount: 1,
    byteSize: 120_000,
    checksumSha256: 'abc',
    source: 'opfs',
  };
}

function rollingBackup(key: string): RollingBackupMeta {
  return {
    key,
    savedAtIso: '2026-12-01T08:00:00.000Z',
    byteSize: 90_000,
    animalCount: 12,
    photoCount: 5,
    speciesCount: 1,
  };
}

function coldBundle(key: string): ColdStoreIndexEntry {
  return {
    coldKey: key,
    fileName: `${key}.cold.zip`,
    createdAtIso: '2026-11-20T09:00:00.000Z',
    schemaVersion: 3,
    byteSize: 400_000,
    checksumSha256: 'def',
    speciesSummary: ['Rabbit'],
    animalCount: 4,
    photoCount: 2,
    careLogCount: 6,
    animals: [],
  };
}

function renderHub(
  overrides: Partial<React.ComponentProps<typeof ImportExportHubScreen>> = {},
  slices: {
    conflicts?: typeof CONFLICTS;
    opfsBackups?: VaultBackupMetadata[];
    rolling?: RollingBackupMeta[];
    coldBundles?: ColdStoreIndexEntry[];
    resolveSyncConflict?: (
      id: string | readonly string[],
      choice: 'winning' | 'losing'
    ) => Promise<void>;
    dismissSyncConflict?: (id: string) => Promise<void>;
    onRestoreColdStoreBundle?: (key: string, opts?: unknown) => Promise<void>;
    onDownloadColdStoreBundle?: (key: string) => Promise<void>;
    onDeleteColdStoreBundle?: (key: string) => Promise<void>;
    onRestoreOpfsVaultBackup?: (key: string) => Promise<void>;
    onDeleteOpfsVaultBackup?: (key: string) => Promise<void>;
    onRestoreRollingBackup?: (key: string) => Promise<void>;
  } = {}
): ReturnType<typeof render> {
  installLocalStorageShim();
  const snapshot = sharedSnapshot;
  return render(
    <SyncConflictSliceProvider
      syncConflicts={slices.conflicts ?? []}
      resolveSyncConflict={slices.resolveSyncConflict ?? (async () => undefined)}
      dismissSyncConflict={slices.dismissSyncConflict ?? (async () => undefined)}
    >
      <SyncStateSliceProvider
        backupStatus={null}
        syncOperations={[]}
        backupSyncStatus={null}
        pruneSyncWarning={null}
        storageStatus={null}
        cloudSyncState={null}
        cloudSyncBusy={false}
      >
        <VaultSliceProvider
          opfsSupported
          opfsVaultBackups={slices.opfsBackups ?? []}
          rollingBackups={slices.rolling ?? []}
          coldStoreBundles={slices.coldBundles ?? []}
          onSaveManualOpfsVaultBackup={async () => undefined}
          onCreateVerifiedPreUpgradeBackup={async () => null}
          onRestoreOpfsVaultBackup={slices.onRestoreOpfsVaultBackup ?? (async () => undefined)}
          onDeleteOpfsVaultBackup={slices.onDeleteOpfsVaultBackup ?? (async () => undefined)}
          onRestoreRollingBackup={slices.onRestoreRollingBackup ?? (async () => undefined)}
        >
          <ImportExportHubScreen
            snapshot={snapshot}
            engineName="SQLite WASM + IndexedDB"
            activeSpeciesName="Rabbit"
            deviceId="coverage-device"
            initialSection={overrides.initialSection ?? 'all'}
            onOpenSettings={vi.fn()}
            recordBackupExport={vi.fn()}
            onUpdateSettings={vi.fn()}
            onApplyPlatformImport={vi.fn(async () => undefined)}
            onImportJson={vi.fn(async () => undefined)}
            onImportBackupArchive={vi.fn(async () => undefined)}
            onImportDeltaOperations={vi.fn(async () => undefined)}
            onBuildLocalDeltaJson={() => ({ filename: 'delta.json', content: '{}' })}
            onExportSqliteBytes={vi.fn(async () => null)}
            onImportSqliteBytes={vi.fn(async () => undefined)}
            onRestoreColdStoreBundle={slices.onRestoreColdStoreBundle}
            onDownloadColdStoreBundle={slices.onDownloadColdStoreBundle}
            onDeleteColdStoreBundle={slices.onDeleteColdStoreBundle}
            {...overrides}
          />
        </VaultSliceProvider>
      </SyncStateSliceProvider>
    </SyncConflictSliceProvider>
  );
}

function snapshotWithPhoto() {
  return {
    ...sharedSnapshot,
    animalPhotos: [
      {
        id: 'photo-1',
        species: 'Rabbit',
        animalId: 'animal-1',
        isPrimary: true,
        sortOrder: 0,
        caption: 'Best in show',
        originalFileName: 'buck.jpg',
        mimeType: 'image/jpeg',
        width: 800,
        height: 600,
        originalBytes: 40_000,
        storedBytes: 25_000,
        thumbnailDataUrl: 'data:image/jpeg;base64,AAAA',
        dataUrl: 'data:image/jpeg;base64,AAAA',
        createdAt: '2026-11-01T10:00:00.000Z',
        updatedAt: '2026-11-01T10:00:00.000Z',
      },
    ],
  };
}

function fileInput(accept: string): HTMLInputElement {
  const input = document.querySelector(`input[type="file"][accept="${accept}"]`);
  if (!input) throw new Error(`no file input accepting ${accept}`);
  return input as HTMLInputElement;
}

beforeEach(() => {
  hubBridge.state.canShareBinary = false;
  inspectionOverride = null;
  downloads.binary.length = 0;
  downloads.temp.length = 0;
  downloads.text.length = 0;
  downloads.failText = false;
  vi.mocked(inspectBackupArchiveOffThread).mockClear();
});

afterEach(() => {
  cleanup();
  resetIncomingFilePort();
  vi.restoreAllMocks();
});

describe('constrained-device export cautions', () => {
  it('asks before a heavy .ZIP and falls back to the records-only backup on request', async () => {
    renderHub({ deviceCapability: tierOneDevice() });

    fireEvent.click(screen.getByRole('button', { name: /Complete Backup \+ Binders \(\.ZIP\)/i }));

    await screen.findByText(/Memory Caution for Older or Lower-Memory Device/i);
    expect(screen.getByRole('button', { name: /Try \.ZIP Export Anyway/i })).toBeTruthy();

    const fallbacks = screen.getAllByRole('button', {
      name: /Database Only \(\.JSON, Skip Photos\)/i,
    });
    fireEvent.click(fallbacks[fallbacks.length - 1]);

    await waitFor(() => expect(downloads.text).toHaveLength(1));
    expect((downloads.text[0] as [string])[0]).toMatch(/^pedigree-records-only-/);
  });

  it('builds the .ZIP anyway once the owner confirms the caution', async () => {
    renderHub({ deviceCapability: tierOneDevice() });

    fireEvent.click(screen.getByRole('button', { name: /Complete Backup \+ Binders \(\.ZIP\)/i }));
    fireEvent.click(await screen.findByRole('button', { name: /Try \.ZIP Export Anyway/i }));

    await waitFor(() => expect(downloads.temp).toHaveLength(1));
    expect((downloads.temp[0] as [string])[0]).toMatch(/^pedigree-archive-.*\.zip$/);
  });

  it('cancels the caution without exporting anything', async () => {
    renderHub({ deviceCapability: tierOneDevice() });

    const zipAgain = screen.getByRole('button', {
      name: /Complete Backup \+ Binders \(\.ZIP\)/i,
    }) as HTMLButtonElement;
    await waitFor(() => expect(zipAgain.disabled).toBe(false));
    fireEvent.click(zipAgain);
    const caution = await screen.findByText(/Memory Caution for Older or Lower-Memory Device/i);
    const card = caution.closest('div')?.parentElement ?? caution;
    fireEvent.click(within(card as HTMLElement).getByRole('button', { name: /^Cancel$/i }));

    await waitFor(() =>
      expect(screen.queryByText(/Memory Caution for Older or Lower-Memory Device/i)).toBeNull()
    );
    expect(downloads.temp).toHaveLength(0);
    expect(downloads.text).toHaveLength(0);
  });
});

describe('large restore warnings', () => {
  const limit = getTierStoragePolicy(1).maxSafeImportBytesHint;

  it('warns before an over-ceiling archive restore and lets the owner back out', async () => {
    renderHub({ deviceCapability: tierOneDevice(), initialSection: 'imports' });

    const big = new File(['{"animals":[]}'.padEnd(limit + 1024, ' ')], 'huge-backup.json', {
      type: 'application/json',
    });
    fireEvent.change(fileInput('.json,.zip,application/json,application/zip'), {
      target: { files: [big] },
    });

    await screen.findByText(/Large Restore Warning/i);
    expect(document.body.textContent).toMatch(/huge-backup\.json/);
    expect(document.body.textContent).toMatch(/is large for this device\./);
    expect(document.body.textContent).toMatch(/Close other browser tabs first, or continue anyway\./);
    fireEvent.click(screen.getByRole('button', { name: /^Cancel$/i }));

    await waitFor(() => expect(screen.queryByText(/Large Restore Warning/i)).toBeNull());
    expect(inspectBackupArchiveOffThread).not.toHaveBeenCalled();
  });

  it('proceeds with the warned archive restore and opens the inspector', async () => {
    renderHub({ deviceCapability: tierOneDevice(), initialSection: 'imports' });

    const big = new File(['{"animals":[]}'.padEnd(limit + 2048, ' ')], 'huge-backup.json', {
      type: 'application/json',
    });
    fireEvent.change(fileInput('.json,.zip,application/json,application/zip'), {
      target: { files: [big] },
    });

    fireEvent.click(await screen.findByRole('button', { name: /Proceed with Restore/i }));

    const region = await screen.findByRole('region', { name: /Backup check/i });
    expect(region.textContent).toMatch(/huge-backup\.json/);
  });

  it('proceeds with the warned SQLite restore and inspects the bytes', async () => {
    const onInspectSqliteRestoreBytes = vi.fn(async (_bytes: Uint8Array, fileName?: string) => ({
      ...inspection,
      fileName: fileName ?? 'huge.sqlite',
      sourceFormat: 'sqlite' as const,
    }));
    renderHub({
      deviceCapability: tierOneDevice(),
      initialSection: 'imports',
      onInspectSqliteRestoreBytes,
    });

    const sqliteBytes = new Uint8Array(limit + 2048);
    sqliteBytes.set(new TextEncoder().encode('SQLite format 3\0'));
    const big = new File([sqliteBytes], 'huge.sqlite', {
      type: 'application/vnd.sqlite3',
    });
    fireEvent.change(fileInput('.sqlite,.db,.sqlite3'), { target: { files: [big] } });

    fireEvent.click(await screen.findByRole('button', { name: /Proceed with Restore/i }));

    await waitFor(() => expect(onInspectSqliteRestoreBytes).toHaveBeenCalledTimes(1));
    expect(
      await screen.findByRole('region', { name: /Backup check/i })
    ).toBeTruthy();
  });
});

describe('encrypted archive restore', () => {
  it('refuses the wrong passphrase and unlocks with the right one', async () => {
    renderHub({ initialSection: 'imports' });

    const envelope = await encryptTextWithPassphrase('{"animals":[],"settings":{}}', 'right horse', {
      payloadKind: 'json_backup',
      iterations: 1_000,
    });
    const zipBytes = wrapEncryptedZipContainer(envelope, 'pedigree-archive.zip');
    const file = new File([new Uint8Array(zipBytes)], 'pedigree-archive-encrypted.zip', {
      type: 'application/zip',
    });
    fireEvent.change(fileInput('.json,.zip,application/json,application/zip'), {
      target: { files: [file] },
    });

    const passphrase = await screen.findByLabelText(/Encrypted Backup Passphrase/i);
    fireEvent.change(passphrase, { target: { value: 'wrong horse' } });
    fireEvent.click(screen.getByRole('button', { name: /Decrypt & Inspect/i }));

    await waitFor(() =>
      expect(screen.getByRole('button', { name: /Decrypt & Inspect/i })).toBeTruthy()
    );
    expect(document.body.textContent).toMatch(/Incorrect passphrase|corrupt|decrypt/i);
    expect(screen.queryByRole('region', { name: /Backup check/i })).toBeNull();

    fireEvent.change(screen.getByLabelText(/Encrypted Backup Passphrase/i), {
      target: { value: 'right horse' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Decrypt & Inspect/i }));

    expect(
      await screen.findByRole('region', { name: /Backup check/i })
    ).toBeTruthy();
  });
});

describe('conflict review log', () => {
  it('resolves every row with one bulk decision', async () => {
    const resolveSyncConflict = vi.fn(async () => undefined);
    renderHub({ initialSection: 'sync' }, { conflicts: CONFLICTS, resolveSyncConflict });

    fireEvent.click(screen.getByRole('button', { name: /Keep all applied/i }));
    await waitFor(() =>
      expect(resolveSyncConflict).toHaveBeenCalledWith(['conflict-1', 'conflict-2'], 'winning')
    );

    fireEvent.click(screen.getByRole('button', { name: /Use all alternate/i }));
    await waitFor(() =>
      expect(resolveSyncConflict).toHaveBeenCalledWith(['conflict-1', 'conflict-2'], 'losing')
    );
  });

  it('resolves and dismisses a single conflict row', async () => {
    const resolveSyncConflict = vi.fn(async () => undefined);
    const dismissSyncConflict = vi.fn(async () => undefined);
    renderHub(
      { initialSection: 'sync' },
      { conflicts: [CONFLICTS[0]], resolveSyncConflict, dismissSyncConflict }
    );

    fireEvent.click(screen.getByRole('button', { name: /Keep Applied/i }));
    await waitFor(() => expect(resolveSyncConflict).toHaveBeenCalledWith('conflict-1', 'winning'));

    await waitFor(() =>
      expect((screen.getByRole('button', { name: /Use Alternate/i }) as HTMLButtonElement).disabled).toBe(false)
    );
    fireEvent.click(screen.getByRole('button', { name: /Use Alternate/i }));
    await waitFor(() => expect(resolveSyncConflict).toHaveBeenCalledWith('conflict-1', 'losing'));

    fireEvent.click(screen.getByRole('button', { name: /Dismiss/i }));
    await waitFor(() => expect(dismissSyncConflict).toHaveBeenCalledWith('conflict-1'));
  });
});

describe('backup vault actions', () => {
  it('restores a vault backup only after the confirmation', async () => {
    const onRestoreOpfsVaultBackup = vi.fn(async () => undefined);
    renderHub({ initialSection: 'backup' }, { opfsBackups: [opfsBackup('vault-1')], onRestoreOpfsVaultBackup });

    fireEvent.click(await screen.findByRole('button', { name: /^Restore Manual Backup Copy from /i }));
    fireEvent.click(await screen.findByRole('button', { name: /Confirm Restore/i }));

    await waitFor(() =>
      expect(onRestoreOpfsVaultBackup).toHaveBeenCalledWith('vault-1')
    );
  });

  it('downloads and deletes a vault backup through the panel callbacks', async () => {
    const onDownloadOpfsVaultBackup = vi.fn(async () => undefined);
    const onDeleteOpfsVaultBackup = vi.fn(async () => undefined);
    renderHub(
      { initialSection: 'backup', onDownloadOpfsVaultBackup },
      { opfsBackups: [opfsBackup('vault-2')], onDeleteOpfsVaultBackup }
    );

    fireEvent.click(await screen.findByRole('button', { name: /Download vault-2\.json/i }));
    await waitFor(() => expect(onDownloadOpfsVaultBackup).toHaveBeenCalledWith('vault-2'));

    fireEvent.click(screen.getByRole('button', { name: /Delete backup vault-2\.json/i }));
    fireEvent.click(await screen.findByRole('button', { name: 'Yes, delete' }));
    await waitFor(() => expect(onDeleteOpfsVaultBackup).toHaveBeenCalledWith('vault-2'));
  });

  it('restores a rolling fallback backup', async () => {
    const onRestoreRollingBackup = vi.fn(async () => undefined);
    renderHub(
      { initialSection: 'backup' },
      { rolling: [rollingBackup('rolling-1')], onRestoreRollingBackup }
    );

    fireEvent.click(
      await screen.findByRole('button', { name: /^Restore Backup Copy \(Fallback\) from /i })
    );
    fireEvent.click(await screen.findByRole('button', { name: /Confirm Restore/i }));

    await waitFor(() => expect(onRestoreRollingBackup).toHaveBeenCalledWith('rolling-1'));
  });
});

describe('cold store dialog', () => {
  it('restores, downloads and deletes an archived herd', async () => {
    const onRestoreColdStoreBundle = vi.fn(async () => undefined);
    const onDownloadColdStoreBundle = vi.fn(async () => undefined);
    const onDeleteColdStoreBundle = vi.fn(async () => undefined);
    renderHub(
      { initialSection: 'backup' },
      {
        coldBundles: [coldBundle('archive-1')],
        onRestoreColdStoreBundle,
        onDownloadColdStoreBundle,
        onDeleteColdStoreBundle,
      }
    );

    fireEvent.click(await screen.findByRole('button', { name: /Offloaded animals \(1/i }));

    const dialog = await screen.findByRole('dialog', { name: /Offloaded animals/i });
    expect(dialog).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Restore as Archived/i }));
    await waitFor(() =>
      expect(onRestoreColdStoreBundle).toHaveBeenCalledWith('archive-1', expect.any(Object))
    );

    fireEvent.click(screen.getByRole('button', { name: /Download archive-1\.cold\.zip/i }));
    await waitFor(() => expect(onDownloadColdStoreBundle).toHaveBeenCalledWith('archive-1'));

    fireEvent.click(screen.getByRole('button', { name: /Delete offloaded animals archive-1\.cold\.zip/i }));
    fireEvent.click(await screen.findByRole('button', { name: 'Yes, delete' }));
    await waitFor(() => expect(onDeleteColdStoreBundle).toHaveBeenCalledWith('archive-1'));
  });
});

describe('binary exporter hand-off', () => {
  it('downloads the HerdBoss transfer .ZIP instead of writing text', async () => {
    renderHub({ initialSection: 'exporters' });

    fireEvent.click(
      screen.getByRole('button', { name: /Export .*HerdBoss Transfer Tables/i })
    );

    await waitFor(() => expect(downloads.binary).toHaveLength(1));
    const [fileName, bytes, mime] = downloads.binary[0] as [string, Uint8Array, string];
    expect(fileName).toMatch(/herdboss-transfer-.*\.zip$/);
    expect(bytes.byteLength).toBeGreaterThan(0);
    expect(mime).toBe('application/zip');
    expect(downloads.text).toHaveLength(0);
  });
});

describe('delta batch guard', () => {
  it('refuses a batch larger than the mobile-memory ceiling', async () => {
    renderHub({ initialSection: 'sync' });

    const input = document.querySelector('input[type="file"][accept=".json,application/json"]');
    expect(input).not.toBeNull();
    const files = Array.from({ length: 51 }, (_, i) => new File(['{}'], `delta-${i}.json`));
    Object.defineProperty(input, 'files', { value: files, configurable: true });
    fireEvent.change(input as HTMLInputElement, { target: { files } });

    await waitFor(() =>
      expect(document.body.textContent).toMatch(/upload at most 50 per batch/i)
    );
  });
});

describe('encrypted export guards', () => {
  it('refuses every encrypted export until the passphrase is long enough', async () => {
    renderHub({ snapshot: snapshotWithPhoto() });
    fireEvent.click(
      screen.getByRole('checkbox', { name: /Protect exported backups with a passphrase/i })
    );

    for (const name of [
      /Timestamped Full Backup \(\.JSON\)/i,
      /Database Only \(\.JSON, Skip Photos\)/i,
      /Complete Backup \+ Binders \(\.ZIP\)/i,
      /Photos Folder Backup \(1\) \(\.ZIP\)/i,
    ]) {
      const buttons = screen.getAllByRole('button', { name });
      const button = buttons[0] as HTMLButtonElement;
      await waitFor(() => expect(button.disabled).toBe(false));
      fireEvent.click(button);
      await waitFor(() =>
        expect((screen.getAllByRole('alert').map((a) => a.textContent) ?? []).join(' ')).toMatch(
          /Enter an encryption passphrase of at least 8 characters/i
        )
      );
    }

    expect(downloads.text).toHaveLength(0);
    expect(downloads.binary).toHaveLength(0);
    expect(downloads.temp).toHaveLength(0);
  });

  it('wraps the photos-only archive when encryption is on', async () => {
    renderHub({ snapshot: snapshotWithPhoto() });
    fireEvent.click(screen.getByRole('checkbox', { name: /Protect exported backups with a passphrase/i }));
    fireEvent.change(screen.getByLabelText(/Backup Encryption Passphrase/i), {
      target: { value: 'correct horse' },
    });

    const photosButton = screen.getByRole('button', {
      name: /Photos Folder Backup \(1\) \(\.ZIP\)/i,
    }) as HTMLButtonElement;
    await waitFor(() => expect(photosButton.disabled).toBe(false));
    fireEvent.click(photosButton);

    const caution = await screen.findByRole('button', { name: /Try \.ZIP Export Anyway/i }).catch(
      () => null
    );
    if (caution) fireEvent.click(caution);

    await waitFor(() => expect(downloads.binary).toHaveLength(1), { timeout: 20_000 });
    const [fileName, bytes, mime] = downloads.binary[0] as [string, Uint8Array, string];
    expect(fileName).toMatch(/^pedigree-photos-.*-encrypted\.zip$/);
    expect(mime).toBe('application/zip');
    expect(bytes.byteLength).toBeGreaterThan(0);
    expect(downloads.temp).toHaveLength(0);
  });
});

describe('empty-hydration export blocks', () => {
  const emptySnapshot = () => ({ ...sharedSnapshot, animals: [] });

  it('blocks each export when hydration comes back with no animals', async () => {
    renderHub({ onHydrateSnapshotForExport: async () => emptySnapshot() });

    fireEvent.click(screen.getByRole('button', { name: /Timestamped Full Backup \(\.JSON\)/i }));
    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toBe(
        'The backup was not saved because the app could not read the herd records in memory. Wait for pending saves, or reload the page, then try again.'
      )
    );

    const recordsButton = screen.getByRole('button', {
      name: /Database Only \(\.JSON, Skip Photos\)/i,
    }) as HTMLButtonElement;
    await waitFor(() => expect(recordsButton.disabled).toBe(false));
    fireEvent.click(recordsButton);
    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toBe(
        'The backup was not saved because the app could not read the herd records in memory. Wait for pending saves, or reload the page, then try again.'
      )
    );

    const zipButton = screen.getByRole('button', {
      name: /Complete Backup \+ Binders \(\.ZIP\)/i,
    }) as HTMLButtonElement;
    await waitFor(() => expect(zipButton.disabled).toBe(false));
    fireEvent.click(zipButton);

    const caution = await screen.findByRole('button', { name: /Try \.ZIP Export Anyway/i }).catch(
      () => null
    );
    if (caution) fireEvent.click(caution);

    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toBe(
        'The archive was not saved because the app could not read the herd records in memory. Wait for pending saves, or reload the page, then try again.'
      )
    );

    expect(downloads.text).toHaveLength(0);
    expect(downloads.temp).toHaveLength(0);
  });
});

describe('download failures', () => {
  it('reports a blocked download instead of claiming a backup', async () => {
    downloads.failText = true;
    renderHub();

    fireEvent.click(screen.getByRole('button', { name: /Timestamped Full Backup \(\.JSON\)/i }));

    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toBe(
        'Could not prepare the full JSON backup. Nothing was changed; try again.'
      )
    );
    expect(screen.getByRole('alert').textContent).not.toMatch(/blocked the download/i);
  });
});

describe('SQLite import without a preview step', () => {
  it('imports the database bytes directly when no inspector is wired', async () => {
    const onImportSqliteBytes = vi.fn(async () => undefined);
    renderHub({ initialSection: 'imports', onImportSqliteBytes });

    const sqliteBytes = new Uint8Array(100);
    sqliteBytes.set(new TextEncoder().encode('SQLite format 3\0'));
    const file = new File([sqliteBytes], 'small.sqlite', {
      type: 'application/vnd.sqlite3',
    });
    fireEvent.change(fileInput('.sqlite,.db,.sqlite3'), { target: { files: [file] } });

    await waitFor(() =>
      expect(onImportSqliteBytes).toHaveBeenCalledWith(expect.any(Uint8Array))
    );
    expect(screen.queryByRole('region', { name: /Backup check/i })).toBeNull();
  });
});

describe('native shell share capability', () => {
  it('hides the missing Share Sheet note when the shell bridge provides sharing', () => {
    hubBridge.state.canShareBinary = true;
    renderHub({ initialSection: 'sync' });

    expect(screen.queryByText(/Native Share Sheet is unavailable/i)).toBeNull();
    // The folder-picker limit is a separate, still-true notice in the same block.
    expect(screen.getByText(/Direct local folder picking isn/i)).toBeTruthy();
  });

  it('keeps the note in a browser with neither the Web Share API nor a shell bridge', () => {
    renderHub({ initialSection: 'sync' });

    expect(screen.getByText(/Native Share Sheet is unavailable/i)).toBeTruthy();
  });
});

describe('sync passphrase field', () => {
  it('reveals and hides the shared passphrase', async () => {
    renderHub({ initialSection: 'sync' });

    fireEvent.click(
      screen.getByRole('checkbox', { name: /Protect shared sync files with a passphrase/i })
    );

    const input = screen.getByPlaceholderText(/Shared workspace passphrase/i);
    expect((input as HTMLInputElement).type).toBe('password');

    fireEvent.click(screen.getByRole('button', { name: /Show sync passphrase/i }));
    expect((input as HTMLInputElement).type).toBe('text');

    fireEvent.click(screen.getByRole('button', { name: /Hide sync passphrase/i }));
    expect((input as HTMLInputElement).type).toBe('password');
  });
});

describe('backup passphrase visibility', () => {
  it('reveals and hides the export passphrase', async () => {
    renderHub();
    fireEvent.click(screen.getByRole('checkbox', { name: /Protect exported backups with a passphrase/i }));

    const input = screen.getByLabelText(/Backup Encryption Passphrase/i) as HTMLInputElement;
    expect(input.type).toBe('password');

    fireEvent.click(screen.getByRole('button', { name: /Show backup passphrase/i }));
    expect((screen.getByLabelText(/Backup Encryption Passphrase/i) as HTMLInputElement).type).toBe(
      'text'
    );

    fireEvent.click(screen.getByRole('button', { name: /Hide backup passphrase/i }));
    expect((screen.getByLabelText(/Backup Encryption Passphrase/i) as HTMLInputElement).type).toBe(
      'password'
    );
  });
});

describe('manual vault snapshot', () => {
  it('saves a labelled snapshot through the vault slice', async () => {
    const onSaveManualOpfsVaultBackup = vi.fn(async () => undefined);
    render(
      <SyncConflictSliceProvider
        syncConflicts={[]}
        resolveSyncConflict={async () => undefined}
        dismissSyncConflict={async () => undefined}
      >
        <SyncStateSliceProvider
          backupStatus={null}
          syncOperations={[]}
          backupSyncStatus={null}
          pruneSyncWarning={null}
          storageStatus={null}
          cloudSyncState={null}
          cloudSyncBusy={false}
        >
          <VaultSliceProvider
            opfsSupported
            opfsVaultBackups={[]}
            rollingBackups={[]}
            coldStoreBundles={[]}
            onSaveManualOpfsVaultBackup={onSaveManualOpfsVaultBackup}
            onCreateVerifiedPreUpgradeBackup={async () => null}
            onRestoreOpfsVaultBackup={async () => undefined}
            onDeleteOpfsVaultBackup={async () => undefined}
            onRestoreRollingBackup={async () => undefined}
          >
            <ImportExportHubScreen
              snapshot={sharedSnapshot}
              engineName="SQLite WASM + IndexedDB"
              activeSpeciesName="Rabbit"
              deviceId="coverage-device"
              initialSection="backup"
              onOpenSettings={vi.fn()}
              recordBackupExport={vi.fn()}
              onUpdateSettings={vi.fn()}
              onApplyPlatformImport={vi.fn(async () => undefined)}
              onImportJson={vi.fn(async () => undefined)}
              onImportBackupArchive={vi.fn(async () => undefined)}
              onImportDeltaOperations={vi.fn(async () => undefined)}
              onBuildLocalDeltaJson={() => ({ filename: 'delta.json', content: '{}' })}
              onExportSqliteBytes={vi.fn(async () => null)}
              onImportSqliteBytes={vi.fn(async () => undefined)}
            />
          </VaultSliceProvider>
        </SyncStateSliceProvider>
      </SyncConflictSliceProvider>
    );

    fireEvent.change(screen.getByLabelText(/Optional Backup Copy note/i), {
      target: { value: 'Pre-show weekend check' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Save Local Backup Now/i }));

    await waitFor(() =>
      expect(onSaveManualOpfsVaultBackup).toHaveBeenCalledWith('Pre-show weekend check')
    );
  });
});

describe('archived herd restore modes', () => {
  it('restores a retired herd back to active status', async () => {
    const onRestoreColdStoreBundle = vi.fn(async () => undefined);
    renderHub(
      { initialSection: 'backup' },
      { coldBundles: [coldBundle('archive-2')], onRestoreColdStoreBundle }
    );

    fireEvent.click(await screen.findByRole('button', { name: /Offloaded animals \(1/i }));
    await screen.findByRole('dialog', { name: /Offloaded animals/i });
    fireEvent.click(screen.getByRole('button', { name: /Restore to Active/i }));

    await waitFor(() =>
      expect(onRestoreColdStoreBundle).toHaveBeenCalledWith(
        'archive-2',
        expect.objectContaining({ restoreToActiveStatus: true, deleteColdBundleAfterRestore: true })
      )
    );
  });
});

describe('exporter hydration', () => {
  it('hydrates the snapshot before a photo-bearing pedigree document export', async () => {
    const onHydrateSnapshotForExport = vi.fn(async () => sharedSnapshot);
    renderHub({ initialSection: 'exporters', onHydrateSnapshotForExport });

    fireEvent.click(
      screen.getByRole('button', { name: /Export .*Breeder Showcase.*\.HTML/i })
    );

    await waitFor(() => expect(onHydrateSnapshotForExport).toHaveBeenCalled());
    await waitFor(() => expect(downloads.text.length + downloads.binary.length).toBeGreaterThan(0));
  });
});

describe('files handed over by the shell', () => {
  function fakePort(file: File): IncomingFilePort {
    return {
      isSupported: () => true,
      subscribe: (listener) => {
        listener({
          filename: file.name,
          mimeType: file.type,
          source: 'share',
        });
        return () => undefined;
      },
      readBytes: () => null,
      toFile: async () => file,
    };
  }

  it('opens the inspector for an archive handed over by another app', async () => {
    setIncomingFilePort(
      fakePort(new File(['{"animals":[]}'], 'shared-backup.json', { type: 'application/json' }))
    );
    renderHub({ initialSection: 'imports' });

    // A handed-over file asks first; preview is the choice that reads it and writes nothing.
    fireEvent.click(await screen.findByRole('button', { name: /Inspect \/ Preview Only/i }));
    expect(
      await screen.findByRole('region', { name: /Backup check/i })
    ).toBeTruthy();
    expect(inspectBackupArchiveOffThread).toHaveBeenCalled();
  });

  it('imports a database handed over by another app', async () => {
    const onImportSqliteBytes = vi.fn(async () => undefined);
    const sqliteBytes = new Uint8Array(100);
    sqliteBytes.set(new TextEncoder().encode('SQLite format 3\0'));
    setIncomingFilePort(
      fakePort(new File([sqliteBytes], 'shared.sqlite', { type: 'application/vnd.sqlite3' }))
    );
    renderHub({ initialSection: 'imports', onImportSqliteBytes });

    fireEvent.click(await screen.findByRole('button', { name: /Restore or Import/i }));
    await waitFor(() => expect(onImportSqliteBytes).toHaveBeenCalledWith(expect.any(Uint8Array)));
  });
});

describe('encrypted archive exports', () => {
  it('wraps the complete archive when encryption is on', async () => {
    renderHub();
    fireEvent.click(screen.getByRole('checkbox', { name: /Protect exported backups with a passphrase/i }));
    fireEvent.change(screen.getByLabelText(/Backup Encryption Passphrase/i), {
      target: { value: 'correct horse' },
    });

    fireEvent.click(screen.getByRole('button', { name: /Complete Backup \+ Binders \(\.ZIP\)/i }));

    const caution = await screen.findByRole('button', { name: /Try \.ZIP Export Anyway/i }).catch(
      () => null
    );
    if (caution) fireEvent.click(caution);

    await waitFor(() => expect(downloads.binary).toHaveLength(1), { timeout: 20_000 });
    const [fileName] = downloads.binary[0] as [string];
    expect(fileName).toMatch(/^pedigree-archive-.*-encrypted\.zip$/);
  });
});

describe('restore refusal', () => {
  it('reports a refused JSON restore instead of claiming success', async () => {
    let refuseImport!: (error: Error) => void;
    const importAttempt = new Promise<string[] | undefined>((_, reject) => {
      refuseImport = reject;
    });
    const onImportJson = vi.fn(() => importAttempt);
    renderHub({ initialSection: 'imports', onImportJson });

    const file = new File(['{"animals":[]}'], 'backup.json', { type: 'application/json' });
    fireEvent.change(fileInput('.json,.zip,application/json,application/zip'), {
      target: { files: [file] },
    });

    const region = await screen.findByRole('region', { name: /Backup check/i });
    fireEvent.click(within(region).getByRole('button', { name: /Confirm & Merge Into App Data/i }));

    // The import port's rejected promise is the write signal; the hub's sentence is read after it.
    await waitFor(() => expect(onImportJson).toHaveBeenCalledTimes(1));
    refuseImport(new Error('the workspace refused this backup'));
    await expect(importAttempt).rejects.toThrow('the workspace refused this backup');

    // The hub says its own plain sentence for a backup that read fine and then could not be restored;
    // the thrown parser text is never shown.
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('"backup.json" could not be restored.');
    expect(alert.textContent).not.toMatch(/refused this backup/i);
  });
});

describe('caution alternatives', () => {
  it('offers the full JSON backup and a cancel from the caution itself', async () => {
    renderHub();

    fireEvent.click(screen.getByRole('button', { name: /Complete Backup \+ Binders \(\.ZIP\)/i }));
    await screen.findByText(/Memory Caution for Older or Lower-Memory Device/i);

    const fullJson = screen.getAllByRole('button', { name: /Full \.JSON Backup \(With Photos\)/i });
    fireEvent.click(fullJson[fullJson.length - 1]);
    await waitFor(() => expect(downloads.text.length + downloads.temp.length).toBeGreaterThan(0));

    const zipAgain = screen.getByRole('button', {
      name: /Complete Backup \+ Binders \(\.ZIP\)/i,
    }) as HTMLButtonElement;
    await waitFor(() => expect(zipAgain.disabled).toBe(false));
    fireEvent.click(zipAgain);
    const caution = await screen.findByText(/Memory Caution for Older or Lower-Memory Device/i);
    const card = caution.closest('div')?.parentElement ?? caution;
    fireEvent.click(within(card as HTMLElement).getByRole('button', { name: /^Cancel$/i }));
    await waitFor(() =>
      expect(screen.queryByText(/Memory Caution for Older or Lower-Memory Device/i)).toBeNull()
    );
  });
});

describe('cold store preferences and fallbacks', () => {
  it('toggles automatic offload and closes the dialog', async () => {
    const onUpdateSettings = vi.fn();
    renderHub({ initialSection: 'backup', onUpdateSettings }, { coldBundles: [coldBundle('archive-3')] });

    fireEvent.click(await screen.findByRole('button', { name: /Offloaded animals \(1/i }));
    await screen.findByRole('dialog', { name: /Offloaded animals/i });

    fireEvent.click(
      screen.getByRole('checkbox', { name: /Automatically offload Sold & Deceased animals/i })
    );
    await waitFor(() =>
      expect(onUpdateSettings).toHaveBeenCalledWith(
        { autoOffloadRetiredToOpfs: true },
        { silent: true }
      )
    );

    fireEvent.click(screen.getByRole('button', { name: /Close offloaded animals dialog/i }));
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: /Offloaded animals/i })).toBeNull()
    );
  });

  it('leaves archive actions inert when the screen was given no handlers', async () => {
    renderHub({ initialSection: 'backup' }, { coldBundles: [coldBundle('archive-4')] });

    fireEvent.click(await screen.findByRole('button', { name: /Offloaded animals \(1/i }));
    await screen.findByRole('dialog', { name: /Offloaded animals/i });

    fireEvent.click(screen.getByRole('button', { name: /Restore as Archived/i }));
    fireEvent.click(screen.getByRole('button', { name: /Download archive-4\.cold\.zip/i }));
    fireEvent.click(screen.getByRole('button', { name: /Delete offloaded animals archive-4\.cold\.zip/i }));

    await waitFor(() =>
      expect(screen.getByRole('dialog', { name: /Offloaded animals/i })).toBeTruthy()
    );
  });
});

describe('ImportExportHubScreen — the section a keeper chose', () => {
  it('brings that section into view when the hub opens on it', () => {
    const scrollIntoView = vi.fn();
    const originalScrollIntoView = Element.prototype.scrollIntoView;
    Element.prototype.scrollIntoView = scrollIntoView;
    try {
      renderHub({ initialSection: 'imports' });
      // At 390 the header and the telemetry strip push the first import door to y 1155, below an
      // 844 px screen, so the section the keeper chose is brought into view (keeper walk finding 5,
      // 2026-12-14).
      expect(
        scrollIntoView.mock.instances.some(
          (element) => (element as HTMLElement).id === 'hub-sections-panel'
        )
      ).toBe(true);
    } finally {
      Element.prototype.scrollIntoView = originalScrollIntoView;
    }
  });

  it('leaves the unified view at the top of the page', () => {
    const scrollIntoView = vi.fn();
    const originalScrollIntoView = Element.prototype.scrollIntoView;
    Element.prototype.scrollIntoView = scrollIntoView;
    try {
      renderHub();
      expect(scrollIntoView).not.toHaveBeenCalled();
    } finally {
      Element.prototype.scrollIntoView = originalScrollIntoView;
    }
  });
});

describe('ImportExportHubScreen zoom reflow at 390 px', () => {
  it('ZOOM-NEW-1: keeps Import/Export notes and selects readable at 390 px and 200%', () => {
    const { container } = renderHub();
    expect(container.querySelector('.import-export-screen')).not.toBeNull();
    const css = fs.readFileSync('src/index.css', 'utf8');
    expect(css).toMatch(/@media \(max-width: 15rem\)\s*\{[\s\S]*?\.import-export-screen select\s*\{[^}]*font-size:\s*3\.4px/);
    expect(css).toMatch(/\.import-export-screen input\[aria-label='Optional Backup Copy note'\]::placeholder\s*\{[^}]*font-size:\s*4px/);
  });
});
