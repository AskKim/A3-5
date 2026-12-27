/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Archive, SQLite and encrypted-backup restore handlers for the Import/Export hub.
 * PART 2 — FOR AI / DEVELOPERS: Extracted module; see parent panel/hook for wiring.
 */
import type { FormEvent } from 'react';
import type { RestoreDraft, useHubBackupActionsParams } from './hubBackupActionTypes';
import { clearFormDraft, readFormDraft, writeFormDraft } from '../../domain/models/helpers';
import {
  tryExtractEncryptedEnvelopeFromZip,
  tryParseEncryptedEnvelopeJson,
  type EncryptedPayloadEnvelope,
} from '../../domain/encryptedExport';
import {
  decryptBytesWithPassphrase,
  decryptTextWithPassphrase,
} from '../../app/ports/passphraseCrypto';
import {
  MAX_JSON_BACKUP_BYTES,
  MAX_SQLITE_DB_BYTES,
  MAX_ZIP_ARCHIVE_BYTES,
  validateUploadFileSize,
} from '../../domain/inputSanitization';
import { inspectBackupArchiveOffThread } from '../../app/ports/offThreadWorkerClient';
import { readBlobAsArrayBuffer, readBlobAsText } from '@utils/es2018Shims';
import { describeFailedRestore, describeUnreadableBackup } from './backupSentences';
import { handleBackupQuotaError, restoredBackupLine, sniffBackupBytes } from './hubBackupMessages';

/** Form-draft key for the restore's file metadata (never its bytes or passphrase). */
export const RESTORE_DRAFT_KEY = 'backup-restore:pending';

/** Reads the saved restore metadata, dropping a malformed draft. */
export function readRestoreDraft(): RestoreDraft | null {
  const raw = readFormDraft<Partial<RestoreDraft>>(RESTORE_DRAFT_KEY);
  if (
    !raw ||
    typeof raw.fileName !== 'string' ||
    !raw.fileName.trim() ||
    typeof raw.size !== 'number' ||
    !Number.isFinite(raw.size) ||
    typeof raw.lastModified !== 'number' ||
    !Number.isFinite(raw.lastModified) ||
    (raw.mode !== 'merge' && raw.mode !== 'replace')
  ) {
    return null;
  }
  return {
    fileName: raw.fileName,
    size: raw.size,
    lastModified: raw.lastModified,
    mode: raw.mode,
  };
}

/** Stores only what a File cannot keep across a reload: name, size, timestamp and mode. */
export function writeRestoreDraft(file: File, mode: 'merge' | 'replace'): RestoreDraft {
  const draft: RestoreDraft = {
    fileName: file.name,
    size: file.size,
    lastModified: file.lastModified,
    mode,
  };
  writeFormDraft(RESTORE_DRAFT_KEY, draft);
  return draft;
}

export function clearRestoreDraft(): void {
  clearFormDraft(RESTORE_DRAFT_KEY);
}

export function createHubBackupImportActions(params: useHubBackupActionsParams) {
  const {
    activeDeviceTier,
    activeTierPolicy,
    onImportBackupArchive,
    onImportJson,
    onImportSqliteBytes,
    onInspectSqliteRestoreBytes,
    onRestoreSummary,
    onRestoreDraftChange,
    pendingRestoreInspection,
    pendingRestorePassphrasePrompt,
    restoreCommitLock,
    setImportError,
    setImportFeedback,
    setPendingLargeRestore,
    setPendingRestoreInspection,
    setPendingRestorePassphrasePrompt,
    setRestoreInspectBusy,
    snapshot,
  } = params;

  const rememberRestoreDraft = (file: File, mode: 'merge' | 'replace') => {
    const draft = writeRestoreDraft(file, mode);
    onRestoreDraftChange?.(draft);
  };

  const forgetRestoreDraft = () => {
    clearRestoreDraft();
    onRestoreDraftChange?.(null);
  };

  const resetImportState = () => {
    forgetRestoreDraft();
    setImportError(null);
    setImportFeedback(null);
    setPendingRestorePassphrasePrompt(null);
    setPendingRestoreInspection(null);
  };

  const needsLargeRestoreConfirm = (file: File, skipTierCheck: boolean) =>
    !skipTierCheck &&
    activeDeviceTier <= 2 &&
    file.size > activeTierPolicy.maxSafeImportBytesHint;

  const promptRestorePassphrase = (
    file: File,
    sourceFormat: 'json' | 'zip',
    mode: 'merge' | 'replace',
    envelope: EncryptedPayloadEnvelope
  ) => {
    setPendingRestorePassphrasePrompt({
      fileName: file.name,
      sourceFormat,
      mode,
      envelope,
      passphrase: '',
      error: null,
    });
  };

  const inspectPendingRestore = async (
    bytes: Uint8Array,
    fileName: string,
    mode: 'merge' | 'replace',
    extra: { jsonText?: string; archiveBytes?: Uint8Array }
  ) => {
    setRestoreInspectBusy(true);
    const { inspection } = await inspectBackupArchiveOffThread(bytes, fileName, snapshot, false);
    setPendingRestoreInspection({ inspection, mode, ...extra });
  };

  const handleBackupArchiveUpload = async (
    file: File | undefined,
    mode: 'merge' | 'replace',
    skipTierCheck = false
  ) => {
    if (!file) return;
    resetImportState();
    let jsonText: string | null = null;
    try {
      const lower = file.name.toLowerCase();
      let kind = '';
      try {
        kind = sniffBackupBytes(new Uint8Array(await readBlobAsArrayBuffer(file.slice(0, 64))));
      } catch {
        // Fall back to the extension when the browser cannot peek the first bytes.
      }
      if (kind === 'sqlite') {
        await handleSqliteUpload(file, skipTierCheck);
        return;
      }
      const isJson =
        kind === 'zip' ? false : kind === 'json' ? true : lower.endsWith('.json') && !lower.endsWith('.zip');
      const sizeCheck = validateUploadFileSize(
        file.name,
        file.size,
        isJson ? MAX_JSON_BACKUP_BYTES : MAX_ZIP_ARCHIVE_BYTES,
        isJson ? 'a JSON backup file' : 'a backup .ZIP archive'
      );
      if (!sizeCheck.ok) {
        setImportError(sizeCheck.error);
        return;
      }
      rememberRestoreDraft(file, mode);
      if (needsLargeRestoreConfirm(file, skipTierCheck)) {
        setPendingLargeRestore({ file, kind: 'archive', mode });
        return;
      }
      setPendingLargeRestore(null);
      if (isJson) {
        const text = await readBlobAsText(file);
        jsonText = text;
        const encryptedEnvelope = tryParseEncryptedEnvelopeJson(text);
        if (encryptedEnvelope) {
          promptRestorePassphrase(file, 'json', mode, encryptedEnvelope);
          return;
        }
        await inspectPendingRestore(new TextEncoder().encode(text), file.name, mode, { jsonText: text });
      } else {
        const buf = await readBlobAsArrayBuffer(file);
        const rawBytes = new Uint8Array(buf);
        const encryptedEnvelope = tryExtractEncryptedEnvelopeFromZip(rawBytes, file.name);
        if (encryptedEnvelope) {
          promptRestorePassphrase(file, 'zip', mode, encryptedEnvelope);
          return;
        }
        await inspectPendingRestore(rawBytes, file.name, mode, { archiveBytes: rawBytes });
      }
    } catch (err) {
      handleBackupQuotaError(err);
      forgetRestoreDraft();
      // Surfaced to user via setImportError. The sentence is ours, so no parser text reaches a keeper,
      // and the merge input says the same words as the restore input. The error is passed only so a
      // whole file refused for its schema is not called half a backup.
      setImportError(describeUnreadableBackup(file.name, jsonText, err));
    } finally {
      setRestoreInspectBusy(false);
    }
  };

  const handleDecryptAndInspectBackup = async (e: FormEvent) => {
    e.preventDefault();
    if (!pendingRestorePassphrasePrompt) return;
    const prompt = pendingRestorePassphrasePrompt;
    setRestoreInspectBusy(true);
    try {
      const plainText =
        prompt.sourceFormat === 'json'
          ? await decryptTextWithPassphrase(prompt.envelope, prompt.passphrase)
          : null;
      const plainBytes =
        plainText !== null
          ? new TextEncoder().encode(plainText)
          : await decryptBytesWithPassphrase(prompt.envelope, prompt.passphrase);
      const { inspection } = await inspectBackupArchiveOffThread(
        plainBytes,
        prompt.fileName,
        snapshot,
        true
      );
      setPendingRestorePassphrasePrompt(null);
      setPendingRestoreInspection({
        inspection,
        mode: prompt.mode,
        ...(plainText !== null ? { jsonText: plainText } : { archiveBytes: plainBytes }),
      });
    } catch {
      // Surfaced to user via passphrase prompt error state. A decrypt error is never shown: its text
      // names cipher internals, so the keeper gets the one sentence that says what to try next.
      setPendingRestorePassphrasePrompt((prev) =>
        prev
          ? { ...prev, error: 'Incorrect passphrase or damaged encrypted archive. Try again.' }
          : null
      );
    } finally {
      setRestoreInspectBusy(false);
    }
  };

  /**
   * Hands the restore's words to the card when there is one, and otherwise to this panel's own line.
   * The panel's line is cleared in the first case: the card is where the words live now.
   */
  const publishRestoreSummary = (lines: string[]) => {
    if (onRestoreSummary) {
      onRestoreSummary(lines);
      setImportFeedback(null);
      return;
    }
    setImportFeedback(lines.join('\n'));
  };

  const handleConfirmPendingRestore = async () => {
    if (!pendingRestoreInspection) return;
    await restoreCommitLock.runLocked(async () => {
      const pending = pendingRestoreInspection;
      setImportError(null);
      setImportFeedback(
        `Restoring ${pending.inspection.animalCount.toLocaleString()} animal${pending.inspection.animalCount === 1 ? '' : 's'} (${pending.inspection.activeAnimalCount.toLocaleString()} active, ${pending.inspection.archivedAnimalCount.toLocaleString()} archived) from "${pending.inspection.fileName}". This can take a few seconds on a phone — keep this screen open.`
      );
      // One paint before the restore write, so the note is on screen while it runs.
      await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
      try {
        if (pending.sqliteBytes) {
          await onImportSqliteBytes(pending.sqliteBytes);
          publishRestoreSummary([restoredBackupLine('SQLite database', pending.inspection.fileName, pending.inspection)]);
        } else if (pending.jsonText !== undefined) {
          const summaryLines = await onImportJson(pending.jsonText, pending.mode);
          publishRestoreSummary(
            summaryLines && summaryLines.length > 0
              ? summaryLines
              : [
                  pending.mode === 'replace'
                    ? restoredBackupLine('JSON backup', pending.inspection.fileName, pending.inspection)
                    : `Merged JSON backup "${pending.inspection.fileName}".`,
                ]
          );
        } else if (pending.archiveBytes) {
          const summaryLines = await onImportBackupArchive(
            pending.archiveBytes,
            pending.inspection.fileName,
            pending.mode
          );
          publishRestoreSummary(
            summaryLines && summaryLines.length > 0
              ? summaryLines
              : [
                  pending.mode === 'replace'
                    ? restoredBackupLine('archive', pending.inspection.fileName, pending.inspection)
                    : `Merged archive "${pending.inspection.fileName}".`,
                ]
          );
        }
        setPendingRestoreInspection(null);
        forgetRestoreDraft();
      } catch (err) {
        handleBackupQuotaError(err);
        // Surfaced to user via setImportError. The sentence is ours, so no parser text reaches a keeper.
        setImportError(describeFailedRestore(pending.inspection.fileName, err));
      }
    });
  };

  const handleSqliteUpload = async (file: File | undefined, skipTierCheck = false) => {
    if (!file) return;
    resetImportState();
    try {
      const sizeCheck = validateUploadFileSize(
        file.name,
        file.size,
        MAX_SQLITE_DB_BYTES,
        'a SQLite database'
      );
      if (!sizeCheck.ok) {
        setImportError(sizeCheck.error);
        return;
      }
      rememberRestoreDraft(file, 'replace');
      if (needsLargeRestoreConfirm(file, skipTierCheck)) {
        setPendingLargeRestore({ file, kind: 'sqlite' });
        return;
      }
      setPendingLargeRestore(null);
      const buf = await readBlobAsArrayBuffer(file);
      const sqliteBytes = new Uint8Array(buf);
      const kind = sniffBackupBytes(sqliteBytes);
      if (kind === 'zip' || kind === 'json') {
        // A JSON or ZIP backup renamed to `.sqlite` is still a JSON or ZIP backup.
        await handleBackupArchiveUpload(
          new File([sqliteBytes], file.name, { type: file.type || 'application/octet-stream' }),
          'replace',
          skipTierCheck
        );
        return;
      }
      if (onInspectSqliteRestoreBytes) {
        setRestoreInspectBusy(true);
        const inspection = await onInspectSqliteRestoreBytes(sqliteBytes, file.name);
        setPendingRestoreInspection({
          inspection,
          mode: 'replace',
          sqliteBytes,
        });
      } else {
        await onImportSqliteBytes(sqliteBytes);
        forgetRestoreDraft();
      }
    } catch (err) {
      handleBackupQuotaError(err);
      forgetRestoreDraft();
      // Surfaced to user via setImportError. The sentence is ours, so no parser text reaches a keeper.
      setImportError(describeUnreadableBackup(file.name, null, err));
    } finally {
      setRestoreInspectBusy(false);
    }
  };

  return [
    handleBackupArchiveUpload,
    handleDecryptAndInspectBackup,
    handleConfirmPendingRestore,
    handleSqliteUpload,
  ] as const;
}
