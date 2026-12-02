/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The the CRM follow-up task a reminder creates half of the collection actions, kept beside the others so a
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

export function useCollectionCrmReminderActions(deps: CollectionActionsDeps) {
  const {
    adapterRef,
    snapshotRef,
    deviceId,
    nextEntityRev,
    notify,
    reportPersistenceFailure,
    enqueueStoreMutation,
    reloadFromAdapter,
    recordOutboxOps,
  } = deps;

  const createCrmReminderTask = useCallback(
    async (speciesName: string, reminder: CrmFollowUpReminder): Promise<boolean> => {
      return enqueueStoreMutation(async () => {
        const currentSnapshot = snapshotRef.current;
        const ts = getAdjustedNowIsoUtc();
        const taskId = generateUuid();
        const taskRev = nextEntityRev(taskId);
        const linkedAnimal = reminder.linkedAnimalId
          ? currentSnapshot?.animals.find((a) => a.id === reminder.linkedAnimalId)
          : undefined;
        const task: WorkspaceTask = {
          id: taskId,
          species: speciesName,
          title: reminder.suggestedTaskTitle,
          category: reminder.suggestedTaskCategory,
          priority: reminder.suggestedTaskPriority,
          dueDateIso: reminder.targetDateIso || todayDateIso(),
          completed: false,
          linkedBreedingId: reminder.linkedBreedingId || '',
          linkedAnimalId: reminder.linkedAnimalId || '',
          linkedAnimalName: linkedAnimal?.name || reminder.clientName || '',
          _rev: taskRev,
          createdAt: ts,
          updatedAt: ts,
        };
        try {
          await adapterRef.current!.saveTask(task);
          await recordOutboxOps(
            diffEntityFieldsToOperations({
              entityType: 'task',
              previous: undefined,
              next: task,
              deviceId,
              nextCounter: allocateNextLogicalCounter,
              timestamp: ts,
              recordRev: taskRev,
            })
          );
          await reloadFromAdapter();
          notify(`Added Master Task: ${task.title}`);
          return true;
        } catch (err) {
          reportPersistenceFailure(`create CRM task ${task.title}`, err);
          return false;
        }
      });
    },
    [
      deviceId,
      nextEntityRev,
      enqueueStoreMutation,
      recordOutboxOps,
      reloadFromAdapter,
      notify,
      reportPersistenceFailure,
    ]
  );

  return {
    createCrmReminderTask,
  };
}
