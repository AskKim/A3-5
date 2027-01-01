/**
 * @license
 * SPDX-FileCopyrightText: 2024-2026 AskKim
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Shared mocks, fixtures and hooks for the components binding residual suites.
 */
import { afterEach, beforeEach, vi } from 'vitest';
import type { PreRestoreArchiveInspection } from '../../domain/archiveInspector';
import type { GoogleCalendarDataSnapshot } from '@app/pedigreeCalendarClient';
import type { PlatformImportPreview } from '../../domain/importers/importerTypes';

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

vi.mock('@askkim/pedigree-host/utils/webFileActions.ts', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@askkim/pedigree-host/utils/webFileActions.ts')>()),
  downloadTextFile: ports.downloadTextFile,
  copyTextWithFallback: ports.copyTextWithFallback,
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

export const inspection = {
  fileName: 'backup.zip',
  sourceFormat: 'zip',
  animalCount: 2,
  activeAnimalCount: 2,
  archivedAnimalCount: 0,
} as unknown as PreRestoreArchiveInspection;

export const heavyGate = (requiresConfirmation: boolean) => ({
  requiresConfirmation,
  title: 'Large archive',
  body: 'This device is low on memory.',
  advice: 'Use the JSON backup instead.',
});

export const fileWithSize = (name: string, size: number): File => {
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

export const importPreview = {
  animals: [],
  conflicts: [],
  stagedPhotos: [],
  breedings: [],
  careLogs: [],
  cages: [],
  tasks: [],
  schemaDiagnosticReport: 'diagnostic report',
} as unknown as PlatformImportPreview;

export function setupBindingResidualsHooks(): void {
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


  afterEach(() => {
    vi.useRealTimers();
  });
}

export { ports, calendarPorts, bridgePorts, optimizerPorts, feedOcrPorts, sanitize, homeScreen };
