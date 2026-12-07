/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Merges changes from several devices without losing any, and produces the export formats.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Multi-Device Conflict-Free Merge Engine & Open Export Serializers
 * (.json, .csv, Evans .HTM Pedigrees, Thermal Labels, and PDF-Ready Snapshots).
 *
 * CROSS-PLATFORM MIGRATION GUARDRAIL:
 * 100% pure TypeScript string/JSON/HTML builders with zero browser DOM (`window`, `document`)
 * calls so the exact same serializers run in React Native / Expo (`expo-file-system` / `expo-print`).
 */

import { formatCompactCarrierDisclosure } from './carrierGenetics';

import { formatGenotypeArray } from './geneticsEngine';
import {
  Animal,
  AnimalPhoto,
  BACKUP_ENVELOPE_FORMAT_VERSION,
  WorkspaceSnapshot,
  WorkspaceSettings,
  CareLog,
  CURRENT_BACKUP_SCHEMA_VERSION,
  formatPedigreeWeight,
  formatReadableDate,
  formatSexForSpecies,
  isAnimalArchived,
  isSameSpecies,
  normalizeBreedScheduleOverrides,
  normalizePedigreeGenerationDepth,
  normalizeTargetWeightCurve,
  nowEpochMs,
  nowIsoUtc,
  PedigreeGenerationDepth,
  resolveSpeciesProfile,
  resolveSpeciesWeightUnit,
  ShowEvent,
  SpeciesProfile,
  todayDateIso,
  WoolHarvest,
} from './models';



import {
  AnimalWoolSummary,
  buildWoolHarvestSummaryByAnimalId,
  formatWoolWeightSummary,
  IAGARB_JUDGING_POSITIONS,
  IAGARB_MIN_90_DAY_WOOL_GRAMS,
  IAGARB_REGISTRATION_MIN_POINTS,
  summarizeAnimalWoolHarvests,
} from './woolFiber';
import {
  buildPedigreeSlots,
  buildSpeciesHerdMap,
  calculateAnimalCoi,
  PedigreeSlot,
} from './pedigreeCalculator';
import {
  PedigreeBorderStyleId,
  PedigreeColorPresetId,
  PedigreeLayoutPresetId,
  resolvePedigreePrintTheme,
} from './pedigreePrintStyles';
import { computeAnimalShowSummary } from './showResults';
import { sanitizeSpeciesMemo } from './speciesMemo';
import {
  escapeSafeHtml,
  sanitizeSafeRasterImageDataUrl,
  slugifySegment,
} from './inputSanitization';
import { renderHtmlDocument } from '@engine/render/htmlDocument';

/**
 * Deterministic UUID + ISO-8601 `updatedAt` record merge helper.
 * When two devices edit records offline (e.g. via Google Drive, OneDrive, or SyncThing),
 * unique UUID records union cleanly and matching UUIDs keep whichever copy has the newer `updatedAt`.
 */
function mergeByIdAndTimestamp<T extends { id: string; updatedAt: string }>(
  localList: T[],
  incomingList: T[]
): { merged: T[]; added: number; updated: number } {
  const map = new Map<string, T>();
  for (const item of localList) {
    map.set(item.id, item);
  }

  let added = 0;
  let updated = 0;

  for (const inc of incomingList) {
    if (!inc.id) continue;
    const existing = map.get(inc.id);
    if (!existing) {
      map.set(inc.id, inc);
      added++;
    } else if ((inc.updatedAt || '') > (existing.updatedAt || '')) {
      map.set(inc.id, inc);
      updated++;
    }
  }

  return { merged: Array.from(map.values()), added, updated };
}

function mergeAnimalPhotosWithBlobPreservation(
  localPhotos: AnimalPhoto[],
  incomingPhotos: AnimalPhoto[]
): { merged: AnimalPhoto[]; added: number; updated: number } {
  const map = new Map<string, AnimalPhoto>();
  for (const item of localPhotos) {
    map.set(item.id, item);
  }

  let added = 0;
  let updated = 0;

  for (const inc of incomingPhotos) {
    if (!inc.id) continue;
    const existing = map.get(inc.id);
    if (!existing) {
      map.set(inc.id, inc);
      added++;
      continue;
    }
    const existingHasBlob = Boolean(existing.dataUrl || existing.thumbnailDataUrl);
    const incHasBlob = Boolean(inc.dataUrl || inc.thumbnailDataUrl);
    const incIsNewer = (inc.updatedAt || '') > (existing.updatedAt || '');

    if (!existingHasBlob && incHasBlob) {
      map.set(inc.id, {
        ...(incIsNewer ? inc : existing),
        dataUrl: inc.dataUrl,
        thumbnailDataUrl: inc.thumbnailDataUrl,
        mimeType: inc.mimeType || existing.mimeType,
        width: inc.width || existing.width,
        height: inc.height || existing.height,
        originalBytes: inc.originalBytes || existing.originalBytes,
        storedBytes: inc.storedBytes || existing.storedBytes,
      });
      updated++;
    } else if (incIsNewer) {
      map.set(
        inc.id,
        !incHasBlob && existingHasBlob
          ? {
              ...inc,
              dataUrl: existing.dataUrl,
              thumbnailDataUrl: existing.thumbnailDataUrl,
            }
          : inc
      );
      updated++;
    }
  }

  return { merged: Array.from(map.values()), added, updated };
}

/** Counts of rows added, updated and skipped by a snapshot merge. */
interface SyncMergeReport {
  snapshot: WorkspaceSnapshot;
  animalsAdded: number;
  animalsUpdated: number;
  photosMerged: number;
  breedingsMerged: number;
  tasksMerged: number;
}

/**
 * Merges an incoming `WorkspaceSnapshot` (from a shared cloud folder or peer device)
 * into the local snapshot using deterministic UUID + ISO-8601 `updatedAt` resolution.
 */
export function mergeWorkspaceSnapshots(
  local: WorkspaceSnapshot,
  incoming: WorkspaceSnapshot
): SyncMergeReport {
  const settings =
    (incoming.settings?.updatedAt || '') > (local.settings?.updatedAt || '')
      ? incoming.settings
      : local.settings;

  // Merge species profiles by case-insensitive species name first, then ID,
  // while preserving whichever side has the newest memo pad edit.
  const speciesByName = new Map<string, SpeciesProfile>();
  for (const sp of local.speciesProfiles) {
    speciesByName.set(sp.name.trim().toLowerCase(), {
      ...sp,
      memoText: sanitizeSpeciesMemo(sp.memoText),
      memoUpdatedAt: typeof sp.memoUpdatedAt === 'string' ? sp.memoUpdatedAt : '',
      breedOverrides: normalizeBreedScheduleOverrides(sp.breedOverrides),
      targetWeightCurve: normalizeTargetWeightCurve(sp.targetWeightCurve),
    });
  }
  for (const incSp of incoming.speciesProfiles) {
    const key = incSp.name.trim().toLowerCase();
    const prev = speciesByName.get(key);
    const cleanIncText = sanitizeSpeciesMemo(incSp.memoText);
    const cleanIncMemoTs = typeof incSp.memoUpdatedAt === 'string' ? incSp.memoUpdatedAt : '';
    const cleanIncOverrides = normalizeBreedScheduleOverrides(incSp.breedOverrides);
    const cleanIncTargetCurve = normalizeTargetWeightCurve(incSp.targetWeightCurve);

    if (!prev) {
      speciesByName.set(key, {
        ...incSp,
        memoText: cleanIncText,
        memoUpdatedAt: cleanIncMemoTs,
        breedOverrides: cleanIncOverrides,
        targetWeightCurve: cleanIncTargetCurve,
      });
      continue;
    }

    const prevText = sanitizeSpeciesMemo(prev.memoText);
    const prevMemoTs = typeof prev.memoUpdatedAt === 'string' ? prev.memoUpdatedAt : '';
    const pickIncomingMemo =
      (cleanIncMemoTs && (!prevMemoTs || cleanIncMemoTs > prevMemoTs)) ||
      (!prevMemoTs && !cleanIncMemoTs && !prevText && Boolean(cleanIncText));

    const winnerMemo = pickIncomingMemo
      ? { memoText: cleanIncText, memoUpdatedAt: cleanIncMemoTs }
      : { memoText: prevText, memoUpdatedAt: prevMemoTs };

    if ((incSp.updatedAt || '') > (prev.updatedAt || '')) {
      speciesByName.set(key, {
        ...incSp,
        id: prev.id,
        ...winnerMemo,
        breedOverrides: cleanIncOverrides,
        targetWeightCurve:
          cleanIncTargetCurve.length > 0
            ? cleanIncTargetCurve
            : normalizeTargetWeightCurve(prev.targetWeightCurve),
      });
    } else {
      speciesByName.set(key, {
        ...prev,
        ...winnerMemo,
        targetWeightCurve:
          normalizeTargetWeightCurve(prev.targetWeightCurve).length > 0
            ? normalizeTargetWeightCurve(prev.targetWeightCurve)
            : cleanIncTargetCurve,
      });
    }
  }

  const animalsRes = mergeByIdAndTimestamp(local.animals, incoming.animals);
  const animalPhotosRes = mergeAnimalPhotosWithBlobPreservation(
    local.animalPhotos ?? [],
    incoming.animalPhotos ?? []
  );
  const cagesRes = mergeByIdAndTimestamp(local.cages, incoming.cages);
  const breedingsRes = mergeByIdAndTimestamp(local.breedings, incoming.breedings);
  const tasksRes = mergeByIdAndTimestamp(local.tasks, incoming.tasks);
  const careLogsRes = mergeByIdAndTimestamp(local.careLogs, incoming.careLogs);
  const showsRes = mergeByIdAndTimestamp(local.shows, incoming.shows);
  const feedBatchesRes = mergeByIdAndTimestamp(
    local.feedBatches ?? [],
    incoming.feedBatches ?? []
  );
  const feedAllocationsRes = mergeByIdAndTimestamp(
    local.feedAllocations ?? [],
    incoming.feedAllocations ?? []
  );
  const ledgerEntriesRes = mergeByIdAndTimestamp(
    local.ledgerEntries ?? [],
    incoming.ledgerEntries ?? []
  );
  const processingLogsRes = mergeByIdAndTimestamp(
    local.processingLogs ?? [],
    incoming.processingLogs ?? []
  );
  const youthBooksRes = mergeByIdAndTimestamp(
    local.youthProjectBooks ?? [],
    incoming.youthProjectBooks ?? []
  );
  const clientContactsRes = mergeByIdAndTimestamp(
    local.clientContacts ?? [],
    incoming.clientContacts ?? []
  );
  const waitlistEntriesRes = mergeByIdAndTimestamp(
    local.waitlistEntries ?? [],
    incoming.waitlistEntries ?? []
  );
  const animalReservationsRes = mergeByIdAndTimestamp(
    local.animalReservations ?? [],
    incoming.animalReservations ?? []
  );
  const woolHarvestsRes = mergeByIdAndTimestamp(
    local.woolHarvests ?? [],
    incoming.woolHarvests ?? []
  );
  const mileageLogsRes = mergeByIdAndTimestamp(
    local.mileageLogs ?? [],
    incoming.mileageLogs ?? []
  );
  const journalEntriesRes = mergeByIdAndTimestamp(
    local.journalEntries ?? [],
    incoming.journalEntries ?? []
  );
  const judgeClubsRes = mergeByIdAndTimestamp(
    local.judgeClubs ?? [],
    incoming.judgeClubs ?? []
  );
  const judgeAssignmentsRes = mergeByIdAndTimestamp(
    local.judgeAssignments ?? [],
    incoming.judgeAssignments ?? []
  );
  const judgeExpensesRes = mergeByIdAndTimestamp(
    local.judgeExpenses ?? [],
    incoming.judgeExpenses ?? []
  );

  const sortedSpecies = Array.from(speciesByName.values())
    .sort((a, b) => (a.sortOrder ?? 9999) - (b.sortOrder ?? 9999) || a.name.localeCompare(b.name))
    .map((sp, idx) => ({ ...sp, sortOrder: idx }));

  return {
    snapshot: {
      settings,
      speciesProfiles: sortedSpecies,
      animals: animalsRes.merged,
      animalPhotos: animalPhotosRes.merged,
      cages: cagesRes.merged,
      breedings: breedingsRes.merged,
      tasks: tasksRes.merged,
      careLogs: careLogsRes.merged,
      shows: showsRes.merged,
      feedBatches: feedBatchesRes.merged,
      feedAllocations: feedAllocationsRes.merged,
      ledgerEntries: ledgerEntriesRes.merged,
      processingLogs: processingLogsRes.merged,
      youthProjectBooks: youthBooksRes.merged,
      clientContacts: clientContactsRes.merged,
      waitlistEntries: waitlistEntriesRes.merged,
      animalReservations: animalReservationsRes.merged,
      woolHarvests: woolHarvestsRes.merged,
      mileageLogs: mileageLogsRes.merged,
      journalEntries: journalEntriesRes.merged,
      judgeClubs: judgeClubsRes.merged,
      judgeAssignments: judgeAssignmentsRes.merged,
      judgeExpenses: judgeExpensesRes.merged,
    },
    animalsAdded: animalsRes.added,
    animalsUpdated: animalsRes.updated,
    photosMerged: animalPhotosRes.added + animalPhotosRes.updated,
    breedingsMerged: breedingsRes.added + breedingsRes.updated,
    tasksMerged: tasksRes.added + tasksRes.updated,
  };
}

/** Why a per-species backup is being written. */
export type SpeciesBackupReason =
  | 'manual'
  | 'pre-remove-species'
  | 'pre-remove-non-testing'
  | 'pre-delete-all';

/**
 * Builds clean, human-readable filenames for external backups and exports.
 * Default `"My Workspace"` normalizes to `"pedigree"` so downloads look tidy.
 */
export function buildCleanBackupFileName(
  workspaceName: string | undefined,
  format: 'json' | 'sqlite' | 'csv',
  dateSlug?: string
): string {
  const trimmed = (workspaceName || '').trim();
  const isDefault = !trimmed || trimmed.toLowerCase() === 'my workspace';
  const prefix = isDefault ? 'pedigree' : slugifySegment(trimmed, 'pedigree');
  const stamp = dateSlug || todayDateIso();
  if (format === 'sqlite') {
    return `${prefix}-${stamp}.sqlite`;
  }
  if (format === 'csv') {
    return `${prefix}-export-${stamp}.csv`;
  }
  return `${prefix}-backup-${stamp}.json`;
}

/**
 * Builds a collision-free timestamped safety backup filename for targeted species operations.
 */
export function buildSpeciesSafetyBackupFileName(
  workspaceName: string | undefined,
  speciesName: string,
  reason: SpeciesBackupReason = 'manual',
  timestampSlug?: string
): string {
  const trimmed = (workspaceName || '').trim();
  const isDefault = !trimmed || trimmed.toLowerCase() === 'my workspace';
  const prefix = isDefault ? 'pedigree' : slugifySegment(trimmed, 'pedigree');
  const spSlug = slugifySegment(speciesName, 'species');
  const reasonSlug =
    reason === 'pre-remove-non-testing'
      ? 'pre-clear-non-testing'
      : reason === 'pre-remove-species'
      ? 'pre-remove-species'
      : reason === 'pre-delete-all'
      ? 'pre-delete-all'
      : 'backup';
  const stamp = timestampSlug || formatTimestampedBackupSlug();
  return `${prefix}-${spSlug}-${reasonSlug}-${stamp}.json`;
}

/**
 * Builds a collision-free timestamped Species `.ZIP` backup filename (JSON + Photos + Printable Binder `.HTM`).
 */
export function buildSpeciesZipBackupFileName(
  workspaceName: string | undefined,
  speciesName: string,
  reason: SpeciesBackupReason = 'manual',
  timestampSlug?: string
): string {
  return buildSpeciesSafetyBackupFileName(workspaceName, speciesName, reason, timestampSlug).replace(
    /\.json$/i,
    '.zip'
  );
}

const JSON_STREAM_CHUNK_TARGET_CHARS = 64 * 1024;

function buildWorkspaceBackupEnvelopeContext(
  snapshot: WorkspaceSnapshot,
  extraMeta?: {
    backupScope?: 'workspace' | 'species';
    backupReason?: SpeciesBackupReason;
    targetSpecies?: string;
  }
) {
  const sortedAnimals = [...snapshot.animals].sort((a, b) => {
    const spCmp = (a.species || '').localeCompare(b.species || '');
    if (spCmp !== 0) return spCmp;
    const archDiff = (isAnimalArchived(a) ? 1 : 0) - (isAnimalArchived(b) ? 1 : 0);
    if (archDiff !== 0) return archDiff;
    return (a.name || '').localeCompare(b.name || '');
  });

  const activeAnimalsCount = sortedAnimals.filter((a) => !isAnimalArchived(a)).length;
  const archivedAnimalsCount = sortedAnimals.length - activeAnimalsCount;

  const bySpeciesMap = new Map<
    string,
    { species: string; totalAnimals: number; activeAnimals: number; archivedAnimals: number }
  >();
  for (const sp of snapshot.speciesProfiles) {
    bySpeciesMap.set(sp.name.trim().toLowerCase(), {
      species: sp.name,
      totalAnimals: 0,
      activeAnimals: 0,
      archivedAnimals: 0,
    });
  }
  for (const a of sortedAnimals) {
    const key = (a.species || 'Other').trim().toLowerCase();
    const bucket = bySpeciesMap.get(key) || {
      species: a.species || 'Other',
      totalAnimals: 0,
      activeAnimals: 0,
      archivedAnimals: 0,
    };
    bucket.totalAnimals += 1;
    if (isAnimalArchived(a)) {
      bucket.archivedAnimals += 1;
    } else {
      bucket.activeAnimals += 1;
    }
    bySpeciesMap.set(key, bucket);
  }

  const exportedSpeciesProfiles: SpeciesProfile[] = snapshot.speciesProfiles.map((sp) => ({
    ...sp,
    memoText: sanitizeSpeciesMemo(sp.memoText),
    memoUpdatedAt: typeof sp.memoUpdatedAt === 'string' ? sp.memoUpdatedAt : '',
  }));

  const exportedAtIsoUtc = nowIsoUtc();
  const headerPayload = {
    format: 'pedigree-backup',
    package: 'Pedigree',
    version: BACKUP_ENVELOPE_FORMAT_VERSION,
    _schemaVersion: CURRENT_BACKUP_SCHEMA_VERSION,
    exportedAtIsoUtc,
    exportedAtLocal: new Date(exportedAtIsoUtc).toLocaleString('en-US'),
    ...(extraMeta ?? {}),
    workspaceSummary: {
      workspaceName: snapshot.settings.workspaceName,
      breederName: snapshot.settings.breederName,
      counts: {
        animals: sortedAnimals.length,
        activeAnimals: activeAnimalsCount,
        archivedAnimals: archivedAnimalsCount,
        speciesProfiles: exportedSpeciesProfiles.length,
        animalPhotos: (snapshot.animalPhotos ?? []).length,
        breedings: snapshot.breedings.length,
        tasks: snapshot.tasks.length,
        feedBatches: (snapshot.feedBatches ?? []).length,
        feedAllocations: (snapshot.feedAllocations ?? []).length,
        ledgerEntries: (snapshot.ledgerEntries ?? []).length,
        processingLogs: (snapshot.processingLogs ?? []).length,
        youthProjectBooks: (snapshot.youthProjectBooks ?? []).length,
        clientContacts: (snapshot.clientContacts ?? []).length,
        waitlistEntries: (snapshot.waitlistEntries ?? []).length,
        animalReservations: (snapshot.animalReservations ?? []).length,
        woolHarvests: (snapshot.woolHarvests ?? []).length,
        mileageLogs: (snapshot.mileageLogs ?? []).length,
        journalEntries: (snapshot.journalEntries ?? []).length,
        judgeClubs: (snapshot.judgeClubs ?? []).length,
        judgeAssignments: (snapshot.judgeAssignments ?? []).length,
        judgeExpenses: (snapshot.judgeExpenses ?? []).length,
      },
      bySpecies: Array.from(bySpeciesMap.values()),
    },
    settings: snapshot.settings,
  };

  return {
    headerPayload,
    exportedSpeciesProfiles,
    sortedAnimals,
  };
}

/**
 * Serializes the entire database into an open, human-readable JSON backup (schema v6; the legacy `version` stamp stays 5)
 * with summary metadata and deterministic sorting.
 */
export function exportWorkspaceBackupJson(
  snapshot: WorkspaceSnapshot,
  extraMeta?: {
    backupScope?: 'workspace' | 'species';
    backupReason?: SpeciesBackupReason;
    targetSpecies?: string;
  }
): string {
  const { headerPayload, exportedSpeciesProfiles, sortedAnimals } =
    buildWorkspaceBackupEnvelopeContext(snapshot, extraMeta);

  const payload = {
    ...headerPayload,
    speciesProfiles: exportedSpeciesProfiles,
    animals: sortedAnimals,
    animalPhotos: snapshot.animalPhotos ?? [],
    cages: snapshot.cages,
    breedings: snapshot.breedings,
    tasks: snapshot.tasks,
    careLogs: snapshot.careLogs,
    shows: snapshot.shows,
    feedBatches: snapshot.feedBatches ?? [],
    feedAllocations: snapshot.feedAllocations ?? [],
    ledgerEntries: snapshot.ledgerEntries ?? [],
    processingLogs: snapshot.processingLogs ?? [],
    youthProjectBooks: snapshot.youthProjectBooks ?? [],
    clientContacts: snapshot.clientContacts ?? [],
    waitlistEntries: snapshot.waitlistEntries ?? [],
    animalReservations: snapshot.animalReservations ?? [],
    woolHarvests: snapshot.woolHarvests ?? [],
    mileageLogs: snapshot.mileageLogs ?? [],
    journalEntries: snapshot.journalEntries ?? [],
    judgeClubs: snapshot.judgeClubs ?? [],
    judgeAssignments: snapshot.judgeAssignments ?? [],
    judgeExpenses: snapshot.judgeExpenses ?? [],
  };
  return JSON.stringify(payload, null, 2);
}

/**
 * Streams a full JSON v5 backup incrementally in bounded (~64 KB) string chunks so large
 * photo-inclusive backups never materialize a monolithic string in JS heap beforehand.
 */
export function* generateWorkspaceBackupJsonChunks(
  snapshot: WorkspaceSnapshot,
  extraMeta?: {
    backupScope?: 'workspace' | 'species';
    backupReason?: SpeciesBackupReason;
    targetSpecies?: string;
  },
  chunkTargetChars: number = JSON_STREAM_CHUNK_TARGET_CHARS
): Generator<string, void, unknown> {
  const targetChars = Math.max(4096, chunkTargetChars);
  const { headerPayload, exportedSpeciesProfiles, sortedAnimals } =
    buildWorkspaceBackupEnvelopeContext(snapshot, extraMeta);

  const headerJson = JSON.stringify(headerPayload, null, 2);
  let buffer = headerJson.slice(0, -1).trimEnd() + ',\n';

  const sections: ReadonlyArray<{ key: string; items: readonly unknown[] }> = [
    { key: 'speciesProfiles', items: exportedSpeciesProfiles },
    { key: 'animals', items: sortedAnimals },
    { key: 'animalPhotos', items: snapshot.animalPhotos ?? [] },
    { key: 'cages', items: snapshot.cages },
    { key: 'breedings', items: snapshot.breedings },
    { key: 'tasks', items: snapshot.tasks },
    { key: 'careLogs', items: snapshot.careLogs },
    { key: 'shows', items: snapshot.shows },
    { key: 'feedBatches', items: snapshot.feedBatches ?? [] },
    { key: 'feedAllocations', items: snapshot.feedAllocations ?? [] },
    { key: 'ledgerEntries', items: snapshot.ledgerEntries ?? [] },
    { key: 'processingLogs', items: snapshot.processingLogs ?? [] },
    { key: 'youthProjectBooks', items: snapshot.youthProjectBooks ?? [] },
    { key: 'clientContacts', items: snapshot.clientContacts ?? [] },
    { key: 'waitlistEntries', items: snapshot.waitlistEntries ?? [] },
    { key: 'animalReservations', items: snapshot.animalReservations ?? [] },
    { key: 'woolHarvests', items: snapshot.woolHarvests ?? [] },
    { key: 'mileageLogs', items: snapshot.mileageLogs ?? [] },
    { key: 'journalEntries', items: snapshot.journalEntries ?? [] },
    { key: 'judgeClubs', items: snapshot.judgeClubs ?? [] },
    { key: 'judgeAssignments', items: snapshot.judgeAssignments ?? [] },
    { key: 'judgeExpenses', items: snapshot.judgeExpenses ?? [] },
  ];

  for (let sIdx = 0; sIdx < sections.length; sIdx++) {
    const { key, items } = sections[sIdx];
    const isLastSection = sIdx === sections.length - 1;
    const sectionTrailer = isLastSection ? '\n' : ',\n';

    if (items.length === 0) {
      buffer += `  ${JSON.stringify(key)}: []${sectionTrailer}`;
      if (buffer.length >= targetChars) {
        yield buffer;
        buffer = '';
      }
      continue;
    }

    buffer += `  ${JSON.stringify(key)}: [\n`;
    for (let i = 0; i < items.length; i++) {
      const rawItem = JSON.stringify(items[i], null, 2) ?? 'null';
      const indentedItem = `    ${rawItem.replace(/\n/g, '\n    ')}`;
      buffer += indentedItem;
      buffer += i < items.length - 1 ? ',\n' : '\n';
      if (buffer.length >= targetChars) {
        yield buffer;
        buffer = '';
      }
    }
    buffer += `  ]${sectionTrailer}`;
    if (buffer.length >= targetChars) {
      yield buffer;
      buffer = '';
    }
  }

  buffer += '}';
  if (buffer.length > 0) {
    yield buffer;
  }
}

/**
 * Parses both current (`v5`) and legacy Kotlin demo (`v3`/`v4`) JSON backups into a normalized
 * `WorkspaceSnapshot`, automatically upgrading `earTag` -> `tattoo`, epoch millis -> ISO dates,
 * and `Buck`/`Doe` -> canonical biological sex + strict `species` scoping.
 */
import {
  parseWorkspaceBackupAnimals,
  parseWorkspaceBackupClientRegisters,
  parseWorkspaceBackupHeader,
  parseWorkspaceBackupHerdRecords,
  parseWorkspaceBackupOperations,
  parseWorkspaceBackupSettings,
  parseWorkspaceBackupSpeciesProfiles,
} from './workspaceBackupParsing';
export function parseWorkspaceBackupJson(
  jsonText: string,
  fallbackSettings: WorkspaceSettings
): WorkspaceSnapshot {
  return parseWorkspaceBackupJsonWithStamp(jsonText, fallbackSettings).snapshot;
}

/**
 * Parses a JSON backup and reports the schema stamp the file declared, so a screen that shows the
 * file to the user before restoring it (the pre-restore inspector, the archive reader) can report the
 * file's own schema instead of this build's.
 */
export function parseWorkspaceBackupJsonWithStamp(
  jsonText: string,
  fallbackSettings: WorkspaceSettings
): { snapshot: WorkspaceSnapshot; declaredSchemaVersion: number | null } {
  // A backup re-saved by a Windows editor starts with a UTF-8 BOM, which `JSON.parse` rejects: the
  // user only sees "not valid JSON" for a file that is otherwise perfectly intact.
  const { raw, declaredSchemaVersion } = parseWorkspaceBackupHeader(jsonText);
  const ts = nowIsoUtc();

  const settings = parseWorkspaceBackupSettings(raw, fallbackSettings, ts);
  const speciesProfiles = parseWorkspaceBackupSpeciesProfiles(raw, ts);
  const animals = parseWorkspaceBackupAnimals(raw, ts);
  const animalById = new Map(animals.map((a) => [a.id, a]));

  const { cages, breedings, tasks, careLogs, shows, animalPhotos } =
    parseWorkspaceBackupHerdRecords(raw, ts, animalById, settings);
  const {
    feedBatches,
    feedAllocations,
    ledgerEntries,
    processingLogs,
    youthProjectBooks,
    woolHarvests,
    mileageLogs,
    journalEntries,
    judgeClubs,
    judgeAssignments,
    judgeExpenses,
  } = parseWorkspaceBackupOperations(raw, ts, settings);
  const { clientContacts, waitlistEntries, animalReservations } =
    parseWorkspaceBackupClientRegisters(raw, ts);
  const snapshot: WorkspaceSnapshot = {
    settings,
    speciesProfiles,
    animals,
    animalPhotos,
    cages,
    breedings,
    tasks,
    careLogs,
    shows,
    feedBatches,
    feedAllocations,
    ledgerEntries,
    processingLogs,
    youthProjectBooks,
    clientContacts,
    waitlistEntries,
    animalReservations,
    woolHarvests,
    mileageLogs,
    journalEntries,
    judgeClubs,
    judgeAssignments,
    judgeExpenses,
  };
  return { snapshot, declaredSchemaVersion };
}

export {
  buildCleanCsvExportFileName,
  escapeCsvCell,
  exportAnimalsCsv,
  formatParentReferenceForCsv,
  UTF8_BOM,
} from './csvExport';

export {
  buildBinderFileName,
  buildDefaultBinderOptions,
  computeAnimalKinshipSummary,
  generateSpeciesBinderHtml,
  resolveBinderPalette,
} from './binder';
export type {
  AnimalKinshipSummary,
  BinderColorMode,
  BinderOptions,
  BinderRelatedAnimalEntry,
  ResolvedBinderPalette,
} from './binder';

function escapeHtml(raw: string): string {
  return escapeSafeHtml(raw);
}

/** Paper orientation for a printed pedigree. */
export type PedigreePrintOrientation = 'landscape' | 'portrait';

/** Options for an Evans-style HTML pedigree print. */
export interface PedigreePrintOptions {
  /** Page orientation for 8.5" x 11" printing & PDF export (default: 'landscape'). */
  orientation?: PedigreePrintOrientation;
  /** Include animal & ancestor weights (default: true). */
  showWeights?: boolean;
  /** Format weights using traditional ARBA `lbs.oz` decimal dot notation (e.g., `10.04`). */
  arbaLbsOzDotNotation?: boolean;
  /** Include coat color genotype strings (default: true when omitted for API compatibility). */
  showGenotypes?: boolean;
  /** Include bottom breeder certification & signature footer (default: true). */
  showBreederFooter?: boolean;
  /** Optional breeder phone, email, or website line shown in footer when enabled. */
  breederContactLine?: string;
  /** Include breeder/rabbitry logo in header block when available (default: true). */
  showBreederLogo?: boolean;
  /** Optional per-preview override logo raster data URL (defaults to `settings.breederLogoDataUrl`). */
  breederLogoDataUrl?: string;
  /** Print accent palette preset (all paper backgrounds remain strict `#FFFFFF`). */
  colorPreset?: PedigreeColorPresetId;
  /** Pedigree framing and border style preset. */
  borderStyle?: PedigreeBorderStyleId;
  /** Pedigree header & density layout preset. */
  layoutPreset?: PedigreeLayoutPresetId;
  /** Optional species shows & careLogs so pedigree certificates auto-surface show honors & GC progress. */
  shows?: ShowEvent[];
  careLogs?: CareLog[];
  /** Optional wool/fiber harvests to summarize fiber yields & IAGARB scores onto pedigrees. */
  woolHarvests?: WoolHarvest[];
  /** Optional map of ancestor animalId -> portrait data URL used by `family_portrait` layout. */
  ancestorPhotosByAnimalId?: Record<string, string>;
}

/**
 * Builds the download file name for a formal pedigree, the same way the other document
 * generators expose their own `build…FileName` helper. Uses the subject tattoo, then name, then
 * id, so an unnamed animal still gets a stable file name.
 */
export function buildFormalPedigreeFileName(
  subject: Animal,
  generations: PedigreeGenerationDepth,
  dateSlug?: string
): string {
  const slug = slugifySegment(subject.tattoo || subject.name || subject.id, 'animal');
  const depth = normalizePedigreeGenerationDepth(generations, 3);
  const stamp = dateSlug || todayDateIso();
  return `pedigree-${slug}-${depth}gen-${stamp}.htm`;
}

/**
 * Generates our own standardized, self-contained `.HTM` multi-generation pedigree file for
 * breeder sharing and direct PDF printing. It is not another app's file format; the layout
 * presets (Classic, Show Certificate, …) only change how this document is drawn.
 * Supports 3 through 8 generations, Landscape/Portrait 8.5"x11" sizing, customizable print
 * border/color/layout presets, optional breeder logo, ARBA `lbs.oz` dot weight notation,
 * multi-photo Family Portrait mode, IAGARB German Angora template, and fiber harvest totals.
 */
export function generateFormalPedigreeHtml(
  subject: Animal,
  allAnimals: Animal[],
  speciesProfiles: SpeciesProfile[],
  settings: WorkspaceSettings,
  generations: PedigreeGenerationDepth = 3,
  primaryPhotoDataUrl?: string,
  printOptions?: PedigreePrintOptions
): string {
  const depth = normalizePedigreeGenerationDepth(generations, 3);
  const sp = resolveSpeciesProfile(subject.species, speciesProfiles);
  const herdById = buildSpeciesHerdMap(allAnimals, subject.species);
  const slots = buildPedigreeSlots(subject, herdById, depth, sp);
  const coi = calculateAnimalCoi(subject, herdById);
  const theme = resolvePedigreePrintTheme(printOptions, settings.customColors);

  const orientation: PedigreePrintOrientation =
    printOptions?.orientation === 'portrait' ? 'portrait' : 'landscape';
  const isPortrait = orientation === 'portrait';
  const showWeights = printOptions?.showWeights ?? true;
  const arbaLbsOzDotNotation = Boolean(printOptions?.arbaLbsOzDotNotation);
  const showGenotypes = printOptions?.showGenotypes ?? true;
  const showBreederFooter = printOptions?.showBreederFooter ?? true;
  const breederContactLine = (printOptions?.breederContactLine || '').trim();
  const showBreederLogo = printOptions?.showBreederLogo ?? true;
  const rawLogoUrl =
    printOptions?.breederLogoDataUrl !== undefined
      ? printOptions.breederLogoDataUrl
      : settings.breederLogoDataUrl;
  const safeLogo = showBreederLogo ? sanitizeSafeRasterImageDataUrl(rawLogoUrl) : '';
  const effectiveWeightUnit = resolveSpeciesWeightUnit(sp, settings);

  const slotMap = new Map<string, PedigreeSlot>();
  for (const sl of slots) {
    slotMap.set(`${sl.generation}:${sl.slotIndex}`, sl);
  }

  const woolHarvestList = printOptions?.woolHarvests ?? [];
  const woolSummaryByAnimalId =
    woolHarvestList.length > 0
      ? buildWoolHarvestSummaryByAnimalId(woolHarvestList)
      : new Map<string, AnimalWoolSummary>();
  const subjectWoolSummary =
    woolHarvestList.length > 0 ? summarizeAnimalWoolHarvests(woolHarvestList, subject.id) : null;
  const subjectWoolLine = subjectWoolSummary ? formatWoolWeightSummary(subjectWoolSummary) : '';

  const isFamilyPortrait = theme.layoutPreset === 'family_portrait';
  const isIagarbAngora = theme.layoutPreset === 'iagarb_angora';
  const ultraCompactMode = depth >= 7;
  const compactMode = depth >= 5 || theme.layoutPreset === 'compact_ledger';
  const tightMode = compactMode || (isPortrait && depth >= 4);
  const isShowCert = theme.layoutPreset === 'show_certificate';
  const preserveColorInk =
    theme.colorPreset !== 'classic_sage' && !theme.isMonochrome;

  let anyAncestorGeno = false;
  const renderAncestorCell = (gen: number, idx: number, rowspan: number): string => {
    const slot = slotMap.get(`${gen}:${idx}`);
    const a = slot?.animal;
    const roleTag = idx % 2 === 0 ? sp.maleLabel : sp.femaleLabel;
    const isTinyLeaf = ultraCompactMode && rowspan <= 2;
    if (!a) {
      return `<td rowspan="${rowspan}" class="cell empty${isTinyLeaf ? ' leaf' : ''}">
        <div class="role">${escapeHtml(roleTag)} &mdash; Unknown</div>
      </td>`;
    }
    const geno = showGenotypes ? a.genotypeRaw || formatGenotypeArray(a.genotype) : '';
    if (showGenotypes && !compactMode && geno) {
      anyAncestorGeno = true;
    }
    const fullCarrierText = formatCompactCarrierDisclosure(a, {
      herdById,
      includeCleared: true,
    });
    const carrierText = isTinyLeaf
      ? ''
      : formatCompactCarrierDisclosure(a, {
          herdById,
          includeCleared: true,
          ultraCompact: compactMode,
          maxItemsPerGroup: compactMode ? 2 : 4,
        });
    const metaParts = [
      a.tattoo ? `ID: ${escapeHtml(a.tattoo)}` : '',
      !compactMode && a.variety ? escapeHtml(a.variety) : '',
      showWeights && !compactMode && a.weightGrams > 0
        ? escapeHtml(formatPedigreeWeight(a.weightGrams, effectiveWeightUnit, arbaLbsOzDotNotation))
        : '',
    ].filter(Boolean);

    const ancShowSummary =
      (printOptions?.shows?.length || 0) > 0 || (printOptions?.careLogs?.length || 0) > 0
        ? computeAnimalShowSummary(a, printOptions?.shows ?? [], printOptions?.careLogs ?? [])
        : null;
    const ancLegs = ancShowSummary ? ancShowSummary.effectiveLegs : a.legsCount;
    const regParts = [
      a.registrationNumber ? `Reg: ${escapeHtml(a.registrationNumber)}` : '',
      a.grandChampionNumber ? `GC: ${escapeHtml(a.grandChampionNumber)}` : '',
      ancLegs > 0 ? `Legs: ${ancLegs}` : '',
      ancShowSummary?.awardsSummaryText ? escapeHtml(ancShowSummary.awardsSummaryText) : '',
    ].filter(Boolean);

    const ancWool = woolSummaryByAnimalId.get(a.id);
    const ancWoolText =
      ancWool && (ancWool.harvestCount > 0 || ancWool.highestIagarbScore)
        ? formatWoolWeightSummary(ancWool, { compact: true })
        : '';

    const ancSafePhoto =
      isFamilyPortrait && !compactMode && gen <= 2
        ? sanitizeSafeRasterImageDataUrl(printOptions?.ancestorPhotosByAnimalId?.[a.id])
        : '';

    if (isTinyLeaf) {
      return `<td rowspan="${rowspan}" class="cell leaf ${idx % 2 === 0 ? 'sire' : 'dam'}">
      <div class="name">${escapeHtml(a.name)}${a.tattoo ? ` <span class="meta">(${escapeHtml(a.tattoo)})</span>` : ''}</div>
    </td>`;
    }

    return `<td rowspan="${rowspan}" class="cell ${idx % 2 === 0 ? 'sire' : 'dam'}">
      ${ancSafePhoto ? `<div class="anc-photo-row"><img class="anc-photo" src="${ancSafePhoto}" alt="${escapeHtml(a.name)}" /><div>` : ''}
      <div class="name">${escapeHtml(a.name)}</div>
      ${metaParts.length ? `<div class="meta">${metaParts.join(' &middot; ')}</div>` : ''}
      ${!compactMode && a.birthDateIso ? `<div class="meta">DOB: ${escapeHtml(formatReadableDate(a.birthDateIso))}</div>` : ''}
      ${!compactMode && regParts.length ? `<div class="meta">${regParts.join(' &middot; ')}</div>` : ''}
      ${!compactMode && ancWoolText ? `<div class="wool-line">${escapeHtml(ancWoolText)}</div>` : ''}
      ${showGenotypes && !compactMode && geno ? `<div class="geno">${escapeHtml(geno)}</div>` : ''}
      ${carrierText ? `<div class="carrier" title="${escapeHtml(fullCarrierText)}">${escapeHtml(carrierText)}</div>` : ''}
      ${ancSafePhoto ? `</div></div>` : ''}
    </td>`;
  };

  const totalRows = 1 << depth;
  const tableRowsHtml: string[] = [];

  for (let r = 0; r < totalRows; r++) {
    const cells: string[] = [];
    for (let g = 1; g <= depth; g++) {
      const span = 1 << (depth - g);
      if (r % span === 0) {
        const slotIdx = Math.floor(r / span);
        cells.push(renderAncestorCell(g, slotIdx, span));
      }
    }
    tableRowsHtml.push(`<tr>${cells.join('')}</tr>`);
  }

  const subjectGeno = showGenotypes
    ? subject.genotypeRaw || formatGenotypeArray(subject.genotype)
    : '';
  const subjectCarriers = formatCompactCarrierDisclosure(subject, {
    herdById,
    includeLineage: true,
    includeCleared: true,
  });
  const safePhoto = sanitizeSafeRasterImageDataUrl(primaryPhotoDataUrl);

  const familyPortraitStripHtml = (() => {
    if (!isFamilyPortrait) return '';
    const cards: Array<{ label: string; name: string; sub: string; photo: string; role: 'subj' | 'sire' | 'dam' }> = [];
    cards.push({
      label: 'Subject',
      name: subject.name,
      sub: subject.tattoo || subject.variety || '',
      photo: safePhoto || sanitizeSafeRasterImageDataUrl(printOptions?.ancestorPhotosByAnimalId?.[subject.id]),
      role: 'subj',
    });
    const gen1Slots: Array<{ idx: number; label: string; role: 'sire' | 'dam' }> = [
      { idx: 0, label: `Sire (${sp.maleLabel})`, role: 'sire' },
      { idx: 1, label: `Dam (${sp.femaleLabel})`, role: 'dam' },
    ];
    for (const entry of gen1Slots) {
      const anc = slotMap.get(`1:${entry.idx}`)?.animal;
      if (anc) {
        cards.push({
          label: entry.label,
          name: anc.name,
          sub: anc.tattoo || anc.variety || '',
          photo: sanitizeSafeRasterImageDataUrl(printOptions?.ancestorPhotosByAnimalId?.[anc.id]),
          role: entry.role,
        });
      }
    }
    const gen2Labels = ['Pat. Grandsire', 'Pat. Granddam', 'Mat. Grandsire', 'Mat. Granddam'];
    for (let i = 0; i < 4; i += 1) {
      const anc = slotMap.get(`2:${i}`)?.animal;
      if (!anc) continue;
      const ancPhoto = sanitizeSafeRasterImageDataUrl(printOptions?.ancestorPhotosByAnimalId?.[anc.id]);
      if (ancPhoto) {
        cards.push({
          label: gen2Labels[i],
          name: anc.name,
          sub: anc.tattoo || anc.variety || '',
          photo: ancPhoto,
          role: i % 2 === 0 ? 'sire' : 'dam',
        });
      }
    }
    if (cards.length <= 1 && !cards[0]?.photo) return '';
    return `<div class="family-strip" aria-label="Family Portrait Gallery">
      ${cards
        .map(
          (c) => `<div class="fp-card fp-${c.role}">
            ${
              c.photo
                ? `<img class="fp-img" src="${c.photo}" alt="${escapeHtml(c.name)}" />`
                : `<div class="fp-placeholder">${escapeHtml((c.name || '?').slice(0, 2).toUpperCase())}</div>`
            }
            <div class="fp-role">${escapeHtml(c.label)}</div>
            <div class="fp-name">${escapeHtml(c.name)}</div>
            ${c.sub ? `<div class="fp-sub">${escapeHtml(c.sub)}</div>` : ''}
          </div>`
        )
        .join('')}
    </div>`;
  })();

  const iagarbSectionHtml = (() => {
    if (!isIagarbAngora) return '';
    const bestScore = subjectWoolSummary?.highestIagarbScore ?? subjectWoolSummary?.latestIagarbScore ?? null;
    const totalPrime = subjectWoolSummary?.primeGrams ?? 0;
    const totalGrade = subjectWoolSummary?.gradeGrams ?? 0;
    const avg90 = subjectWoolSummary?.average90DayRateGrams;
    const eligText = subjectWoolSummary?.eligibility.statusLabel || 'Log wool harvests & IAGARB score to verify qualification';
    const scoreCells = IAGARB_JUDGING_POSITIONS.map((pos) => {
      const val = bestScore ? bestScore[pos.key] : null;
      return `<div class="iag-pos">
        <div class="iag-lbl">${escapeHtml(pos.label)}</div>
        <div class="iag-val">${val !== null ? `${val} / ${pos.maxPoints}` : `&mdash; / ${pos.maxPoints}`}</div>
      </div>`;
    }).join('');
    return `<div class="iagarb-panel">
      <div class="iag-head">
        <div><strong>IAGARB German Angora Wool &amp; Evaluation Standard</strong> (Reg min: ${IAGARB_REGISTRATION_MIN_POINTS}/100 pts &middot; 90-day yield min: ${IAGARB_MIN_90_DAY_WOOL_GRAMS}g)</div>
        <div class="iag-status">${escapeHtml(eligText)}</div>
      </div>
      <div class="iag-stats">
        <div><strong>Logged Harvests:</strong> ${subjectWoolSummary?.harvestCount ?? 0}</div>
        <div><strong>Prime Fiber:</strong> ${totalPrime}g</div>
        <div><strong>Grade Fiber:</strong> ${totalGrade}g</div>
        <div><strong>Total Yield:</strong> ${subjectWoolSummary?.totalGrams ?? 0}g</div>
        <div><strong>90-Day Rate:</strong> ${avg90 !== null && avg90 !== undefined ? `${avg90}g` : 'N/A'}</div>
        <div><strong>Total IAGARB Score:</strong> ${bestScore ? `${bestScore.totalPts} / 100 pts` : 'Not Scored'}</div>
      </div>
      <div class="iag-grid">${scoreCells}</div>
    </div>`;
  })();

  const genHeaders: string[] = [
    '<th>Parents (Gen 1)</th>',
    '<th>Grandparents (Gen 2)</th>',
    '<th>Great-Grandparents (Gen 3)</th>',
  ];
  if (depth >= 4) genHeaders.push('<th>4th Generation (Gen 4)</th>');
  if (depth >= 5) genHeaders.push('<th>5th Generation (Gen 5)</th>');
  if (depth >= 6) genHeaders.push('<th>6th Generation (Gen 6)</th>');
  if (depth >= 7) genHeaders.push('<th>7th Generation (Gen 7)</th>');
  if (depth >= 8) genHeaders.push('<th>8th Generation (Gen 8)</th>');

  const pageWidthCss = isPortrait ? '8.5in' : '11in';
  const frameCss =
    theme.borderStyle === 'double_frame'
      ? `border: 4px double ${theme.borderHex}; padding: ${ultraCompactMode ? '8px' : '12px'}; background: #ffffff;`
      : theme.borderStyle === 'modern_rounded'
      ? `border: 1.5px solid ${theme.borderHex}; border-radius: 12px; padding: ${ultraCompactMode ? '8px' : '12px'}; background: #ffffff;`
      : 'background: #ffffff;';
  const subjectBorderCss =
    theme.borderStyle === 'modern_rounded'
      ? `border: 1.5px solid ${theme.borderHex}; border-radius: 8px;`
      : theme.borderStyle === 'minimal_lines'
      ? `border: 1px solid ${theme.cellBorderHex};`
      : `border: 1px solid ${theme.borderHex};`;
  const cellBorderCss =
    theme.borderStyle === 'minimal_lines'
      ? `0.75px solid ${theme.cellBorderHex}`
      : `1px solid ${theme.cellBorderHex}`;

  const certSubtitle = isIagarbAngora
    ? `IAGARB German Angora ${depth}-Generation Wool &amp; Evaluation Pedigree`
    : isFamilyPortrait
    ? `Family Portrait ${depth}-Generation ${escapeHtml(subject.species)} Pedigree`
    : `Official ${depth}-Generation ${escapeHtml(subject.species)} Pedigree Certificate`;

  return renderHtmlDocument({
    title: `Pedigree - ${escapeHtml(subject.name)} (${escapeHtml(subject.tattoo || subject.id)})`,
    styles: `
  @page { size: letter ${orientation}; margin: ${ultraCompactMode ? '6mm' : compactMode ? '8mm' : isPortrait ? '10mm' : '12mm'}; }
  :root, html, body { color-scheme: light only; background: #ffffff; color: ${theme.inkHex}; }
  body { font-family: Georgia, "Times New Roman", serif; margin: ${ultraCompactMode ? '6px' : compactMode ? '8px' : '16px'}; max-width: ${pageWidthCss}; }
  .pedigree-frame { ${frameCss} }
  .header { display: flex; ${isShowCert ? 'flex-direction: column; align-items: center; text-align: center;' : 'justify-content: space-between; align-items: flex-end;'} gap: ${isShowCert ? '4px' : '12px'}; border-bottom: ${theme.borderStyle === 'minimal_lines' ? '1px' : '2px'} solid ${theme.borderHex}; padding-bottom: ${theme.layoutPreset === 'compact_ledger' ? '5px' : '8px'}; margin-bottom: ${theme.layoutPreset === 'compact_ledger' ? '6px' : '10px'}; }
  .header-brand { display: flex; align-items: center; gap: 10px; min-width: 0; ${isShowCert ? 'justify-content: center;' : ''} }
  .workspace-logo { max-height: ${compactMode ? '36px' : '52px'}; max-width: ${compactMode ? '96px' : '140px'}; width: auto; height: auto; object-fit: contain; border-radius: 4px; flex-shrink: 0; }
  .workspace-title { font-size: ${isShowCert ? (isPortrait ? '20px' : '22px') : theme.layoutPreset === 'compact_ledger' ? '16px' : isPortrait ? '18px' : '20px'}; font-weight: bold; color: ${theme.primaryHex}; letter-spacing: ${isShowCert ? '0.02em' : 'normal'}; }
  .sub-title { font-size: ${ultraCompactMode || theme.layoutPreset === 'compact_ledger' ? '10px' : isPortrait ? '10.5px' : '11.5px'}; color: ${theme.mutedInkHex}; }
  .subject-wrap { ${subjectBorderCss} padding: ${theme.layoutPreset === 'compact_ledger' ? '5px 9px' : isPortrait ? '8px 11px' : '10px 14px'}; margin-bottom: ${theme.layoutPreset === 'compact_ledger' ? '6px' : '10px'}; background: #ffffff; display: flex; align-items: center; gap: ${isPortrait ? '12px' : '16px'}; }
  .subject-photo { width: ${theme.layoutPreset === 'compact_ledger' ? '58px' : isPortrait ? '72px' : '84px'}; height: ${theme.layoutPreset === 'compact_ledger' ? '58px' : isPortrait ? '72px' : '84px'}; object-fit: cover; border-radius: 6px; border: 1px solid ${theme.cellBorderHex}; flex-shrink: 0; }
  .subject-box { display: flex; flex-wrap: wrap; gap: ${theme.layoutPreset === 'compact_ledger' ? '4px 12px' : isPortrait ? '6px 14px' : '8px 18px'}; font-size: ${theme.layoutPreset === 'compact_ledger' ? '10.5px' : isPortrait ? '11.5px' : '12.5px'}; flex: 1; }
  .family-strip { display: grid; grid-template-columns: repeat(auto-fit, minmax(105px, 1fr)); gap: 8px; margin-bottom: 10px; }
  .fp-card { border: 1px solid ${theme.cellBorderHex}; border-radius: 6px; padding: 6px; text-align: center; background: #ffffff; }
  .fp-card.fp-subj { border-top: 3px solid ${theme.primaryHex}; }
  .fp-card.fp-sire { border-top: 3px solid ${theme.sireHex}; }
  .fp-card.fp-dam { border-top: 3px solid ${theme.damHex}; }
  .fp-img { width: 58px; height: 58px; object-fit: cover; border-radius: 6px; border: 1px solid ${theme.cellBorderHex}; display: block; margin: 0 auto 4px auto; }
  .fp-placeholder { width: 58px; height: 58px; border-radius: 6px; border: 1px dashed ${theme.cellBorderHex}; display: flex; align-items: center; justify-content: center; margin: 0 auto 4px auto; font-weight: bold; font-size: 16px; color: ${theme.mutedInkHex}; }
  .fp-role { font-family: Arial, Helvetica, sans-serif; font-size: 8.5px; text-transform: uppercase; color: ${theme.mutedInkHex}; }
  .fp-name { font-size: 10.5px; font-weight: bold; color: ${theme.inkHex}; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .fp-sub { font-size: 9px; color: ${theme.mutedInkHex}; }
  .iagarb-panel { border: 1.5px solid ${theme.borderHex}; border-radius: 6px; padding: 7px 10px; margin-bottom: 10px; font-family: Arial, Helvetica, sans-serif; background: #ffffff; }
  .iag-head { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 6px; font-size: 10.5px; border-bottom: 1px solid ${theme.cellBorderHex}; padding-bottom: 4px; margin-bottom: 5px; }
  .iag-status { font-weight: bold; color: ${theme.primaryHex}; }
  .iag-stats { display: flex; flex-wrap: wrap; gap: 4px 14px; font-size: 10px; margin-bottom: 6px; }
  .iag-grid { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 4px; }
  .iag-pos { border: 1px solid ${theme.cellBorderHex}; border-radius: 4px; padding: 3px 5px; text-align: center; }
  .iag-lbl { font-size: 8.5px; color: ${theme.mutedInkHex}; }
  .iag-val { font-size: 10.5px; font-weight: bold; color: ${theme.inkHex}; margin-top: 1px; }
  .anc-photo-row { display: flex; align-items: flex-start; gap: 6px; }
  .anc-photo { width: 34px; height: 34px; object-fit: cover; border-radius: 4px; border: 1px solid ${theme.cellBorderHex}; flex-shrink: 0; }
  .wool-line { color: ${theme.primaryHex}; font-family: Arial, Helvetica, sans-serif; font-size: 9px; font-weight: bold; margin-top: 1px; }
  table.pedigree { width: 100%; border-collapse: collapse; table-layout: fixed; background: #ffffff; }
  table.pedigree thead { display: table-header-group; }
  table.pedigree tr { break-inside: avoid; page-break-inside: avoid; }
  table.pedigree th { background: #ffffff; color: ${theme.primaryHex}; font-size: ${ultraCompactMode ? '8px' : tightMode ? '9.5px' : '12px'}; padding: ${ultraCompactMode ? '3px' : tightMode ? '4px' : '6px'}; text-align: left; border: ${cellBorderCss}; border-bottom: ${theme.borderStyle === 'minimal_lines' ? '1.5px' : '2px'} solid ${theme.borderHex}; }
  td.cell { border: ${cellBorderCss}; padding: ${ultraCompactMode ? '1px 3px' : compactMode ? '2px 4px' : tightMode ? '4px 5px' : '6px 8px'}; vertical-align: middle; font-size: ${ultraCompactMode ? '7.2px' : compactMode ? '8.5px' : tightMode ? '10px' : '11.5px'}; line-height: ${ultraCompactMode ? '1.08' : compactMode ? '1.15' : '1.3'}; word-break: break-word; background: #ffffff; break-inside: avoid; page-break-inside: avoid; }
  td.cell.leaf { padding: 1px 3px; font-size: 6.8px; line-height: 1.05; }
  td.sire { background: #ffffff; border-left: ${ultraCompactMode ? '2px' : '3px'} solid ${theme.sireHex}; }
  td.dam { background: #ffffff; border-left: ${ultraCompactMode ? '2px' : '3px'} solid ${theme.damHex}; }
  td.empty { color: #555555; font-style: italic; background: #ffffff; }
  .name { font-weight: bold; font-size: ${ultraCompactMode ? '7.5px' : compactMode ? '9px' : tightMode ? '11px' : '12.5px'}; color: #111; }
  td.cell.leaf .name { font-size: 7px; }
  .meta { color: #333; font-family: "Courier New", monospace; font-size: ${ultraCompactMode ? '6.8px' : compactMode ? '8px' : tightMode ? '9.5px' : '10.5px'}; }
  .geno { color: ${theme.primaryHex}; font-family: "Courier New", monospace; font-size: ${tightMode ? '9px' : '10px'}; margin-top: 2px; }
  .carrier { color: ${theme.accentHex}; font-family: Arial, Helvetica, sans-serif; font-size: ${compactMode ? '8px' : '9.5px'}; font-weight: 600; margin-top: 2px; line-height: 1.2; }
  .genetics-notice { margin-top: 8px; font-size: 10px; color: ${theme.mutedInkHex}; font-family: Arial, Helvetica, sans-serif; background: #ffffff; }
  .footer { margin-top: 10px; display: flex; flex-wrap: wrap; justify-content: space-between; gap: 6px 16px; font-size: 11px; color: #333; border-top: 1px solid ${theme.cellBorderHex}; padding-top: 8px; background: #ffffff; }
  .footer-contact { width: 100%; font-size: 10.5px; color: ${theme.primaryHex}; font-weight: bold; }
  @media print {
    body { max-width: none; margin: 0; }
    :root, html, body, .pedigree-frame, .header, .subject-wrap, .family-strip, .fp-card, .iagarb-panel, .iag-pos, table.pedigree, table.pedigree th, td.cell, td.sire, td.dam, td.empty, .genetics-notice, .footer {
      color-scheme: light only !important;
      background: #ffffff !important;
      background-color: #ffffff !important;
      ${preserveColorInk ? '' : 'color: #000000 !important;'}
    }
    * {
      -webkit-print-color-adjust: ${preserveColorInk ? 'exact' : 'economy'} !important;
      print-color-adjust: ${preserveColorInk ? 'exact' : 'economy'} !important;
    }
  }
`,
    body: `
  <div class="pedigree-frame">
    <div class="header">
      <div class="header-brand">
        ${safeLogo ? `<img class="workspace-logo" src="${safeLogo}" alt="${escapeHtml(settings.workspaceName || 'Workspace Logo')}" />` : ''}
        <div>
          <div class="workspace-title">${escapeHtml(settings.workspaceName || 'Pedigree')}</div>
          <div class="sub-title">${certSubtitle}${settings.breederName ? ` &middot; Breeder: ${escapeHtml(settings.breederName)}` : ''}</div>
        </div>
      </div>
      <div class="sub-title">Generated ${escapeHtml(formatReadableDate(nowIsoUtc().slice(0, 10)))} &middot; Wright COI: ${coi.coiPercent.toFixed(2)}% (${escapeHtml(coi.risk.label)})</div>
    </div>

    <div class="subject-wrap">
      ${safePhoto ? `<img class="subject-photo" src="${safePhoto}" alt="${escapeHtml(subject.name)}" />` : ''}
      <div class="subject-box">
        <div><strong>Name:</strong> ${escapeHtml(subject.name)}</div>
        <div><strong>Tattoo / ID:</strong> ${escapeHtml(subject.tattoo || 'Unmarked')}</div>
        <div><strong>Breed &amp; Variety:</strong> ${escapeHtml(subject.breed)} ${escapeHtml(subject.variety)}</div>
        <div><strong>Sex:</strong> ${escapeHtml(formatSexForSpecies(subject.sex, sp))}</div>
        <div><strong>DOB:</strong> ${escapeHtml(formatReadableDate(subject.birthDateIso))}</div>
        ${showWeights ? `<div><strong>Weight:</strong> ${escapeHtml(formatPedigreeWeight(subject.weightGrams, effectiveWeightUnit, arbaLbsOzDotNotation))}</div>` : ''}
        ${subject.registrationNumber ? `<div><strong>Reg #:</strong> ${escapeHtml(subject.registrationNumber)}</div>` : ''}
        ${subject.grandChampionNumber ? `<div><strong>GC #:</strong> ${escapeHtml(subject.grandChampionNumber)}</div>` : ''}
        ${(() => {
          const subjShow = computeAnimalShowSummary(
            subject,
            printOptions?.shows ?? [],
            printOptions?.careLogs ?? []
          );
          const legDisplay = subjShow.effectiveLegs;
          const parts: string[] = [];
          if (legDisplay > 0 || subjShow.showsEntered > 0) {
            parts.push(`<div><strong>Legs / GC:</strong> ${escapeHtml(subjShow.gcProgress.shortLabel)}</div>`);
          }
          if (subjShow.awardsSummaryText) {
            parts.push(`<div><strong>Show Wins:</strong> ${escapeHtml(subjShow.awardsSummaryText)}</div>`);
          }
          if (subjShow.totalPoints > 0) {
            parts.push(`<div><strong>Show Points:</strong> ${subjShow.totalPoints}</div>`);
          }
          return parts.join('\n        ');
        })()}
        ${subjectWoolLine ? `<div><strong>Wool / Fiber:</strong> ${escapeHtml(subjectWoolLine)}</div>` : ''}
        ${subject.rufusLevel ? `<div><strong>Rufus Intensity:</strong> ${escapeHtml(subject.rufusLevel)}</div>` : ''}
        ${showGenotypes && subjectGeno ? `<div><strong>Genotype:</strong> <code>${escapeHtml(subjectGeno)}</code></div>` : ''}
        ${subjectCarriers ? `<div><strong>Carrier Disclosures:</strong> ${escapeHtml(subjectCarriers)}</div>` : ''}
      </div>
    </div>

    ${familyPortraitStripHtml}
    ${iagarbSectionHtml}

    <table class="pedigree">
      <thead>
        <tr>
          ${genHeaders.join('\n          ')}
        </tr>
      </thead>
      <tbody>
        ${tableRowsHtml.join('\n        ')}
      </tbody>
    </table>

    ${
      (showGenotypes && (Boolean(subjectGeno) || anyAncestorGeno)) || Boolean(subject.rufusLevel)
        ? `<div class="genetics-notice"><strong>Notice:</strong> Color genetics, Rufus intensity &amp; genotype calculation is under development and incomplete (unverified).</div>`
        : ''
    }

    ${
      showBreederFooter
        ? `<div class="footer">
      ${breederContactLine ? `<div class="footer-contact">${escapeHtml(breederContactLine)}</div>` : ''}
      <div>I hereby certify that this pedigree is correct to the best of my knowledge and belief.</div>
      <div>Breeder Signature: ___________________________ &nbsp;&nbsp; Date: _______________</div>
    </div>`
        : ''
    }
  </div>
`,
    metaTags: [
      `<meta name="color-scheme" content="light only" />`,
      `<meta name="workspace-page-orientation" content="${orientation}" />`,
      `<meta name="workspace-preserve-accent-ink" content="${preserveColorInk ? 'true' : 'false'}" />`,
    ],
  });
}

/** Options for a printable blank pedigree form. */
export interface BlankPedigreeTemplateOptions {
  generations?: PedigreeGenerationDepth;
  includeFarmHeader?: boolean;
  orientation?: PedigreePrintOrientation;
  speciesName?: string;
  colorPreset?: PedigreeColorPresetId;
  borderStyle?: PedigreeBorderStyleId;
  breederContactLine?: string;
  showBreederLogo?: boolean;
  breederLogoDataUrl?: string;
}

/**
 * Formats a concise single-line breeder address & contact string from WorkspaceSettings.
 */
export function buildDefaultBreederContactLine(settings: WorkspaceSettings): string {
  const street = (settings.breederAddress || '').trim();
  const cityState = (settings.breederLocation || '').trim();
  const zip = (settings.breederZip || '').trim();
  const country = (settings.breederCountry || '').trim();
  const cityZip = [cityState, zip].filter(Boolean).join(' ');
  const fullLocation = [street, cityZip, country].filter(Boolean).join(', ');
  const phone = (settings.breederPhone || '').trim();
  const email = (settings.breederEmail || '').trim();
  const site = (settings.breederWebsite || '').trim();
  return [fullLocation, phone, email, site].filter(Boolean).join(' · ');
}

/** File name for a blank pedigree template. */
export function buildBlankPedigreeTemplateFileName(
  generations: PedigreeGenerationDepth = 3,
  speciesName?: string
): string {
  const depth = normalizePedigreeGenerationDepth(generations, 3);
  const spSlug = (speciesName || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return spSlug
    ? `blank-pedigree-template-${spSlug}-${depth}gen.htm`
    : `blank-pedigree-template-${depth}gen.htm`;
}

/**
 * Generates a crisp, write-in/printable blank pedigree template (.HTM) with configurable
 * generations (3–6) and optional Farm / Breeder header + contact info.
 */
export function generateBlankPedigreeHtml(
  settings: WorkspaceSettings,
  options?: BlankPedigreeTemplateOptions,
  speciesProfile?: SpeciesProfile
): string {
  const rawDepth = normalizePedigreeGenerationDepth(options?.generations, 3);
  const depth: 3 | 4 | 5 | 6 = rawDepth >= 6 ? 6 : rawDepth <= 3 ? 3 : (rawDepth as 4 | 5);
  const includeFarmHeader = options?.includeFarmHeader ?? true;
  const orientation: PedigreePrintOrientation =
    options?.orientation === 'portrait' ? 'portrait' : 'landscape';
  const isPortrait = orientation === 'portrait';
  const theme = resolvePedigreePrintTheme(
    {
      colorPreset: options?.colorPreset ?? 'classic_sage',
      borderStyle: options?.borderStyle ?? 'classic_rule',
      layoutPreset: 'classic_standard',
    },
    settings.customColors
  );
  const preserveColorInk = theme.colorPreset !== 'classic_sage' && !theme.isMonochrome;

  const maleLabel = speciesProfile?.maleLabel || 'Sire';
  const femaleLabel = speciesProfile?.femaleLabel || 'Dam';
  const speciesLabel = (options?.speciesName || speciesProfile?.name || '').trim();

  const contactLine = includeFarmHeader
    ? (options?.breederContactLine || buildDefaultBreederContactLine(settings)).trim()
    : '';
  const showLogo = includeFarmHeader && (options?.showBreederLogo ?? true);
  const rawLogoUrl =
    options?.breederLogoDataUrl !== undefined
      ? options.breederLogoDataUrl
      : settings.breederLogoDataUrl;
  const safeLogo = showLogo ? sanitizeSafeRasterImageDataUrl(rawLogoUrl) : '';

  const compactMode = depth >= 5;
  const tightMode = compactMode || (isPortrait && depth >= 4);
  const pageWidthCss = isPortrait ? '820px' : '1080px';

  const genLabels = [
    `Parents (Gen 1)`,
    `Grandparents (Gen 2)`,
    `Great-Grandparents (Gen 3)`,
    `4th Gen (Gen 4)`,
    `5th Gen (Gen 5)`,
    `6th Gen (Gen 6)`,
  ];
  const genHeaders = Array.from({ length: depth }, (_, i) => `<th>${genLabels[i]}</th>`);

  const totalRows = 1 << depth;
  const tableRowsHtml: string[] = [];

  for (let r = 0; r < totalRows; r++) {
    const cells: string[] = [];
    for (let g = 1; g <= depth; g++) {
      const span = 1 << (depth - g);
      if (r % span === 0) {
        const slotIdx = Math.floor(r / span);
        const isSire = slotIdx % 2 === 0;
        const roleLabel = isSire ? maleLabel : femaleLabel;
        const detailLines =
          depth >= 6
            ? `<div class="blank-line">ID / Reg: ______________________</div>`
            : depth === 5
            ? `<div class="blank-line">ID: ___________________ &nbsp; Color: ____________</div>`
            : `<div class="blank-line">Tattoo / ID: _____________________ &nbsp; DOB: ____________</div>
               <div class="blank-line">Variety / Wt: ____________________ &nbsp; Reg #: __________</div>`;
        cells.push(`<td rowspan="${span}" class="cell ${isSire ? 'sire' : 'dam'}">
          <div class="blank-role">${escapeHtml(roleLabel)} Name: ___________________________</div>
          ${detailLines}
        </td>`);
      }
    }
    tableRowsHtml.push(`<tr>${cells.join('')}</tr>`);
  }

  const frameCss =
    theme.borderStyle === 'double_frame'
      ? `border: 4px double ${theme.borderHex}; padding: ${compactMode ? '8px' : '12px'}; background: #ffffff;`
      : theme.borderStyle === 'modern_rounded'
      ? `border: 1.5px solid ${theme.borderHex}; border-radius: 12px; padding: ${compactMode ? '8px' : '12px'}; background: #ffffff;`
      : 'background: #ffffff;';
  const subjectBorderCss =
    theme.borderStyle === 'modern_rounded'
      ? `border: 1.5px solid ${theme.borderHex}; border-radius: 8px;`
      : theme.borderStyle === 'minimal_lines'
      ? `border: 1px solid ${theme.cellBorderHex};`
      : `border: 1px solid ${theme.borderHex};`;
  const cellBorderCss =
    theme.borderStyle === 'minimal_lines'
      ? `0.75px solid ${theme.cellBorderHex}`
      : `1px solid ${theme.cellBorderHex}`;

  const headerTitle = includeFarmHeader
    ? escapeHtml(settings.workspaceName || 'Blank Pedigree Certificate')
    : `${depth}-Generation Blank Pedigree Form`;
  const headerSubtitle = includeFarmHeader
    ? `${depth}-Generation ${speciesLabel ? `${escapeHtml(speciesLabel)} ` : ''}Blank Pedigree Certificate${
        settings.breederName ? ` &middot; Breeder: ${escapeHtml(settings.breederName)}` : ''
      }`
    : `${speciesLabel ? `${escapeHtml(speciesLabel)} ` : ''}Registry Template &middot; Workspace / Breeder: ____________________________________`;

  return renderHtmlDocument({
    title: `Blank ${depth}-Gen Pedigree Template${speciesLabel ? ` - ${escapeHtml(speciesLabel)}` : ''}`,
    styles: `
  @page { size: letter ${orientation}; margin: ${compactMode ? '8mm' : isPortrait ? '10mm' : '12mm'}; }
  :root, html, body { color-scheme: light only; background: #ffffff; color: ${theme.inkHex}; }
  body { font-family: Georgia, "Times New Roman", serif; margin: ${compactMode ? '8px' : '16px'}; max-width: ${pageWidthCss}; }
  .pedigree-frame { ${frameCss} }
  .header { display: flex; justify-content: space-between; align-items: flex-end; gap: 12px; border-bottom: ${theme.borderStyle === 'minimal_lines' ? '1px' : '2px'} solid ${theme.borderHex}; padding-bottom: 8px; margin-bottom: 10px; }
  .header-brand { display: flex; align-items: center; gap: 10px; min-width: 0; }
  .workspace-logo { max-height: ${compactMode ? '36px' : '48px'}; max-width: 130px; width: auto; height: auto; object-fit: contain; border-radius: 4px; flex-shrink: 0; }
  .workspace-title { font-size: ${isPortrait ? '18px' : '20px'}; font-weight: bold; color: ${theme.primaryHex}; }
  .sub-title { font-size: ${isPortrait ? '10.5px' : '11.5px'}; color: ${theme.mutedInkHex}; margin-top: 2px; }
  .contact-banner { font-family: Arial, Helvetica, sans-serif; font-size: 10px; color: ${theme.primaryHex}; margin-top: 2px; }
  .subject-wrap { ${subjectBorderCss} padding: ${compactMode ? '7px 10px' : '10px 14px'}; margin-bottom: 10px; background: #ffffff; }
  .subject-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 7px 14px; font-size: ${compactMode ? '10.5px' : '11.5px'}; }
  .subject-field { white-space: nowrap; overflow: hidden; border-bottom: 1px solid #94a3b8; padding-bottom: 2px; }
  .subject-field strong { color: ${theme.primaryHex}; margin-right: 4px; }
  table.pedigree { width: 100%; border-collapse: collapse; table-layout: fixed; background: #ffffff; }
  table.pedigree thead { display: table-header-group; }
  table.pedigree tr { break-inside: avoid; page-break-inside: avoid; }
  table.pedigree th { background: #ffffff; color: ${theme.primaryHex}; font-size: ${tightMode ? '9.5px' : '11.5px'}; padding: ${tightMode ? '4px' : '6px'}; text-align: left; border: ${cellBorderCss}; border-bottom: ${theme.borderStyle === 'minimal_lines' ? '1.5px' : '2px'} solid ${theme.borderHex}; }
  td.cell { border: ${cellBorderCss}; padding: ${depth >= 6 ? '2px 4px' : compactMode ? '3px 5px' : '6px 8px'}; vertical-align: middle; font-size: ${depth >= 6 ? '7.5px' : compactMode ? '8.5px' : '10.5px'}; line-height: ${depth >= 6 ? '1.25' : '1.4'}; background: #ffffff; break-inside: avoid; page-break-inside: avoid; }
  td.sire { border-left: 3px solid ${theme.sireHex}; }
  td.dam { border-left: 3px solid ${theme.damHex}; }
  .blank-role { font-weight: bold; color: #1f2937; white-space: nowrap; overflow: hidden; }
  .blank-line { font-family: Arial, Helvetica, sans-serif; color: #475569; margin-top: 2px; white-space: nowrap; overflow: hidden; }
  .footer { margin-top: 10px; display: flex; flex-wrap: wrap; justify-content: space-between; gap: 6px 16px; font-size: 11px; color: #333; border-top: 1px solid ${theme.cellBorderHex}; padding-top: 8px; background: #ffffff; }
  .footer-contact { width: 100%; font-size: 10.5px; color: ${theme.primaryHex}; font-weight: bold; }
  @media print {
    body { max-width: none; margin: 0; }
    :root, html, body, .pedigree-frame, .header, .subject-wrap, table.pedigree, table.pedigree th, td.cell, td.sire, td.dam, .footer {
      color-scheme: light only !important;
      background: #ffffff !important;
      background-color: #ffffff !important;
      ${preserveColorInk ? '' : 'color: #000000 !important;'}
    }
    * {
      -webkit-print-color-adjust: ${preserveColorInk ? 'exact' : 'economy'} !important;
      print-color-adjust: ${preserveColorInk ? 'exact' : 'economy'} !important;
    }
  }
`,
    body: `
  <div class="pedigree-frame">
    <div class="header">
      <div class="header-brand">
        ${safeLogo ? `<img class="workspace-logo" src="${safeLogo}" alt="${escapeHtml(settings.workspaceName || 'Workspace Logo')}" />` : ''}
        <div>
          <div class="workspace-title">${headerTitle}</div>
          <div class="sub-title">${headerSubtitle}</div>
          ${contactLine ? `<div class="contact-banner">${escapeHtml(contactLine)}</div>` : ''}
        </div>
      </div>
      <div class="sub-title">Date Sold / Issued: ______________ &nbsp;&middot;&nbsp; COI: ________%</div>
    </div>

    <div class="subject-wrap">
      <div class="subject-grid">
        <div class="subject-field"><strong>Name:</strong></div>
        <div class="subject-field"><strong>Tattoo / Ear #:</strong></div>
        <div class="subject-field"><strong>Breed &amp; Variety:</strong></div>
        <div class="subject-field"><strong>Sex:</strong></div>
        <div class="subject-field"><strong>DOB:</strong></div>
        <div class="subject-field"><strong>Weight:</strong></div>
        <div class="subject-field"><strong>Reg #:</strong></div>
        <div class="subject-field"><strong>GC # / Legs:</strong></div>
        <div class="subject-field"><strong>Genotype / Notes:</strong></div>
      </div>
    </div>

    <table class="pedigree">
      <thead>
        <tr>
          ${genHeaders.join('\n          ')}
        </tr>
      </thead>
      <tbody>
        ${tableRowsHtml.join('\n        ')}
      </tbody>
    </table>

    <div class="footer">
      ${contactLine ? `<div class="footer-contact">${escapeHtml(contactLine)}</div>` : ''}
      <div>I hereby certify that this pedigree is correct to the best of my knowledge and belief.</div>
      <div>Breeder Signature: ___________________________ &nbsp;&nbsp; Date: _______________</div>
    </div>
  </div>
`,
    metaTags: [
      `<meta name="color-scheme" content="light only" />`,
      `<meta name="workspace-page-orientation" content="${orientation}" />`,
      `<meta name="workspace-preserve-accent-ink" content="${preserveColorInk ? 'true' : 'false'}" />`,
    ],
  });
}

/**
 * Generates a timestamp suffix (`YYYY-MM-DD-HHmmss`) so emergency/pre-delete backups never overwrite prior files.
 */
export function formatTimestampedBackupSlug(date: Date = new Date(nowEpochMs())): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}-${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`;
}

/**
 * Exports a single species subset as a valid `WorkspaceSnapshot` JSON string for targeted backups.
 */
export function exportSpeciesBackupJson(
  snapshot: WorkspaceSnapshot,
  speciesName: string,
  options?: { reason?: SpeciesBackupReason }
): string {
  const speciesProfile = snapshot.speciesProfiles.find((sp) =>
    isSameSpecies(sp.name, speciesName)
  );
  const animals = snapshot.animals.filter((a) => isSameSpecies(a.species, speciesName));
  const animalIds = new Set(animals.map((a) => a.id));
  const animalPhotos = (snapshot.animalPhotos ?? []).filter(
    (p) => isSameSpecies(p.species, speciesName) || animalIds.has(p.animalId)
  );
  const cages = snapshot.cages.filter((c) => isSameSpecies(c.species, speciesName));
  const breedings = snapshot.breedings.filter((b) => isSameSpecies(b.species, speciesName));
  const tasks = snapshot.tasks.filter((t) => isSameSpecies(t.species, speciesName));
  const careLogs = snapshot.careLogs.filter(
    (l) => isSameSpecies(l.species, speciesName) || animalIds.has(l.animalId)
  );
  const shows = snapshot.shows.filter((s) => isSameSpecies(s.species, speciesName));
  const feedBatches = (snapshot.feedBatches ?? []).filter((f) =>
    isSameSpecies(f.species, speciesName)
  );
  const feedAllocations = (snapshot.feedAllocations ?? []).filter((fa) =>
    isSameSpecies(fa.species, speciesName)
  );
  const ledgerEntries = (snapshot.ledgerEntries ?? []).filter((le) =>
    isSameSpecies(le.species, speciesName)
  );
  const processingLogs = (snapshot.processingLogs ?? []).filter((pl) =>
    isSameSpecies(pl.species, speciesName)
  );
  const youthProjectBooks = (snapshot.youthProjectBooks ?? []).filter((yp) =>
    isSameSpecies(yp.species, speciesName)
  );
  const clientContacts = (snapshot.clientContacts ?? []).filter((cc) =>
    isSameSpecies(cc.species, speciesName)
  );
  const waitlistEntries = (snapshot.waitlistEntries ?? []).filter((wl) =>
    isSameSpecies(wl.species, speciesName)
  );
  const animalReservations = (snapshot.animalReservations ?? []).filter((ar) =>
    isSameSpecies(ar.species, speciesName)
  );
  const woolHarvests = (snapshot.woolHarvests ?? []).filter(
    (wh) => isSameSpecies(wh.species, speciesName) || animalIds.has(wh.animalId)
  );
  const mileageLogs = (snapshot.mileageLogs ?? []).filter((ml) =>
    isSameSpecies(ml.species, speciesName)
  );
  const journalEntries = (snapshot.journalEntries ?? []).filter((je) =>
    isSameSpecies(je.species, speciesName)
  );
  const judgeClubs = (snapshot.judgeClubs ?? []).filter((jc) =>
    isSameSpecies(jc.species, speciesName)
  );
  const judgeAssignments = (snapshot.judgeAssignments ?? []).filter((ja) =>
    isSameSpecies(ja.species, speciesName)
  );
  const judgeExpenses = (snapshot.judgeExpenses ?? []).filter((jx) =>
    isSameSpecies(jx.species, speciesName)
  );

  return exportWorkspaceBackupJson(
    {
      settings: snapshot.settings,
      speciesProfiles: speciesProfile ? [speciesProfile] : [],
      animals,
      animalPhotos,
      cages,
      breedings,
      tasks,
      careLogs,
      shows,
      feedBatches,
      feedAllocations,
      ledgerEntries,
      processingLogs,
      youthProjectBooks,
      clientContacts,
      waitlistEntries,
      animalReservations,
      woolHarvests,
      mileageLogs,
      journalEntries,
      judgeClubs,
      judgeAssignments,
      judgeExpenses,
    },
    {
      backupScope: 'species',
      backupReason: options?.reason || 'manual',
      targetSpecies: speciesProfile?.name || speciesName,
    }
  );
}

/** Options for a 4x2 inch thermal cage card. */
export {
  buildPdfReadyWorkspaceSnapshot,
  generateThermalCageCardHtml,
} from './syncAndExports/thermalCageCard';
export type { ThermalCageCardOptions } from './syncAndExports/thermalCageCard';
