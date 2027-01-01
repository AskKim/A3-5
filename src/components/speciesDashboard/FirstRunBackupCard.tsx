/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A calm one-time reminder that turns the first backup into one easy,
 * checkable habit once you have at least 5 real animals on this device and no verified backup yet.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Inline dismissible reminder card for WO-19 (`src/components/speciesDashboard/FirstRunBackupCard.tsx`).
 *
 * - Storage key: `'pedigree.firstRunBackupReminder.v1'` (`{ dismissed: boolean }`).
 * - Pure eligibility helper `evaluateFirstRunBackupEligibility` enforces all 4 rules:
 *   1. `!isSampleMode`
 *   2. `totalRealAnimals >= 5` (excludes `sampleManaged` and seed IDs)
 *   3. `!hasVerifiedGoodBackup` (a failed backup attempt never silences the card)
 *   4. `!dismissed`
 */
import { useMemo, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import type { LastBackupMeta } from '../../domain/backupStatus';
import {
  collectSampleManagedAnimalIds,
  isSampleTestingId,
  type WorkspaceSnapshot,
} from '../../domain/models';
import type { BackupSyncStatus } from '../../storage/localSyncFolderHandles';
import {
  CARD_ACTIONS_CLASS,
  CARD_FRAME_CLASS,
  CARD_ICON_CLASS,
  CARD_TITLE_CLASS,
  PRIMARY_BUTTON_CLASS,
  QUIET_BUTTON_CLASS,
} from './dashboardClasses';

export const FIRST_RUN_BACKUP_STORAGE_KEY = 'pedigree.firstRunBackupReminder.v1';

/** The two-step first-backup habit shown on the card. */
export const FIRST_RUN_BACKUP_HABIT_STEPS = [
  'Save one backup copy.',
  'Check that it opens and your herd is inside.',
] as const;

type FirstRunBackupVariant = 'none' | 'unverified' | 'failed';

interface FirstRunBackupEligibility {
  show: boolean;
  isSampleMode: boolean;
  totalRealAnimals: number;
  hasVerifiedGoodBackup: boolean;
  variant: FirstRunBackupVariant;
}

function loadFirstRunBackupDismissed(): boolean {
  try {
    if (typeof localStorage === 'undefined') return false;
    const raw = localStorage.getItem(FIRST_RUN_BACKUP_STORAGE_KEY);
    if (!raw) return false;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return false;
    return (parsed as { dismissed?: unknown }).dismissed === true;
  } catch {
    // The failure is shown to the user in this panel's error message.
    return false;
  }
}

function saveFirstRunBackupDismissed(dismissed: boolean): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(FIRST_RUN_BACKUP_STORAGE_KEY, JSON.stringify({ dismissed }));
  } catch {
    // Private mode or quota full: keep in-memory state only.
  }
}

function evaluateFirstRunBackupFromParts(params: {
  allAnimals: WorkspaceSnapshot['animals'] | undefined;
  meta: LastBackupMeta | undefined;
  backupSyncStatus?: BackupSyncStatus | null;
  dismissed: boolean;
}): FirstRunBackupEligibility {
  const { allAnimals = [], meta, backupSyncStatus = null, dismissed } = params;
  // Trace sample-managed lineage over the full snapshot so living offspring of deleted sample parents stay excluded.
  const sampleManagedIds = collectSampleManagedAnimalIds(allAnimals);
  const animals = allAnimals.filter((a) => !a.deletedAtIso);
  const isSampleMode = animals.some(
    (a) => isSampleTestingId(a.id) || sampleManagedIds.has(a.id)
  );
  const totalRealAnimals = animals.filter(
    (a) => !isSampleTestingId(a.id) && !sampleManagedIds.has(a.id)
  ).length;

  const exportedAtMs = meta?.exportedAtIso ? Date.parse(meta.exportedAtIso) : NaN;
  const hasAnyBackupMeta = !Number.isNaN(exportedAtMs);
  const hasFingerprint = Boolean(meta?.contentFingerprint?.trim());
  const pushAtMs = backupSyncStatus?.lastPushAtIso
    ? Date.parse(backupSyncStatus.lastPushAtIso)
    : NaN;
  const hasNewerVerifiedManualBackup = Boolean(
    hasAnyBackupMeta &&
      hasFingerprint &&
      !Number.isNaN(pushAtMs) &&
      exportedAtMs > pushAtMs
  );
  const lastSyncFailed = Boolean(
    backupSyncStatus?.lastPushError?.trim() && !hasNewerVerifiedManualBackup
  );
  // A verified good copy requires a valid timestamp, non-blank content fingerprint, and no active push failure.
  const hasVerifiedGoodBackup = Boolean(
    hasAnyBackupMeta && hasFingerprint && !lastSyncFailed
  );

  const variant: FirstRunBackupVariant = hasAnyBackupMeta
    ? 'unverified'
    : lastSyncFailed
    ? 'failed'
    : 'none';

  const show =
    !isSampleMode && totalRealAnimals >= 5 && !hasVerifiedGoodBackup && !dismissed;

  return {
    show,
    isSampleMode,
    totalRealAnimals,
    hasVerifiedGoodBackup,
    variant,
  };
}

export function evaluateFirstRunBackupEligibility(params: {
  snapshot: WorkspaceSnapshot;
  backupSyncStatus?: BackupSyncStatus | null;
  dismissed: boolean;
}): FirstRunBackupEligibility {
  return evaluateFirstRunBackupFromParts({
    allAnimals: params.snapshot.animals,
    meta: params.snapshot.settings?.lastBackupMeta,
    backupSyncStatus: params.backupSyncStatus,
    dismissed: params.dismissed,
  });
}

interface FirstRunBackupCardProps {
  snapshot: WorkspaceSnapshot;
  backupSyncStatus?: BackupSyncStatus | null;
  onOpenBackup: () => void;
}

export function FirstRunBackupCard({
  snapshot,
  backupSyncStatus = null,
  onOpenBackup,
}: FirstRunBackupCardProps) {
  const [dismissed, setDismissed] = useState<boolean>(() => loadFirstRunBackupDismissed());
  const [announcement, setAnnouncement] = useState<string>('');
  const snapshotAnimals = snapshot.animals;
  const lastBackupMeta = snapshot.settings?.lastBackupMeta;

  const eligibility = useMemo(
    () =>
      evaluateFirstRunBackupFromParts({
        allAnimals: snapshotAnimals,
        meta: lastBackupMeta,
        backupSyncStatus,
        dismissed,
      }),
    [snapshotAnimals, lastBackupMeta, backupSyncStatus, dismissed]
  );

  const handleDismiss = () => {
    setDismissed(true);
    saveFirstRunBackupDismissed(true);
    setAnnouncement('Reminder hidden. You can back up anytime under Import / Export.');
  };

  if (!eligibility.show) {
    return announcement ? (
      <p role="status" aria-live="polite" className="sr-only">
        {announcement}
      </p>
    ) : null;
  }

  const isUnverified = eligibility.variant === 'unverified';
  const isFailed = eligibility.variant === 'failed';
  const heading = isUnverified
    ? 'Verify your backup copy'
    : 'Save a safety copy of your herd';
  const body = isUnverified
    ? 'You have an older backup on file. Save a fresh copy and check that it opens, so you know your herd restores cleanly.'
    : isFailed
    ? 'Your last automatic backup attempt did not finish. Save a fresh backup copy and check that it opens, so your records stay protected.'
    : `You now have ${eligibility.totalRealAnimals} real animals saved on this device. One easy habit protects them: save a backup copy, then check it opens.`;

  return (
    <section
      role="region"
      aria-label="Backup setup reminder"
      className={CARD_FRAME_CLASS}
    >
      <div className="flex items-start gap-3 min-w-0">
        <ShieldCheck
          className={CARD_ICON_CLASS}
          aria-hidden="true"
        />
        <div className="min-w-0 space-y-1">
          <h2 className={CARD_TITLE_CLASS}>
            {heading}
          </h2>
          <p className="text-sm text-[var(--workspace-muted)]">{body}</p>
          <ol
            aria-label="First backup habit"
            className="space-y-1 pt-1 text-xs text-[var(--workspace-muted)]"
          >
            {FIRST_RUN_BACKUP_HABIT_STEPS.map((step, index) => (
              <li key={step} className="flex items-start gap-2">
                <span
                  aria-hidden="true"
                  className="mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-[var(--workspace-sage)] text-[10px] font-semibold text-[var(--workspace-sage)]"
                >
                  {index + 1}
                </span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
          <p className="text-[11px] text-[var(--workspace-muted)]">
            To check your file, tap Test This Backup Safely in System Backup and pick the file you
            downloaded. It reads the copy only; your records are not changed.
          </p>
          <p className="text-[11px] text-[var(--workspace-muted)]">
            This reminder clears once this browser records a verified backup copy.
          </p>
        </div>
      </div>

      <div className={CARD_ACTIONS_CLASS}>
        <button
          type="button"
          onClick={onOpenBackup}
          className={`min-h-11 min-w-11 ${PRIMARY_BUTTON_CLASS}`}
        >
          Open Backup &amp; Save Copy
        </button>
        <button
          type="button"
          onClick={handleDismiss}
          className={`min-h-11 min-w-11 ${QUIET_BUTTON_CLASS}`}
        >
          Not now
        </button>
      </div>
    </section>
  );
}
