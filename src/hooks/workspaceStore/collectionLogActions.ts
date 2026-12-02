/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The wool harvests, mileage and journal entries half of the collection actions, kept beside the others so a
 * reader sees one family's save/delete pair instead of forty callbacks in one body.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Split out of `useCollectionActions` (IMP-4xx) with the code moved verbatim. It is still one hook
 * per family, taking the same `CollectionActionsDeps` bundle the composer takes, so every callback
 * keeps its identity rules and its dependency array untouched. Add a new action to the family it
 * belongs to here, not to the composer.
 */
import type { CollectionActionsDeps } from './collectionActionDeps';
import {
  CrmFollowUpReminder,
} from '../../domain/clientCrm';
import {
  normalizeJournalEntry,
} from '../../domain/journal';
import {
  normalizeJudgeAssignment,
  normalizeJudgeClubContact,
  normalizeJudgeExpense,
} from '../../domain/judgeNotebook';
import {
  normalizeMileageLog,
} from '../../domain/mileageTaxLog';
import {
  Animal,
  AnimalReservation,
  ClientContact,
  JournalEntry,
  JudgeAssignment,
  JudgeClubContact,
  JudgeExpense,
  LedgerEntry,
  MileageLog,
  ProcessingLog,
  WaitlistEntry,
  WoolHarvest,
  WorkspaceTask,
  YouthProjectBook,
  generateUuid,
  isSameSpecies,
  normalizeClientKind,
  normalizeLedgerCategory,
  normalizeLedgerEntryType,
  normalizePeltGrade,
  normalizePreferredContactMethod,
  normalizeProcessingStatus,
  normalizeReservationStatus,
  normalizeWaitlistIntent,
  normalizeWaitlistStatus,
  normalizeYouthOrgType,
  normalizeYouthProjectFeedLogs,
  todayDateIso,
  WorkspaceSnapshot,
} from '../../domain/models';
import {
  createOutboxOperation,
  diffEntityFieldsToOperations,
} from '../../domain/syncOutbox';
import {
  normalizeWoolHarvest,
} from '../../domain/woolFiber';
import {
  isMemoryLikeError,
  logDiagnosticEvent,
} from '../../storage/crashLogger';
import {
  allocateNextLogicalCounter,
} from '../../storage/localSyncChannels';
import {
  getAdjustedNowIsoUtc,
} from '../../storage/storageProtection';
import {
  BackupImportPorts,
  installImportedSnapshot,
} from './backupImportController';
import {
  deleteEntityRecord,
  saveEntityRecord,
} from './entityCrudController';
import {
  invalidateSpeciesSelectorCache,
} from './speciesSelectors';
import {
  clearPhotoCache,
} from './usePhotoCache';
import {
  useReservationSale,
} from './useReservationSale';
import { useCallback, useMemo } from 'react';

export function useCollectionLogActions(deps: CollectionActionsDeps) {
  const {
    entityCrudPorts,
    adapterRef,
    activeSpeciesNameRef,
  } = deps;

  const saveWoolHarvest = useCallback(
    async (
      draft: Omit<WoolHarvest, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }
    ): Promise<string | null> => {
      const saved = await saveEntityRecord(
        entityCrudPorts,
        {
          entityType: 'woolHarvest',
          readRows: (snap) => snap?.woolHarvests,
          build: (harvest, base) =>
            normalizeWoolHarvest(
              {
                ...harvest,
                ...base,
              },
              harvest.species || activeSpeciesNameRef.current || 'Rabbit'
            ),
          persist: (harvest) => adapterRef.current!.saveWoolHarvest(harvest),
          describe: (harvest) =>
            `Saved wool harvest (${
              harvest.primeWeightGrams + harvest.gradeWeightGrams
            } g on ${harvest.harvestDateIso}).`,
          failureLabel: () => 'save wool harvest',
        },
        draft
      );
      return saved ? saved.id : null;
    },
    [entityCrudPorts]
  );

  const deleteWoolHarvest = useCallback(
    async (id: string) =>
      deleteEntityRecord(
        entityCrudPorts,
        {
          entityType: 'woolHarvest',
          readRows: (snap) => snap?.woolHarvests,
          remove: (harvestId) => adapterRef.current!.deleteWoolHarvest(harvestId),
          message: 'Wool harvest record deleted.',
          failureLabel: 'delete wool harvest',
        },
        id
      ),
    [entityCrudPorts]
  );

  const saveMileageLog = useCallback(
    async (
      draft: Omit<MileageLog, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }
    ): Promise<string | null> => {
      const saved = await saveEntityRecord(
        entityCrudPorts,
        {
          entityType: 'mileageLog',
          readRows: (snap) => snap?.mileageLogs,
          build: (trip, base) =>
            normalizeMileageLog({
              ...trip,
              ...base,
              species: trip.species || activeSpeciesNameRef.current || 'Rabbit',
            }),
          persist: (trip) => adapterRef.current!.saveMileageLog(trip),
          describe: (trip) => `Saved mileage trip (${trip.miles.toFixed(1)} mi on ${trip.dateIso}).`,
          failureLabel: () => 'save mileage trip',
        },
        draft
      );
      return saved ? saved.id : null;
    },
    [entityCrudPorts]
  );

  const deleteMileageLog = useCallback(
    async (id: string) =>
      deleteEntityRecord(
        entityCrudPorts,
        {
          entityType: 'mileageLog',
          readRows: (snap) => snap?.mileageLogs,
          remove: (tripId) => adapterRef.current!.deleteMileageLog(tripId),
          message: 'Mileage trip deleted.',
          failureLabel: 'delete mileage trip',
        },
        id
      ),
    [entityCrudPorts]
  );

  const saveJournalEntry = useCallback(
    async (
      draft: Omit<JournalEntry, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }
    ): Promise<string | null> => {
      const saved = await saveEntityRecord(
        entityCrudPorts,
        {
          entityType: 'journalEntry',
          readRows: (snap) => snap?.journalEntries,
          build: (entry, base) =>
            normalizeJournalEntry({
              ...entry,
              ...base,
              species: entry.species || activeSpeciesNameRef.current || 'Rabbit',
            }),
          persist: (entry) => adapterRef.current!.saveJournalEntry(entry),
          describe: (entry) => `Saved journal entry "${entry.title}".`,
          failureLabel: () => 'save journal entry',
        },
        draft
      );
      return saved ? saved.id : null;
    },
    [entityCrudPorts]
  );

  const deleteJournalEntry = useCallback(
    async (id: string) =>
      deleteEntityRecord(
        entityCrudPorts,
        {
          entityType: 'journalEntry',
          readRows: (snap) => snap?.journalEntries,
          remove: (entryId) => adapterRef.current!.deleteJournalEntry(entryId),
          message: 'Journal entry deleted.',
          failureLabel: 'delete journal entry',
        },
        id
      ),
    [entityCrudPorts]
  );

  return {
    saveWoolHarvest,
    deleteWoolHarvest,
    saveMileageLog,
    deleteMileageLog,
    saveJournalEntry,
    deleteJournalEntry,
  };
}
