/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: "Test This Backup Safely" lets a keeper pick a backup file they downloaded
 * and check it in memory. It reads and counts records and prints a pass or fail receipt. It never
 * writes to the workspace, so the live herd stays untouched.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Read-only drill mounted inside `HubBackupPanel`. JSON and ZIP files go through the existing
 * backup archive inspector; SQLite files use the optional read-only inspector callback. No store,
 * storage adapter, localStorage or IndexedDB write is made here.
 */
import { useEffect, useId, useRef, useState } from 'react';
import { CheckCircle2, Info, Loader2, ShieldCheck, XCircle } from 'lucide-react';
import type { PreRestoreArchiveInspection } from '../../domain/archiveInspector';
import {
  BACKUP_UNSEALED_WARNING,
  SQLITE_BACKUP_SEAL_MISMATCH_ERROR,
  checkSqliteBackupSeal,
} from '../../domain/backupIntegrity';
import {
  MAX_JSON_BACKUP_BYTES,
  MAX_SQLITE_DB_BYTES,
  MAX_ZIP_ARCHIVE_BYTES,
  sanitizeFileName,
  validateSqliteFileHeader,
  validateUploadFileSize,
} from '../../domain/inputSanitization';
import type { WorkspaceSnapshot } from '../../domain/models';
import { inspectBackupArchiveOffThread } from '../../app/ports/offThreadWorkerClient';
import { readBlobAsArrayBuffer, readBlobAsText } from '@utils/es2018Shims';
import { tryExtractEncryptedEnvelopeFromZip, tryParseEncryptedEnvelopeJson } from '../../domain/encryptedExport';
import { describeUnreadableBackup } from './backupSentences';
import { sniffBackupBytes, sniffNonBackupKind } from './hubBackupMessages';
import { HUB_MUTED_TEXT_CLASS } from './HubHeader';

interface HubBackupSafeDrillProps {
  snapshot: WorkspaceSnapshot;
  onInspectSqliteRestoreBytes?: ((bytes: Uint8Array, fileName?: string) => Promise<PreRestoreArchiveInspection>) | undefined;
}

type DrillTone = 'pass' | 'note' | 'fail';

interface DrillReceipt {
  tone: DrillTone;
  title: string;
  detail: string;
}

function plural(count: number, one: string, many: string): string {
  return `${count.toLocaleString()} ${count === 1 ? one : many}`;
}

function recordsSentence(inspection: PreRestoreArchiveInspection): string {
  const parts = [
    plural(inspection.animalCount, 'animal', 'animals'),
    plural(inspection.photoCount, 'photo', 'photos'),
    plural(inspection.breedingCount, 'breeding', 'breedings'),
    plural(inspection.taskCount, 'task', 'tasks'),
    plural(inspection.careLogCount, 'care log', 'care logs'),
  ];
  if (inspection.showCount > 0) parts.push(plural(inspection.showCount, 'show', 'shows'));
  return parts.join(', ');
}

function receiptLines(
  fileName: string,
  inspection: PreRestoreArchiveInspection,
  unsealed: boolean
): DrillReceipt {
  const counts = recordsSentence(inspection);
  const unchanged = ' Nothing in your records was changed.';
  if (unsealed) {
    return {
      tone: 'note',
      title: 'Backup opened — older file with no damage check',
      detail: `"${fileName}" opened in memory. It was made before the app could check backups for damage, so check the counts: ${counts}.${unchanged}`,
    };
  }
  return {
    tone: 'pass',
    title: 'Backup test passed',
    detail: `"${fileName}" opened in memory and its damage check passed. Found ${counts}.${unchanged}`,
  };
}

export function HubBackupSafeDrill({ snapshot, onInspectSqliteRestoreBytes }: HubBackupSafeDrillProps) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const mountedRef = useRef(true);
  const [busy, setBusy] = useState(false);
  const [receipt, setReceipt] = useState<DrillReceipt | null>(null);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const fail = (detail: string) => {
    if (mountedRef.current) setReceipt({ tone: 'fail', title: 'Backup test failed', detail });
  };

  const runDrill = async (file: File | undefined) => {
    if (!file) return;
    const safeName = sanitizeFileName(file.name);
    setBusy(true);
    setReceipt(null);
    let jsonText: string | null = null;
    try {
      const head = new Uint8Array(await readBlobAsArrayBuffer(file.slice(0, 64)));
      const kind = sniffBackupBytes(head);
      if (kind === 'json' || kind === 'zip') {
        const isJson = kind === 'json';
        const sizeCheck = validateUploadFileSize(
          safeName,
          file.size,
          isJson ? MAX_JSON_BACKUP_BYTES : MAX_ZIP_ARCHIVE_BYTES,
          isJson ? 'a JSON backup file' : 'a backup .ZIP archive'
        );
        if (!sizeCheck.ok) {
          fail(`${sizeCheck.error} Nothing in your records was changed.`);
          return;
        }
        let bytes: Uint8Array;
        if (isJson) {
          jsonText = await readBlobAsText(file);
          if (tryParseEncryptedEnvelopeJson(jsonText)) {
            fail(`"${safeName}" is protected with a passphrase. Use Restore preview and enter the passphrase to check it. Nothing in your records was changed.`);
            return;
          }
          bytes = new TextEncoder().encode(jsonText);
        } else {
          bytes = new Uint8Array(await readBlobAsArrayBuffer(file));
          if (tryExtractEncryptedEnvelopeFromZip(bytes, safeName)) {
            fail(`"${safeName}" is protected with a passphrase. Use Restore preview and enter the passphrase to check it. Nothing in your records was changed.`);
            return;
          }
        }
        const { parsed, inspection } = await inspectBackupArchiveOffThread(bytes, safeName, snapshot, false);
        if (!mountedRef.current) return;
        if (parsed.kind === 'photos_only') {
          fail(`"${safeName}" is a photos-only archive, not a full backup. It holds ${plural(inspection.photoCount, 'photo', 'photos')} and no herd records. Pick a full backup. Nothing in your records was changed.`);
          return;
        }
        const unsealed = Boolean(parsed.readWarnings?.includes(BACKUP_UNSEALED_WARNING));
        setReceipt(receiptLines(safeName, inspection, unsealed));
        return;
      }
      if (kind === 'sqlite') {
        const sizeCheck = validateUploadFileSize(safeName, file.size, MAX_SQLITE_DB_BYTES, 'a SQLite database');
        if (!sizeCheck.ok) {
          fail(`${sizeCheck.error} Nothing in your records was changed.`);
          return;
        }
        const bytes = new Uint8Array(await readBlobAsArrayBuffer(file));
        const seal = checkSqliteBackupSeal(bytes);
        if (seal === 'mismatch') {
          fail(describeUnreadableBackup(safeName, null, new Error(SQLITE_BACKUP_SEAL_MISMATCH_ERROR)));
          return;
        }
        const headerCheck = validateSqliteFileHeader(bytes, safeName);
        if (!headerCheck.ok) {
          fail(describeUnreadableBackup(safeName, null, new Error(headerCheck.error)));
          return;
        }
        if (!onInspectSqliteRestoreBytes) {
          fail(`"${safeName}" is a raw SQLite backup. This screen cannot read it in memory on this device, so pick a .JSON or .ZIP backup. Nothing in your records was changed.`);
          return;
        }
        const inspection = await onInspectSqliteRestoreBytes(bytes, safeName);
        if (!mountedRef.current) return;
        setReceipt(receiptLines(safeName, inspection, seal === 'unsealed'));
        return;
      }
      fail(`"${safeName}" is not a backup file from this app: it holds ${head.length > 0 ? sniffNonBackupKind(head) : 'no data'}. Pick a .JSON, .ZIP or .SQLITE backup. Nothing in your records was changed.`);
    } catch (err) {
      // The keeper sees the refusal in the drill receipt; no error is swallowed silently.
      if (!mountedRef.current) return;
      fail(describeUnreadableBackup(safeName, jsonText, err));
    } finally {
      if (mountedRef.current) setBusy(false);
    }
  };

  const toneClasses =
    receipt?.tone === 'fail'
      ? 'bg-[var(--workspace-terracotta-tint)] border-[var(--workspace-terracotta)]'
      : receipt?.tone === 'note'
      ? 'bg-[var(--workspace-sage-tint)] border-[var(--workspace-sage)]'
      : 'bg-[var(--workspace-sage-tint)] border-[var(--workspace-sage)]';

  return (
    <div className="rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] p-3.5 space-y-2.5">
      <div className="space-y-1">
        <h3 className="font-semibold text-[var(--workspace-ink)]">Test This Backup Safely</h3>
        <p className={HUB_MUTED_TEXT_CLASS}>
          Pick a backup file you saved. The app opens it in memory, checks it and counts its records.
          It never changes your herd or replaces your data.
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={busy}
          aria-busy={busy}
          onClick={() => inputRef.current?.click()}
          className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[var(--workspace-sage)] bg-[var(--workspace-sage-tint)] text-[var(--workspace-ink)] text-base font-semibold hover:opacity-95 disabled:opacity-60 inline-flex items-center justify-center gap-1.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--workspace-sage)]"
        >
          {busy ? (
            <Loader2 className="w-4 h-4 shrink-0 animate-spin" aria-hidden="true" />
          ) : (
            <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
          )}
          <span>{busy ? 'Testing Backup…' : 'Test This Backup Safely'}</span>
        </button>
        <input
          ref={inputRef}
          id={inputId}
          type="file"
          accept=".json,.zip,.sqlite,.sqlite3,.pedigree,application/json,application/zip,application/vnd.sqlite3"
          aria-label="Choose a backup file to test"
          tabIndex={-1}
          className="sr-only"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = '';
            void runDrill(file);
          }}
        />
      </div>
      {receipt && (
        <div
          role={receipt.tone === 'fail' ? 'alert' : 'status'}
          aria-live={receipt.tone === 'fail' ? 'assertive' : 'polite'}
          className={`p-3 rounded-xl border text-base ${toneClasses}`}
        >
          <div className="flex items-start gap-2">
            {receipt.tone === 'fail' ? (
              <XCircle className="w-4 h-4 mt-0.5 shrink-0 text-[var(--workspace-terracotta)]" aria-hidden="true" />
            ) : receipt.tone === 'note' ? (
              <Info className="w-4 h-4 mt-0.5 shrink-0 text-[var(--workspace-sage)]" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0 text-[var(--workspace-sage)]" aria-hidden="true" />
            )}
            <div className="min-w-0 space-y-0.5">
              <div className="font-semibold text-[var(--workspace-ink)]">{receipt.title}</div>
              <p className="text-[var(--workspace-ink)] break-words">{receipt.detail}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
