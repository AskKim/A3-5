/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Turns two versions of the workspace into field-level sync operations, so only what actually changed is queued.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The diffing half of `src/domain/syncOutbox.ts`, moved verbatim: the operation factory, the ordering
 * comparators and revision bump, the envelope and field-level diff, the photo-blob stripper and the
 * whole-snapshot diff. `syncOutbox.ts` re-exports every public name, so no call site moved.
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
import { normalizeShowResults, mergeEnteredAnimalIdsWithResults } from '../showResults';
import { sanitizeSpeciesMemo } from '../speciesMemo';
import {
  isValidSyncOperation,
  MAX_DELTA_OPERATIONS,
  sanitizeCustomColors,
  sanitizeSafeRasterImageDataUrl,
  type SyncEntityType,
  type SyncOperation,
} from '../inputSanitization';
import {
  bumpGenericRecordRevision,
  compareGenericSyncOperations,
  compareSameEntityGenericSyncOperations,
  createGenericOutboxOperation,
  diffGenericEntityFieldsToOperations,
} from '@engine/primitives/genericSync';

/** Builds one append-only sync operation with a fresh `op_id`. */
export function createOutboxOperation(params: {
  entityType: SyncEntityType;
  entityUuid: string;
  deviceId: string;
  logicalCounter: number;
  fieldName: string;
  newValue: unknown;
  timestamp?: string;
  recordRev?: number;
}): SyncOperation {
  return createGenericOutboxOperation({
    entityType: params.entityType,
    entityUuid: params.entityUuid,
    deviceId: params.deviceId,
    logicalCounter: params.logicalCounter,
    fieldName: params.fieldName,
    newValue: params.newValue,
    timestamp: params.timestamp || nowIsoUtc(),
    recordRev: params.recordRev,
    generateId: generateUuid,
  });
}

/**
 * Deterministic total ordering of operations across multiple offline devices.
 */
export function compareSyncOperations(a: SyncOperation, b: SyncOperation): number {
  return compareGenericSyncOperations(a, b);
}

/**
 * Ordering for two operations targeting the EXACT same `(entity_type, entity_uuid)`.
 * When both carry monotonic `record_rev` numbers that differ, the higher revision
 * always wins even if one device's local wall-clock was rewound backward.
 */
export function compareSameEntitySyncOperations(a: SyncOperation, b: SyncOperation): number {
  return compareSameEntityGenericSyncOperations(a, b);
}

/**
 * Returns the next monotonic `_rev` integer for a mutated record.
 */
export function bumpRecordRevision(previous?: { _rev?: number } | null): number {
  return bumpGenericRecordRevision(previous);
}

/**
 * The envelope every outbox write builds: which entity, both versions, the device, the logical
 * counter and the timestamp. Call sites that already hold those facts pass them here instead of
 * spelling the same seven fields out beside every `diffEntityFieldsToOperations` call.
 */
export type DiffEnvelopeParams<T extends { id: string; _rev?: number }> = {
  entityType: SyncEntityType;
  previous: T | undefined;
  next: T;
  deviceId: string;
  nextCounter: () => number;
  timestamp?: string;
  recordRev?: number;
};

export function buildDiffEnvelope<T extends { id: string; _rev?: number }>(
  deps: { deviceId: string; allocateNextLogicalCounter: () => number },
  entityType: SyncEntityType,
  previous: T | undefined,
  next: T,
  timestamp: string,
  recordRev?: number
): DiffEnvelopeParams<T> {
  return {
    entityType,
    previous,
    next,
    deviceId: deps.deviceId,
    nextCounter: deps.allocateNextLogicalCounter,
    timestamp,
    recordRev,
  };
}

/**
 * Computes fine-grained field-level `SyncOperation` diffs between two versions of a plain entity.
 */
export function diffEntityFieldsToOperations<T extends { id: string; _rev?: number }>(params: {
  entityType: SyncEntityType;
  previous: T | undefined;
  next: T;
  deviceId: string;
  nextCounter: () => number;
  ignoreFields?: string[];
  timestamp?: string;
  recordRev?: number;
}): SyncOperation[] {
  return diffGenericEntityFieldsToOperations({
    entityType: params.entityType,
    previous: params.previous,
    next: params.next,
    deviceId: params.deviceId,
    nextCounter: params.nextCounter,
    ignoreFields: params.ignoreFields,
    timestamp: params.timestamp || nowIsoUtc(),
    recordRev: params.recordRev,
    generateId: generateUuid,
  });
}

/**
 * Strips base64 image payloads from an `AnimalPhoto` so delta/folder sync queues
 * only lightweight photo metadata while large image blobs travel via `.ZIP` backups.
 */
export function stripPhotoBlobsForSync(photo: AnimalPhoto): AnimalPhoto {
  return {
    ...photo,
    dataUrl: '',
    thumbnailDataUrl: '',
  };
}

/**
 * Computes field-level and create/delete `SyncOperation` entries across all synced
 * snapshot collections when transitioning from `previous` to `next` (for bulk operations
 * such as cross-species migrations). Photo diffs always ignore image blob fields.
 */
export function diffSnapshotsToSyncOperations(params: {
  previous: WorkspaceSnapshot;
  next: WorkspaceSnapshot;
  deviceId: string;
  nextCounter: () => number;
  timestamp?: string;
  includeSettings?: boolean;
}): SyncOperation[] {
  const ts = params.timestamp || nowIsoUtc();
  const ops: SyncOperation[] = [];

  const diffCollection = <T extends { id: string; _rev?: number }>(
    entityType: Exclude<SyncEntityType, 'settings'>,
    prevList: T[],
    nextList: T[]
  ) => {
    const prevById = new Map<string, T>(prevList.map((item) => [item.id, item]));
    const nextById = new Map<string, T>(nextList.map((item) => [item.id, item]));
    const ignoreFields =
      entityType === 'photo'
        ? ['dataUrl', 'thumbnailDataUrl']
        : entityType === 'ledgerEntry'
        ? ['receiptPhotoDataUrl', 'receiptPhotoThumbnailDataUrl']
        : undefined;

    for (const nextItem of nextList) {
      const prevItem = prevById.get(nextItem.id);
      const safeNext =
        !prevItem && entityType === 'photo'
          ? (stripPhotoBlobsForSync(nextItem as unknown as AnimalPhoto) as unknown as T)
          : !prevItem && entityType === 'ledgerEntry'
          ? ({
              ...(nextItem as unknown as LedgerEntry),
              receiptPhotoDataUrl: '',
              receiptPhotoThumbnailDataUrl: '',
            } as unknown as T)
          : nextItem;
      const rev =
        typeof nextItem._rev === 'number' && Number.isFinite(nextItem._rev)
          ? Math.floor(nextItem._rev)
          : bumpRecordRevision(prevItem);

      ops.push(
        ...diffEntityFieldsToOperations({
          entityType,
          previous: prevItem,
          next: safeNext,
          deviceId: params.deviceId,
          nextCounter: params.nextCounter,
          ignoreFields,
          timestamp: ts,
          recordRev: rev,
        })
      );
    }

    for (const prevItem of prevList) {
      if (!nextById.has(prevItem.id)) {
        ops.push(
          createOutboxOperation({
            entityType,
            entityUuid: prevItem.id,
            deviceId: params.deviceId,
            logicalCounter: params.nextCounter(),
            fieldName: '__delete__',
            newValue: true,
            timestamp: ts,
            recordRev: bumpRecordRevision(prevItem),
          })
        );
      }
    }
  };

  diffCollection('species', params.previous.speciesProfiles, params.next.speciesProfiles);
  diffCollection('animal', params.previous.animals, params.next.animals);
  diffCollection('photo', params.previous.animalPhotos ?? [], params.next.animalPhotos ?? []);
  diffCollection('cage', params.previous.cages, params.next.cages);
  diffCollection('breeding', params.previous.breedings, params.next.breedings);
  diffCollection('task', params.previous.tasks, params.next.tasks);
  diffCollection('careLog', params.previous.careLogs, params.next.careLogs);
  diffCollection('show', params.previous.shows, params.next.shows);
  diffCollection('feedBatch', params.previous.feedBatches ?? [], params.next.feedBatches ?? []);
  diffCollection('feedAllocation', params.previous.feedAllocations ?? [], params.next.feedAllocations ?? []);
  diffCollection('ledgerEntry', params.previous.ledgerEntries ?? [], params.next.ledgerEntries ?? []);
  diffCollection('processingLog', params.previous.processingLogs ?? [], params.next.processingLogs ?? []);
  diffCollection('youthProjectBook', params.previous.youthProjectBooks ?? [], params.next.youthProjectBooks ?? []);
  diffCollection('clientContact', params.previous.clientContacts ?? [], params.next.clientContacts ?? []);
  diffCollection('waitlistEntry', params.previous.waitlistEntries ?? [], params.next.waitlistEntries ?? []);
  diffCollection('animalReservation', params.previous.animalReservations ?? [], params.next.animalReservations ?? []);
  diffCollection('woolHarvest', params.previous.woolHarvests ?? [], params.next.woolHarvests ?? []);
  diffCollection('mileageLog', params.previous.mileageLogs ?? [], params.next.mileageLogs ?? []);
  diffCollection('journalEntry', params.previous.journalEntries ?? [], params.next.journalEntries ?? []);
  diffCollection('judgeClub', params.previous.judgeClubs ?? [], params.next.judgeClubs ?? []);
  diffCollection('judgeAssignment', params.previous.judgeAssignments ?? [], params.next.judgeAssignments ?? []);
  diffCollection('judgeExpense', params.previous.judgeExpenses ?? [], params.next.judgeExpenses ?? []);

  if (params.includeSettings) {
    ops.push(
      ...diffEntityFieldsToOperations({
        entityType: 'settings',
        previous: params.previous.settings,
        next: params.next.settings,
        deviceId: params.deviceId,
        nextCounter: params.nextCounter,
        ignoreFields: [
          'lastBackupMeta',
          'backupReminderSnoozedUntilMs',
          'autoOffloadRetiredToOpfs',
        ],
        timestamp: ts,
        recordRev: bumpRecordRevision(params.previous.settings),
      })
    );
  }

  return ops;
}
