/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The restore inspection handlers — sniffing an uploaded backup archive or SQLite file, checking its size and tier, and decrypting an encrypted archive for a dry run.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Split out of `useHubBackupActions.ts` so the restore-upload concern owns its imports.
 * Handlers are unchanged in body, order, guards, thresholds and messages.
 */
import {
  tryExtractEncryptedEnvelopeFromZip,
  tryParseEncryptedEnvelopeJson,
} from '../../domain/encryptedExport';
import {
  MAX_JSON_BACKUP_BYTES,
  MAX_SQLITE_DB_BYTES,
  MAX_ZIP_ARCHIVE_BYTES,
  validateUploadFileSize,
} from '../../domain/inputSanitization';
import { inspectBackupArchiveOffThread } from '../../app/ports/offThreadWorkerClient';
import {
  decryptBytesWithPassphrase,
  decryptTextWithPassphrase,
} from '../../app/ports/passphraseCrypto';
import { readBlobAsArrayBuffer, readBlobAsText } from '@utils/es2018Shims';
import { describeUnreadableBackup } from './backupSentences';
import { sniffBackupBytes } from './hubBackupActionHelpers';
import { isQuotaExceededError, writeStorageFullKnown } from '../../app/ports/storageProtection';
import type { useHubBackupActionsParams } from './hubBackupActionsTypes';

export type HubBackupRestoreUploadParams = useHubBackupActionsParams;

export function createHubBackupRestoreUploadActions(params: HubBackupRestoreUploadParams) {
  const {
    activeDeviceTier,
    activeTierPolicy,
    onImportSqliteBytes,
    onInspectSqliteRestoreBytes,
    setImportError,
    setImportFeedback,
    setPendingLargeRestore,
    setPendingRestoreInspection,
    setRestoreInspectBusy,
    snapshot,
    setPendingRestorePassphrasePrompt,
  } = params;
  const handleBackupArchiveUpload = async (
    file: File | undefined,
    mode: 'merge' | 'replace',
    skipTierCheck = false
  ) => {
    if (!file) return;
    setImportError(null);
    setImportFeedback(null);
    setPendingRestorePassphrasePrompt(null);
    setPendingRestoreInspection(null);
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
      if (
        !skipTierCheck &&
        activeDeviceTier <= 2 &&
        file.size > activeTierPolicy.maxSafeImportBytesHint
      ) {
        setPendingLargeRestore({ file, kind: 'archive', mode });
        return;
      }
      setPendingLargeRestore(null);
      if (isJson) {
        const text = await readBlobAsText(file);
        jsonText = text;
        const encryptedEnvelope = tryParseEncryptedEnvelopeJson(text);
        if (encryptedEnvelope) {
          setPendingRestorePassphrasePrompt({
            fileName: file.name,
            sourceFormat: 'json',
            mode,
            envelope: encryptedEnvelope,
            passphrase: '',
            error: null,
          });
          return;
        }
        setRestoreInspectBusy(true);
        const bytes = new TextEncoder().encode(text);
        const { inspection } = await inspectBackupArchiveOffThread(
          bytes,
          file.name,
          snapshot,
          false
        );
        setPendingRestoreInspection({
          inspection,
          mode,
          jsonText: text,
        });
      } else {
        const buf = await readBlobAsArrayBuffer(file);
        const rawBytes = new Uint8Array(buf);
        const encryptedEnvelope = tryExtractEncryptedEnvelopeFromZip(rawBytes, file.name);
        if (encryptedEnvelope) {
          setPendingRestorePassphrasePrompt({
            fileName: file.name,
            sourceFormat: 'zip',
            mode,
            envelope: encryptedEnvelope,
            passphrase: '',
            error: null,
          });
          return;
        }
        setRestoreInspectBusy(true);
        const { inspection } = await inspectBackupArchiveOffThread(
          rawBytes,
          file.name,
          snapshot,
          false
        );
        setPendingRestoreInspection({
          inspection,
          mode,
          archiveBytes: rawBytes,
        });
      }
    } catch (err) {
      if (isQuotaExceededError(err)) writeStorageFullKnown();
      // Surfaced to user via setImportError. The sentence is ours, so no parser text reaches a keeper,
      // and the merge input says the same words as the restore input. The error is passed only so a
      // whole file refused for its schema is not called half a backup.
      setImportError(describeUnreadableBackup(file.name, jsonText, err));
    } finally {
      setRestoreInspectBusy(false);
    }
  };

  const handleDecryptAndInspectBackup = async (e: { preventDefault: () => void }) => {
    const {
      pendingRestorePassphrasePrompt,
      setPendingRestorePassphrasePrompt,
      setPendingRestoreInspection,
      setRestoreInspectBusy,
      snapshot,
    } = params;
    e.preventDefault();
    if (!pendingRestorePassphrasePrompt) return;
    const prompt = pendingRestorePassphrasePrompt;
    setRestoreInspectBusy(true);
    try {
      const plainText = prompt.sourceFormat === 'json'
        ? await decryptTextWithPassphrase(prompt.envelope, prompt.passphrase)
        : null;
      const plainBytes = plainText !== null
        ? new TextEncoder().encode(plainText)
        : await decryptBytesWithPassphrase(prompt.envelope, prompt.passphrase);
      const { inspection } = await inspectBackupArchiveOffThread(
        plainBytes,
        prompt.fileName,
        snapshot,
        true
      );
      setPendingRestorePassphrasePrompt(null);
      setPendingRestoreInspection(
        plainText !== null
          ? { inspection, mode: prompt.mode, jsonText: plainText }
          : { inspection, mode: prompt.mode, archiveBytes: plainBytes }
      );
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

  const handleSqliteUpload = async (file: File | undefined, skipTierCheck = false) => {
    if (!file) return;
    setImportError(null);
    setImportFeedback(null);
    setPendingRestorePassphrasePrompt(null);
    setPendingRestoreInspection(null);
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
      if (
        !skipTierCheck &&
        activeDeviceTier <= 2 &&
        file.size > activeTierPolicy.maxSafeImportBytesHint
      ) {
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
      }
    } catch (err) {
      if (isQuotaExceededError(err)) writeStorageFullKnown();
      // Surfaced to user via setImportError. The sentence is ours, so no parser text reaches a keeper.
      setImportError(describeUnreadableBackup(file.name, null, err));
    } finally {
      setRestoreInspectBusy(false);
    }
  };

  return {
    handleBackupArchiveUpload,
    handleDecryptAndInspectBackup,
    handleSqliteUpload,
  };
}
