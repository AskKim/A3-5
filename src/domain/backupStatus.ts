/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Tracks when you last backed up, and decides when to remind you again.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure TypeScript Backup Status, Timestamps & Reminder Policy Engine (`src/domain/backupStatus.ts`).
 *
 * Zero DOM dependencies so backup freshness rules are unit-testable and portable.
 */

import {
  WorkspaceSnapshot,
  isSampleTestingId,
  nowEpochMs,
  PREDEFINED_SPECIES_PRESETS,
} from './models';

export interface LastBackupMeta {
  exportedAtIso: string;
  format: 'zip' | 'sqlite' | 'json';
  fileName?: string;
}

type BackupHealthLevel =
  | 'up_to_date'
  | 'changes_pending'
  | 'overdue'
  | 'never_backed_up';

export interface BackupStatusEvaluation {
  level: BackupHealthLevel;
  hasRealData: boolean;
  hasChangesSinceBackup: boolean;
  ageDays: number | null;
  latestRecordUpdatedAt: string;
  needsReminder: boolean;
  showDismissibleBanner: boolean;
  headline: string;
  detail: string;
  lastExportLabel: string;
  lastExportRelative: string;
  latestChangeLabel: string;
}

const PREDEFINED_SPECIES_LOWER = new Set(
  PREDEFINED_SPECIES_PRESETS.map((p) => p.name.trim().toLowerCase())
);

/**
 * Formats an ISO-8601 timestamp into a clean human-readable local date & time string.
 */
export function formatLocalDateTimeReadable(iso: string | undefined | null): string {
  if (!iso) return 'Not recorded';
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso;
  return dt.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

/**
 * Formats a concise relative age label (e.g. "just now", "2h ago", "5d ago").
 */
export function formatRelativeBackupAge(
  iso: string | undefined | null,
  nowMs: number = nowEpochMs()
): string {
  if (!iso) return '';
  const ts = new Date(iso).getTime();
  if (Number.isNaN(ts)) return '';
  const diffSec = Math.max(0, Math.floor((nowMs - ts) / 1000));
  if (diffSec < 60) return 'just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays}d ago`;
}

/**
 * Scans all workspace collections and settings to find the newest ISO-8601 `updatedAt` timestamp.
 */
export function getLatestSnapshotTimestamp(snapshot: WorkspaceSnapshot): string {
  let latest = snapshot.settings.updatedAt || '';
  const checkItems = (items: Array<{ updatedAt?: string }> | undefined) => {
    if (!items) return;
    for (const item of items) {
      if (item.updatedAt && item.updatedAt > latest) {
        latest = item.updatedAt;
      }
    }
  };
  checkItems(snapshot.speciesProfiles);
  checkItems(snapshot.animals);
  checkItems(snapshot.animalPhotos);
  checkItems(snapshot.cages);
  checkItems(snapshot.breedings);
  checkItems(snapshot.tasks);
  checkItems(snapshot.careLogs);
  checkItems(snapshot.shows);
  checkItems(snapshot.feedBatches);
  checkItems(snapshot.feedAllocations);
  checkItems(snapshot.ledgerEntries);
  checkItems(snapshot.processingLogs);
  checkItems(snapshot.youthProjectBooks);
  checkItems(snapshot.clientContacts);
  checkItems(snapshot.waitlistEntries);
  checkItems(snapshot.animalReservations);
  checkItems(snapshot.woolHarvests);
  checkItems(snapshot.mileageLogs);
  checkItems(snapshot.journalEntries);
  checkItems(snapshot.judgeClubs);
  checkItems(snapshot.judgeAssignments);
  checkItems(snapshot.judgeExpenses);
  return latest;
}

/**
 * Returns `true` when the user has non-sample livestock records, photos, custom species,
 * or a personalized workspace/breeder setup worth backing up proactively.
 */
export function hasNonTestingWorkspaceData(snapshot: WorkspaceSnapshot): boolean {
  const hasRealAnimals = snapshot.animals.some((a) => !isSampleTestingId(a.id));
  const hasPhotos = (snapshot.animalPhotos ?? []).length > 0;
  const hasRealBreedings = snapshot.breedings.some((b) => !isSampleTestingId(b.id));
  const hasRealCages = snapshot.cages.some((c) => !isSampleTestingId(c.id));
  const hasRealTasks = snapshot.tasks.some((t) => !isSampleTestingId(t.id));
  const hasRealLogs = snapshot.careLogs.some((l) => !isSampleTestingId(l.id));
  const hasRealShows = snapshot.shows.some((s) => !isSampleTestingId(s.id));
  const hasRealFeedBatches = (snapshot.feedBatches ?? []).some((f) => !isSampleTestingId(f.id));
  const hasRealFeedAllocs = (snapshot.feedAllocations ?? []).some((a) => !isSampleTestingId(a.id));
  const hasRealLedgerEntries = (snapshot.ledgerEntries ?? []).some((e) => !isSampleTestingId(e.id));
  const hasRealProcessingLogs = (snapshot.processingLogs ?? []).some((p) => !isSampleTestingId(p.id));
  const hasRealYouthBooks = (snapshot.youthProjectBooks ?? []).some((y) => !isSampleTestingId(y.id));
  const hasRealClients = (snapshot.clientContacts ?? []).some((c) => !isSampleTestingId(c.id));
  const hasRealWaitlist = (snapshot.waitlistEntries ?? []).some((w) => !isSampleTestingId(w.id));
  const hasRealReservations = (snapshot.animalReservations ?? []).some((r) => !isSampleTestingId(r.id));
  const hasRealWoolHarvests = (snapshot.woolHarvests ?? []).some((w) => !isSampleTestingId(w.id));
  const hasRealMileageLogs = (snapshot.mileageLogs ?? []).some((m) => !isSampleTestingId(m.id));
  const hasRealJournalEntries = (snapshot.journalEntries ?? []).some((j) => !isSampleTestingId(j.id));
  const hasRealJudgeClubs = (snapshot.judgeClubs ?? []).some((c) => !isSampleTestingId(c.id));
  const hasRealJudgeAssignments = (snapshot.judgeAssignments ?? []).some((a) => !isSampleTestingId(a.id));
  const hasRealJudgeExpenses = (snapshot.judgeExpenses ?? []).some((e) => !isSampleTestingId(e.id));
  const hasCustomSpecies = snapshot.speciesProfiles.some(
    (sp) => !PREDEFINED_SPECIES_LOWER.has(sp.name.trim().toLowerCase())
  );
  const hasSpeciesMemo = snapshot.speciesProfiles.some(
    (sp) => (sp.memoText || '').trim().length > 0
  );

  return (
    hasRealAnimals ||
    hasPhotos ||
    hasRealBreedings ||
    hasRealCages ||
    hasRealTasks ||
    hasRealLogs ||
    hasRealShows ||
    hasRealFeedBatches ||
    hasRealFeedAllocs ||
    hasRealLedgerEntries ||
    hasRealProcessingLogs ||
    hasRealYouthBooks ||
    hasRealClients ||
    hasRealWaitlist ||
    hasRealReservations ||
    hasRealWoolHarvests ||
    hasRealMileageLogs ||
    hasRealJournalEntries ||
    hasRealJudgeClubs ||
    hasRealJudgeAssignments ||
    hasRealJudgeExpenses ||
    hasCustomSpecies ||
    hasSpeciesMemo
  );
}

/**
 * The window after an export in which a newer record instant belongs to the export itself.
 *
 * `recordBackupExport` stamps `exportedAtIso` and then writes the settings row that carries it, so
 * the settings `updatedAt` lands a few seconds after the export instant. Both labels are formatted
 * to the minute, so without this window the banner reports changes since a backup stamped in the
 * same minute. A real edit made later than the window still counts.
 */
export const BACKUP_EXPORT_GRACE_MS = 60_000;

/**
 * Returns `true` when a record instant is a genuine edit made after the export, not the export's
 * own bookkeeping write.
 *
 * Timestamps are compared as instants, not strings: an imported record keeps its `+02:00` offset
 * verbatim, and `T10:00:00+02:00` sorts after a later `T09:00:00Z` in plain string order. An
 * unparsable instant falls back to string order. A future-stamped export (a skewed device clock) is
 * clamped to `nowMs`, so it cannot pin the workspace as up to date for ever.
 */
export function recordIsNewerThanExport(
  latestRecordUpdatedAt: string,
  exportedAtIso: string,
  nowMs: number = nowEpochMs()
): boolean {
  if (!latestRecordUpdatedAt) return false;
  const recordMs = Date.parse(latestRecordUpdatedAt);
  const exportMs = Date.parse(exportedAtIso);
  if (!Number.isFinite(recordMs) || !Number.isFinite(exportMs)) {
    return latestRecordUpdatedAt > exportedAtIso;
  }
  const effectiveExportMs = Math.min(exportMs, nowMs);
  return recordMs > effectiveExportMs + BACKUP_EXPORT_GRACE_MS;
}

/**
 * Evaluates backup freshness, pending changes, readable timestamps, and whether a proactive
 * reminder banner should be surfaced outside Settings.
 */
export function evaluateBackupStatus(
  snapshot: WorkspaceSnapshot,
  lastBackup: LastBackupMeta | null,
  nowMs: number = nowEpochMs(),
  snoozedUntilMs: number = 0,
  overdueDaysThreshold: number = 7
): BackupStatusEvaluation {
  const latestRecordUpdatedAt = getLatestSnapshotTimestamp(snapshot);
  const latestChangeLabel = formatLocalDateTimeReadable(latestRecordUpdatedAt);
  const hasRealData = hasNonTestingWorkspaceData(snapshot);

  const exportMs = lastBackup ? new Date(lastBackup.exportedAtIso).getTime() : NaN;
  const hasValidLastBackup = Boolean(lastBackup && !Number.isNaN(exportMs));

  const ageDays = hasValidLastBackup
    ? Math.max(0, (nowMs - exportMs) / (1000 * 60 * 60 * 24))
    : null;

  // The export's own settings write lands seconds after `exportedAtIso`, so only a record newer
  // than the export plus `BACKUP_EXPORT_GRACE_MS` counts as a pending change.
  const hasChangesSinceBackup = Boolean(
    hasValidLastBackup &&
      recordIsNewerThanExport(latestRecordUpdatedAt, lastBackup!.exportedAtIso, nowMs)
  );

  const lastExportLabel = hasValidLastBackup
    ? `${formatLocalDateTimeReadable(lastBackup!.exportedAtIso)} (.${lastBackup!.format.toUpperCase()})`
    : 'Never exported';
  const lastExportRelative = hasValidLastBackup
    ? formatRelativeBackupAge(lastBackup!.exportedAtIso, nowMs)
    : '';

  let level: BackupHealthLevel = 'up_to_date';
  let headline = 'Workspace data backed up externally';
  let detail = hasValidLastBackup
    ? `Your latest workspace edits are covered by your ${lastExportLabel} export.`
    : 'No local backup file has been saved yet.';

  if (!hasValidLastBackup) {
    level = 'never_backed_up';
    headline = 'No external backup exported yet';
    detail =
      'Download a complete .ZIP backup (Settings → Backups & Import) to safeguard your records, SQLite database, and images.';
  } else if (hasChangesSinceBackup && ageDays !== null && ageDays >= overdueDaysThreshold) {
    level = 'overdue';
    const wholeDays = Math.floor(ageDays);
    headline = `Backup is ${wholeDays} day${wholeDays === 1 ? '' : 's'} old with new edits`;
    detail = `Last export was ${lastExportLabel}, and records were updated ${latestChangeLabel}.`;
  } else if (hasChangesSinceBackup) {
    level = 'changes_pending';
    headline = 'New changes since your last backup';
    detail = `Records updated ${latestChangeLabel} after your ${lastExportLabel} export.`;
  } else if (ageDays !== null && ageDays >= overdueDaysThreshold) {
    level = 'overdue';
    const wholeDays = Math.floor(ageDays);
    headline = `Last backup was ${wholeDays} day${wholeDays === 1 ? '' : 's'} ago`;
    detail = 'Download a fresh .ZIP snapshot periodically for extra peace of mind.';
  }

  const needsReminder = level !== 'up_to_date';
  const isSnoozed = snoozedUntilMs > nowMs;
  const showDismissibleBanner = hasRealData && needsReminder && !isSnoozed;

  return {
    level,
    hasRealData,
    hasChangesSinceBackup,
    ageDays,
    latestRecordUpdatedAt,
    needsReminder,
    showDismissibleBanner,
    headline,
    detail,
    lastExportLabel,
    lastExportRelative,
    latestChangeLabel,
  };
}
