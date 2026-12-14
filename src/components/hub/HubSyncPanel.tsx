/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The sync and multi-device sub-unit — the pairing and provider controls, passphrase options, folder sync and the cloud circuit-breaker warning.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Section extracted verbatim from `ImportExportHubScreen.tsx` on 2026-12-02 (IMP-572). The screen
 * owns every handler, lock and piece of state; this module renders the same element tree in the
 * same order and keeps the same guards and formatting.
 */
import { Eye, EyeOff, FolderSync, KeyRound, Loader2, Share2, Upload } from 'lucide-react';

import type { SyncConflictEntry, SyncOperation } from '../../domain/syncOutbox';
import { DeviceCapabilityController } from '../../app/ports/deviceCapabilityDetector';
import { shareOrDownloadFile } from '../../app/ports/localSyncChannels';
import { encryptTextWithPassphrase } from '../../app/ports/passphraseCrypto';
import type { CloudSyncProvider, CloudSyncSettings } from '../../domain/cloudAppFolderSync';
import type {
  CloudSyncClientState,
  RunCloudAppFolderSyncResult,
} from '../../app/ports/cloudAppFolderSync';
import { StorageProtectionStatus } from '../../app/ports/storageProtection';
import { CloudAppFolderSyncPanel } from '../CloudAppFolderSyncPanel';
import { SaveFailureNotice } from '../SaveFailureNotice';
import type { Dispatch, RefObject, SetStateAction } from 'react';
import type { SyncConflictSide } from '../../hooks/workspaceStore/useSyncConflictResolution';

export interface HubSyncPanelProps {
  BULK_RESOLVE_LOCK_KEY: string;
  baseId: string;
  cloudSyncBusy: boolean;
  cloudSyncEnabled: boolean;
  cloudSyncState: CloudSyncClientState | null;
  conflictRowLock: { lockedKeys: string[]; hasAnyLocked: boolean; isKeyLocked: (key: string) => boolean; runKeyLocked: <T>(key: string, fn: () => T | Promise<T>) => Promise<{ skipped: boolean; value?: T | undefined; }>; };
  cryptoSupported: boolean;
  deltaImportRef: RefObject<HTMLInputElement | null>;
  deltaShareLock: { isSubmitting: boolean; isLockedNow: () => boolean; runLocked: <T>(fn: () => T | Promise<T>) => Promise<{ skipped: boolean; value?: T | undefined; }>; };
  deltaUploadLock: { isSubmitting: boolean; isLockedNow: () => boolean; runLocked: <T>(fn: () => T | Promise<T>) => Promise<{ skipped: boolean; value?: T | undefined; }>; };
  dirPickerSupported: boolean;
  dismissSyncConflict: (conflictId: string) => Promise<void>;
  encryptOutgoingSync: boolean;
  folderSyncBusy: boolean;
  folderSyncLock: { isSubmitting: boolean; isLockedNow: () => boolean; runLocked: <T>(fn: () => T | Promise<T>) => Promise<{ skipped: boolean; value?: T | undefined; }>; };
  handleDeltaFilesUpload: (files: FileList | null) => Promise<void>;
  handleDirectorySync: () => Promise<void>;
  nativeShareSupported: boolean;
  onConnectCloudSyncToken: ((provider: CloudSyncProvider, accessToken: string) => boolean) | undefined;
  onDisconnectCloudSync: ((provider?: CloudSyncProvider | undefined) => void) | undefined;
  onDismissCloudCircuitBreakerWarning: (() => void) | undefined;
  onResetAndRetryCloudSync: (() => Promise<RunCloudAppFolderSyncResult>) | undefined;
  onRunManualCloudSyncNow: (() => Promise<RunCloudAppFolderSyncResult>) | undefined;
  onStartCloudSyncPkce: ((provider: CloudSyncProvider, clientId: string) => Promise<void>) | undefined;
  onUpdateCloudSyncSettings: ((patch: Partial<CloudSyncSettings>) => void) | undefined;
  peerSyncEnabled: boolean;
  resolveSyncConflict: (conflictId: string | readonly string[], side: SyncConflictSide) => Promise<void>;
  setEncryptOutgoingSync: Dispatch<SetStateAction<boolean>>;
  setShowSyncPassphrase: Dispatch<SetStateAction<boolean>>;
  setSyncError: Dispatch<SetStateAction<string | null>>;
  setSyncFeedback: Dispatch<SetStateAction<string | null>>;
  setSyncPassphrase: Dispatch<SetStateAction<string>>;
  showSyncPassphrase: boolean;
  showSyncSection: boolean;
  storageStatus: StorageProtectionStatus | null;
  syncConflictsProp: readonly SyncConflictEntry[];
  syncError: string | null;
  syncFeedback: string | null;
  syncNeutral: string | null;
  syncOperations: SyncOperation[];
  syncPassphrase: string;
  unresolvedConflicts: SyncConflictEntry[];
  webShareSupported: boolean;
  deviceCapability?: DeviceCapabilityController;
  deviceId: string;
  onBuildLocalDeltaJson: () => { filename: string; content: string };
}

export function HubSyncPanel({
  deviceCapability,
  deviceId,
  onBuildLocalDeltaJson,
  BULK_RESOLVE_LOCK_KEY,
  baseId,
  cloudSyncBusy,
  cloudSyncEnabled,
  cloudSyncState,
  conflictRowLock,
  cryptoSupported,
  deltaImportRef,
  deltaShareLock,
  deltaUploadLock,
  dirPickerSupported,
  dismissSyncConflict,
  encryptOutgoingSync,
  folderSyncBusy,
  folderSyncLock,
  handleDeltaFilesUpload,
  handleDirectorySync,
  nativeShareSupported,
  onConnectCloudSyncToken,
  onDisconnectCloudSync,
  onDismissCloudCircuitBreakerWarning,
  onResetAndRetryCloudSync,
  onRunManualCloudSyncNow,
  onStartCloudSyncPkce,
  onUpdateCloudSyncSettings,
  peerSyncEnabled,
  resolveSyncConflict,
  setEncryptOutgoingSync,
  setShowSyncPassphrase,
  setSyncError,
  setSyncFeedback,
  setSyncPassphrase,
  showSyncPassphrase,
  showSyncSection,
  storageStatus,
  syncConflictsProp,
  syncError,
  syncFeedback,
  syncNeutral,
  syncOperations,
  syncPassphrase,
  unresolvedConflicts,
  webShareSupported,
}: HubSyncPanelProps) {
  // The native Android/iOS shell shares through its bridge, not `navigator.share`, so a shell that
  // reports share support must keep the "Share Sheet unavailable" hint off the screen.
  const shareSheetAvailable = webShareSupported || nativeShareSupported;
  return (
    <>
{/* DEDICATED TOP SUB-UNIT — SYNC / MULTI-DEVICE                        */}
{/* =================================================================== */}
{showSyncSection && (
  <section
    id="hub-section-sync"
    aria-labelledby={`${baseId}-sync-heading`}
    className="rounded-2xl border border-[var(--workspace-sage)]/55 ring-1 ring-[var(--workspace-sage)]/20 bg-linear-to-br from-[var(--workspace-sage-tint)]/55 via-[var(--workspace-surface)] to-[var(--workspace-slate-tint)]/35 p-5 sm:p-6 space-y-5 shadow-sm"
  >
    <div className="flex items-start justify-between gap-4 border-b border-[var(--workspace-sage)]/25 pb-4">
      <div className="space-y-2 min-w-0 max-w-3xl">
        <p className="text-xs font-medium text-[var(--workspace-sage)]">
          Multi-Device Collaboration · Zero-Cloud Peer Sync
        </p>
        <h2
          id={`${baseId}-sync-heading`}
          className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[var(--workspace-ink)] text-balance"
        >
          Sync / Multi-Device
        </h2>
        <p className="text-sm leading-relaxed text-[var(--workspace-ink)]/90">
          Keep your workspace records up to date across multiple phones, tablets, and computers—built
          for both additional farm workers and family members helping with daily care. Field
          edits merge cleanly without overwriting another person&apos;s changes on a different
          field of the same animal.
        </p>
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 pt-0.5 text-xs font-mono tabular-nums text-[var(--workspace-muted)]">
          <span>Device ID: {deviceId}</span>
          <span aria-hidden="true">·</span>
          <span>Pending sync changes: {syncOperations.length}</span>
          {unresolvedConflicts.length > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-semibold text-[var(--workspace-terracotta)]">
                {unresolvedConflicts.length} field review needed
              </span>
            </>
          )}
        </div>
      </div>
      <div className="p-2.5 rounded-xl bg-[var(--workspace-surface)]/90 border border-[var(--workspace-sage)]/30 shrink-0">
        <FolderSync className="w-5 h-5 text-[var(--workspace-sage)]" aria-hidden="true" />
      </div>
    </div>

    {syncError && (
      <div
        role="alert"
        className="p-3.5 rounded-xl bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)] text-xs sm:text-sm text-[var(--workspace-ink)] font-medium leading-relaxed"
      >
        {syncError}
      </div>
    )}

    {syncNeutral && !syncError && !syncFeedback && (
      <div
        role="status"
        aria-live="polite"
        className="p-3.5 rounded-xl bg-[var(--workspace-surface)]/90 border border-[var(--workspace-border)] text-xs sm:text-sm text-[var(--workspace-muted)] leading-relaxed"
      >
        {syncNeutral}
      </div>
    )}

    {syncFeedback && !syncError && (
      <div
        role="status"
        aria-live="polite"
        className="p-3.5 rounded-xl bg-[var(--workspace-sage-tint)] border border-[var(--workspace-sage)] text-xs sm:text-sm text-[var(--workspace-ink)] leading-relaxed"
      >
        {syncFeedback}
      </div>
    )}

    <SaveFailureNotice scope="sync" />

    {peerSyncEnabled && cryptoSupported && (
      <div className="p-3.5 sm:p-4 rounded-xl bg-[var(--workspace-surface)]/90 border border-[var(--workspace-border)] space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label
            htmlFor={`${baseId}-sync-encrypt-toggle`}
            className="flex items-center gap-2.5 text-xs sm:text-sm font-medium text-[var(--workspace-ink)] cursor-pointer min-h-[28px]"
          >
            <input
              id={`${baseId}-sync-encrypt-toggle`}
              type="checkbox"
              checked={encryptOutgoingSync}
              onChange={(e) => setEncryptOutgoingSync(e.target.checked)}
              className="w-4 h-4 rounded border-[var(--workspace-border)] accent-[var(--workspace-sage)] shrink-0"
            />
            <KeyRound className="w-4 h-4 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
            <span>Protect shared sync files with a passphrase</span>
          </label>
          <span className="text-[11px] font-mono text-[var(--workspace-muted)]">
            AES-256-GCM · Memory-only key
          </span>
        </div>
        {(encryptOutgoingSync || syncPassphrase.length > 0) && (
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <label htmlFor={`${baseId}-sync-passphrase`} className="sr-only">
                Shared Sync Passphrase
              </label>
              <input
                id={`${baseId}-sync-passphrase`}
                type={showSyncPassphrase ? 'text' : 'password'}
                value={syncPassphrase}
                onChange={(e) => setSyncPassphrase(e.target.value)}
                placeholder="Shared workspace passphrase (min 8 chars — never saved)"
                autoComplete="off"
                className="flex-1 min-w-0 min-h-[44px] sm:min-h-[40px] px-3 py-2 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs sm:text-sm"
              />
              <button
                type="button"
                onClick={() => setShowSyncPassphrase((v) => !v)}
                aria-label={
                  showSyncPassphrase ? 'Hide sync passphrase' : 'Show sync passphrase'
                }
                className="min-h-[44px] min-w-[44px] sm:min-h-[40px] sm:min-w-[40px] px-2.5 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)] inline-flex items-center justify-center shrink-0"
              >
                {showSyncPassphrase ? (
                  <EyeOff className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Eye className="w-4 h-4" aria-hidden="true" />
                )}
              </button>
            </div>
            <p className="text-xs leading-relaxed text-[var(--workspace-muted)]">
              Enter the same passphrase on each farm worker&apos;s or family member&apos;s
              device. Keys remain in memory only and are never saved.
            </p>
          </div>
        )}
      </div>
    )}

    {peerSyncEnabled && (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
      <input
        ref={deltaImportRef}
        type="file"
        accept=".json,application/json"
        multiple
        className="hidden"
        onChange={(e) => {
          void handleDeltaFilesUpload(e.target.files);
          e.target.value = '';
        }}
      />
      <button
        type="button"
        disabled={deltaUploadLock.isSubmitting}
        aria-busy={deltaUploadLock.isSubmitting}
        onClick={() => deltaImportRef.current?.click()}
        className="min-h-[46px] px-4 py-2.5 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 hover:opacity-95 disabled:opacity-65 transition-opacity"
      >
        {deltaUploadLock.isSubmitting ? (
          <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
        ) : (
          <Upload className="w-4 h-4 shrink-0" aria-hidden="true" />
        )}
        <span>
          {deltaUploadLock.isSubmitting
            ? 'Merging Deltas...'
            : 'Merge Peer Delta Files (.JSON)'}
        </span>
      </button>

      <button
        type="button"
        disabled={deltaShareLock.isSubmitting}
        aria-busy={deltaShareLock.isSubmitting}
        onClick={() =>
          void deltaShareLock.runLocked(async () => {
            setSyncError(null);
            if (encryptOutgoingSync && syncPassphrase.length < 8) {
              setSyncError(
                'Enter a sync passphrase of at least 8 characters before exporting an encrypted delta.'
              );
              return;
            }
            const delta = onBuildLocalDeltaJson();
            const finalFilename = encryptOutgoingSync
              ? delta.filename.replace(/\.json$/i, '-encrypted.json')
              : delta.filename;
            const content = encryptOutgoingSync
              ? JSON.stringify(
                  await encryptTextWithPassphrase(delta.content, syncPassphrase, {
                    payloadKind: 'delta_log',
                    originalFileName: delta.filename,
                  }),
                  null,
                  2
                )
              : delta.content;
            const mode = await shareOrDownloadFile({
              filename: finalFilename,
              content,
              mimeType: 'application/json',
              title: 'Pedigree Multi-Device Delta Log',
            });
            setSyncFeedback(
              mode === 'cancelled'
                ? 'Share sheet cancelled — no delta file was saved.'
                : mode === 'shared'
                  ? `Shared ${encryptOutgoingSync ? 'encrypted ' : ''}${finalFilename} via native share sheet.`
                  : `Downloaded ${encryptOutgoingSync ? 'encrypted ' : ''}${finalFilename} for SyncThing or family sharing.`
            );
          })
        }
        className="min-h-[46px] px-4 py-2.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-xs sm:text-sm font-medium hover:bg-[var(--workspace-subtle)] inline-flex items-center justify-center gap-2 disabled:opacity-65 transition-colors"
      >
        {deltaShareLock.isSubmitting ? (
          <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
        ) : (
          <Share2 className="w-4 h-4 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
        )}
        <span>
          {deltaShareLock.isSubmitting
            ? 'Preparing Delta...'
            : 'Share / Export Device Delta'}
        </span>
      </button>

      <button
        type="button"
        disabled={folderSyncBusy || folderSyncLock.isSubmitting || !dirPickerSupported}
        aria-busy={folderSyncBusy || folderSyncLock.isSubmitting}
        aria-describedby={!dirPickerSupported ? `${baseId}-dirpicker-reason` : undefined}
        onClick={() => void handleDirectorySync()}
        className={`min-h-[46px] px-4 py-2.5 rounded-xl border border-[var(--workspace-border)] text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors ${
          dirPickerSupported
            ? 'bg-[var(--workspace-surface)] hover:bg-[var(--workspace-subtle)] disabled:opacity-50'
            : 'bg-[var(--workspace-surface)]/65 text-[var(--workspace-muted)] opacity-65 cursor-not-allowed'
        }`}
      >
        {folderSyncBusy || folderSyncLock.isSubmitting ? (
          <Loader2
            className="w-4 h-4 text-[var(--workspace-sage)] animate-spin shrink-0"
            aria-hidden="true"
          />
        ) : (
          <FolderSync className="w-4 h-4 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
        )}
        <span>
          {folderSyncBusy || folderSyncLock.isSubmitting
            ? 'Syncing Local Folder...'
            : 'Sync Local Shared Folder'}
        </span>
      </button>
    </div>
    )}

    {peerSyncEnabled && (!dirPickerSupported || !shareSheetAvailable) && (
      <div className="space-y-1 text-xs leading-relaxed text-[var(--workspace-muted)]">
        {!dirPickerSupported && (
          <p id={`${baseId}-dirpicker-reason`}>
            Direct local folder picking isn&apos;t supported in this browser (e.g., Safari,
            Firefox, or mobile browsers). Use{' '}
            <strong className="text-[var(--workspace-ink)]">
              Merge Peer Delta Files (.JSON)
            </strong>{' '}
            and{' '}
            <strong className="text-[var(--workspace-ink)]">Share / Export Device Delta</strong>{' '}
            instead.
          </p>
        )}
        {!shareSheetAvailable && (
          <p>
            Native Share Sheet is unavailable in this browser—
            <strong className="text-[var(--workspace-ink)]">Share / Export Device Delta</strong>{' '}
            downloads a ready-to-share <span className="font-mono">.JSON</span> file you can
            send via SyncThing, messaging, or email.
          </p>
        )}
      </div>
    )}

    {peerSyncEnabled && syncConflictsProp.length > 0 && (
      <div className="border-t border-[var(--workspace-sage)]/25 pt-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs sm:text-sm font-semibold text-[var(--workspace-ink)]">
            Field Collision Review Log ({unresolvedConflicts.length} unresolved)
          </div>
          {unresolvedConflicts.length > 1 && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={conflictRowLock.isKeyLocked(BULK_RESOLVE_LOCK_KEY)}
                onClick={() =>
                  void conflictRowLock.runKeyLocked(BULK_RESOLVE_LOCK_KEY, () =>
                    resolveSyncConflict(
                      unresolvedConflicts.map((c) => c.conflict_id),
                      'winning'
                    )
                  )
                }
                className="min-h-[40px] sm:min-h-[36px] px-3 py-1.5 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold disabled:opacity-60"
              >
                Keep all applied
              </button>
              <button
                type="button"
                disabled={conflictRowLock.isKeyLocked(BULK_RESOLVE_LOCK_KEY)}
                onClick={() =>
                  void conflictRowLock.runKeyLocked(BULK_RESOLVE_LOCK_KEY, () =>
                    resolveSyncConflict(
                      unresolvedConflicts.map((c) => c.conflict_id),
                      'losing'
                    )
                  )
                }
                className="min-h-[40px] sm:min-h-[36px] px-3 py-1.5 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-xs font-medium hover:bg-[var(--workspace-subtle)] disabled:opacity-60"
              >
                Use all alternate
              </button>
            </div>
          )}
        </div>
        <div className="space-y-2.5 max-h-64 overflow-y-auto scrollbar-themed">
          {syncConflictsProp.slice(0, 10).map((c) => (
            <div
              key={c.conflict_id}
              className="p-3.5 rounded-xl bg-[var(--workspace-surface)] border border-[var(--workspace-border)] space-y-2.5 text-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-[var(--workspace-ink)]">
                  {c.entity_label} · <code className="font-mono">{c.field_name}</code>
                </span>
                <span className="text-[11px] font-mono text-[var(--workspace-muted)]">
                  {c.resolved ? 'Resolved' : 'Needs Review'}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] font-mono">
                <div className="p-2.5 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-sage)]/50 truncate">
                  Applied ({c.winning_device_id}): {String(c.winning_value)}
                </div>
                <div className="p-2.5 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] truncate">
                  Alternate ({c.losing_device_id}): {String(c.losing_value)}
                </div>
              </div>
              {!c.resolved && (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={conflictRowLock.isKeyLocked(c.conflict_id)}
                    onClick={() =>
                      void conflictRowLock.runKeyLocked(c.conflict_id, () =>
                        resolveSyncConflict(c.conflict_id, 'winning')
                      )
                    }
                    className="min-h-[40px] sm:min-h-[36px] px-3 py-1.5 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold disabled:opacity-60"
                  >
                    Keep Applied
                  </button>
                  <button
                    type="button"
                    disabled={conflictRowLock.isKeyLocked(c.conflict_id)}
                    onClick={() =>
                      void conflictRowLock.runKeyLocked(c.conflict_id, () =>
                        resolveSyncConflict(c.conflict_id, 'losing')
                      )
                    }
                    className="min-h-[40px] sm:min-h-[36px] px-3 py-1.5 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-xs font-medium hover:bg-[var(--workspace-subtle)] disabled:opacity-60"
                  >
                    Use Alternate
                  </button>
                  <button
                    type="button"
                    disabled={conflictRowLock.isKeyLocked(c.conflict_id)}
                    onClick={() =>
                      void conflictRowLock.runKeyLocked(c.conflict_id, () =>
                        dismissSyncConflict(c.conflict_id)
                      )
                    }
                    className="min-h-[40px] sm:min-h-[36px] px-2.5 py-1.5 text-xs text-[var(--workspace-muted)] underline disabled:opacity-60"
                  >
                    Dismiss
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    )}
    {cloudSyncEnabled &&
      cloudSyncState &&
      onUpdateCloudSyncSettings &&
      onConnectCloudSyncToken &&
      onDisconnectCloudSync &&
      onRunManualCloudSyncNow &&
      onResetAndRetryCloudSync && (
        <CloudAppFolderSyncPanel
          cloudSyncState={cloudSyncState}
          cloudSyncBusy={cloudSyncBusy}
          storageStatus={storageStatus}
          deviceTier={deviceCapability?.assessment.tier}
          onUpdateSettings={onUpdateCloudSyncSettings}
          onConnectToken={onConnectCloudSyncToken}
          onDisconnect={onDisconnectCloudSync}
          onStartPkce={onStartCloudSyncPkce}
          onSyncNow={onRunManualCloudSyncNow}
          onResetAndRetry={onResetAndRetryCloudSync}
          onDismissWarning={onDismissCloudCircuitBreakerWarning}
        />
      )}
  </section>
)}

    </>
  );
}
