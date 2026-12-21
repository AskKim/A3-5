/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The imports section — the section banner, native system imports with their encrypted-archive prompt and dry-run inspector, and the external format importers with the paper OCR scanner.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Section extracted verbatim from `ImportExportHubScreen.tsx` on 2026-12-02 (IMP-572). The screen
 * owns every handler, lock and piece of state; this module renders the same element tree in the
 * same order and keeps the same guards and formatting.
 */
import { Archive, CalendarDays, CheckCircle2, Database, Loader2, Lock, Upload } from 'lucide-react';

import type { PreRestoreArchiveInspection } from '../../domain/archiveInspector';
import { hasWorkspaceDataToProtect } from '../../domain/backupStatus';
import { EncryptedPayloadEnvelope } from '../../domain/encryptedExport';
import { formatByteSizePure } from '../../domain/imageOptimizationSpec';
import type { ConflictSelectionMap } from '../../domain/importers/conflictResolver';
import type {
  PlatformImportApplySummary,
  PlatformImportPreview,
} from '../../domain/importers/importerTypes';
import { AnimalPhoto, WorkspaceSnapshot } from '../../domain/models';
import { DeviceCapabilityController } from '../../app/ports/deviceCapabilityDetector';
import { ExternalImporterPanel } from '../ExternalImporterPanel';
import { StarterCsvTemplateButton } from '../external-importer/ArchiveStagingSection';
import {
  describeExternalImportFailure,
  downloadStarterCsvTemplateFile,
} from '../external-importer/useExternalImporterBindings';
import { SaveFailureNotice } from '../SaveFailureNotice';
import { PedigreeOcrScannerPanel } from '../PedigreeOcrScannerPanel';
import { countLabel } from './HubHeader';
import { useEffect, useRef, useState } from 'react';
import type { Dispatch, FormEvent, RefObject, SetStateAction } from 'react';
import type { useAsyncSubmitLock } from '../../utils/useAsyncSubmitLock';
import type { DeviceCapabilityTierNumber, TierStoragePolicy } from '../../engine/primitives/deviceCapabilityProfile';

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

const HUB_CLASS_1 =
  'min-h-[44px] px-3.5 py-2.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-xs font-semibold hover:bg-[var(--workspace-subtle)] disabled:opacity-55 disabled:cursor-not-allowed inline-flex items-center justify-center gap-1.5';
const HUB_CLASS_2 =
  'font-mono font-semibold tabular-nums text-[var(--workspace-ink)]';
const HUB_CLASS_3 =
  'text-[var(--workspace-muted)]';
const HUB_CLASS_4 =
  'w-4 h-4 text-[var(--workspace-sage)] shrink-0';
const HUB_CLASS_5 =
  'text-[11px] text-[var(--workspace-muted)]';
const HUB_CLASS_6 =
  'font-semibold text-[var(--workspace-ink)]';
const HUB_CLASS_7 =
  'text-[11px] font-mono font-semibold uppercase tracking-wider text-[var(--workspace-sage)]';
const HUB_CLASS_8 =
  'text-[var(--workspace-ink)]';
const HUB_CLASS_9 =
  'flex flex-wrap items-center gap-2';
const HUB_CLASS_10 =
  'text-xs text-[var(--workspace-muted)] leading-relaxed';
const HUB_CLASS_11 =
  'font-display text-lg font-semibold';
const HUB_CLASS_12 =
  'w-4 h-4 shrink-0';

const STAT_CARD_CLASS =
  'p-2.5 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)]';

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
  /** A file was picked for the external importer, so the restore door's refusal must go. */
  onExternalImportAttempted: () => void;
  /** The external importer finished; the screen writes the sentence below into the section. */
  onExternalImportCommitted: (summary: PlatformImportApplySummary | null) => void;
  snapshot: WorkspaceSnapshot;
  /** Opens the calendar review dialog; it writes nothing until the keeper confirms a row. */
  onOpenCalendarImport: () => void;
}

/**
 * The one sentence that says an external import worked, with the counts the herd actually gained.
 *
 * Only what the merge added is named, so a weight that arrived on an animal is a number a keeper can
 * read instead of a zero. A file whose rows are already here gains nothing, and that case says the
 * file is already in the herd rather than printing a row of zeros.
 */
export function describeImportApplied(summary: PlatformImportApplySummary | null): string {
  const platform = summary?.platformName?.trim() || 'The spreadsheet';
  if (!summary) {
    return `Import worked. ${platform} is in your herd now.`;
  }
  const gained: string[] = [];
  const add = (count: number, one: string, many: string) => {
    if (count > 0) gained.push(`${count.toLocaleString()} ${count === 1 ? one : many}`);
  };
  add(summary.animalCount, 'animal', 'animals');
  add(summary.weightCount, 'weight', 'weights');
  add(summary.recordCount, 'record', 'records');
  if (gained.length === 0) {
    return 'Import worked. Every row in this file already exists in your herd.';
  }
  const listed =
    gained.length === 1 ? gained[0] : `${gained.slice(0, -1).join(', ')} and ${gained[gained.length - 1]}`;
  return `Import worked: ${listed} added from ${platform}.`;
}

export function HubImportsPanel({
  activeSpeciesName,
  deviceCapability,
  onApplyPlatformImport,
  onExternalImportAttempted,
  onExternalImportCommitted,
  onOpenCalendarImport,
  snapshot,
  activeDeviceTier,
  activeTierPolicy,
  baseId,
  csvImportEnabled,
  nativeCsvSeed,
  onNativeCsvFilePicked,
  handleBackupArchiveUpload,
  handleConfirmPendingRestore,
  handleDecryptAndInspectBackup,
  handleSqliteUpload,
  importError,
  importFeedback,
  importerPanelEnabled,
  isSqliteUnavailable,
  mergeFileRef,
  ocrScannerEnabled,
  pendingLargeRestore,
  pendingRestoreInspection,
  pendingRestorePassphrasePrompt,
  platformImporterIds,
  replaceFileRef,
  restoreCommitLock,
  restoreInspectBusy,
  setPendingLargeRestore,
  setPendingRestoreInspection,
  setPendingRestorePassphrasePrompt,
  setStagedOcrPreview,
  showImportsSection,
  sqliteFileRef,
  stagedOcrPreview,
}: HubImportsPanelProps) {
  // A refused file leaves the reason under the keeper's keyboard: the alert takes focus, so the next
  // Tab reaches the Merge and Restore doors instead of jumping back to the top of the page. Focusing
  // only on a change keeps a section switch from stealing focus.
  const [ownExportStaged, setOwnExportStaged] = useState(false);
  const [showAllDroppedAnimals, setShowAllDroppedAnimals] = useState(false);
  const [showAllMatchedPhotos, setShowAllMatchedPhotos] = useState(false);
  const [starterTemplateNotice, setStarterTemplateNotice] = useState<string | null>(null);
  const [starterTemplateError, setStarterTemplateError] = useState<string | null>(null);

  // The same download and notice as 2B, beside the Import Herd (.CSV) door that takes the sheet.
  const handleDownloadStarterCsvTemplate = async () => {
    setStarterTemplateError(null);
    setStarterTemplateNotice(null);
    try {
      setStarterTemplateNotice(
        await downloadStarterCsvTemplateFile('', activeSpeciesName, snapshot)
      );
    } catch (err: unknown) {
      // The keeper reads this failure in the 2A alert sentence below; nothing else is logged here.
      setStarterTemplateError(describeExternalImportFailure('template', '', err));
    }
  };
  const importAlertRef = useRef<HTMLDivElement | null>(null);
  const lastImportErrorRef = useRef<string | null>(importError);
  useEffect(() => {
    if (importError && importError !== lastImportErrorRef.current) {
      importAlertRef.current?.focus();
    }
    lastImportErrorRef.current = importError;
  }, [importError]);

  // The preview's confirm row sits below the fold at 390: bring it into view when the preview opens,
  // so the keeper can act without hunting for it. The words and the order do not change.
  const confirmRowRef = useRef<HTMLDivElement | null>(null);
  const hadInspectionRef = useRef(Boolean(pendingRestoreInspection));
  useEffect(() => {
    if (pendingRestoreInspection && !hadInspectionRef.current) {
      confirmRowRef.current?.scrollIntoView?.({ block: 'center' });
    }
    hadInspectionRef.current = Boolean(pendingRestoreInspection);
  }, [pendingRestoreInspection]);

  // Cancel sends focus back to the door that opened the preview.
  const mergeButtonRef = useRef<HTMLButtonElement | null>(null);
  const replaceButtonRef = useRef<HTMLButtonElement | null>(null);
  const nativeCsvFileRef = useRef<HTMLInputElement | null>(null);
  const cancelInspection = () => {
    const mode = pendingRestoreInspection?.mode;
    setPendingRestoreInspection(null);
    (mode === 'merge' ? mergeButtonRef : replaceButtonRef).current?.focus();
  };

  const droppedAnimals =
    pendingRestoreInspection?.inspection.replaceImpact?.droppedAnimals ?? [];
  const droppedAnimalNames = droppedAnimals.map((animal) =>
    animal.registrationNumber ? `${animal.name} (${animal.registrationNumber})` : animal.name
  );
  const droppedPreview = droppedAnimalNames.slice(0, 3);
  const droppedRestCount = droppedAnimalNames.length - droppedPreview.length;

  const matchedPhotoNames =
    pendingRestoreInspection?.inspection.mergeImpact?.matchedPhotoNames ?? [];
  const matchedPhotoPreview = matchedPhotoNames.slice(0, 3);
  const matchedPhotoRestCount = matchedPhotoNames.length - matchedPhotoPreview.length;

  useEffect(() => {
    setShowAllDroppedAnimals(false);
    setShowAllMatchedPhotos(false);
  }, [pendingRestoreInspection]);

  return (
    <>
{/* SECTION 02 — IMPORTS (NATIVE SYSTEM FIRST, THEN EXTERNAL PLATFORMS) */}
{/* =================================================================== */}
{showImportsSection && (
  <section
    id="hub-section-imports"
    aria-labelledby={`${baseId}-imports-heading`}
    className="space-y-6"
  >
    {/* Section Header Banner */}
    <div className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-5 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--workspace-border)] pb-4">
        <div className="space-y-1">
          <div className={HUB_CLASS_7}>
            Section 02 · Native First, Then External Formats
          </div>
          <h2 id={`${baseId}-imports-heading`} className="font-display text-xl sm:text-2xl font-semibold">
            Imports
          </h2>
          <p className={HUB_CLASS_10}>
            Restore or merge native Pedigree backup files first, or import records
            from the external platforms below.
          </p>
        </div>
        <Upload className="w-5 h-5 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
      </div>

      {importError && (
        <div
          ref={importAlertRef}
          role="alert"
          tabIndex={-1}
          className="p-3 rounded-xl bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)] text-xs text-[var(--workspace-ink)] font-medium"
        >
          {importError}
        </div>
      )}

      {importFeedback && !importError && (
        <div
          role="status"
          aria-live="polite"
          className="p-3 rounded-xl bg-[var(--workspace-sage-tint)] border border-[var(--workspace-sage)] text-xs whitespace-pre-line"
        >
          {importFeedback}
        </div>
      )}

      <SaveFailureNotice scope="import" />

      {/* Part 2A: Native System Imports */}
      <div className="space-y-4">
        <div className="space-y-0.5">
          <h3 className={HUB_CLASS_11}>
            2A · Native Restore, Merge &amp; Herd CSV
          </h3>
          <p className="text-xs text-[var(--workspace-muted)]">
            Inspect and restore native <span className="font-mono">.JSON</span>,{' '}
            <span className="font-mono">.ZIP</span> (Complete or Photos-Only), or raw{' '}
            <span className="font-mono">.SQLITE</span> backups. Import the app’s own Herd
            (<span className="font-mono">.CSV</span>) here; other programs’ spreadsheets
            go in 2B below.
          </p>
        </div>

        {activeDeviceTier <= 2 && (
          <div className="p-3 rounded-xl bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)] text-[11px] text-[var(--workspace-ink)] space-y-1">
            <div className="font-semibold">
              Tier {activeDeviceTier} Low-Memory Restore Caution (Recommended ≤{' '}
              {formatByteSizePure(activeTierPolicy.maxSafeImportBytesHint)})
            </div>
            <p className={HUB_CLASS_3}>
              Large raw .ZIP, .JSON, or .SQLITE restores decode photos and database buffers
              simultaneously in browser RAM. Close other tabs before restoring files above{' '}
              {formatByteSizePure(activeTierPolicy.maxSafeImportBytesHint)}.
            </p>
          </div>
        )}

        {pendingLargeRestore && (
          <div
            role="alert"
            className="p-3.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-terracotta)] text-xs space-y-2"
          >
            <div className={HUB_CLASS_6}>
              Large Restore Warning ({formatByteSizePure(pendingLargeRestore.file.size)})
            </div>
            <p className={HUB_CLASS_5}>
              &ldquo;{pendingLargeRestore.file.name}&rdquo; exceeds this Tier{' '}
              {activeDeviceTier} device&rsquo;s{' '}
              {formatByteSizePure(activeTierPolicy.maxSafeImportBytesHint)} comfort ceiling.
              Close other browser tabs first, or proceed anyway?
            </p>
            <div className={HUB_CLASS_9}>
              <button
                type="button"
                onClick={() => {
                  const pending = pendingLargeRestore;
                  setPendingLargeRestore(null);
                  if (pending.kind === 'sqlite') {
                    void handleSqliteUpload(pending.file, true);
                  } else {
                    void handleBackupArchiveUpload(
                      pending.file,
                      pending.mode || 'replace',
                      true
                    );
                  }
                }}
                className="min-h-[40px] sm:min-h-[36px] px-3 py-1.5 rounded-lg bg-[var(--workspace-terracotta-button)] text-white text-[11px] font-semibold"
              >
                Proceed with Restore
              </button>
              <button
                type="button"
                onClick={() => setPendingLargeRestore(null)}
                className="min-h-[40px] sm:min-h-[36px] px-3 py-1.5 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-[11px]"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <input
            ref={mergeFileRef}
            type="file"
            accept=".json,.zip,application/json,application/zip"
            className="hidden"
            onChange={(e) => {
              void handleBackupArchiveUpload(e.target.files?.[0], 'merge');
              e.target.value = '';
            }}
          />
          <button
            ref={mergeButtonRef}
            type="button"
            disabled={restoreInspectBusy || restoreCommitLock.isSubmitting}
            onClick={() => mergeFileRef.current?.click()}
            className="min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold disabled:opacity-55 disabled:cursor-not-allowed inline-flex items-center justify-center gap-1.5"
          >
            <Upload className={HUB_CLASS_12} aria-hidden="true" />
            <span>Merge (.JSON / .ZIP)</span>
          </button>

          <input
            ref={replaceFileRef}
            type="file"
            accept=".json,.zip,application/json,application/zip"
            className="hidden"
            onChange={(e) => {
              void handleBackupArchiveUpload(e.target.files?.[0], 'replace');
              e.target.value = '';
            }}
          />
          <button
            ref={replaceButtonRef}
            type="button"
            disabled={restoreInspectBusy || restoreCommitLock.isSubmitting}
            onClick={() => replaceFileRef.current?.click()}
            className={HUB_CLASS_1}
          >
            <Upload className={HUB_CLASS_4} aria-hidden="true" />
            <span>Restore / Replace (.JSON / .ZIP)</span>
          </button>

          <input
            ref={sqliteFileRef}
            type="file"
            accept=".sqlite,.db,.sqlite3"
            className="hidden"
            onChange={(e) => {
              void handleSqliteUpload(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
          <div className="flex flex-col gap-1">
            <button
              type="button"
              disabled={
                isSqliteUnavailable || restoreInspectBusy || restoreCommitLock.isSubmitting
              }
              aria-describedby={isSqliteUnavailable ? `${baseId}-import-sqlite-reason` : undefined}
              onClick={() => sqliteFileRef.current?.click()}
              className={`min-h-[44px] px-3.5 py-2.5 rounded-xl border border-[var(--workspace-border)] text-xs font-medium inline-flex items-center justify-center gap-1.5 ${
                isSqliteUnavailable || restoreInspectBusy || restoreCommitLock.isSubmitting
                  ? 'bg-[var(--workspace-canvas)] text-[var(--workspace-muted)] opacity-55 cursor-not-allowed'
                  : 'bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)]'
              }`}
            >
              <Database className={HUB_CLASS_12} aria-hidden="true" />
              <span>Replace Workspace (.SQLITE)</span>
            </button>
            <p className={HUB_CLASS_5}>
              This replaces everything on this device. It cannot merge two herds.
            </p>
          </div>

          {csvImportEnabled && (
            <>
              <input
                ref={nativeCsvFileRef}
                type="file"
                accept=".csv,text/csv"
                className="hidden"
                onChange={(e) => {
                  onNativeCsvFilePicked(e.target.files?.[0]);
                  e.target.value = '';
                }}
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:col-span-2">
                <button
                  type="button"
                  disabled={restoreCommitLock.isSubmitting}
                  onClick={() => nativeCsvFileRef.current?.click()}
                  className={HUB_CLASS_1}
                >
                  <Upload className={HUB_CLASS_4} aria-hidden="true" />
                  <span>Import Herd (.CSV)</span>
                </button>
                <StarterCsvTemplateButton
                  onDownload={() => {
                    void handleDownloadStarterCsvTemplate();
                  }}
                  className={HUB_CLASS_1}
                />
              </div>
            </>
          )}
        </div>

        {starterTemplateError && (
          <div
            role="alert"
            className="p-3 rounded-xl bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)] text-xs font-medium text-[var(--workspace-ink)]"
          >
            {starterTemplateError}
          </div>
        )}

        {starterTemplateNotice && (
          <div
            role="status"
            aria-live="polite"
            className="p-3 rounded-xl bg-[var(--workspace-sage-tint)] border border-[var(--workspace-sage)]/60 text-xs font-medium text-[var(--workspace-ink)]"
          >
            {starterTemplateNotice}
          </div>
        )}

        {csvImportEnabled && (
          <p className={HUB_CLASS_5}>
            <strong>Import Herd (.CSV)</strong> reads the Herd (.CSV) this app
            writes in <strong>01 · System Backup</strong>. It opens in the review panel below before
            anything is written. Kintracs, ZooEasy, Hutch, Everbreed, CattleMax and other
            programs’ spreadsheets stay in <strong>2B</strong> below.
          </p>
        )}

        {isSqliteUnavailable && (
          <p id={`${baseId}-import-sqlite-reason`} className={HUB_CLASS_5}>
            Loading raw <span className="font-mono">.SQLITE</span> binaries is disabled in
            IndexedDB JSON compatibility mode. Use <strong>Merge (.JSON / .ZIP)</strong> or{' '}
            <strong>Restore / Replace (.JSON / .ZIP)</strong> above.
          </p>
        )}

        <p className={HUB_CLASS_5}>
          Merge adds new records and keeps what you already have; a matching record is replaced
          only when the file copy is newer. Restore replaces all records on this device with the
          backup, and saves a safety backup first when there is something to save.
        </p>

        {restoreInspectBusy && (
          <div
            role="status"
            className="p-3 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs flex items-center gap-2"
          >
            <Loader2 className="w-4 h-4 animate-spin text-[var(--workspace-sage)]" aria-hidden="true" />
            <span>Inspecting backup contents before writing to database...</span>
          </div>
        )}

        {/* Encrypted Archive Passphrase Prompt */}
        {pendingRestorePassphrasePrompt && (
          <form
            onSubmit={(e) => void handleDecryptAndInspectBackup(e)}
            className="p-3.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-sage)] text-xs space-y-2.5"
          >
            <div className="flex items-center gap-2 font-semibold text-[var(--workspace-ink)]">
              <Lock className={HUB_CLASS_4} aria-hidden="true" />
              <span>
                Unlock Encrypted Backup &ldquo;{pendingRestorePassphrasePrompt.fileName}&rdquo;
              </span>
            </div>
            <p className={HUB_CLASS_5}>
              This {pendingRestorePassphrasePrompt.sourceFormat.toUpperCase()} archive is
              encrypted ({pendingRestorePassphrasePrompt.envelope.cipher}). Enter its
              passphrase to inspect records before restoring.
            </p>
            {pendingRestorePassphrasePrompt.error && (
              <div
                role="alert"
                className="p-2 rounded-lg bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)] text-[11px] font-medium"
              >
                {pendingRestorePassphrasePrompt.error}
              </div>
            )}
            <div className={HUB_CLASS_9}>
              <label htmlFor={`${baseId}-unlock-restore-pass`} className="sr-only">
                Encrypted Backup Passphrase
              </label>
              <input
                id={`${baseId}-unlock-restore-pass`}
                type="password"
                autoFocus
                value={pendingRestorePassphrasePrompt.passphrase}
                onChange={(e) =>
                  setPendingRestorePassphrasePrompt((prev) =>
                    prev ? { ...prev, passphrase: e.target.value, error: null } : null
                  )
                }
                placeholder="Enter backup passphrase..."
                className="flex-1 min-w-[180px] min-h-[40px] px-3 py-1.5 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs"
              />
              <button
                type="submit"
                disabled={restoreInspectBusy || !pendingRestorePassphrasePrompt.passphrase}
                className="min-h-[40px] px-3.5 py-1.5 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-[11px] font-semibold disabled:opacity-55"
              >
                {restoreInspectBusy ? 'Unlocking...' : 'Decrypt & Inspect'}
              </button>
              <button
                type="button"
                onClick={() => setPendingRestorePassphrasePrompt(null)}
                className="min-h-[40px] px-3 py-1.5 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-[11px]"
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        {/* Pre-Restore Archive Inspector Dry-Run Preview */}
        {pendingRestoreInspection && (
          <div
            role="region"
            aria-label="Pre-Restore Archive Inspector"
            className="p-4 rounded-xl bg-[var(--workspace-canvas)] border-2 border-[var(--workspace-sage)] text-xs space-y-3"
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <div className="font-semibold text-[var(--workspace-ink)] flex flex-wrap items-center gap-1.5">
                  <CheckCircle2
                    className={HUB_CLASS_4}
                    aria-hidden="true"
                  />
                  <span>
                    Pre-Restore Inspector: {pendingRestoreInspection.inspection.fileName}
                  </span>
                  <span className="px-1.5 py-0.5 rounded bg-[var(--workspace-surface)] border border-[var(--workspace-border)] font-mono text-[10px] uppercase">
                    {pendingRestoreInspection.inspection.sourceFormat}
                  </span>
                  {pendingRestoreInspection.inspection.encrypted && (
                    <span className="px-1.5 py-0.5 rounded bg-[var(--workspace-sage-tint)] border border-[var(--workspace-sage)] font-mono text-[10px]">
                      Encrypted
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-[var(--workspace-muted)] mt-0.5">
                  {pendingRestoreInspection.inspection.workspaceName} · Mode:{' '}
                  <strong className={HUB_CLASS_8}>
                    {pendingRestoreInspection.mode === 'replace'
                      ? 'Replace Current App Data'
                      : 'Merge Into Current App Data'}
                  </strong>
                  {pendingRestoreInspection.inspection.isPhotosOnly
                    ? ' · Photos-Only Archive'
                    : ''}
                </p>
              </div>
            </div>

            {pendingRestoreInspection.inspection.preBirthDateWarnings.length > 0 && (
              <div className="p-2.5 rounded-lg bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)] text-[11px] space-y-1">
                <div className={HUB_CLASS_6}>
                  Dates before birth in this backup
                </div>
                <p className={HUB_CLASS_3}>
                  These dates fall before an animal&apos;s birth date. The backup is not blocked.
                  Check the dates; the rows stay as written.
                </p>
                <ul className="list-disc pl-4 space-y-0.5 text-[var(--workspace-ink)]">
                  {pendingRestoreInspection.inspection.preBirthDateWarnings.map((warning, idx) => (
                    <li key={`${idx}-${warning}`}>{warning}</li>
                  ))}
                </ul>
              </div>
            )}

            <div ref={confirmRowRef} className={HUB_CLASS_9}>
              <button
                type="button"
                disabled={restoreCommitLock.isSubmitting}
                aria-busy={restoreCommitLock.isSubmitting}
                onClick={() => void handleConfirmPendingRestore()}
                className={`min-h-[42px] sm:min-h-[38px] px-4 py-1.5 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1.5 disabled:opacity-60 ${
                  pendingRestoreInspection.mode === 'replace'
                    ? 'bg-[var(--workspace-terracotta-button)] text-white'
                    : 'bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)]'
                }`}
              >
                {restoreCommitLock.isSubmitting && (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                )}
                {restoreCommitLock.isSubmitting
                  ? 'Applying Restore...'
                  : pendingRestoreInspection.mode === 'replace'
                  ? 'Confirm & Replace App Data'
                  : 'Confirm & Merge Into App Data'}
              </button>
              <button
                type="button"
                disabled={restoreCommitLock.isSubmitting}
                onClick={cancelInspection}
                className="min-h-[42px] sm:min-h-[38px] px-3 py-1.5 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-[11px]"
              >
                Cancel
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
              <div className={STAT_CARD_CLASS}>
                <div className={HUB_CLASS_3}>Animals</div>
                <div className={HUB_CLASS_2}>
                  {pendingRestoreInspection.inspection.animalCount} (
                  {pendingRestoreInspection.inspection.activeAnimalCount} active /{' '}
                  {pendingRestoreInspection.inspection.archivedAnimalCount} archived)
                </div>
              </div>
              <div className={STAT_CARD_CLASS}>
                <div className={HUB_CLASS_3}>Photos</div>
                <div className={HUB_CLASS_2}>
                  {pendingRestoreInspection.inspection.photoCount} ·{' '}
                  {formatByteSizePure(pendingRestoreInspection.inspection.photoBytes)}
                </div>
              </div>
              <div className={STAT_CARD_CLASS}>
                <div className={HUB_CLASS_3}>Breedings / Tasks</div>
                <div className={HUB_CLASS_2}>
                  {pendingRestoreInspection.inspection.breedingCount} /{' '}
                  {pendingRestoreInspection.inspection.taskCount}
                </div>
              </div>
              <div className={STAT_CARD_CLASS}>
                <div className={HUB_CLASS_3}>Shows</div>
                <div className={HUB_CLASS_2}>
                  {pendingRestoreInspection.inspection.showCount > 0
                    ? pendingRestoreInspection.inspection.showCount
                    : 'No shows'}
                </div>
              </div>
              <div className={STAT_CARD_CLASS}>
                <div className={HUB_CLASS_3}>Integrity Checks</div>
                <div className={`${HUB_CLASS_6} tabular-nums`} style={{ letterSpacing: '-0.05em' }}>
                  <div>{`Duplicate tattoos: ${pendingRestoreInspection.inspection.duplicateTattooCount}`}</div>
                  <div>{`Parent sex mismatch: ${pendingRestoreInspection.inspection.parentSexMismatchCount}`}</div>
                  <div>{`Health issues: ${pendingRestoreInspection.inspection.healthIssueCount}`}</div>
                </div>
              </div>
            </div>

            {(pendingRestoreInspection.inspection.feedBatchCount > 0 ||
              pendingRestoreInspection.inspection.feedAllocationCount > 0 ||
              pendingRestoreInspection.inspection.ledgerEntryCount > 0 ||
              pendingRestoreInspection.inspection.processingLogCount > 0 ||
              pendingRestoreInspection.inspection.youthProjectBookCount > 0) && (
              <div className={`${STAT_CARD_CLASS} text-[11px] font-mono tabular-nums text-[var(--workspace-muted)] flex flex-wrap gap-x-4 gap-y-1`}>
                <span>Feed Lots: {pendingRestoreInspection.inspection.feedBatchCount}</span>
                <span>Feed Logs: {pendingRestoreInspection.inspection.feedAllocationCount}</span>
                <span>Ledger: {pendingRestoreInspection.inspection.ledgerEntryCount}</span>
                <span>Processing: {pendingRestoreInspection.inspection.processingLogCount}</span>
                <span>4-H / FFA: {pendingRestoreInspection.inspection.youthProjectBookCount}</span>
              </div>
            )}

            {pendingRestoreInspection.inspection.speciesBreakdown.length > 0 && (
              <div className={`${STAT_CARD_CLASS} space-y-1 text-[11px]`}>
                <div className="font-semibold text-[var(--workspace-muted)]">
                  Species Breakdown in Archive
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-1 font-mono tabular-nums">
                  {pendingRestoreInspection.inspection.speciesBreakdown.map((sp) => (
                    <span key={sp.species}>
                      {sp.species}: {countLabel(sp.animalCount, 'animal')},{' '}
                      {countLabel(sp.photoCount, 'photo')} (
                      {formatByteSizePure(sp.photoBytes)})
                    </span>
                  ))}
                </div>
              </div>
            )}

            {pendingRestoreInspection.mode === 'replace' &&
              pendingRestoreInspection.inspection.replaceImpact && (
                <div className="p-2.5 rounded-lg bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)] text-[11px] space-y-0.5">
                  <div className={HUB_CLASS_6}>
                    Replace Impact Summary
                  </div>
                  <p className={HUB_CLASS_3}>
                    Current workspace (
                    {countLabel(
                      pendingRestoreInspection.inspection.replaceImpact.currentAnimalCount,
                      'animal'
                    )}: {pendingRestoreInspection.inspection.replaceImpact.currentActiveAnimalCount} active,{' '}
                    {pendingRestoreInspection.inspection.replaceImpact.currentArchivedAnimalCount} archived)
                    &rarr; Incoming (
                    {countLabel(pendingRestoreInspection.inspection.animalCount, 'animal')}:{' '}
                    {pendingRestoreInspection.inspection.activeAnimalCount} active,{' '}
                    {pendingRestoreInspection.inspection.archivedAnimalCount} archived,{' '}
                    {pendingRestoreInspection.inspection.replaceImpact.netAnimalDelta === 0
                      ? 'same number of animals'
                      : pendingRestoreInspection.inspection.replaceImpact.netAnimalDelta > 0
                        ? countLabel(
                            pendingRestoreInspection.inspection.replaceImpact.netAnimalDelta,
                            'more animal'
                          )
                        : countLabel(
                            -pendingRestoreInspection.inspection.replaceImpact.netAnimalDelta,
                            'fewer animal'
                          )}
                    ).{' '}
                    {pendingRestoreInspection.inspection.replaceImpact
                      .currentAnimalsNotInIncoming > 0 && (
                      <strong className={HUB_CLASS_8}>
                        {
                          pendingRestoreInspection.inspection.replaceImpact
                            .currentAnimalsNotInIncoming
                        }{' '}
                        existing local animals are not in this backup
                        {droppedPreview.length > 0 && !showAllDroppedAnimals
                          ? `: ${droppedPreview.join(', ')}${
                              droppedRestCount > 0 ? `, and ${droppedRestCount} more` : ''
                            }.`
                          : '.'}
                      </strong>
                    )}{' '}
                    {hasWorkspaceDataToProtect(snapshot) &&
                      'A safety backup of your current workspace is saved first in Local Backups, under Section 01. Restore it from there.'}
                  </p>
                  {droppedRestCount > 0 && (
                    <button
                      type="button"
                      aria-expanded={showAllDroppedAnimals}
                      onClick={() => setShowAllDroppedAnimals((shown) => !shown)}
                      className="min-h-[36px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-[11px] font-semibold"
                    >
                      {showAllDroppedAnimals
                        ? 'Show fewer names'
                        : `Show all ${droppedAnimalNames.length} names`}
                    </button>
                  )}
                  {showAllDroppedAnimals && droppedAnimalNames.length > 0 && (
                    <p className="text-[var(--workspace-muted)] break-words">
                      {droppedAnimalNames.join(', ')}.
                    </p>
                  )}
                </div>
              )}

            {pendingRestoreInspection.mode === 'merge' &&
              pendingRestoreInspection.inspection.mergeImpact && (
                <div className="p-2.5 rounded-lg bg-[var(--workspace-sage-tint)] border border-[var(--workspace-sage)] text-[11px] space-y-0.5">
                  <div className={HUB_CLASS_6}>
                    Merge Impact Summary
                  </div>
                  <p className={HUB_CLASS_3}>
                    Will add{' '}
                    <strong className={HUB_CLASS_8}>
                      {countLabel(
                        pendingRestoreInspection.inspection.mergeImpact.newAnimalsToAdd,
                        'new animal'
                      )}
                    </strong>{' '}
                    &amp;{' '}
                    <strong className={HUB_CLASS_8}>
                      {countLabel(
                        pendingRestoreInspection.inspection.mergeImpact.newPhotosToAdd,
                        'new photo'
                      )}
                    </strong>
                    , while matching{' '}
                    {countLabel(
                      pendingRestoreInspection.inspection.mergeImpact.existingAnimalsMatched,
                      'existing animal'
                    )}{' '}
                    and{' '}
                    {countLabel(
                      pendingRestoreInspection.inspection.mergeImpact.existingPhotosMatched,
                      'photo'
                    )}
                    {matchedPhotoNames.length > 0 && !showAllMatchedPhotos
                      ? `: ${matchedPhotoPreview.join(', ')}${matchedPhotoRestCount > 0 ? `, and ${matchedPhotoRestCount} more` : ''}`
                      : ''}. A matched record is replaced only when the file copy is newer;
                    otherwise the copy already here stays.
                  </p>
                  {matchedPhotoRestCount > 0 && (
                    <button
                      type="button"
                      aria-expanded={showAllMatchedPhotos}
                      onClick={() => setShowAllMatchedPhotos((shown) => !shown)}
                      className="min-h-[36px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-[11px] font-semibold"
                    >
                      {showAllMatchedPhotos
                        ? 'Show fewer names'
                        : `Show all ${matchedPhotoNames.length} names`}
                    </button>
                  )}
                  {showAllMatchedPhotos && matchedPhotoNames.length > 0 && (
                    <p className="text-[var(--workspace-muted)] break-words">
                      {matchedPhotoNames.join(', ')}.
                    </p>
                  )}
                </div>
              )}

          </div>
        )}
      </div>
    </div>

    {/* Part 2B: External Format Importers & Paper OCR Scanner */}
    {(ocrScannerEnabled || importerPanelEnabled) && (
    <div className="space-y-4">
      {!ownExportStaged && (
        <div className="px-1">
          <div className="text-[11px] font-mono font-semibold uppercase tracking-wider text-[var(--workspace-terracotta)]">
            {ocrScannerEnabled
              ? '2B · Other Platform Spreadsheets, JSON & Paper / PDF Scanner'
              : '2B · Other Platform Spreadsheets & JSON'}
          </div>
          <p className="text-xs text-[var(--workspace-muted)] mt-1">
            Other programs’ spreadsheets and JSON pedigrees. The app’s own Herd
            (<span className="font-mono">.CSV</span>) is imported in <strong>2A</strong> above.
          </p>
        </div>
      )}
      {ocrScannerEnabled && (
      <PedigreeOcrScannerPanel
        snapshot={snapshot}
        activeSpeciesName={activeSpeciesName}
        constrainedDevice={activeDeviceTier <= 2}
        onStagePreviewToImportQueue={(staged) => {
          setStagedOcrPreview(staged);
          if (typeof document !== 'undefined') {
            setTimeout(() => {
              document
                .getElementById('external-platform-importer')
                ?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
            }, 60);
          }
        }}
      />
      )}
      {importerPanelEnabled && (
      <ExternalImporterPanel
        snapshot={snapshot}
        activeSpeciesName={activeSpeciesName}
        deviceCapabilityAssessment={deviceCapability?.assessment}
        externalOcrPreview={stagedOcrPreview}
        onClearExternalOcrPreview={() => setStagedOcrPreview(null)}
        nativeCsvSeed={nativeCsvSeed}
        availablePlatformIds={platformImporterIds}
        onCommitImport={onApplyPlatformImport}
        onImportAttempted={onExternalImportAttempted}
        onImportCommitted={onExternalImportCommitted}
        onOwnExportChange={setOwnExportStaged}
      />
      )}
    </div>
    )}

    {/* Part 2C: Calendar File Import */}
    <div className="space-y-3">
      <div className="px-1 space-y-0.5">
        <div className={HUB_CLASS_7}>
          2C · Calendar File Import
        </div>
        <h3 className={HUB_CLASS_11}>
          Match tasks from your breeding calendar
        </h3>
        <p className={HUB_CLASS_10}>
          Read an <span className="font-mono">.ICS</span> file, see which entries became pairings the
          app recognised, and fix the ones it could not place. The review writes nothing on its own.
        </p>
      </div>
      <button
        type="button"
        onClick={onOpenCalendarImport}
        className="min-h-[44px] px-3.5 py-2.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-xs font-semibold hover:bg-[var(--workspace-subtle)] inline-flex items-center justify-center gap-1.5"
      >
        <CalendarDays className={HUB_CLASS_4} aria-hidden="true" />
        <span>Review a Calendar (.ICS) File</span>
      </button>
    </div>
  </section>
)}

    </>
  );
}
