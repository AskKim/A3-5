/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Replays another device's queued changes into this workspace field by field, and records a conflict when both sides edited the same field.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The merge half of `src/domain/syncOutbox.ts`, moved verbatim: the per-entity labels, the collection
 * cloning helper and `mergeDeltaOperations` with its 23-case apply switch, conflict detection, revision
 * supersede rules and the sorted merged operation list. `syncOutbox.ts` re-exports it, so no call site moved.
 */
import {
  Animal,
  AnimalPhoto,
  AnimalReservation,
  WorkspaceSnapshot,
  JournalEntry,
  WorkspaceSettings,
  WorkspaceTask,
  BreedingRecord,
  CageLocation,
  CareLog,
  ClientContact,
  FeedAllocation,
  FeedBatch,
  generateUuid,
  JudgeAssignment,
  JudgeClubContact,
  JudgeExpense,
  LedgerEntry,
  MileageLog,
  normalizeBreedScheduleOverrides,
  nowIsoUtc,
  ProcessingLog,
  ShowEvent,
  SpeciesProfile,
  WaitlistEntry,
  WoolHarvest,
  YouthProjectBook,
} from '../models';
import { normalizeShowResults, mergeEnteredAnimalIdsWithResults } from '@askkim/pedigree-shows/showResults';
import { sanitizeSpeciesMemo } from '../speciesMemo';
import {
  canonicalJsonValue,
  isAllowedSyncField,
  isValidSyncOperation,
  MAX_DELTA_OPERATIONS,
  sanitizeCustomColors,
  sanitizeSafeRasterImageDataUrl,
  type SyncEntityType,
  type SyncOperation,
} from '../inputSanitization';
import type { SyncConflictEntry } from './conflictTypes';
import { compareSameEntitySyncOperations, compareSyncOperations } from './diffing';

/** Outcome of merging a peer delta: applied, skipped and conflicts. */
interface DeltaMergeResult {
  nextSnapshot: WorkspaceSnapshot;
  mergedOperations: SyncOperation[];
  newConflicts: SyncConflictEntry[];
  appliedOpCount: number;
}

function labelForEntity(
  type: SyncEntityType,
  uuid: string,
  snapshot: WorkspaceSnapshot
): string {
  if (type === 'animal') {
    const a = snapshot.animals.find((x) => x.id === uuid);
    return a ? `${a.name}${a.tattoo ? ` (${a.tattoo})` : ''}` : uuid;
  }
  if (type === 'breeding') {
    const b = snapshot.breedings.find((x) => x.id === uuid);
    return b ? `${b.damName} × ${b.sireName}` : uuid;
  }
  if (type === 'task') {
    const t = snapshot.tasks.find((x) => x.id === uuid);
    return t ? t.title : uuid;
  }
  if (type === 'species') {
    const s = snapshot.speciesProfiles.find((x) => x.id === uuid);
    return s ? s.name : uuid;
  }
  if (type === 'feedBatch') {
    const f = (snapshot.feedBatches ?? []).find((x) => x.id === uuid);
    return f ? `${f.brand ? `${f.brand} ` : ''}${f.productName}${f.lotNumber ? ` (Lot ${f.lotNumber})` : ''}` : uuid;
  }
  if (type === 'feedAllocation') {
    const fa = (snapshot.feedAllocations ?? []).find((x) => x.id === uuid);
    return fa ? `${fa.targetLabel || fa.targetType} (${fa.quantity} ${fa.unit})` : uuid;
  }
  if (type === 'ledgerEntry') {
    const le = (snapshot.ledgerEntries ?? []).find((x) => x.id === uuid);
    return le ? le.title : uuid;
  }
  if (type === 'processingLog') {
    const pl = (snapshot.processingLogs ?? []).find((x) => x.id === uuid);
    return pl ? pl.title : uuid;
  }
  if (type === 'youthProjectBook') {
    const yp = (snapshot.youthProjectBooks ?? []).find((x) => x.id === uuid);
    return yp ? yp.projectTitle : uuid;
  }
  if (type === 'clientContact') {
    const cc = (snapshot.clientContacts ?? []).find((x) => x.id === uuid);
    return cc ? cc.fullName : uuid;
  }
  if (type === 'waitlistEntry') {
    const wl = (snapshot.waitlistEntries ?? []).find((x) => x.id === uuid);
    return wl ? `${wl.clientName || 'Waitlist'} (#${wl.priorityRank})` : uuid;
  }
  if (type === 'animalReservation') {
    const ar = (snapshot.animalReservations ?? []).find((x) => x.id === uuid);
    return ar ? `${ar.agreementNumber || ar.clientName || uuid}` : uuid;
  }
  if (type === 'woolHarvest') {
    const wh = (snapshot.woolHarvests ?? []).find((x) => x.id === uuid);
    return wh ? `Wool Harvest (${wh.harvestDateIso})` : uuid;
  }
  if (type === 'mileageLog') {
    const ml = (snapshot.mileageLogs ?? []).find((x) => x.id === uuid);
    return ml ? `${ml.purpose} (${ml.dateIso})` : uuid;
  }
  if (type === 'journalEntry') {
    const je = (snapshot.journalEntries ?? []).find((x) => x.id === uuid);
    return je ? je.title || `Journal (${je.entryDateIso})` : uuid;
  }
  if (type === 'judgeClub') {
    const jc = (snapshot.judgeClubs ?? []).find((x) => x.id === uuid);
    return jc ? jc.clubName : uuid;
  }
  if (type === 'judgeAssignment') {
    const ja = (snapshot.judgeAssignments ?? []).find((x) => x.id === uuid);
    return ja ? `${ja.showName} (${ja.showDateIso})` : uuid;
  }
  if (type === 'judgeExpense') {
    const jx = (snapshot.judgeExpenses ?? []).find((x) => x.id === uuid);
    return jx ? `${jx.description} (${jx.dateIso})` : uuid;
  }
  if (type === 'settings') return 'App Settings';
  return uuid;
}

function getCollectionMap<T extends { id: string }>(items: T[]): Map<string, T> {
  return new Map(items.map((item) => [item.id, { ...item }]));
}


/** Inline-image fields a peer delta may carry; anything else in them is refused. */
const MEDIA_FIELDS: Record<string, ReadonlySet<string>> = {
  photo: new Set(['dataUrl', 'thumbnailDataUrl']),
  settings: new Set(['breederLogoDataUrl']),
  feedBatch: new Set(['tagPhotoDataUrl', 'tagPhotoThumbnailDataUrl']),
  ledgerEntry: new Set(['receiptPhotoDataUrl', 'receiptPhotoThumbnailDataUrl']),
};

function sanitizeMediaValue(
  entityType: string,
  fieldName: string,
  value: unknown
): { ok: boolean; value: unknown } {
  if (!MEDIA_FIELDS[entityType]?.has(fieldName)) return { ok: true, value };
  if (value == null || value === '') return { ok: true, value: '' };
  const safe = sanitizeSafeRasterImageDataUrl(value);
  return safe ? { ok: true, value: safe } : { ok: false, value };
}

/**
 * Replays incoming worker delta operations into `localSnapshot` at the individual FIELD level.
 * Additive logs (`__create__` on careLogs, breedings, tasks, shows, animals, cages, photos)
 * merge non-destructively via set union; distinct field edits merge cleanly; and exact
 * same-field collisions across two distinct workers log a reversible `SyncConflictEntry`.
 */
export function mergeDeltaOperations(
  localSnapshot: WorkspaceSnapshot,
  existingOps: SyncOperation[],
  incomingOps: SyncOperation[],
  _localDeviceId: string
): DeltaMergeResult {
  if (incomingOps.length > MAX_DELTA_OPERATIONS) {
    throw new Error(
      `Delta sync payload contains ${incomingOps.length.toLocaleString('en-US')} operations, exceeding the rational limit of ${MAX_DELTA_OPERATIONS.toLocaleString('en-US')}. Import a full backup .ZIP instead.`
    );
  }

  const byOpId = new Map<string, SyncOperation>();
  for (const op of existingOps) {
    if (isValidSyncOperation(op)) byOpId.set(op.op_id, op);
  }

  const unseenIncoming: SyncOperation[] = [];
  for (const op of incomingOps) {
    if (!isValidSyncOperation(op)) continue;
    if (!byOpId.has(op.op_id)) {
      byOpId.set(op.op_id, op);
      unseenIncoming.push(op);
    }
  }

  if (unseenIncoming.length === 0) {
    return {
      nextSnapshot: localSnapshot,
      mergedOperations: Array.from(byOpId.values()).sort(compareSyncOperations),
      newConflicts: [],
      appliedOpCount: 0,
    };
  }

  const allOpsSorted = Array.from(byOpId.values()).sort(compareSyncOperations);

  const animals = getCollectionMap<Animal>(localSnapshot.animals);
  const photos = getCollectionMap<AnimalPhoto>(localSnapshot.animalPhotos ?? []);
  const cages = getCollectionMap<CageLocation>(localSnapshot.cages);
  const breedings = getCollectionMap<BreedingRecord>(localSnapshot.breedings);
  const tasks = getCollectionMap<WorkspaceTask>(localSnapshot.tasks);
  const careLogs = getCollectionMap<CareLog>(localSnapshot.careLogs);
  const shows = getCollectionMap<ShowEvent>(localSnapshot.shows);
  const feedBatches = getCollectionMap<FeedBatch>(localSnapshot.feedBatches ?? []);
  const feedAllocations = getCollectionMap<FeedAllocation>(localSnapshot.feedAllocations ?? []);
  const ledgerEntries = getCollectionMap<LedgerEntry>(localSnapshot.ledgerEntries ?? []);
  const processingLogs = getCollectionMap<ProcessingLog>(localSnapshot.processingLogs ?? []);
  const youthProjectBooks = getCollectionMap<YouthProjectBook>(localSnapshot.youthProjectBooks ?? []);
  const clientContacts = getCollectionMap<ClientContact>(localSnapshot.clientContacts ?? []);
  const waitlistEntries = getCollectionMap<WaitlistEntry>(localSnapshot.waitlistEntries ?? []);
  const animalReservations = getCollectionMap<AnimalReservation>(localSnapshot.animalReservations ?? []);
  const woolHarvests = getCollectionMap<WoolHarvest>(localSnapshot.woolHarvests ?? []);
  const mileageLogs = getCollectionMap<MileageLog>(localSnapshot.mileageLogs ?? []);
  const journalEntries = getCollectionMap<JournalEntry>(localSnapshot.journalEntries ?? []);
  const judgeClubs = getCollectionMap<JudgeClubContact>(localSnapshot.judgeClubs ?? []);
  const judgeAssignments = getCollectionMap<JudgeAssignment>(localSnapshot.judgeAssignments ?? []);
  const judgeExpenses = getCollectionMap<JudgeExpense>(localSnapshot.judgeExpenses ?? []);
  const speciesProfiles = getCollectionMap<SpeciesProfile>(localSnapshot.speciesProfiles);
  let settings: WorkspaceSettings = { ...localSnapshot.settings };

  // Track the winning op per (entity_type, entity_uuid, field_name) to detect collisions.
  // Only validated existing ops seed it: a malformed stored op must not block real edits.
  const lastFieldOp = new Map<string, SyncOperation>();
  const tombstones = new Map<string, SyncOperation>();
  const priorFieldOps = new Map<string, SyncOperation[]>();
  for (const op of existingOps) {
    if (!isValidSyncOperation(op)) continue;
    const key = `${op.entity_type}::${op.entity_uuid}::${op.field_name}`;
    const prev = lastFieldOp.get(key);
    if (!prev || compareSameEntitySyncOperations(prev, op) < 0) {
      lastFieldOp.set(key, op);
    }
    const entityKey = `${op.entity_type}::${op.entity_uuid}`;
    if (op.field_name === '__delete__') {
      const prevTomb = tombstones.get(entityKey);
      if (!prevTomb || compareSameEntitySyncOperations(prevTomb, op) < 0) tombstones.set(entityKey, op);
    } else if (op.field_name !== '__create__') {
      const list = priorFieldOps.get(entityKey) ?? [];
      list.push(op);
      priorFieldOps.set(entityKey, list);
    }
  }

  const newConflicts: SyncConflictEntry[] = [];
  let appliedOpCount = 0;
  const unseenSorted = [...unseenIncoming].sort((a, b) =>
    a.entity_type === b.entity_type && a.entity_uuid === b.entity_uuid
      ? compareSameEntitySyncOperations(a, b)
      : compareSyncOperations(a, b)
  );

  type ApplyOutcome = 'applied' | 'noop' | 'rejected';

  const applyToMap = <T extends { id: string; updatedAt: string; _rev?: number }>(
    op: SyncOperation,
    map: Map<string, T>
  ): ApplyOutcome => {
    if (op.field_name === '__create__' && op.new_value && typeof op.new_value === 'object') {
      if (map.has(op.entity_uuid)) return 'noop';
      // Allowlist-filter the payload: a peer create may not smuggle extra fields in.
      const raw = op.new_value as Record<string, unknown>;
      const clone: Record<string, unknown> = { id: op.entity_uuid };
      for (const key of Object.keys(raw)) {
        if (isAllowedSyncField(op.entity_type, key)) clone[key] = raw[key];
      }
      clone.id = op.entity_uuid;
      if (typeof op.record_rev === 'number' && Number.isFinite(op.record_rev)) {
        clone._rev = Math.max(Number(clone._rev) || 0, Math.floor(op.record_rev));
      }
      if (op.entity_type === 'photo') {
        const rawData = typeof clone.dataUrl === 'string' ? clone.dataUrl.trim() : '';
        const rawThumb =
          typeof clone.thumbnailDataUrl === 'string' ? clone.thumbnailDataUrl.trim() : '';
        if (rawData) {
          const safeData = sanitizeSafeRasterImageDataUrl(rawData);
          if (!safeData) return 'rejected';
          clone.dataUrl = safeData;
          clone.thumbnailDataUrl =
            (rawThumb ? sanitizeSafeRasterImageDataUrl(rawThumb) : '') || safeData;
        } else if (rawThumb) {
          const safeThumb = sanitizeSafeRasterImageDataUrl(rawThumb);
          if (!safeThumb) return 'rejected';
          clone.dataUrl = safeThumb;
          clone.thumbnailDataUrl = safeThumb;
        } else {
          clone.dataUrl = '';
          clone.thumbnailDataUrl = '';
        }
      } else {
        // A bad inline image drops the blob, never the whole record.
        for (const field of MEDIA_FIELDS[op.entity_type] ?? []) {
          if (field in clone) clone[field] = sanitizeMediaValue(op.entity_type, field, clone[field]).value || '';
        }
      }
      if (op.entity_type === 'show') {
        const cleanResults = normalizeShowResults(clone.results, { dropEmpty: false });
        clone.results = cleanResults.length > 0 ? cleanResults : undefined;
        clone.enteredAnimalIds = mergeEnteredAnimalIdsWithResults(
          Array.isArray(clone.enteredAnimalIds) ? (clone.enteredAnimalIds as string[]) : [],
          cleanResults
        );
      }
      map.set(op.entity_uuid, clone as unknown as T);
      return 'applied';
    }
    if (op.field_name === '__delete__') {
      return map.delete(op.entity_uuid) ? 'applied' : 'noop';
    }
    const target = map.get(op.entity_uuid);
    if (!target) return 'noop';
    let nextVal = op.new_value;
    const media = sanitizeMediaValue(op.entity_type, op.field_name, nextVal);
    if (!media.ok) return 'rejected';
    nextVal = media.value;
    if (op.entity_type === 'show' && op.field_name === 'results') {
      const cleanResults = normalizeShowResults(nextVal, { dropEmpty: false });
      nextVal = cleanResults.length > 0 ? cleanResults : undefined;
    }
    (target as Record<string, unknown>)[op.field_name] = nextVal;
    target.updatedAt = op.timestamp;
    if (typeof op.record_rev === 'number' && Number.isFinite(op.record_rev)) {
      target._rev = Math.max(target._rev ?? 0, Math.floor(op.record_rev));
    }
    return 'applied';
  };

  type EntityOpHandler = (op: SyncOperation) => ApplyOutcome;

  function applyAnimalOp(op: SyncOperation): ApplyOutcome {
    return applyToMap(op, animals);
  }

  function applyPhotoOp(op: SyncOperation): ApplyOutcome {
    return applyToMap(op, photos);
  }

  function applyCageOp(op: SyncOperation): ApplyOutcome {
    return applyToMap(op, cages);
  }

  function applyBreedingOp(op: SyncOperation): ApplyOutcome {
    return applyToMap(op, breedings);
  }

  function applyTaskOp(op: SyncOperation): ApplyOutcome {
    return applyToMap(op, tasks);
  }

  function applyCareLogOp(op: SyncOperation): ApplyOutcome {
    return applyToMap(op, careLogs);
  }

  function applyShowOp(op: SyncOperation): ApplyOutcome {
    return applyToMap(op, shows);
  }

  function applyFeedBatchOp(op: SyncOperation): ApplyOutcome {
    return applyToMap(op, feedBatches);
  }

  function applyFeedAllocationOp(op: SyncOperation): ApplyOutcome {
    return applyToMap(op, feedAllocations);
  }

  function applyLedgerEntryOp(op: SyncOperation): ApplyOutcome {
    return applyToMap(op, ledgerEntries);
  }

  function applyProcessingLogOp(op: SyncOperation): ApplyOutcome {
    return applyToMap(op, processingLogs);
  }

  function applyYouthProjectBookOp(op: SyncOperation): ApplyOutcome {
    return applyToMap(op, youthProjectBooks);
  }

  function applyClientContactOp(op: SyncOperation): ApplyOutcome {
    return applyToMap(op, clientContacts);
  }

  function applyWaitlistEntryOp(op: SyncOperation): ApplyOutcome {
    return applyToMap(op, waitlistEntries);
  }

  function applyAnimalReservationOp(op: SyncOperation): ApplyOutcome {
    return applyToMap(op, animalReservations);
  }

  function applyWoolHarvestOp(op: SyncOperation): ApplyOutcome {
    return applyToMap(op, woolHarvests);
  }

  function applyMileageLogOp(op: SyncOperation): ApplyOutcome {
    return applyToMap(op, mileageLogs);
  }

  function applyJournalEntryOp(op: SyncOperation): ApplyOutcome {
    return applyToMap(op, journalEntries);
  }

  function applyJudgeClubOp(op: SyncOperation): ApplyOutcome {
    return applyToMap(op, judgeClubs);
  }

  function applyJudgeAssignmentOp(op: SyncOperation): ApplyOutcome {
    return applyToMap(op, judgeAssignments);
  }

  function applyJudgeExpenseOp(op: SyncOperation): ApplyOutcome {
    return applyToMap(op, judgeExpenses);
  }

  function applySpeciesOp(op: SyncOperation): ApplyOutcome {
    return applyToMap(op, speciesProfiles);
  }

  function applySettingsOp(op: SyncOperation): ApplyOutcome {
    if (op.field_name === '__create__' || op.field_name === '__delete__') return 'noop';
    const media = sanitizeMediaValue('settings', op.field_name, op.new_value);
    if (!media.ok) return 'rejected';
    (settings as unknown as Record<string, unknown>)[op.field_name] =
      op.field_name === 'customColors' ? sanitizeCustomColors(op.new_value) : media.value;
    settings.updatedAt = op.timestamp;
    if (typeof op.record_rev === 'number' && Number.isFinite(op.record_rev)) {
      settings._rev = Math.max(settings._rev ?? 0, Math.floor(op.record_rev));
    }
    return 'applied';
  }
  function applyUnknownEntityOp(): ApplyOutcome {
    return 'noop';
  }

  const applyEntityHandlers: Record<SyncEntityType, EntityOpHandler> = {
    animal: applyAnimalOp,
    photo: applyPhotoOp,
    cage: applyCageOp,
    breeding: applyBreedingOp,
    task: applyTaskOp,
    careLog: applyCareLogOp,
    show: applyShowOp,
    feedBatch: applyFeedBatchOp,
    feedAllocation: applyFeedAllocationOp,
    ledgerEntry: applyLedgerEntryOp,
    processingLog: applyProcessingLogOp,
    youthProjectBook: applyYouthProjectBookOp,
    clientContact: applyClientContactOp,
    waitlistEntry: applyWaitlistEntryOp,
    animalReservation: applyAnimalReservationOp,
    woolHarvest: applyWoolHarvestOp,
    mileageLog: applyMileageLogOp,
    journalEntry: applyJournalEntryOp,
    judgeClub: applyJudgeClubOp,
    judgeAssignment: applyJudgeAssignmentOp,
    judgeExpense: applyJudgeExpenseOp,
    species: applySpeciesOp,
    settings: applySettingsOp,
  };

  const applyOp = (op: SyncOperation): ApplyOutcome =>
    (applyEntityHandlers[op.entity_type] ?? applyUnknownEntityOp)(op);
  for (const op of unseenSorted) {
    const fieldKey = `${op.entity_type}::${op.entity_uuid}::${op.field_name}`;
    const entityKey = `${op.entity_type}::${op.entity_uuid}`;
    const existingFieldOp = lastFieldOp.get(fieldKey);

    // Check if there was a concurrent edit on the EXACT same field from a different device
    if (
      existingFieldOp &&
      op.field_name !== '__create__' &&
      op.field_name !== '__delete__' &&
      existingFieldOp.device_id !== op.device_id &&
      canonicalJsonValue(existingFieldOp.new_value) !== canonicalJsonValue(op.new_value)
    ) {
      // A tied record_rev is a true collision however skewed the clocks are.
      // Differing revs inside the 7-day window may still be concurrent (one side
      // edited twice), so they conflict too; a superseding edit long after the
      // other is sequential and does not (Helium 6.8).
      const msA = Date.parse(existingFieldOp.timestamp) || 0;
      const msB = Date.parse(op.timestamp) || 0;
      const tiedRev =
        typeof existingFieldOp.record_rev === 'number' &&
        typeof op.record_rev === 'number' &&
        existingFieldOp.record_rev === op.record_rev;
      // Rev order and clock order inverted by more than the window means a skewed
      // device clock, not a sequential edit: the loser still deserves review.
      const inverted =
        typeof existingFieldOp.record_rev === 'number' &&
        typeof op.record_rev === 'number' &&
        existingFieldOp.record_rev !== op.record_rev &&
        (existingFieldOp.record_rev > op.record_rev
          ? msA < msB - 7 * 86400_000
          : msB < msA - 7 * 86400_000);
      if (tiedRev || inverted || Math.abs(msA - msB) <= 7 * 86400_000) {
        const opWins = compareSameEntitySyncOperations(existingFieldOp, op) < 0;
        const winner = opWins ? op : existingFieldOp;
        const loser = opWins ? existingFieldOp : op;
        newConflicts.push({
          conflict_id: generateUuid(),
          entity_type: op.entity_type,
          entity_uuid: op.entity_uuid,
          entity_label: labelForEntity(op.entity_type, op.entity_uuid, localSnapshot),
          field_name: op.field_name,
          winning_value: winner.new_value,
          winning_device_id: winner.device_id,
          winning_timestamp: winner.timestamp,
          losing_value: loser.new_value,
          losing_device_id: loser.device_id,
          losing_timestamp: loser.timestamp,
          detected_at: nowIsoUtc(),
          resolved: false,
        });
      }
    }

    // Only apply if this operation beats any already-recorded op for the exact same field
    if (existingFieldOp && compareSameEntitySyncOperations(op, existingFieldOp) < 0 && op.field_name !== '__create__') {
      continue;
    }
    // A create older than the recorded delete is a delayed packet, not a resurrection.
    if (op.field_name === '__create__') {
      const tomb = tombstones.get(entityKey);
      if (tomb && compareSameEntitySyncOperations(op, tomb) < 0) continue;
    }

    const outcome = applyOp(op);
    // A rejected op (bad inline image) must not poison lastFieldOp and block valid edits.
    if (outcome === 'rejected') continue;
    lastFieldOp.set(fieldKey, op);
    if (outcome === 'applied') appliedOpCount += 1;
    if (op.field_name === '__delete__') {
      const prevTomb = tombstones.get(entityKey);
      if (!prevTomb || compareSameEntitySyncOperations(prevTomb, op) < 0) tombstones.set(entityKey, op);
    }
    if (op.field_name === '__create__' && outcome === 'applied') {
      // Edits that arrived before their create were recorded but had nothing to land on;
      // replay the winning one per field now that the record exists.
      const winners = new Map<string, SyncOperation>();
      for (const prior of priorFieldOps.get(entityKey) ?? []) {
        if (compareSameEntitySyncOperations(prior, op) <= 0) continue;
        const prev = winners.get(prior.field_name);
        if (!prev || compareSameEntitySyncOperations(prev, prior) < 0) winners.set(prior.field_name, prior);
      }
      for (const prior of winners.values()) {
        if (applyOp(prior) === 'applied') appliedOpCount += 1;
      }
    }
  }

  return {
    nextSnapshot: {
      settings,
      speciesProfiles: Array.from(speciesProfiles.values())
        .map((sp) => ({
          ...sp,
          memoText: sanitizeSpeciesMemo(sp.memoText),
          memoUpdatedAt: typeof sp.memoUpdatedAt === 'string' ? sp.memoUpdatedAt : '',
          breedOverrides: normalizeBreedScheduleOverrides(sp.breedOverrides),
        }))
        .sort(
          (a, b) => (a.sortOrder ?? 9999) - (b.sortOrder ?? 9999) || a.name.localeCompare(b.name)
        ),
      animals: Array.from(animals.values()),
      animalPhotos: Array.from(photos.values()),
      cages: Array.from(cages.values()),
      breedings: Array.from(breedings.values()),
      tasks: Array.from(tasks.values()),
      careLogs: Array.from(careLogs.values()),
      shows: Array.from(shows.values()),
      feedBatches: Array.from(feedBatches.values()),
      feedAllocations: Array.from(feedAllocations.values()),
      ledgerEntries: Array.from(ledgerEntries.values()),
      processingLogs: Array.from(processingLogs.values()),
      youthProjectBooks: Array.from(youthProjectBooks.values()),
      clientContacts: Array.from(clientContacts.values()),
      waitlistEntries: Array.from(waitlistEntries.values()),
      animalReservations: Array.from(animalReservations.values()),
      woolHarvests: Array.from(woolHarvests.values()),
      mileageLogs: Array.from(mileageLogs.values()),
      journalEntries: Array.from(journalEntries.values()),
      judgeClubs: Array.from(judgeClubs.values()),
      judgeAssignments: Array.from(judgeAssignments.values()),
      judgeExpenses: Array.from(judgeExpenses.values()),
    },
    mergedOperations: allOpsSorted,
    newConflicts,
    appliedOpCount,
  };
}
