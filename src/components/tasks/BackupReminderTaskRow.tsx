/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A backup reminder task row inside the Tasks system with one-click
 * "Back Up Now" saving a full local .JSON backup (records + embedded photos), snooze, and a link
 * to Backups for .ZIP archives.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Replaces the standalone Today's Wrap-Up backup box (`DailyBarnWrapUpSheet.tsx`) directly inside
 * the Tasks screen and Dashboard Tasks hub block. Reuses `saveBackupNowAction` and records the
 * export with `recordBackupExport('json', result.filename)` so `backupStatus` updates immediately.
 *
 * - Active reminder mode: shown when real non-testing data exists, `backupStatus.needsReminder`
 *   is true, and the reminder is not snoozed.
 * - Quiet ready mode (non-compact only, i.e. full Tasks screen): keeps the one-click "Back Up Now"
 *   control reachable even when up to date or on a sample/empty workspace.
 * - Post-action feedback: always stays visible while a save confirmation or error message is set.
 */
import { useState } from 'react';
import { ShieldAlert, ShieldCheck } from 'lucide-react';
import { saveBackupNowAction } from '../../app/backupNowAction';
import type { BackupStatusEvaluation } from '../../domain/backupStatus';
import type { WorkspaceSnapshot } from '../../domain/models';
import type { ImportExportHubSection } from '../ImportExportHubScreen';

export interface BackupReminderTaskRowProps {
  snapshot?: WorkspaceSnapshot;
  backupStatus?: BackupStatusEvaluation | null;
  hydrateSnapshotForExport?: (snapshot: WorkspaceSnapshot) => Promise<WorkspaceSnapshot>;
  recordBackupExport?: (
    format: 'zip' | 'sqlite' | 'json',
    fileName?: string
  ) => Promise<void> | void;
  onSnoozeBackupReminder?: (hours?: number) => Promise<unknown> | void;
  onOpenImportExportHub?: (section?: ImportExportHubSection) => void;
  /** Compact variant for the Species Dashboard hub Tasks block: hides when no reminder is due. */
  compact?: boolean;
  /** Dense single-line-friendly layout (used in Week Ahead). */
  dense?: boolean;
  /** Hide the "Open Backups" button when the parent already gives easy access to backups. */
  hideOpenBackupsButton?: boolean;
}

export function BackupReminderTaskRow({
  snapshot,
  backupStatus = null,
  hydrateSnapshotForExport,
  recordBackupExport,
  onSnoozeBackupReminder,
  onOpenImportExportHub,
  compact = false,
  dense = false,
  hideOpenBackupsButton = false,
}: BackupReminderTaskRowProps) {
  const [backupBusy, setBackupBusy] = useState(false);
  const [savedMessage, setSavedMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  if (!snapshot) return null;

  const isSnoozed = (snapshot.settings?.backupReminderSnoozedUntilMs ?? 0) > Date.now();
  const needsReminder = Boolean(
    backupStatus?.hasRealData && backupStatus.needsReminder && !isSnoozed
  );
  const hasFeedback = Boolean(savedMessage || errorMessage);

  // On the Dashboard hub block, stay out of the way unless a backup is actually due or feedback is showing.
  if (compact && !needsReminder && !hasFeedback) {
    return null;
  }

  const handleBackupNow = async () => {
    if (backupBusy) return;
    setBackupBusy(true);
    setErrorMessage('');
    setSavedMessage('');
    try {
      const result = await saveBackupNowAction({
        liveSnapshot: snapshot,
        hydrateSnapshotForExport: hydrateSnapshotForExport
          ? () => hydrateSnapshotForExport(snapshot)
          : undefined,
      });
      await recordBackupExport?.('json', result.filename);
      setSavedMessage(
        `Saved full .JSON backup ${result.filename} (${result.animals} animal${result.animals === 1 ? '' : 's'}, ${result.photos} photo${result.photos === 1 ? '' : 's'}).`
      );
    } catch (error) {
      setErrorMessage(
        error instanceof Error && error.message
          ? error.message
          : 'Could not save a workspace backup.'
      );
    } finally {
      setBackupBusy(false);
    }
  };

  const title = needsReminder ? 'Save a backup' : 'Workspace backup';
  const hasLastExport =
    Boolean(backupStatus?.lastExportLabel) &&
    backupStatus?.lastExportLabel !== 'No copy saved off this device yet';
  const detailText = needsReminder && backupStatus
    ? `${backupStatus.headline}. One press saves a full .JSON backup with all records and embedded photos on this device.`
    : hasLastExport && backupStatus
      ? `Last backup: ${backupStatus.lastExportLabel}. One press saves a fresh .JSON backup.`
      : 'One press saves a full .JSON backup with all records and embedded photos on this device.';
  const denseDetail = needsReminder && backupStatus
    ? backupStatus.headline
    : hasLastExport && backupStatus
      ? `Last: ${backupStatus.lastExportLabel}`
      : 'Saves full .JSON';

  const Icon = needsReminder ? ShieldAlert : ShieldCheck;
  const iconTone = needsReminder
    ? 'text-[var(--workspace-terracotta)]'
    : 'text-[var(--workspace-sage)]';

  if (dense) {
    return (
      <div
        role="region"
        aria-label="Backup reminder task"
        className={`px-3 py-1.5 space-y-1 ${
          needsReminder ? 'bg-[var(--workspace-terracotta-tint)]/30' : 'bg-[var(--workspace-canvas)]/40'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-x-2.5 gap-y-1.5">
          <div className="flex items-center gap-1.5 min-w-0 flex-1">
            <Icon className={`w-4 h-4 shrink-0 ${iconTone}`} aria-hidden="true" />
            <span className="text-xs font-semibold text-[var(--workspace-ink)] whitespace-nowrap">
              {title}
            </span>
            <span className="text-[11px] text-[var(--workspace-muted)] truncate">
              · {denseDetail}
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              disabled={backupBusy}
              aria-busy={backupBusy}
              onClick={() => void handleBackupNow()}
              className="min-h-11 sm:min-h-[30px] px-3 py-1 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold whitespace-nowrap disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--workspace-sage)]"
            >
              {backupBusy ? 'Backing Up…' : 'Back Up Now'}
            </button>
            {needsReminder && onSnoozeBackupReminder && (
              <button
                type="button"
                onClick={() => void onSnoozeBackupReminder(24)}
                aria-label="Remind me in 24 hours"
                className="min-h-11 sm:min-h-[30px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] hover:bg-[var(--workspace-subtle)] text-xs font-medium whitespace-nowrap"
              >
                Remind in 24h
              </button>
            )}
            {!hideOpenBackupsButton && onOpenImportExportHub && (
              <button
                type="button"
                onClick={() => onOpenImportExportHub('backup')}
                className="min-h-11 sm:min-h-[30px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] hover:bg-[var(--workspace-subtle)] text-xs font-semibold whitespace-nowrap"
              >
                Open Backups
              </button>
            )}
          </div>
        </div>
        {savedMessage && (
          <p
            role="status"
            aria-live="polite"
            className="text-xs font-medium text-[var(--workspace-ink)] break-words"
          >
            {savedMessage}
          </p>
        )}
        {errorMessage && (
          <p
            role="alert"
            className="text-xs font-medium text-[var(--workspace-terracotta)] break-words"
          >
            {errorMessage}
          </p>
        )}
      </div>
    );
  }

  return (
    <div
      role="region"
      aria-label="Backup reminder task"
      className={
        compact
          ? `py-2.5 px-3 mb-2 rounded-xl border space-y-2 ${
              needsReminder
                ? 'border-[var(--workspace-terracotta)]/50 bg-[var(--workspace-terracotta-tint)]/40'
                : 'border-[var(--workspace-border)] bg-[var(--workspace-canvas)]'
            }`
          : `p-3 sm:px-4 space-y-2 rounded-t-2xl ${
              needsReminder ? 'bg-[var(--workspace-terracotta-tint)]/30' : 'bg-[var(--workspace-canvas)]/40'
            }`
      }
    >
      <div className="flex flex-wrap items-start gap-2.5">
        <span
          className={`min-h-11 min-w-11 inline-flex items-center justify-center shrink-0 ${iconTone}`}
          aria-hidden="true"
        >
          <Icon className="w-4.5 h-4.5" />
        </span>
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-sm font-semibold text-[var(--workspace-ink)]">{title}</span>
            <span
              className={`px-1.5 py-0.5 rounded border text-[11px] font-semibold ${
                needsReminder
                  ? 'border-[var(--workspace-terracotta)] text-[var(--workspace-terracotta)]'
                  : 'border-[var(--workspace-border)] bg-[var(--workspace-subtle)] text-[var(--workspace-muted)]'
              }`}
            >
              Backup
            </span>
          </div>
          <p className="text-xs leading-snug text-[var(--workspace-muted)]">{detailText}</p>
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            <button
              type="button"
              disabled={backupBusy}
              aria-busy={backupBusy}
              onClick={() => void handleBackupNow()}
              className="min-h-11 min-w-11 px-3.5 py-1.5 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold whitespace-nowrap disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--workspace-sage)]"
            >
              {backupBusy ? 'Backing Up…' : 'Back Up Now'}
            </button>
            {needsReminder && onSnoozeBackupReminder && (
              <button
                type="button"
                onClick={() => void onSnoozeBackupReminder(24)}
                aria-label="Remind me in 24 hours"
                className="min-h-11 min-w-11 px-2.5 py-1.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] hover:bg-[var(--workspace-subtle)] text-xs font-medium whitespace-nowrap"
              >
                Remind in 24h
              </button>
            )}
            {!hideOpenBackupsButton && onOpenImportExportHub && (
              <button
                type="button"
                onClick={() => onOpenImportExportHub('backup')}
                className="min-h-11 min-w-11 px-2.5 py-1.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] hover:bg-[var(--workspace-subtle)] text-xs font-semibold whitespace-nowrap"
              >
                Open Backups
              </button>
            )}
          </div>
          {savedMessage && (
            <p
              role="status"
              aria-live="polite"
              className="text-xs font-medium text-[var(--workspace-ink)] pt-0.5 break-words"
            >
              {savedMessage}
            </p>
          )}
          {errorMessage && (
            <p
              role="alert"
              className="text-xs font-medium text-[var(--workspace-terracotta)] pt-0.5 break-words"
            >
              {errorMessage}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
