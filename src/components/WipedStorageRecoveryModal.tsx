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
 * exists (priorUseSentinel or non-empty OPFS /backups or /cold), pausing
 * silent sample-herd re-seeding so the breeder can recover without data loss.
 */

import {
  AlertTriangle,
  HardDrive,
  RotateCcw,
  Upload,
} from 'lucide-react';
import { useRef, useState } from 'react';
import { DeveloperRescueLink } from './DeveloperRescueLink';

export { DeveloperRescueLink } from './DeveloperRescueLink';
import { formatByteSizePure } from '../domain/imageOptimizationSpec';
import {
  MAX_JSON_BACKUP_BYTES,
  MAX_SQLITE_DB_BYTES,
  MAX_ZIP_ARCHIVE_BYTES,
  hasJsonMagic,
  hasZipMagic,
  safeUnzipArchiveStrict,
  sanitizeFileName,
  validateSqliteFileHeader,
  validateUploadFileSize,
} from '../domain/inputSanitization';
import { strFromU8 } from 'fflate';
import { BACKUP_UNSEALED_WARNING, checkedBackupPayload } from '../domain/backupIntegrity';
import { parseWorkspaceBackupHeader } from '../domain/workspaceBackupHeader';
import type { ColdStoreIndexEntry } from '../domain/backupVault';
import { VAULT_KIND_LABELS } from '../domain/vaultKindLabels';
import type { WipedStorageRecoveryContext } from '../app/ports/opfsStorage';
import type { RollingBackupMeta } from '../app/ports/storageProtection';
import { useAccessibleDialog } from '@utils/useAccessibleDialog';
import { afterPaint } from '@utils/browserUiHelpers';
import { DialogShell } from './DialogShell';
import { readBlobAsArrayBuffer, readBlobAsText } from '@utils/es2018Shims';
import { describeFailedRestore, describeUnreadableBackup } from './hub/backupSentences';

const readRecoveryKeeperAction = () =>
  (document.getElementById('keeper-action') as HTMLTextAreaElement).value;
function RecoveryKeeperActionField() {
  return (
    <label>
      What were you doing?
      <textarea id="keeper-action" />
      Optional. Type what you did. It goes in the report.
    </label>
  );
}

const CN0 = 'hover:bg-[var(--workspace-subtle)]';
const CN1 = 'text-[var(--workspace-on-sage)]';
const CN2 = 'bg-[var(--workspace-surface)]';
const CN3 = 'bg-[var(--workspace-canvas)]';
const CN4 = 'disabled:opacity-50';
const CN5 = 'justify-center';
const CN6 = 'font-semibold';
const CN7 = 'items-center';

const CL0 = 'border-[var(--workspace-border)]';
const CL1 = 'text-[var(--workspace-muted)]';
const CL2 = 'text-[var(--workspace-ink)]';
const RESTORE_NOTE =
  'Restoring this device\u2019s backup. This can take a few seconds on a phone \u2014 keep this screen open.';

/** What every refused restore on this screen promises: nothing was touched, and here is the next try. */
const REFUSED = 'Nothing was changed. Try it again, or pick another backup.';

/** An older backup picked on this screen, held until the keeper presses the restore button. */
type PendingUpload =
  | { kind: 'json'; fileName: string; jsonText: string; warning: string }
  | { kind: 'zip'; fileName: string; bytes: Uint8Array; warning: string };

/**
 * Returns the unsealed warning when a picked file is a readable backup that carries no integrity
 * check, so the keeper sees the warning before the restore starts. A sealed, damaged or unreadable
 * file returns null and follows the normal restore path, which refuses or restores it as before.
 */
function olderBackupWarning(fileName: string, jsonText: string | null, zipBytes: Uint8Array | null): string | null {
  try {
    if (zipBytes) {
      const unzipped = safeUnzipArchiveStrict(zipBytes, { archiveName: fileName });
      for (const [key, val] of Object.entries(unzipped)) {
        if (key.replace(/\\/g, '/').toLowerCase().endsWith('pedigree-backup.json')) {
          const { raw } = parseWorkspaceBackupHeader(strFromU8(val));
          return checkedBackupPayload(raw) === 'unsealed' ? BACKUP_UNSEALED_WARNING : null;
        }
      }
      return null;
    }
    if (jsonText !== null) {
      const { raw } = parseWorkspaceBackupHeader(jsonText);
      return checkedBackupPayload(raw) === 'unsealed' ? BACKUP_UNSEALED_WARNING : null;
    }
  } catch {
    // Not a readable backup: the normal restore path reports it with the plain sentence.
  }
  return null;
}

interface WipedStorageRecoveryModalProps {
  context: WipedStorageRecoveryContext | null;
  coldStoreBundles?: ColdStoreIndexEntry[];
  rollingBackups?: RollingBackupMeta[];
  onRestoreLatestOpfs: () => Promise<void>;
  onRestoreRollingBackup?: (key: string) => Promise<void>;
  onRestoreColdBundle?: (coldKey: string) => Promise<void>;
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
  coldStoreBundles = [],
  rollingBackups = [],
  onRestoreLatestOpfs,
  onRestoreRollingBackup,
  onRestoreColdBundle,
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
  const [pendingUpload, setPendingUpload] = useState<PendingUpload | null>(null);
  const reportAction = window.__RECOVERY_REPORT__;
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
  /**
   * A prior-use marker alone is a stale localStorage note, not proof that this browser holds a herd.
   * When no backup can be restored, the card says plainly that the herd was not found. It makes no
   * claim that storage was cleared and prints no count it cannot back from a real backup.
   */
  const hasRecoverableBackup =
    Boolean(latest) ||
    nonEmptyRollingBackups.length > 0 ||
    context.opfsColdCount > 0 ||
    coldStoreBundles.length > 0;
  const isMarkerOnly =
    !isCorruptedSqlite && context.reason === 'sentinel' && !hasRecoverableBackup;
  /**
   * The count beside "evidence of prior use" comes only from a backup this card can actually restore.
   * The prior-use marker outlives cleared site data, so it says a workspace existed and nothing about
   * records that survived. With every store empty, the card names no count instead of a stale one.
   */
  const priorAnimalCount = latest?.animalCount ?? nonEmptyRollingBackups[0]?.animalCount ?? 0;

  const restoreRecoveryOpfs = async () => {
    setPendingUpload(null);
    setErrorMsg(null);
    setWipedNote(RESTORE_NOTE);
    setBusyAction('opfs');
    await afterPaint();
    try {
      await onRestoreLatestOpfs();
    } catch {
      // Surfaced to user via setErrorMsg. The sentence is ours, so no parser text reaches a keeper.
      setErrorMsg(`The latest local backup could not be restored. ${REFUSED}`);
    } finally {
      setBusyAction(null);
      setWipedNote(null);
    }
  };

  const restoreRecoveryRolling = async (key: string) => {
    if (!onRestoreRollingBackup) return;
    setPendingUpload(null);
    setErrorMsg(null);
    setWipedNote(RESTORE_NOTE);
    setBusyAction('rolling');
    await afterPaint();
    try {
      await onRestoreRollingBackup(key);
    } catch {
      // Surfaced to user via setErrorMsg. The sentence is ours, so no parser text reaches a keeper.
      setErrorMsg(`That Backup Copy could not be restored. ${REFUSED}`);
    } finally {
      setBusyAction(null);
      setWipedNote(null);
    }
  };

  const handleRestoreArchive = async (coldKey: string) => {
    if (!onRestoreColdBundle) return;
    setPendingUpload(null);
    setErrorMsg(null);
    setWipedNote(RESTORE_NOTE);
    setBusyAction('opfs');
    await afterPaint();
    try {
      await onRestoreColdBundle(coldKey);
    } catch {
      // Surfaced to user via setErrorMsg. The sentence is ours, so no parser text reaches a keeper.
      setErrorMsg(`Those offloaded animals could not be restored. ${REFUSED}`);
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
    const safeName = sanitizeFileName(file.name);
    /** The JSON text as read, so a refusal can say whether the file starts like a backup. */
    let jsonText: string | null = null;
    try {
      const lower = safeName.toLowerCase();
      if (lower.endsWith('.json') || lower.endsWith('.zip')) {
        const isJson = lower.endsWith('.json');
        const check = validateUploadFileSize(
          safeName,
          file.size,
          isJson ? MAX_JSON_BACKUP_BYTES : MAX_ZIP_ARCHIVE_BYTES,
          isJson ? 'JSON backup' : 'ZIP backup'
        );
        if (!check.ok) {
          setErrorMsg(check.error);
          return;
        }
        const head = new Uint8Array(await readBlobAsArrayBuffer(file.slice(0, 64)));
        if (isJson ? !hasJsonMagic(head) : !hasZipMagic(head)) {
          setErrorMsg(describeUnreadableBackup(safeName, null));
          return;
        }
        if (isJson) {
          jsonText = await readBlobAsText(file);
          const warning = olderBackupWarning(safeName, jsonText, null);
          if (warning) {
            setBusyAction(null);
            setWipedNote(null);
            setPendingUpload({ kind: 'json', fileName: safeName, jsonText, warning });
            return;
          }
          await onImportJsonReplace(jsonText);
        } else {
          const bytes = new Uint8Array(await readBlobAsArrayBuffer(file));
          const warning = olderBackupWarning(safeName, null, bytes);
          if (warning) {
            setBusyAction(null);
            setWipedNote(null);
            setPendingUpload({ kind: 'zip', fileName: safeName, bytes, warning });
            return;
          }
          await onImportArchiveReplace(bytes, safeName);
        }
      } else if (lower.endsWith('.sqlite') || lower.endsWith('.db') || lower.endsWith('.sqlite3')) {
        const check = validateUploadFileSize(safeName, file.size, MAX_SQLITE_DB_BYTES, 'SQLite database');
        if (!check.ok) {
          setErrorMsg(check.error);
          return;
        }
        const buf = await readBlobAsArrayBuffer(file);
        const sqliteBytes = new Uint8Array(buf);
        const headerCheck = validateSqliteFileHeader(sqliteBytes, safeName);
        if (!headerCheck.ok) {
          setErrorMsg(describeUnreadableBackup(safeName, null, new Error(headerCheck.error)));
          return;
        }
        await onImportSqlite(sqliteBytes);
      } else {
        setErrorMsg('Please choose a .JSON, .ZIP, or .SQLITE backup file.');
      }
    } catch (err) {
      // Surfaced to user via setErrorMsg. The same plain sentence the hub's restore doors use, so the
      // parser's own words never reach a keeper on this door either.
      setErrorMsg(describeUnreadableBackup(safeName, jsonText, err));
    } finally {
      setBusyAction(null);
      setWipedNote(null);
    }
  };

  const handleRestorePendingUpload = async () => {
    if (!pendingUpload) return;
    const upload = pendingUpload;
    setErrorMsg(null);
    setWipedNote(RESTORE_NOTE);
    setBusyAction('upload');
    await afterPaint();
    try {
      if (upload.kind === 'json') await onImportJsonReplace(upload.jsonText);
      else await onImportArchiveReplace(upload.bytes, upload.fileName);
      setPendingUpload(null);
    } catch (err) {
      // Surfaced to user via setErrorMsg. The same plain sentence the other restore doors use.
      setPendingUpload(null);
      setErrorMsg(describeFailedRestore(upload.fileName, err));
    } finally {
      setBusyAction(null);
      setWipedNote(null);
    }
  };

  const resetRecoveryDialog = async (mode: 'sample' | 'empty') => {
    setPendingUpload(null);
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
    } catch {
      // Surfaced to user via setErrorMsg. The sentence is ours, so no parser text reaches a keeper.
      setErrorMsg(
        mode === 'sample'
          ? 'The sample herds could not be reloaded. Nothing was changed. Try again.'
          : 'The workspace could not be rebuilt. Nothing was changed. Try again.'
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
      className={`fixed inset-0 kb-overlay z-(--z-modal) bg-black/70 backdrop-blur-xs flex ${CN7} ${CN5}`}
    >
      <div className={`${CN2} border ${CL0} rounded-2xl w-full max-w-lg kb-sheet-90vh overflow-y-auto p-6 space-y-5 focus:outline-none scrollbar-themed`}>
        <div className="flex items-start gap-3">
          <AlertTriangle
            className="w-5 h-5 text-[var(--workspace-terracotta)] shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <div className="space-y-1">
            <h2 id="wiped-recovery-title" className={`font-display text-lg ${CN6}`}>
              {isCorruptedSqlite
                ? 'Local Database Corrupted — Choose a Recovery Option'
                : isMarkerOnly
                  ? 'Could Not Find Your Herd'
                  : 'Browser Storage Cleared — Restore Your Herd?'}
            </h2>
            <p className={`text-xs ${CL1}`}>
              {isCorruptedSqlite ? (
                <>
                  The primary local SQLite database failed integrity checks
                  {context.corruptionError ? ` (${context.corruptionError})` : ''}. Automatic
                  starter seeding was paused so your stored backups or recovery options are not
                  silently overwritten.
                </>
              ) : isMarkerOnly ? (
                <>
                  No herd records or backup were found in this browser. Upload a backup
                  file, or choose how to start below.
                </>
              ) : (
                <>
                  The primary local database appears empty, but evidence of prior use was detected
                  for <strong className={`${CL2}`}>{priorWorkspaceName}</strong>
                  {priorAnimalCount > 0 ? ` (${priorAnimalCount} prior records)` : ''}. Sample
                  herds were paused so nothing is overwritten.
                </>
              )}
            </p>
          </div>
        </div>

        <div className={`p-3.5 rounded-xl ${CN3} border ${CL0} text-xs space-y-1.5`}>
          {latest ? (
            <>
              <div className={`${CN6} ${CL2} flex ${CN7} gap-1.5`}>
                <HardDrive className="w-3.5 h-3.5 text-[var(--workspace-sage)]" aria-hidden="true" />
                <span>Latest Local Backup Available</span>
              </div>
              <div className={`text-[11px] font-mono tabular-nums ${CL1}`}>
                {VAULT_KIND_LABELS[latest.kind]} · {new Date(latest.createdAtIso).toLocaleString('en-US')} ·{' '}
                {latest.animalCount} animals · {latest.photoCount} photos ·{' '}
                {formatByteSizePure(latest.byteSize)}
              </div>
            </>
          ) : nonEmptyRollingBackups.length > 0 ? (
            <>
              <div className={`${CN6} ${CL2} flex ${CN7} gap-1.5`}>
                <HardDrive className="w-3.5 h-3.5 text-[var(--workspace-sage)]" aria-hidden="true" />
                <span>
                  {nonEmptyRollingBackups.length} Backup
                  {nonEmptyRollingBackups.length === 1 ? 'Copy' : 'Copies'} Found
                </span>
              </div>
              <div className={`text-[11px] font-mono tabular-nums ${CL1}`}>
                Latest: {new Date(nonEmptyRollingBackups[0].savedAtIso).toLocaleString('en-US')} ·{' '}
                {nonEmptyRollingBackups[0].animalCount} animals ·{' '}
                {nonEmptyRollingBackups[0].photoCount} photos
              </div>
            </>
          ) : (
            <div className={`text-[11px] ${CL1}`}>
              {context.opfsColdCount > 0
                ? `Found offloaded animals in ${context.opfsColdCount} saved file${context.opfsColdCount === 1 ? '' : 's'}, or upload a backup file below.`
                : 'No local backup or Backup Copy was found in this browser. Upload a .JSON, .ZIP, or .SQLITE backup file below, or explicitly choose Start Fresh.'}
            </div>
          )}
        </div>

        <div className={`p-3 rounded-xl border ${CL0} space-y-2 text-xs`}>
          <RecoveryKeeperActionField />
          <button
            type="button"
            onClick={() =>
              void reportAction?.(
                'pedigree-storage-recovery',
                readRecoveryKeeperAction()
              )?.catch(() => setErrorMsg('Could not export the report. Try again.'))
            }
            className="min-h-[40px] underline"
          >
            Download Error Logs (.TXT)
          </button>
          <p className={`${CL1}`}>
            No workspace data or animal photos are included.
          </p>
        </div>

        {busyAction !== null && wipedNote && (
          <p
            role={busyAction === 'upload' ? undefined : 'status'}
            aria-live="polite"
            className={`text-[11px] ${CL1}`}
          >
            {wipedNote}
          </p>
        )}

        {errorMsg && (
          <div
            role="alert"
            className={`p-3 rounded-xl bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)] text-xs ${CL2}`}
          >
            {errorMsg}
          </div>
        )}

        <div className="space-y-2.5">
          {latest && (
            <button
              type="button"
              disabled={busyAction !== null}
              onClick={() => void restoreRecoveryOpfs()}
              className={`w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[var(--workspace-sage)] ${CN1} text-xs ${CN6} hover:opacity-95 ${CN4} inline-flex ${CN7} ${CN5} gap-2`}
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              {busyAction === 'opfs'
                ? 'Restoring local backup...'
                : `Restore Latest Local Backup (${latest.animalCount} animals)`}
            </button>
          )}

          {latest && (
            <p className={`text-[10px] leading-relaxed ${CL1}`}>
              This restores a local backup this build wrote. A backup from an earlier build is not
              imported by design — restore its JSON or ZIP backup file below, or pick a Backup Copy.
            </p>
          )}

          {nonEmptyRollingBackups.length > 0 &&
            onRestoreRollingBackup &&
            nonEmptyRollingBackups.slice(0, 3).map((rb, idx) => (
              <button
                key={rb.key}
                type="button"
                disabled={busyAction !== null}
                onClick={() => void restoreRecoveryRolling(rb.key)}
                className={`w-full min-h-[44px] px-4 py-2.5 rounded-xl text-xs ${CN6} ${CN4} inline-flex ${CN7} ${CN5} gap-2 ${
                  !latest && idx === 0
                    ? 'bg-[var(--workspace-sage)] ${CN1} hover:opacity-95'
                    : 'border border-[var(--workspace-border)] ${CN3} hover:bg-[var(--workspace-subtle)]'
                }`}
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                {busyAction === 'rolling'
                  ? 'Restoring Backup Copy...'
                  : `Restore Backup Copy (${new Date(rb.savedAtIso).toLocaleString('en-US')} · ${rb.animalCount} animals)`}
              </button>
            ))}

          {!latest &&
            coldStoreBundles.length > 0 &&
            onRestoreColdBundle &&
            coldStoreBundles.slice(0, 3).map((bundle) => (
              <button
                key={bundle.coldKey}
                type="button"
                disabled={busyAction !== null}
                onClick={() => void handleRestoreArchive(bundle.coldKey)}
                className={`w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[var(--workspace-sage)] ${CN1} text-xs ${CN6} hover:opacity-95 ${CN4} inline-flex ${CN7} ${CN5} gap-2`}
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                {busyAction === 'opfs'
                  ? 'Restoring offloaded animals...'
                  : `Restore offloaded animals (${bundle.speciesSummary.join(', ') || 'Herd'} · ${bundle.animalCount} animals)`}
              </button>
            ))}

          {pendingUpload && (
            <p role="status" aria-live="polite" className={`text-xs ${CL2}`}>
              {pendingUpload.warning}
            </p>
          )}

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
            onClick={() => {
              if (pendingUpload) void handleRestorePendingUpload();
              else fileInputRef.current?.click();
            }}
            className={`w-full min-h-[44px] px-4 py-2.5 rounded-xl border ${CL0} ${CN3} text-xs ${CN6} ${CN0} ${CN4} inline-flex ${CN7} ${CN5} gap-2`}
          >
            <Upload className="w-4 h-4" aria-hidden="true" />
            {busyAction === 'upload'
              ? 'Restoring backup...'
              : 'Restore from backup file (.JSON, .ZIP or .SQLITE)'}
          </button>

          {confirmReset ? (
            <div className={`p-3 rounded-xl ${CN3} border border-[var(--workspace-terracotta)] space-y-2`}>
              <div className={`text-[11px] ${CL2}`}>
                {confirmReset === 'sample'
                  ? 'This clears the corrupted/prior-use flag and reloads the sample starter herds. Existing local backups and offloaded animals stay untouched until overwritten.'
                  : 'This clears the corrupted/prior-use flag and starts again with an empty workspace: the preset species stay, no records are added. Existing local backups and offloaded animals stay untouched.'}
              </div>
              <div className={`flex flex-wrap ${CN7} gap-2`}>
                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={() => void resetRecoveryDialog(confirmReset)}
                  className={`min-h-[40px] px-3.5 py-1.5 rounded-lg bg-[var(--workspace-terracotta-button)] text-white text-xs ${CN6} ${CN4}`}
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
                  className={`min-h-[40px] px-3 py-1.5 rounded-lg border ${CL0} ${CN2} text-xs`}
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
                className={`w-full min-h-[42px] px-4 py-2 rounded-xl border ${CL0} ${CN2} text-xs ${CN6} ${CN0} ${CN4}`}
              >
                Start Over with an Empty App
              </button>
              <button
                type="button"
                disabled={busyAction !== null}
                onClick={() => setConfirmReset('sample')}
                className={`w-full min-h-[42px] px-4 py-2 rounded-xl text-xs font-medium ${CL1} hover:text-[var(--workspace-ink)] ${CN0} ${CN4}`}
              >
                Reload Sample Data
              </button>
            </div>
          )}
          <DeveloperRescueLink />
        </div>
      </div>
    </DialogShell>
  );
}
