/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Shared recovery-dialog pieces: the "What were you doing?" field, the shared class names and plain sentences, the older-backup warning check and the dialog's prop types.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Shared constants and helpers for `wipedStorageRecovery`: Tailwind class tokens, `RESTORE_NOTE`, `REFUSED`, `PendingUpload`, `olderBackupWarning` (reads backup headers to spot unsealed backups) and `WipedStorageRecoveryModalProps`.
 */

import { strFromU8 } from 'fflate';
import { safeUnzipArchiveStrict } from '../../domain/inputSanitization';
import { BACKUP_UNSEALED_WARNING, checkedBackupPayload } from '../../domain/backupIntegrity';
import { parseWorkspaceBackupHeader } from '../../domain/workspaceBackupHeader';
import type { ColdStoreIndexEntry } from '../../domain/backupVault';
import type { WipedStorageRecoveryContext } from '../../app/ports/opfsStorage';
import type { RollingBackupMeta } from '../../app/ports/storageProtection';

export const readRecoveryKeeperAction = () => {
  const field = document.getElementById('keeper-action');
  return field instanceof HTMLTextAreaElement ? field.value : '';
};
export function RecoveryKeeperActionField() {
  return (
    <label className="block space-y-1 text-xs text-[var(--workspace-ink)]">
      <span className="font-semibold">What were you doing?</span>
      <textarea
        id="keeper-action"
        maxLength={500}
        aria-describedby="keeper-action-help"
        className="w-full min-h-11 px-3 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--workspace-sage)]"
      />
      <span id="keeper-action-help" className="block text-[var(--workspace-muted)]">
        Optional. Type what you did. It goes in the report.
      </span>
    </label>
  );
}

export const CN0 = 'hover:bg-[var(--workspace-subtle)]';
export const CN1 = 'text-[var(--workspace-on-sage)]';
export const CN2 = 'bg-[var(--workspace-surface)]';
export const CN3 = 'bg-[var(--workspace-canvas)]';
export const CN4 = 'disabled:opacity-50';
export const CN5 = 'justify-center';
export const CN6 = 'font-semibold';
export const CN7 = 'items-center';

export const CL0 = 'border-[var(--workspace-border)]';
export const CL1 = 'text-[var(--workspace-muted)]';
export const CL2 = 'text-[var(--workspace-ink)]';
export const RESTORE_NOTE =
  'Restoring this device\u2019s backup. This can take a few seconds on a phone \u2014 keep this screen open.';

/** What every refused restore on this screen promises: nothing was touched, and here is the next try. */
export const REFUSED = 'Nothing was changed. Try it again, or pick another backup.';

/** An older backup picked on this screen, held until the keeper presses the restore button. */
export type PendingUpload =
  | { kind: 'json'; fileName: string; jsonText: string; warning: string }
  | { kind: 'zip'; fileName: string; bytes: Uint8Array; warning: string }
  | { kind: 'sqlite'; fileName: string; sqliteBytes: Uint8Array; warning: string };

/**
 * Returns the unsealed warning when a picked file is a readable backup that carries no integrity
 * check, so the keeper sees the warning before the restore starts. A sealed, damaged or unreadable
 * file returns null and follows the normal restore path, which refuses or restores it as before.
 */
export function olderBackupWarning(fileName: string, jsonText: string | null, zipBytes: Uint8Array | null): string | null {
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

export interface WipedStorageRecoveryModalProps {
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
