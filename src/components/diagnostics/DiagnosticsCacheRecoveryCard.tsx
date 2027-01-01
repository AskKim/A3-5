/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

/**
 * PART 1 — FOR HUMANS: The reset ladder for the Rescue Toolbox. Four rungs, safest to most drastic.
 * PART 2 — FOR AI / DEVELOPERS: `DiagnosticsCacheRecoveryCard` renders the four-rung reset ladder
 * (clear old app files and refresh, compact photos and clear caches, rebuild the local database
 * behind a verified-backup gate, and the shared start-over panel). It takes the diagnostics
 * bindings and renders only.
 */
import { lazy, Suspense, useState } from 'react';
import { isModulePanelOn } from '../../app/moduleHiderIds';
import { ScopedCacheResetPanel } from './ScopedCacheResetPanel';
import { DiagnosticsPhotoPrunerCard } from './DiagnosticsPhotoPrunerCard';

import {
  DESTRUCTIVE_CONFIRM_PHRASES,
  isDestructiveActionConfirmationValid,
} from '../../domain/developmentGuardrails';

import {
  verifyStorageQuotaForDiagnosticAction,
} from '../../app/ports/storageProtection';

import type { DiagnosticsBindings } from './useDiagnosticsBindings';

const FactoryResetPanel = lazy(() =>
  import('../FactoryResetPanel').then((module) => ({ default: module.FactoryResetPanel }))
);

const BTN =
  'min-h-[44px] px-3 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-xs font-semibold disabled:opacity-50';
const RUNG =
  'p-4 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] space-y-3';
const TITLE = 'text-xs font-semibold text-[var(--workspace-ink)]';
const MUTED = 'text-xs text-[var(--workspace-muted)]';
const CHECK = 'flex items-center gap-2 min-h-[44px] text-xs text-[var(--workspace-ink)]';
const INPUT =
  'w-full min-h-[44px] px-2.5 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] font-mono text-xs';
const OKBOX =
  'p-2.5 rounded-lg border text-xs bg-[var(--workspace-sage-tint)] border-[var(--workspace-sage)]';
const BADBOX =
  'p-2.5 rounded-lg border text-xs bg-[var(--workspace-terracotta-tint)] border-[var(--workspace-terracotta)]';

type Rung = 1 | 2 | 3;
type Feedback = { rung: Rung; ok: boolean; text: string };
type DiagnosticsCacheRecoveryCardProps = DiagnosticsBindings & {
  onCreateVerifiedPreUpgradeBackup?: () => Promise<{
    verified: boolean;
    checksumSha256: string;
    fileName: string;
  } | null>;
};

export function DiagnosticsCacheRecoveryCard(props: DiagnosticsCacheRecoveryCardProps) {
  const {
    actionLock,
    basePanelId,
    busyAction,
    onCreateVerifiedPreUpgradeBackup,
    onPurgeCorruptedCaches,
    onRefreshStorageStatus,
    refreshDiagnostics,
    snapshot,
    totalPhotoBytes,
  } = props;

  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [verified, setVerified] = useState<string | null>(null);
  const [backupBusy, setBackupBusy] = useState(false);
  const [override, setOverride] = useState(false);
  const [noBackupOk, setNoBackupOk] = useState(false);
  const [phrase, setPhrase] = useState('');

  const phraseOk = isDestructiveActionConfirmationValid('rebuild_local_db', phrase);
  const canRebuild = phraseOk && (verified !== null || override) && !busyAction && !backupBusy;
  const say = (rung: Rung, ok: boolean, text: string) => setFeedback({ rung, ok, text });
  const run = (rung: Rung, fn: () => Promise<void>) =>
    void actionLock.runLocked(async () => {
      setFeedback(null);
      try {
        await fn();
      } catch (err) {
        // The ladder reports this failure in its own alert line.
        say(rung, false, err instanceof Error ? err.message : 'Action failed.');
      }
    });
  const purge = (rebuildLocalDb: boolean) =>
    onPurgeCorruptedCaches({ downloadBackupFirst: true, rebuildLocalDb });
  const quotaCheck = () =>
    verifyStorageQuotaForDiagnosticAction({
      operation: 'cache_purge_rebuild',
      operationLabel: 'Reset ladder',
      estimatedRequiredBytes: totalPhotoBytes + snapshot.animals.length * 1024 + 256 * 1024,
      requiresOpfsPreferred: true,
    });

  const clearOldFiles = () =>
    run(1, async () => {
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        say(1, false, 'Offline. Nothing was cleared.');
        return;
      }
      const res = await purge(false);
      if (res.backupFailed) {
        say(1, false, 'Old app files cleared; safety copy failed. Reload.');
        return;
      }
      say(1, true, 'Old app files cleared. Refreshing…');
      window.location.reload();
    });

  const clearCaches = () =>
    run(2, async () => {
      const quota = await quotaCheck();
      if (!quota.allowed) {
        say(2, false, 'Low space. Nothing was cleared.');
        return;
      }
      const res = await purge(false);
      if (res.backupFailed) {
        say(2, false, `Cleared ${res.cachesCleared} cache(s), but the safety copy failed.`);
        return;
      }
      say(
        2,
        true,
        `Cleared ${res.cachesCleared} cache(s) and ${res.serviceWorkersUnregistered} worker(s).${
          res.backupFilename ? ` Backup: ${res.backupFilename}.` : ''
        }`
      );
    });

  const verifyBackup = () => {
    if (!onCreateVerifiedPreUpgradeBackup) {
      say(3, false, 'No verified backup check here. Tick override to rebuild.');
      return;
    }
    setBackupBusy(true);
    setFeedback(null);
    void (async () => {
      try {
        const res = await onCreateVerifiedPreUpgradeBackup();
        if (res && res.verified) {
          setVerified(res.fileName);
          setOverride(false);
          say(3, true, `Verified backup: ${res.fileName}.`);
        } else {
          setVerified(null);
          say(3, false, 'Backup not verified. Nothing rebuilt.');
        }
      } catch {
        // The ladder reports this failure in its own alert line.
        setVerified(null);
        say(3, false, 'Backup check failed. Nothing rebuilt.');
      } finally {
        setBackupBusy(false);
      }
    })();
  };

  const rebuild = () =>
    run(3, async () => {
      if (!phraseOk || (!verified && !override)) {
        say(3, false, 'Phrase or backup missing.');
        return;
      }
      const quota = await quotaCheck();
      if (!quota.allowed && !verified && !(override && noBackupOk)) {
        say(
          3,
          false,
          'Low space. Nothing rebuilt. Tick override and "Proceed without a backup copy".'
        );
        return;
      }
      const downloadBackupFirst = quota.allowed && !verified;
      const res = await onPurgeCorruptedCaches({ downloadBackupFirst, rebuildLocalDb: true });
      const hadVerified = verified;
      setPhrase('');
      setOverride(false);
      setNoBackupOk(false);
      setVerified(null);
      if (res.backupFailed) {
        say(3, false, 'Local database rebuilt, but the safety backup failed.');
        return;
      }
      say(
        3,
        true,
        hadVerified
          ? `Local database rebuilt. Verified backup: ${hadVerified}.`
          : res.backupFilename
            ? `Local database rebuilt. Backup: ${res.backupFilename}.`
            : downloadBackupFirst
              ? 'Local database rebuilt. No backup saved.'
              : 'Local database rebuilt without a backup copy.'
      );
    });

  const note = (rung: Rung) =>
    feedback?.rung === rung ? (
      <div
        role={feedback.ok ? 'status' : 'alert'}
        className={feedback.ok ? OKBOX : BADBOX}
      >
        {feedback.text}
      </div>
    ) : null;

  return (
    <>
      <h3 className="font-display text-base font-semibold text-[var(--workspace-ink)] mb-3">Reset ladder</h3>
      <ol className="space-y-3">
        <li className={RUNG}>
          <div className={TITLE}>Rung 1 — Clear old app files and refresh the shell</div>
          <p className={MUTED}>Keeps every record.</p>
          <button type="button" disabled={busyAction} onClick={clearOldFiles} className={BTN}>
            Clear old app files &amp; refresh shell
          </button>
          {note(1)}
        </li>

        <li className={RUNG}>
          <div className={TITLE}>Rung 2 — Compact photos and clear caches</div>
          <p className={MUTED}>Keeps all text and animals.</p>
          <DiagnosticsPhotoPrunerCard {...props} />
          <button type="button" disabled={busyAction} onClick={clearCaches} className={BTN}>
            Clear caches
          </button>
          {note(2)}
          {/* Scoped cache reset, owned by the hidden-by-default `scoped-cache-reset` module. */}
          {isModulePanelOn('scoped-cache-reset') && (
            <ScopedCacheResetPanel
              onRefreshStorageStatus={onRefreshStorageStatus}
              refreshDiagnostics={refreshDiagnostics}
            />
          )}
        </li>

        <li className={RUNG}>
          <div className={TITLE}>Rung 3 — Rebuild local database</div>
          <p className={MUTED}>Needs a verified backup or override.</p>
          <button
            type="button"
            disabled={busyAction || backupBusy}
            onClick={verifyBackup}
            className={BTN}
          >
            Verify backup
          </button>
          <label className={CHECK}>
            <input
              type="checkbox"
              checked={override}
              disabled={busyAction || verified !== null}
              onChange={(event) => setOverride(event.target.checked)}
            />
            I have no verified backup. Rebuild anyway.
          </label>
          <label className={CHECK}>
            <input
              type="checkbox"
              checked={noBackupOk}
              disabled={busyAction}
              onChange={(event) => setNoBackupOk(event.target.checked)}
            />
            Proceed without a backup copy.
          </label>
          <label
            htmlFor={`${basePanelId}-rebuild-phrase`}
            className="block text-xs text-[var(--workspace-ink)]"
          >
            Type{' '}
            <span className="font-mono font-bold">
              {DESTRUCTIVE_CONFIRM_PHRASES.rebuild_local_db}
            </span>{' '}
            to confirm:
          </label>
          <input
            id={`${basePanelId}-rebuild-phrase`}
            type="text"
            value={phrase}
            onChange={(event) => setPhrase(event.target.value)}
            placeholder={DESTRUCTIVE_CONFIRM_PHRASES.rebuild_local_db}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            disabled={busyAction}
            className={INPUT}
          />
          <button type="button" disabled={!canRebuild} onClick={rebuild} className={BTN}>
            Rebuild local database
          </button>
          {note(3)}
        </li>

        <li className={RUNG}>
          <div className={TITLE}>Rung 4 — Start over (factory reset)</div>
          <Suspense fallback={null}>
            <FactoryResetPanel snapshot={snapshot} testId="maintenance-factory-reset" />
          </Suspense>
        </li>
      </ol>
    </>
  );
}
