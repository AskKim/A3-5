/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A calm, dismissible monthly strip that reminds you to run the read-only
 * "Test My Latest Backup" check when the last verified check is older than 30 days (or never run).
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Inline reminder strip for WO-55 (`src/components/speciesDashboard/BackupDrillReminderStrip.tsx`).
 * - Reuses the saved WO-06 drill stamps (`pedigree.backupHealthDrill.v1`) and never marks
 *   legacy/unsealed/checksumless backups as verified.
 * - Eligibility lives in the pure helper `shouldShowMonthlyDrillReminder`.
 * - Snooze ("Remind me next week") stores `today + 7 UTC days` under the species-independent key
 *   `pedigree.backupDrillReminder.v1` and announces it through `role="status"`.
 * - "Run Backup Check" opens the Backup Vault section of the Import / Export hub, where the
 *   existing "Test My Latest Backup" button lives. No modal.
 */
import { useMemo, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { todayDateIso, type WorkspaceSnapshot } from '../../domain/models';
import {
  computeBackupDrillSnoozeUntilIso,
  readBackupDrillSnoozedUntilIso,
  readDrillReminderState,
  shouldShowMonthlyDrillReminder,
  writeBackupDrillSnoozedUntilIso,
} from '../../domain/backupDrillReminder';
import { formatShortDrillDate } from '../../domain/snapshotCompare';
import {
  CARD_ACTIONS_CLASS,
  CARD_FRAME_CLASS,
  CARD_ICON_CLASS,
  CARD_TITLE_CLASS,
  PRIMARY_BUTTON_CLASS,
  QUIET_BUTTON_CLASS,
} from './dashboardClasses';

interface BackupDrillReminderStripProps {
  snapshot: WorkspaceSnapshot;
  onOpenBackup: () => void;
}

function hasExportedBackup(snapshot: WorkspaceSnapshot): boolean {
  const exportedAtIso = snapshot.settings?.lastBackupMeta?.exportedAtIso;
  return typeof exportedAtIso === 'string' && Number.isFinite(Date.parse(exportedAtIso));
}

export function BackupDrillReminderStrip({
  snapshot,
  onOpenBackup,
}: BackupDrillReminderStripProps) {
  const todayIso = todayDateIso();
  const drillState = useMemo(() => readDrillReminderState(), []);
  const [snoozedUntilIso, setSnoozedUntilIso] = useState<string | null>(() =>
    readBackupDrillSnoozedUntilIso()
  );
  const [announcement, setAnnouncement] = useState('');

  const hasBackups = drillState.hasBackupStamps || hasExportedBackup(snapshot);
  const show = shouldShowMonthlyDrillReminder({
    lastVerifiedIso: drillState.lastVerifiedIso,
    snoozedUntilIso,
    todayIso,
    hasBackups,
  });

  const handleSnooze = () => {
    const until = computeBackupDrillSnoozeUntilIso(todayIso);
    if (!until) return;
    writeBackupDrillSnoozedUntilIso(until);
    setSnoozedUntilIso(until);
    setAnnouncement('Monthly backup check reminder hidden for 7 days.');
  };

  if (!show) {
    return announcement ? (
      <p role="status" aria-live="polite" className="sr-only">
        {announcement}
      </p>
    ) : null;
  }

  const verifiedDateLabel = drillState.lastVerifiedIso
    ? formatShortDrillDate(drillState.lastVerifiedIso)
    : null;

  return (
    <section
      role="region"
      aria-label="Monthly backup check reminder"
      className={CARD_FRAME_CLASS}
    >
      <div className="flex items-start gap-3 min-w-0">
        <ShieldCheck
          className={CARD_ICON_CLASS}
          aria-hidden="true"
        />
        <div className="min-w-0 space-y-1">
          <h2 className={CARD_TITLE_CLASS}>
            Monthly backup check
          </h2>
          <p className="text-sm text-[var(--workspace-muted)]">
            {verifiedDateLabel
              ? `Last verified backup check: ${verifiedDateLabel}.`
              : 'Your backup has not yet been tested.'}{' '}
            A quick read-only check shows your latest backup opens cleanly. Your live herd is never
            changed.
          </p>
          <p className="text-sm text-[var(--workspace-muted)]">
            Off-device: iPhone/iPad iOS Safari Save to Files, AirDrop, or Email to yourself; Android SD/USB; Windows Downloads to USB.
          </p>
        </div>
      </div>

      <div className={CARD_ACTIONS_CLASS}>
        <button
          type="button"
          onClick={onOpenBackup}
          className={`min-h-11 min-w-11 ${PRIMARY_BUTTON_CLASS}`}
        >
          Run Backup Check
        </button>
        <button
          type="button"
          onClick={handleSnooze}
          className={`min-h-11 min-w-11 ${QUIET_BUTTON_CLASS}`}
        >
          Remind me next week
        </button>
      </div>
    </section>
  );
}
