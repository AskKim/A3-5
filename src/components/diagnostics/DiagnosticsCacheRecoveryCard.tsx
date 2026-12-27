/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

/**
 * PART 1 — FOR HUMANS: Database connection reset and corrupted-cache recovery.
 * PART 2 — FOR AI / DEVELOPERS: `DiagnosticsCacheRecoveryCard` moved verbatim out of `DiagnosticsAndSupportPanel`; it takes
 * a `Pick<DiagnosticsBindings, …>` slice of the panel's bindings and renders only.
 */
import { useState } from 'react';
import {
  RefreshCw,
  RotateCcw,
} from 'lucide-react';
import { isModulePanelOn } from '../../app/moduleHiderIds';
import { ScopedCacheResetPanel } from './ScopedCacheResetPanel';

import {
  DESTRUCTIVE_CONFIRM_PHRASES,
  isDestructiveActionConfirmationValid,
} from '../../domain/developmentGuardrails';

import {
  verifyStorageQuotaForDiagnosticAction,
} from '../../app/ports/storageProtection';

import type { DiagnosticsBindings } from './useDiagnosticsBindings';

const RECOVERY_ACTION =
  'min-h-[40px] px-3 py-2 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-xs font-semibold hover:bg-[var(--workspace-subtle)] inline-flex items-center justify-center gap-1.5 disabled:opacity-50';
const CONFIRM_BOX =
  'p-2.5 rounded-lg bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)] space-y-2 text-xs';
const CONFIRM_PRIMARY =
  'min-h-[34px] px-3 py-1 rounded-lg bg-[var(--workspace-danger)] text-[var(--workspace-on-danger)] text-[11px] font-semibold disabled:opacity-45';
const CONFIRM_CANCEL =
  'min-h-[34px] px-3 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-[11px]';

type DiagnosticsCacheRecoveryCardProps = Pick<
  DiagnosticsBindings,
  | 'actionLock'
  | 'busyAction'
  | 'confirmRebuildDb'
  | 'onPurgeCorruptedCaches'
  | 'onRefreshStorageStatus'
  | 'onResetDatabaseConnection'
  | 'rebuildConfirmPhrase'
  | 'recoveryFeedback'
  | 'refreshDiagnostics'
  | 'setConfirmRebuildDb'
  | 'setRebuildConfirmPhrase'
  | 'setRecoveryFeedback'
  | 'snapshot'
  | 'totalPhotoBytes'
>;

export function DiagnosticsCacheRecoveryCard(props: DiagnosticsCacheRecoveryCardProps) {
  const {
    actionLock,
    busyAction,
    confirmRebuildDb,
    onPurgeCorruptedCaches,
    onRefreshStorageStatus,
    onResetDatabaseConnection,
    rebuildConfirmPhrase,
    recoveryFeedback,
    refreshDiagnostics,
    setConfirmRebuildDb,
    setRebuildConfirmPhrase,
    setRecoveryFeedback,
    snapshot,
    totalPhotoBytes,
  } = props;

  const [confirmPurgeCaches, setConfirmPurgeCaches] = useState(false);

  return (
    <>
      {/* Database Connection & Corrupted Cache Recovery (Backup-First) */}
      <div className="p-4 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] space-y-3">
        <div>
          <div className="text-xs font-semibold text-[var(--workspace-ink)]">
            Database Connection &amp; Corrupted Cache Recovery
          </div>
          <p className="text-[11px] text-[var(--workspace-muted)] mt-0.5">
            Fixes wedged SQLite/IndexedDB handles or stale PWA caches while keeping your saved
            records safe and retaining a timestamped backup file on your device.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <button
            type="button"
            disabled={busyAction}
            onClick={() =>
              void actionLock.runLocked(async () => {
                setRecoveryFeedback(null);
                try {
                  await onResetDatabaseConnection();
                  setRecoveryFeedback(
                    'Database connection cleanly closed & re-opened with all animals and photos intact.'
                  );
                  await refreshDiagnostics();
                } catch (err) {
                  // The card's feedback line reports this failure, so nothing else is recorded.
                  setRecoveryFeedback(
                    err instanceof Error ? err.message : 'Database connection reset failed.'
                  );
                }
              })
            }
            className={RECOVERY_ACTION}
          >
            <RefreshCw className="w-3.5 h-3.5 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
            Reset DB Connection (Keep Data)
          </button>

          <button
            type="button"
            disabled={busyAction}
            onClick={() => setConfirmPurgeCaches(true)}
            className={RECOVERY_ACTION}
          >
            <RotateCcw className="w-3.5 h-3.5 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
            Purge Stale Caches + Retain Backup
          </button>
        </div>

        {confirmPurgeCaches && (
          <div className={CONFIRM_BOX}>
            <p className="text-[11px] font-medium text-[var(--workspace-ink)]">
              This clears stale app caches and unregisters service workers. It keeps all herd
              records and photos and retains a timestamped backup file when quota allows.
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={busyAction}
                onClick={() =>
                  void actionLock.runLocked(async () => {
                    setRecoveryFeedback(null);
                    try {
                      const quotaCheck = await verifyStorageQuotaForDiagnosticAction({
                        operation: 'cache_purge_rebuild',
                        operationLabel: 'Purge Stale Caches + Retain Backup',
                        estimatedRequiredBytes:
                          totalPhotoBytes + snapshot.animals.length * 1024 + 256 * 1024,
                        requiresOpfsPreferred: true,
                      });
                      const shouldDownloadFirst = quotaCheck.allowed;
                      const res = await onPurgeCorruptedCaches({
                        downloadBackupFirst: shouldDownloadFirst,
                        rebuildLocalDb: false,
                      });
                      setConfirmPurgeCaches(false);
                      if (onRefreshStorageStatus) void onRefreshStorageStatus();
                      setRecoveryFeedback(
                        `Cleared ${res.cachesCleared} app cache(s) & ${res.serviceWorkersUnregistered} service worker(s), kept all herd records${
                          res.backupFailed
                            ? ', pre-purge backup failed.'
                            : res.backupFilename
                              ? `, and retained backup ${res.backupFilename}.`
                              : shouldDownloadFirst
                                ? '.'
                                : ' (skipped pre-purge ZIP staging due to tight browser quota).'
                        }`
                      );
                      await refreshDiagnostics();
                    } catch (err) {
                      // The card's feedback line reports this failure, so nothing else is recorded.
                      setRecoveryFeedback(
                        err instanceof Error ? err.message : 'Cache purge failed.'
                      );
                    }
                  })
                }
                className={CONFIRM_PRIMARY}
              >
                Confirm Purge Caches
              </button>
              <button
                type="button"
                onClick={() => setConfirmPurgeCaches(false)}
                className={CONFIRM_CANCEL}
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* Scoped cache reset, owned by the hidden-by-default `scoped-cache-reset` module. */}
        {isModulePanelOn('scoped-cache-reset') && (
          <ScopedCacheResetPanel
            onRefreshStorageStatus={onRefreshStorageStatus}
            refreshDiagnostics={refreshDiagnostics}
          />
        )}

        <div className="pt-2 border-t border-[var(--workspace-border)]/70">
          {!confirmRebuildDb ? (
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <span className="text-[var(--workspace-muted)]">
                Only if IndexedDB itself is corrupted:
              </span>
              <button
                type="button"
                disabled={busyAction}
                onClick={() => {
                  setRebuildConfirmPhrase('');
                  setConfirmRebuildDb(true);
                }}
                className="min-h-[32px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-[11px] font-medium text-[var(--workspace-danger)] hover:bg-[var(--workspace-subtle)]"
              >
                Purge &amp; Rebuild Local DB (Auto-Backup First)
              </button>
            </div>
          ) : (
            <div className={CONFIRM_BOX}>
              <p className="text-[11px] font-medium text-[var(--workspace-ink)]">
                This will check OPFS/IDB quota, export &amp; download a complete timestamped `.ZIP`
                backup file to your device first, then purge &amp; rebuild local IndexedDB cleanly.
                Type <span className="font-mono font-bold">{DESTRUCTIVE_CONFIRM_PHRASES.rebuild_local_db}</span>{' '}
                below to arm this action:
              </p>
              <input
                type="text"
                aria-label="Type confirmation phrase to rebuild local database"
                value={rebuildConfirmPhrase}
                onChange={(e) => setRebuildConfirmPhrase(e.target.value)}
                placeholder={DESTRUCTIVE_CONFIRM_PHRASES.rebuild_local_db}
                className="w-full sm:w-56 min-h-[36px] px-2.5 py-1 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] font-mono text-xs"
              />
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={
                    busyAction ||
                    !isDestructiveActionConfirmationValid('rebuild_local_db', rebuildConfirmPhrase)
                  }
                  onClick={() =>
                    void actionLock.runLocked(async () => {
                      setRecoveryFeedback(null);
                      const quotaCheck = await verifyStorageQuotaForDiagnosticAction({
                        operation: 'cache_purge_rebuild',
                        operationLabel: 'Purge & Rebuild Local DB',
                        estimatedRequiredBytes: totalPhotoBytes + snapshot.animals.length * 1024 + 256 * 1024,
                        requiresOpfsPreferred: true,
                      });
                      const res = await onPurgeCorruptedCaches({
                        downloadBackupFirst: quotaCheck.allowed,
                        rebuildLocalDb: true,
                      });
                      setConfirmRebuildDb(false);
                      setRebuildConfirmPhrase('');
                      if (onRefreshStorageStatus) void onRefreshStorageStatus();
                      setRecoveryFeedback(
                        `Retained ${
                          res.backupFilename || 'timestamped backup'
                        }, purged ${res.cachesCleared} cache(s), and rebuilt local IndexedDB cleanly. Use "Restore (.JSON / .ZIP)" in Import/Export whenever ready.`
                      );
                      await refreshDiagnostics();
                    })
                  }
                  className={CONFIRM_PRIMARY}
                >
                  Download Backup &amp; Rebuild DB
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmRebuildDb(false);
                    setRebuildConfirmPhrase('');
                  }}
                  className={CONFIRM_CANCEL}
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>

        {recoveryFeedback && (
          <div
            role="status"
            aria-live="polite"
            className="p-2.5 rounded-lg bg-[var(--workspace-sage-tint)] border border-[var(--workspace-sage)] text-xs"
          >
            {recoveryFeedback}
          </div>
        )}
      </div>
    </>
  );
}
