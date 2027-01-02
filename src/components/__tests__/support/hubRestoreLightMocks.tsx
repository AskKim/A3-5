/**
 * @license
 * SPDX-FileCopyrightText: 2024-2026 AskKim
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Light contract mocks for the import/export hub backup and restore suites. The restore and backup
 * cases drive the real hub screen and its backup/import panels, but never the external importer,
 * OCR scanner, calendar importer, cold-store modal, exporters, vault panel, tidy panel or cloud
 * folder panel. Each stub keeps the same named export and prop contract and renders nothing.
 *
 * The port mocks keep the shapes the hub reads: platform bridge capabilities, the incoming-file
 * port, browser capability signals, the worker client exports, sync channel exports and the
 * exporter registry list.
 */
import type { WorkspaceSnapshot } from '../../../domain/models';
import {
  assessBrowserCompatibility,
  type BrowserFeatureSignals,
  type DeviceCapabilityTierNumber,
} from '../../../domain/deviceCapability';

export function HubExternalImportsSection() {
  return null;
}

export function HubCalendarImportSection() {
  return null;
}

export function QuickFileConverterPanel() {
  return null;
}

export function CalendarImportModal() {
  return null;
}

export function ColdStoreModal() {
  return null;
}

export function IncomingFileTriageDialog() {
  return null;
}

export function ExportersSection() {
  return null;
}

export function SampleDataNudges() {
  return null;
}

export function AnimalSubsetExportPanel() {
  return null;
}

export function UnifiedBackupVaultPanel() {
  return null;
}

export function TidyPanel() {
  return null;
}

export function CloudAppFolderSyncPanel() {
  return null;
}

export function PlatformBridgeProvider({ children }: { children?: unknown }) {
  return children ?? null;
}

export function usePlatformBridge() {
  return {
    getCapabilities: () => ({ canShareBinary: false }),
  };
}

export function getEffectiveOnlineStatus() {
  return true;
}

export function getIncomingFilePort() {
  return {
    isSupported: () => false,
    subscribe: () => () => undefined,
    readBytes: () => null,
    toFile: async () => null,
  };
}

const SIGNALS: BrowserFeatureSignals = {
  userAgent: 'Mozilla/5.0 (X11; Linux x86_64) Chrome/120.0.0.0 Safari/537.36',
  promiseSupported: true,
  indexedDbSupported: true,
  wasmSupported: true,
  moduleWorkerSupported: false,
  opfsSupported: true,
  directoryPickerSupported: true,
  persistStorageSupported: true,
  clipboardWriteSupported: true,
  webShareFilesSupported: false,
  webpEncodeSupported: true,
  createImageBitmapSupported: true,
  workerRuntimeDisabled: true,
};

export function detectCurrentBrowserCompatibility(assessment?: { tier?: DeviceCapabilityTierNumber }) {
  return assessBrowserCompatibility(SIGNALS, assessment?.tier ?? 5);
}

export function detectCurrentDeviceCapability() {
  return { tier: 5 as DeviceCapabilityTierNumber };
}

export function useDeviceCapability() {
  const assessment = detectCurrentDeviceCapability();
  return {
    assessment,
    browserCompatibility: detectCurrentBrowserCompatibility(assessment),
    homeDismissed: true,
    settingsDismissed: true,
    homeVisible: false,
    settingsVisible: false,
    canCloseOnHome: true,
    canCloseInSettings: true,
    dismissOnHome: () => undefined,
    reopenOnHome: () => undefined,
    dismissInSettings: () => undefined,
    reopenInSettings: () => undefined,
    refreshDetection: () => undefined,
  };
}

export function terminateIdleArchiveWorker() {
  return false;
}

export function buildImporterWorkerSnapshot(snapshot: WorkspaceSnapshot): WorkspaceSnapshot {
  const photos = snapshot.animalPhotos ?? [];
  if (photos.length === 0) return snapshot;
  return {
    ...snapshot,
    animalPhotos: photos.map((photo) => ({ ...photo, thumbnailDataUrl: '', dataUrl: '' })),
  };
}

async function lightWorkerStub() {
  throw new Error('Worker client is not used by this light hub mock');
}

export const buildCompleteBackupZipToOpfsTmpOffThread = lightWorkerStub;
export const buildPhotosOnlyZipToOpfsTmpOffThread = lightWorkerStub;
export const buildCompleteBackupZipOffThread = lightWorkerStub;
export const buildPhotosOnlyZipOffThread = lightWorkerStub;
export const parseBackupArchiveOffThread = lightWorkerStub;
export const parseExternalImportOffThread = lightWorkerStub;
export const buildSupportBundleZipOffThread = lightWorkerStub;
export const inspectBackupArchiveOffThread = lightWorkerStub;
export const isArchiveWorkerDisabled = () => false;
export const resetArchiveWorkerForTests = () => undefined;

export class EncryptedSyncPassphraseError extends Error {
  readonly code: 'PASSPHRASE_REQUIRED' | 'PASSPHRASE_INCORRECT';

  constructor(code: 'PASSPHRASE_REQUIRED' | 'PASSPHRASE_INCORRECT', message: string) {
    super(message);
    this.name = 'EncryptedSyncPassphraseError';
    this.code = code;
  }
}

export function supportsDirectoryPicker() {
  return true;
}

export const reauthorizeBackupSyncFolder = async () => null;
export const resumePersistedDirectorySyncIfGranted = async () => null;
export const shareOrDownloadFile = async () => 'downloaded' as const;
export const parseDeltaFileTextAsync = async () => ({ operations: [], wasEncrypted: false });
export const syncWithPickedDirectory = async () => ({
  folderName: 'Family Share',
  peerFilesRead: 0,
  incomingOps: [],
  encryptedPeersSkipped: 0,
  wroteEncrypted: false,
});

export const BUILTIN_NON_NATIVE_EXPORTERS: Array<{ id: string }> = [];
export const PLANNED_EXTERNAL_SCHEMA_TARGETS: Array<{ id: string }> = [];
export const EXTERNAL_EXPORTERS: Array<{ id: string }> = [];
export const runExternalExporter = async () => ({
  ok: false,
  message: 'Exporters are not used by this light hub mock',
});
