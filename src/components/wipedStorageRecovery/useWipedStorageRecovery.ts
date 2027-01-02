/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The recovery dialog's state and actions: restore the latest local backup, a Backup Copy, offloaded animals or an uploaded backup file; warn before an older unsealed backup; and start over with sample or empty data.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `useWipedStorageRecovery` owns the dialog's busy, note, error and confirm state, file-size and magic-byte checks, pending unsealed-upload confirmation, and async handlers over the recovery props; returns `null` while closed and exposes `View`.
 */

import { useRef, useState } from 'react';
import { afterPaint } from '@utils/browserUiHelpers';
import { useAccessibleDialog } from '@utils/useAccessibleDialog';
import { MAX_JSON_BACKUP_BYTES, MAX_SQLITE_DB_BYTES, MAX_ZIP_ARCHIVE_BYTES, hasJsonMagic, hasZipMagic, sanitizeFileName, validateSqliteFileHeader, validateUploadFileSize } from '../../domain/inputSanitization';
import { readBlobAsArrayBuffer, readBlobAsText } from '@utils/es2018Shims';
import { describeFailedRestore, describeUnreadableBackup } from '../hub/backupSentences';
import { olderBackupWarning, REFUSED, RESTORE_NOTE, type PendingUpload, type WipedStorageRecoveryModalProps } from './shared';

export function useWipedStorageRecovery(props: WipedStorageRecoveryModalProps) {
  const { context, coldStoreBundles = [], rollingBackups = [], onRestoreLatestOpfs, onRestoreRollingBackup, onRestoreColdBundle, onImportJsonReplace, onImportArchiveReplace, onImportSqlite, onReloadSampleData, onStartOverEmpty } = props;
  const isOpen = Boolean(context?.detected);
  const [busy, setBusyAction] = useState<'opfs' | 'rolling' | 'upload' | 'fresh' | null>(null);
  const [reset, setReset] = useState<'sample' | 'empty' | null>(null);
  /** Shown while a rebuild runs, so the dialog reads as busy instead of frozen. */
  const [note, setWipedNote] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [pending, setPendingUpload] = useState<PendingUpload | null>(null);
  const report = window.__RECOVERY_REPORT__;
  const fileRef = useRef<HTMLInputElement | null>(null);
  const ref = useAccessibleDialog({ isOpen, closeOnEscape: false, onClose: () => {} });
  if (!isOpen || !context) return null;

  const latest = context.latestOpfsBackup;
  const rolling = rollingBackups.filter(
    (item) => item.animalCount > 0 || item.speciesCount > 0
  );
  const corrupt =
    context.reason === 'corrupted_sqlite' || Boolean(context.corruptionError);
  const wsName =
    context.sentinel?.workspaceName || latest?.workspaceName || 'My Workspace';
  /**
   * A prior-use marker alone is a stale localStorage note, not proof that this browser holds a herd.
   * When no backup can be restored, the card says plainly that the herd was not found. It makes no
   * claim that storage was cleared and prints no count it cannot back from a real backup.
   */
  const hasRecoverableBackup =
    Boolean(latest) ||
    rolling.length > 0 ||
    context.opfsColdCount > 0 ||
    coldStoreBundles.length > 0;
  const marker =
    !corrupt && context.reason === 'sentinel' && !hasRecoverableBackup;
  /**
   * The count beside "evidence of prior use" comes only from a backup this card can actually restore.
   * The prior-use marker outlives cleared site data, so it says a workspace existed and nothing about
   * records that survived. With every store empty, the card names no count instead of a stale one.
   */
  const animals = latest?.animalCount ?? rolling[0]?.animalCount ?? 0;

  const restoreRecoveryOpfs = async () => {
    setPendingUpload(null);
    setErr(null);
    setWipedNote(RESTORE_NOTE);
    setBusyAction('opfs');
    await afterPaint();
    try {
      await onRestoreLatestOpfs();
    } catch {
      // Surfaced to user via setErrorMsg. The sentence is ours, so no parser text reaches a keeper.
      setErr(`The latest local backup could not be restored. ${REFUSED}`);
    } finally {
      setBusyAction(null);
      setWipedNote(null);
    }
  };

  const restoreRecoveryRolling = async (key: string) => {
    if (!onRestoreRollingBackup) return;
    setPendingUpload(null);
    setErr(null);
    setWipedNote(RESTORE_NOTE);
    setBusyAction('rolling');
    await afterPaint();
    try {
      await onRestoreRollingBackup(key);
    } catch {
      // Surfaced to user via setErrorMsg. The sentence is ours, so no parser text reaches a keeper.
      setErr(`That Backup Copy could not be restored. ${REFUSED}`);
    } finally {
      setBusyAction(null);
      setWipedNote(null);
    }
  };

  const handleRestoreArchive = async (coldKey: string) => {
    if (!onRestoreColdBundle) return;
    setPendingUpload(null);
    setErr(null);
    setWipedNote(RESTORE_NOTE);
    setBusyAction('opfs');
    await afterPaint();
    try {
      await onRestoreColdBundle(coldKey);
    } catch {
      // Surfaced to user via setErrorMsg. The sentence is ours, so no parser text reaches a keeper.
      setErr(`Those offloaded animals could not be restored. ${REFUSED}`);
    } finally {
      setBusyAction(null);
      setWipedNote(null);
    }
  };

  const handleFileUpload = async (file: File | undefined) => {
    if (!file) return;
    setErr(null);
    setWipedNote(RESTORE_NOTE);
    setBusyAction('upload');
    await afterPaint();
    const safeName = sanitizeFileName(file.name);
    /** The JSON text as read, so a refusal can say whether the file starts like a backup. */
    let jsonText: string | null = null;
    try {
      const lower = safeName.toLowerCase();
      // Sniff the first bytes when the name does not say what the file is, so a renamed backup
      // still reaches the right door instead of a plain refusal.
      let sniffed: 'json' | 'zip' | 'sqlite' | null = null;
      if (!/\.(json|zip|sqlite|db|sqlite3)$/.test(lower)) {
        const sniffHead = new Uint8Array(await readBlobAsArrayBuffer(file.slice(0, 64)));
        if (hasJsonMagic(sniffHead)) sniffed = 'json';
        else if (hasZipMagic(sniffHead)) sniffed = 'zip';
        else if (String.fromCharCode(...sniffHead.slice(0, 15)) === 'SQLite format 3') sniffed = 'sqlite';
      }
      if (lower.endsWith('.json') || lower.endsWith('.zip') || sniffed === 'json' || sniffed === 'zip') {
        const isJson = lower.endsWith('.json') || sniffed === 'json';
        const check = validateUploadFileSize(
          safeName,
          file.size,
          isJson ? MAX_JSON_BACKUP_BYTES : MAX_ZIP_ARCHIVE_BYTES,
          isJson ? 'JSON backup' : 'ZIP backup'
        );
        if (!check.ok) {
          setErr(check.error);
          return;
        }
        const head = new Uint8Array(await readBlobAsArrayBuffer(file.slice(0, 64)));
        if (isJson ? !hasJsonMagic(head) : !hasZipMagic(head)) {
          setErr(describeUnreadableBackup(safeName, null));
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
      } else if (lower.endsWith('.sqlite') || lower.endsWith('.db') || lower.endsWith('.sqlite3') || sniffed === 'sqlite') {
        const check = validateUploadFileSize(safeName, file.size, MAX_SQLITE_DB_BYTES, 'SQLite database');
        if (!check.ok) {
          setErr(check.error);
          return;
        }
        const buf = await readBlobAsArrayBuffer(file);
        const sqliteBytes = new Uint8Array(buf);
        const headerCheck = validateSqliteFileHeader(sqliteBytes, safeName);
        if (!headerCheck.ok) {
          setErr(describeUnreadableBackup(safeName, null, new Error(headerCheck.error)));
          return;
        }
        // A SQLite file replaces the whole local database, so show what was picked and wait for
        // the keeper's confirmation before anything is written.
        setBusyAction(null);
        setWipedNote(null);
        setPendingUpload({
          kind: 'sqlite',
          fileName: safeName,
          sqliteBytes,
          warning: `${safeName} replaces the whole local database with the copy inside this file. Press the button again to restore it.`,
        });
        return;
      } else {
        setErr('Please choose a .JSON, .ZIP, or .SQLITE backup file.');
      }
    } catch (err) {
      // Surfaced to user via setErrorMsg. The same plain sentence the hub's restore doors use, so the
      // parser's own words never reach a keeper on this door either.
      setErr(describeUnreadableBackup(safeName, jsonText, err));
    } finally {
      setBusyAction(null);
      setWipedNote(null);
    }
  };

  const handleRestorePendingUpload = async () => {
    if (!pending) return;
    const upload = pending;
    setErr(null);
    setWipedNote(RESTORE_NOTE);
    setBusyAction('upload');
    await afterPaint();
    try {
      if (upload.kind === 'json') await onImportJsonReplace(upload.jsonText);
      else if (upload.kind === 'sqlite') await onImportSqlite(upload.sqliteBytes);
      else await onImportArchiveReplace(upload.bytes, upload.fileName);
      setPendingUpload(null);
    } catch (err) {
      // Surfaced to user via setErrorMsg. The same plain sentence the other restore doors use.
      setPendingUpload(null);
      setErr(describeFailedRestore(upload.fileName, err));
    } finally {
      setBusyAction(null);
      setWipedNote(null);
    }
  };

  const resetRecoveryDialog = async (mode: 'sample' | 'empty') => {
    setPendingUpload(null);
    setErr(null);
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
      setReset(null);
    } catch {
      // Surfaced to user via setErrorMsg. The sentence is ours, so no parser text reaches a keeper.
      setErr(
        mode === 'sample'
          ? 'The sample herds could not be reloaded. Nothing was changed. Try again.'
          : 'The workspace could not be rebuilt. Nothing was changed. Try again.'
      );
    } finally {
      setBusyAction(null);
      setWipedNote(null);
    }
  };

  return {
    ref,
    context,
    coldStoreBundles,
    onRestoreRollingBackup,
    onRestoreColdBundle,
    latest,
    rolling,
    corrupt,
    wsName,
    marker,
    animals,
    report,
    fileRef,
    busy,
    reset,
    note,
    err,
    pending,
    setErr,
    setReset,
    restoreRecoveryOpfs,
    restoreRecoveryRolling,
    handleRestoreArchive,
    handleFileUpload,
    handleRestorePendingUpload,
    resetRecoveryDialog,
  };
}

export type View = NonNullable<ReturnType<typeof useWipedStorageRecovery>>;
