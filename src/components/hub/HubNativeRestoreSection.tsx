/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The 2A native restore card: Merge/Restore/Replace doors, CSV import, draft and passphrase prompt.
 * PART 2 — FOR AI / DEVELOPERS: Extracted verbatim from HubImportsPanel.tsx (spaghetti audit HIGH).
 */
import { Database, Loader2, Lock, Upload } from 'lucide-react';
import type { Dispatch, RefObject, SetStateAction } from 'react';
import type { PreRestoreArchiveInspection } from '../../domain/archiveInspector';
import { formatByteSizePure } from '../../domain/imageOptimizationSpec';
import { formatLocalDateTime } from '../../domain/localeFormatter';
import { sanitizeFileName } from '../../domain/inputSanitization';
import type { WorkspaceSnapshot } from '../../domain/models';
import { CLASSES } from './hubClasses';
import {
  HUB_CLASS_1,
  HUB_CLASS_11,
  HUB_CLASS_3,
  HUB_CLASS_6,
  HUB_CLASS_9,
  M,
} from './hubImportsClasses';
import {
  HUB_MUTED_TEXT_CLASS,
  HUB_SAGE_ICON_CLASS,
  HUB_SHRINK_ICON_CLASS,
} from './HubHeader';
import type { HubImportsPanelProps } from './hubImportsTypes';
import { HubRestoreInspectionPanel } from './HubRestoreInspectionPanel';

type ParentProps = Pick<
  HubImportsPanelProps,
  | 'activeDeviceTier'
  | 'activeTierPolicy'
  | 'baseId'
  | 'csvImportEnabled'
  | 'restoreDraft'
  | 'onDiscardRestoreDraft'
  | 'pendingLargeRestore'
  | 'setPendingLargeRestore'
  | 'handleSqliteUpload'
  | 'handleBackupArchiveUpload'
  | 'isSqliteUnavailable'
  | 'restoreInspectBusy'
  | 'restoreCommitLock'
  | 'mergeFileRef'
  | 'replaceFileRef'
  | 'sqliteFileRef'
  | 'onNativeCsvFilePicked'
  | 'pendingRestorePassphrasePrompt'
  | 'setPendingRestorePassphrasePrompt'
  | 'handleDecryptAndInspectBackup'
  | 'pendingRestoreInspection'
  | 'handleConfirmPendingRestore'
  | 'snapshot'
>;

export interface HubNativeRestoreSectionProps extends ParentProps {
  mergeButtonRef: RefObject<HTMLButtonElement | null>;
  replaceButtonRef: RefObject<HTMLButtonElement | null>;
  nativeCsvFileRef: RefObject<HTMLInputElement | null>;
  resumeRestoreDraft: () => void;
  restoreInspection: PreRestoreArchiveInspection | undefined;
  replaceImpact: PreRestoreArchiveInspection['replaceImpact'] | undefined;
  mergeImpact: PreRestoreArchiveInspection['mergeImpact'] | undefined;
  droppedAnimalNames: string[];
  droppedPreview: string[];
  droppedRestCount: number;
  matchedPhotoNames: string[];
  matchedPhotoPreview: string[];
  matchedPhotoRestCount: number;
  showAllDroppedAnimals: boolean;
  setShowAllDroppedAnimals: Dispatch<SetStateAction<boolean>>;
  showAllMatchedPhotos: boolean;
  setShowAllMatchedPhotos: Dispatch<SetStateAction<boolean>>;
  missingRecordSentence: string;
  confirmRowRef: RefObject<HTMLDivElement | null>;
  cancelInspection: () => void;
  youthBooksEnabled: boolean;
  youthBooksLabel: string;
}

export function HubNativeRestoreSection({
  activeDeviceTier,
  activeTierPolicy,
  baseId,
  csvImportEnabled,
  restoreDraft,
  onDiscardRestoreDraft,
  pendingLargeRestore,
  setPendingLargeRestore,
  handleSqliteUpload,
  handleBackupArchiveUpload,
  isSqliteUnavailable,
  restoreInspectBusy,
  restoreCommitLock,
  mergeFileRef,
  replaceFileRef,
  sqliteFileRef,
  onNativeCsvFilePicked,
  pendingRestorePassphrasePrompt,
  setPendingRestorePassphrasePrompt,
  handleDecryptAndInspectBackup,
  mergeButtonRef,
  replaceButtonRef,
  nativeCsvFileRef,
  resumeRestoreDraft,
  pendingRestoreInspection,
  restoreInspection,
  replaceImpact,
  mergeImpact,
  droppedAnimalNames,
  droppedPreview,
  droppedRestCount,
  matchedPhotoNames,
  matchedPhotoPreview,
  matchedPhotoRestCount,
  showAllDroppedAnimals,
  setShowAllDroppedAnimals,
  showAllMatchedPhotos,
  setShowAllMatchedPhotos,
  missingRecordSentence,
  confirmRowRef,
  cancelInspection,
  handleConfirmPendingRestore,
  snapshot,
  youthBooksEnabled,
  youthBooksLabel,
}: HubNativeRestoreSectionProps) {
  return (
      <div className="space-y-4">
        <div className="space-y-0.5">
          <h3 className={HUB_CLASS_11}>
            2A · Native Restore &amp; Herd CSV
          </h3>
          <p className={CLASSES.b}>
            Inspect and restore native <span className="font-mono">.JSON</span>,{' '}
            <span className="font-mono">.ZIP</span> (Complete Backup or Photos Folder Backup), or raw{' '}
            <span className="font-mono">.SQLITE</span> backups. Import the 41-column Herd
            (<span className="font-mono">.CSV</span>) this app writes in 01 · System Backup
            here. The 15-column starter template and other programs’ spreadsheets go in 2B below.
          </p>
        </div>

        {activeDeviceTier <= 2 && (
          <div className={`p-3 rounded-xl ${CLASSES.c} ${CLASSES.x} space-y-1`}>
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
            className={`p-3.5 ${CLASSES.m} ${CLASSES.j} space-y-2`}
          >
            <div className={HUB_CLASS_6}>
              Large Restore Warning ({formatByteSizePure(pendingLargeRestore.file.size)})
            </div>
            <p className={HUB_MUTED_TEXT_CLASS}>
              &ldquo;{sanitizeFileName(pendingLargeRestore.file.name)}&rdquo; is large for this device.
              Close other browser tabs first, or continue anyway.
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
                className={`min-h-[44px] sm:min-h-[44px] px-3 py-1.5 rounded-lg bg-[var(--workspace-terracotta-button)] text-white ${CLASSES.o}`}
              >
                Proceed with Restore
              </button>
              <button
                type="button"
                onClick={() => {
                  setPendingLargeRestore(null);
                  onDiscardRestoreDraft?.();
                }}
                className={`min-h-[44px] sm:min-h-[44px] px-3 py-1.5 rounded-lg border ${CLASSES.d} text-base`}
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {restoreDraft && !pendingLargeRestore && !pendingRestorePassphrasePrompt && !pendingRestoreInspection && (
          <div role="status" aria-label="Restore draft" className={`p-3.5 ${CLASSES.m} ${CLASSES.E} space-y-2`}>
            <div className={HUB_CLASS_6}>
              Restore draft: &ldquo;{sanitizeFileName(restoreDraft.fileName)}&rdquo;
            </div>
            <p className={HUB_MUTED_TEXT_CLASS}>
              {restoreDraft.mode === 'replace' ? 'Restore / Replace' : 'Merge'} ·{' '}
              {formatByteSizePure(restoreDraft.size)} · Last modified{' '}
              {formatLocalDateTime(restoreDraft.lastModified)}
            </p>
            <p className={HUB_MUTED_TEXT_CLASS}>
              The file bytes are not kept on this device. Pick the file again to continue. You will be
              asked for the passphrase again if it is encrypted.
            </p>
            <div className={HUB_CLASS_9}>
              <button
                type="button"
                onClick={resumeRestoreDraft}
                className={`min-h-[44px] sm:min-h-[44px] px-3 py-1.5 rounded-lg ${CLASSES.r} ${CLASSES.o}`}
              >
                Pick file again
              </button>
              {onDiscardRestoreDraft && (
                <button
                  type="button"
                  onClick={onDiscardRestoreDraft}
                  className={`min-h-[44px] sm:min-h-[44px] px-3 py-1.5 rounded-lg border ${CLASSES.d} text-base`}
                >
                  Cancel restore draft
                </button>
              )}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <input
            ref={mergeFileRef}
            type="file"
            aria-label="Merge backup file"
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
            className={`${CLASSES.H} ${CLASSES.r} ${CLASSES.o} disabled:opacity-55 disabled:cursor-not-allowed ${CLASSES.p} gap-1.5`}
          >
            <Upload className={HUB_SHRINK_ICON_CLASS} aria-hidden="true" />
            <span>Merge (.JSON / .ZIP)</span>
          </button>

          <input
            ref={replaceFileRef}
            type="file"
            aria-label="Restore backup file"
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
            className={`min-h-[44px] ${HUB_CLASS_1}`}
          >
            <Upload className={HUB_SAGE_ICON_CLASS} aria-hidden="true" />
            <span>Restore / Replace (.JSON / .ZIP)</span>
          </button>

          <input
            ref={sqliteFileRef}
            type="file"
            aria-label="Replace from SQLite file"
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
              className={`${CLASSES.H} border ${CLASSES.f} font-medium ${CLASSES.p} gap-1.5 ${
                isSqliteUnavailable || restoreInspectBusy || restoreCommitLock.isSubmitting
                  ? `bg-[var(--workspace-canvas)] ${M} opacity-55 cursor-not-allowed`
                  : 'bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)]'
              }`}
            >
              <Database className={HUB_SHRINK_ICON_CLASS} aria-hidden="true" />
              <span>Replace Workspace (.SQLITE)</span>
            </button>
            <p className={HUB_MUTED_TEXT_CLASS}>
              This replaces everything on this device. It cannot merge two herds.
            </p>
          </div>

          {csvImportEnabled && (
            <>
              <input
                ref={nativeCsvFileRef}
                type="file"
                aria-label="Import herd from CSV"
                accept=".csv,text/csv"
                className="hidden"
                onChange={(e) => {
                  onNativeCsvFilePicked(e.target.files?.[0]);
                  e.target.value = '';
                }}
              />
              <button
                type="button"
                disabled={restoreCommitLock.isSubmitting}
                onClick={() => nativeCsvFileRef.current?.click()}
                className={`min-h-[44px] ${HUB_CLASS_1}`}
              >
                <Upload className={HUB_SAGE_ICON_CLASS} aria-hidden="true" />
                <span>Import Herd (.CSV)</span>
              </button>
            </>
          )}
        </div>

        {csvImportEnabled && (
          <p className={HUB_MUTED_TEXT_CLASS}>
            <strong>Import Herd (.CSV)</strong> reads only the 41-column Herd (.CSV) this app
            writes in <strong>01 · System Backup</strong>. It opens in the review panel below before
            anything is written. Kintracs, ZooEasy, Hutch, Everbreed, CattleMax and other
            programs’ spreadsheets stay in <strong>2B</strong> below. The 15-column starter
            template downloads in <strong>2B</strong> below.
          </p>
        )}

        {isSqliteUnavailable && (
          <p id={`${baseId}-import-sqlite-reason`} className={HUB_MUTED_TEXT_CLASS}>
            Loading raw <span className="font-mono">.SQLITE</span> binaries is disabled in
            IndexedDB JSON compatibility mode. Use <strong>Merge (.JSON / .ZIP)</strong> or{' '}
            <strong>Restore / Replace (.JSON / .ZIP)</strong> above.
          </p>
        )}

        <p className={HUB_MUTED_TEXT_CLASS}>
          Merge adds new records and keeps what you already have; a matching record is replaced
          only when the file copy is newer. Restore replaces all records on this device with the
          backup, and saves a Backup Copy first when there is something to save.
        </p>

        {restoreInspectBusy && (
          <div
            role="status"
            className={`p-3 ${CLASSES.m} border ${CLASSES.f} flex items-center gap-2`}
          >
            <Loader2 className="w-4 h-4 animate-spin text-[var(--workspace-sage)]" aria-hidden="true" />
            <span>Inspecting backup contents before writing to database...</span>
          </div>
        )}

        {/* Encrypted Archive Passphrase Prompt */}
        {pendingRestorePassphrasePrompt && (
          <form
            onSubmit={(e) => void handleDecryptAndInspectBackup(e)}
            className={`p-3.5 ${CLASSES.m} ${CLASSES.E} space-y-2.5`}
          >
            <div className={`flex items-center gap-2 ${CLASSES.h}`}>
              <Lock className={HUB_SAGE_ICON_CLASS} aria-hidden="true" />
              <span>
                Unlock Encrypted Backup &ldquo;{sanitizeFileName(pendingRestorePassphrasePrompt.fileName)}&rdquo;
              </span>
            </div>
            <p className={HUB_MUTED_TEXT_CLASS}>
              This {pendingRestorePassphrasePrompt.sourceFormat.toUpperCase()} archive is
              encrypted ({pendingRestorePassphrasePrompt.envelope.cipher}). Enter its
              passphrase to inspect records before restoring.
            </p>
            {pendingRestorePassphrasePrompt.error && (
              <div
                role="alert"
                className={`p-2 rounded-lg ${CLASSES.c} ${CLASSES.v}`}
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
                className={`flex-1 min-w-[180px] min-h-[44px] px-3 py-1.5 ${CLASSES.A} border ${CLASSES.f}`}
              />
              <button
                type="submit"
                disabled={restoreInspectBusy || !pendingRestorePassphrasePrompt.passphrase}
                className={`min-h-[44px] px-3.5 py-1.5 rounded-lg ${CLASSES.r} ${CLASSES.o} disabled:opacity-55`}
              >
                {restoreInspectBusy ? 'Unlocking...' : 'Decrypt & Inspect'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setPendingRestorePassphrasePrompt(null);
                  onDiscardRestoreDraft?.();
                }}
                className={`${CLASSES.J} border ${CLASSES.d} text-base`}
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        {/* Backup check dry-run preview */}
        <HubRestoreInspectionPanel
          pendingRestoreInspection={pendingRestoreInspection}
          restoreInspection={restoreInspection}
          replaceImpact={replaceImpact}
          mergeImpact={mergeImpact}
          droppedAnimalNames={droppedAnimalNames}
          droppedPreview={droppedPreview}
          droppedRestCount={droppedRestCount}
          matchedPhotoNames={matchedPhotoNames}
          matchedPhotoPreview={matchedPhotoPreview}
          matchedPhotoRestCount={matchedPhotoRestCount}
          showAllDroppedAnimals={showAllDroppedAnimals}
          setShowAllDroppedAnimals={setShowAllDroppedAnimals}
          showAllMatchedPhotos={showAllMatchedPhotos}
          setShowAllMatchedPhotos={setShowAllMatchedPhotos}
          missingRecordSentence={missingRecordSentence}
          confirmRowRef={confirmRowRef}
          cancelInspection={cancelInspection}
          handleConfirmPendingRestore={handleConfirmPendingRestore}
          restoreCommitLock={restoreCommitLock}
          snapshot={snapshot}
          youthBooksEnabled={youthBooksEnabled}
          youthBooksLabel={youthBooksLabel}
        />
      </div>
  );
}
