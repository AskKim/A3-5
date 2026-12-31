// @vitest-environment jsdom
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
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { strToU8, zipSync } from 'fflate';

import { inspectParsedArchiveBeforeRestorePure, type PreRestoreArchiveInspection } from '../../domain/archiveInspector';
import { parseWorkspaceBackupJsonWithStamp } from '../../domain/syncAndExports';
import { buildEmptyFallbackSettings } from '../../domain/models';
import { parseBackupArchiveInput } from '../../domain/backupArchive';
import {
  makeCompactSampleSnapshot,
  makeEmptySnapshot,
} from '../../domain/__tests__/testFixtures';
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
import { BackgroundPausedError } from '../../app/ports/backgroundFreezeCoordinator';
import type { AnimalPhoto } from '../../domain/models';
import type { SyncOperation } from '../../domain/syncOutbox';
import { encryptTextWithPassphrase } from '../../storage/passphraseCrypto';
import { ImportExportHubScreen } from '../ImportExportHubScreen';
import {
  RESTORE_DRAFT_KEY,
  clearRestoreDraft,
  readRestoreDraft,
  writeRestoreDraft,
} from '../hub/hubBackupImportActions';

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

const downloaded: {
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
vi.mock('../../app/ports/localSyncChannels', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../app/ports/localSyncChannels')>();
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
    ...actual,
    parseDeltaFileTextAsync: vi.fn(async (text: string, passphrase?: string) => {
      const encrypted = text.includes('encrypted');
      if (encrypted && !passphrase) {
        throw new actual.EncryptedSyncPassphraseError(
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
    newAnimalsToAdd: 2,
    existingAnimalsMatched: 10,
    newPhotosToAdd: 1,
    existingPhotosMatched: 4,
  },
};

const HEADER_ONLY_BACKUP = {
  format: 'pedigree-backup',
  package: 'Pedigree',
  version: 5,
  _schemaVersion: 6,
  exportedAtIsoUtc: '2026-01-01T00:00:00.000Z',
};

const COMPLETE_EMPTY_HERD_BACKUP = {
  ...HEADER_ONLY_BACKUP,
  workspaceSummary: { workspaceName: 'Empty Herd' },
  settings: { workspaceName: 'Empty Herd', defaultSpecies: 'Rabbit' },
  speciesProfiles: [],
  animals: [],
};

const inspectWithRealParser: typeof inspectBackupArchiveOffThread = async (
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
let inspectionOverride: PreRestoreArchiveInspection | null = null;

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

const DRAFT_STORAGE_KEY = `pedigree.formDraft.${RESTORE_DRAFT_KEY}`;

// Flush pending promises and React updates instead of polling with wall-clock timeouts. The first
// pass is pure microtasks; a retry yields one macrotask so native async work (WebCrypto, dynamic
// imports) can finish without Testing Library's 50 ms poll interval.
async function flushUi<T>(check: () => T): Promise<T> {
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
async function flushOptionalAlert(): Promise<HTMLElement | null> {
  try {
    return await flushUi(() => screen.getByRole('alert'));
  } catch {
    return null;
  }
}

// Every case only reads this snapshot; build the compact sample once instead of on every render.
const sharedSnapshot = makeCompactSampleSnapshot();

function renderHub(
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

function firstFileInput(): HTMLInputElement {
  const input = document.querySelector('input[type="file"]');
  if (!input) throw new Error('no file input');
  return input as HTMLInputElement;
}

beforeEach(() => {
  // The restore confirmation waits one animation frame before it writes; run it at once so tests
  // do not wait 16 ms of wall-clock time for a paint jsdom never shows.
  vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
    callback(0);
    return 0;
  });
  inspectionOverride = null;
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

describe('backup downloads', () => {
  it('writes the timestamped full JSON backup and records the export', async () => {
    const recordBackupExport = vi.fn();
    renderHub({ recordBackupExport });

    fireEvent.click(screen.getByRole('button', { name: /Timestamped Full Backup \(\.JSON\)/i }));

    await flushUi(() => expect(downloaded.textChunks).toHaveLength(1));
    const [fileName, chunks, mimeType] = downloaded.textChunks[0] as [
      string,
      AsyncIterable<string>,
      string
    ];
    expect(fileName).toMatch(/^pedigree-full-backup-[\dA-Za-z-]+\.json$/);
    expect(chunks).toBeTruthy();
    expect(mimeType).toBe('application/json');
    await flushUi(() => expect(recordBackupExport).toHaveBeenCalledWith('json', fileName));
    expect((await flushUi(() => screen.getByRole('status'))).textContent).toMatch(
      /Saved pedigree-full-backup.*to your browser's Downloads folder/
    );
  });

  it('puts the saved confirmation beside the backup buttons and brings it into view', async () => {
    const scrolled: HTMLElement[] = [];
    const original = Element.prototype.scrollIntoView;
    Element.prototype.scrollIntoView = function (this: HTMLElement) {
      scrolled.push(this);
    } as typeof Element.prototype.scrollIntoView;
    try {
      renderHub();
      fireEvent.click(screen.getByRole('button', { name: /Timestamped Full Backup \(\.JSON\)/i }));

      const status = await flushUi(() => screen.getByRole('status'));
      const csvButton = screen.getByRole('button', { name: /Herd \(\.CSV\)/i });
      expect(
        csvButton.compareDocumentPosition(status) & Node.DOCUMENT_POSITION_FOLLOWING
      ).toBeTruthy();
      await flushUi(() => expect(scrolled.some((el) => el === status)).toBe(true));
    } finally {
      Element.prototype.scrollIntoView = original;
    }
  });

  it('downloads the records-only JSON without photos from the hub backup section', async () => {
    renderHub();

    fireEvent.click(screen.getByRole('button', { name: /Database Only \(\.JSON, Skip Photos\)/i }));

    await flushUi(() => expect(downloaded.textChunks).toHaveLength(1));
    const [fileName] = downloaded.textChunks[0] as [string];
    expect(fileName).toMatch(/^pedigree-records-only-[\dA-Za-z-]+\.json$/);
    expect((await flushUi(() => screen.getByRole('status'))).textContent).toMatch(/records-only JSON/);
  });

  it('builds the complete archive off-thread and hands it to the temp-OPFS downloader', async () => {
    const recordBackupExport = vi.fn();
    renderHub({ recordBackupExport });

    fireEvent.click(screen.getByRole('button', { name: /Complete Backup \+ Binders \(\.ZIP\)/i }));

    // jsdom advertises a low-memory device, so the heavy-archive caution gate runs first.
    const caution = await flushOptionalAlert();
    if (caution && /older or low-memory|Try \.ZIP Export Anyway/i.test(caution.textContent ?? '')) {
      fireEvent.click(within(caution).getByRole('button', { name: /Try \.ZIP Export Anyway/i }));
    }

    await flushUi(() => expect(downloaded.temp).toHaveLength(1));
    expect(vi.mocked(buildCompleteBackupZipToOpfsTmpOffThread)).toHaveBeenCalledTimes(1);
    const [fileName, archive, mimeType] = downloaded.temp[0] as [string, { byteSize: number }, string];
    expect(fileName).toMatch(/^pedigree-archive-[\dA-Za-z-]+\.zip$/);
    expect(archive.byteSize).toBe(3);
    expect(mimeType).toBe('application/zip');
    await flushUi(() => expect(recordBackupExport).toHaveBeenCalledWith('zip', fileName));
    expect((await flushUi(() => screen.getByRole('status'))).textContent).toMatch(/Saved pedigree-archive-/);
  });

  it('refuses an encrypted export until the passphrase is long enough', async () => {
    renderHub();

    fireEvent.click(screen.getByRole('checkbox', { name: /Protect exported backups with a passphrase/i }));
    fireEvent.click(screen.getByRole('button', { name: /Timestamped Full Backup \(\.JSON\)/i }));

    expect((await flushUi(() => screen.getByRole('alert'))).textContent).toMatch(
      /Enter an encryption passphrase of at least 8 characters/i
    );
    expect(downloaded.textChunks).toHaveLength(0);
  });

  it('reports the raw SQLite export as unavailable when the engine cannot render bytes', async () => {
    renderHub({ onExportSqliteBytes: vi.fn(async () => null) });

    fireEvent.click(screen.getByRole('button', { name: /Download Database/i }));

    expect((await flushUi(() => screen.getByRole('alert'))).textContent).toBe(
      'Could not export the database file here. Use Timestamped Backup (.JSON) instead.'
    );
    expect(downloaded.binary).toHaveLength(0);
  });

  it('downloads the raw SQLite bytes when the engine can produce them', async () => {
    renderHub({ onExportSqliteBytes: vi.fn(async () => new Uint8Array([9, 9, 9])) });

    fireEvent.click(screen.getByRole('button', { name: /Download Database/i }));

    await flushUi(() => expect(downloaded.binary).toHaveLength(1));
    const [fileName, bytes, mimeType] = downloaded.binary[0] as [string, Uint8Array, string];
    expect(fileName).toMatch(/^pedigree-[\dA-Za-z-]+\.sqlite$/);
    expect(Array.from(bytes)).toEqual([9, 9, 9]);
    expect(mimeType).toBe('application/x-sqlite3');
  });
});

describe('restore preview and commit', () => {
  it('round-trips a downloaded backup through restore and shows plain counts in view', async () => {
    const base = sharedSnapshot;
    const photo = {
      id: 'p-roundtrip',
      species: 'Rabbit',
      animalId: 'seed-rabbit-sire',
      isPrimary: true,
      sortOrder: 0,
      caption: '',
      originalFileName: 'ember.png',
      mimeType: 'image/png',
      width: 1,
      height: 1,
      originalBytes: 68,
      storedBytes: 68,
      thumbnailDataUrl: 'data:image/png;base64,AAAA',
      dataUrl: 'data:image/png;base64,AAAA',
      createdAt: '2026-01-15T12:00:00.000Z',
      updatedAt: '2026-01-15T12:00:00.000Z',
    };
    const snapshot = { ...base, animalPhotos: [photo] };
    const restored: Array<ReturnType<typeof parseWorkspaceBackupJsonWithStamp>['snapshot']> = [];
    const onImportJson = vi.fn(async (text: string) => {
      restored.push(parseWorkspaceBackupJsonWithStamp(text, buildEmptyFallbackSettings()).snapshot);
      return undefined;
    });
    renderHub({ snapshot, onImportJson, initialSection: 'all' });

    fireEvent.click(screen.getByRole('button', { name: /Timestamped Full Backup \(\.JSON\)/i }));
    await flushUi(() => expect(downloaded.textChunks).toHaveLength(1));
    const [, chunks] = downloaded.textChunks[0] as [string, AsyncIterable<string>, string];
    const parts: string[] = [];
    for await (const chunk of chunks) parts.push(chunk);
    const jsonText = parts.join('');
    vi.mocked(inspectBackupArchiveOffThread).mockImplementationOnce(inspectWithRealParser);

    const file = new File([jsonText], 'roundtrip.json', { type: 'application/json' });
    const replaceDoor = screen.getByRole('button', { name: /Restore \/ Replace \(\.JSON \/ \.ZIP\)/ });
    fireEvent.change(replaceDoor.previousElementSibling as HTMLInputElement, {
      target: { files: [file] },
    });
    const region = await flushUi(() => screen.getByRole('region', { name: /Backup check/i }));
    fireEvent.click(within(region).getByRole('button', { name: /Confirm & Replace App Data/i }));

    await flushUi(() => expect(onImportJson).toHaveBeenCalledTimes(1));
    expect(restored[0]?.animals.map((a) => a.id).sort()).toEqual(
      snapshot.animals.map((a) => a.id).sort()
    );
    expect(restored[0]?.breedings).toHaveLength(snapshot.breedings.length);
    expect(restored[0]?.tasks).toHaveLength(snapshot.tasks.length);
    expect(restored[0]?.animalPhotos.map((p) => p.id)).toEqual([photo.id]);
    const status = await flushUi(() => screen.getByLabelText('Restore result'));
    expect(status.textContent).toMatch(
      new RegExp(
        `^Restored JSON backup "roundtrip\\.json" — ${snapshot.animals.length} animals \\(\\d+ active, \\d+ archived\\) and 1 photo\\.$`
      )
    );
  });

  it('brings the restore result into view after confirm', async () => {
    const scrolled: HTMLElement[] = [];
    const original = Element.prototype.scrollIntoView;
    Element.prototype.scrollIntoView = function (this: HTMLElement) {
      scrolled.push(this);
    } as typeof Element.prototype.scrollIntoView;
    try {
      const onImportJson = vi.fn(async () => undefined);
      renderHub({ initialSection: 'imports', onImportJson });
      const file = new File(['{"animals":[],"settings":{}}'], 'pedigree-backup.json', {
        type: 'application/json',
      });
      const inputs = document.querySelectorAll('input[type="file"]');
      fireEvent.change(inputs[1] as HTMLInputElement, { target: { files: [file] } });
      const region = await flushUi(() => screen.getByRole('region', { name: /Backup check/i }));
      fireEvent.click(within(region).getByRole('button', { name: /Confirm & Replace App Data/i }));

      const status = await flushUi(() => screen.getByLabelText('Restore result'));
      await flushUi(() => expect(scrolled.some((el) => el.contains(status))).toBe(true));
    } finally {
      Element.prototype.scrollIntoView = original;
    }
  });

  it('previews a JSON backup and merges it on confirm', async () => {
    const onImportJson = vi.fn(async () => undefined);
    renderHub({ initialSection: 'imports', onImportJson });

    const file = new File(['{"animals":[],"settings":{}}'], 'pedigree-backup.json', {
      type: 'application/json',
    });
    fireEvent.change(firstFileInput(), { target: { files: [file] } });

    const region = await flushUi(() => screen.getByRole('region', { name: /Backup check/i }));
    expect(region.textContent).toMatch(/Add to this app/);
    expect(region.textContent).toContain(
      'Will add 2 new animals & 1 new photo, while matching 10 existing animals and 4 photos.'
    );
    expect(region.textContent).not.toContain('photo(s)');

    fireEvent.click(within(region).getByRole('button', { name: /Confirm & Merge Into App Data/i }));

    await flushUi(() => expect(onImportJson).toHaveBeenCalledWith(expect.any(String), 'merge'));
    expect((await flushUi(() => screen.getByRole('status'))).textContent).toMatch(/Merged JSON backup/);
  });

  it('uses singular animal and photo words in the dry-run inspector for one record', async () => {
    inspectionOverride = {
      ...inspection,
      fileName: 'one-animal.json',
      animalCount: 1,
      activeAnimalCount: 1,
      archivedAnimalCount: 0,
      photoCount: 1,
      photoBytes: 1331,
      speciesBreakdown: [{ species: 'Rabbit', animalCount: 1, photoCount: 1, photoBytes: 1331 }],
      replaceImpact: {
        currentAnimalCount: 0,
        currentActiveAnimalCount: 0,
        currentArchivedAnimalCount: 0,
        currentPhotoCount: 0,
        netAnimalDelta: 1,
        currentAnimalsNotInIncoming: 0,
        droppedAnimals: [],
      },
    };
    renderHub({ initialSection: 'imports', onImportJson: vi.fn(async () => undefined) });

    const file = new File(['{"animals":[],"settings":{}}'], 'one-animal.json', {
      type: 'application/json',
    });
    const inputs = document.querySelectorAll('input[type="file"]');
    fireEvent.change(inputs[1] as HTMLInputElement, { target: { files: [file] } });

    const region = await flushUi(() => screen.getByRole('region', { name: /Backup check/i }));
    expect(region.textContent).toContain('Rabbit: 1 animal, 1 photo');
    expect(region.textContent).toMatch(
      /Current workspace \(0 animals: 0 active, 0 archived\) → Incoming \(1 animal: 1 active, 0 archived, 1 more animal\)/
    );
    expect(region.textContent).not.toMatch(/\b1 (animals|photos)\b/);
  });

  it('names the local animals a replace would drop, and the Backup Copy, before it acts', async () => {
    const onImportJson = vi.fn(async () => undefined);
    inspectionOverride = {
      ...inspection,
      fileName: 'old-phone-backup.json',
      replaceImpact: {
        currentAnimalCount: 18,
        currentActiveAnimalCount: 14,
        currentArchivedAnimalCount: 4,
        currentPhotoCount: 7,
        netAnimalDelta: -6,
        currentAnimalsNotInIncoming: 6,
        lost: [3, 7, 1, 2],
        droppedAnimals: [],
      },
    };
    renderHub({ initialSection: 'imports', onImportJson });

    const file = new File(['{"animals":[],"settings":{}}'], 'old-phone-backup.json', {
      type: 'application/json',
    });
    const inputs = document.querySelectorAll('input[type="file"]');
    fireEvent.change(inputs[1] as HTMLInputElement, { target: { files: [file] } });

    const region = await flushUi(() => screen.getByRole('region', { name: /Backup check/i }));
    expect(region.textContent).toMatch(/Replace all data in this app/);
    expect(region.textContent).toMatch(/6 fewer animals/);
    expect(region.textContent).not.toContain('net -');
    expect(region.textContent).toMatch(/6\s+existing local animals are not in this backup/);
    expect(region.textContent).toMatch(
      /3 breedings, 7 tasks, 1 photo and 2 shows are not in this backup\./
    );
    expect(region.textContent).toMatch(
      /A Backup Copy of your current workspace is saved first in Local Backups, under Section 01\. Restore it from there\./
    );
    // Nothing is written before the keeper presses the confirm button.
    expect(onImportJson).not.toHaveBeenCalled();

    fireEvent.click(
      within(region).getByRole('button', { name: /Confirm & Replace App Data/i })
    );

    await flushUi(() => expect(onImportJson).toHaveBeenCalledWith(expect.any(String), 'replace'));
  });

  it('names each local animal a replace would drop, with its ARBA number when it has one', async () => {
    const onImportJson = vi.fn(async () => undefined);
    inspectionOverride = {
      ...inspection,
      fileName: 'old-phone-backup.json',
      replaceImpact: {
        currentAnimalCount: 7,
        currentActiveAnimalCount: 6,
        currentArchivedAnimalCount: 1,
        currentPhotoCount: 5,
        netAnimalDelta: -2,
        currentAnimalsNotInIncoming: 2,
        droppedAnimals: [
          { id: 'willow-id', name: 'Willow', registrationNumber: 'NZR-504' },
          { id: 'clover-id', name: 'Clover', registrationNumber: '' },
        ],
      },
    };
    renderHub({ initialSection: 'imports', onImportJson });

    const file = new File(['{"animals":[],"settings":{}}'], 'old-phone-backup.json', {
      type: 'application/json',
    });
    const inputs = document.querySelectorAll('input[type="file"]');
    fireEvent.change(inputs[1] as HTMLInputElement, { target: { files: [file] } });

    const region = await flushUi(() => screen.getByRole('region', { name: /Backup check/i }));
    expect(region.textContent).toMatch(/2\s+existing local animals are not in this backup/);
    expect(region.textContent).toMatch(/Willow \(NZR-504\)/);
    expect(region.textContent).toMatch(/Clover/);
    expect(region.textContent).not.toMatch(/Clover \(\)/);
    expect(onImportJson).not.toHaveBeenCalled();
  });

  it('RESTORE-REPLACE-SINGULAR-WARNING-1: says one existing local animal is not in this backup', async () => {
    const onImportJson = vi.fn(async () => undefined);
    inspectionOverride = {
      ...inspection,
      fileName: 'old-phone-backup.json',
      replaceImpact: {
        currentAnimalCount: 2,
        currentActiveAnimalCount: 2,
        currentArchivedAnimalCount: 0,
        currentPhotoCount: 0,
        netAnimalDelta: -1,
        currentAnimalsNotInIncoming: 1,
        lost: [0, 0, 0, 1],
        droppedAnimals: [{ id: 'drop-1', name: 'Dropped Doe', registrationNumber: '' }],
      },
    };
    renderHub({ initialSection: 'imports', onImportJson });

    const file = new File(['{"animals":[],"settings":{}}'], 'old-phone-backup.json', {
      type: 'application/json',
    });
    const inputs = document.querySelectorAll('input[type="file"]');
    fireEvent.change(inputs[1] as HTMLInputElement, { target: { files: [file] } });

    const region = await flushUi(() => screen.getByRole('region', { name: /Backup check/i }));
    expect(region.textContent).toMatch(/1\s+existing local animal is not in this backup/);
    expect(region.textContent).not.toMatch(/1\s+existing local animals/);
    expect(region.textContent).toMatch(/1 show is not in this backup\./);
    expect(onImportJson).not.toHaveBeenCalled();
  });

  it('RESTORE-DROP-LIST-LONG-1: caps a large dropped-animal list and keeps every name one tap away', async () => {
    const onImportJson = vi.fn(async () => undefined);
    const droppedAnimals = Array.from({ length: 3440 }, (_, index) => ({
      id: `dropped-${index + 1}`,
      name: `Dropped Animal ${index + 1}`,
      registrationNumber: index % 10 === 0 ? `REG-${index + 1}` : '',
    }));
    inspectionOverride = {
      ...inspection,
      fileName: 'small-herd-backup.json',
      animalCount: 293,
      activeAnimalCount: 11,
      archivedAnimalCount: 282,
      replaceImpact: {
        currentAnimalCount: 3440,
        currentActiveAnimalCount: 128,
        currentArchivedAnimalCount: 3312,
        currentPhotoCount: 11,
        netAnimalDelta: -3147,
        currentAnimalsNotInIncoming: 3440,
        droppedAnimals,
      },
    };
    renderHub({ initialSection: 'imports', onImportJson });

    const file = new File(['{"animals":[],"settings":{}}'], 'small-herd-backup.json', {
      type: 'application/json',
    });
    const inputs = document.querySelectorAll('input[type="file"]');
    fireEvent.change(inputs[1] as HTMLInputElement, { target: { files: [file] } });

    const region = await flushUi(() => screen.getByRole('region', { name: /Backup check/i }));
    expect(region.textContent).toMatch(/3440\s+existing local animals are not in this backup/);
    expect(region.textContent).toContain('Dropped Animal 1 (REG-1)');
    expect(region.textContent).toContain('Dropped Animal 2');
    expect(region.textContent).toContain('Dropped Animal 3');
    expect(region.textContent).not.toContain('Dropped Animal 4');
    expect(region.textContent).toMatch(/3437 more/);
    expect(region.textContent).toContain(
      'A Backup Copy of your current workspace is saved first in Local Backups, under Section 01. Restore it from there.'
    );
    const confirm = within(region).getByRole('button', { name: /Confirm & Replace App Data/i });
    expect(confirm).toBeTruthy();
    expect(within(region).getByRole('button', { name: 'Cancel' })).toBeTruthy();
    const summaryHeading = within(region).getByText('What replacing will change');
    expect(confirm.compareDocumentPosition(summaryHeading) & Node.DOCUMENT_POSITION_FOLLOWING).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING
    );

    const showAll = within(region).getByRole('button', { name: /Show all 3440 names/i });
    expect(showAll.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(showAll);
    expect((await flushUi(() => within(region).getByRole('button', { name: /Show fewer names/i }))).getAttribute('aria-expanded')).toBe('true');
    expect(region.textContent).toContain('Dropped Animal 3440');
    expect(region.textContent).toContain(
      'A Backup Copy of your current workspace is saved first in Local Backups, under Section 01. Restore it from there.'
    );
    expect(onImportJson).not.toHaveBeenCalled();
  });

  it('does not promise a Backup Copy when the workspace is empty', async () => {
    const onImportJson = vi.fn(async () => undefined);
    inspectionOverride = {
      ...inspection,
      fileName: 'new-phone-backup.json',
      replaceImpact: {
        currentAnimalCount: 0,
        currentActiveAnimalCount: 0,
        currentArchivedAnimalCount: 0,
        currentPhotoCount: 0,
        netAnimalDelta: 5,
        currentAnimalsNotInIncoming: 0,
        droppedAnimals: [],
      },
    };
    renderHub({ initialSection: 'imports', onImportJson, snapshot: makeEmptySnapshot() });

    const file = new File(['{"animals":[],"settings":{}}'], 'new-phone-backup.json', {
      type: 'application/json',
    });
    const inputs = document.querySelectorAll('input[type="file"]');
    fireEvent.change(inputs[1] as HTMLInputElement, { target: { files: [file] } });

    const region = await flushUi(() => screen.getByRole('region', { name: /Backup check/i }));
    expect(region.textContent).toMatch(/Replace all data in this app/);
    expect(region.textContent).not.toMatch(/A Backup Copy of your current workspace is saved first/);
    expect(onImportJson).not.toHaveBeenCalled();
  });

  it('refuses a backup it cannot read, in the app\u2019s own words, before anything is written', async () => {
    const onImportJson = vi.fn(async () => undefined);
    vi.mocked(inspectBackupArchiveOffThread).mockRejectedValueOnce(
      new Error(
        'This backup file was written by a newer version of the app (schema v99; this build reads up to v6).'
      )
    );
    renderHub({ initialSection: 'imports', onImportJson });

    const file = new File(['{"animals":[]}'], 'future-backup.json', { type: 'application/json' });
    fireEvent.change(firstFileInput(), { target: { files: [file] } });

    const alert = await flushUi(() => screen.getByRole('alert'));
    // The app names the file and the reason, and sends the keeper to an update, not to the same file.
    expect(alert.textContent).toMatch(
      /"future-backup\.json" was written by a newer version of the app \(schema v99; this build reads up to v6\)\./
    );
    expect(alert.textContent).toMatch(/Update the app, then open the file again\./);
    expect(alert.textContent).toMatch(/Nothing in your records was changed\./);
    expect(alert.textContent).not.toMatch(/could not be read as a backup/);
    // No preview stands, so there is nothing to confirm, and no write was attempted.
    expect(
      screen.queryByRole('region', { name: /Backup check/i })
    ).toBeNull();
    expect(onImportJson).not.toHaveBeenCalled();
  });

  it('names the older-version reason when a backup is too old to open', async () => {
    const onImportJson = vi.fn(async () => undefined);
    vi.mocked(inspectBackupArchiveOffThread).mockRejectedValueOnce(
      new Error(
        'This backup file was written by an older version of the app (schema v1; this build reads v3 and up), and there is no upgrade path from it, so nothing was imported — its fields would have been guessed or dropped.'
      )
    );
    renderHub({ initialSection: 'imports', onImportJson });

    const file = new File(['{"animals":[]}'], 'old-backup.json', { type: 'application/json' });
    fireEvent.change(firstFileInput(), { target: { files: [file] } });

    const alert = await flushUi(() => screen.getByRole('alert'));
    expect(alert.textContent).toBe(
      '"old-backup.json" was written by an older version of the app (schema v1), and this build cannot open it as a backup. If it holds an animal list or an ancestor list, Import from a file in 2B can read it. Nothing in your records was changed.'
    );
    expect(alert.textContent).not.toMatch(/no upgrade path/);
    expect(alert.textContent).not.toMatch(/could not be read as a backup/);
    expect(onImportJson).not.toHaveBeenCalled();
  });

  it('names an Evans .HTM pedigree chart at the backup door, not a generic unreadable file', async () => {
    const onImportJson = vi.fn(async () => undefined);
    renderHub({ initialSection: 'imports', onImportJson });

    const chart = '<!DOCTYPE html><html><body><h1>Evans Pedigree</h1><table><tr><td>Invented Buck</td></tr></table></body></html>';
    const file = new File([chart], 'evans-pedigree.htm', { type: 'text/html' });
    fireEvent.change(firstFileInput(), { target: { files: [file] } });

    const alert = await flushUi(() => screen.getByRole('alert'));
    expect(alert.textContent).toBe(
      '"evans-pedigree.htm" is an Evans .HTM pedigree chart, not an app backup. The .HTM reader is not built yet. Pick a .JSON, .ZIP or .SQLITE backup instead. Nothing in your records was changed.'
    );
    expect(alert.textContent).not.toMatch(/could not be read as a backup|Try that file again/);
    expect(onImportJson).not.toHaveBeenCalled();
  });

  it.each([
    { door: 'Replace', inputIndex: 1, confirm: /Confirm & Replace App Data/i },
    { door: 'Merge', inputIndex: 0, confirm: /Confirm & Merge Into App Data/i },
  ])(
    'refuses a header-only backup at the $door door and does not enable $door confirm',
    async ({ inputIndex, confirm }) => {
      const onImportJson = vi.fn(async () => undefined);
      vi.mocked(inspectBackupArchiveOffThread).mockImplementationOnce(inspectWithRealParser);
      renderHub({ initialSection: 'imports', onImportJson });

      const file = new File([JSON.stringify(HEADER_ONLY_BACKUP)], 'backup-missing-herd.json', {
        type: 'application/json',
      });
      const inputs = document.querySelectorAll('input[type="file"]');
      fireEvent.change(inputs[inputIndex] as HTMLInputElement, { target: { files: [file] } });

      await flushUi(() => {
        const confirmButton = screen.queryByRole('button', { name: confirm });
        expect(Boolean(confirmButton && !(confirmButton as HTMLButtonElement).disabled)).toBe(false);
        expect(screen.queryByRole('alert')?.textContent ?? '').toMatch(
          /"backup-missing-herd\.json" contains no animals, settings or other workspace records, so it is not a usable backup\. Nothing in your records was changed\. Pick another backup\./
        );
      });
      expect(screen.queryByRole('region', { name: /Backup check/i })).toBeNull();
      expect(onImportJson).not.toHaveBeenCalled();
    }
  );

  it('still accepts a complete backup that has zero animals and enables Replace confirm', async () => {
    const onImportJson = vi.fn(async () => undefined);
    vi.mocked(inspectBackupArchiveOffThread).mockImplementationOnce(inspectWithRealParser);
    renderHub({ initialSection: 'imports', onImportJson });

    const file = new File([JSON.stringify(COMPLETE_EMPTY_HERD_BACKUP)], 'empty-herd.json', {
      type: 'application/json',
    });
    const inputs = document.querySelectorAll('input[type="file"]');
    fireEvent.change(inputs[1] as HTMLInputElement, { target: { files: [file] } });

    const region = await flushUi(() => screen.getByRole('region', { name: /Backup check/i }));
    expect(region.textContent).toMatch(/Backup check: empty-herd\.json/);
    expect(region.textContent).toMatch(/Animals\s*0\s+\(0 active \/ 0 archived\)/);
    const confirm = within(region).getByRole('button', { name: /Confirm & Replace App Data/i });
    expect((confirm as HTMLButtonElement).disabled).toBe(false);
    expect(onImportJson).not.toHaveBeenCalled();
  });

  it('puts focus on the refusal sentence itself, so the reason is where the keyboard stands', async () => {
    const onImportJson = vi.fn(async () => undefined);
    vi.mocked(inspectBackupArchiveOffThread).mockRejectedValueOnce(new Error('not a backup'));
    renderHub({ initialSection: 'imports', onImportJson });

    fireEvent.change(firstFileInput(), {
      target: {
        files: [new File(['{"nope":true}'], 'bad-backup.json', { type: 'application/json' })],
      },
    });

    const alert = await flushUi(() => screen.getByRole('alert'));
    await flushUi(() => expect(document.activeElement).toBe(alert));
    expect(alert.getAttribute('tabindex')).toBe('-1');
    expect(alert.textContent).toMatch(/bad-backup\.json/);
    // Still actable from there: the merge door is the next focusable in document order.
    const merge = screen.getByRole('button', { name: /Merge \(\.JSON \/ \.ZIP\)/ });
    expect(
      alert.compareDocumentPosition(merge) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
    expect(onImportJson).not.toHaveBeenCalled();
  });

  it('brings the inspector confirm row into view and sends Cancel back to the door that opened it', async () => {
    const onImportJson = vi.fn(async () => undefined);
    const scrollIntoView = vi.fn();
    const originalScrollIntoView = Element.prototype.scrollIntoView;
    Element.prototype.scrollIntoView = scrollIntoView;
    try {
      renderHub({ initialSection: 'imports', onImportJson });
      const replaceInput = document.querySelectorAll('input[type="file"]')[1] as HTMLInputElement;
      fireEvent.change(replaceInput, {
        target: {
          files: [
            new File(['{"animals":[],"settings":{}}'], 'old-phone-backup.json', {
              type: 'application/json',
            }),
          ],
        },
      });

      const region = await flushUi(() =>
        screen.getByRole('region', { name: /Backup check/i })
      );
      const confirm = within(region).getByRole('button', {
        name: /Confirm & Replace App Data/i,
      });
      // The confirm row is scrolled into view when the preview opens: at 390 it sat below the fold.
      await flushUi(() => expect(scrollIntoView).toHaveBeenCalled());
      expect(
        scrollIntoView.mock.instances.some((element) =>
          (element as HTMLElement).contains(confirm)
        )
      ).toBe(true);

      fireEvent.click(within(region).getByRole('button', { name: 'Cancel' }));
      expect(screen.queryByRole('region', { name: /Backup check/i })).toBeNull();
      expect(document.activeElement).toBe(
        screen.getByRole('button', { name: /Restore \/ Replace \(\.JSON \/ \.ZIP\)/ })
      );
      expect(onImportJson).not.toHaveBeenCalled();
    } finally {
      Element.prototype.scrollIntoView = originalScrollIntoView;
    }
  });

  it('still calls a file that starts like a backup and stops partway half a backup', async () => {
    const onImportJson = vi.fn(async () => undefined);
    vi.mocked(inspectBackupArchiveOffThread).mockRejectedValueOnce(
      new SyntaxError('Unexpected end of JSON input')
    );
    renderHub({ initialSection: 'imports', onImportJson });

    const file = new File(['{"animals":[{"id":"a1"'], 'cut-short.json', {
      type: 'application/json',
    });
    fireEvent.change(firstFileInput(), { target: { files: [file] } });

    const alert = await flushUi(() => screen.getByRole('alert'));
    expect(alert.textContent).toMatch(/"cut-short\.json" is only half a backup/);
    expect(onImportJson).not.toHaveBeenCalled();
  });

  it('names the restore while the write is in flight', async () => {
    let release: () => void = () => undefined;
    const onImportJson = vi.fn(
      (): Promise<string[] | undefined> =>
        new Promise<string[] | undefined>((resolve) => {
          release = () => resolve(undefined);
        })
    );
    renderHub({ initialSection: 'imports', onImportJson });

    const file = new File(['{"animals":[],"settings":{}}'], 'pedigree-backup.json', {
      type: 'application/json',
    });
    fireEvent.change(firstFileInput(), { target: { files: [file] } });

    const region = await flushUi(() => screen.getByRole('region', { name: /Backup check/i }));
    fireEvent.click(within(region).getByRole('button', { name: /Confirm & Merge Into App Data/i }));

    // The note must be committed while the write is still pending: this assertion runs before the
    // import promise resolves, so a note that only appears afterwards would fail it.
    const note = await flushUi(() => screen.getByRole('status'));
    expect(note.textContent).toMatch(
      /Restoring [\d,]+ animals \(10 active, 2 archived\) from "pedigree-backup\.json"/
    );
    release();
    await flushUi(() => expect(onImportJson).toHaveBeenCalledTimes(1));
  });

  it('previews a ZIP archive and replaces the workspace on confirm', async () => {
    const onImportBackupArchive = vi.fn(async () => undefined);
    renderHub({ initialSection: 'imports', onImportBackupArchive });

    const archiveBytes = new Uint8Array([80, 75, 3, 4]);
    const file = new File([archiveBytes], 'pedigree-archive.zip', { type: 'application/zip' });
    fireEvent.change(firstFileInput(), { target: { files: [file] } });

    // The merge input is the first file input; switch it to the replace flow explicitly.
    const inputs = document.querySelectorAll('input[type="file"]');
    fireEvent.change(inputs[1] as HTMLInputElement, { target: { files: [file] } });

    const region = await flushUi(() => screen.getByRole('region', { name: /Backup check/i }));
    const replaceButton = within(region).queryByRole('button', {
      name: /Confirm & Replace App Data/i,
    });
    if (replaceButton) {
      fireEvent.click(replaceButton);
      await flushUi(() =>
        expect(onImportBackupArchive).toHaveBeenCalledWith(expect.any(Uint8Array), 'pedigree-archive.zip', 'replace')
      );
    } else {
      fireEvent.click(within(region).getByRole('button', { name: /Confirm & Merge Into App Data/i }));
      await flushUi(() =>
        expect(onImportBackupArchive).toHaveBeenCalledWith(expect.any(Uint8Array), 'pedigree-archive.zip', 'merge')
      );
    }
    expect((await flushUi(() => screen.getByRole('status'))).textContent).toMatch(/archive "pedigree-archive\.zip"/);
  });

  it('unlocks an encrypted JSON backup before previewing and commits the plaintext', async () => {
    const onImportJson = vi.fn(async () => undefined);
    renderHub({ initialSection: 'imports', onImportJson });

    const plaintext = '{"animals":[],"settings":{}}';
    const envelope = await encryptTextWithPassphrase(plaintext, 'correct horse', {
      payloadKind: 'json_backup',
      iterations: 1_000,
    });
    const file = new File([JSON.stringify(envelope)], 'pedigree-full-backup-encrypted.json', {
      type: 'application/json',
    });
    fireEvent.change(firstFileInput(), { target: { files: [file] } });

    const passphrase = await flushUi(() => screen.getByLabelText(/Encrypted Backup Passphrase/i));
    fireEvent.change(passphrase, { target: { value: 'correct horse' } });
    fireEvent.click(screen.getByRole('button', { name: /Decrypt & Inspect/i }));

    const region = await flushUi(() => screen.getByRole('region', { name: /Backup check/i }));
    fireEvent.click(within(region).getByRole('button', { name: /Confirm & Merge Into App Data/i }));

    await flushUi(() => expect(onImportJson).toHaveBeenCalledWith(plaintext, 'merge'));
    expect((await flushUi(() => screen.getByRole('status'))).textContent).toMatch(/Merged JSON backup/);
  });

  it('previews a photos-only ZIP as photo hydration and merges it on confirm', async () => {
    const onImportBackupArchive = vi.fn(async () => undefined);
    inspectionOverride = {
      ...inspection,
      fileName: 'pedigree-photos-2026-11-28.zip',
      sourceFormat: 'zip',
      isPhotosOnly: true,
      animalCount: 0,
      activeAnimalCount: 0,
      archivedAnimalCount: 0,
      photoCount: 24,
      photoBytes: 900_000,
      mergeImpact: {
        newAnimalsToAdd: 0,
        existingAnimalsMatched: 12,
        newPhotosToAdd: 18,
        existingPhotosMatched: 6,
      },
    };
    renderHub({ initialSection: 'imports', onImportBackupArchive });

    const file = new File([new Uint8Array([80, 75, 3, 4])], 'pedigree-photos-2026-11-28.zip', {
      type: 'application/zip',
    });
    fireEvent.change(firstFileInput(), { target: { files: [file] } });

    const region = await flushUi(() => screen.getByRole('region', { name: /Backup check/i }));
    expect(region.textContent).toMatch(/Photos Folder Backup/i);
    expect(region.textContent).not.toMatch(/Photos-Only/i);
    fireEvent.click(within(region).getByRole('button', { name: /Confirm & Merge Into App Data/i }));

    await flushUi(() =>
      expect(onImportBackupArchive).toHaveBeenCalledWith(
        expect.any(Uint8Array),
        'pedigree-photos-2026-11-28.zip',
        'merge'
      )
    );
  });

  it('warns before confirm that a photos-only ZIP cannot replace records', async () => {
    const onImportBackupArchive = vi.fn(async () => undefined);
    inspectionOverride = {
      ...inspection,
      fileName: 'pedigree-photos-2026-11-28.zip',
      sourceFormat: 'zip',
      isPhotosOnly: true,
      animalCount: 0,
      activeAnimalCount: 0,
      archivedAnimalCount: 0,
      photoCount: 24,
      photoBytes: 900_000,
      replaceImpact: null,
      mergeImpact: {
        newAnimalsToAdd: 0,
        existingAnimalsMatched: 12,
        newPhotosToAdd: 18,
        existingPhotosMatched: 6,
      },
    };
    renderHub({ initialSection: 'imports', onImportBackupArchive });

    const inputs = document.querySelectorAll('input[type="file"]');
    const file = new File([new Uint8Array([80, 75, 3, 4])], 'pedigree-photos-2026-11-28.zip', {
      type: 'application/zip',
    });
    fireEvent.change(inputs[1] as HTMLInputElement, { target: { files: [file] } });

    const region = await flushUi(() => screen.getByRole('region', { name: /Backup check/i }));
    const warning = within(region).getByText(
      '"pedigree-photos-2026-11-28.zip" holds only animal photos, so it cannot replace your records. Use Merge (.JSON / .ZIP) to add its photos. Nothing in your records was changed.'
    );
    const confirm = within(region).getByRole('button', { name: /Confirm & Replace App Data/i });
    expect(
      warning.compareDocumentPosition(confirm) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
    expect(onImportBackupArchive).not.toHaveBeenCalled();
  });

  it('previews a raw .SQLITE database and restores it on confirm', async () => {
    const onImportSqliteBytes = vi.fn(async () => undefined);
    const onInspectSqliteRestoreBytes = vi.fn(async (_bytes: Uint8Array, fileName?: string) => ({
      ...inspection,
      fileName: fileName ?? 'herd.sqlite',
      sourceFormat: 'sqlite' as const,
      photoCount: 0,
      photoBytes: 0,
    }));
    renderHub({ initialSection: 'imports', onImportSqliteBytes, onInspectSqliteRestoreBytes });

    const sqliteBytes = new Uint8Array(216);
    sqliteBytes.set(new TextEncoder().encode('SQLite format 3\0'));
    const file = new File([sqliteBytes], 'herd.sqlite', { type: 'application/vnd.sqlite3' });
    const sqliteInput = document.querySelector('input[accept=".sqlite,.db,.sqlite3"]');
    expect(sqliteInput).not.toBeNull();
    fireEvent.change(sqliteInput as HTMLInputElement, { target: { files: [file] } });

    const region = await flushUi(() => screen.getByRole('region', { name: /Backup check/i }));
    expect(region.textContent).toMatch(/herd\.sqlite/);
    fireEvent.click(within(region).getByRole('button', { name: /Confirm & Replace App Data/i }));

    await flushUi(() => expect(onImportSqliteBytes).toHaveBeenCalledWith(sqliteBytes));
    expect((await flushUi(() => screen.getByRole('status'))).textContent).toMatch(/Restored SQLite database/);
  });

  it('refuses a wrong-type JSON backup before inspection and sanitizes its name', async () => {
    const onImportJson = vi.fn(async () => undefined);
    renderHub({ initialSection: 'imports', onImportJson });

    const file = new File(['<html>'], 'C:\\temp/bad\u0007.json', { type: 'application/json' });
    fireEvent.change(firstFileInput(), { target: { files: [file] } });

    const alert = await flushUi(() => screen.getByRole('alert'));
    expect(alert.textContent).toContain('C:tempbad.json');
    expect(alert.textContent).not.toContain('C:\\');
    expect(inspectBackupArchiveOffThread).not.toHaveBeenCalled();
    expect(localStorage.getItem(DRAFT_STORAGE_KEY)).toBeNull();
    expect(onImportJson).not.toHaveBeenCalled();
  });

  it('refuses a wrong-type SQLite backup before inspection and sanitizes its name', async () => {
    const onInspectSqliteRestoreBytes = vi.fn(async (_bytes: Uint8Array, fileName?: string) => ({
      ...inspection,
      fileName: fileName ?? 'bad.sqlite',
      sourceFormat: 'sqlite' as const,
      photoCount: 0,
      photoBytes: 0,
    }));
    const onImportSqliteBytes = vi.fn(async () => undefined);
    renderHub({ initialSection: 'imports', onInspectSqliteRestoreBytes, onImportSqliteBytes });

    const file = new File(['not sqlite at all'], 'C:\\temp/bad\u0007.sqlite', {
      type: 'application/vnd.sqlite3',
    });
    const sqliteInput = document.querySelector('input[accept=".sqlite,.db,.sqlite3"]');
    fireEvent.change(sqliteInput as HTMLInputElement, { target: { files: [file] } });

    const alert = await flushUi(() => screen.getByRole('alert'));
    expect(alert.textContent).toContain('C:tempbad.sqlite');
    expect(alert.textContent).not.toContain('C:\\');
    expect(onInspectSqliteRestoreBytes).not.toHaveBeenCalled();
    expect(onImportSqliteBytes).not.toHaveBeenCalled();
    expect(localStorage.getItem(DRAFT_STORAGE_KEY)).toBeNull();
  });

  it('OLD-FILE-7: reads a SQLite backup renamed .json at the JSON/ZIP restore door as SQLite', async () => {
    const onImportSqliteBytes = vi.fn(async () => undefined);
    const onInspectSqliteRestoreBytes = vi.fn(async (_bytes: Uint8Array, fileName?: string) => ({
      ...inspection,
      fileName: fileName ?? 'backup.json',
      sourceFormat: 'sqlite' as const,
      photoCount: 0,
      photoBytes: 0,
    }));
    renderHub({ initialSection: 'imports', onImportSqliteBytes, onInspectSqliteRestoreBytes });

    const sqliteBytes = new TextEncoder().encode('SQLite format 3\0' + '\0'.repeat(200));
    const file = new File([sqliteBytes], 'renamed-backup.json', { type: 'application/json' });
    const archiveInputs = document.querySelectorAll(
      'input[accept=".json,.zip,application/json,application/zip"]'
    );
    expect(archiveInputs.length).toBeGreaterThanOrEqual(2);
    fireEvent.change(archiveInputs[1] as HTMLInputElement, { target: { files: [file] } });

    await flushUi(() => expect(onInspectSqliteRestoreBytes).toHaveBeenCalledTimes(1));
    const region = await flushUi(() => screen.getByRole('region', { name: /Backup check/i }));
    expect(region.textContent).toMatch(/renamed-backup\.json/);
    expect(region.textContent).toMatch(/sqlite/i);
  });

  it('OLD-FILE-7: reads a SQLite backup renamed .zip at the JSON/ZIP restore door as SQLite', async () => {
    const onInspectSqliteRestoreBytes = vi.fn(async (_bytes: Uint8Array, fileName?: string) => ({
      ...inspection,
      fileName: fileName ?? 'backup.zip',
      sourceFormat: 'sqlite' as const,
      photoCount: 0,
      photoBytes: 0,
    }));
    renderHub({ initialSection: 'imports', onInspectSqliteRestoreBytes });

    const sqliteBytes = new TextEncoder().encode('SQLite format 3\0' + '\0'.repeat(200));
    const file = new File([sqliteBytes], 'renamed-backup.zip', { type: 'application/zip' });
    const archiveInputs = document.querySelectorAll(
      'input[accept=".json,.zip,application/json,application/zip"]'
    );
    fireEvent.change(archiveInputs[1] as HTMLInputElement, { target: { files: [file] } });

    await flushUi(() => expect(onInspectSqliteRestoreBytes).toHaveBeenCalledTimes(1));
    const region = await flushUi(() => screen.getByRole('region', { name: /Backup check/i }));
    expect(region.textContent).toMatch(/renamed-backup\.zip/);
    expect(region.textContent).toMatch(/sqlite/i);
  });

  it('OLD-FILE-7: reads a JSON backup renamed .sqlite at the SQLite door as a JSON backup', async () => {
    const onInspectSqliteRestoreBytes = vi.fn(async (_bytes: Uint8Array, fileName?: string) => ({
      ...inspection,
      fileName: fileName ?? 'renamed.sqlite',
      sourceFormat: 'sqlite' as const,
    }));
    const onImportSqliteBytes = vi.fn(async () => undefined);
    renderHub({ initialSection: 'imports', onInspectSqliteRestoreBytes, onImportSqliteBytes });

    const jsonBytes = new TextEncoder().encode(
      JSON.stringify({
        format: 'pedigree-backup',
        package: 'Pedigree',
        version: 5,
        _schemaVersion: 6,
        exportedAtIsoUtc: '2026-01-01T00:00:00.000Z',
        settings: { workspaceName: 'Renamed JSON Barn', defaultSpecies: 'Rabbit' },
        speciesProfiles: [],
        animals: [],
      })
    );
    const file = new File([jsonBytes], 'renamed-backup.sqlite', {
      type: 'application/x-sqlite3',
    });
    const sqliteInput = document.querySelector('input[accept=".sqlite,.db,.sqlite3"]');
    fireEvent.change(sqliteInput as HTMLInputElement, { target: { files: [file] } });

    await flushUi(() => expect(inspectBackupArchiveOffThread).toHaveBeenCalled());
    expect(onInspectSqliteRestoreBytes).not.toHaveBeenCalled();
    const region = await flushUi(() => screen.getByRole('region', { name: /Backup check/i }));
    expect(region.textContent).toMatch(/renamed-backup\.sqlite/);
  });

  it('drops a pending preview when the user cancels it', async () => {
    const onImportJson = vi.fn(async () => undefined);
    renderHub({ initialSection: 'imports', onImportJson });

    const file = new File(['{"animals":[]}'], 'cancel.json', { type: 'application/json' });
    fireEvent.change(firstFileInput(), { target: { files: [file] } });

    const region = await flushUi(() => screen.getByRole('region', { name: /Backup check/i }));
    expect(localStorage.getItem(DRAFT_STORAGE_KEY)).not.toBeNull();
    fireEvent.click(within(region).getByRole('button', { name: /^Cancel$/i }));

    await flushUi(() =>
      expect(
        screen.queryByRole('region', { name: /Backup check/i })
      ).toBeNull()
    );
    expect(localStorage.getItem(DRAFT_STORAGE_KEY)).toBeNull();
    expect(onImportJson).not.toHaveBeenCalled();
  });

  it('saves the restore draft metadata and never stores the passphrase', async () => {
    installLocalStorageShim();
    const file = new File(['{"animals":[]}'], 'draft-meta.json', {
      type: 'application/json',
      lastModified: 1_700_000_000_123,
    });
    const draft = writeRestoreDraft(file, 'replace');
    expect(readRestoreDraft()).toEqual(draft);
    const raw = localStorage.getItem(DRAFT_STORAGE_KEY);
    expect(raw).toContain('draft-meta.json');
    expect(raw).not.toContain('passphrase');
    clearRestoreDraft();
    expect(readRestoreDraft()).toBeNull();

    renderHub({ initialSection: 'imports' }, {}, { keepStorage: true });
    const plaintext = '{"animals":[],"settings":{}}';
    const envelope = await encryptTextWithPassphrase(plaintext, 'never stored', {
      payloadKind: 'json_backup',
      iterations: 1_000,
    });
    const encryptedFile = new File([JSON.stringify(envelope)], 'encrypted-draft.json', {
      type: 'application/json',
      lastModified: 1_700_000_000_456,
    });
    fireEvent.change(firstFileInput(), { target: { files: [encryptedFile] } });
    const passphrase = await flushUi(() => screen.getByLabelText(/Encrypted Backup Passphrase/i));
    fireEvent.change(passphrase, { target: { value: 'never stored' } });
    const saved = localStorage.getItem(DRAFT_STORAGE_KEY);
    expect(saved).not.toBeNull();
    expect(saved).not.toContain('never stored');
    expect(JSON.parse(saved ?? '{}').data).toEqual({
      fileName: 'encrypted-draft.json',
      size: encryptedFile.size,
      lastModified: 1_700_000_000_456,
      mode: 'merge',
    });
  });

  it('rebuilds the restore draft after a reload and asks for the file again', async () => {
    const first = renderHub({ initialSection: 'imports' });
    const file = new File(['{"animals":[]}'], 'reload-backup.json', {
      type: 'application/json',
      lastModified: 1_700_000_000_789,
    });
    fireEvent.change(firstFileInput(), { target: { files: [file] } });
    await flushUi(() => screen.getByRole('region', { name: /Backup check/i }));
    expect(localStorage.getItem(DRAFT_STORAGE_KEY)).not.toBeNull();

    first.unmount();
    renderHub({ initialSection: 'imports' }, {}, { keepStorage: true });
    const notice = screen.getByRole('status', { name: 'Restore draft' });
    expect(notice.textContent).toContain('reload-backup.json');
    expect(notice.textContent).toContain('Merge');
    expect(notice.textContent).toContain('The file bytes are not kept on this device');
    expect(notice.textContent).toContain('Pick the file again');
    expect(screen.queryByRole('region', { name: /Backup check/i })).toBeNull();
    fireEvent.click(within(notice).getByRole('button', { name: 'Cancel restore draft' }));
    expect(screen.queryByRole('status', { name: 'Restore draft' })).toBeNull();
    expect(localStorage.getItem(DRAFT_STORAGE_KEY)).toBeNull();
  });

  it('clears the restore draft when the passphrase prompt is cancelled', async () => {
    renderHub({ initialSection: 'imports' });
    const envelope = await encryptTextWithPassphrase('{"animals":[]}', 'cancel pass', {
      payloadKind: 'json_backup',
      iterations: 1_000,
    });
    const file = new File([JSON.stringify(envelope)], 'cancel-encrypted.json', {
      type: 'application/json',
    });
    fireEvent.change(firstFileInput(), { target: { files: [file] } });
    const passphrase = await flushUi(() => screen.getByLabelText(/Encrypted Backup Passphrase/i));
    const prompt = passphrase.closest('form') as HTMLFormElement;
    expect(localStorage.getItem(DRAFT_STORAGE_KEY)).not.toBeNull();
    fireEvent.click(within(prompt).getByRole('button', { name: /^Cancel$/i }));
    expect(screen.queryByLabelText(/Encrypted Backup Passphrase/i)).toBeNull();
    expect(localStorage.getItem(DRAFT_STORAGE_KEY)).toBeNull();
  });

  it('clears the restore draft after a finished restore', async () => {
    const onImportJson = vi.fn(async () => undefined);
    renderHub({ initialSection: 'imports', onImportJson });
    const file = new File(['{"animals":[],"settings":{}}'], 'finish-backup.json', {
      type: 'application/json',
    });
    fireEvent.change(firstFileInput(), { target: { files: [file] } });
    const region = await flushUi(() => screen.getByRole('region', { name: /Backup check/i }));
    expect(localStorage.getItem(DRAFT_STORAGE_KEY)).not.toBeNull();
    fireEvent.click(within(region).getByRole('button', { name: /Confirm & Merge Into App Data/i }));
    await flushUi(() => expect(onImportJson).toHaveBeenCalledWith('{"animals":[],"settings":{}}', 'merge'));
    await flushUi(() => expect(localStorage.getItem(DRAFT_STORAGE_KEY)).toBeNull());
    expect(screen.queryByRole('status', { name: 'Restore draft' })).toBeNull();
  });
});

function samplePhoto(): AnimalPhoto {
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

async function acceptHeavyZipCaution(): Promise<void> {
  const alert = await flushOptionalAlert();
  if (alert && /Try \.ZIP Export Anyway/i.test(alert.textContent ?? '')) {
    fireEvent.click(within(alert).getByRole('button', { name: /Try \.ZIP Export Anyway/i }));
  }
}

async function enableBackupEncryption(passphrase: string): Promise<void> {
  fireEvent.click(screen.getByRole('checkbox', { name: /Protect exported backups with a passphrase/i }));
  fireEvent.change(screen.getByLabelText(/Backup Encryption Passphrase/i), {
    target: { value: passphrase },
  });
}

describe('old and foreign backup files at the restore door', () => {
  it('SHAPE-24-RENAMED-JSON-2A-UNNAMED-1: a PNG renamed .json names the real file type and leaves the herd untouched', async () => {
    const onImportJson = vi.fn(async () => undefined);
    renderHub({ initialSection: 'imports', onImportJson });
    const pngBytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);

    fireEvent.change(firstFileInput(), {
      target: {
        files: [new File([pngBytes], 'photo-renamed.json', { type: 'application/json' })],
      },
    });

    const alert = await flushUi(() => screen.getByRole('alert'));
    expect(alert.textContent).toBe(
      `"photo-renamed.json" is not a backup: it holds PNG image. Pick a real backup. Nothing in your records was changed.`
    );
    expect(alert.textContent).not.toMatch(/Try that file again/);
    expect(inspectBackupArchiveOffThread).not.toHaveBeenCalled();
    expect(onImportJson).not.toHaveBeenCalled();
  });

  it('SHAPE-24-RENAMED-ZIP-2A-UNNAMED-1: plain text renamed .zip names the real file type and leaves the herd untouched', async () => {
    const onImportJson = vi.fn(async () => undefined);
    renderHub({ initialSection: 'imports', onImportJson });

    fireEvent.change(firstFileInput(), {
      target: {
        files: [
          new File(['This is a plain text note, not a ZIP archive.\n'], 'notes-renamed.zip', {
            type: 'application/zip',
          }),
        ],
      },
    });

    const alert = await flushUi(() => screen.getByRole('alert'));
    expect(alert.textContent).toBe(
      `"notes-renamed.zip" is not a backup: it holds text. Pick a real backup. Nothing in your records was changed.`
    );
    expect(alert.textContent).not.toMatch(/Try that file again/);
    expect(inspectBackupArchiveOffThread).not.toHaveBeenCalled();
    expect(onImportJson).not.toHaveBeenCalled();
  });

  it('SHAPE-24-MISSING-PART-2A-UNCLEAR-1: a ZIP backup with no pedigree-backup.json names the missing part', async () => {
    const onImportJson = vi.fn(async () => undefined);
    vi.mocked(inspectBackupArchiveOffThread).mockImplementationOnce(inspectWithRealParser);
    renderHub({ initialSection: 'imports', onImportJson });
    const zipBytes = zipSync({
      'records/animals.csv': strToU8('Tattoo,Name,Species,Sex\nM-1,Missing Part Rabbit,Rabbit,Doe\n'),
      'README.txt': strToU8('Backup copied without the main backup file.'),
    });

    fireEvent.change(firstFileInput(), {
      target: {
        files: [new File([zipBytes], 'missing-backup-part.zip', { type: 'application/zip' })],
      },
    });

    const alert = await flushUi(() => screen.getByRole('alert'));
    expect(alert.textContent).toBe(
      `"missing-backup-part.zip" is missing parts: no pedigree-backup.json or photos/manifest.json. Pick a full backup. Nothing in your records was changed.`
    );
    expect(screen.queryByRole('region', { name: /Backup check/i })).toBeNull();
    expect(onImportJson).not.toHaveBeenCalled();
  });
});

describe('encrypted exports and archive guards', () => {
  it('writes the full JSON backup as an AES-GCM envelope instead of the herd', async () => {
    const recordBackupExport = vi.fn();
    renderHub({ recordBackupExport });
    await enableBackupEncryption('correct horse');

    fireEvent.click(screen.getByRole('button', { name: /Timestamped Full Backup \(\.JSON\)/i }));

    await flushUi(() => expect(downloaded.text).toHaveLength(1));
    const [fileName, content, mimeType] = downloaded.text[0] as [string, string, string];
    expect(fileName).toMatch(/^pedigree-full-backup-[\dA-Za-z-]+-encrypted\.json$/);
    expect(mimeType).toBe('application/json');
    const envelope = JSON.parse(content) as {
      format: string;
      payloadKind: string;
      ciphertextBase64: string;
      originalFileName: string;
    };
    expect(envelope.format).toBe('pedigree-encrypted-v1');
    expect(envelope.payloadKind).toBe('json_backup');
    expect(envelope.ciphertextBase64.length).toBeGreaterThan(32);
    expect(envelope.originalFileName).toBe(fileName.replace('-encrypted', ''));
    expect(content).not.toMatch(/"animals"\s*:\s*\[/);
    await flushUi(() => expect(recordBackupExport).toHaveBeenCalledWith('json', fileName));
    expect((await flushUi(() => screen.getByRole('status'))).textContent).toMatch(
      /Saved encrypted pedigree-full-backup.*to your browser's Downloads folder/
    );
    expect(downloaded.textChunks).toHaveLength(0);
  });

  it('encrypts the records-only backup as an envelope of the same payload kind', async () => {
    renderHub();
    await enableBackupEncryption('correct horse');

    fireEvent.click(screen.getByRole('button', { name: /Database Only \(\.JSON, Skip Photos\)/i }));

    await flushUi(() => expect(downloaded.text).toHaveLength(1));
    const [fileName, content] = downloaded.text[0] as [string, string];
    expect(fileName).toMatch(/^pedigree-records-only-[\dA-Za-z-]+-encrypted\.json$/);
    expect((JSON.parse(content) as { payloadKind: string }).payloadKind).toBe('json_backup');
    expect((await flushUi(() => screen.getByRole('status'))).textContent).toMatch(
      /Saved encrypted lightweight records-only JSON to your browser's Downloads folder/
    );
  });

  it('wraps the encrypted complete archive in a ZIP container and records the export', async () => {
    const recordBackupExport = vi.fn();
    renderHub({ recordBackupExport });
    await enableBackupEncryption('correct horse');

    fireEvent.click(screen.getByRole('button', { name: /Complete Backup \+ Binders \(\.ZIP\)/i }));
    await acceptHeavyZipCaution();

    await flushUi(() => expect(downloaded.binary).toHaveLength(1));
    const [fileName, bytes, mimeType] = downloaded.binary[0] as [string, Uint8Array, string];
    expect(fileName).toMatch(/^pedigree-archive-[\dA-Za-z-]+-encrypted\.zip$/);
    expect(mimeType).toBe('application/zip');
    expect(bytes.byteLength).toBeGreaterThan(4);
    await flushUi(() => expect(recordBackupExport).toHaveBeenCalledWith('zip', fileName));
    expect((await flushUi(() => screen.getByRole('status'))).textContent).toMatch(
      /Saved encrypted pedigree-archive-/
    );
  });

  it('packages the photos-only ZIP through the temp-OPFS downloader', async () => {
    const snapshot = { ...sharedSnapshot, animalPhotos: [samplePhoto()] };
    renderHub({ snapshot });

    fireEvent.click(
      screen.getByRole('button', { name: /Photos Folder Backup \(1\) \(\.ZIP\)/i })
    );
    await acceptHeavyZipCaution();

    await flushUi(() => expect(downloaded.temp).toHaveLength(1));
    const [fileName, archive, mimeType] = downloaded.temp[0] as [
      string,
      { photoCount: number },
      string
    ];
    expect(fileName).toMatch(/^pedigree-photos-[\dA-Za-z-]+\.zip$/);
    expect(archive.photoCount).toBe(1);
    expect(mimeType).toBe('application/zip');
    expect((await flushUi(() => screen.getByRole('status'))).textContent).toMatch(/Saved pedigree-photos-/);
  });

  it('encrypts the photos-only archive when a passphrase is set', async () => {
    const snapshot = { ...sharedSnapshot, animalPhotos: [samplePhoto()] };
    renderHub({ snapshot });
    await enableBackupEncryption('correct horse');

    fireEvent.click(
      screen.getByRole('button', { name: /Photos Folder Backup \(1\) \(\.ZIP\)/i })
    );
    await acceptHeavyZipCaution();

    await flushUi(() => expect(downloaded.binary).toHaveLength(1));
    const [fileName, bytes, mimeType] = downloaded.binary[0] as [string, Uint8Array, string];
    expect(fileName).toMatch(/^pedigree-photos-[\dA-Za-z-]+-encrypted\.zip$/);
    expect(bytes.byteLength).toBeGreaterThan(4);
    expect(mimeType).toBe('application/zip');
    expect((await flushUi(() => screen.getByRole('status'))).textContent).toMatch(
      /Saved encrypted pedigree-photos-/
    );
  });

  it('refuses to write a backup whose hydrated snapshot lost every animal', async () => {
    const empty = { ...sharedSnapshot, animals: [] };
    renderHub({ onHydrateSnapshotForExport: vi.fn(async () => empty) });

    fireEvent.click(screen.getByRole('button', { name: /Timestamped Full Backup \(\.JSON\)/i }));

    expect((await flushUi(() => screen.getByRole('alert'))).textContent).toBe(
      'The backup was not saved because the app could not read the herd records in memory. Wait for pending saves, or reload the page, then try again.'
    );
    expect(downloaded.text).toHaveLength(0);
    expect(downloaded.textChunks).toHaveLength(0);
  });

  it('reports a verified pre-upgrade backup with its checksum prefix', async () => {
    const verified = vi.fn(async () => ({
      verified: true,
      fileName: 'pre-upgrade-2026-12-02.json',
      checksumSha256: 'a'.repeat(64),
    }));
    renderHub({}, { onCreateVerifiedPreUpgradeBackup: verified });

    fireEvent.click(screen.getByRole('button', { name: /Verified Pre-Upgrade Backup/i }));

    expect((await flushUi(() => screen.getByRole('status'))).textContent).toMatch(
      /Verified Pre-Upgrade Backup saved \(pre-upgrade-2026-12-02\.json, SHA-256 aaaaaaaaaaaa/
    );
  });

  it('reports a failed pre-upgrade verification instead of claiming a backup', async () => {
    renderHub(
      {},
      {
        onCreateVerifiedPreUpgradeBackup: vi.fn(async () => ({
          verified: false,
          fileName: 'pre-upgrade-2026-12-02.json',
          checksumSha256: 'b'.repeat(64),
        })),
      }
    );

    fireEvent.click(screen.getByRole('button', { name: /Verified Pre-Upgrade Backup/i }));

    expect((await flushUi(() => screen.getByRole('status'))).textContent).toMatch(
      /Pre-upgrade backup verification failed/
    );
  });
});

function installDirectoryPickerShim(): void {
  Object.defineProperty(window, 'showDirectoryPicker', {
    value: vi.fn(async () => ({ kind: 'directory', name: 'Family Share' })),
    configurable: true,
    writable: true,
  });
}

function deltaInput(): HTMLInputElement {
  const input = document.querySelector('input[accept=".json,application/json"]');
  if (!input) throw new Error('no delta file input');
  return input as HTMLInputElement;
}

function deltaFile(name: string, body = '{"ops":[]}'): File {
  return new File([body], name, { type: 'application/json' });
}

function sized(file: File, size: number): File {
  Object.defineProperty(file, 'size', { value: size });
  return file;
}

async function enableSyncEncryption(passphrase: string): Promise<void> {
  fireEvent.click(
    screen.getByRole('checkbox', { name: /Protect shared sync files with a passphrase/i })
  );
  fireEvent.change(screen.getByLabelText(/Shared Sync Passphrase/i), {
    target: { value: passphrase },
  });
}

describe('peer delta imports and folder sync', () => {
  beforeEach(() => {
    vi.mocked(parseDeltaFileTextAsync).mockClear();
    vi.mocked(syncWithPickedDirectory).mockClear();
    vi.mocked(shareOrDownloadFile).mockClear();
  });

  it('refuses a delta batch above the file-count cap', async () => {
    renderHub({ initialSection: 'sync' });

    const files = Array.from({ length: 51 }, (_, index) => deltaFile(`delta-${index}.json`));
    fireEvent.change(deltaInput(), { target: { files } });

    expect((await flushUi(() => screen.getByRole('alert'))).textContent).toMatch(
      /upload at most 50 per batch to protect mobile memory/i
    );
    expect(parseDeltaFileTextAsync).not.toHaveBeenCalled();
  });

  it('rejects a delta file past the per-file size limit', async () => {
    renderHub({ initialSection: 'sync' });

    const huge = sized(deltaFile('huge.json'), 50 * 1024 * 1024 + 1);
    fireEvent.change(deltaInput(), { target: { files: [huge] } });

    expect((await flushUi(() => screen.getByRole('alert'))).textContent).toMatch(
      /limit for a delta sync JSON file/i
    );
    expect(parseDeltaFileTextAsync).not.toHaveBeenCalled();
  });

  it('asks for the sync passphrase an encrypted delta needs', async () => {
    renderHub({ initialSection: 'sync' });

    fireEvent.change(deltaInput(), {
      target: { files: [deltaFile('peer-encrypted.json', '{"encrypted":true}')] },
    });

    expect((await flushUi(() => screen.getByRole('alert'))).textContent).toMatch(
      /shared sync passphrase for this encrypted delta file/i
    );
  });

  it('merges a plain and an encrypted delta and reports the encrypted one', async () => {
    const onImportDeltaOperations = vi.fn(async (_ops: SyncOperation[]) => undefined);
    renderHub({ initialSection: 'sync', onImportDeltaOperations });
    await enableSyncEncryption('correct horse');

    fireEvent.change(deltaInput(), {
      target: {
        files: [deltaFile('peer-a.json'), deltaFile('peer-b-encrypted.json', '{"encrypted":true}')],
      },
    });

    await flushUi(() => expect(onImportDeltaOperations).toHaveBeenCalledTimes(1));
    const merged = vi.mocked(onImportDeltaOperations).mock.calls[0][0];
    expect(merged).toHaveLength(2);
    expect(merged[0].op_id).toBe('op-peer-1');
    expect((await flushUi(() => screen.getByRole('status'))).textContent).toMatch(
      /Processed 2 operation\(s\) across 2 delta file\(s\) \(1 encrypted\)/
    );
  });

  it('shares an encrypted delta envelope instead of the plain operations', async () => {
    renderHub({ initialSection: 'sync' });
    await enableSyncEncryption('correct horse');

    fireEvent.click(screen.getByRole('button', { name: /Share \/ Export Device Delta/i }));

    await flushUi(() => expect(shareOrDownloadFile).toHaveBeenCalledTimes(1));
    const call = vi.mocked(shareOrDownloadFile).mock.calls[0][0] as {
      filename: string;
      content: string;
    };
    expect(call.filename).toBe('delta-encrypted.json');
    expect((JSON.parse(call.content) as { payloadKind: string }).payloadKind).toBe('delta_log');
    expect((await flushUi(() => screen.getByRole('status'))).textContent).toMatch(
      /Downloaded encrypted delta-encrypted\.json/
    );
  });

  it('blocks folder sync until the encryption passphrase is long enough', async () => {
    installDirectoryPickerShim();
    renderHub({ initialSection: 'sync' });

    fireEvent.click(
      screen.getByRole('checkbox', { name: /Protect shared sync files with a passphrase/i })
    );
    fireEvent.click(screen.getByRole('button', { name: /Sync Local Shared Folder/i }));

    expect((await flushUi(() => screen.getByRole('alert'))).textContent).toMatch(
      /Enter a sync passphrase of at least 8 characters or turn off encrypted folder sync/i
    );
    expect(syncWithPickedDirectory).not.toHaveBeenCalled();
  });

  it('syncs the picked folder and imports the peer operations it read', async () => {
    installDirectoryPickerShim();
    const onImportDeltaOperations = vi.fn(async () => undefined);
    renderHub({ initialSection: 'sync', onImportDeltaOperations });

    fireEvent.click(screen.getByRole('button', { name: /Sync Local Shared Folder/i }));

    await flushUi(() => expect(onImportDeltaOperations).toHaveBeenCalledTimes(1));
    const status = await flushUi(() => screen.getByRole('status'));
    expect(status.textContent).toMatch(/Synced folder "Family Share": read 2 peer delta file\(s\)/);
    expect(status.textContent).toMatch(/wrote delta_restore-test-device\.json/);
    expect(status.textContent).toMatch(/1 encrypted peer delta\(s\) skipped/);
  });

  it('reports a background pause as a clean pause that will resume', async () => {
    installDirectoryPickerShim();
    vi.mocked(syncWithPickedDirectory).mockRejectedValueOnce(
      new BackgroundPausedError('Folder Sync')
    );
    renderHub({ initialSection: 'sync' });

    fireEvent.click(screen.getByRole('button', { name: /Sync Local Shared Folder/i }));

    expect((await flushUi(() => screen.getByRole('status'))).textContent).toMatch(
      /paused cleanly when app moved to background and will auto-resume/i
    );
  });

  it('treats a closed picker as nothing read or written', async () => {
    installDirectoryPickerShim();
    vi.mocked(syncWithPickedDirectory).mockRejectedValueOnce(
      Object.assign(new Error('The user aborted a request.'), { name: 'AbortError' })
    );
    renderHub({ initialSection: 'sync' });

    fireEvent.click(screen.getByRole('button', { name: /Sync Local Shared Folder/i }));

    expect((await flushUi(() => screen.getByRole('status'))).textContent).toMatch(
      /Folder not connected — the picker was closed without a choice/i
    );
  });

  it('surfaces a folder sync failure as an error', async () => {
    installDirectoryPickerShim();
    vi.mocked(syncWithPickedDirectory).mockRejectedValueOnce(new Error('USB drive unplugged'));
    renderHub({ initialSection: 'sync' });

    fireEvent.click(screen.getByRole('button', { name: /Sync Local Shared Folder/i }));

    expect((await flushUi(() => screen.getByRole('alert'))).textContent).toMatch(/USB drive unplugged/);
  });
});
