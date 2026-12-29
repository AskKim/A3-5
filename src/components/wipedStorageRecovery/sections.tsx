/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The three visual sections of the recovery dialog: the warning and backup summary, busy and error feedback, and the restore, upload and reset controls.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `WarningSection`, `FeedbackSection` and `PickerSection` present a `View` from `useWipedStorageRecovery` and call its handlers; `WarningSection` also renders the keeper-action field and the error-log report button.
 */

import { AlertTriangle, HardDrive, RotateCcw, Upload } from 'lucide-react';
import { formatByteSizePure } from '../../domain/imageOptimizationSpec';
import { VAULT_KIND_LABELS } from '../../domain/vaultKindLabels';
import { DeveloperRescueLink } from '../DeveloperRescueLink';
import { CN0, CN1, CN2, CN3, CN4, CN5, CN6, CN7, CL0, CL1, CL2, readRecoveryKeeperAction, RecoveryKeeperActionField } from './shared';
import type { View } from './useWipedStorageRecovery';

export function WarningSection({ context, latest, rolling, corrupt, wsName, marker, animals, report, setErr }: View) {
  return (
    <>
        <div className="flex items-start gap-3">
          <AlertTriangle
            className="w-5 h-5 text-[var(--workspace-terracotta)] shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <div className="space-y-1">
            <h2 id="wiped-recovery-title" className={`font-display text-lg ${CN6}`}>
              {corrupt
                ? 'Local Database Corrupted — Choose a Recovery Option'
                : marker
                  ? 'Could Not Find Your Herd'
                  : 'Browser Storage Cleared — Restore Your Herd?'}
            </h2>
            <p className={`text-xs ${CL1}`}>
              {corrupt ? (
                <>
                  The primary local SQLite database failed integrity checks
                  {context.corruptionError ? ` (${context.corruptionError})` : ''}. Automatic
                  starter seeding was paused so your stored backups or recovery options are not
                  silently overwritten.
                </>
              ) : marker ? (
                <>
                  No herd records or backup were found in this browser. Upload a backup
                  file, or choose how to start below.
                </>
              ) : (
                <>
                  The primary local database appears empty, but evidence of prior use was detected
                  for <strong className={`${CL2}`}>{wsName}</strong>
                  {animals > 0 ? ` (${animals} prior records)` : ''}. Sample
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
          ) : rolling.length > 0 ? (
            <>
              <div className={`${CN6} ${CL2} flex ${CN7} gap-1.5`}>
                <HardDrive className="w-3.5 h-3.5 text-[var(--workspace-sage)]" aria-hidden="true" />
                <span>
                  {rolling.length} Backup
                  {rolling.length === 1 ? 'Copy' : 'Copies'} Found
                </span>
              </div>
              <div className={`text-[11px] font-mono tabular-nums ${CL1}`}>
                Latest: {new Date(rolling[0].savedAtIso).toLocaleString('en-US')} ·{' '}
                {rolling[0].animalCount} animals ·{' '}
                {rolling[0].photoCount} photos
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
              void report?.(
                'pedigree-storage-recovery',
                readRecoveryKeeperAction()
              )?.catch(() => setErr('Could not export the report. Try again.'))
            }
            className="min-h-[40px] underline"
          >
            Download Error Logs (.TXT)
          </button>
          <p className={`${CL1}`}>
            No workspace data or animal photos are included.
          </p>
        </div>
    </>
  );
}

export function FeedbackSection({ busy, note, err }: View) {
  return (
    <>
        {busy !== null && note && (
          <p
            role={busy === 'upload' ? undefined : 'status'}
            aria-live="polite"
            className={`text-[11px] ${CL1}`}
          >
            {note}
          </p>
        )}

        {err && (
          <div
            role="alert"
            className={`p-3 rounded-xl bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)] text-xs ${CL2}`}
          >
            {err}
          </div>
        )}
    </>
  );
}

export function PickerSection({ latest, rolling, onRestoreRollingBackup, coldStoreBundles, onRestoreColdBundle, pending, busy, reset, fileRef, restoreRecoveryOpfs, restoreRecoveryRolling, handleRestoreArchive, handleFileUpload, handleRestorePendingUpload, resetRecoveryDialog, setReset }: View) {
  return (
    <>
        <div className="space-y-2.5">
          {latest && (
            <button
              type="button"
              disabled={busy !== null}
              onClick={() => void restoreRecoveryOpfs()}
              className={`w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[var(--workspace-sage)] ${CN1} text-xs ${CN6} hover:opacity-95 ${CN4} inline-flex ${CN7} ${CN5} gap-2`}
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              {busy === 'opfs'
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

          {rolling.length > 0 &&
            onRestoreRollingBackup &&
            rolling.slice(0, 3).map((rb, idx) => (
              <button
                key={rb.key}
                type="button"
                disabled={busy !== null}
                onClick={() => void restoreRecoveryRolling(rb.key)}
                className={`w-full min-h-[44px] px-4 py-2.5 rounded-xl text-xs ${CN6} ${CN4} inline-flex ${CN7} ${CN5} gap-2 ${
                  !latest && idx === 0
                    ? 'bg-[var(--workspace-sage)] ${CN1} hover:opacity-95'
                    : 'border border-[var(--workspace-border)] ${CN3} hover:bg-[var(--workspace-subtle)]'
                }`}
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                {busy === 'rolling'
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
                disabled={busy !== null}
                onClick={() => void handleRestoreArchive(bundle.coldKey)}
                className={`w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[var(--workspace-sage)] ${CN1} text-xs ${CN6} hover:opacity-95 ${CN4} inline-flex ${CN7} ${CN5} gap-2`}
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                {busy === 'opfs'
                  ? 'Restoring offloaded animals...'
                  : `Restore offloaded animals (${bundle.speciesSummary.join(', ') || 'Herd'} · ${bundle.animalCount} animals)`}
              </button>
            ))}

          {pending && (
            <p role="status" aria-live="polite" className={`text-xs ${CL2}`}>
              {pending.warning}
            </p>
          )}

          <input
            ref={fileRef}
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
            disabled={busy !== null}
            onClick={() => {
              if (pending) void handleRestorePendingUpload();
              else fileRef.current?.click();
            }}
            className={`w-full min-h-[44px] px-4 py-2.5 rounded-xl border ${CL0} ${CN3} text-xs ${CN6} ${CN0} ${CN4} inline-flex ${CN7} ${CN5} gap-2`}
          >
            <Upload className="w-4 h-4" aria-hidden="true" />
            {busy === 'upload'
              ? 'Restoring backup...'
              : 'Restore from backup file (.JSON, .ZIP or .SQLITE)'}
          </button>

          {reset ? (
            <div className={`p-3 rounded-xl ${CN3} border border-[var(--workspace-terracotta)] space-y-2`}>
              <div className={`text-[11px] ${CL2}`}>
                {reset === 'sample'
                  ? 'This clears the corrupted/prior-use flag and reloads the sample starter herds. Existing local backups and offloaded animals stay untouched until overwritten.'
                  : 'This clears the corrupted/prior-use flag and starts again with an empty workspace: the preset species stay, no records are added. Existing local backups and offloaded animals stay untouched.'}
              </div>
              <div className={`flex flex-wrap ${CN7} gap-2`}>
                <button
                  type="button"
                  disabled={busy !== null}
                  onClick={() => void resetRecoveryDialog(reset)}
                  className={`min-h-[40px] px-3.5 py-1.5 rounded-lg bg-[var(--workspace-terracotta-button)] text-white text-xs ${CN6} ${CN4}`}
                >
                  {busy === 'fresh'
                    ? 'Initializing...'
                    : reset === 'sample'
                      ? 'Confirm Reload Sample Data'
                      : 'Confirm Start Over Empty'}
                </button>

                <button
                  type="button"
                  disabled={busy !== null}
                  onClick={() => setReset(null)}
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
                disabled={busy !== null}
                onClick={() => setReset('empty')}
                className={`w-full min-h-[42px] px-4 py-2 rounded-xl border ${CL0} ${CN2} text-xs ${CN6} ${CN0} ${CN4}`}
              >
                Start Over with an Empty App
              </button>
              <button
                type="button"
                disabled={busy !== null}
                onClick={() => setReset('sample')}
                className={`w-full min-h-[42px] px-4 py-2 rounded-xl text-xs font-medium ${CL1} hover:text-[var(--workspace-ink)] ${CN0} ${CN4}`}
              >
                Reload Sample Data
              </button>
            </div>
          )}
          <DeveloperRescueLink />
        </div>
    </>
  );
}
