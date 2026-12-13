/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Spots the case where the browser has cleared the app data, and offers recovery instead of pretending the workspace is empty.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Wiped Browser Storage Detection & Recovery Dialog (`WipedStorageRecoveryModal`).
 *
 * Displayed on startup when primary IndexedDB is empty while prior-use evidence
 * exists (priorUseSentinel or non-empty OPFS /backups or /archives), pausing
 * silent sample-herd re-seeding so the breeder can recover without data loss.
 */

import {
  AlertTriangle,
  HardDrive,
  RotateCcw,
  Upload,
} from 'lucide-react';
import React, { useRef, useState } from 'react';
import { formatByteSizePure } from '../domain/imageOptimizationSpec';
import {
  MAX_JSON_BACKUP_BYTES,
  MAX_SQLITE_DB_BYTES,
  MAX_ZIP_ARCHIVE_BYTES,
  validateUploadFileSize,
} from '../domain/inputSanitization';
import { ArchivedHerdIndexEntry, VAULT_KIND_LABELS } from '../domain/backupVault';
import type { WipedStorageRecoveryContext } from '../app/ports/opfsStorage';
import type { RollingBackupMeta } from '../app/ports/storageProtection';
import { useAccessibleDialog } from '../utils/useAccessibleDialog';
import { DialogShell } from './DialogShell';
import { readBlobAsArrayBuffer, readBlobAsText } from '../utils/es2018Shims';

/** One paint before a heavy write: a phone must see the busy note, not a frozen dialog. */
const afterPaint = () =>
  new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

const RESTORE_NOTE =
  'Restoring this device\u2019s backup. This can take a few seconds on a phone \u2014 keep this screen open.';

interface WipedStorageRecoveryModalProps {
  context: WipedStorageRecoveryContext | null;
  archivedHerdBundles?: ArchivedHerdIndexEntry[];
  rollingBackups?: RollingBackupMeta[];
  onRestoreLatestOpfs: () => Promise<void>;
  onRestoreRollingBackup?: (key: string) => Promise<void>;
  onRestoreArchivedBundle?: (archiveKey: string) => Promise<void>;
  /** The import actions report their summary as they resolve; this modal ignores it. */
  onImportJsonReplace: (jsonText: string) => Promise<unknown>;
  onImportArchiveReplace: (bytes: Uint8Array, fileName: string) => Promise<unknown>;
  onImportSqlite: (bytes: Uint8Array) => Promise<void>;
  /** Explicit reset that reloads the sample herds. */
  onReloadSampleData: () => Promise<void>;
  /** Explicit reset that starts clean with no records at all. */
  onStartOverEmpty: () => Promise<void>;
}

export function WipedStorageRecoveryModal({
  context,
  archivedHerdBundles = [],
  rollingBackups = [],
  onRestoreLatestOpfs,
  onRestoreRollingBackup,
  onRestoreArchivedBundle,
  onImportJsonReplace,
  onImportArchiveReplace,
  onImportSqlite,
  onReloadSampleData,
  onStartOverEmpty,
}: WipedStorageRecoveryModalProps) {
  const isOpen = Boolean(context?.detected);
  const [busyAction, setBusyAction] = useState<'opfs' | 'rolling' | 'upload' | 'fresh' | null>(null);
  const [confirmReset, setConfirmReset] = useState<'sample' | 'empty' | null>(null);
  /** Shown while a rebuild runs, so the dialog reads as busy instead of frozen. */
  const [wipedNote, setWipedNote] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const dialogRef = useAccessibleDialog({
    isOpen,
    closeOnEscape: false,
    onClose: () => {},
  });

  if (!isOpen || !context) return null;

  const latest = context.latestOpfsBackup;
  const nonEmptyRollingBackups = rollingBackups.filter(
    (item) => item.animalCount > 0 || item.speciesCount > 0
  );
  const isCorruptedSqlite =
    context.reason === 'corrupted_sqlite' || Boolean(context.corruptionError);
  const priorWorkspaceName =
    context.sentinel?.workspaceName || latest?.workspaceName || 'Your Workspace';
  const priorAnimalCount =
    context.sentinel?.animalCount ??
    latest?.animalCount ??
    nonEmptyRollingBackups[0]?.animalCount ??
    0;

  const handleRestoreOpfs = async () => {
    setErrorMsg(null);
    setWipedNote(RESTORE_NOTE);
    setBusyAction('opfs');
    await afterPaint();
    try {
      await onRestoreLatestOpfs();
    } catch (err: unknown) {
      // Surfaced to user via setErrorMsg.
      setErrorMsg(err instanceof Error ? err.message : 'Could not restore OPFS backup.');
    } finally {
      setBusyAction(null);
      setWipedNote(null);
    }
  };

  const handleRestoreRolling = async (key: string) => {
    if (!onRestoreRollingBackup) return;
    setErrorMsg(null);
    setWipedNote(RESTORE_NOTE);
    setBusyAction('rolling');
    await afterPaint();
    try {
      await onRestoreRollingBackup(key);
    } catch (err: unknown) {
      // Surfaced to user via setErrorMsg.
      setErrorMsg(
        err instanceof Error ? err.message : 'Could not restore rolling snapshot backup.'
      );
    } finally {
      setBusyAction(null);
      setWipedNote(null);
    }
  };

  const handleRestoreArchive = async (archiveKey: string) => {
    if (!onRestoreArchivedBundle) return;
    setErrorMsg(null);
    setWipedNote(RESTORE_NOTE);
    setBusyAction('opfs');
    await afterPaint();
    try {
      await onRestoreArchivedBundle(archiveKey);
    } catch (err: unknown) {
      // Surfaced to user via setErrorMsg.
      setErrorMsg(err instanceof Error ? err.message : 'Could not restore archived herd bundle.');
    } finally {
      setBusyAction(null);
      setWipedNote(null);
    }
  };

  const handleFileUpload = async (file: File | undefined) => {
    if (!file) return;
    setErrorMsg(null);
    setWipedNote(RESTORE_NOTE);
    setBusyAction('upload');
    await afterPaint();
    try {
      const lower = file.name.toLowerCase();
      if (lower.endsWith('.json')) {
        const check = validateUploadFileSize(file.name, file.size, MAX_JSON_BACKUP_BYTES, 'JSON backup');
        if (!check.ok) {
          setErrorMsg(check.error);
          return;
        }
        await onImportJsonReplace(await readBlobAsText(file));
      } else if (lower.endsWith('.zip')) {
        const check = validateUploadFileSize(file.name, file.size, MAX_ZIP_ARCHIVE_BYTES, 'ZIP backup');
        if (!check.ok) {
          setErrorMsg(check.error);
          return;
        }
        const buf = await readBlobAsArrayBuffer(file);
        await onImportArchiveReplace(new Uint8Array(buf), file.name);
      } else if (lower.endsWith('.sqlite') || lower.endsWith('.db') || lower.endsWith('.sqlite3')) {
        const check = validateUploadFileSize(file.name, file.size, MAX_SQLITE_DB_BYTES, 'SQLite database');
        if (!check.ok) {
          setErrorMsg(check.error);
          return;
        }
        const buf = await readBlobAsArrayBuffer(file);
        await onImportSqlite(new Uint8Array(buf));
      } else {
        setErrorMsg('Please choose a .JSON, .ZIP, or .SQLITE backup file.');
      }
    } catch (err: unknown) {
      // Surfaced to user via setErrorMsg.
      setErrorMsg(err instanceof Error ? err.message : 'Could not restore selected backup file.');
    } finally {
      setBusyAction(null);
      setWipedNote(null);
    }
  };

  const handleReset = async (mode: 'sample' | 'empty') => {
    setErrorMsg(null);
    setWipedNote(
      mode === 'sample'
        ? 'Rebuilding the local database and loading the sample herds. This can take a few seconds on a phone — keep this screen open.'
        : 'Rebuilding the empty local database. This can take a few seconds on a phone — keep this screen open.'
    );
    setBusyAction('fresh');
    // One paint before the rebuild: it is a single long task, and a phone must see this note first.
    await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
    try {
      await (mode === 'sample' ? onReloadSampleData() : onStartOverEmpty());
      setConfirmReset(null);
    } catch (err: unknown) {
      // Surfaced to user via setErrorMsg.
      setErrorMsg(
        err instanceof Error
          ? err.message
          : mode === 'sample'
            ? 'Could not reload the sample herds.'
            : 'Could not start over with an empty workspace.'
      );
    } finally {
      setBusyAction(null);
      setWipedNote(null);
    }
  };

  return (
    <DialogShell
      dialogRef={dialogRef}
      ariaLabelledBy="wiped-recovery-title"
      className="fixed inset-0 kb-overlay z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center"
    >
      <div className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl w-full max-w-lg kb-sheet-90vh overflow-y-auto p-6 space-y-5 focus:outline-none scrollbar-themed">
        <div className="flex items-start gap-3">
          <AlertTriangle
            className="w-5 h-5 text-[var(--workspace-terracotta)] shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <div className="space-y-1">
            <h2 id="wiped-recovery-title" className="font-display text-lg font-semibold">
              {isCorruptedSqlite
                ? 'Local Database Corrupted — Choose a Recovery Option'
                : 'Browser Storage Cleared — Restore Your Herd?'}
            </h2>
            <p className="text-xs text-[var(--workspace-muted)]">
              {isCorruptedSqlite ? (
                <>
                  The primary local SQLite database failed integrity checks
                  {context.corruptionError ? ` (${context.corruptionError})` : ''}. Automatic
                  starter seeding was paused so your stored backups or recovery options are not
                  silently overwritten.
                </>
              ) : (
                <>
                  The primary local database appears empty, but evidence of prior use was detected
                  for <strong className="text-[var(--workspace-ink)]">{priorWorkspaceName}</strong>
                  {priorAnimalCount > 0 ? ` (${priorAnimalCount} prior records)` : ''}. Sample
                  herds were paused so nothing is overwritten.
                </>
              )}
            </p>
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs space-y-1.5">
          {latest ? (
            <>
              <div className="font-semibold text-[var(--workspace-ink)] flex items-center gap-1.5">
                <HardDrive className="w-3.5 h-3.5 text-[var(--workspace-sage)]" aria-hidden="true" />
                <span>Latest OPFS Vault Backup Available</span>
              </div>
              <div className="text-[11px] font-mono tabular-nums text-[var(--workspace-muted)]">
                {VAULT_KIND_LABELS[latest.kind]} · {new Date(latest.createdAtIso).toLocaleString('en-US')} ·{' '}
                {latest.animalCount} animals · {latest.photoCount} photos ·{' '}
                {formatByteSizePure(latest.byteSize)}
              </div>
            </>
          ) : nonEmptyRollingBackups.length > 0 ? (
            <>
              <div className="font-semibold text-[var(--workspace-ink)] flex items-center gap-1.5">
                <HardDrive className="w-3.5 h-3.5 text-[var(--workspace-sage)]" aria-hidden="true" />
                <span>
                  {nonEmptyRollingBackups.length} Rolling IndexedDB Snapshot
                  {nonEmptyRollingBackups.length === 1 ? '' : 's'} Found
                </span>
              </div>
              <div className="text-[11px] font-mono tabular-nums text-[var(--workspace-muted)]">
                Latest: {new Date(nonEmptyRollingBackups[0].savedAtIso).toLocaleString('en-US')} ·{' '}
                {nonEmptyRollingBackups[0].animalCount} animals ·{' '}
                {nonEmptyRollingBackups[0].photoCount} photos
              </div>
            </>
          ) : (
            <div className="text-[11px] text-[var(--workspace-muted)]">
              {context.opfsArchivesCount > 0
                ? `Found ${context.opfsArchivesCount} archived bundle(s) in OPFS /archives, or upload an exported backup file below.`
                : 'No OPFS /backups or rolling IndexedDB snapshot was found in this browser origin. Upload an exported .JSON, .ZIP, or .SQLITE backup file below, or explicitly choose Start Fresh.'}
            </div>
          )}
        </div>

        {busyAction !== null && wipedNote && (
          <p role="status" aria-live="polite" className="text-[11px] text-[var(--workspace-muted)]">
            {wipedNote}
          </p>
        )}

        {errorMsg && (
          <div
            role="alert"
            className="p-3 rounded-xl bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)] text-xs text-[var(--workspace-ink)]"
          >
            {errorMsg}
          </div>
        )}

        <div className="space-y-2.5">
          {latest && (
            <button
              type="button"
              disabled={busyAction !== null}
              onClick={() => void handleRestoreOpfs()}
              className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold hover:opacity-95 disabled:opacity-50 inline-flex items-center justify-center gap-2"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              {busyAction === 'opfs'
                ? 'Restoring OPFS Backup...'
                : `Restore Latest OPFS Backup (${latest.animalCount} animals)`}
            </button>
          )}

          {latest && (
            <p className="text-[10px] leading-relaxed text-[var(--workspace-muted)]">
              This restores a vault this build wrote. A backup from an earlier build is not
              imported by design — restore its JSON or ZIP export below, or pick a snapshot.
            </p>
          )}

          {nonEmptyRollingBackups.length > 0 &&
            onRestoreRollingBackup &&
            nonEmptyRollingBackups.slice(0, 3).map((rb, idx) => (
              <button
                key={rb.key}
                type="button"
                disabled={busyAction !== null}
                onClick={() => void handleRestoreRolling(rb.key)}
                className={`w-full min-h-[44px] px-4 py-2.5 rounded-xl text-xs font-semibold disabled:opacity-50 inline-flex items-center justify-center gap-2 ${
                  !latest && idx === 0
                    ? 'bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] hover:opacity-95'
                    : 'border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)]'
                }`}
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                {busyAction === 'rolling'
                  ? 'Restoring Rolling Snapshot...'
                  : `Restore Rolling Backup (${new Date(rb.savedAtIso).toLocaleString('en-US')} · ${rb.animalCount} animals)`}
              </button>
            ))}

          {!latest &&
            archivedHerdBundles.length > 0 &&
            onRestoreArchivedBundle &&
            archivedHerdBundles.slice(0, 3).map((bundle) => (
              <button
                key={bundle.archiveKey}
                type="button"
                disabled={busyAction !== null}
                onClick={() => void handleRestoreArchive(bundle.archiveKey)}
                className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold hover:opacity-95 disabled:opacity-50 inline-flex items-center justify-center gap-2"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                {busyAction === 'opfs'
                  ? 'Restoring Archive Cohort...'
                  : `Restore Archive (${bundle.speciesSummary.join(', ') || 'Herd'} · ${bundle.animalCount} animals)`}
              </button>
            ))}

          <input
            ref={fileInputRef}
            type="file"
            accept=".json,.zip,.sqlite,.db,.sqlite3,application/json,application/zip"
            aria-label="Choose a backup file to recover from"
            className="hidden"
            onChange={(e) => {
              void handleFileUpload(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
          <button
            type="button"
            disabled={busyAction !== null}
            onClick={() => fileInputRef.current?.click()}
            className="w-full min-h-[44px] px-4 py-2.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-xs font-semibold hover:bg-[var(--workspace-subtle)] disabled:opacity-50 inline-flex items-center justify-center gap-2"
          >
            <Upload className="w-4 h-4" aria-hidden="true" />
            {busyAction === 'upload'
              ? 'Importing Backup File...'
              : 'Upload Backup File (.JSON / .ZIP / .SQLITE)'}
          </button>

          {confirmReset ? (
            <div className="p-3 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-terracotta)] space-y-2">
              <div className="text-[11px] text-[var(--workspace-ink)]">
                {confirmReset === 'sample'
                  ? 'This clears the corrupted/prior-use flag and reloads the sample starter herds. Any existing OPFS backups/archives stay untouched until overwritten.'
                  : 'This clears the corrupted/prior-use flag and starts again with an empty workspace: the preset species stay, no records are added. Any existing OPFS backups/archives stay untouched.'}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={() => void handleReset(confirmReset)}
                  className="min-h-[40px] px-3.5 py-1.5 rounded-lg bg-[var(--workspace-terracotta)] text-white text-xs font-semibold disabled:opacity-50"
                >
                  {busyAction === 'fresh'
                    ? 'Initializing...'
                    : confirmReset === 'sample'
                      ? 'Confirm Reload Sample Data'
                      : 'Confirm Start Over Empty'}
                </button>

                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={() => setConfirmReset(null)}
                  className="min-h-[40px] px-3 py-1.5 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-xs"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-1">
              <button
                type="button"
                disabled={busyAction !== null}
                onClick={() => setConfirmReset('empty')}
                className="w-full min-h-[42px] px-4 py-2 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-xs font-semibold hover:bg-[var(--workspace-subtle)] disabled:opacity-50"
              >
                Start Over with an Empty Workspace
              </button>
              <button
                type="button"
                disabled={busyAction !== null}
                onClick={() => setConfirmReset('sample')}
                className="w-full min-h-[42px] px-4 py-2 rounded-xl text-xs font-medium text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)] hover:bg-[var(--workspace-subtle)] disabled:opacity-50"
              >
                Reload Sample Data
              </button>
            </div>
          )}
        </div>
      </div>
    </DialogShell>
  );
}
