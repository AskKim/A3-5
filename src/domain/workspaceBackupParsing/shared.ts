/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Shared helpers for the workspace backup readers.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Shared helpers and stamp/meta readers moved verbatim out of `src/domain/workspaceBackupParsing.ts` (R10(a)); submodules import from here, never from the barrel.
 */
import { WorkspaceSettings, YMD_DATE, generateUuid } from '../models';
import { isSafeRecordKey, sanitizeSingleLineText } from '../inputSanitization';

/** Read-only legacy backup field names; restore maps them to current fields and never writes them back. */
export const LEGACY_BACKUP_WORKSPACE_FIELD = 'barnName';
export const LEGACY_BACKUP_OFFLOADED_KEY_FIELD = ['offloaded', 'ArchiveKey'].join('');

const BACKUP_CONSUMED_ALIASES = new Set(
  'warrenName earTag birthDateMillis bredDateMillis expectedDueDateMillis actualKindleDateMillis dueDateMillis dateMillis eventDateMillis entryDeadlineMillis'.split(
    ' '
  )
);
const UNSAFE_BACKUP_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
/** Known fields the parsers omit when the raw value is not usable; never treat them as future fields. */
const BACKUP_OPTIONAL_FIELD =
  /^(?:_rev|animalId|bodyConditionScale|breedingId|contentFingerprint|dailyRationNote|dressOutPercent|feed(?:LotName|LowThreshold|StockRemaining|StockUnit)|fileName|format|lastMaintenanceDateIso|ledgerEntryId|linked(?:Animal|Breeding|FeedBatch|Project)Id|maintenance(?:IntervalDays|TaskLabel)|maxBudgetCents|meatValueCents|ocr(?:Confidence|ManualOverride|RawText)|peltValueCents|pickOrder|preferredBreedingId|processingCostCents|recall(?:Flagged|Note)|(?:tag|receipt)Photo(?:Bytes|BytesReclaimed|CapturedDateIso|DataUrl|MimeType|PurgedAtIso|ThumbnailDataUrl)|startDateIso|unitType|waitlistEntryId)$/;

/** Copies raw fields this reader does not know onto the parsed record, so newer-build fields survive. */
export function keepUnknownRawFields<T extends object>(record: T, raw: Record<string, unknown>): T {
  for (const key of Object.keys(raw)) {
    if (
      key in record ||
      BACKUP_OPTIONAL_FIELD.test(key) ||
      BACKUP_CONSUMED_ALIASES.has(key) ||
      UNSAFE_BACKUP_KEYS.has(key) ||
      raw[key] === undefined
    ) {
      continue;
    }
    (record as Record<string, unknown>)[key] = raw[key];
  }
  return record;
}

export const isObj = (v: unknown): v is Record<string, unknown> =>
    Boolean(v) && typeof v === 'object' && !Array.isArray(v);
export const backupFiniteNum = (v: unknown, fb = 0): number => {
    const n = Number(v);
    return Number.isFinite(n) ? n : fb;
  };
export const backupFiniteNonNeg = (v: unknown, fb = 0): number => {
    const n = Number(v);
    return Number.isFinite(n) && n >= 0 ? n : fb;
  };
export const safeId = (v: unknown): string => {
    if (typeof v !== 'string') return generateUuid();
    const clean = sanitizeSingleLineText(v, 140);
    return clean && isSafeRecordKey(clean) ? clean : generateUuid();
  };

/**
 * A `YYYY-MM-DD` date that really exists. `0000-00-00` and month 13 pass the shape test but not
 * this one, and an impossible date must not land as if the keeper had typed it.
 */
export const validIsoDateOrBlank = (v: unknown): string => {
  if (typeof v !== 'string') return '';
  const text = v.trim();
  if (!YMD_DATE.test(text)) return '';
  const [year, month, day] = text.split('-').map((part) => Number(part));
  if (year < 1800) return '';
  const probe = new Date(Date.UTC(year, month - 1, day));
  return probe.getUTCFullYear() === year &&
    probe.getUTCMonth() === month - 1 &&
    probe.getUTCDate() === day
    ? text
    : '';
};

/**
 * A row with no stamp of its own is dated by the file's export time, never by "now". Stamping an
 * old file with the current clock made it beat a newer local row in the merge, which silently
 * replaced the keeper's later edit with an older one.
 */
export const stampOrFileStamp = (v: unknown, fileStamp: string): string =>
  typeof v === 'string' && v.trim() ? v.trim() : fileStamp;

/** Reads a backup format tag only when it is one the app writes. */
export const readBackupFormat = (v: unknown): 'zip' | 'sqlite' | 'json' | undefined =>
  v === 'zip' || v === 'sqlite' || v === 'json' ? v : undefined;

/** Validates `lastBackupMeta` from a backup file; an invalid shape is ignored, not invented. */
export const readLastBackupMeta = (v: unknown): WorkspaceSettings['lastBackupMeta'] => {
  if (!isObj(v)) return undefined;
  const exportedAtIso =
    typeof v.exportedAtIso === 'string' ? sanitizeSingleLineText(v.exportedAtIso, 64) : '';
  const format = readBackupFormat(v.format);
  if (!exportedAtIso || !format) return undefined;
  const fileName = typeof v.fileName === 'string' ? sanitizeSingleLineText(v.fileName, 260) : '';
  const contentFingerprint =
    typeof v.contentFingerprint === 'string'
      ? sanitizeSingleLineText(v.contentFingerprint, 128)
      : '';
  return {
    exportedAtIso,
    format,
    ...(fileName ? { fileName } : {}),
    ...(contentFingerprint ? { contentFingerprint } : {}),
  };
};

/** Validates `lastRestoreMeta` from a backup file; optional keys stay absent when unknown. */
export const readLastRestoreMeta = (v: unknown): WorkspaceSettings['lastRestoreMeta'] => {
  if (!isObj(v)) return undefined;
  const restoredAtIso =
    typeof v.restoredAtIso === 'string' ? sanitizeSingleLineText(v.restoredAtIso, 64) : '';
  if (!restoredAtIso) return undefined;
  const fileName = typeof v.fileName === 'string' ? sanitizeSingleLineText(v.fileName, 260) : '';
  const format = readBackupFormat(v.format);
  return {
    restoredAtIso,
    ...(fileName ? { fileName } : {}),
    ...(format ? { format } : {}),
  };
};
