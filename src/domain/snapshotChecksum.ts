/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Fingerprints a snapshot so a restore can prove it brought back exactly what was saved.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Structural checksum for a workspace snapshot — the checksum half of restore verification.
 *
 * Row counts catch a restore that dropped or duplicated records, but not one that landed the right
 * number of rows with the wrong values. This hasher canonicalises the snapshot (sorted keys, sorted
 * collections, volatile payloads removed) so the snapshot the adapter actually committed can be
 * compared with the one that was loaded from the backup file.
 *
 * Volatile keys are excluded on purpose: a committed read uses `lightweightPhotos`, so the same photo
 * arrives with a `thumbnailDataUrl` instead of a `dataUrl`. Those bytes are payload, not identity, and
 * hashing them would report a false mismatch on every successful restore.
 *
 * Settings are normalized to the shape the adapter reads back for the same reason. A backup loaded
 * from a file or the rolling vault carries the settings object of the build that wrote it, and a
 * writer column default (`currencyCode: 'USD'`, `feedTagPurgeWindowDays: 60`, `weatherForecast: {…}`)
 * is absent there but present in the committed read. Hashing both as-is rejects a perfectly good
 * restore of any backup older than the current settings shape, so both sides go through
 * `settingsAsStorageReadsThem()` first.
 */
import { sha256HexPure } from '@engine/primitives/crypto';
import { normalizeCalendarImportSettings } from './calendarImportSettings';
import { sanitizeSpeciesMemo } from './speciesMemo';
import {
  normalizeCalendarSyncSettings,
  normalizeBreedScheduleOverrides,
  normalizeCrossbreedSettings,
  normalizeCurrencyCode,
  normalizeEarNumberUniqueness,
  normalizeFeedPurgeWindowDays,
  normalizeTargetWeightCurve,
  normalizeWeatherForecastSettings,
  normalizeWeightUnit,
  type SpeciesProfile,
  type WorkspaceSettings,
  type WorkspaceSnapshot,
} from './models';

/**
 * The settings object as `upsertSettingsRow` + `mapSettingsRow` hand it back.
 *
 * Every entry mirrors a default the writer stores or the mapper fills, so an absent field on one side
 * and that default on the other hash the same. Idempotent, and it only ever fills absent values — a
 * value the payload states is kept, so a restore that lands different settings still fails the check.
 */
function settingsAsStorageReadsThem(settings: WorkspaceSettings): WorkspaceSettings {
  const s = settings as Partial<WorkspaceSettings>;
  return {
    ...settings,
    id: s.id || 'workspace_settings',
    preferredUnit: normalizeWeightUnit(s.preferredUnit, 'lbs_oz'),
    currencyCode: normalizeCurrencyCode(s.currencyCode, 'USD'),
    defaultSpecies: s.defaultSpecies || 'Rabbit',
    pinnedLandingSpecies: s.pinnedLandingSpecies ?? '',
    defaultGenerations:
      s.defaultGenerations === 4 || s.defaultGenerations === 5 || s.defaultGenerations === 6
        ? s.defaultGenerations
        : 3,
    pedigreePreviewGenerations:
      s.pedigreePreviewGenerations === 3 ||
      s.pedigreePreviewGenerations === 4 ||
      s.pedigreePreviewGenerations === 5 ||
      s.pedigreePreviewGenerations === 6 ||
      s.pedigreePreviewGenerations === 7 ||
      s.pedigreePreviewGenerations === 8
        ? s.pedigreePreviewGenerations
        : undefined,
    themeMode: s.themeMode === 'dark' ? 'dark' : 'light',
    customColors: s.customColors ?? {},
    imageOptimizationPreset:
      s.imageOptimizationPreset === 'compact' || s.imageOptimizationPreset === 'high_detail'
        ? s.imageOptimizationPreset
        : 'balanced',
    workspaceNameOnboarded: Boolean(s.workspaceNameOnboarded),
    ignoredTaskIds: s.ignoredTaskIds ?? [],
    dismissedTaskGroupKeys: s.dismissedTaskGroupKeys ?? {},
    dismissedMemoAlertSignatures: s.dismissedMemoAlertSignatures ?? {},
    allSpeciesMemoText: sanitizeSpeciesMemo(s.allSpeciesMemoText ?? ''),
    allSpeciesMemoUpdatedAt: s.allSpeciesMemoUpdatedAt ?? undefined,
    speciesHubBlockOrder: s.speciesHubBlockOrder ?? {},
    speciesHerdView: s.speciesHerdView ?? {},
    includePhotoOnPedigree: Boolean(s.includePhotoOnPedigree),
    calendarSync: normalizeCalendarSyncSettings(s.calendarSync),
    calendarImport: s.calendarImport ? normalizeCalendarImportSettings(s.calendarImport) : undefined,
    weatherForecast: normalizeWeatherForecastSettings(s.weatherForecast),
    autoOffloadRetiredToOpfs: Boolean(s.autoOffloadRetiredToOpfs),
    feedTagPurgeWindowDays: normalizeFeedPurgeWindowDays(s.feedTagPurgeWindowDays, 60),
    enableJudgeNotebook: Boolean(s.enableJudgeNotebook),
    // The settings adapter reads a missing value back as `true`, so an older settings object must
    // hash the same way or every restore of an older backup fails its checksum.
    showShowBreederTerms:
      typeof s.showShowBreederTerms === 'boolean' ? s.showShowBreederTerms : true,
  };
}

/** Payload-only fields: present in one read and absent in the other, never part of the record. */
const VOLATILE_KEYS = new Set([
  'dataUrl',
  'thumbnailDataUrl',
  'tagPhotoDataUrl',
  'receiptPhotoDataUrl',
  'checksumSha256',
]);

function canonicalize(value: unknown): unknown {
  if (Array.isArray(value)) {
    const items = value.map(canonicalize);
    const allRowsHaveIds =
      items.length > 0 &&
      items.every(
        (item) => typeof item === 'object' && item !== null && 'id' in (item as Record<string, unknown>)
      );
    if (!allRowsHaveIds) return items;
    // Code-unit order, never localeCompare: the same snapshot must hash the same on every
    // device, and duplicate ids tie-break on their canonical row so input order cannot matter.
    return [...items].sort((a, b) => {
      const aId = String((a as { id: unknown }).id);
      const bId = String((b as { id: unknown }).id);
      if (aId !== bId) return aId < bId ? -1 : 1;
      const aJson = JSON.stringify(a);
      const bJson = JSON.stringify(b);
      return aJson < bJson ? -1 : aJson > bJson ? 1 : 0;
    });
  }
  if (value && typeof value === 'object') {
    const source = value as Record<string, unknown>;
    const out: Record<string, unknown> = {};
    for (const key of Object.keys(source).sort()) {
      if (VOLATILE_KEYS.has(key)) continue;
      const item = canonicalize(source[key]);
      // A row written by an older build can leave a field out, and the committed read fills its
      // writer default (`false`, `''`, `[]`, `{}`). A missing value and its blank default mean the
      // same thing, so both are dropped. A stated value is always kept, so a restore that lands a
      // different value still changes the hash.
      if (isBlank(item)) continue;
      out[key] = item;
    }
    return out;
  }
  return value;
}

/**
 * A species profile as `upsertSpeciesRow` + `mapSpeciesRow` hand it back.
 *
 * A profile loaded from an OPFS vault or a backup file can lack the fields the writer stores with a
 * default (`defaultAnimalPrefix`, `breedOverrides`, `targetWeightCurve`, `crossbreed`,
 * `earNumberUniqueness`), while the committed read always carries them. Hashing both as-is rejected
 * every vault restore with "Restore checksum verification failed", so both sides go through this
 * before hashing. It only fills absent values, so a restore that lands a different value still fails.
 */
function speciesProfilesAsStorageReadsThem(
  profiles: readonly SpeciesProfile[] | undefined
): SpeciesProfile[] {
  return (profiles ?? []).map((profile) => ({
    ...profile,
    defaultAnimalPrefix: String(profile.defaultAnimalPrefix ?? ''),
    breedOverrides: normalizeBreedScheduleOverrides(
      Array.isArray(profile.breedOverrides) ? profile.breedOverrides : []
    ),
    targetWeightCurve: normalizeTargetWeightCurve(
      Array.isArray(profile.targetWeightCurve) ? profile.targetWeightCurve : []
    ),
    crossbreed: normalizeCrossbreedSettings(profile.crossbreed),
    earNumberUniqueness: normalizeEarNumberUniqueness(profile.earNumberUniqueness),
    recordStillbornOffspring: profile.recordStillbornOffspring === true,
  }));
}

/** Blank as a writer default can supply it: absent, empty, false or zero. */
function isBlank(value: unknown): boolean {
  if (value === undefined || value === null || value === '' || value === false || value === 0) {
    return true;
  }
  if (Array.isArray(value)) return value.length === 0;
  if (typeof value === 'object') return Object.keys(value as Record<string, unknown>).length === 0;
  return false;
}

/**
 * True when every value `loaded` states survives into `committed`.
 *
 * Row counts alone miss a restore that lands the right number of rows with the wrong values, but a
 * plain equality check rejects a good restore: `upsertSettingsRow` / `upsert*Row` store a default
 * for every column the file left out, and `readSnapshotFromDatabase` fills it back (`ownershipType:
 * 'Owned'`, `askingPriceCents: 0`, `litterWeightMilestones: []`). Those defaults are not data the
 * backup carried. So this walks the loaded snapshot and requires each stated value to match the
 * committed read; extra committed fields are ignored, and a blank on either side matches a blank.
 */
export function snapshotStatedValuesSurvived(
  loaded: WorkspaceSnapshot,
  committed: WorkspaceSnapshot | null | undefined
): boolean {
  if (!committed) return false;
  const stated = loaded as unknown as Record<string, unknown>;
  const agree = (a: unknown, b: unknown): boolean => {
    // Unstated in the file matches any writer default in the read. A stated blank is data:
    // 0 is not false and '' is not 0, so stated blanks must match exactly.
    if (a === undefined || a === null) return true;
    if ((b === undefined || b === null) && isBlank(a)) return true;
    if (isBlank(a) || isBlank(b)) {
      if (Array.isArray(a) && Array.isArray(b)) return a.length === 0 && b.length === 0;
      if (a && typeof a === 'object' && b && typeof b === 'object') {
        return Object.keys(a).length === 0 && Object.keys(b).length === 0;
      }
      return a === b;
    }
    if (Array.isArray(a) && Array.isArray(b)) {
      if (a.length !== b.length) return false;
      const byId = new Map<string, unknown[]>();
      for (const row of b as Array<{ id?: unknown }>) {
        if (row?.id === undefined) continue;
        const key = String(row.id);
        byId.set(key, [...(byId.get(key) ?? []), row]);
      }
      const statedRows = a as Array<{ id?: unknown }>;
      if (statedRows.every((row) => row?.id !== undefined)) {
        // Duplicate ids: each stated row must claim a distinct committed row that agrees,
        // so a restore that duplicated one row over another cannot pass.
        const claimed = new Set<unknown>();
        return statedRows.every((row) => {
          const match = (byId.get(String(row.id)) ?? []).find(
            (candidate) => !claimed.has(candidate) && agree(row, candidate)
          );
          if (!match) return false;
          claimed.add(match);
          return true;
        });
      }
      return a.every((row, index) => agree(row, (b as unknown[])[index]));
    }
    if (a && typeof a === 'object' && b && typeof b === 'object') {
      return Object.keys(a as object).every(
        (key) =>
          // Photo bytes are payload, not identity: a file and the committed read hold the same
          // photo under different keys (`dataUrl` vs `thumbnailDataUrl`) or with the bytes left
          // out. Comparing them rejected every vault restore that carried a photo.
          VOLATILE_KEYS.has(key) ||
          agree((a as Record<string, unknown>)[key], (b as Record<string, unknown>)[key])
      );
    }
    return a === b;
  };
  const right = committed as unknown as Record<string, unknown>;
  return Object.keys(stated).every((key) => agree(stated[key], right[key]));
}

/**
 * Stable SHA-256 over the snapshot's records. Two snapshots with the same ids, revisions and field
 * values hash the same regardless of collection or key order and of photo payload differences.
 */
export function computeSnapshotChecksum(snapshot: WorkspaceSnapshot): string {
  const settings: Record<string, unknown> = { ...settingsAsStorageReadsThem(snapshot.settings) };
  // Restores deliberately strip these; the committed read can carry them back.
  delete settings.lastBackupMeta;
  delete settings.backupReminderSnoozedUntilMs;
  return sha256HexPure(
    JSON.stringify(
      canonicalize({
        ...snapshot,
        settings,
        speciesProfiles: speciesProfilesAsStorageReadsThem(snapshot.speciesProfiles),
      })
    )
  );
}
