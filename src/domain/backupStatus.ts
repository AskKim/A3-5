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
  collectSampleManagedAnimalIds,
  isSampleSpeciesMemo,
  isSampleTestingId,
  nowEpochMs,
  PREDEFINED_SPECIES_LOWER,
} from './models';


export interface LastBackupMeta {
  exportedAtIso: string;
  format: 'zip' | 'sqlite' | 'json';
  fileName?: string;
  /**
   * Fingerprint of the records the export carried (`computeBackupContentFingerprint`). Absent on
   * backups made before this field existed; those fall back to the timestamp rule.
   */
  contentFingerprint?: string;
}

/** What the keeper restored last, so the status never says "Never exported" after a restore. */
export interface LastRestoreMeta {
  restoredAtIso: string;
  fileName?: string;
  format?: 'zip' | 'sqlite' | 'json';
}

/** Stamps a restore; the file name and format stay off when the app does not know them. */
export function buildRestoreMeta(source?: {
  fileName?: string;
  format?: 'zip' | 'sqlite' | 'json';
}): LastRestoreMeta {
  return {
    restoredAtIso: new Date(nowEpochMs()).toISOString(),
    ...(source?.fileName ? { fileName: source.fileName } : {}),
    ...(source?.format ? { format: source.format } : {}),
  };
}

/** Strips the old backup and reminder bookkeeping and records the restore that replaced it. */
export function stripRestoredBackupBookkeeping(
  snapshot: WorkspaceSnapshot,
  restore?: LastRestoreMeta
): WorkspaceSnapshot {
  return {
    ...snapshot,
    settings: {
      ...snapshot.settings,
      lastBackupMeta: undefined,
      lastRestoreMeta: restore,
      backupReminderSnoozedUntilMs: undefined,
    },
  };
}

/**
 * Releases cold-store flags on a snapshot read from a backup file.
 *
 * The exported file keeps each animal's cold-store flag. A restore cannot assume the matching
 * cold-store bundle exists on this device, so the animal lands in the herd with the same id, ARBA
 * registration number, status, photos and care logs instead of an offloaded stub that cannot load.
 */
export function releaseRestoredColdStoreFlags(snapshot: WorkspaceSnapshot): WorkspaceSnapshot {
  if (!snapshot.animals.some((a) => a.offloadedColdKey)) return snapshot;
  return {
    ...snapshot,
    animals: snapshot.animals.map((a) =>
      a.offloadedColdKey ? { ...a, offloadedColdKey: undefined, offloadedAtIso: undefined } : a
    ),
  };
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
  /** The same status on the Import / Export Hub, where a direction to the hub would be circular. */
  detailOnHub: string;
  lastExportLabel: string;
  lastExportRelative: string;
  latestChangeLabel: string;
}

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
  const animals = snapshot.animals ?? [];
  const sampleManagedIds = collectSampleManagedAnimalIds(animals);
  const hasRealAnimals = animals.some(
    (a) => !isSampleTestingId(a.id) && !sampleManagedIds.has(a.id)
  );
  // A seeded sample herd now ships its own photos, so a sample-only workspace has photos too. Only a
  // photo the keeper added (`seed-` is the sample id) proves real use here, the same rule every other
  // collection in this function follows.
  const hasPhotos = (snapshot.animalPhotos ?? []).some((p) => !isSampleTestingId(p.id));
  const hasRealBreedings = (snapshot.breedings ?? []).some((b) => !isSampleTestingId(b.id));
  const hasRealCages = (snapshot.cages ?? []).some((c) => !isSampleTestingId(c.id));
  const hasRealTasks = (snapshot.tasks ?? []).some((t) => !isSampleTestingId(t.id));
  const hasRealLogs = (snapshot.careLogs ?? []).some((l) => !isSampleTestingId(l.id));
  const hasRealShows = (snapshot.shows ?? []).some((s) => !isSampleTestingId(s.id));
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
  const hasCustomSpecies = (snapshot.speciesProfiles ?? []).some(
    (sp) => !PREDEFINED_SPECIES_LOWER.has(sp.name.trim().toLowerCase())
  );
  // A seeded sample species carries a sample memo; only a memo the keeper wrote proves real use.
  const hasSpeciesMemo = (snapshot.speciesProfiles ?? []).some(
    (sp) => (sp.memoText || '').trim().length > 0 && !isSampleSpeciesMemo(sp.name, sp.memoText)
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
 * True when a snapshot holds anything a destructive action should protect: real records, or any
 * animal at all. A sample-only workspace still gets a safety copy, and a workspace with real
 * clients, ledger rows or a journal but no animals is protected too — an animal count alone
 * answered "nothing here" for that workspace.
 */
export function hasWorkspaceDataToProtect(snapshot: WorkspaceSnapshot): boolean {
  return (snapshot.animals?.length ?? 0) > 0 || hasNonTestingWorkspaceData(snapshot);
}

/**
 * The window after an export in which a newer record instant belongs to the export itself.
 *
 * `recordBackupExport` stamps `exportedAtIso` and then writes the settings row that carries it, so
 * the settings `updatedAt` lands a few seconds after the export instant. Both labels are formatted
 * to the minute, so without this window the banner reports changes since a backup stamped in the
 * same minute. A real edit made later than the window still counts.
 */
const BACKUP_EXPORT_GRACE_MS = 60_000;

/** Keys that record *when* a row was written, not what it holds. */
const BOOKKEEPING_KEYS = new Set(['updatedAt', 'createdAt', '_rev']);
/** Settings fields that move on their own (the reminder bookkeeping) and must not count as data. */
const SETTINGS_BOOKKEEPING_KEYS = new Set([
  'lastBackupMeta',
  'lastRestoreMeta',
  'backupReminderSnoozedUntilMs',
  'updatedAt',
]);
/** Image payload fields; hashed once per revision instead of re-read on every render. */
const PHOTO_PAYLOAD_KEYS = new Set(['dataUrl', 'thumbnailDataUrl']);

const photoPayloadHashCache = new Map<string, string>();

/** 32-bit FNV-1a over UTF-16 code units. Two seeds make a 64-bit hex fingerprint. */
function hash32(text: string, seed: number): string {
  let h = seed >>> 0;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}

function hashText(text: string): string {
  return hash32(text, 0x811c9dc5) + hash32(text, 0x9e3779b9);
}

function photoPayloadFingerprint(id: string, payload: string): string {
  const key = `${id}|${payload.length}|${payload.slice(0, 24)}|${payload.slice(-24)}`;
  const cached = photoPayloadHashCache.get(key);
  if (cached) return cached;
  const value = hashText(payload);
  if (photoPayloadHashCache.size > 4_000) photoPayloadHashCache.clear();
  photoPayloadHashCache.set(key, value);
  return value;
}

/** Canonical JSON: keys sorted, bookkeeping fields dropped, so equal data always reads equal. */
function canonicalize(value: unknown, key: string): unknown {
  if (Array.isArray(value)) return value.map((item) => canonicalize(item, key));
  if (value && typeof value === 'object') {
    const record = value as Record<string, unknown>;
    const out: Record<string, unknown> = {};
    const id = typeof record.id === 'string' ? record.id : key;
    for (const childKey of Object.keys(record).sort()) {
      if (BOOKKEEPING_KEYS.has(childKey)) continue;
      if (SETTINGS_BOOKKEEPING_KEYS.has(childKey)) continue;
      const child = record[childKey];
      out[childKey] =
        PHOTO_PAYLOAD_KEYS.has(childKey) && typeof child === 'string'
          ? `sha:${photoPayloadFingerprint(id, child)}`
          : canonicalize(child, childKey);
    }
    return out;
  }
  return value;
}

/**
 * Fingerprint of everything a backup is meant to protect: every record and settings field, with
 * write clocks and the reminder's own bookkeeping left out. Collections are sorted by id first, so a
 * reordered array reads the same. Any real edit — a changed field, a renamed animal, a new photo,
 * a deleted record — changes the canonical text and so the fingerprint.
 */
function canonicalBackupContent(snapshot: WorkspaceSnapshot): string {
  const collections: Array<[string, Array<{ id?: string }>]> = [
    ['animals', snapshot.animals ?? []],
    ['animalPhotos', snapshot.animalPhotos ?? []],
    ['speciesProfiles', snapshot.speciesProfiles ?? []],
    ['cages', snapshot.cages ?? []],
    ['breedings', snapshot.breedings ?? []],
    ['tasks', snapshot.tasks ?? []],
    ['careLogs', snapshot.careLogs ?? []],
    ['shows', snapshot.shows ?? []],
    ['feedBatches', snapshot.feedBatches ?? []],
    ['feedAllocations', snapshot.feedAllocations ?? []],
    ['ledgerEntries', snapshot.ledgerEntries ?? []],
    ['processingLogs', snapshot.processingLogs ?? []],
    ['youthProjectBooks', snapshot.youthProjectBooks ?? []],
    ['clientContacts', snapshot.clientContacts ?? []],
    ['waitlistEntries', snapshot.waitlistEntries ?? []],
    ['animalReservations', snapshot.animalReservations ?? []],
    ['woolHarvests', snapshot.woolHarvests ?? []],
    ['mileageLogs', snapshot.mileageLogs ?? []],
    ['journalEntries', snapshot.journalEntries ?? []],
    ['judgeClubs', snapshot.judgeClubs ?? []],
    ['judgeAssignments', snapshot.judgeAssignments ?? []],
    ['judgeExpenses', snapshot.judgeExpenses ?? []],
  ];
  const ordered = collections.map(([name, rows]) => [
    name,
    [...rows]
      .sort((a, b) => String(a.id ?? '').localeCompare(String(b.id ?? '')))
      .map((row) => canonicalize(row, name)),
  ]);
  return JSON.stringify([ordered, canonicalize(snapshot.settings ?? {}, 'settings')]);
}

/** Hashes `canonicalBackupContent`; see that function for what a fingerprint covers. */
export function computeBackupContentFingerprint(snapshot: WorkspaceSnapshot): string {
  return hashText(canonicalBackupContent(snapshot));
}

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
 * One source for the no-copy-off-device sentence. Other screens name the hub screen and the
 * button a keeper sees on arrival; the hub itself names only the button already on that screen.
 * Local snapshots stay in this browser, so the sentence says that and asks for a copy off it.
 */
function backupReminderDownloadDetail(surface: 'elsewhere' | 'hub'): string {
  return surface === 'hub'
    ? 'Local Backup Copies stay in this browser. Press Complete Backup (.ZIP) below to download a complete .ZIP backup and keep a copy off this device.'
    : 'Local Backup Copies stay in this browser. Download a complete .ZIP backup (Import/Export → Complete Backup (.ZIP)) to keep a copy off this device.';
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
  const restoreMeta = snapshot.settings.lastRestoreMeta;
  const restoreMs = restoreMeta ? new Date(restoreMeta.restoredAtIso).getTime() : NaN;
  const hasValidRestore = Boolean(
    !hasValidLastBackup && restoreMeta && !Number.isNaN(restoreMs)
  );
  const restoredFromFile = Boolean(
    hasValidRestore && (restoreMeta!.fileName || restoreMeta!.format)
  );
  const referenceMs = hasValidLastBackup ? exportMs : hasValidRestore ? restoreMs : NaN;

  const ageDays = Number.isFinite(referenceMs)
    ? Math.max(0, (nowMs - referenceMs) / (1000 * 60 * 60 * 24))
    : null;

  // The export's own settings write lands seconds after `exportedAtIso`, so only a record newer
  // than the export plus `BACKUP_EXPORT_GRACE_MS` counts as a pending change. When the backup
  // carries a content fingerprint, that wins: equal data means no banner, whatever the clock says.
  const hasChangesSinceBackup =
    Boolean(
      hasValidLastBackup &&
        (lastBackup!.contentFingerprint
          ? lastBackup!.contentFingerprint !== computeBackupContentFingerprint(snapshot)
          : recordIsNewerThanExport(latestRecordUpdatedAt, lastBackup!.exportedAtIso, nowMs))
    ) ||
    Boolean(
      hasValidRestore &&
        restoredFromFile &&
        recordIsNewerThanExport(latestRecordUpdatedAt, restoreMeta!.restoredAtIso, nowMs)
    );

  const restoreLabel = hasValidRestore
    ? restoreMeta!.fileName
      ? `Restored from ${restoreMeta!.fileName}`
      : restoreMeta!.format
      ? `Restored ${formatLocalDateTimeReadable(restoreMeta!.restoredAtIso)} (.${restoreMeta!.format.toUpperCase()})`
      : `Restored from local Backup Copy ${formatLocalDateTimeReadable(restoreMeta!.restoredAtIso)}`
    : '';

  const lastExportLabel = hasValidLastBackup
    ? `${formatLocalDateTimeReadable(lastBackup!.exportedAtIso)} (.${lastBackup!.format.toUpperCase()})`
    : hasValidRestore
    ? restoreLabel
    : 'No copy saved off this device yet';
  const lastBackupSavedLabel = hasValidLastBackup
    ? formatLocalDateTimeReadable(lastBackup!.exportedAtIso)
    : '';
  const lastExportRelative = hasValidLastBackup
    ? formatRelativeBackupAge(lastBackup!.exportedAtIso, nowMs)
    : hasValidRestore
    ? formatRelativeBackupAge(restoreMeta!.restoredAtIso, nowMs)
    : '';

  let level: BackupHealthLevel = 'up_to_date';
  let headline = 'Workspace data backed up externally';
  let detail = hasValidLastBackup
    ? `Your latest workspace edits are covered by your backup from ${lastBackupSavedLabel}.`
    : 'No copy saved off this device yet.';
  let detailOnHub = detail;

  if (hasValidRestore) {
    if (!restoredFromFile) {
      level = 'never_backed_up';
      headline = 'Restored from a local Backup Copy';
      detail = `No copy saved off this device yet. ${backupReminderDownloadDetail('elsewhere')}`;
      detailOnHub = `No copy saved off this device yet. ${backupReminderDownloadDetail('hub')}`;
    } else if (hasChangesSinceBackup && ageDays !== null && ageDays >= overdueDaysThreshold) {
      level = 'overdue';
      const wholeDays = Math.floor(ageDays);
      headline = `Backup is ${wholeDays} day${wholeDays === 1 ? '' : 's'} old with new edits`;
      detail = `Your backup was restored ${wholeDays} day${wholeDays === 1 ? '' : 's'} ago, and records were updated ${latestChangeLabel}.`;
    } else if (hasChangesSinceBackup) {
      level = 'changes_pending';
      headline = 'New changes since your last backup';
      detail = `Records updated ${latestChangeLabel} after your restore.`;
    } else if (ageDays !== null && ageDays >= overdueDaysThreshold) {
      level = 'overdue';
      const wholeDays = Math.floor(ageDays);
      headline = `Restored backup is ${wholeDays} day${wholeDays === 1 ? '' : 's'} old`;
      detail = 'Download a fresh .ZIP backup periodically for extra peace of mind.';
    } else {
      level = 'up_to_date';
      headline = 'Backup restored';
      detail = `Your workspace matches the backup restored ${formatLocalDateTimeReadable(restoreMeta!.restoredAtIso)}.`;
    }
  } else if (!hasValidLastBackup) {
    level = 'never_backed_up';
    headline = 'No copy saved off this device yet';
    detail = backupReminderDownloadDetail('elsewhere');
    detailOnHub = backupReminderDownloadDetail('hub');
  } else if (hasChangesSinceBackup && ageDays !== null && ageDays >= overdueDaysThreshold) {
    level = 'overdue';
    const wholeDays = Math.floor(ageDays);
    headline = `Backup is ${wholeDays} day${wholeDays === 1 ? '' : 's'} old with new edits`;
    detail = `Your last backup was saved ${lastBackupSavedLabel}. Records were updated ${latestChangeLabel}.`;
  } else if (hasChangesSinceBackup) {
    level = 'changes_pending';
    headline = 'New changes since your last backup';
    detail = `Your last backup was saved ${lastBackupSavedLabel}. Records were updated ${latestChangeLabel}.`;
  } else if (ageDays !== null && ageDays >= overdueDaysThreshold) {
    level = 'overdue';
    const wholeDays = Math.floor(ageDays);
    headline = `Last backup was ${wholeDays} day${wholeDays === 1 ? '' : 's'} ago`;
    detail = 'Download a fresh .ZIP backup periodically for extra peace of mind.';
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
    detailOnHub,
    lastExportLabel,
    lastExportRelative,
    latestChangeLabel,
  };
}
