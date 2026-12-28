// @vitest-environment jsdom
/**
 * @license
 * SPDX-FileCopyrightText: 2024-2026 AskKim
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * C3 residual suite: the binding seams the screens hand to `App.tsx` and the hub's backup handler
 * group. Covers `routes/home.tsx` (every callback the shell passes to the lazy home screen),
 * `developmentScreenStoreProps.ts` (the developer console's prop map), the species reset arm of
 * `PairingComparisonMatrix`, and the backup/restore branches of `useHubBackupActions` that the
 * screen-level hub suites never drive: passphrase gates, the heavy-zip caution, the empty-archive
 * block, the photos-only and SQLite refusal arms, the encrypted-envelope inspections and the
 * decrypt-and-commit restore path.
 */
import { Suspense } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { act, fireEvent, render, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PREDEFINED_SPECIES_PRESETS } from '../../domain/models';
import { MAX_ZIP_ARCHIVE_BYTES } from '../../domain/inputSanitization';
import { GENERIC_TIER_STORAGE_POLICIES } from '@engine/primitives/deviceCapabilityTiers';
import type { PreRestoreArchiveInspection } from '../../domain/archiveInspector';
import {
  makeAnimal,
  makeCompactSampleSnapshot,
  makeEmptySnapshot,
  makeSpeciesProfile,
} from '../../domain/__tests__/testFixtures';
import { activeDataFrom } from './activeSpeciesDataFixture';
import type { FeedBatch } from '../../domain/models';
import type { GoogleCalendarDataSnapshot } from '@app/pedigreeCalendarClient';
import { useSettingsSyncBindings } from '../settings-sync/useSettingsSyncBindings';
import type { SettingsAndSyncScreenProps } from '../settings-sync/settingsSyncTypes';
import { useFeedLedgerBindings } from '../feed-ledger/useFeedLedgerBindings';
import type { FeedLedgerScreenProps } from '../feed-ledger/feedLedgerTypes';
import { useExternalImporterBindings } from '../external-importer/useExternalImporterBindings';
import type { ExternalImporterPanelProps } from '../external-importer/externalImporterTypes';
import { usePedigreeScreenBindings } from '../pedigree/usePedigreeScreenBindings';
import type { PedigreeScreenProps } from '../pedigree/pedigreeTypes';
import type { PlatformImportPreview } from '../../domain/importers/importerTypes';
import { homeRoute } from '../routes/home';
import type { RouteRenderContext } from '../routes/types';
import { buildDevelopmentScreenProps } from '../developmentScreenStoreProps';
import { PairingComparisonMatrix } from '../PairingComparisonMatrix';
import { useHubBackupActions, type useHubBackupActionsParams } from '../hub/useHubBackupActions';
import type { UnpackedColdStoreBundle } from '../../domain/backupVault';

const ports = vi.hoisted(() => ({
  downloadTextFile: vi.fn(async () => undefined),
  downloadTextChunks: vi.fn(async () => undefined),
  downloadBinaryFile: vi.fn(async () => undefined),
  downloadTempOpfsExport: vi.fn(async () => undefined),
  buildCompleteBackupZipOffThread: vi.fn(),
  buildCompleteBackupZipToOpfsTmpOffThread: vi.fn(),
  buildPhotosOnlyZipOffThread: vi.fn(),
  buildPhotosOnlyZipToOpfsTmpOffThread: vi.fn(),
  inspectBackupArchiveOffThread: vi.fn(),
  encryptTextWithPassphrase: vi.fn(async () => ({ payloadKind: 'json_backup', ciphertext: 'x' })),
  encryptBytesWithPassphrase: vi.fn(async () => ({ payloadKind: 'zip_archive', ciphertext: 'x' })),
  decryptTextWithPassphrase: vi.fn(async () => '{"animals":[]}'),
  decryptBytesWithPassphrase: vi.fn(async () => new Uint8Array([7, 7])),
  readBlobAsText: vi.fn(async () => '{"animals":[]}'),
  readBlobAsArrayBuffer: vi.fn(async (blob: Blob) =>
    typeof blob?.arrayBuffer === 'function' ? blob.arrayBuffer() : new Uint8Array([1, 2, 3]).buffer
  ),
  tryParseEncryptedEnvelopeJson: vi.fn(() => null),
  tryExtractEncryptedEnvelopeFromZip: vi.fn(() => null),
  wrapEncryptedZipContainer: vi.fn(() => new Uint8Array([9, 9])),
  copyTextWithFallback: vi.fn(async () => 'clipboard' as const),
  shareTextFileOrDownload: vi.fn(
    async (_params: {
      filename: string;
      content: string;
      mimeType: string;
      title: string;
      text?: string;
    }): Promise<'shared' | 'downloaded' | 'cancelled'> => 'downloaded'
  ),
  parseExternalImportOffThread: vi.fn(),
}));

vi.mock('@utils/webFileActions', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@utils/webFileActions')>()),
  downloadTextFile: ports.downloadTextFile,
  downloadTextChunks: ports.downloadTextChunks,
  downloadBinaryFile: ports.downloadBinaryFile,
  downloadTempOpfsExport: ports.downloadTempOpfsExport,
  copyTextWithFallback: ports.copyTextWithFallback,
  shareTextFileOrDownload: ports.shareTextFileOrDownload,
}));

vi.mock('../../app/ports/offThreadWorkerClient', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../app/ports/offThreadWorkerClient')>()),
  buildCompleteBackupZipOffThread: ports.buildCompleteBackupZipOffThread,
  buildCompleteBackupZipToOpfsTmpOffThread: ports.buildCompleteBackupZipToOpfsTmpOffThread,
  buildPhotosOnlyZipOffThread: ports.buildPhotosOnlyZipOffThread,
  buildPhotosOnlyZipToOpfsTmpOffThread: ports.buildPhotosOnlyZipToOpfsTmpOffThread,
  inspectBackupArchiveOffThread: ports.inspectBackupArchiveOffThread,
  parseExternalImportOffThread: ports.parseExternalImportOffThread,
}));

vi.mock('../../app/ports/passphraseCrypto', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../app/ports/passphraseCrypto')>()),
  encryptTextWithPassphrase: ports.encryptTextWithPassphrase,
  encryptBytesWithPassphrase: ports.encryptBytesWithPassphrase,
  decryptTextWithPassphrase: ports.decryptTextWithPassphrase,
  decryptBytesWithPassphrase: ports.decryptBytesWithPassphrase,
}));

vi.mock('@utils/es2018Shims', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@utils/es2018Shims')>()),
  readBlobAsText: ports.readBlobAsText,
  readBlobAsArrayBuffer: ports.readBlobAsArrayBuffer,
}));

const calendarPorts = vi.hoisted(() => ({
  hasShippedGoogleCalendarClientId: vi.fn(() => true),
  getGoogleCalendarAccessToken: vi.fn((): string | null => null),
  setGoogleCalendarAccessToken: vi.fn(),
  fetchUpcomingGoogleCalendarEvents: vi.fn(async () => []),
  fetchAllGoogleCalendarData: vi.fn(async (): Promise<GoogleCalendarDataSnapshot> => ({
    calendars: [],
    events: [],
  })),
}));

vi.mock('@app/pedigreeCalendarClient', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@app/pedigreeCalendarClient')>()),
  hasShippedGoogleCalendarClientId: calendarPorts.hasShippedGoogleCalendarClientId,
  getGoogleCalendarAccessToken: calendarPorts.getGoogleCalendarAccessToken,
  setGoogleCalendarAccessToken: calendarPorts.setGoogleCalendarAccessToken,
  fetchUpcomingGoogleCalendarEvents: calendarPorts.fetchUpcomingGoogleCalendarEvents,
  fetchAllGoogleCalendarData: calendarPorts.fetchAllGoogleCalendarData,
}));

const installPorts = vi.hoisted(() => ({
  usePWAInstall: vi.fn(() => ({
    canPromptInstall: false,
    isInstalled: false,
    isIos: false,
    promptInstall: vi.fn(),
  })),
}));

vi.mock('../../app/ports/storageProtection', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../app/ports/storageProtection')>()),
  usePWAInstall: installPorts.usePWAInstall,
}));

const bridgePorts = vi.hoisted(() => ({
  openExternalUrl: vi.fn(() => false),
  usePlatformBridge: vi.fn(() => ({
    getCapabilities: () => ({ hasNativeBridge: false }),
    openExternalUrl: bridgePorts.openExternalUrl,
    registerBackHandler: vi.fn(() => () => undefined),
  })),
}));

vi.mock('@app/PlatformBridgeContext', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@app/PlatformBridgeContext')>()),
  usePlatformBridge: bridgePorts.usePlatformBridge,
}));

const optimizerPorts = vi.hoisted(() => ({
  optimizeImageFile: vi.fn(),
  optimizeStagedImporterPhotos: vi.fn(),
}));

vi.mock('../../app/ports/imageOptimizer', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../app/ports/imageOptimizer')>()),
  getImageOptimizerPort: () => optimizerPorts,
}));

const feedOcrPorts = vi.hoisted(() => ({ captureFeedTagWithPreCompressionOcr: vi.fn() }));

vi.mock('../../app/ports/feedTagOcr', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../app/ports/feedTagOcr')>()),
  captureFeedTagWithPreCompressionOcr: feedOcrPorts.captureFeedTagWithPreCompressionOcr,
}));

const sanitize = vi.hoisted(() => ({ validateUploadFileSize: vi.fn() }));

vi.mock('../../domain/inputSanitization', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../domain/inputSanitization')>()),
  validateUploadFileSize: sanitize.validateUploadFileSize,
}));

vi.mock('../../domain/encryptedExport', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../domain/encryptedExport')>()),
  tryParseEncryptedEnvelopeJson: ports.tryParseEncryptedEnvelopeJson,
  tryExtractEncryptedEnvelopeFromZip: ports.tryExtractEncryptedEnvelopeFromZip,
  wrapEncryptedZipContainer: ports.wrapEncryptedZipContainer,
}));

// The home screen is lazy; the shell never imports it eagerly. The stub records the props the route
// hands it so each callback can be invoked exactly as the screen would invoke it.
const homeScreen = vi.hoisted(() => ({ props: null as Record<string, unknown> | null }));

vi.mock('../HomeSpeciesScreen', () => ({
  HomeSpeciesScreen: (props: Record<string, unknown>) => {
    homeScreen.props = props;
    return <div data-testid="home-species-screen" />;
  },
}));

const inspection = {
  fileName: 'backup.zip',
  sourceFormat: 'zip',
  animalCount: 2,
  activeAnimalCount: 2,
  archivedAnimalCount: 0,
} as unknown as PreRestoreArchiveInspection;

const heavyGate = (requiresConfirmation: boolean) => ({
  requiresConfirmation,
  title: 'Large archive',
  body: 'This device is low on memory.',
  advice: 'Use the JSON backup instead.',
});

const makeLock = () => ({
  isSubmitting: false,
  isLockedNow: () => false,
  runLocked: async <T,>(fn: () => Promise<T> | T): Promise<{ skipped: boolean; value?: T }> => ({
    skipped: false,
    value: await fn(),
  }),
});

function makeBackupParams(
  over: Partial<useHubBackupActionsParams> = {}
): useHubBackupActionsParams {
  return {
    activeDeviceTier: 3,
    activeTierPolicy: GENERIC_TIER_STORAGE_POLICIES[3],
    allPhotos: [],
    archiveExportLock: makeLock(),
    backupExportPassphrase: 'long-enough',
    encryptBackupExport: false,
    heavyZipGate: heavyGate(false),
    includeBinders: false,
    pendingRestoreInspection: null,
    pendingRestorePassphrasePrompt: null,
    restoreCommitLock: makeLock(),
    setBackupError: vi.fn(),
    setBackupFeedback: vi.fn(),
    setImportError: vi.fn(),
    setImportFeedback: vi.fn(),
    setPendingHeavyZipExport: vi.fn(),
    setPendingLargeRestore: vi.fn(),
    setPendingRestoreInspection: vi.fn(),
    setPendingRestorePassphrasePrompt: vi.fn(),
    setRestoreInspectBusy: vi.fn(),
    setZipExportBusy: vi.fn(),
    sqliteExportLock: makeLock(),
    onHydrateSnapshotForExport: async (target) => target ?? makeCompactSampleSnapshot(),
    onInspectSqliteRestoreBytes: undefined,
    onImportBackupArchive: vi.fn(async () => undefined),
    snapshot: makeCompactSampleSnapshot(),
    onImportSqliteBytes: vi.fn(async () => undefined),
    onImportJson: vi.fn(async () => undefined),
    onExportSqliteBytes: vi.fn(async () => new Uint8Array([1, 2, 3])),
    recordBackupExport: vi.fn(),
    ...over,
  };
}

const fileWithSize = (name: string, size: number): File => {
  const lower = name.toLowerCase();
  const content = lower.endsWith('.json')
    ? '{"animals":[]}'
    : lower.endsWith('.zip')
      ? new Uint8Array([0x50, 0x4b, 0x03, 0x04, 0, 0])
      : 'x';
  const file = new File([content], name);
  Object.defineProperty(file, 'size', { value: size });
  return file;
};

beforeEach(() => {
  vi.clearAllMocks();
  homeScreen.props = null;
  ports.buildCompleteBackupZipToOpfsTmpOffThread.mockResolvedValue({
    byteSize: 2048,
    animalCount: 2,
    photoCount: 1,
    binderCount: 0,
    skippedPhotoCount: 0,
  });
  ports.buildPhotosOnlyZipToOpfsTmpOffThread.mockResolvedValue({
    byteSize: 1024,
    animalCount: 1,
    photoCount: 1,
    skippedPhotoCount: 0,
  });
  ports.buildCompleteBackupZipOffThread.mockResolvedValue({
    bytes: new Uint8Array([1]),
    animalCount: 2,
    photoCount: 1,
    binderCount: 0,
    skippedPhotoCount: 0,
  });
  ports.buildPhotosOnlyZipOffThread.mockResolvedValue({
    bytes: new Uint8Array([1]),
    animalCount: 1,
    photoCount: 1,
    skippedPhotoCount: 0,
  });
  ports.inspectBackupArchiveOffThread.mockResolvedValue({ inspection });
  sanitize.validateUploadFileSize.mockReturnValue({ ok: true });
  ports.parseExternalImportOffThread.mockResolvedValue(importPreview);
  ports.copyTextWithFallback.mockResolvedValue('clipboard');
  ports.shareTextFileOrDownload.mockResolvedValue('downloaded');
  calendarPorts.fetchAllGoogleCalendarData.mockResolvedValue({ calendars: [], events: [] });
});

describe('useHubBackupActions — backup export arms', () => {
  it('refuses an encrypted timestamped backup with a short passphrase', async () => {
    const params = makeBackupParams({ encryptBackupExport: true, backupExportPassphrase: 'short' });
    const { result } = renderHook(() => useHubBackupActions(params));

    await result.current.handleDownloadTimestampedFullBackup();

    expect(params.setBackupError).toHaveBeenCalledWith(expect.stringMatching(/at least 8/));
    expect(ports.downloadTextChunks).not.toHaveBeenCalled();
    expect(params.recordBackupExport).not.toHaveBeenCalled();
  });

  it('writes the timestamped full backup as JSON chunks and records the format', async () => {
    const params = makeBackupParams();
    const { result } = renderHook(() => useHubBackupActions(params));

    await result.current.handleDownloadTimestampedFullBackup();

    expect(ports.downloadTextChunks).toHaveBeenCalledTimes(1);
    const [fileName, , mimeType] = ports.downloadTextChunks.mock.calls[0] as unknown as [
      string,
      unknown,
      string,
    ];
    expect(fileName).toMatch(/^pedigree-full-backup-.*\.json$/);
    expect(mimeType).toBe('application/json');
    expect(params.recordBackupExport).toHaveBeenCalledWith('json', fileName);
    expect(params.setBackupFeedback).toHaveBeenCalledWith(expect.stringContaining(fileName));
  });

  it('says one embedded photo for one photo and embedded photos for many', async () => {
    const base = makeCompactSampleSnapshot();
    const photo = (id: string) => ({
      id,
      species: 'Rabbit',
      animalId: 'seed-rabbit-sire',
      isPrimary: true,
      sortOrder: 0,
      caption: '',
      originalFileName: `${id}.png`,
      mimeType: 'image/png',
      width: 1,
      height: 1,
      originalBytes: 68,
      storedBytes: 68,
      thumbnailDataUrl: 'data:image/png;base64,AAAA',
      dataUrl: 'data:image/png;base64,AAAA',
      createdAt: '2026-01-15T12:00:00.000Z',
      updatedAt: '2026-01-15T12:00:00.000Z',
    });
    const one = { ...base, animalPhotos: [photo('p1')] };
    const oneParams = makeBackupParams({
      snapshot: one,
      onHydrateSnapshotForExport: async () => one,
    });
    const oneHook = renderHook(() => useHubBackupActions(oneParams));
    await oneHook.result.current.handleDownloadTimestampedFullBackup();
    expect(oneParams.setBackupFeedback).toHaveBeenCalledWith(
      expect.stringContaining('1 embedded photo)')
    );
    expect(oneParams.setBackupFeedback).not.toHaveBeenCalledWith(
      expect.stringContaining('1 embedded photos')
    );

    const many = { ...base, animalPhotos: [photo('p1'), photo('p2')] };
    const manyParams = makeBackupParams({
      snapshot: many,
      onHydrateSnapshotForExport: async () => many,
    });
    const manyHook = renderHook(() => useHubBackupActions(manyParams));
    await manyHook.result.current.handleDownloadTimestampedFullBackup();
    expect(manyParams.setBackupFeedback).toHaveBeenCalledWith(
      expect.stringContaining('2 embedded photos)')
    );
  });

  it('writes cold-store animals, their ARBA numbers and their photos into the JSON and complete ZIP', async () => {
    const coldAnimal = makeAnimal('cold-flint', {
      name: 'Flint',
      tattoo: 'NZR-501',
      status: 'Sold',
      registrationNumber: 'ARBA-501',
    });
    const coldBundle = {
      coldKey: 'cold-key-1',
      createdAtIso: '2026-12-15T02:18:45.000Z',
      schemaVersion: 6,
      checksumSha256: '',
      animals: [coldAnimal],
      animalPhotos: [
        {
          id: 'photo-cold',
          species: 'Rabbit',
          animalId: 'cold-flint',
          isPrimary: true,
          sortOrder: 0,
          caption: '',
          originalFileName: 'flint.png',
          mimeType: 'image/png',
          width: 1,
          height: 1,
          originalBytes: 68,
          storedBytes: 68,
          thumbnailDataUrl: 'data:image/png;base64,AAAA',
          dataUrl: 'data:image/png;base64,AAAA',
          createdAt: '2026-01-15T12:00:00.000Z',
          updatedAt: '2026-01-15T12:00:00.000Z',
        },
      ],
      careLogs: [],
    } as unknown as UnpackedColdStoreBundle;
    const params = makeBackupParams({
      loadColdStoreBundlesForExport: async () => ({ bundles: [coldBundle], unreadableCount: 0 }),
    });

    const jsonHook = renderHook(() => useHubBackupActions(params));
    await jsonHook.result.current.handleDownloadTimestampedFullBackup();
    const downloadCall = ports.downloadTextChunks.mock.calls[0] as unknown as [
      string,
      Iterable<string>,
      string,
    ];
    const jsonText = Array.from(downloadCall[1]).join('');
    expect(jsonText).toContain('cold-flint');
    expect(jsonText).toContain('ARBA-501');
    expect(jsonText).toContain('photo-cold');

    const zipHook = renderHook(() => useHubBackupActions(params));
    await zipHook.result.current.handleDownloadCompleteZip(true);
    const builtSnapshot = ports.buildCompleteBackupZipToOpfsTmpOffThread.mock.calls[0][0] as {
      animals: Array<{ id: string; registrationNumber: string; offloadedColdKey?: string }>;
      animalPhotos: Array<{ id: string }>;
    };
    const zipFlint = builtSnapshot.animals.find((a) => a.id === 'cold-flint');
    expect(zipFlint?.registrationNumber).toBe('ARBA-501');
    expect(zipFlint?.offloadedColdKey).toBe('cold-key-1');
    expect(builtSnapshot.animalPhotos.some((p) => p.id === 'photo-cold')).toBe(true);
  });

  it('blocks a full backup whose hydrated snapshot lost every animal', async () => {
    const snapshot = makeCompactSampleSnapshot();
    const params = makeBackupParams({
      snapshot,
      onHydrateSnapshotForExport: async () => ({ ...snapshot, animals: [] }),
    });
    const { result } = renderHook(() => useHubBackupActions(params));

    await result.current.handleDownloadTimestampedFullBackup();

    expect(params.setBackupError).toHaveBeenCalledWith(
      'The backup was not saved because the app could not read the herd records in memory. Wait for pending saves, or reload the page, then try again.'
    );
    expect(params.setZipExportBusy).toHaveBeenCalledWith(null);
  });

  it('writes the records-only backup under its own name', async () => {
    const params = makeBackupParams();
    const { result } = renderHook(() => useHubBackupActions(params));

    await result.current.handleDownloadDatabaseOnlyBackup();

    const [fileName] = ports.downloadTextChunks.mock.calls[0] as unknown as [string];
    expect(fileName).toMatch(/^pedigree-records-only-.*\.json$/);
    expect(params.recordBackupExport).toHaveBeenCalledWith('json', fileName);
  });
});

describe('useHubBackupActions — archive arms', () => {
  it('asks before a heavy complete archive instead of building it', async () => {
    const params = makeBackupParams({ heavyZipGate: heavyGate(true) });
    const { result } = renderHook(() => useHubBackupActions(params));

    await result.current.handleDownloadCompleteZip();

    expect(params.setPendingHeavyZipExport).toHaveBeenCalledWith('complete');
    expect(ports.buildCompleteBackupZipToOpfsTmpOffThread).not.toHaveBeenCalled();
  });

  it('writes the complete ZIP backup to the OPFS temp export and names the counts', async () => {
    const params = makeBackupParams();
    const { result } = renderHook(() => useHubBackupActions(params));

    await result.current.handleDownloadCompleteZip(true);

    const [fileName, , mimeType] = ports.downloadTempOpfsExport.mock.calls[0] as unknown as [
      string,
      unknown,
      string,
    ];
    expect(fileName).toMatch(/^pedigree-archive-.*\.zip$/);
    expect(mimeType).toBe('application/zip');
    expect(params.recordBackupExport).toHaveBeenCalledWith('zip', fileName);
    expect(params.setBackupFeedback).toHaveBeenCalledWith(expect.stringContaining('animals'));
  });

  it('adds the low-memory advice when a heavy archive build fails', async () => {
    ports.buildCompleteBackupZipToOpfsTmpOffThread.mockRejectedValueOnce(new Error('disk full'));
    const params = makeBackupParams({ heavyZipGate: heavyGate(true) });
    const { result } = renderHook(() => useHubBackupActions(params));

    await result.current.handleDownloadCompleteZip(true);

    const calls = (params.setBackupError as ReturnType<typeof vi.fn>).mock.calls;
    const message = calls[calls.length - 1][0] as string;
    expect(message).toBe(
      'Could not build the complete archive (.ZIP) on this device or browser, so use Timestamped Full Backup (.JSON) instead.'
    );
    expect(message).not.toContain('disk full');
    expect(message).toContain('Timestamped Full Backup (.JSON)');
  });

  it('names the Timestamped Full Backup (.JSON) button when the complete archive fails', async () => {
    ports.buildCompleteBackupZipToOpfsTmpOffThread.mockRejectedValueOnce(new Error('disk full'));
    const params = makeBackupParams();
    const { result } = renderHook(() => useHubBackupActions(params));

    await result.current.handleDownloadCompleteZip(true);

    const calls = (params.setBackupError as ReturnType<typeof vi.fn>).mock.calls;
    const message = calls[calls.length - 1][0] as string;
    expect(message).toBe(
      'Could not build the complete archive (.ZIP), so use Timestamped Full Backup (.JSON) instead.'
    );
    expect(message).not.toContain('Timestamped Backup (');
  });

  it('refuses a photos-only archive when the vault holds no photos', async () => {
    const params = makeBackupParams({ allPhotos: [] });
    const { result } = renderHook(() => useHubBackupActions(params));

    await result.current.handleDownloadPhotosOnlyZip(true);

    expect(params.setBackupError).toHaveBeenCalledWith(expect.stringContaining('No animal photos'));
  });

  it('writes the photos-only archive and reports the image count', async () => {
    const params = makeBackupParams({
      allPhotos: [{ id: 'p1' } as useHubBackupActionsParams['allPhotos'][number]],
    });
    const { result } = renderHook(() => useHubBackupActions(params));

    await result.current.handleDownloadPhotosOnlyZip(true);

    const [fileName] = ports.downloadTempOpfsExport.mock.calls[0] as unknown as [string];
    expect(fileName).toMatch(/^pedigree-photos-.*\.zip$/);
    expect(params.setBackupFeedback).toHaveBeenCalledWith(expect.stringContaining('image files'));
  });

  it('refuses the SQLite export when the port answers no bytes', async () => {
    const params = makeBackupParams({ onExportSqliteBytes: async () => null });
    const { result } = renderHook(() => useHubBackupActions(params));

    await result.current.handleDownloadSqlite();

    expect(params.setBackupError).toHaveBeenCalledWith(
      'Could not export the database file here. Use Timestamped Backup (.JSON) instead.'
    );
    expect(params.setBackupError).not.toHaveBeenCalledWith(expect.stringContaining('unavailable'));
    expect(ports.downloadBinaryFile).not.toHaveBeenCalled();
  });

  it('downloads the raw SQLite database and records the format', async () => {
    const params = makeBackupParams();
    const { result } = renderHook(() => useHubBackupActions(params));

    await result.current.handleDownloadSqlite();

    const [fileName, , mimeType] = ports.downloadBinaryFile.mock.calls[0] as unknown as [
      string,
      unknown,
      string,
    ];
    expect(fileName).toMatch(/\.sqlite$/);
    expect(mimeType).toBe('application/x-sqlite3');
    expect(params.recordBackupExport).toHaveBeenCalledWith('sqlite', fileName);
  });
});

describe('useHubBackupActions — restore inspection arms', () => {
  it('ignores an upload with no file', async () => {
    const params = makeBackupParams();
    const { result } = renderHook(() => useHubBackupActions(params));

    await result.current.handleBackupArchiveUpload(undefined, 'merge');

    expect(params.setImportError).not.toHaveBeenCalled();
    expect(params.setPendingRestoreInspection).not.toHaveBeenCalled();
  });

  it('refuses an archive the size check rejected', async () => {
    sanitize.validateUploadFileSize.mockReturnValueOnce({
      ok: false,
      error: 'That backup file is too large for this device.',
    });
    const params = makeBackupParams();
    const { result } = renderHook(() => useHubBackupActions(params));

    await result.current.handleBackupArchiveUpload(
      fileWithSize('huge.zip', MAX_ZIP_ARCHIVE_BYTES + 1),
      'merge'
    );

    expect(params.setImportError).toHaveBeenCalledWith(
      'That backup file is too large for this device.'
    );
    expect(ports.inspectBackupArchiveOffThread).not.toHaveBeenCalled();
  });

  it('asks for confirmation on a low-tier device before inspecting', async () => {
    const params = makeBackupParams({
      activeDeviceTier: 2,
      activeTierPolicy: { ...GENERIC_TIER_STORAGE_POLICIES[2], maxSafeImportBytesHint: 0 },
    });
    const { result } = renderHook(() => useHubBackupActions(params));

    await result.current.handleBackupArchiveUpload(fileWithSize('big.zip', 2048), 'merge');

    expect(params.setPendingLargeRestore).toHaveBeenCalledWith(
      expect.objectContaining({ kind: 'archive', mode: 'merge' })
    );
    expect(ports.inspectBackupArchiveOffThread).not.toHaveBeenCalled();
  });

  it('inspects a plain JSON backup and offers it for restore', async () => {
    const params = makeBackupParams();
    const { result } = renderHook(() => useHubBackupActions(params));

    await result.current.handleBackupArchiveUpload(fileWithSize('backup.json', 128), 'merge');

    expect(ports.inspectBackupArchiveOffThread).toHaveBeenCalledTimes(1);
    expect(params.setPendingRestoreInspection).toHaveBeenCalledWith(
      expect.objectContaining({ inspection, mode: 'merge', jsonText: '{"animals":[]}' })
    );
    expect(params.setRestoreInspectBusy).toHaveBeenLastCalledWith(false);
  });

  it('asks for the passphrase of an encrypted JSON envelope', async () => {
    ports.tryParseEncryptedEnvelopeJson.mockReturnValueOnce({
      payloadKind: 'json_backup',
      ciphertext: 'x',
    } as never);
    const params = makeBackupParams();
    const { result } = renderHook(() => useHubBackupActions(params));

    await result.current.handleBackupArchiveUpload(fileWithSize('secret.json', 128), 'replace');

    expect(params.setPendingRestorePassphrasePrompt).toHaveBeenCalledWith(
      expect.objectContaining({ sourceFormat: 'json', mode: 'replace', passphrase: '' })
    );
    expect(params.setPendingRestoreInspection).not.toHaveBeenCalledWith(
      expect.objectContaining({ jsonText: expect.anything() })
    );
  });

  it('inspects a plain ZIP archive as raw bytes', async () => {
    const params = makeBackupParams();
    const { result } = renderHook(() => useHubBackupActions(params));

    await result.current.handleBackupArchiveUpload(fileWithSize('backup.zip', 256), 'merge');

    expect(params.setPendingRestoreInspection).toHaveBeenCalledWith(
      expect.objectContaining({ inspection, mode: 'merge', archiveBytes: expect.any(Uint8Array) })
    );
  });

  it('surfaces a parse failure instead of a pending restore', async () => {
    ports.readBlobAsText.mockRejectedValueOnce(new Error('unreadable file'));
    const params = makeBackupParams();
    const { result } = renderHook(() => useHubBackupActions(params));

    await result.current.handleBackupArchiveUpload(fileWithSize('broken.json', 128), 'merge');

    // H5: the keeper gets our sentence with the file name, never the thrown parser text.
    expect(params.setImportError).toHaveBeenCalledWith(
      '"broken.json" could not be read as a backup: no backup header or workspace records were found. Nothing in your records was changed. Try that file again, or pick another backup.'
    );
    expect(params.setImportError).not.toHaveBeenCalledWith('unreadable file');
    expect(params.setPendingRestoreInspection).not.toHaveBeenCalledWith(
      expect.objectContaining({ inspection })
    );
  });

  it('does nothing without a pending passphrase prompt', async () => {
    const params = makeBackupParams();
    const { result } = renderHook(() => useHubBackupActions(params));

    await result.current.handleDecryptAndInspectBackup({ preventDefault: vi.fn() } as unknown as FormEvent);

    expect(ports.decryptTextWithPassphrase).not.toHaveBeenCalled();
    expect(params.setRestoreInspectBusy).not.toHaveBeenCalled();
  });

  it('decrypts a JSON envelope and hands the plaintext to inspection', async () => {
    const params = makeBackupParams({
      pendingRestorePassphrasePrompt: {
        fileName: 'secret.json',
        sourceFormat: 'json',
        mode: 'merge',
        envelope: { payloadKind: 'json_backup', ciphertext: 'x' } as never,
        passphrase: 'long-enough',
        error: null,
      },
    });
    const { result } = renderHook(() => useHubBackupActions(params));

    await result.current.handleDecryptAndInspectBackup({ preventDefault: vi.fn() } as unknown as FormEvent);

    expect(params.setPendingRestorePassphrasePrompt).toHaveBeenCalledWith(null);
    expect(params.setPendingRestoreInspection).toHaveBeenCalledWith(
      expect.objectContaining({ mode: 'merge', jsonText: '{"animals":[]}' })
    );
  });

  it('records a wrong passphrase on the prompt instead of the workspace', async () => {
    ports.decryptTextWithPassphrase.mockRejectedValueOnce(new Error('bad passphrase'));
    let promptState: Record<string, unknown> | null = {
      fileName: 'secret.json',
      sourceFormat: 'json',
      mode: 'merge',
      envelope: {},
      passphrase: 'wrong',
      error: null,
    };
    const setPendingRestorePassphrasePrompt = vi.fn(
      (next: unknown) => {
        promptState =
          typeof next === 'function'
            ? (next as (prev: unknown) => Record<string, unknown> | null)(promptState)
            : (next as Record<string, unknown> | null);
      }
    );
    const params = makeBackupParams({
      pendingRestorePassphrasePrompt: {
        fileName: 'secret.json',
        sourceFormat: 'json',
        mode: 'merge',
        envelope: {} as never,
        passphrase: 'wrong',
        error: null,
      },
      setPendingRestorePassphrasePrompt:
        setPendingRestorePassphrasePrompt as unknown as useHubBackupActionsParams['setPendingRestorePassphrasePrompt'],
    });
    const { result } = renderHook(() => useHubBackupActions(params));

    await result.current.handleDecryptAndInspectBackup({ preventDefault: vi.fn() } as unknown as FormEvent);

    // T7: the prompt carries our sentence, never the decrypt library's text.
    expect(promptState).toMatchObject({
      error: 'Incorrect passphrase or damaged encrypted archive. Try again.',
    });
    expect(params.setPendingRestoreInspection).not.toHaveBeenCalled();
  });
});

describe('useHubBackupActions — restore commit arms', () => {
  it('commits a JSON restore and clears the pending inspection', async () => {
    const params = makeBackupParams({
      pendingRestoreInspection: { inspection, mode: 'replace', jsonText: '{"animals":[]}' },
    });
    const { result } = renderHook(() => useHubBackupActions(params));

    await result.current.handleConfirmPendingRestore();

    expect(params.onImportJson).toHaveBeenCalledWith('{"animals":[]}', 'replace');
    expect(params.setImportFeedback).toHaveBeenCalledWith(expect.stringContaining('Restored JSON'));
    expect(params.setPendingRestoreInspection).toHaveBeenCalledWith(null);
  });

  it('commits an archive restore through the archive importer', async () => {
    const params = makeBackupParams({
      pendingRestoreInspection: { inspection, mode: 'merge', archiveBytes: new Uint8Array([1]) },
    });
    const { result } = renderHook(() => useHubBackupActions(params));

    await result.current.handleConfirmPendingRestore();

    expect(params.onImportBackupArchive).toHaveBeenCalledWith(
      expect.any(Uint8Array),
      'backup.zip',
      'merge'
    );
    expect(params.setImportFeedback).toHaveBeenCalledWith(expect.stringContaining('Merged archive'));
  });

  it('surfaces a failed restore and keeps the pending inspection', async () => {
    const params = makeBackupParams({
      pendingRestoreInspection: { inspection, mode: 'replace', sqliteBytes: new Uint8Array([1]) },
      onImportSqliteBytes: vi.fn(async () => {
        throw new Error('database locked');
      }),
    });
    const { result } = renderHook(() => useHubBackupActions(params));

    await result.current.handleConfirmPendingRestore();

    // T7: the refusal is our sentence, so the thrown parser text never reaches a keeper.
    expect(params.setImportError).toHaveBeenCalledWith(
      '"backup.zip" could not be restored. Nothing in your records was changed. Try that file again, or pick another backup.'
    );
    expect(params.setImportError).not.toHaveBeenCalledWith('database locked');
    expect(params.setPendingRestoreInspection).not.toHaveBeenCalledWith(null);
  });

  it('useHubBackupActions sends a photos-only ZIP at restore to the Merge door instead of trying it again', async () => {
    const params = makeBackupParams({
      pendingRestoreInspection: { inspection, mode: 'replace', archiveBytes: new Uint8Array([1]) },
      onImportBackupArchive: vi.fn(async () => {
        throw new Error(
          'This ZIP contains only animal photos (photos/manifest.json without herd tables). Use "Merge (.JSON / .ZIP)" to restore photos without wiping your records.'
        );
      }),
    });
    const { result } = renderHook(() => useHubBackupActions(params));

    await result.current.handleConfirmPendingRestore();

    expect(params.setImportError).toHaveBeenCalledWith(
      '"backup.zip" holds only animal photos, so it cannot replace your records. Use Merge (.JSON / .ZIP) to add its photos. Nothing in your records was changed.'
    );
  });

  it('ignores a commit with nothing pending', async () => {
    const params = makeBackupParams();
    const { result } = renderHook(() => useHubBackupActions(params));

    await result.current.handleConfirmPendingRestore();

    expect(params.onImportJson).not.toHaveBeenCalled();
    expect(params.onImportBackupArchive).not.toHaveBeenCalled();
  });

  it('writes the records CSV without recording a backup export', async () => {
    const params = makeBackupParams();
    const { result } = renderHook(() => useHubBackupActions(params));

    await result.current.handleDownloadRecordsCsv();

    const [fileName, , mimeType] = ports.downloadTextFile.mock.calls[0] as unknown as [
      string,
      unknown,
      string,
    ];
    expect(fileName).toMatch(/\.csv$/);
    expect(mimeType).toContain('text/csv');
    expect(params.recordBackupExport).not.toHaveBeenCalled();
    expect(params.setBackupFeedback).toHaveBeenCalledWith(expect.stringContaining('spreadsheet'));
  });
});

describe('routes/home — the props the shell hands the home screen', () => {
  const makeStore = () => ({
    selectSpeciesWorkspace: vi.fn(),
    moveSpeciesCard: vi.fn(),
    reorderSpeciesCards: vi.fn(),
    updateSettings: vi.fn(),
    ignoreTaskAlertsPermanently: vi.fn(),
    clearTaskAlertGroup: vi.fn(),
    dismissSpeciesMemoAlert: vi.fn(),
    toggleTaskCompleted: vi.fn(),
    exportTasksToCalendar: vi.fn(),
    removeAllSampleData: vi.fn(),
    addSampleData: vi.fn(),
    setOpenAddSpeciesInSettings: vi.fn(),
  });

  const makeContext = (over: Partial<RouteRenderContext> = {}): RouteRenderContext => {
    const store = makeStore();
    return {
      store: store as unknown as RouteRenderContext['store'],
      snapshot: makeCompactSampleSnapshot(),
      deviceCapability: {} as RouteRenderContext['deviceCapability'],
      calendarModuleEnabled: true,
      openHubDoor: vi.fn(),
      navigate: vi.fn(),
      dismissedWithdrawalSpecies: ['Rabbit'],
      onDismissWithdrawalSpecies: vi.fn(),
      onRequestWithdrawalFocus: vi.fn(),
      ...over,
    } as RouteRenderContext;
  };

  const renderHome = async (context: RouteRenderContext) => {
    render(
      <Suspense fallback={<div data-testid="loading-home" />}>{homeRoute.render(context)}</Suspense>
    );
    await waitFor(() => expect(homeScreen.props).toBeTruthy());
    return homeScreen.props as Record<string, unknown>;
  };

  const call = (props: Record<string, unknown>, name: string, ...args: unknown[]) =>
    (props[name] as (...values: unknown[]) => unknown)(...args);

  it('forwards each workspace callback to the store it was built from', async () => {
    const context = makeContext();
    const store = context.store as unknown as ReturnType<typeof makeStore>;
    const props = await renderHome(context);

    call(props, 'onOpenSpecies', 'Rabbit');
    call(props, 'onMoveSpeciesCard', 'Rabbit', -1);
    call(props, 'onReorderSpeciesCards', ['Rabbit', 'Guinea Pig']);
    call(props, 'onSaveWorkspaceName', 'Hill Farm');
    call(props, 'onIgnoreTaskAlerts', ['t1']);
    call(props, 'onClearTaskAlertGroup', 'Rabbit', ['t1']);
    call(props, 'onDismissMemoAlert', 'Rabbit', 'sig-1');
    call(props, 'onDismissWithdrawalAlert', 'Rabbit');
    call(props, 'onToggleTaskCompleted', { id: 't1' });
    call(props, 'onRemoveAllSampleData');
    call(props, 'onLoadSampleData', ['Rabbit']);
    call(props, 'onNavigateToAddSpecies');
    call(props, 'onApplyLowMemorySettings', { freeTextNote: 'low' });
    call(props, 'onOpenSettings');
    call(props, 'onOpenImportExportHub', 'backup');
    call(props, 'onOpenWithdrawalHerd', 'Rabbit');

    expect(store.selectSpeciesWorkspace).toHaveBeenCalledWith('Rabbit');
    expect(store.selectSpeciesWorkspace).toHaveBeenCalledWith('Rabbit', 'herd');
    expect(store.moveSpeciesCard).toHaveBeenCalledWith('Rabbit', -1);
    expect(store.reorderSpeciesCards).toHaveBeenCalledWith(['Rabbit', 'Guinea Pig']);
    expect(store.updateSettings).toHaveBeenCalledWith(
      { workspaceName: 'Hill Farm', workspaceNameOnboarded: true },
      { silent: false }
    );
    expect(store.ignoreTaskAlertsPermanently).toHaveBeenCalledWith(['t1']);
    expect(store.clearTaskAlertGroup).toHaveBeenCalledWith('Rabbit', ['t1']);
    expect(store.dismissSpeciesMemoAlert).toHaveBeenCalledWith('Rabbit', 'sig-1');
    expect(store.toggleTaskCompleted).toHaveBeenCalledWith({ id: 't1' });
    expect(store.removeAllSampleData).toHaveBeenCalledTimes(1);
    expect(store.addSampleData).toHaveBeenCalledWith(['Rabbit']);
    expect(store.setOpenAddSpeciesInSettings).toHaveBeenCalledWith(true);
    expect(store.updateSettings).toHaveBeenCalledWith({ freeTextNote: 'low' });
    expect(context.navigate).toHaveBeenCalledWith('settings');
    expect(context.openHubDoor).toHaveBeenCalledWith('backup');
    expect(context.onDismissWithdrawalSpecies).toHaveBeenCalledWith('Rabbit');
    expect(context.onRequestWithdrawalFocus).toHaveBeenCalledTimes(1);
    expect(props.dismissedWithdrawalSpecies).toEqual(['Rabbit']);
  });

  it('passes the calendar export only while the calendar module is enabled', async () => {
    const enabledContext = makeContext({ calendarModuleEnabled: true });
    const enabledStore = enabledContext.store as unknown as ReturnType<typeof makeStore>;
    const enabled = await renderHome(enabledContext);
    expect(enabled.onExportTasksToCalendar).toBeTruthy();
    call(enabled, 'onExportTasksToCalendar', [{ id: 't1' }], 'hint');
    expect(enabledStore.exportTasksToCalendar).toHaveBeenCalledWith([{ id: 't1' }], 'hint');

    const disabled = await renderHome(makeContext({ calendarModuleEnabled: false }));
    expect(disabled.onExportTasksToCalendar).toBeUndefined();
  });
});

describe('developmentScreenStoreProps — the developer console prop map', () => {
  const makeStore = () => ({
    engineName: 'Browser storage',
    storageStatus: 'ok',
    opfsSupported: true,
    opfsVaultBackups: [],
    deviceId: 'device-1',
    rollingBackups: [],
    syncOperations: [],
    syncConflicts: [],
    backupSyncStatus: 'idle',
    cloudSyncState: 'offline',
    syncVaultBackupsToSyncNow: vi.fn(),
    refreshStorageStatus: vi.fn(),
    triggerPersistentStorageRequest: vi.fn(),
    purgeOpfsTempWorkspace: vi.fn(),
    clearLocalSyncAndBackupReminderState: vi.fn(),
    recordBackupExport: vi.fn(),
    analyzePhotoStorageFootprint: vi.fn(),
    pruneOrphanAnimalPhotos: vi.fn(),
    reoptimizeOversizedAnimalPhotos: vi.fn(),
    pruneFullResPhotoPayloadsKeepingThumbnails: vi.fn(),
    scanDatabaseHealth: vi.fn(),
    runHealthCheckAndRepair: vi.fn(),
    resetDatabaseConnection: vi.fn(),
    purgeCorruptedCachesAndRecover: vi.fn(),
    locateConflictsInHerd: vi.fn(),
    hydrateSnapshotForExport: vi.fn(),
    saveManualOpfsVaultBackup: vi.fn(),
    createAndVerifyPreUpgradeBackup: vi.fn(),
    addSampleData: vi.fn(),
    clearAllRecordsKeepSpecies: vi.fn(),
    restoreFactoryDefaults: vi.fn(),
  });

  const makeSources = (over: Record<string, unknown> = {}) => {
    const store = makeStore();
    return {
      store,
      sources: {
        store: store as unknown as Parameters<typeof buildDevelopmentScreenProps>[0]['store'],
        snapshot: makeCompactSampleSnapshot(),
        activeSpeciesName: 'Rabbit',
        deviceCapability: {} as Parameters<typeof buildDevelopmentScreenProps>[0]['deviceCapability'],
        openSettings: vi.fn(),
        ...over,
      } as Parameters<typeof buildDevelopmentScreenProps>[0],
    };
  };

  it('maps every store facet onto the screen prop of the same meaning', () => {
    const { store, sources } = makeSources();
    const props = buildDevelopmentScreenProps(sources);

    expect(props.engineName).toBe('Browser storage');
    expect(props.deviceId).toBe('device-1');
    expect(props.snapshot).toBe(sources.snapshot);
    expect(props.onBackToSettings).toBe(sources.openSettings);
    expect(props.onSyncVaultToSyncFolderNow).toBe(store.syncVaultBackupsToSyncNow);
    expect(props.onScanDatabaseHealth).toBe(store.scanDatabaseHealth);
    expect(props.onCreateVerifiedPreUpgradeBackup).toBe(store.createAndVerifyPreUpgradeBackup);
    expect(props.onRefreshStorageStatus).toBe(store.refreshStorageStatus);
  });

  it('routes the console actions, including the species-scoped conflict locate', () => {
    const { store, sources } = makeSources();
    const props = buildDevelopmentScreenProps(sources);

    props.onLocateConflicts?.();
    props.onSeedAllSpecies();
    props.onClearAllRecords();
    props.onRestoreFactoryDefaults();

    expect(store.locateConflictsInHerd).toHaveBeenCalledWith('Rabbit');
    expect(store.addSampleData).toHaveBeenCalledWith(
      PREDEFINED_SPECIES_PRESETS.map((preset) => preset.name)
    );
    expect(store.clearAllRecordsKeepSpecies).toHaveBeenCalledTimes(1);
    expect(store.restoreFactoryDefaults).toHaveBeenCalledTimes(1);
  });

  it('passes the hub opener through when the shell offers one', () => {
    const openImportExportHub = vi.fn();
    const { sources } = makeSources({ openImportExportHub });
    const props = buildDevelopmentScreenProps(sources);

    expect(props.onOpenImportExportHub).toBe(openImportExportHub);
  });
});

describe('PairingComparisonMatrix — species switch reset', () => {
  it('clears the filters and re-seeds the anchor when the species changes', () => {
    const speciesProfile = makeSpeciesProfile('Rabbit');
    const dam = makeAnimal('dam-1', { name: 'Amber Rose', sex: 'Female', breed: 'New Zealand' });
    const sire = makeAnimal('sire-1', { name: 'Shadow Oak', sex: 'Male', breed: 'New Zealand' });
    const props = {
      speciesProfile,
      males: [sire],
      females: [dam],
      herdById: new Map([
        [dam.id, dam],
        [sire.id, sire],
      ]),
      activeDamId: dam.id,
      onLoadPairingInLogger: vi.fn(),
    };

    const { rerender } = render(<PairingComparisonMatrix {...props} />);
    expect((screenAnchor() as HTMLSelectElement).value).toBe(dam.id);
    const maxCoi = document.querySelector('select[id$="-max-coi"]') as HTMLSelectElement;
    expect(maxCoi).toBeTruthy();
    fireEvent.change(maxCoi, { target: { value: '0' } });
    expect(maxCoi.value).toBe('0');

    rerender(
      <PairingComparisonMatrix {...props} speciesProfile={{ ...speciesProfile, name: 'Guinea Pig' }} />
    );

    expect((document.querySelector('select[id$="-max-coi"]') as HTMLSelectElement).value).toBe('all');
    expect((screenAnchor() as HTMLSelectElement).value).toBe(dam.id);
  });
});

const screenAnchor = (): HTMLElement => {
  const select = document.querySelector('select[id$="-anchor"]');
  if (!select) throw new Error('anchor select not found');
  return select as HTMLElement;
};

// ---------------------------------------------------------------------------
// Second pass: the four binding hooks the first pass left untouched.
// ---------------------------------------------------------------------------

afterEach(() => {
  vi.useRealTimers();
});

function makeSettingsProps(
  over: Partial<SettingsAndSyncScreenProps> = {}
): SettingsAndSyncScreenProps {
  return {
    snapshot: makeEmptySnapshot(),
    activeSpeciesName: 'Rabbit',
    storageStatus: null,
    backupStatus: null,
    openAddSpeciesOnMount: false,
    onConsumedOpenAddSpecies: vi.fn(),
    onUpdateSettings: vi.fn(),
    onSaveSpecies: vi.fn(),
    onDeleteSpecies: vi.fn(),
    onDownloadTimestampedSpeciesBackup: vi.fn(),
    ...over,
  };
}

/** `renderHook` re-invokes its callback on every render, so a builder inside it would hand the hook a
 * new props object (and a new snapshot) each time and re-run every effect forever. Build once here. */
function mountSettings(over: Partial<SettingsAndSyncScreenProps> = {}) {
  const props = makeSettingsProps(over);
  return { props, ...renderHook(() => useSettingsSyncBindings(props)) };
}

describe('useSettingsSyncBindings — preference form, notices and launchers', () => {
  it('keeps unsaved edits, merges clean fields and warns on a settings reload conflict', () => {
    const baseSnapshot = makeEmptySnapshot();
    const props = makeSettingsProps({
      snapshot: {
        ...baseSnapshot,
        settings: { ...baseSnapshot.settings, workspaceName: 'Old', breederName: 'Old Breeder' },
      },
    });
    const { result, rerender } = renderHook(
      ({ current }) => useSettingsSyncBindings(current),
      { initialProps: { current: props } }
    );

    act(() => result.current.setWorkspaceName('My Unsaved'));
    const next = makeSettingsProps({
      snapshot: {
        ...baseSnapshot,
        settings: {
          ...baseSnapshot.settings,
          workspaceName: 'Other Tab',
          breederName: 'Remote Breeder',
        },
      },
    });
    rerender({ current: next });

    expect(result.current.workspaceName).toBe('My Unsaved');
    expect(result.current.breederName).toBe('Remote Breeder');
    expect(result.current.savedError).toContain('another tab');
  });

  it('saves trimmed preferences and defaults a blank workspace name', () => {
    const props = makeSettingsProps();
    const { result } = renderHook(() => useSettingsSyncBindings(props));

    act(() => {
      result.current.setWorkspaceName('   ');
      result.current.setBreederName('  Kim  ');
      result.current.setBreederEmail('  kim@example.com ');
    });
    act(() =>
      result.current.handleSavePreferences({ preventDefault: vi.fn() } as unknown as FormEvent)
    );

    expect(props.onUpdateSettings).toHaveBeenCalledWith(
      expect.objectContaining({
        workspaceName: 'My Workspace',
        workspaceNameOnboarded: true,
        breederName: 'Kim',
        breederEmail: 'kim@example.com',
      })
    );
    expect(result.current.savedNotice).toContain('saved');
  });

  it('clears the saved notice after the settle window and on unmount', () => {
    vi.useFakeTimers();
    const props = makeSettingsProps();
    const { result, unmount } = renderHook(() => useSettingsSyncBindings(props));

    act(() => result.current.triggerSavedFeedback('Saved!'));
    expect(result.current.savedNotice).toBe('Saved!');
    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(result.current.savedNotice).toBeNull();

    act(() => result.current.triggerSavedFeedback('Again'));
    const clearSpy = vi.spyOn(window, 'clearTimeout');
    unmount();
    expect(clearSpy).toHaveBeenCalled();
  });

  it('ignores an invalid colour and stores a valid one upper-cased', () => {
    const props = makeSettingsProps();
    const { result } = renderHook(() => useSettingsSyncBindings(props));

    act(() => result.current.handleColorPick('lightPrimary', 'not-a-colour'));
    expect(props.onUpdateSettings).not.toHaveBeenCalled();

    act(() => result.current.handleColorPick('lightPrimary', '#aabbcc'));
    expect(props.onUpdateSettings).toHaveBeenCalledWith(
      { customColors: expect.objectContaining({ lightPrimary: '#AABBCC' }) },
      { silent: true }
    );

    act(() => result.current.handleApplyPreset({ lightPrimary: '#112233' }));
    expect(props.onUpdateSettings).toHaveBeenCalledWith({
      customColors: { lightPrimary: '#112233' },
    });
    act(() => result.current.handleResetColors());
    expect(props.onUpdateSettings).toHaveBeenCalledWith({ customColors: {} });
  });

  it('clears the breeder logo and reports it', () => {
    const props = makeSettingsProps();
    const { result } = renderHook(() => useSettingsSyncBindings(props));

    act(() => result.current.handleClearBreederLogo());

    expect(props.onUpdateSettings).toHaveBeenCalledWith(
      { breederLogoDataUrl: undefined },
      { silent: true }
    );
    expect(result.current.savedNotice).toContain('removed');
  });

  it('uploads a logo, reports a failed optimisation and ignores an empty pick', async () => {
    const props = makeSettingsProps();
    const { result } = renderHook(() => useSettingsSyncBindings(props));

    await act(async () => {
      await result.current.handleUploadBreederLogo({
        target: { files: [], value: '' },
      } as unknown as ChangeEvent<HTMLInputElement>);
    });
    expect(optimizerPorts.optimizeImageFile).not.toHaveBeenCalled();

    optimizerPorts.optimizeImageFile.mockRejectedValueOnce(new Error('bad image'));
    await act(async () => {
      await result.current.handleUploadBreederLogo({
        target: { files: [new File(['x'], 'logo.png')], value: '' },
      } as unknown as ChangeEvent<HTMLInputElement>);
    });
    expect(result.current.logoError).toBe(
      'Choose a JPG or PNG logo image.'
    );

    optimizerPorts.optimizeImageFile.mockResolvedValueOnce({
      thumbnailDataUrl: 'data:image/png;base64,AAAA',
      dataUrl: 'data:image/png;base64,BBBB',
    });
    await act(async () => {
      await result.current.handleUploadBreederLogo({
        target: { files: [new File(['x'], 'logo.png')], value: '' },
      } as unknown as ChangeEvent<HTMLInputElement>);
    });
    expect(props.onUpdateSettings).toHaveBeenCalledWith(
      { breederLogoDataUrl: 'data:image/png;base64,AAAA' },
      { silent: true }
    );
    expect(result.current.savedNotice).toContain('uploaded');
  });

  it('routes the About and Prompts launchers', () => {
    const onOpenAbout = vi.fn();
    const withAbout = mountSettings({ onOpenAbout });
    act(() => withAbout.result.current.handleOpenAboutTrigger());
    expect(onOpenAbout).toHaveBeenCalledTimes(1);
    withAbout.unmount();

    const withoutAbout = mountSettings();
    act(() => withoutAbout.result.current.handleOpenAboutTrigger());
    expect(withoutAbout.result.current.showInternalAboutModal).toBe(true);
    act(() => withoutAbout.result.current.handleOpenPromptsTrigger());
    expect(withoutAbout.result.current.showPromptsModal).toBe(true);
  });

  it('adds and removes alarm offsets without emptying the list', () => {
    const props = makeSettingsProps();
    const { result } = renderHook(() => useSettingsSyncBindings(props));

    const present = result.current.selectedAlarmOffsets[0];
    const absent = [5, 10, 30, 60, 120, 1440].find(
      (minutes) => !result.current.selectedAlarmOffsets.includes(minutes)
    )!;
    act(() => result.current.toggleAlarmOffset(absent));
    const added = (props.onUpdateSettings as ReturnType<typeof vi.fn>).mock.calls.at(-1)?.[0] as {
      calendarSync: { alarmMinutesBeforeList: number[] };
    };
    expect(added.calendarSync.alarmMinutesBeforeList).toContain(absent);

    act(() => result.current.toggleAlarmOffset(present));
    const kept = (props.onUpdateSettings as ReturnType<typeof vi.fn>).mock.calls.at(-1)?.[0] as {
      calendarSync: { alarmMinutesBeforeList: number[] };
    };
    // The last selected offset is never dropped: an empty alarm list is not a state the owner can mean.
    expect(kept.calendarSync.alarmMinutesBeforeList).toContain(present);
  });

  it('falls back to window.open for the Android releases when the bridge declines', () => {
    const openSpy = vi.spyOn(window, 'open').mockReturnValue(null);
    const { result } = mountSettings();

    act(() => result.current.openAndroidReleases());

    expect(bridgePorts.openExternalUrl).toHaveBeenCalled();
    expect(openSpy).toHaveBeenCalled();
    openSpy.mockRestore();
  });

  it('opens a section and toggles every section open and closed', () => {
    const { result } = mountSettings();

    act(() => result.current.jumpToSection('identity'));
    expect(result.current.subunitOpen.identity).toBe(true);

    act(() => result.current.handleToggleOpenAll());
    expect(result.current.isEverythingOpen).toBe(true);
    act(() => result.current.handleToggleOpenAll());
    expect(result.current.isEverythingOpen).toBe(false);
  });

  it('counts only the calendar breedings the store accepted', async () => {
    const writeCalendarBreeding = vi
      .fn()
      .mockResolvedValueOnce(true)
      .mockResolvedValueOnce(false);
    const saveCalendarAnimal = vi.fn(async () => 'new-animal-id');
    const { result } = mountSettings({ writeCalendarBreeding, saveCalendarAnimal });
    const row = {
      sire: null,
      sireName: 'Buck',
      dam: null,
      damName: 'Doe',
      bredDateIso: '2026-01-01',
      speciesName: 'Rabbit',
      status: 'Bred',
    } as unknown as Parameters<NonNullable<typeof result.current.onCreateCalendarBreedings>>[0][number];

    let created = 0;
    await act(async () => {
      created = await result.current.onCreateCalendarBreedings!([row, row]);
    });

    expect(created).toBe(1);
    expect(writeCalendarBreeding).toHaveBeenCalledTimes(2);
  });

  it('applies a pasted Google token and reports a refused one', async () => {
    const onConnectGoogleCalendar = vi.fn(async () => true);
    const { result } = mountSettings({ onConnectGoogleCalendar });

    act(() => result.current.setGoogleTokenDraft('   '));
    await act(async () => {
      await result.current.applyGoogleTokenDraft();
    });
    expect(calendarPorts.setGoogleCalendarAccessToken).not.toHaveBeenCalled();

    calendarPorts.setGoogleCalendarAccessToken.mockImplementationOnce(() => {
      throw new Error('token refused');
    });
    act(() => result.current.setGoogleTokenDraft('ya29.token'));
    await act(async () => {
      await result.current.applyGoogleTokenDraft();
    });
    expect(result.current.googleEventsError).toBe('token refused');

    act(() => result.current.setGoogleTokenDraft('ya29.good'));
    await act(async () => {
      await result.current.applyGoogleTokenDraft();
    });
    expect(onConnectGoogleCalendar).toHaveBeenCalled();
  });

  it('refuses to read Google events without a token', async () => {
    calendarPorts.getGoogleCalendarAccessToken.mockReturnValue(null);
    const { result } = mountSettings();

    await act(async () => {
      await result.current.readUpcomingGoogleEvents();
    });

    expect(result.current.googleEventsError).toBe('Connect Google Calendar first.');
  });

  it('opens the calendar review only when fetched events exist', () => {
    const { result } = mountSettings();

    act(() => result.current.reviewGoogleCalendarEvents());
    expect(result.current.calendarImportOpen).toBe(false);

    act(() =>
      result.current.setGoogleEvents([
        {
          id: 'e1',
          summary: 'Breeding',
          startIso: '2026-02-01',
          endIso: '2026-02-01',
          allDay: true,
        },
      ])
    );
    act(() => result.current.reviewGoogleCalendarEvents());
    expect(result.current.calendarImportOpen).toBe(true);
    expect(result.current.calendarImportEvents?.[0]?.id).toBe('e1');
  });

  it('downloads every Google Calendar event as one .ics file', async () => {
    calendarPorts.getGoogleCalendarAccessToken.mockReturnValue('tok-1');
    calendarPorts.fetchAllGoogleCalendarData.mockResolvedValueOnce({
      calendars: [{ id: 'primary', summary: 'Personal', primary: true }],
      events: [
        {
          id: 'evt-1',
          calendarId: 'primary',
          calendarSummary: 'Personal',
          summary: 'RAB - bred Buck x Dam',
          description: 'Bring records',
          allDay: true,
          startDate: '2026-12-04',
          endDate: '2026-12-05',
        },
      ],
    });
    const { result } = mountSettings();

    await act(async () => {
      await result.current.downloadGoogleCalendarIcs();
    });

    expect(ports.shareTextFileOrDownload).toHaveBeenCalledTimes(1);
    const call = ports.shareTextFileOrDownload.mock.calls[0][0];
    expect(call.filename).toBe('google-calendar.ics');
    expect(call.mimeType).toBe('text/calendar');
    expect(call.content).toContain('BEGIN:VCALENDAR\r\n');
    expect(call.content).toContain('UID:evt-1@primary');
    expect(call.content).toContain('DTSTART;VALUE=DATE:20261204');
    expect(call.content).toContain('DTEND;VALUE=DATE:20261205');
    expect(result.current.googleEvents).toHaveLength(1);
    expect(result.current.googleCalendarNotice).toContain('Saved 1 Google Calendar event');
  });

  it('reports a cancelled download and opens the review from Google without a file', async () => {
    calendarPorts.getGoogleCalendarAccessToken.mockReturnValue('tok-1');
    calendarPorts.fetchAllGoogleCalendarData.mockResolvedValue({
      calendars: [{ id: 'primary', summary: 'Personal', primary: true }],
      events: [
        {
          id: 'evt-2',
          calendarId: 'primary',
          calendarSummary: 'Personal',
          summary: 'Palpation check',
          allDay: false,
          startDateTime: '2026-12-04T09:30:00Z',
          endDateTime: '2026-12-04T10:00:00Z',
        },
      ],
    });
    ports.shareTextFileOrDownload.mockResolvedValueOnce('cancelled');
    const { result } = mountSettings();

    await act(async () => {
      await result.current.downloadGoogleCalendarIcs();
    });
    expect(result.current.googleCalendarNotice).toBe('Google Calendar download canceled.');

    await act(async () => {
      await result.current.importGoogleCalendarEvents();
    });
    expect(result.current.calendarImportOpen).toBe(true);
    expect(result.current.calendarImportEvents?.[0]).toMatchObject({
      id: 'primary:evt-2',
      summary: 'Palpation check',
      dateIso: '2026-12-04T09:30:00Z',
      allDay: false,
    });
  });

  it('refuses the Google download and import without a token and reports a read error', async () => {
    calendarPorts.getGoogleCalendarAccessToken.mockReturnValue(null);
    const { result } = mountSettings();
    await act(async () => {
      await result.current.downloadGoogleCalendarIcs();
    });
    expect(result.current.googleEventsError).toBe('Connect Google Calendar first.');
    await act(async () => {
      await result.current.importGoogleCalendarEvents();
    });
    expect(result.current.googleEventsError).toBe('Connect Google Calendar first.');

    calendarPorts.getGoogleCalendarAccessToken.mockReturnValue('tok-1');
    calendarPorts.fetchAllGoogleCalendarData.mockRejectedValueOnce(new Error('GOOGLE_AUTH_EXPIRED'));
    await act(async () => {
      await result.current.downloadGoogleCalendarIcs();
    });
    expect(result.current.googleEventsError).toBe(
      'The Google session expired; reconnect or paste a fresh access token.'
    );
  });

  it('opens the add-species modal on mount and consumes the request', () => {
    const onConsumedOpenAddSpecies = vi.fn();
    const { result } = mountSettings({
      openAddSpeciesOnMount: true,
      onConsumedOpenAddSpecies,
    });

    expect(result.current.showCustomSpeciesModal).toBe(true);
    expect(result.current.subunitOpen.species_standards).toBe(true);
    expect(onConsumedOpenAddSpecies).toHaveBeenCalledTimes(1);
  });
});

function makeFeedBatch(over: Partial<FeedBatch> = {}): FeedBatch {
  return {
    id: 'feed-1',
    species: 'Rabbit',
    brand: 'Copper Mill',
    productName: 'Grower Pellets',
    lotNumber: 'LOT-1',
    millCode: 'M-1',
    manufactureDateIso: '2026-01-01',
    purchaseDateIso: '2026-01-02',
    bagCount: 2,
    bagWeightValue: 50,
    bagWeightUnit: 'lbs',
    totalQuantity: 100,
    remainingQuantity: 80,
    lowStockThreshold: 10,
    supplierName: 'Feed Store',
    notes: '',
    createdAt: '2026-01-02T10:00:00.000Z',
    updatedAt: '2026-01-02T10:00:00.000Z',
    ...over,
  } as FeedBatch;
}

function makeFeedProps(over: Partial<FeedLedgerScreenProps> = {}): FeedLedgerScreenProps {
  const batch = makeFeedBatch();
  const snapshot = makeEmptySnapshot({
    animals: [makeAnimal('a1', { name: 'Amber', tattoo: 'A1' })],
    feedBatches: [batch],
    cages: [{ id: 'cage-1', label: 'Pen 1', section: 'Barn', species: 'Rabbit' } as never],
    breedings: [
      {
        id: 'br-1',
        species: 'Rabbit',
        sireId: 'a1',
        damId: 'a1',
        status: 'Bred',
        bredDateIso: '2026-01-01',
      } as never,
    ],
  });
  return {
    snapshot,
    activeData: activeDataFrom(snapshot, 'Rabbit', {
      feedBatches: [batch],
      cages: [{ id: 'cage-1', label: 'Pen 1', section: 'Barn', species: 'Rabbit' } as never],
      breedings: [
        {
          id: 'br-1',
          species: 'Rabbit',
          sireId: 'a1',
          damId: 'a1',
          status: 'Bred',
          bredDateIso: '2026-01-01',
        } as never,
      ],
    }),
    settings: snapshot.settings,
    onBackToHub: vi.fn(),
    onOpenAnimal: vi.fn(),
    onSaveFeedBatch: vi.fn(async () => true),
    onDeleteFeedBatch: vi.fn(),
    onLogFeedAllocation: vi.fn(async () => true),
    onDeleteFeedAllocation: vi.fn(),
    onRunBiosecurityPurge: vi.fn(async () => ({ purgedCount: 0, reclaimedBytes: 0 })),
    onUpdateSettings: vi.fn(),
    ...over,
  };
}

function mountFeed(over: Partial<FeedLedgerScreenProps> = {}) {
  const props = makeFeedProps(over);
  return { props, ...renderHook(() => useFeedLedgerBindings(props)) };
}

describe('useFeedLedgerBindings — batch, allocation and recall writes', () => {
  it('opens a blank batch and an edit draft from an existing batch', () => {
    const { result } = mountFeed();

    act(() => result.current.openNewBatchModal());
    expect(result.current.batchModalOpen).toBe(true);
    expect(result.current.batchDraft.brand).toBe('');

    act(() => result.current.openEditBatchModal(makeFeedBatch({ id: 'feed-9', brand: 'Mill Co' })));
    expect(result.current.batchDraft.id).toBe('feed-9');
    expect(result.current.batchDraft.brand).toBe('Mill Co');
  });

  it('recomputes the bag total unless the keeper edited it by hand', () => {
    const { result } = mountFeed();

    act(() => result.current.updateBagMath({ bagCount: '3', bagWeightValue: '40' }));
    expect(result.current.batchDraft.totalQuantity).toBe('120');

    act(() =>
      result.current.setBatchDraft((prev) => ({ ...prev, totalManuallyEdited: true }))
    );
    act(() => result.current.updateBagMath({ bagCount: '4' }));
    expect(result.current.batchDraft.totalQuantity).toBe('120');
  });

  it('refuses a batch with no brand or product and closes on a saved one', async () => {
    const props = makeFeedProps();
    const { result } = renderHook(() => useFeedLedgerBindings(props));

    await act(async () => {
      await result.current.handleSubmitBatch({ preventDefault: vi.fn() } as unknown as FormEvent);
    });
    expect(result.current.modalError).toContain('brand or product');
    expect(props.onSaveFeedBatch).not.toHaveBeenCalled();

    act(() => result.current.setBatchDraft((prev) => ({ ...prev, brand: 'Mill Co' })));
    await act(async () => {
      await result.current.handleSubmitBatch({ preventDefault: vi.fn() } as unknown as FormEvent);
    });
    expect(props.onSaveFeedBatch).toHaveBeenCalled();
    expect(result.current.batchModalOpen).toBe(false);
  });

  it('refuses an allocation whose cage is gone', async () => {
    const props = makeFeedProps();
    props.activeData = { ...props.activeData, cages: [] };
    const { result } = renderHook(() => useFeedLedgerBindings(props));

    act(() => {
      result.current.setAllocBatchId('feed-1');
      result.current.setAllocQty('5');
      result.current.setAllocTargetType('cage');
    });
    await act(async () => {
      await result.current.handleSubmitAllocation({ preventDefault: vi.fn() } as unknown as FormEvent);
    });
    expect(result.current.allocFeedback).toContain('Choose a target or switch target type to Whole Facility.');
    expect(props.onLogFeedAllocation).not.toHaveBeenCalled();
  });

  it('refuses an allocation with no batch to draw from', async () => {
    const emptySnapshot = makeEmptySnapshot();
    const props = makeFeedProps({
      snapshot: emptySnapshot,
      activeData: activeDataFrom(emptySnapshot, 'Rabbit', { feedBatches: [] }),
    });
    const { result } = renderHook(() => useFeedLedgerBindings(props));

    await act(async () => {
      await result.current.handleSubmitAllocation({ preventDefault: vi.fn() } as unknown as FormEvent);
    });
    expect(result.current.allocFeedback).toContain('Select a feed batch');
    expect(props.onLogFeedAllocation).not.toHaveBeenCalled();
  });

  it('guards the allocation form and resolves each target label', async () => {
    const props = makeFeedProps();
    const { result } = renderHook(() => useFeedLedgerBindings(props));

    act(() => {
      result.current.setAllocBatchId('feed-1');
      result.current.setAllocQty('0');
    });
    await act(async () => {
      await result.current.handleSubmitAllocation({ preventDefault: vi.fn() } as unknown as FormEvent);
    });
    expect(result.current.allocFeedback).toContain('greater than 0');

    act(() => {
      result.current.setAllocQty('5');
      result.current.setAllocTargetType('cage');
      result.current.setAllocTargetId('cage-1');
    });
    await act(async () => {
      await result.current.handleSubmitAllocation({ preventDefault: vi.fn() } as unknown as FormEvent);
    });
    expect(props.onLogFeedAllocation).toHaveBeenLastCalledWith(
      expect.objectContaining({ targetLabel: 'Pen 1 (Barn)' }),
      { syncLinkedCageFeed: true }
    );

    expect(result.current.allocQty).toBe('');
  });

  it('names a litter allocation after both parents', async () => {
    const { props, result } = mountFeed();

    act(() => {
      result.current.setAllocBatchId('feed-1');
      result.current.setAllocQty('5');
      result.current.setAllocTargetType('litter');
    });
    act(() => result.current.setAllocTargetId('br-1'));
    await act(async () => {
      await result.current.handleSubmitAllocation({ preventDefault: vi.fn() } as unknown as FormEvent);
    });

    expect(props.onLogFeedAllocation).toHaveBeenCalledWith(
      expect.objectContaining({
        targetType: 'litter',
        targetLabel: expect.stringContaining('×'),
      }),
      { syncLinkedCageFeed: false }
    );
  });

  it('names an animal allocation after its tattoo', async () => {
    const { props, result } = mountFeed();

    act(() => {
      result.current.setAllocBatchId('feed-1');
      result.current.setAllocQty('5');
      result.current.setAllocTargetType('animal');
    });
    act(() => result.current.setAllocTargetId('a1'));
    await act(async () => {
      await result.current.handleSubmitAllocation({ preventDefault: vi.fn() } as unknown as FormEvent);
    });

    expect(props.onLogFeedAllocation).toHaveBeenCalledWith(
      expect.objectContaining({ targetType: 'animal', targetLabel: 'Amber (A1)' }),
      { syncLinkedCageFeed: false }
    );
  });

  it('clears the recall editor only when the save succeeded', async () => {
    const props = makeFeedProps();
    const { result } = renderHook(() => useFeedLedgerBindings(props));

    act(() => {
      result.current.setRecallEditBatchId('feed-1');
      result.current.setRecallNoteDraft('check lot');
    });
    await act(async () => {
      await result.current.handleSaveRecallFlag(makeFeedBatch(), true, 'check lot');
    });
    expect(props.onSaveFeedBatch).toHaveBeenCalledWith(
      expect.objectContaining({ recallFlagged: true, recallNote: 'check lot' })
    );
    expect(result.current.recallEditBatchId).toBeNull();

    (props.onSaveFeedBatch as ReturnType<typeof vi.fn>).mockResolvedValueOnce(false);
    act(() => result.current.setRecallEditBatchId('feed-1'));
    await act(async () => {
      await result.current.handleSaveRecallFlag(makeFeedBatch(), false, '');
    });
    expect(result.current.recallEditBatchId).toBe('feed-1');
  });

  it('exports the ledger CSV under the species slug', async () => {
    const { result } = mountFeed();

    await act(async () => {
      await result.current.downloadFeedLedgerCsv();
    });

    const [fileName, , mimeType] = ports.downloadTextFile.mock.calls.at(-1) as unknown as [
      string,
      string,
      string,
    ];
    expect(fileName).toMatch(/^rabbit-feed-ledger-.*\.csv$/);
    expect(mimeType).toBe('text/csv');
  });

  it('copies a directory phone number and clears the tick after the window', async () => {
    vi.useFakeTimers();
    const { result } = mountFeed();

    await act(async () => {
      await result.current.handleCopyPhone('entry-1', '555-0100');
    });
    expect(ports.copyTextWithFallback).toHaveBeenCalledWith('555-0100');
    expect(result.current.copiedPhoneId).toBe('entry-1');

    act(() => {
      vi.advanceTimersByTime(2200);
    });
    expect(result.current.copiedPhoneId).toBeNull();
  });

  it('reports a failed tag scan and fills the draft from a good one', async () => {
    const { result } = mountFeed();

    await act(async () => {
      await result.current.handleTagPhotoSelected({
        target: { files: [], value: '' },
      } as unknown as ChangeEvent<HTMLInputElement>);
    });
    expect(feedOcrPorts.captureFeedTagWithPreCompressionOcr).not.toHaveBeenCalled();

    feedOcrPorts.captureFeedTagWithPreCompressionOcr.mockRejectedValueOnce(new Error('blurry tag'));
    await act(async () => {
      await result.current.handleTagPhotoSelected({
        target: { files: [new File(['x'], 'tag.png')], value: '' },
      } as unknown as ChangeEvent<HTMLInputElement>);
    });
    expect(result.current.modalError).toBe('blurry tag');

    feedOcrPorts.captureFeedTagWithPreCompressionOcr.mockResolvedValueOnce({
      parsed: { bestLotNumber: 'LOT-9', millCode: 'M-9', detectedBrand: 'Mill Co' },
      optimizedImage: {
        dataUrl: 'data:image/png;base64,AAAA',
        thumbnailDataUrl: 'data:image/png;base64,BBBB',
        mimeType: 'image/png',
        storedBytes: 10,
      },
      capturedDateIso: '2026-01-03',
      rawText: 'LOT-9',
      confidence: 0.9,
    });
    await act(async () => {
      await result.current.handleTagPhotoSelected({
        target: { files: [new File(['x'], 'tag.png')], value: '' },
      } as unknown as ChangeEvent<HTMLInputElement>);
    });
    expect(result.current.batchDraft.lotNumber).toBe('LOT-9');
    expect(result.current.batchDraft.brand).toBe('Mill Co');
  });

  it('re-seeds the allocation target when the target type changes', () => {
    const { result } = mountFeed();

    act(() => result.current.setAllocTargetType('animal'));
    expect(result.current.allocTargetId).toBe('a1');

    act(() => result.current.setAllocTargetType('general'));
    expect(result.current.allocTargetId).toBe('');
  });
});

const importPreview = {
  animals: [],
  conflicts: [],
  stagedPhotos: [],
  breedings: [],
  careLogs: [],
  cages: [],
  tasks: [],
  schemaDiagnosticReport: 'diagnostic report',
} as unknown as PlatformImportPreview;

function makeImporterProps(
  over: Partial<ExternalImporterPanelProps> = {}
): ExternalImporterPanelProps {
  return {
    snapshot: makeEmptySnapshot(),
    activeSpeciesName: 'Rabbit',
    onCommitImport: vi.fn(async () => undefined),
    ...over,
  };
}

const fileOf = (name: string, size: number): File => {
  const file = new File(['abc'], name);
  Object.defineProperty(file, 'size', { value: size });
  return file;
};

function mountImporter(over: Partial<ExternalImporterPanelProps> = {}) {
  const props = makeImporterProps(over);
  return { props, ...renderHook(() => useExternalImporterBindings(props)) };
}

describe('useExternalImporterBindings — staging, diagnostics and commit', () => {
  it('ignores an empty pick and refuses too many or oversized files', async () => {
    const { result } = mountImporter();

    await act(async () => {
      await result.current.handleStageFiles(null);
    });
    expect(result.current.stagedArchives).toEqual([]);

    const many = Array.from({ length: 30 }, (_, i) => fileOf(`f${i}.csv`, 10));
    await act(async () => {
      await result.current.handleStageFiles(many as unknown as FileList);
    });
    expect(result.current.parseError).toContain('up to');

    sanitize.validateUploadFileSize.mockReturnValueOnce({ ok: false, error: 'too large' });
    await act(async () => {
      await result.current.handleStageFiles([fileOf('big.zip', 10)] as unknown as FileList);
    });
    expect(result.current.parseError).toBe('too large');
  });

  it('stages a file, replaces a duplicate name and clears the OCR preview', async () => {
    const onClearExternalOcrPreview = vi.fn();
    const { result } = mountImporter({ onClearExternalOcrPreview });
    await act(async () => {
      await result.current.handleStageFiles([fileOf('herd.csv', 10)] as unknown as FileList);
    });
    expect(result.current.stagedArchives).toHaveLength(1);
    expect(onClearExternalOcrPreview).toHaveBeenCalled();

    await act(async () => {
      await result.current.handleStageFiles([fileOf('herd.csv', 20)] as unknown as FileList);
    });
    expect(result.current.stagedArchives).toHaveLength(1);
    expect(result.current.stagedArchives[0].bytes.byteLength).toBe(3);
  });

  it('shows the parser answer and its failure', async () => {
    ports.parseExternalImportOffThread.mockResolvedValueOnce(importPreview);
    const { result } = mountImporter();

    await act(async () => {
      await result.current.handleStageFiles([fileOf('herd.csv', 10)] as unknown as FileList);
    });
    await waitFor(() => expect(result.current.archivePreview).toBe(importPreview));

    ports.parseExternalImportOffThread.mockRejectedValueOnce(new Error('unreadable archive'));
    await act(async () => {
      await result.current.handleStageFiles([fileOf('other.csv', 10)] as unknown as FileList);
    });
    // IMP-620: the worker's own words are replaced by the app's sentence, file named.
    await waitFor(() =>
      expect(result.current.previewParseError).toBe(
        'Could not read "other.csv" as a spreadsheet: no readable table or JSON pedigree was found. Open it in a spreadsheet app to check it saves as CSV, then try again.'
      )
    );
    expect(result.current.previewParseError).not.toContain('unreadable archive');
  });

  it('copies the diagnostic report and falls back to manual copy', async () => {
    const { result } = mountImporter({
      externalOcrPreview: { key: 'k', preview: importPreview },
    });

    ports.copyTextWithFallback.mockResolvedValueOnce('unsupported' as never);
    await act(async () => {
      await result.current.handleCopyDiagnostic();
    });
    expect(result.current.manualCopyDiagnostic).toBe(true);

    ports.copyTextWithFallback.mockResolvedValueOnce('clipboard' as never);
    await act(async () => {
      await result.current.handleCopyDiagnostic();
    });
    expect(result.current.copiedReport).toBe(true);
  });

  it('downloads the starter template and reports a failed download', async () => {
    const { result } = mountImporter();

    await act(async () => {
      await result.current.handleDownloadStarterCsvTemplate();
    });
    expect(result.current.templateNotice).toContain('Downloaded');

    ports.downloadTextFile.mockRejectedValueOnce(new Error('no disk'));
    await act(async () => {
      await result.current.handleDownloadStarterCsvTemplate();
    });
    expect(result.current.parseError).toBe(
      'Could not save the starter spreadsheet to this device. Try the download again.'
    );
    expect(result.current.parseError).not.toContain('no disk');
  });

  it('records a column override, an ignore and a reset to the auto match', () => {
    const { result } = mountImporter();

    act(() => result.current.handleCsvColumnSelectionChange('herd.csv', 'Tag', 'tattoo', 'name'));
    expect(Object.values(result.current.csvColumnMapping)).toContain('name');

    act(() => result.current.handleCsvColumnSelectionChange('herd.csv', 'Tag', 'tattoo', ''));
    expect(Object.values(result.current.csvColumnMapping)).toContain('__ignore__');

    act(() => result.current.handleCsvColumnSelectionChange('herd.csv', 'Tag', 'tattoo', 'tattoo'));
    expect(result.current.csvColumnMapping).toEqual({});
  });

  it('commits a preview through the importer port', async () => {
    const onCommitImport = vi.fn(async () => undefined);
    const { result } = mountImporter({
      onCommitImport,
      externalOcrPreview: { key: 'k', preview: importPreview },
    });

    await act(async () => {
      await result.current.commitImportPreview();
    });

    expect(onCommitImport).toHaveBeenCalledWith(importPreview, [], {});
    expect(result.current.isImporting).toBe(false);
  });
});

describe('usePedigreeScreenBindings — the guards the screen suites cannot reach', () => {
  // Mounted per test through `mountPedigree` below, for the same stable-props reason as the others.

  const snapshot = makeCompactSampleSnapshot();
  const herd = snapshot.animals;
  const subject = herd[0];

  const makePedigreeProps = (over: Partial<PedigreeScreenProps> = {}): PedigreeScreenProps => ({
    activeData: activeDataFrom(snapshot, 'Rabbit'),
    allAnimals: herd,
    speciesProfiles: snapshot.speciesProfiles,
    settings: snapshot.settings,
    selectedSubjectId: subject?.id ?? null,
    generations: 3,
    onSelectSubject: vi.fn(),
    onChangeGenerations: vi.fn(),
    onOpenAnimalInHerd: vi.fn(),
    onToggleIncludePhotoOnPedigree: vi.fn(),
    onSaveAnimal: vi.fn(),
    onIgnoreConflicts: vi.fn(),
    onRestoreConflictAlert: vi.fn(),
    onLoadFullPhoto: vi.fn(async () => null),
    onLoadFullPhotosBatch: vi.fn(async () => ({})),
    onLoadPedigreeNeighborhood: vi.fn(async () => []),
    onCheckPedigreeBranchesHaveAncestors: vi.fn(async () => ({})),
    onUpdateBreederLogo: vi.fn(),
    ...over,
  });

  const mountPedigree = (over: Partial<PedigreeScreenProps> = {}) => {
    const props = makePedigreeProps(over);
    return { props, ...renderHook(() => usePedigreeScreenBindings(props)) };
  };

  it('ignores a keyboard pan with no viewport attached', () => {
    const { result } = mountPedigree();

    expect(() =>
      result.current.handleViewportKeyDown({ key: 'ArrowRight', preventDefault: vi.fn() } as never)
    ).not.toThrow();
  });

  it('ignores a history jump below the first entry', () => {
    const { result, props } = mountPedigree();

    act(() => result.current.handleJumpToHistoryIndex(-1));

    expect(props.onSelectSubject).not.toHaveBeenCalled();
  });

  it('draws no tree and opens no print modal without a subject', async () => {
    const empty = makeEmptySnapshot();
    const { result } = mountPedigree({
      activeData: activeDataFrom(empty, 'Rabbit'),
      allAnimals: [],
      selectedSubjectId: null,
    });

    expect(result.current.nodeCoords.size).toBe(0);
    expect(result.current.connectorPaths).toEqual([]);
    await act(async () => {
      await result.current.handleOpenPrintModal();
    });
    expect(result.current.showPrintModal).toBe(false);
  });

  it('clears a pending wheel settle timer when the hook unmounts', () => {
    vi.useFakeTimers();
    const { result, unmount } = mountPedigree();
    const viewport = document.createElement('div');
    Object.defineProperty(viewport, 'clientWidth', { configurable: true, value: 480 });
    Object.defineProperty(viewport, 'clientHeight', { configurable: true, value: 320 });
    result.current.viewportRef.current = viewport;

    act(() => result.current.applyZoomCentered(1.4, 10, 10, true));
    const clearSpy = vi.spyOn(window, 'clearTimeout');
    unmount();

    expect(clearSpy).toHaveBeenCalled();
  });
});
