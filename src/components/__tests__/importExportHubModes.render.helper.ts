/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Shared mocks, fixtures, builders and module re-exports for the import/export hub mode tests.
 * No jsdom directive and no render setup.
 */

import 'fake-indexeddb/auto';
import { vi } from 'vitest';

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
export function resetInspectionOverride(): void {
  inspectionOverride = null;
}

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

export {
  CONFLICTS,
  inspection,
  DEVICE_CAPABILITY_TIERS,
  ImportExportHubScreen,
  IncomingFilePort,
  SyncConflictSliceProvider,
  SyncStateSliceProvider,
  VaultSliceProvider,
  coldBundle,
  detectCurrentBrowserCompatibility,
  downloads,
  encryptTextWithPassphrase,
  getTierStoragePolicy,
  hubBridge,
  inspectBackupArchiveOffThread,
  makeCompactSampleSnapshot,
  opfsBackup,
  resetIncomingFilePort,
  rollingBackup,
  setIncomingFilePort,
  sharedSnapshot,
  snapshotWithPhoto,
  tierOneDevice,
  wrapEncryptedZipContainer,
};
export type { ColdStoreIndexEntry, DeviceCapabilityAssessment, DeviceCapabilityController, IPlatformBridge, PreRestoreArchiveInspection, RollingBackupMeta, VaultBackupMetadata };
