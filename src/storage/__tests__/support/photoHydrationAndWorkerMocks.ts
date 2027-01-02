/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Light mocks and shared fixture for the photo hydration and worker suite. The fixture keeps the
 * same photo and snapshot shape; the mocks keep the contracts the tested code calls while cutting
 * the binder, CSV, backup barrel, crash logger, storage protection, local sync and OPFS metadata paths.
 */
import { vi } from 'vitest';
import type { AnimalPhoto, WorkspaceSnapshot } from '../../../domain/models';
import { makeCompactSampleSnapshot } from '../../../domain/__tests__/testFixtures';
import { createCrashLoggerMock } from './cloudAppFolderSyncMocks';
import {
  configureWebFileBridge,
  configureWebFileRuntime,
} from '../../../utils/webFileActionsConfig';
import {
  isOpfsSupported,
  markTempOpfsFileActive,
  readTempOpfsFileAsBlob,
  removeTempOpfsFile,
  unmarkTempOpfsFileActive,
  writeTempOpfsFile,
  writeTempOpfsFileStreamed,
} from '../../../storage/opfsTempStream';

export async function sx() {
  const envelope = await import('../../../domain/syncAndExports/backupEnvelope');
  const parse = await import('../../../domain/syncAndExports/parseBackup');
  return {
    exportWorkspaceBackupJson: envelope.exportWorkspaceBackupJson,
    generateWorkspaceBackupJsonChunks: envelope.generateWorkspaceBackupJsonChunks,
    parseWorkspaceBackupJsonWithStamp: parse.parseWorkspaceBackupJsonWithStamp,
  };
}

export function bd() {
  return { generateSpeciesBinderHtml: () => '<!doctype html><html><body></body></html>' };
}

export function cs() {
  return { exportAnimalsCsv: () => 'id,name\n' };
}

export function fb() {
  return {};
}

export function bs() {
  return {};
}

export function cr() {
  return createCrashLoggerMock();
}

function isIosBrowser(): boolean {
  if (typeof navigator === 'undefined') return false;
  const hasMsStream =
    typeof window !== 'undefined' &&
    Boolean((window as unknown as { MSStream?: unknown }).MSStream);
  const ua = navigator.userAgent || '';
  const isTraditionalIos = /iPad|iPhone|iPod/.test(ua) && !hasMsStream;
  const uaDataPlatform =
    (navigator as unknown as { userAgentData?: { platform?: string } }).userAgentData?.platform ?? '';
  const isMacPlatform = uaDataPlatform === 'macOS' || /Macintosh/i.test(ua);
  const isIpadOsDesktopUa =
    isMacPlatform && typeof navigator.maxTouchPoints === 'number' && navigator.maxTouchPoints > 1;
  return isTraditionalIos || isIpadOsDesktopUa;
}

function isStandalonePwa(): boolean {
  if (typeof window === 'undefined') return false;
  const legacyStandalone =
    (window.navigator as unknown as { standalone?: boolean }).standalone === true;
  if (legacyStandalone) return true;
  try {
    if (typeof window.matchMedia === 'function') {
      return window.matchMedia('(display-mode: standalone)').matches;
    }
  } catch {
    // Ignore unsupported matchMedia in legacy WebViews
  }
  return false;
}

export function aw() {
  return {
    initializePedigreeRuntimeDefaults: () => {
      configureWebFileBridge({
        isNativeWrapper: () => false,
        exportOrShareBinary: async () => ({ ok: false, error: 'Native export bridge not configured.' }),
      });
      configureWebFileRuntime({
        onDiagnosticEvent: () => undefined,
        acquireForegroundTransferLease: () => () => undefined,
        isIosBrowser: () => isIosBrowser(),
        isStandalonePwa: () => isStandalonePwa(),
        opfsTemp: {
          isSupported: () => isOpfsSupported(),
          markActive: (fileName) => markTempOpfsFileActive(fileName),
          unmarkActive: (fileName) => unmarkTempOpfsFileActive(fileName),
          readAsBlob: (fileName) => readTempOpfsFileAsBlob(fileName),
          remove: (fileName) => removeTempOpfsFile(fileName),
          write: (prefix, payload, ext, opts) => writeTempOpfsFile(prefix, payload, ext, opts),
          writeStreamed: (prefix, ext, writer, opts) =>
            writeTempOpfsFileStreamed(prefix, ext, writer, opts),
        },
      });
    },
  };
}

export function sp() {
  return {
    isIosBrowser,
    isStandalonePwa,
    configureStorageProtectionBridge: () => undefined,
    configureCapturedIdeasBackingStore: () => undefined,
    writeIosStorageBridgeMissingKnown: () => undefined,
    recordServerDateHeaderSkew: () => null,
    clearStorageFullKnown: () => undefined,
    listRollingSnapshotBackups: async () => [],
    loadRollingSnapshotBackup: async () => null,
    isQuotaExceededError: (error: unknown) =>
      Boolean(error && typeof error === 'object' && (error as { name?: string }).name === 'QuotaExceededError'),
    reportStorageWriteFailure: () => undefined,
    getEffectiveOnlineStatus: () => true,
    getBrowserOnlineStatus: () => true,
    getAdjustedNowIsoUtc: () => new Date().toISOString(),
  };
}

export function ls() {
  return {
    pushBackupPayloadToSyncFolder: async () => ({ ok: false, skippedReason: 'unsupported' }),
  };
}

export function dc() {
  return {
    detectCurrentDeviceCapability: () => ({ tier: 3 }),
    isArchiveWorkerDisabled: () => true,
  };
}

export function bst() {
  return {
    hasNonTestingWorkspaceData: (snapshot: WorkspaceSnapshot) =>
      (snapshot.animals?.length ?? 0) > 0 || (snapshot.animalPhotos?.length ?? 0) > 0,
    hasWorkspaceDataToProtect: (snapshot: WorkspaceSnapshot) =>
      (snapshot.animals?.length ?? 0) > 0 || (snapshot.animalPhotos?.length ?? 0) > 0,
  };
}

export function makeTestSnapshot(): WorkspaceSnapshot {
  const sample = makeCompactSampleSnapshot();
  const settings = sample.settings;
  const rabbitPhoto: AnimalPhoto = {
    id: 'photo-rabbit-1',
    species: 'Rabbit',
    animalId: 'a-rabbit-1',
    isPrimary: true,
    sortOrder: 0,
    caption: 'Front pose',
    originalFileName: 'clover.jpg',
    mimeType: 'image/png',
    width: 1,
    height: 1,
    originalBytes: 1000,
    storedBytes: 68,
    thumbnailDataUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
    dataUrl:
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
    createdAt: '2025-01-01T00:00:00.000Z',
    updatedAt: '2025-01-01T00:00:00.000Z',
  };
  const goatPhoto: AnimalPhoto = {
    id: 'photo-goat-1',
    species: 'Goat',
    animalId: 'a-goat-1',
    isPrimary: true,
    sortOrder: 0,
    caption: 'Dairy stand',
    originalFileName: 'daisy.jpg',
    mimeType: 'image/png',
    width: 1,
    height: 1,
    originalBytes: 1200,
    storedBytes: 68,
    thumbnailDataUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
    dataUrl:
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
    createdAt: '2025-01-01T00:00:00.000Z',
    updatedAt: '2025-01-01T00:00:00.000Z',
  };

  return {
    settings,
    speciesProfiles: sample.speciesProfiles.slice(0, 2),
    animals: [
      {
        id: 'a-rabbit-1',
        species: 'Rabbit',
        name: 'Clover',
        tattoo: 'CLV1',
        breed: 'Holland Lop',
        variety: 'Broken Tort',
        sex: 'Female',
        birthDateIso: '2024-03-01',
        sireId: '',
        damId: '',
        weightGrams: 1650,
        status: 'Active',
        archived: false,
        needsAttention: false,
        legsCount: 0,
        registrationNumber: '',
        grandChampionNumber: '',
        cageLocation: 'R-1',
        breederName: 'Tester',
        ownerName: 'Tester',
        genotype: [],
        genotypeRaw: '',
        notes: '',
        createdAt: '2025-01-01T00:00:00.000Z',
        updatedAt: '2025-01-01T00:00:00.000Z',
      },
      {
        id: 'a-goat-1',
        species: 'Goat',
        name: 'Daisy',
        tattoo: 'DSY1',
        breed: 'Nigerian Dwarf',
        variety: 'Chamoisee',
        sex: 'Female',
        birthDateIso: '2023-04-12',
        sireId: '',
        damId: '',
        weightGrams: 28000,
        status: 'Active',
        archived: false,
        needsAttention: false,
        legsCount: 0,
        registrationNumber: '',
        grandChampionNumber: '',
        cageLocation: 'G-1',
        breederName: 'Tester',
        ownerName: 'Tester',
        genotype: [],
        genotypeRaw: '',
        notes: '',
        createdAt: '2025-01-01T00:00:00.000Z',
        updatedAt: '2025-01-01T00:00:00.000Z',
      },
    ],
    animalPhotos: [rabbitPhoto, goatPhoto],
    cages: [],
    breedings: [],
    tasks: [],
    careLogs: [],
    shows: [],
    feedBatches: [],
    feedAllocations: [],
  };
}


export function cg() {
  return {
    reconcileCarrierTraitLists: (
      suspected: string[] = [],
      confirmed: string[] = [],
      cleared: string[] = []
    ) => ({
      suspectedCarrierOf: [...new Set(suspected.filter(Boolean))],
      confirmedCarrierOf: [...new Set(confirmed.filter(Boolean))],
      clearedCarrierOf: [...new Set(cleared.filter(Boolean))],
    }),
  };
}

export function ge() {
  return {
    parseGenotypeString: (raw: string) => {
      const text = (raw || '').trim();
      if (!text) return [];
      return text
        .split(/\s+/)
        .filter(Boolean)
        .map((token) => ({
          locus: token[0] || '_',
          allele1: token[1] || '_',
          allele2: token[2] || '_',
        }));
    },
    formatGenotypeArray: (pairs: Array<{ allele1?: string; allele2?: string }> = []) =>
      pairs
        .filter((p) => p.allele1 || p.allele2)
        .map((p) => `${p.allele1 || '_'}${p.allele2 || '_'}`)
        .join(' '),
  };
}
