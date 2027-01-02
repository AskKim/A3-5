/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The shared types for the Imports panel and the backup restore locks it reads.
 * PART 2 — FOR AI / DEVELOPERS: Leaf module so the Imports sub-panels can import these types without
 * importing HubImportsPanel.tsx back (verify:layers forbids cycles).
 */
import type { Dispatch, FormEvent, RefObject, SetStateAction } from 'react';
import type { PreRestoreArchiveInspection } from '../../domain/archiveInspector';
import { EncryptedPayloadEnvelope } from '../../domain/encryptedExport';
import type { ConflictSelectionMap } from '../../domain/importers/conflictResolver';
import type {
  PlatformImportApplySummary,
  PlatformImportPreview,
} from '../../domain/importers/importerTypes';
import type { AnimalPhoto, BreedingRecord, WorkspaceSnapshot } from '../../domain/models';
import type { DeviceCapabilityController } from '../../app/ports/deviceCapabilityDetector';
import type { useAsyncSubmitLock } from '@utils/useAsyncSubmitLock';
import type { DeviceCapabilityTierNumber, TierStoragePolicy } from '@engine/primitives/deviceCapabilityProfile';

export type PendingLargeRestore =
  | { file: File; kind: "archive" | "sqlite"; mode?: "merge" | "replace" | undefined; }
  | null;

export type PendingRestoreInspection =
  | {
      inspection: PreRestoreArchiveInspection;
      mode: "merge" | "replace";
      jsonText?: string | undefined;
      archiveBytes?: Uint8Array<ArrayBufferLike> | undefined;
      sqliteBytes?: Uint8Array<ArrayBufferLike> | undefined;
    }
  | null;

export type PendingRestorePassphrasePrompt =
  | {
      fileName: string;
      sourceFormat: "json" | "zip";
      mode: "merge" | "replace";
      envelope: EncryptedPayloadEnvelope;
      passphrase: string;
      error: string | null;
    }
  | null;

export interface HubImportsPanelProps {
  activeDeviceTier: DeviceCapabilityTierNumber;
  activeTierPolicy: TierStoragePolicy;
  baseId: string;
  /** True only while the CSV reader module ships, so the native roster CSV door leaves with it. */
  csvImportEnabled: boolean;
  /** The app's own roster CSV picked above, staged into the spreadsheet reader below. */
  nativeCsvSeed: { key: string; file: File } | null;
  onNativeCsvFilePicked: (file: File | undefined) => void;
  handleBackupArchiveUpload: (file: File | undefined, mode: "merge" | "replace", skipTierCheck?: boolean) => Promise<void>;
  handleConfirmPendingRestore: () => Promise<void>;
  handleDecryptAndInspectBackup: (e: FormEvent<Element>) => Promise<void>;
  handleSqliteUpload: (file: File | undefined, skipTierCheck?: boolean) => Promise<void>;
  importError: string | null;
  importFeedback: string | null;
  importerPanelEnabled: boolean;
  isSqliteUnavailable: boolean;
  mergeFileRef: RefObject<HTMLInputElement | null>;
  ocrScannerEnabled: boolean;
  pendingLargeRestore: PendingLargeRestore;
  pendingRestoreInspection: PendingRestoreInspection;
  pendingRestorePassphrasePrompt: PendingRestorePassphrasePrompt;
  /** Rebuilt metadata after a reload; the file bytes and passphrase are never stored. */
  restoreDraft?: { fileName: string; size: number; lastModified: number; mode: "merge" | "replace"; } | null;
  onDiscardRestoreDraft?: () => void;
  platformImporterIds: string[];
  replaceFileRef: RefObject<HTMLInputElement | null>;
  restoreCommitLock: ReturnType<typeof useAsyncSubmitLock>;
  restoreInspectBusy: boolean;
  setPendingLargeRestore: Dispatch<SetStateAction<PendingLargeRestore>>;
  setPendingRestoreInspection: Dispatch<SetStateAction<PendingRestoreInspection>>;
  setPendingRestorePassphrasePrompt: Dispatch<SetStateAction<PendingRestorePassphrasePrompt>>;
  setStagedOcrPreview: Dispatch<SetStateAction<{ key: string; preview: PlatformImportPreview; } | null>>;
  showImportsSection: boolean;
  sqliteFileRef: RefObject<HTMLInputElement | null>;
  stagedOcrPreview: { key: string; preview: PlatformImportPreview; } | null;
  activeSpeciesName: string;
  deviceCapability?: DeviceCapabilityController;
  onApplyPlatformImport: ( preview: PlatformImportPreview, optimizedPhotos?: AnimalPhoto[], conflictSelections?: ConflictSelectionMap ) => Promise<PlatformImportApplySummary | void>;
  onRollbackImportBatch?: (batchId: string) => Promise<{
    ok: boolean;
    removedCount: number;
    keptBecauseReferenced: Array<{ id: string; name: string; reason: string }>;
    alreadyUndone?: boolean;
    error?: string;
  }>;
  /** A file was picked for the external importer, so the restore door's refusal must go. */
  onExternalImportAttempted: () => void;
  /** The external importer finished; the screen writes the sentence below into the section. */
  onExternalImportCommitted: (summary: PlatformImportApplySummary | null) => void;
  snapshot: WorkspaceSnapshot;
  /** Opens the calendar review dialog; it writes nothing until the keeper confirms a row. */
  onOpenCalendarImport: () => void;
  /** Opens the Recovery & Backups section from a full-storage refusal. */
  onOpenBackupSection?: () => void;
  /** Saves imported breeding/litter rows from the Litter Records CSV card. */
  onSaveImportedBreedings?: (records: BreedingRecord[]) => Promise<void>;
}
