/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Archive, SQLite and encrypted-backup restore handlers for the Import/Export hub.
 * PART 2 — FOR AI / DEVELOPERS: Extracted module; see parent panel/hook for wiring.
 */
import type { FormEvent } from 'react';
import type { ImportSummaryLine } from '../../domain/importedAnimalCompleteness';
import type { RestoreDraft, useHubBackupActionsParams } from './hubBackupActionTypes';
import { clearFormDraft, readFormDraft, writeFormDraft } from '../../domain/models/helpers';
import { encodeUtf8 } from '../../utils/utf8Codec';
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
  sanitizeFileName,
  validateSqliteFileHeader,
  validateUploadFileSize,
} from '../../domain/inputSanitization';
import { inspectBackupArchiveOffThread } from '../../app/ports/offThreadWorkerClient';
import { readBlobAsArrayBuffer, readBlobAsText } from '@utils/es2018Shims';
import { describeFailedRestore, describeUnreadableBackup } from './backupSentences';
import { handleBackupQuotaError, restoredBackupLine, sniffBackupBytes, sniffNonBackupKind } from './hubBackupMessages';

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
    fileName: sanitizeFileName(raw.fileName),
    size: raw.size,
    lastModified: raw.lastModified,
    mode: raw.mode,
  };
}

/** Stores only what a File cannot keep across a reload: name, size, timestamp and mode. */
export function writeRestoreDraft(file: File, mode: 'merge' | 'replace'): RestoreDraft {
  const draft: RestoreDraft = {
    fileName: sanitizeFileName(file.name),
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

  const safeNameFile = (file: File, safeName: string) =>
    safeName === file.name
      ? file
      : new File([file], safeName, {
          type: file.type || 'application/octet-stream',
          lastModified: file.lastModified,
        });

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
      fileName: sanitizeFileName(file.name),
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
    const safeName = sanitizeFileName(file.name);
    let jsonText: string | null = null;
    try {
      let kind = '';
      let head: Uint8Array | null = null;
      try {
        head = new Uint8Array(await readBlobAsArrayBuffer(file.slice(0, 64)));
        kind = sniffBackupBytes(head);
      } catch {
        // A file whose first bytes cannot be peeked has no proven magic.
      }
      if (kind === 'sqlite') {
        await handleSqliteUpload(file, skipTierCheck);
        return;
      }
      if (kind !== 'json' && kind !== 'zip') {
        const cause = head ? new Error(`file bytes are ${sniffNonBackupKind(head)}`) : undefined;
        setImportError(describeUnreadableBackup(safeName, null, cause));
        return;
      }
      const isJson = kind === 'json';
      const sizeCheck = validateUploadFileSize(
        safeName,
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
        setPendingLargeRestore({ file: safeNameFile(file, safeName), kind: 'archive', mode });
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
        await inspectPendingRestore(encodeUtf8(text), safeName, mode, { jsonText: text });
      } else {
        const buf = await readBlobAsArrayBuffer(file);
        const rawBytes = new Uint8Array(buf);
        const encryptedEnvelope = tryExtractEncryptedEnvelopeFromZip(rawBytes, safeName);
        if (encryptedEnvelope) {
          promptRestorePassphrase(file, 'zip', mode, encryptedEnvelope);
          return;
        }
        await inspectPendingRestore(rawBytes, safeName, mode, { archiveBytes: rawBytes });
      }
    } catch (err) {
      handleBackupQuotaError(err);
      forgetRestoreDraft();
      // Surfaced to user via setImportError. The sentence is ours, so no parser text reaches a keeper,
      // and the merge input says the same words as the restore input. The error is passed only so a
      // whole file refused for its schema is not called half a backup.
      setImportError(describeUnreadableBackup(safeName, jsonText, err));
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
          ? encodeUtf8(plainText)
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
  const publishRestoreSummary = (lines: ImportSummaryLine[]) => {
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
      const safeName = sanitizeFileName(pending.inspection.fileName);
      setImportError(null);
      setImportFeedback(
        `Restoring ${pending.inspection.animalCount.toLocaleString()} animal${pending.inspection.animalCount === 1 ? '' : 's'} (${pending.inspection.activeAnimalCount.toLocaleString()} active, ${pending.inspection.archivedAnimalCount.toLocaleString()} archived) from "${safeName}". This can take a few seconds on a phone — keep this screen open.`
      );
      // One paint before the restore write, so the note is on screen while it runs.
      await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
      try {
        if (pending.sqliteBytes) {
          await onImportSqliteBytes(pending.sqliteBytes);
          publishRestoreSummary([restoredBackupLine('SQLite database', safeName, pending.inspection)]);
        } else if (pending.jsonText !== undefined) {
          const summaryLines = await onImportJson(pending.jsonText, pending.mode);
          publishRestoreSummary(
            summaryLines && summaryLines.length > 0
              ? summaryLines
              : [
                  pending.mode === 'replace'
                    ? restoredBackupLine('JSON backup', safeName, pending.inspection)
                    : `Merged JSON backup "${safeName}".`,
                ]
          );
        } else if (pending.archiveBytes) {
          const summaryLines = await onImportBackupArchive(
            pending.archiveBytes,
            safeName,
            pending.mode
          );
          publishRestoreSummary(
            summaryLines && summaryLines.length > 0
              ? summaryLines
              : [
                  pending.mode === 'replace'
                    ? restoredBackupLine('archive', safeName, pending.inspection)
                    : `Merged archive "${safeName}".`,
                ]
          );
        }
        setPendingRestoreInspection(null);
        forgetRestoreDraft();
      } catch (err) {
        handleBackupQuotaError(err);
        // Surfaced to user via setImportError. The sentence is ours, so no parser text reaches a keeper.
        setImportError(describeFailedRestore(safeName, err));
      }
    });
  };

  const handleSqliteUpload = async (file: File | undefined, skipTierCheck = false) => {
    if (!file) return;
    resetImportState();
    const safeName = sanitizeFileName(file.name);
    try {
      const sizeCheck = validateUploadFileSize(
        safeName,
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
        setPendingLargeRestore({ file: safeNameFile(file, safeName), kind: 'sqlite' });
        return;
      }
      setPendingLargeRestore(null);
      const buf = await readBlobAsArrayBuffer(file);
      const sqliteBytes = new Uint8Array(buf);
      const kind = sniffBackupBytes(sqliteBytes);
      if (kind === 'zip' || kind === 'json') {
        // A JSON or ZIP backup renamed to `.sqlite` is still a JSON or ZIP backup.
        await handleBackupArchiveUpload(
          new File([sqliteBytes], safeName, { type: file.type || 'application/octet-stream' }),
          'replace',
          skipTierCheck
        );
        return;
      }
      const headerCheck = validateSqliteFileHeader(sqliteBytes, safeName);
      if (!headerCheck.ok) {
        forgetRestoreDraft();
        setImportError(describeUnreadableBackup(safeName, null, new Error(headerCheck.error)));
        return;
      }
      if (onInspectSqliteRestoreBytes) {
        setRestoreInspectBusy(true);
        const inspection = await onInspectSqliteRestoreBytes(sqliteBytes, safeName);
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
      setImportError(describeUnreadableBackup(safeName, null, err));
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
