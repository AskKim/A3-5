/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The judge clubs, assignments and expenses half of the collection actions, kept beside the others so a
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

export function useCollectionJudgeNotebookActions(deps: CollectionActionsDeps) {
  const {
    entityCrudPorts,
    adapterRef,
    activeSpeciesNameRef,
  } = deps;

  const saveJudgeClub = useCallback(
    async (
      draft: Omit<JudgeClubContact, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }
    ): Promise<string | null> => {
      const saved = await saveEntityRecord(
        entityCrudPorts,
        {
          entityType: 'judgeClub',
          readRows: (snap) => snap?.judgeClubs,
          build: (club, base) =>
            normalizeJudgeClubContact({
              ...club,
              ...base,
              species: club.species || activeSpeciesNameRef.current || 'Rabbit',
            }),
          persist: (club) => adapterRef.current!.saveJudgeClub(club),
          describe: (club) => `Saved club contact "${club.clubName}".`,
          failureLabel: () => 'save club contact',
        },
        draft
      );
      return saved ? saved.id : null;
    },
    [entityCrudPorts]
  );

  const deleteJudgeClub = useCallback(
    async (id: string) =>
      deleteEntityRecord(
        entityCrudPorts,
        {
          entityType: 'judgeClub',
          readRows: (snap) => snap?.judgeClubs,
          remove: (clubId) => adapterRef.current!.deleteJudgeClub(clubId),
          message: 'Club contact deleted.',
          failureLabel: 'delete club contact',
        },
        id
      ),
    [entityCrudPorts]
  );

  const saveJudgeAssignment = useCallback(
    async (
      draft: Omit<JudgeAssignment, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }
    ): Promise<string | null> => {
      const saved = await saveEntityRecord(
        entityCrudPorts,
        {
          entityType: 'judgeAssignment',
          readRows: (snap) => snap?.judgeAssignments,
          build: (assignment, base) =>
            normalizeJudgeAssignment({
              ...assignment,
              ...base,
              species: assignment.species || activeSpeciesNameRef.current || 'Rabbit',
            }),
          persist: (assignment) => adapterRef.current!.saveJudgeAssignment(assignment),
          describe: (assignment) => `Saved show assignment "${assignment.showName}".`,
          failureLabel: () => 'save show assignment',
        },
        draft
      );
      return saved ? saved.id : null;
    },
    [entityCrudPorts]
  );

  const deleteJudgeAssignment = useCallback(
    async (id: string) =>
      deleteEntityRecord(
        entityCrudPorts,
        {
          entityType: 'judgeAssignment',
          readRows: (snap) => snap?.judgeAssignments,
          remove: (assignmentId) => adapterRef.current!.deleteJudgeAssignment(assignmentId),
          message: 'Show assignment deleted.',
          failureLabel: 'delete show assignment',
        },
        id
      ),
    [entityCrudPorts]
  );

  const saveJudgeExpense = useCallback(
    async (
      draft: Omit<JudgeExpense, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }
    ): Promise<string | null> => {
      const saved = await saveEntityRecord(
        entityCrudPorts,
        {
          entityType: 'judgeExpense',
          readRows: (snap) => snap?.judgeExpenses,
          build: (expense, base) =>
            normalizeJudgeExpense({
              ...expense,
              ...base,
              species: expense.species || activeSpeciesNameRef.current || 'Rabbit',
            }),
          persist: (expense) => adapterRef.current!.saveJudgeExpense(expense),
          describe: (expense) => `Saved judging expense "${expense.description}".`,
          failureLabel: () => 'save judging expense',
        },
        draft
      );
      return saved ? saved.id : null;
    },
    [entityCrudPorts]
  );

  const deleteJudgeExpense = useCallback(
    async (id: string) =>
      deleteEntityRecord(
        entityCrudPorts,
        {
          entityType: 'judgeExpense',
          readRows: (snap) => snap?.judgeExpenses,
          remove: (expenseId) => adapterRef.current!.deleteJudgeExpense(expenseId),
          message: 'Judging expense deleted.',
          failureLabel: 'delete judging expense',
        },
        id
      ),
    [entityCrudPorts]
  );

  return {
    saveJudgeClub,
    deleteJudgeClub,
    saveJudgeAssignment,
    deleteJudgeAssignment,
    saveJudgeExpense,
    deleteJudgeExpense,
  };
}
