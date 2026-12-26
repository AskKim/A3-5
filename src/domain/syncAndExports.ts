/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Merges changes from several devices without losing any, and produces the export formats.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Multi-Device Conflict-Free Merge Engine & Open Export Serializers
 * (.json, .csv, this app's own formal pedigree print (.HTM), Thermal Labels, and PDF-Ready
 * Snapshots). That print is this app's document; there is no Evans Software exporter.
 *
 * CROSS-PLATFORM MIGRATION GUARDRAIL:
 * 100% pure TypeScript string/JSON/HTML builders with zero browser DOM (`window`, `document`)
 * calls so the exact same serializers run in React Native / Expo (`expo-file-system` / `expo-print`).
 */

import {
  AnimalPhoto,
  buildEmptyFallbackSettings,
  BACKUP_ENVELOPE_FORMAT_VERSION,
  WorkspaceSnapshot,
  WorkspaceSettings,
  CURRENT_BACKUP_SCHEMA_VERSION,
  collectSampleManagedAnimalIds,
  isAnimalArchived,
  isAnimalInHerd,
  isSampleTestingId,
  isSameSpecies,
  normalizeBreedScheduleOverrides,
  normalizeTargetWeightCurve,
  nowEpochMs,
  nowIsoUtc,
  SpeciesProfile,
  todayDateIso,
} from './models';

import { collectPreBirthDateWarnings } from './models/helpers';
import { sanitizeSpeciesMemo } from './speciesMemo';
import {
  canonicalJsonValue,
  slugifySegment,
} from './inputSanitization';
import {
  checkedBackupPayload,
  sealBackupPayload,
  BACKUP_MISMATCH_REFUSAL,
  BACKUP_UNSEALED_WARNING,
} from './backupIntegrity';

/**
 * Deterministic UUID + ISO-8601 `updatedAt` record merge helper.
 * When two devices edit records offline (e.g. via Google Drive, OneDrive, or SyncThing),
 * unique UUID records union cleanly and matching UUIDs keep whichever copy has the newer `updatedAt`.
 */
type MergeableRecord = { id: string; updatedAt: string; _rev?: number };

/**
 * Direction-independent record winner: higher `_rev` first (a skewed clock must not
 * beat a causally later edit), then newer `updatedAt`, then canonical content, so
 * A-merge-B and B-merge-A pick the same copy instead of each keeping its own.
 */
function compareMergeRecords(a: MergeableRecord, b: MergeableRecord): number {
  const revA = typeof a._rev === 'number' && Number.isFinite(a._rev) ? a._rev : 0;
  const revB = typeof b._rev === 'number' && Number.isFinite(b._rev) ? b._rev : 0;
  if (revA !== revB) return revA - revB;
  const timeA = a.updatedAt || '';
  const timeB = b.updatedAt || '';
  if (timeA !== timeB) return timeA < timeB ? -1 : 1;
  const jsonA = canonicalJsonValue(a);
  const jsonB = canonicalJsonValue(b);
  return jsonA === jsonB ? 0 : jsonA < jsonB ? -1 : 1;
}

function mergeByIdAndTimestamp<T extends MergeableRecord>(
  localList: T[],
  incomingList: T[]
): { merged: T[]; added: number; updated: number; kept: number } {
  const map = new Map<string, T>();
  for (const item of localList) {
    map.set(item.id, item);
  }

  let added = 0;
  let updated = 0;
  let kept = 0;

  for (const inc of incomingList) {
    if (!inc.id) continue;
    const existing = map.get(inc.id);
    if (!existing) {
      map.set(inc.id, inc);
      added++;
    } else if (compareMergeRecords(inc, existing) > 0) {
      map.set(inc.id, inc);
      updated++;
    } else {
      // The local copy won, so the file's copy was dropped. Saying nothing
      // here made an older import look like a no-op instead of a decision the keeper should see.
      kept++;
    }
  }

  // Sorted by id so collection order converges too, not just content.
  const merged = Array.from(map.values()).sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  return { merged, added, updated, kept };
}

/** Names unknown fields in backup records that have fixed columns and cannot keep them. */
function describeUnknownBackupFields(
  raw: Record<string, unknown>,
  snapshot: WorkspaceSnapshot
): string | null {
  const knownBase = new Set(
    'id _rev createdAt updatedAt warrenName earTag birthDateMillis bredDateMillis expectedDueDateMillis actualKindleDateMillis dueDateMillis dateMillis eventDateMillis entryDeadlineMillis deletedAtIso needsFixLater importShowName importShowAward offloadedColdKey offloadedAtIso calendarImport autoOffloadRetiredToOpfs feedTagPurgeWindowDays showShowBreederTerms lastBackupMeta lastRestoreMeta backupReminderSnoozedUntilMs unitType feedLotName feedStockRemaining feedStockUnit dailyRationNote feedLowThreshold maintenanceIntervalDays maintenanceTaskLabel lastMaintenanceDateIso juniorAgeMonths breedOverrides targetWeightCurve earNumberUniqueness recordStillbornOffspring startDateIso'.split(' ')
  );
  const parsedRoot = snapshot as unknown as Record<string, unknown>;
  const parts: string[] = [];
  for (const [collection, rows] of Object.entries(raw)) {
    const parsed = parsedRoot[collection];
    if (collection === 'settings' || collection === 'animals') continue;
    if (!Array.isArray(rows) || !Array.isArray(parsed)) continue;
    const known = new Set(knownBase);
    for (const row of parsed) {
      if (row && typeof row === 'object' && !Array.isArray(row)) {
        for (const key of Object.keys(row)) known.add(key);
      }
    }
    const unknown = new Set<string>();
    for (const row of rows) {
      if (!row || typeof row !== 'object' || Array.isArray(row)) continue;
      for (const key of Object.keys(row)) {
        if (known.has(key) || key === '__proto__' || key === 'constructor' || key === 'prototype') continue;
        unknown.add(key);
      }
    }
    if (unknown.size > 0) {
      const names = [...unknown].sort();
      const shown = names.slice(0, 5).join(', ');
      parts.push(`${collection} (${shown}${names.length > 5 ? `, and ${names.length - 5} more` : ''})`);
    }
  }
  if (parts.length === 0) return null;
  return `Some fields in the backup are not known to this version of the app and were not kept: ${parts.join('; ')}. Update the app if you need them.`;
}

function countOrphanPhotos(
  animals: WorkspaceSnapshot['animals'],
  photos: AnimalPhoto[]
): number {
  const ids = new Set(animals.map((a) => a.id));
  return photos.filter((photo) => !photo.animalId || !ids.has(photo.animalId)).length;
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
    const incIsNewer = compareMergeRecords(inc, existing) > 0;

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

  return { merged: Array.from(map.values()).sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)), added, updated };
}

/** Counts of rows added, updated and skipped by a snapshot merge. */
interface SyncMergeReport {
  snapshot: WorkspaceSnapshot;
  animalsAdded: number;
  animalsUpdated: number;
  /** Rows the file held that the local copy beat, so the merge can say it kept them. */
  animalsKeptNewer: number;
  /** Rows whose breed spelling was folded into the barn's own spelling. */
  breedsFolded: number;
  photosMerged: number;
  breedingsMerged: number;
  tasksMerged: number;
  /** Photos in the merged snapshot whose animal is not in the merged herd. */
  orphanPhotoCount: number;
}

/**
 * Merges an incoming `WorkspaceSnapshot` (from a shared cloud folder or peer device)
 * into the local snapshot using deterministic UUID + ISO-8601 `updatedAt` resolution.
 */
/**
 * Clamps every incoming `updatedAt`/`memoUpdatedAt` stamp to now. A future-dated stamp
 * (year 9999, a wrong device clock, a crafted file) would otherwise win this merge and
 * every later one, silently discarding every real local edit forever. Clamped to the
 * merge instant, the row can still win once, and the next real edit beats it.
 */
function clampFutureStamps(incoming: WorkspaceSnapshot): WorkspaceSnapshot {
  const nowIso = new Date().toISOString();
  const fix = (record: Record<string, unknown>) => {
    for (const key of ['updatedAt', 'memoUpdatedAt']) {
      if (typeof record[key] === 'string' && (record[key] as string) > nowIso) {
        record = { ...record, [key]: nowIso };
      }
    }
    return record;
  };
  return Object.fromEntries(
    Object.entries(incoming).map(([key, value]) => [
      key,
      Array.isArray(value)
        ? value.map((item) => (item && typeof item === 'object' ? fix(item) : item))
        : value && typeof value === 'object'
          ? fix(value as Record<string, unknown>)
          : value,
    ])
  ) as WorkspaceSnapshot;
}

export function mergeWorkspaceSnapshots(
  local: WorkspaceSnapshot,
  incomingRaw: WorkspaceSnapshot
): SyncMergeReport {
  const incoming = clampFutureStamps(incomingRaw);
  const settings =
    incoming.settings && compareMergeRecords(
      { ...incoming.settings, id: 'settings' },
      { ...local.settings, id: 'settings' }
    ) > 0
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
      (cleanIncMemoTs === prevMemoTs && cleanIncText > prevText);

    const winnerMemo = pickIncomingMemo
      ? { memoText: cleanIncText, memoUpdatedAt: cleanIncMemoTs }
      : { memoText: prevText, memoUpdatedAt: prevMemoTs };

    // Same species, different ids: the smaller id wins on both devices, or each
    // side keeps its own and the profiles never converge.
    const convergedSpeciesId = prev.id < incSp.id ? prev.id : incSp.id;
    if (compareMergeRecords(incSp, prev) > 0) {
      speciesByName.set(key, {
        ...incSp,
        id: convergedSpeciesId,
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
        id: convergedSpeciesId,
        ...winnerMemo,
        targetWeightCurve:
          normalizeTargetWeightCurve(prev.targetWeightCurve).length > 0
            ? normalizeTargetWeightCurve(prev.targetWeightCurve)
            : cleanIncTargetCurve,
      });
    }
  }

  // One breed spelled two ways ("New Zealand Red" and "new zealand RED") grew a second row in the
  // breed list, and nothing said why. A merge folds both sides to one canonical spelling (below);
  // a replace keeps the file's words, because the file is the whole workspace.
  const breedSpellings = new Map<string, string>();
  const breedVariants = new Map<string, Set<string>>();
  for (const a of [...local.animals, ...incoming.animals]) {
    const breed = a.breed.trim();
    if (!breed) continue;
    const key = `${a.species.trim().toLowerCase()}|${breed.toLowerCase()}`;
    const variants = breedVariants.get(key) ?? new Set<string>();
    variants.add(breed);
    breedVariants.set(key, variants);
    const current = breedSpellings.get(key);
    // Smallest spelling (code-unit order) on both devices: adopting the local
    // spelling made the result depend on merge direction forever.
    if (!current || breed < current) breedSpellings.set(key, breed);
  }
  // The toast says "N breed spelling(s) folded", so count spellings, not animals.
  const breedsFolded = [...breedVariants.values()].filter((v) => v.size > 1).length;
  const foldBreed = <T extends { species: string; breed: string }>(a: T): T => {
    const canonical = breedSpellings.get(`${a.species.trim().toLowerCase()}|${a.breed.trim().toLowerCase()}`);
    return canonical && canonical !== a.breed ? { ...a, breed: canonical } : a;
  };
  const localAnimals = local.animals.map(foldBreed);
  const incomingAnimals = incoming.animals.map(foldBreed);

  const animalsRes = mergeByIdAndTimestamp(localAnimals, incomingAnimals);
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
    animalsKeptNewer: animalsRes.kept,
    breedsFolded,
    photosMerged: animalPhotosRes.added + animalPhotosRes.updated,
    breedingsMerged: breedingsRes.added + breedingsRes.updated,
    tasksMerged: tasksRes.added + tasksRes.updated,
    orphanPhotoCount: countOrphanPhotos(animalsRes.merged, animalPhotosRes.merged),
  };
}

/** What one merge added to the herd, in the numbers the import toast is allowed to print. */
interface PlatformImportGained {
  readonly animals: number;
  readonly parentLinks: number;
  readonly weights: number;
  readonly breedings: number;
  readonly careJournalEntries: number;
}

/** Rows of one collection the write added: an id the workspace already held is not a new record. */
function countAddedRows(
  before: ReadonlyArray<{ id: string }>,
  after: ReadonlyArray<{ id: string }>
): number {
  const known = new Set(before.map((row) => row.id));
  let added = 0;
  for (const row of after) if (!known.has(row.id)) added += 1;
  return added;
}

/** Sire and dam links a snapshot holds, counting only parents it also holds. */
function countHeldParentLinks(
  animals: WorkspaceSnapshot['animals'],
  ids: ReadonlySet<string>
): number {
  let links = 0;
  for (const animal of animals) {
    if (animal.sireId && ids.has(animal.sireId)) links += 1;
    if (animal.damId && ids.has(animal.damId)) links += 1;
  }
  return links;
}

/**
 * What one merge added to the herd, counted from the two snapshots rather than from the file's
 * rows: a second import of the same file adds nothing and answers zero. A weight a spreadsheet
 * stores on the animal makes no care entry, so it gets its own number here; a weight the write did
 * not fill in or change adds none.
 *
 * It lives in this module, beside `mergeWorkspaceSnapshots`, because that is the chunk an import
 * already loads before it words its receipt: the sentence costs the entry chunk nothing, and the
 * toast never waits on a chunk load to show it.
 */
export function countPlatformImportGained(
  before: WorkspaceSnapshot,
  after: WorkspaceSnapshot
): PlatformImportGained {
  const weightBefore = new Map(before.animals.map((animal) => [animal.id, animal.weightGrams]));
  const idsAfter = new Set(after.animals.map((animal) => animal.id));
  let weights = 0;
  for (const animal of after.animals) {
    if (animal.weightGrams > 0 && weightBefore.get(animal.id) !== animal.weightGrams) weights += 1;
  }
  return {
    animals: countAddedRows(before.animals, after.animals),
    parentLinks: Math.max(
      0,
      countHeldParentLinks(after.animals, idsAfter) -
        countHeldParentLinks(before.animals, new Set(weightBefore.keys()))
    ),
    weights,
    breedings: countAddedRows(before.breedings, after.breedings),
    careJournalEntries: countAddedRows(before.careLogs, after.careLogs),
  };
}

/** Every collection the hub's merge button may add to; the preview names these as its records. */
export function countPlatformImportAddedRecords(
  before: WorkspaceSnapshot,
  after: WorkspaceSnapshot
): number {
  const pairs: Array<[ReadonlyArray<{ id: string }>, ReadonlyArray<{ id: string }>]> = [
    [before.breedings, after.breedings],
    [before.careLogs, after.careLogs],
    [before.tasks, after.tasks],
    [before.cages, after.cages],
    [before.shows, after.shows],
  ];
  return pairs.reduce((total, [b, a]) => total + countAddedRows(b, a), 0);
}

function countOf(count: number, one: string, many: string): string {
  return `${count} ${count === 1 ? one : many}`;
}

/**
 * The sentence a keeper reads after a merge. Every number is something the write added, and every
 * zero names what it is zero of in the words the screens use (`care journal`, not `logs`), so a
 * keeper is never told zero while the data moved.
 */
export function describePlatformImportComplete(
  platformName: string,
  gained: PlatformImportGained,
  matchedExisting = 0
): string {
  if (gained.animals === 0 && matchedExisting > 0) {
    const extra: string[] = [];
    if (gained.parentLinks > 0) {
      extra.push(countOf(gained.parentLinks, 'parent link', 'parent links'));
    }
    if (gained.weights > 0) {
      extra.push(`${countOf(gained.weights, 'weight', 'weights')} saved on the animals`);
    }
    if (gained.breedings > 0) extra.push(countOf(gained.breedings, 'breeding', 'breedings'));
    if (gained.careJournalEntries > 0) {
      extra.push(countOf(gained.careJournalEntries, 'care journal entry', 'care journal entries'));
    }
    return (
      `${platformName} import complete: ${countOf(matchedExisting, 'row', 'rows')} ` +
      `matched to animals already in your herd; no new animals added` +
      `${extra.length > 0 ? `; ${extra.join(', ')}` : ''}`
    );
  }
  return (
    `${platformName} import complete: ${countOf(gained.animals, 'new animal', 'new animals')} ` +
    `(${countOf(gained.parentLinks, 'parent link', 'parent links')}), ` +
    `${countOf(gained.weights, 'weight', 'weights')} saved on the animals, ` +
    `${countOf(gained.breedings, 'breeding', 'breedings')}, ` +
    `${countOf(gained.careJournalEntries, 'care journal entry', 'care journal entries')}`
  );
}

/** Why a per-species backup is being written. */
export type SpeciesBackupReason =
  | 'manual'
  | 'pre-remove-species'
  | 'pre-remove-non-testing'
  | 'pre-delete-all';

/** The one plain line that says where a transfer file's species memo came from. */
const TRANSFER_MEMO_SOURCE_LINE = 'Species memo from the transfer file:';

/** The label on the imported animal's own notes when a transfer file adds a note beside them. */
const TRANSFER_ANIMAL_OWN_NOTES_LINE = "This animal's notes:";

/**
 * Moves an Animal Transfer File's species memo out of the species Memo Pad and onto the imported
 * animal's own notes, as a labeled note that says where it came from. The species Memo Pad is
 * the keeper's own list, so a transfer file never writes into it and never overwrites it. When
 * the animal already holds notes of its own, both stay, each labeled. Nothing is dropped.
 */
function moveTransferSpeciesMemoToAnimalNote(
  snapshot: WorkspaceSnapshot
): WorkspaceSnapshot {
  const memoBySpecies = new Map<string, string>();
  for (const sp of snapshot.speciesProfiles) {
    const text = sanitizeSpeciesMemo(sp.memoText).trim();
    if (text) memoBySpecies.set(sp.name.trim().toLowerCase(), text);
  }
  if (memoBySpecies.size === 0) return snapshot;
  const speciesProfiles = snapshot.speciesProfiles.map((sp) =>
    sp.memoText || sp.memoUpdatedAt ? { ...sp, memoText: '', memoUpdatedAt: '' } : sp
  );
  const animals = snapshot.animals.map((animal) => {
    const memo = memoBySpecies.get(animal.species.trim().toLowerCase());
    if (!memo) return animal;
    const own = (animal.notes ?? '').trim();
    if (own.includes(TRANSFER_MEMO_SOURCE_LINE)) return animal;
    const noteBlock = `${TRANSFER_MEMO_SOURCE_LINE}\n${memo}`;
    const notes = own ? `${TRANSFER_ANIMAL_OWN_NOTES_LINE}\n${own}\n${noteBlock}` : noteBlock;
    return { ...animal, notes };
  });
  return { ...snapshot, speciesProfiles, animals };
}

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

  const activeAnimalsCount = sortedAnimals.filter((a) => isAnimalInHerd(a)).length;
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
 * Snapshot for a backup that excludes sample data. Removes sample-managed animals (built-in
 * samples and any animal with a sample parent) and sample rows, keeping the keeper's own records.
 */
export function stripSampleDataFromSnapshot(snapshot: WorkspaceSnapshot): WorkspaceSnapshot {
  const managedIds = collectSampleManagedAnimalIds(snapshot.animals);
  const removedBreedings = new Set<string>();
  for (const b of snapshot.breedings) if (isSampleTestingId(b.id)) removedBreedings.add(b.id);
  const removedBatches = new Set<string>();
  for (const f of snapshot.feedBatches ?? []) if (isSampleTestingId(f.id)) removedBatches.add(f.id);
  const ts = nowIsoUtc();
  const keep = <T extends { id: string }>(rows: readonly T[] | undefined): T[] =>
    (rows ?? []).filter((r) => !isSampleTestingId(r.id));
  const animals = snapshot.animals
    .filter((a) => !managedIds.has(a.id))
    .map((a) => {
      const clearSire = Boolean(a.sireId && managedIds.has(a.sireId));
      const clearDam = Boolean(a.damId && managedIds.has(a.damId));
      if (!clearSire && !clearDam) return a;
      return {
        ...a,
        sireId: clearSire ? '' : a.sireId,
        damId: clearDam ? '' : a.damId,
        updatedAt: ts,
      };
    });
  const animalPhotos = (snapshot.animalPhotos ?? []).filter(
    (p) => !isSampleTestingId(p.id) && !managedIds.has(p.animalId)
  );
  const cages = keep(snapshot.cages);
  const breedings = snapshot.breedings.filter((b) => !removedBreedings.has(b.id));
  const tasks = keep(snapshot.tasks).filter(
    (t) =>
      !(t.linkedAnimalId && managedIds.has(t.linkedAnimalId)) &&
      !(t.linkedBreedingId && removedBreedings.has(t.linkedBreedingId))
  );
  const careLogs = keep(snapshot.careLogs).filter((l) => !managedIds.has(l.animalId));
  const shows = keep(snapshot.shows).map((s) => {
    const enteredAnimalIds = s.enteredAnimalIds.filter((id) => !managedIds.has(id));
    if (enteredAnimalIds.length === s.enteredAnimalIds.length) return s;
    return { ...s, enteredAnimalIds, updatedAt: ts };
  });
  const feedBatches = (snapshot.feedBatches ?? []).filter((f) => !removedBatches.has(f.id));
  const feedAllocations = keep(snapshot.feedAllocations).filter(
    (fa) => !removedBatches.has(fa.feedBatchId)
  );
  const woolHarvests = keep(snapshot.woolHarvests).filter(
    (wh) => !managedIds.has(wh.animalId)
  );
  return {
    ...snapshot,
    animals,
    animalPhotos,
    cages,
    breedings,
    tasks,
    careLogs,
    shows,
    feedBatches,
    feedAllocations,
    ledgerEntries: keep(snapshot.ledgerEntries),
    processingLogs: keep(snapshot.processingLogs),
    youthProjectBooks: keep(snapshot.youthProjectBooks),
    clientContacts: keep(snapshot.clientContacts),
    waitlistEntries: keep(snapshot.waitlistEntries),
    animalReservations: keep(snapshot.animalReservations),
    woolHarvests,
    mileageLogs: keep(snapshot.mileageLogs),
    journalEntries: keep(snapshot.journalEntries),
    judgeClubs: keep(snapshot.judgeClubs),
    judgeAssignments: keep(snapshot.judgeAssignments),
    judgeExpenses: keep(snapshot.judgeExpenses),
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
    /** Marks a single-animal transfer file so the receiving door can name the shape it reads. */
    transferShape?: 'single-animal';
    /** False leaves sample animals (and any animal with a sample parent) out of the backup. */
    includeSampleData?: boolean;
  }
): string {
  const source = extraMeta?.includeSampleData === false ? stripSampleDataFromSnapshot(snapshot) : snapshot;
  const { headerPayload, exportedSpeciesProfiles, sortedAnimals } =
    buildWorkspaceBackupEnvelopeContext(source, extraMeta);

  const payload = {
    ...headerPayload,
    speciesProfiles: exportedSpeciesProfiles,
    animals: sortedAnimals,
    animalPhotos: source.animalPhotos ?? [],
    cages: source.cages,
    breedings: source.breedings,
    tasks: source.tasks,
    careLogs: source.careLogs,
    shows: source.shows,
    feedBatches: source.feedBatches ?? [],
    feedAllocations: source.feedAllocations ?? [],
    ledgerEntries: source.ledgerEntries ?? [],
    processingLogs: source.processingLogs ?? [],
    youthProjectBooks: source.youthProjectBooks ?? [],
    clientContacts: source.clientContacts ?? [],
    waitlistEntries: source.waitlistEntries ?? [],
    animalReservations: source.animalReservations ?? [],
    woolHarvests: source.woolHarvests ?? [],
    mileageLogs: source.mileageLogs ?? [],
    journalEntries: source.journalEntries ?? [],
    judgeClubs: source.judgeClubs ?? [],
    judgeAssignments: source.judgeAssignments ?? [],
    judgeExpenses: source.judgeExpenses ?? [],
  };
  return JSON.stringify(sealBackupPayload(payload), null, 2);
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
    includeSampleData?: boolean;
  },
  chunkTargetChars: number = JSON_STREAM_CHUNK_TARGET_CHARS
): Generator<string, void, unknown> {
  const targetChars = Math.max(4096, chunkTargetChars);
  const source = extraMeta?.includeSampleData === false ? stripSampleDataFromSnapshot(snapshot) : snapshot;
  const { headerPayload, exportedSpeciesProfiles, sortedAnimals } =
    buildWorkspaceBackupEnvelopeContext(source, extraMeta);

  const sections: ReadonlyArray<{ key: string; items: readonly unknown[] }> = [
    { key: 'speciesProfiles', items: exportedSpeciesProfiles },
    { key: 'animals', items: sortedAnimals },
    { key: 'animalPhotos', items: source.animalPhotos ?? [] },
    { key: 'cages', items: source.cages },
    { key: 'breedings', items: source.breedings },
    { key: 'tasks', items: source.tasks },
    { key: 'careLogs', items: source.careLogs },
    { key: 'shows', items: source.shows },
    { key: 'feedBatches', items: source.feedBatches ?? [] },
    { key: 'feedAllocations', items: source.feedAllocations ?? [] },
    { key: 'ledgerEntries', items: source.ledgerEntries ?? [] },
    { key: 'processingLogs', items: source.processingLogs ?? [] },
    { key: 'youthProjectBooks', items: source.youthProjectBooks ?? [] },
    { key: 'clientContacts', items: source.clientContacts ?? [] },
    { key: 'waitlistEntries', items: source.waitlistEntries ?? [] },
    { key: 'animalReservations', items: source.animalReservations ?? [] },
    { key: 'woolHarvests', items: source.woolHarvests ?? [] },
    { key: 'mileageLogs', items: source.mileageLogs ?? [] },
    { key: 'journalEntries', items: source.journalEntries ?? [] },
    { key: 'judgeClubs', items: source.judgeClubs ?? [] },
    { key: 'judgeAssignments', items: source.judgeAssignments ?? [] },
    { key: 'judgeExpenses', items: source.judgeExpenses ?? [] },
  ];

  const sealable = {
    ...headerPayload,
    speciesProfiles: exportedSpeciesProfiles,
    animals: sortedAnimals,
    animalPhotos: source.animalPhotos ?? [],
    cages: source.cages,
    breedings: source.breedings,
    tasks: source.tasks,
    careLogs: source.careLogs,
    shows: source.shows,
    feedBatches: source.feedBatches ?? [],
    feedAllocations: source.feedAllocations ?? [],
    ledgerEntries: source.ledgerEntries ?? [],
    processingLogs: source.processingLogs ?? [],
    youthProjectBooks: source.youthProjectBooks ?? [],
    clientContacts: source.clientContacts ?? [],
    waitlistEntries: source.waitlistEntries ?? [],
    animalReservations: source.animalReservations ?? [],
    woolHarvests: source.woolHarvests ?? [],
    mileageLogs: source.mileageLogs ?? [],
    journalEntries: source.journalEntries ?? [],
    judgeClubs: source.judgeClubs ?? [],
    judgeAssignments: source.judgeAssignments ?? [],
    judgeExpenses: source.judgeExpenses ?? [],
  };
  const sealed = sealBackupPayload(sealable);
  const headerWithSeal = {
    ...headerPayload,
    _backupByteLength: sealed._backupByteLength,
    _backupSha256: sealed._backupSha256,
  };
  const headerJson = JSON.stringify(headerWithSeal, null, 2);
  let buffer = headerJson.slice(0, -1).trimEnd() + ',\n';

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
): {
  snapshot: WorkspaceSnapshot;
  declaredSchemaVersion: number | null;
  /** Things the file held that could not be read as written, in keeper-facing words. */
  readWarnings: string[];
  /** 'single-animal' when the file marks itself as an Animal Transfer File, else null. */
  transferShape: 'single-animal' | null;
} {
  // A backup re-saved by a Windows editor starts with a UTF-8 BOM, which `JSON.parse` rejects: the
  // user only sees "not valid JSON" for a file that is otherwise perfectly intact.
  const { raw, declaredSchemaVersion } = parseWorkspaceBackupHeader(jsonText);
  const integrity = checkedBackupPayload(raw);
  if (integrity === 'mismatch') {
    throw new Error(BACKUP_MISMATCH_REFUSAL);
  }
  const ts = nowIsoUtc();

  const settings = parseWorkspaceBackupSettings(raw, fallbackSettings, ts);
  const speciesProfiles = parseWorkspaceBackupSpeciesProfiles(raw, ts);
  const readWarnings: string[] = [];
  if (integrity === 'unsealed') readWarnings.push(BACKUP_UNSEALED_WARNING);
  const animals = parseWorkspaceBackupAnimals(raw, ts, readWarnings);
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
  const unknownFieldWarning = describeUnknownBackupFields(raw, snapshot);
  if (unknownFieldWarning) readWarnings.push(unknownFieldWarning);
  const transferShape = raw.transferShape === 'single-animal' ? 'single-animal' : null;
  // An Animal Transfer File carries the sender's species memo, which is their scratch pad. It
  // never lands in the receiver's species Memo Pad: it becomes a labeled note on the imported
  // animal instead, beside the animal's own note when it has one.
  const arrivedSnapshot = transferShape === 'single-animal' ? moveTransferSpeciesMemoToAnimalNote(snapshot) : snapshot;
  readWarnings.push(...collectPreBirthDateWarnings(arrivedSnapshot));
  return {
    snapshot: arrivedSnapshot,
    declaredSchemaVersion,
    readWarnings,
    transferShape,
  };
}

export {
  buildCleanCsvExportFileName,
  escapeCsvCell,
  exportAnimalsCsv,
  exportBreedingsCsv,
  BREEDING_CSV_HEADERS,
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

export {
  buildFormalPedigreeFileName,
  generateFormalPedigreeHtml,
  buildDefaultBreederContactLine,
  buildBlankPedigreeTemplateFileName,
  generateBlankPedigreeHtml,
  buildEffectivePedigreePrintOptions,
} from './syncExportBuilders';
export type {
  PedigreePrintOrientation,
  PedigreePrintOptions,
  BlankPedigreeTemplateOptions,
} from './syncExportBuilders';

/** One two-digit number field, zero-padded for dates and times. */
export const padTwoDigits = (n: number): string => `${n}`.padStart(2, '0');

export function formatTimestampedBackupSlug(date: Date = new Date(nowEpochMs())): string {
  return `${date.getFullYear()}-${padTwoDigits(date.getMonth() + 1)}-${padTwoDigits(date.getDate())}-${padTwoDigits(date.getHours())}${padTwoDigits(date.getMinutes())}${padTwoDigits(date.getSeconds())}`;
}

/**
 * Single-animal transfer file: one animal's record, photos, tasks and care rows in a standard
 * backup JSON, carrying the source's real settings and species stamps so a merge keeps the
 * receiving herd's own newer settings and memo.
 */
export function buildSingleAnimalTransferJson(snapshot: WorkspaceSnapshot, animalId: string): string {
  const animal = snapshot.animals.find((a) => a.id === animalId);
  if (!animal) throw new Error('Select an animal to export a single-animal transfer file.');
  return exportWorkspaceBackupJson({
    settings: {
      ...buildEmptyFallbackSettings(),
      workspaceName: snapshot.settings.workspaceName,
      breederName: snapshot.settings.breederName,
      updatedAt: snapshot.settings.updatedAt,
    },
    speciesProfiles: snapshot.speciesProfiles.filter((sp) =>
      isSameSpecies(sp.name, animal.species)
    ),
    animals: [animal],
    animalPhotos: (snapshot.animalPhotos ?? [])
      .filter((p) => p.animalId === animal.id && Boolean(p.dataUrl || p.thumbnailDataUrl))
      .map((p) => ({ ...p, dataUrl: p.dataUrl || p.thumbnailDataUrl })),
    cages: [],
    breedings: [],
    tasks: snapshot.tasks.filter((t) => t.linkedAnimalId === animal.id),
    careLogs: snapshot.careLogs.filter((l) => l.animalId === animal.id),
    shows: [],
    feedBatches: [],
    feedAllocations: [],
    ledgerEntries: [],
    processingLogs: [],
    youthProjectBooks: [],
    clientContacts: [],
    waitlistEntries: [],
    animalReservations: [],
    woolHarvests: [],
    mileageLogs: [],
    journalEntries: [],
    judgeClubs: [],
    judgeAssignments: [],
    judgeExpenses: [],
  }, { transferShape: 'single-animal' });
}

/** Options for a 4x2 inch thermal cage card. */
export {
  buildPdfReadyWorkspaceSnapshot,
  generateThermalCageCardHtml,
} from './syncAndExports/thermalCageCard';
export type { ThermalCageCardOptions } from './syncAndExports/thermalCageCard';

// Shares this lazy chunk's existing chunk edges for the breeding pairing-edit write.
export { default } from './breedingPairingEdit';
