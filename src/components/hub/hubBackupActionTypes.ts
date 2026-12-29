/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Parameter contract shared by the hub backup and restore action units.
 * PART 2 — FOR AI / DEVELOPERS: Extracted module; see parent panel/hook for wiring.
 */
import type { Dispatch, SetStateAction } from 'react';
import type { PreRestoreArchiveInspection } from '../../domain/archiveInspector';
import type { ImportSummaryLine } from '../../domain/importedAnimalCompleteness';
import type { AnimalPhoto, WorkspaceSnapshot } from '../../domain/models';
import type { UnpackedColdStoreBundle } from '../../domain/backupVaultMerge';
import type { useAsyncSubmitLock } from '@utils/useAsyncSubmitLock';
import type { PendingLargeRestore, PendingRestoreInspection, PendingRestorePassphrasePrompt } from './hubImportsTypes';
import type { HeavyZipExportGate, TierStoragePolicy, DeviceCapabilityTierNumber } from '@engine/primitives/deviceCapabilityProfile';

/** Metadata for a restore the keeper started; the File bytes and passphrase are never stored. */
export interface RestoreDraft {
  fileName: string;
  size: number;
  lastModified: number;
  mode: 'merge' | 'replace';
}

export interface useHubBackupActionsParams {
  activeDeviceTier: DeviceCapabilityTierNumber;
  activeTierPolicy: TierStoragePolicy;
  allPhotos: AnimalPhoto[];
  archiveExportLock: ReturnType<typeof useAsyncSubmitLock>;
  backupExportPassphrase: string;
  encryptBackupExport: boolean;
  /** True when the keeper chose to leave sample animals (and their children) out of backups. */
  excludeSampleDataFromBackups?: boolean;
  heavyZipGate: HeavyZipExportGate;
  /** False when the binder module is switched off, so no archive claims a binder it did not write. */
  includeBinders: boolean;
  /** Loads cold-store bundles so an export carries offloaded animals, photos and care logs. */
  loadColdStoreBundlesForExport?: (
    settings: WorkspaceSnapshot['settings']
  ) => Promise<{ bundles: UnpackedColdStoreBundle[]; unreadableCount: number }>;
  pendingRestoreInspection: PendingRestoreInspection;
  pendingRestorePassphrasePrompt: PendingRestorePassphrasePrompt;
  restoreCommitLock: ReturnType<typeof useAsyncSubmitLock>;
  setBackupError: Dispatch<SetStateAction<string | null>>;
  setBackupFeedback: Dispatch<SetStateAction<string | null>>;
  setImportError: Dispatch<SetStateAction<string | null>>;
  setImportFeedback: Dispatch<SetStateAction<string | null>>;
  /**
   * The restore's summary lines, handed to the card that outlives this panel. When a caller does not
   * pass it, the lines go to `importFeedback` as before, so no caller loses the words.
   */
  onRestoreSummary?: (lines: ImportSummaryLine[]) => void;
  /** Keeps the screen's rebuilt restore draft notice in step with saved or cleared metadata. */
  onRestoreDraftChange?: (draft: RestoreDraft | null) => void;
  setPendingHeavyZipExport: Dispatch<SetStateAction<"complete" | "photos" | null>>;
  setPendingLargeRestore: Dispatch<SetStateAction<PendingLargeRestore>>;
  setPendingRestoreInspection: Dispatch<SetStateAction<PendingRestoreInspection>>;
  setPendingRestorePassphrasePrompt: Dispatch<SetStateAction<PendingRestorePassphrasePrompt>>;
  setRestoreInspectBusy: Dispatch<SetStateAction<boolean>>;
  setZipExportBusy: Dispatch<SetStateAction<"complete" | "json" | "json-light" | "photos" | "csv" | null>>;
  sqliteExportLock: ReturnType<typeof useAsyncSubmitLock>;
  onHydrateSnapshotForExport?: ( targetSnapshot?: WorkspaceSnapshot, filterSpecies?: string ) => Promise<WorkspaceSnapshot>;
  onInspectSqliteRestoreBytes?: ( bytes: Uint8Array, fileName?: string ) => Promise<PreRestoreArchiveInspection>;
  /** Resolves with the import summary lines, when the import produced them. */
  onImportBackupArchive: ( bytes: Uint8Array, fileName: string, mode: 'merge' | 'replace' ) => Promise<ImportSummaryLine[] | undefined>;
  snapshot: WorkspaceSnapshot;
  onImportSqliteBytes: (bytes: Uint8Array) => Promise<void>;
  onImportJson: (jsonText: string, mode: 'merge' | 'replace') => Promise<ImportSummaryLine[] | undefined>;
  onExportSqliteBytes: () => Promise<Uint8Array | null>;
  recordBackupExport: ( format: 'zip' | 'sqlite' | 'json', fileName?: string ) => Promise<void> | void;
}
