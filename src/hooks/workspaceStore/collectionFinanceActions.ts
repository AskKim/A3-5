/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The ledger entries, processing batches and youth project books half of the collection actions, kept beside the others so a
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

export function useCollectionFinanceActions(deps: CollectionActionsDeps) {
  const {
    entityCrudPorts,
    adapterRef,
  } = deps;

  const saveLedgerEntry = useCallback(
    async (
      draft: Omit<LedgerEntry, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }
    ): Promise<boolean> => {
      const saved = await saveEntityRecord(
        entityCrudPorts,
        {
          entityType: 'ledgerEntry',
          readRows: (snap) => snap?.ledgerEntries,
          build: (entry, base) => ({
            ...entry,
            ...base,
            dateIso: (entry.dateIso || '').trim() || todayDateIso(),
            entryType: normalizeLedgerEntryType(entry.entryType, 'expense'),
            category: normalizeLedgerCategory(entry.category, 'other'),
            amountCents: Math.max(0, Math.round(Number(entry.amountCents) || 0)),
            title: (entry.title || '').trim() || 'Ledger Entry',
            vendorOrParty: (entry.vendorOrParty || '').trim(),
            notes: (entry.notes || '').trim(),
          }),
          persist: (entry) => adapterRef.current!.saveLedgerEntry(entry),
          describe: (entry) =>
            `Saved ${entry.entryType === 'income' ? 'income' : 'expense'}: ${entry.title}.`,
          failureLabel: (entry) => `save ledger entry ${entry.title}`,
          ignoreFields: ['receiptPhotoDataUrl', 'receiptPhotoThumbnailDataUrl'],
          outboxRow: (entry) => ({
            ...entry,
            receiptPhotoDataUrl: '',
            receiptPhotoThumbnailDataUrl: '',
          }),
        },
        draft
      );
      return saved !== null;
    },
    [entityCrudPorts]
  );

  const deleteLedgerEntry = useCallback(
    async (id: string) =>
      deleteEntityRecord(
        entityCrudPorts,
        {
          entityType: 'ledgerEntry',
          readRows: (snap) => snap?.ledgerEntries,
          remove: (entryId) => adapterRef.current!.deleteLedgerEntry(entryId),
          message: 'Ledger entry deleted.',
          failureLabel: 'delete ledger entry',
        },
        id
      ),
    [entityCrudPorts]
  );

  const saveProcessingLog = useCallback(
    async (
      draft: Omit<ProcessingLog, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }
    ): Promise<boolean> => {
      const saved = await saveEntityRecord(
        entityCrudPorts,
        {
          entityType: 'processingLog',
          readRows: (snap) => snap?.processingLogs,
          build: async (log, base) => {
            const liveGrams = Math.max(0, Math.round(Number(log.liveWeightGrams) || 0));
            const dressedGrams = Math.max(0, Math.round(Number(log.dressedWeightGrams) || 0));
            // Always computed, even when the economics screen is hidden: the percentage is stored
            // on the processing log, so skipping it would save records that read back blank.
            const { calculateDressOutPercent } = await import('../../domain/economicsLedger');
            const computedDressPct = calculateDressOutPercent(liveGrams, dressedGrams);
            return {
              ...log,
              ...base,
              title: (log.title || '').trim() || 'Processing Batch',
              scheduledDateIso: (log.scheduledDateIso || '').trim(),
              harvestDateIso: (log.harvestDateIso || '').trim(),
              status: normalizeProcessingStatus(log.status, 'Processed'),
              animalCount: Math.max(1, Math.round(Number(log.animalCount) || 1)),
              liveWeightGrams: liveGrams,
              dressedWeightGrams: dressedGrams,
              ...(computedDressPct !== undefined
                ? { dressOutPercent: computedDressPct }
                : typeof log.dressOutPercent === 'number' && log.dressOutPercent > 0
                ? { dressOutPercent: log.dressOutPercent }
                : {}),
              peltCount: Math.max(0, Math.round(Number(log.peltCount) || 0)),
              peltGrade: normalizePeltGrade(log.peltGrade),
              peltColorNotes: (log.peltColorNotes || '').trim(),
              notes: (log.notes || '').trim(),
            };
          },
          persist: (log) => adapterRef.current!.saveProcessingLog(log),
          describe: (log) => `Saved processing log: ${log.title} (${log.status}).`,
          failureLabel: (log) => `save processing log ${log.title}`,
        },
        draft
      );
      return saved !== null;
    },
    [entityCrudPorts]
  );

  const deleteProcessingLog = useCallback(
    async (id: string) =>
      deleteEntityRecord(
        entityCrudPorts,
        {
          entityType: 'processingLog',
          readRows: (snap) => snap?.processingLogs,
          remove: (logId) => adapterRef.current!.deleteProcessingLog(logId),
          message: 'Processing log deleted.',
          failureLabel: 'delete processing log',
        },
        id
      ),
    [entityCrudPorts]
  );

  const saveYouthProjectBook = useCallback(
    async (
      draft: Omit<YouthProjectBook, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }
    ): Promise<boolean> => {
      const saved = await saveEntityRecord(
        entityCrudPorts,
        {
          entityType: 'youthProjectBook',
          readRows: (snap) => snap?.youthProjectBooks,
          build: (project, base): YouthProjectBook => ({
            ...project,
            ...base,
            organization: normalizeYouthOrgType(project.organization, '4-H'),
            projectTitle: (project.projectTitle || '').trim() || 'Youth Livestock Project',
            memberName: (project.memberName || '').trim(),
            clubOrChapter: (project.clubOrChapter || '').trim(),
            leaderOrAdvisor: (project.leaderOrAdvisor || '').trim(),
            projectYear: (project.projectYear || '').trim() || todayDateIso().slice(0, 4),
            startDateIso: (project.startDateIso || '').trim() || todayDateIso(),
            endDateIso: (project.endDateIso || '').trim(),
            status: project.status === 'Completed' ? 'Completed' : 'Active',
            linkedAnimalIds: Array.isArray(project.linkedAnimalIds) ? project.linkedAnimalIds : [],
            linkedBreedingIds: Array.isArray(project.linkedBreedingIds)
              ? project.linkedBreedingIds
              : [],
            startingInventoryValueCents: Math.max(
              0,
              Math.round(Number(project.startingInventoryValueCents) || 0)
            ),
            endingInventoryValueCents: Math.max(
              0,
              Math.round(Number(project.endingInventoryValueCents) || 0)
            ),
            feedLogs: normalizeYouthProjectFeedLogs(project.feedLogs),
            goalsAndReflection: (project.goalsAndReflection || '').trim(),
            showAndCommunityNotes: (project.showAndCommunityNotes || '').trim(),
            notes: (project.notes || '').trim(),
          }),
          persist: (project) => adapterRef.current!.saveYouthProjectBook(project),
          describe: (project) =>
            `Saved ${project.organization} project book: ${project.projectTitle}.`,
          failureLabel: (project) => `save youth project book ${project.projectTitle}`,
        },
        draft
      );
      return saved !== null;
    },
    [entityCrudPorts]
  );

  const deleteYouthProjectBook = useCallback(
    async (id: string) =>
      deleteEntityRecord(
        entityCrudPorts,
        {
          entityType: 'youthProjectBook',
          readRows: (snap) => snap?.youthProjectBooks,
          remove: (projectId) => adapterRef.current!.deleteYouthProjectBook(projectId),
          message: 'Youth project record book deleted.',
          failureLabel: 'delete youth project book',
        },
        id
      ),
    [entityCrudPorts]
  );

  return {
    saveLedgerEntry,
    deleteLedgerEntry,
    saveProcessingLog,
    deleteProcessingLog,
    saveYouthProjectBook,
    deleteYouthProjectBook,
  };
}
