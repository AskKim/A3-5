/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Backup and restore, end to end through the hub: the download handlers that decide what leaves the
 * device (full JSON, records-only JSON, complete ZIP, raw SQLite) and the restore handlers that
 * decide what comes back in (JSON preview, archive preview, confirm-and-commit). The ZIP worker and
 * the inspection worker are mocked at the port, so what is asserted is the hub's own contract: which
 * filename it produces, what it records as an export, and which import it commits with which mode.
 */

import 'fake-indexeddb/auto';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import React from 'react';
import { afterEach, beforeEach, vi } from 'vitest';

import { inspectParsedArchiveBeforeRestorePure, type PreRestoreArchiveInspection } from '../../domain/archiveInspector';
import { parseBackupArchiveInput } from '../../domain/backupArchive';
import { makeCompactSampleSnapshot } from '../../domain/__tests__/testFixtures';
import { SyncConflictSliceProvider } from '../../hooks/workspaceStore/syncConflictSlice';
import { VaultSliceProvider } from '../../hooks/workspaceStore/vaultSlice';
import { SyncStateSliceProvider } from '../../hooks/workspaceStore/syncStateSlice';
import {
  buildCompleteBackupZipToOpfsTmpOffThread,
  buildImporterWorkerSnapshot,
  inspectBackupArchiveOffThread,
} from '../../app/ports/offThreadWorkerClient';
import {
  parseDeltaFileTextAsync,
  shareOrDownloadFile,
  syncWithPickedDirectory,
} from '../../app/ports/localSyncChannels';
import type { AnimalPhoto } from '../../domain/models';
import type { SyncOperation } from '../../domain/syncOutbox';
import { ImportExportHubScreen } from '../ImportExportHubScreen';
import { RESTORE_DRAFT_KEY } from '../hub/hubBackupImportActions';

export {
  buildCompleteBackupZipToOpfsTmpOffThread,
  inspectBackupArchiveOffThread,
  parseDeltaFileTextAsync,
  shareOrDownloadFile,
  syncWithPickedDirectory,
};

// These cases drive the shared sync panel, which ships hidden with `p2p-sync` and `cloud-sync`,
// and the binder-inclusive archive, which ships hidden with `binder`.
vi.mock('@engine/primitives/appConfig', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@engine/primitives/appConfig')>();
  const { withForcedEnabledModules } = await import('./support/forcedEnabledModules');
  const forced = withForcedEnabledModules(actual.isModuleEnabled);
  return {
    ...actual,
    isModuleEnabled: (config: Parameters<typeof actual.isModuleEnabled>[0], id: string) =>
      id === 'binder' || forced(config, id),
  };
});

// The hub panels and their child controls are decorated with lucide icons; the cases assert text,
// roles, filenames and counts, never the SVG artwork. Stubbing the icon components keeps the same
// DOM hooks while avoiding 60+ icon trees rebuilt by every hub render.
vi.mock('lucide-react', async () => {
  const { createDecorativeIconMock } = await import('./support/lucideIconMock');
  return createDecorativeIconMock();
});

// The hub panels and modals outside the backup/restore path are not exercised by these suites.
// Their light stubs keep the same component export and prop contract and render nothing.
vi.mock('../hub/HubExternalImportsSection', async () => {
  const light = await import('./support/hubRestoreLightMocks');
  return { HubExternalImportsSection: light.HubExternalImportsSection };
});
vi.mock('../hub/HubCalendarImportSection', async () => {
  const light = await import('./support/hubRestoreLightMocks');
  return { HubCalendarImportSection: light.HubCalendarImportSection };
});
vi.mock('../incoming/QuickFileConverterPanel', async () => {
  const light = await import('./support/hubRestoreLightMocks');
  return { QuickFileConverterPanel: light.QuickFileConverterPanel };
});
vi.mock('../CalendarImportModal', async () => {
  const light = await import('./support/hubRestoreLightMocks');
  return { CalendarImportModal: light.CalendarImportModal };
});
vi.mock('../ColdStoreModal', async () => {
  const light = await import('./support/hubRestoreLightMocks');
  return { ColdStoreModal: light.ColdStoreModal };
});
vi.mock('../incoming/IncomingFileTriageDialog', async () => {
  const light = await import('./support/hubRestoreLightMocks');
  return { IncomingFileTriageDialog: light.IncomingFileTriageDialog };
});
vi.mock('../importExport/ExportersSection', async () => {
  const light = await import('./support/hubRestoreLightMocks');
  return { ExportersSection: light.ExportersSection };
});
vi.mock('../SampleDataNudges', async () => {
  const light = await import('./support/hubRestoreLightMocks');
  return { SampleDataNudges: light.SampleDataNudges };
});
vi.mock('../AnimalSubsetExportPanel', async () => {
  const light = await import('./support/hubRestoreLightMocks');
  return { AnimalSubsetExportPanel: light.AnimalSubsetExportPanel };
});
vi.mock('../UnifiedBackupVaultPanel', async () => {
  const light = await import('./support/hubRestoreLightMocks');
  return { UnifiedBackupVaultPanel: light.UnifiedBackupVaultPanel };
});
vi.mock('../hub/TidyPanel', async () => {
  const light = await import('./support/hubRestoreLightMocks');
  return { TidyPanel: light.TidyPanel };
});
vi.mock('../CloudAppFolderSyncPanel', async () => {
  const light = await import('./support/hubRestoreLightMocks');
  return { CloudAppFolderSyncPanel: light.CloudAppFolderSyncPanel };
});

vi.mock('@app/PlatformBridgeContext', async () => {
  const light = await import('./support/hubRestoreLightMocks');
  return {
    PlatformBridgeProvider: light.PlatformBridgeProvider,
    usePlatformBridge: light.usePlatformBridge,
    getEffectiveOnlineStatus: light.getEffectiveOnlineStatus,
  };
});

vi.mock('../../app/ports/incomingFile', async () => {
  const light = await import('./support/hubRestoreLightMocks');
  return { getIncomingFilePort: light.getIncomingFilePort };
});

vi.mock('../../app/ports/deviceCapabilityDetector', async () => {
  const light = await import('./support/hubRestoreLightMocks');
  return {
    detectCurrentBrowserCompatibility: light.detectCurrentBrowserCompatibility,
    detectCurrentDeviceCapability: light.detectCurrentDeviceCapability,
    useDeviceCapability: light.useDeviceCapability,
  };
});

vi.mock('../../domain/exporters/registry', async () => {
  const light = await import('./support/hubRestoreLightMocks');
  return {
    BUILTIN_NON_NATIVE_EXPORTERS: light.BUILTIN_NON_NATIVE_EXPORTERS,
    PLANNED_EXTERNAL_SCHEMA_TARGETS: light.PLANNED_EXTERNAL_SCHEMA_TARGETS,
    EXTERNAL_EXPORTERS: light.EXTERNAL_EXPORTERS,
    runExternalExporter: light.runExternalExporter,
  };
});

export const downloaded: {
  text: unknown[];
  textChunks: unknown[];
  binary: unknown[];
  temp: unknown[];
} = {
  text: [],
  textChunks: [],
  binary: [],
  temp: [],
};

vi.mock('@utils/webFileActions', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@utils/webFileActions')>();
  return {
    ...actual,
    downloadTextFile: async (
      ...args: Parameters<typeof actual.downloadTextFile>
    ): ReturnType<typeof actual.downloadTextFile> => {
      downloaded.text.push(args);
      return undefined;
    },
    downloadTextChunks: async (
      ...args: Parameters<typeof actual.downloadTextChunks>
    ): ReturnType<typeof actual.downloadTextChunks> => {
      downloaded.textChunks.push(args);
      return undefined;
    },
    downloadBinaryFile: async (
      ...args: Parameters<typeof actual.downloadBinaryFile>
    ): ReturnType<typeof actual.downloadBinaryFile> => {
      downloaded.binary.push(args);
      return undefined;
    },
    downloadTempOpfsExport: async (
      ...args: Parameters<typeof actual.downloadTempOpfsExport>
    ): ReturnType<typeof actual.downloadTempOpfsExport> => {
      downloaded.temp.push(args);
      return undefined;
    },
  };
});

// The delta parser and the directory transport are ports, so the sync section's own contract is what
// gets asserted here: which guard refuses a batch, which sentence a pause produces, and which
// operations reach the store. `op` is built inside the factory because `vi.mock` is hoisted above
// the module's own consts.
vi.mock('../../app/ports/localSyncChannels', async () => {
  const light = await import('./support/hubRestoreLightMocks');
  const op: SyncOperation = {
    op_id: 'op-peer-1',
    entity_type: 'animal',
    entity_uuid: 'animal-peer-1',
    device_id: 'peer-device',
    timestamp: '2026-12-01T10:00:00.000Z',
    logical_counter: 1,
    field_name: '__create__',
    new_value: { name: 'Peer Buck' },
  };
  return {
    ...light,
    parseDeltaFileTextAsync: vi.fn(async (text: string, passphrase?: string) => {
      const encrypted = text.includes('encrypted');
      if (encrypted && !passphrase) {
        throw new light.EncryptedSyncPassphraseError(
          'PASSPHRASE_REQUIRED',
          'Enter the shared sync passphrase for this encrypted delta file.'
        );
      }
      return { operations: [op], wasEncrypted: encrypted && Boolean(passphrase) };
    }),
    syncWithPickedDirectory: vi.fn(async () => ({
      folderName: 'Family Share',
      peerFilesRead: 2,
      incomingOps: [op],
      encryptedPeersSkipped: 1,
      wroteEncrypted: false,
    })),
    shareOrDownloadFile: vi.fn(async () => 'downloaded' as const),
  };
});

export const inspection: PreRestoreArchiveInspection = {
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
    newAnimalsToAdd: 2,
    existingAnimalsMatched: 10,
    newPhotosToAdd: 1,
    existingPhotosMatched: 4,
  },
};

export const HEADER_ONLY_BACKUP = {
  format: 'pedigree-backup',
  package: 'Pedigree',
  version: 5,
  _schemaVersion: 6,
  exportedAtIsoUtc: '2026-01-01T00:00:00.000Z',
};

export const COMPLETE_EMPTY_HERD_BACKUP = {
  ...HEADER_ONLY_BACKUP,
  workspaceSummary: { workspaceName: 'Empty Herd' },
  settings: { workspaceName: 'Empty Herd', defaultSpecies: 'Rabbit' },
  speciesProfiles: [],
  animals: [],
};

export const inspectWithRealParser: typeof inspectBackupArchiveOffThread = async (
  bytes,
  fileName,
  currentSnapshot,
  encrypted = false
) => {
  const parsed = parseBackupArchiveInput(bytes, fileName, currentSnapshot.settings);
  const inspection = inspectParsedArchiveBeforeRestorePure(
    parsed,
    buildImporterWorkerSnapshot(currentSnapshot),
    { fileName, encrypted, schemaVersion: parsed.declaredSchemaVersion ?? undefined }
  );
  return { parsed, inspection };
};

// One case needs the inspector to describe a photos-only archive; the mock reads this instead of
// a per-test `mockResolvedValueOnce`, whose return shape would have to fake the worker's `parsed`
// payload as well.
export const inspectionState: { value: PreRestoreArchiveInspection | null } = { value: null };

vi.mock('../../app/ports/offThreadWorkerClient', async () => {
  const light = await import('./support/hubRestoreLightMocks');
  return {
    ...light,
    inspectBackupArchiveOffThread: vi.fn(async (_bytes: Uint8Array, fileName: string) => ({
      inspection: inspectionState.value ?? { ...inspection, fileName },
    })),
    buildCompleteBackupZipToOpfsTmpOffThread: vi.fn(async () => ({
      bytes: new Uint8Array([1, 2, 3]),
      byteSize: 3,
      animalCount: 12,
      photoCount: 5,
      binderCount: 1,
    })),
    buildCompleteBackupZipOffThread: vi.fn(async () => ({
      bytes: new Uint8Array([80, 75, 3, 4]),
      animalCount: 12,
      photoCount: 5,
      binderCount: 2,
    })),
    buildPhotosOnlyZipOffThread: vi.fn(async () => ({
      bytes: new Uint8Array([80, 75, 3, 4]),
      animalCount: 1,
      photoCount: 1,
    })),
    buildPhotosOnlyZipToOpfsTmpOffThread: vi.fn(async () => ({
      bytes: new Uint8Array([80, 75, 3, 4]),
      byteSize: 4,
      animalCount: 1,
      photoCount: 1,
    })),
  };
});

export function installLocalStorageShim() {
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

export const DRAFT_STORAGE_KEY = `pedigree.formDraft.${RESTORE_DRAFT_KEY}`;

// Flush pending promises and React updates instead of polling with wall-clock timeouts. The first
// pass is pure microtasks; a retry yields one macrotask so native async work (WebCrypto, dynamic
// imports) can finish without Testing Library's 50 ms poll interval.
export async function flushUi<T>(check: () => T): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt < 1000; attempt += 1) {
    await act(async () => {
      if (attempt > 0) await new Promise<void>((resolve) => setTimeout(resolve, 0));
      for (let i = 0; i < 10; i += 1) await Promise.resolve();
    });
    try {
      return check();
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError;
}

// Same contract as `await screen.findByRole('alert').catch(() => null)`: wait briefly for an
// optional alert, then return null when the flow does not show one.
export async function flushOptionalAlert(): Promise<HTMLElement | null> {
  try {
    return await flushUi(() => screen.getByRole('alert'));
  } catch {
    return null;
  }
}

// Every case only reads this snapshot; build the compact sample once instead of on every render.
export const sharedSnapshot = makeCompactSampleSnapshot();

export function renderHub(
  overrides: Partial<React.ComponentProps<typeof ImportExportHubScreen>> = {},
  vault: {
    onCreateVerifiedPreUpgradeBackup?: () => Promise<{
      verified: boolean;
      fileName: string;
      checksumSha256: string;
    } | null>;
  } = {},
  options: { keepStorage?: boolean } = {}
): ReturnType<typeof render> {
  if (!options.keepStorage) installLocalStorageShim();
  const snapshot = sharedSnapshot;
  return render(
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
          onSaveManualOpfsVaultBackup={async () => undefined}
          onCreateVerifiedPreUpgradeBackup={
            vault.onCreateVerifiedPreUpgradeBackup ?? (async () => null)
          }
          onRestoreOpfsVaultBackup={async () => undefined}
          onDeleteOpfsVaultBackup={async () => undefined}
          onRestoreRollingBackup={async () => undefined}
        >
          <ImportExportHubScreen
            snapshot={snapshot}
            engineName="SQLite WASM + IndexedDB"
            activeSpeciesName="Rabbit"
            deviceId="restore-test-device"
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
            {...overrides}
          />
        </VaultSliceProvider>
      </SyncStateSliceProvider>
    </SyncConflictSliceProvider>
  );
}

export function firstFileInput(): HTMLInputElement {
  const input = document.querySelector('input[type="file"]');
  if (!input) throw new Error('no file input');
  return input as HTMLInputElement;
}


export function setupHubTestHooks(): void {
  beforeEach(() => {
    // The restore confirmation waits one animation frame before it writes; run it at once so tests
    // do not wait 16 ms of wall-clock time for a paint jsdom never shows.
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
      callback(0);
      return 0;
    });
    inspectionState.value = null;
    downloaded.text.length = 0;
    downloaded.textChunks.length = 0;
    downloaded.binary.length = 0;
    downloaded.temp.length = 0;
    vi.mocked(inspectBackupArchiveOffThread).mockClear();
  });
  
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });
  
}

export function samplePhoto(): AnimalPhoto {
  return {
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
  };
}

export async function acceptHeavyZipCaution(): Promise<void> {
  const alert = await flushOptionalAlert();
  if (alert && /Try \.ZIP Export Anyway/i.test(alert.textContent ?? '')) {
    fireEvent.click(within(alert).getByRole('button', { name: /Try \.ZIP Export Anyway/i }));
  }
}

export async function enableBackupEncryption(passphrase: string): Promise<void> {
  fireEvent.click(screen.getByRole('checkbox', { name: /Protect exported backups with a passphrase/i }));
  fireEvent.change(screen.getByLabelText(/Backup Encryption Passphrase/i), {
    target: { value: passphrase },
  });
}

export function installDirectoryPickerShim(): void {
  Object.defineProperty(window, 'showDirectoryPicker', {
    value: vi.fn(async () => ({ kind: 'directory', name: 'Family Share' })),
    configurable: true,
    writable: true,
  });
}

export function deltaInput(): HTMLInputElement {
  const input = document.querySelector('input[accept=".json,application/json"]');
  if (!input) throw new Error('no delta file input');
  return input as HTMLInputElement;
}

export function deltaFile(name: string, body = '{"ops":[]}'): File {
  return new File([body], name, { type: 'application/json' });
}

export function sized(file: File, size: number): File {
  Object.defineProperty(file, 'size', { value: size });
  return file;
}

export async function enableSyncEncryption(passphrase: string): Promise<void> {
  fireEvent.click(
    screen.getByRole('checkbox', { name: /Protect shared sync files with a passphrase/i })
  );
  fireEvent.change(screen.getByLabelText(/Shared Sync Passphrase/i), {
    target: { value: passphrase },
  });
}
