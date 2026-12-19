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
import { formatByteSizePure } from '../domain/imageOptimizationSpec';
import {
  MAX_JSON_BACKUP_BYTES,
  MAX_SQLITE_DB_BYTES,
  MAX_ZIP_ARCHIVE_BYTES,
  validateUploadFileSize,
} from '../domain/inputSanitization';
import { ColdStoreIndexEntry, VAULT_KIND_LABELS } from '../domain/backupVault';
import type { WipedStorageRecoveryContext } from '../app/ports/opfsStorage';
import type { RollingBackupMeta } from '../app/ports/storageProtection';
import { useAccessibleDialog } from '../utils/useAccessibleDialog';
import { DialogShell } from './DialogShell';
import { readBlobAsArrayBuffer, readBlobAsText } from '../utils/es2018Shims';
import { describeUnreadableBackup } from './hub/backupSentences';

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
/** One paint before a heavy write: a phone must see the busy note, not a frozen dialog. */
const afterPaint = () =>
  new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
function KeeperActionField() {
  return (
    <label>
      What were you doing?
      <textarea id="keeper-action" />
      Optional. Goes in report.
    </label>
  );
}
const readKeeperAction = () =>
  (document.getElementById('keeper-action') as HTMLTextAreaElement).value;

const RESTORE_NOTE =
  'Restoring this device\u2019s backup. This can take a few seconds on a phone \u2014 keep this screen open.';

/** What every refused restore on this screen promises: nothing was touched, and here is the next try. */
const REFUSED = 'Nothing was changed. Try it again, or pick another backup.';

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

  const handleRestoreOpfs = async () => {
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

  const handleRestoreRolling = async (key: string) => {
    if (!onRestoreRollingBackup) return;
    setErrorMsg(null);
    setWipedNote(RESTORE_NOTE);
    setBusyAction('rolling');
    await afterPaint();
    try {
      await onRestoreRollingBackup(key);
    } catch {
      // Surfaced to user via setErrorMsg. The sentence is ours, so no parser text reaches a keeper.
      setErrorMsg(`That rolling backup could not be restored. ${REFUSED}`);
    } finally {
      setBusyAction(null);
      setWipedNote(null);
    }
  };

  const handleRestoreArchive = async (coldKey: string) => {
    if (!onRestoreColdBundle) return;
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
    /** The JSON text as read, so a refusal can say whether the file starts like a backup. */
    let jsonText: string | null = null;
    try {
      const lower = file.name.toLowerCase();
      if (lower.endsWith('.json')) {
        const check = validateUploadFileSize(file.name, file.size, MAX_JSON_BACKUP_BYTES, 'JSON backup');
        if (!check.ok) {
          setErrorMsg(check.error);
          return;
        }
        jsonText = await readBlobAsText(file);
        await onImportJsonReplace(jsonText);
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
    } catch (err) {
      // Surfaced to user via setErrorMsg. The same plain sentence the hub's restore doors use, so the
      // parser's own words never reach a keeper on this door either.
      setErrorMsg(describeUnreadableBackup(file.name, jsonText, err));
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
      className={`fixed inset-0 kb-overlay z-50 bg-black/70 backdrop-blur-xs flex ${CN7} ${CN5}`}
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
                  No herd records or backup were found in this browser. Upload an exported backup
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
                  {nonEmptyRollingBackups.length} Rolling IndexedDB Snapshot
                  {nonEmptyRollingBackups.length === 1 ? '' : 's'} Found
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
                ? `Found offloaded animals in ${context.opfsColdCount} saved file${context.opfsColdCount === 1 ? '' : 's'}, or upload an exported backup file below.`
                : 'No local backup or rolling snapshot was found in this browser. Upload an exported .JSON, .ZIP, or .SQLITE backup file below, or explicitly choose Start Fresh.'}
            </div>
          )}
        </div>

        <div className={`p-3 rounded-xl border ${CL0} space-y-2 text-xs`}>
          <KeeperActionField />
          <button
            type="button"
            onClick={() =>
              void reportAction?.(
                'pedigree-storage-recovery',
                readKeeperAction()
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
          <p role="status" aria-live="polite" className={`text-[11px] ${CL1}`}>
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
              onClick={() => void handleRestoreOpfs()}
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
                className={`w-full min-h-[44px] px-4 py-2.5 rounded-xl text-xs ${CN6} ${CN4} inline-flex ${CN7} ${CN5} gap-2 ${
                  !latest && idx === 0
                    ? 'bg-[var(--workspace-sage)] ${CN1} hover:opacity-95'
                    : 'border border-[var(--workspace-border)] ${CN3} hover:bg-[var(--workspace-subtle)]'
                }`}
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                {busyAction === 'rolling'
                  ? 'Restoring Rolling Snapshot...'
                  : `Restore Rolling Backup (${new Date(rb.savedAtIso).toLocaleString('en-US')} · ${rb.animalCount} animals)`}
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
            className={`w-full min-h-[44px] px-4 py-2.5 rounded-xl border ${CL0} ${CN3} text-xs ${CN6} ${CN0} ${CN4} inline-flex ${CN7} ${CN5} gap-2`}
          >
            <Upload className="w-4 h-4" aria-hidden="true" />
            {busyAction === 'upload'
              ? 'Importing Backup File...'
              : 'Upload Backup File (.JSON / .ZIP / .SQLITE)'}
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
                  onClick={() => void handleReset(confirmReset)}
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
        </div>
      </div>
    </DialogShell>
  );
}
