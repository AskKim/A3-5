/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Money, clients, reservations, wool, mileage, journal, judge records and
 * backup import — the flat collections whose job is one save, one delete or one whole-snapshot install.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Flat collection writes plus the backup import path, extracted from `useWorkspaceStore` as a sub-hook
 * (Q7 slices: ledger/clients/reservations, CRM reminder, factory reset and backup import).
 *
 * Most actions are thin `entityCrudController` specs; reservations, the waitlist, the reminder task
 * and the two import installers carry their own short logic. The adapter port is a `Pick` of the
 * storage adapter — 27 collection methods, not the whole surface — so a missing wire is a compile
 * error rather than a runtime one.
 */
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
import type { MutableRefObject } from 'react';
import type { StorageAdapter } from '../../storage/storageAdapter';
import type { EntityCrudPorts } from './entityCrudController';
import type { SliceCorePorts } from './slicePorts';

/** The collection persistence calls this slice needs, picked from the storage adapter. */
export type CollectionActionsAdapterPort = Pick<
  StorageAdapter,
  'deleteAnimalReservation' |
  'deleteClientContact' |
  'deleteJournalEntry' |
  'deleteJudgeAssignment' |
  'deleteJudgeClub' |
  'deleteJudgeExpense' |
  'deleteLedgerEntry' |
  'deleteMileageLog' |
  'deleteProcessingLog' |
  'deleteWaitlistEntry' |
  'deleteWoolHarvest' |
  'deleteYouthProjectBook' |
  'replaceSnapshot' |
  'saveAnimal' |
  'saveAnimalReservation' |
  'saveClientContact' |
  'saveJournalEntry' |
  'saveJudgeAssignment' |
  'saveJudgeClub' |
  'saveJudgeExpense' |
  'saveLedgerEntry' |
  'saveMileageLog' |
  'saveProcessingLog' |
  'saveTask' |
  'saveWaitlistEntry' |
  'saveWoolHarvest' |
  'saveYouthProjectBook'
>;

export interface CollectionActionsDeps extends SliceCorePorts {
  entityCrudPorts: EntityCrudPorts;
  adapterRef: MutableRefObject<CollectionActionsAdapterPort | null>;
  snapshot: WorkspaceSnapshot | null;
  photoCacheRef: Parameters<typeof clearPhotoCache>[0];
  saveSafetyRollingBackup: (snapshot: WorkspaceSnapshot) => Promise<unknown>;
  activeSpeciesNameRef: MutableRefObject<string>;
  clearLocalSyncAndBackupReminderState: () => Promise<void>;
  setWipedRecoveryContext: (
    context: import('../../storage/opfsStorage').WipedStorageRecoveryContext | null
  ) => void;
  setImportConflictAlert: (
    alert: { message: string; speciesNames: string[]; conflictedCount: number } | null
  ) => void;
}

export function useCollectionActions(deps: CollectionActionsDeps) {
  const {
    entityCrudPorts,
    adapterRef,
    snapshot,
    snapshotRef,
    photoCacheRef,
    saveSafetyRollingBackup,
    deviceId,
    nextEntityRev,
    notify,
    reportPersistenceFailure,
    enqueueStoreMutation,
    reloadFromAdapter,
    recordOutboxOps,
    activeSpeciesNameRef,
    clearLocalSyncAndBackupReminderState,
    setWipedRecoveryContext,
    setImportConflictAlert,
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

  const saveClientContact = useCallback(
    async (
      draft: Omit<ClientContact, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }
    ): Promise<string | null> => {
      const saved = await saveEntityRecord(
        entityCrudPorts,
        {
          entityType: 'clientContact',
          readRows: (snap) => snap?.clientContacts,
          build: (contact, base) => ({
            ...contact,
            ...base,
            fullName: (contact.fullName || '').trim() || 'Buyer',
            ranchOrHerdName: (contact.ranchOrHerdName || '').trim(),
            email: (contact.email || '').trim(),
            phone: (contact.phone || '').trim(),
            preferredContact: normalizePreferredContactMethod(contact.preferredContact, 'sms'),
            clientKind: normalizeClientKind(contact.clientKind, 'pet_buyer'),
            cityState: (contact.cityState || '').trim(),
            shippingAddress: (contact.shippingAddress || '').trim(),
            tags: Array.isArray(contact.tags)
              ? Array.from(new Set(contact.tags.map((t) => t.trim()).filter(Boolean)))
              : [],
            notes: (contact.notes || '').trim(),
          }),
          persist: (contact) => adapterRef.current!.saveClientContact(contact),
          describe: (contact) => `Saved client contact: ${contact.fullName}.`,
          failureLabel: (contact) => `save client contact ${contact.fullName}`,
        },
        draft
      );
      return saved ? saved.id : null;
    },
    [entityCrudPorts]
  );

  const deleteClientContact = useCallback(
    async (id: string) =>
      deleteEntityRecord(
        entityCrudPorts,
        {
          entityType: 'clientContact',
          readRows: (snap) => snap?.clientContacts,
          remove: (contactId) => adapterRef.current!.deleteClientContact(contactId),
          message: 'Client contact deleted.',
          failureLabel: 'delete client contact',
        },
        id
      ),
    [entityCrudPorts]
  );

  const saveWaitlistEntry = useCallback(
    async (
      draft: Omit<WaitlistEntry, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }
    ): Promise<string | null> => {
      const saved = await saveEntityRecord(
        entityCrudPorts,
        {
          entityType: 'waitlistEntry',
          readRows: (snap) => snap?.waitlistEntries,
          build: (entry, base, snap): WaitlistEntry => {
            const linkedClient = entry.clientId
              ? (snap?.clientContacts ?? []).find((c) => c.id === entry.clientId)
              : undefined;
            const maxBudgetNum =
              entry.maxBudgetCents !== undefined && Number.isFinite(Number(entry.maxBudgetCents))
                ? Math.max(0, Math.round(Number(entry.maxBudgetCents)))
                : undefined;
            return {
              ...entry,
              ...base,
              clientName: linkedClient?.fullName || (entry.clientName || '').trim() || 'Buyer',
              priorityRank: Math.max(1, Math.round(Number(entry.priorityRank) || 1)),
              status: normalizeWaitlistStatus(entry.status, 'Active'),
              intent: normalizeWaitlistIntent(entry.intent, 'Show / Breeding'),
              desiredBreed: (entry.desiredBreed || '').trim(),
              desiredVariety: (entry.desiredVariety || '').trim(),
              preferredSex:
                entry.preferredSex === 'Male' || entry.preferredSex === 'Female'
                  ? entry.preferredSex
                  : 'Any',
              preferredBreedingId: entry.preferredBreedingId || undefined,
              requestedByDateIso: (entry.requestedByDateIso || '').trim(),
              inquiryDateIso: (entry.inquiryDateIso || '').trim() || todayDateIso(),
              followUpDateIso: (entry.followUpDateIso || '').trim(),
              lastContactedDateIso: (entry.lastContactedDateIso || '').trim(),
              maxBudgetCents: maxBudgetNum && maxBudgetNum > 0 ? maxBudgetNum : undefined,
              notes: (entry.notes || '').trim(),
            };
          },
          persist: (entry) => adapterRef.current!.saveWaitlistEntry(entry),
          describe: (entry) =>
            `Saved waitlist entry #${entry.priorityRank} for ${entry.clientName}.`,
          failureLabel: (entry) => `save waitlist entry for ${entry.clientName}`,
        },
        draft
      );
      return saved ? saved.id : null;
    },
    [entityCrudPorts]
  );

  const deleteWaitlistEntry = useCallback(
    async (id: string) =>
      deleteEntityRecord(
        entityCrudPorts,
        {
          entityType: 'waitlistEntry',
          readRows: (snap) => snap?.waitlistEntries,
          remove: (entryId) => adapterRef.current!.deleteWaitlistEntry(entryId),
          message: 'Waitlist entry deleted.',
          failureLabel: 'delete waitlist entry',
        },
        id
      ),
    [entityCrudPorts]
  );

  const saveAnimalReservation = useCallback(
    async (
      draft: Omit<AnimalReservation, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }
    ): Promise<string | null> => {
      const isEdit = Boolean(draft.id);
      const saved = await saveEntityRecord(
        entityCrudPorts,
        {
          entityType: 'animalReservation',
          readRows: (snap) => snap?.animalReservations,
          build: async (reservation, base, snap, prev): Promise<AnimalReservation> => {
            const linkedClient = reservation.clientId
              ? (snap?.clientContacts ?? []).find((c) => c.id === reservation.clientId)
              : undefined;
            const speciesReservations = (snap?.animalReservations ?? []).filter((r) =>
              isSameSpecies(r.species, reservation.species)
            );
            const { buildSuggestedAgreementNumber, evaluateReservationFinancials } =
              await import('../../domain/clientCrm');
            const agreementNumber =
              (reservation.agreementNumber || '').trim() ||
              prev?.agreementNumber ||
              buildSuggestedAgreementNumber(speciesReservations);
            const status = normalizeReservationStatus(reservation.status, 'Pending Deposit');
            const totalPriceCents = Math.max(
              0,
              Math.round(Number(reservation.totalPriceCents) || 0)
            );
            const depositRequiredCents = Math.max(
              0,
              Math.round(Number(reservation.depositRequiredCents) || 0)
            );
            const depositPaidCents = Math.max(
              0,
              Math.round(Number(reservation.depositPaidCents) || 0)
            );
            const fin = evaluateReservationFinancials({
              status,
              totalPriceCents,
              depositRequiredCents,
              depositPaidCents,
            });
            return {
              ...reservation,
              ...base,
              agreementNumber,
              clientName:
                linkedClient?.fullName || (reservation.clientName || '').trim() || 'Buyer',
              waitlistEntryId: reservation.waitlistEntryId || undefined,
              animalId: reservation.animalId || undefined,
              breedingId: reservation.breedingId || undefined,
              pickOrder:
                reservation.pickOrder !== undefined && Number(reservation.pickOrder) > 0
                  ? Math.round(Number(reservation.pickOrder))
                  : undefined,
              itemLabel: (reservation.itemLabel || '').trim() || 'Reserved Animal / Pick',
              status: isEdit ? status : fin.suggestedStatus,
              reservedDateIso: (reservation.reservedDateIso || '').trim() || todayDateIso(),
              holdExpiresDateIso: (reservation.holdExpiresDateIso || '').trim(),
              totalPriceCents,
              depositRequiredCents,
              depositPaidCents,
              depositDueDateIso: (reservation.depositDueDateIso || '').trim(),
              depositPaidDateIso: (reservation.depositPaidDateIso || '').trim(),
              pickupScheduledDateIso: (reservation.pickupScheduledDateIso || '').trim(),
              completedDateIso: (reservation.completedDateIso || '').trim(),
              balanceReminderDateIso: (reservation.balanceReminderDateIso || '').trim(),
              paymentMethod: (reservation.paymentMethod || '').trim(),
              ledgerEntryId: reservation.ledgerEntryId || undefined,
              termsSummary: (reservation.termsSummary || '').trim(),
              healthGuaranteeNotes: (reservation.healthGuaranteeNotes || '').trim(),
              notes: (reservation.notes || '').trim(),
            };
          },
          persist: (reservation) => adapterRef.current!.saveAnimalReservation(reservation),
          describe: (reservation) =>
            `Saved reservation ${reservation.agreementNumber} (${reservation.clientName}).`,
          failureLabel: (reservation) => `save reservation ${reservation.agreementNumber}`,
          cascade: async ({ row: reservation, snapshot: currentSnapshot, timestamp, ops }) => {
            if (
              !reservation.waitlistEntryId ||
              reservation.status === 'Cancelled' ||
              reservation.status === 'Inquiry Hold'
            ) {
              return;
            }
            const linkedWait = (currentSnapshot?.waitlistEntries ?? []).find(
              (entry) => entry.id === reservation.waitlistEntryId
            );
            if (!linkedWait || (linkedWait.status !== 'Active' && linkedWait.status !== 'Matched')) {
              return;
            }
            const nextWaitStatus: WaitlistEntry['status'] =
              reservation.status === 'Picked Up / Completed' ? 'Fulfilled' : 'Deposited';
            const waitRev = nextEntityRev(linkedWait.id, linkedWait._rev);
            const updatedWait: WaitlistEntry = {
              ...linkedWait,
              status: nextWaitStatus,
              _rev: waitRev,
              updatedAt: timestamp,
            };
            await adapterRef.current!.saveWaitlistEntry(updatedWait);
            ops.push(
              ...diffEntityFieldsToOperations({
                entityType: 'waitlistEntry',
                previous: linkedWait,
                next: updatedWait,
                deviceId,
                nextCounter: allocateNextLogicalCounter,
                timestamp,
                recordRev: waitRev,
              })
            );
          },
        },
        draft
      );
      return saved ? saved.id : null;
    },
    [entityCrudPorts, deviceId, nextEntityRev]
  );

  const deleteAnimalReservation = useCallback(
    async (id: string) => {
      return enqueueStoreMutation(async () => {
        const currentSnapshot = snapshotRef.current;
        const target = (currentSnapshot?.animalReservations ?? []).find((x) => x.id === id);
        const ts = getAdjustedNowIsoUtc();
        try {
          await adapterRef.current!.deleteAnimalReservation(id);
          await recordOutboxOps([
            createOutboxOperation({
              entityType: 'animalReservation',
              entityUuid: id,
              deviceId,
              logicalCounter: allocateNextLogicalCounter(),
              fieldName: '__delete__',
              newValue: true,
              timestamp: ts,
              recordRev: nextEntityRev(id, target?._rev),
            }),
          ]);
          await reloadFromAdapter();
          notify('Reservation deleted.');
        } catch (err) {
          reportPersistenceFailure('delete reservation', err);
        }
      });
    },
    [
      enqueueStoreMutation,
      deviceId,
      nextEntityRev,
      recordOutboxOps,
      reloadFromAdapter,
      notify,
      reportPersistenceFailure,
    ]
  );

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

  const { completeReservationSale } = useReservationSale({
    enqueueStoreMutation,
    snapshotRef,
    fallbackSnapshot: snapshot,
    getAdapter: () => adapterRef.current!,
    deviceId,
    nextEntityRev,
    allocateNextLogicalCounter,
    nowIsoUtc: getAdjustedNowIsoUtc,
    recordOutboxOps,
    reloadFromAdapter,
    notify,
    reportPersistenceFailure,
  });

  // =============================================================================================
  // CRM reminders and species seeding
  // =============================================================================================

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

  // Factory reset and backup import
  // =============================================================================================

  const backupImportPorts = useMemo<BackupImportPorts>(
    () => ({
      snapshotRef,
      saveSafetyRollingBackup,
      clearPhotoCache: () => clearPhotoCache(photoCacheRef),
      replaceSnapshot: (next) => adapterRef.current!.replaceSnapshot(next),
      clearLocalSyncAndBackupReminderState,
      clearWipedRecoveryContext: () => setWipedRecoveryContext(null),
      reloadFromAdapter,
      setImportConflictAlert,
      logDiagnosticEvent,
    }),
    [saveSafetyRollingBackup, clearLocalSyncAndBackupReminderState, reloadFromAdapter]
  );

  const importJsonBackup = useCallback(
    async (jsonText: string, mode: 'merge' | 'replace') => {
      return enqueueStoreMutation(async () => {
        const currentSnapshot = snapshotRef.current;
        if (!currentSnapshot) return;
        try {
          invalidateSpeciesSelectorCache();
          const { parseWorkspaceBackupJson } = await import('../../domain/syncAndExports');
          const incoming = parseWorkspaceBackupJson(jsonText, currentSnapshot.settings);
          const installed = await installImportedSnapshot(backupImportPorts, {
            mode,
            incoming,
            safetyNote: 'Pre-JSON-replace safety snapshot',
          });
          if (!installed) return;
          const alertSuffix = installed.alertMessage ? ` ${installed.alertMessage}` : '';
          if (mode === 'replace') {
            notify(
              `Restored ${incoming.animals.length} animals & ${incoming.animalPhotos.length} photos from JSON backup.${alertSuffix}`
            );
          } else {
            notify(
              `UUID/Timestamp sync complete: +${installed.merged?.animalsAdded ?? 0} added, ${
                installed.merged?.animalsUpdated ?? 0
              } updated, ${installed.merged?.photosMerged ?? 0} photos merged.${alertSuffix}`
            );
          }
        } catch (err) {
          reportPersistenceFailure('import JSON backup', err);
          throw err;
        }
      });
    },
    [enqueueStoreMutation, backupImportPorts, notify, reportPersistenceFailure]
  );

  const importBackupArchiveBytes = useCallback(
    async (bytes: Uint8Array, fileName: string, mode: 'merge' | 'replace') => {
      return enqueueStoreMutation(async () => {
        const currentSnapshot = snapshotRef.current;
        if (!currentSnapshot) return;
        try {
          invalidateSpeciesSelectorCache();
          const { parseBackupArchiveOffThread } = await import('../../storage/offThreadWorkerClient');
          const parsed = await parseBackupArchiveOffThread(
            bytes,
            fileName,
            currentSnapshot.settings
          );

          if (parsed.kind === 'photos_only') {
            if (mode === 'replace') {
              throw new Error(
                'This ZIP contains only animal photos (photos/manifest.json without herd tables). Use "Merge (.JSON / .ZIP)" to restore photos without wiping your records.'
              );
            }
            const { mergePhotosOnlyIntoSnapshot } = await import('../../domain/backupArchive');
            const photoMerge = mergePhotosOnlyIntoSnapshot(
              currentSnapshot,
              parsed.photos,
              parsed.manifestEntries
            );
            await adapterRef.current!.replaceSnapshot(photoMerge.nextSnapshot);
            await reloadFromAdapter();
            const skippedMsg =
              photoMerge.unmatchedSkipped > 0
                ? ` (${photoMerge.unmatchedSkipped} unmatched skipped)`
                : '';
            logDiagnosticEvent({
              level: 'info',
              category: 'storage',
              message: `Merged photos-only archive "${fileName}" (+${photoMerge.photosAdded} added, ${photoMerge.photosUpdated} updated)`,
            });
            notify(
              `Photos archive merged: +${photoMerge.photosAdded} added, ${photoMerge.photosUpdated} updated${skippedMsg}.`
            );
            return;
          }

          const installed = await installImportedSnapshot(backupImportPorts, {
            mode,
            incoming: parsed.snapshot,
            safetyNote: 'Pre-archive-replace safety snapshot',
          });
          if (!installed) return;
          const alertSuffix = installed.alertMessage ? ` ${installed.alertMessage}` : '';

          if (mode === 'replace') {
            logDiagnosticEvent({
              level: 'info',
              category: 'storage',
              message: `Restored full archive "${fileName}" (${parsed.snapshot.animals.length} animals, ${parsed.photosReconstructed} photos)`,
            });
            notify(
              `Restored ${parsed.snapshot.animals.length} animals & ${parsed.photosReconstructed} photos from ${parsed.sourceFormat.toUpperCase()} backup.${alertSuffix}`
            );
          } else {
            logDiagnosticEvent({
              level: 'info',
              category: 'storage',
              message: `Merged archive "${fileName}" (+${
                installed.merged?.animalsAdded ?? 0
              } added, ${installed.merged?.photosMerged ?? 0} photos merged)`,
            });
            notify(
              `Merge complete: +${installed.merged?.animalsAdded ?? 0} added, ${
                installed.merged?.animalsUpdated ?? 0
              } updated, ${installed.merged?.photosMerged ?? 0} photos merged.${alertSuffix}`
            );
          }

        } catch (err) {
          logDiagnosticEvent({
            level: 'error',
            category: isMemoryLikeError(err) ? 'memory' : 'storage',
            message: `Archive import failed for "${fileName}" (${bytes.byteLength} bytes, mode=${mode})`,
            error: err,
          });
          throw err;
        }
      });
    },
    [enqueueStoreMutation, backupImportPorts, notify]
  );


  return {
    completeReservationSale,
    saveLedgerEntry,
    deleteLedgerEntry,
    saveProcessingLog,
    deleteProcessingLog,
    saveYouthProjectBook,
    deleteYouthProjectBook,
    saveClientContact,
    deleteClientContact,
    saveWaitlistEntry,
    deleteWaitlistEntry,
    saveAnimalReservation,
    deleteAnimalReservation,
    saveWoolHarvest,
    deleteWoolHarvest,
    saveMileageLog,
    deleteMileageLog,
    saveJournalEntry,
    deleteJournalEntry,
    saveJudgeClub,
    deleteJudgeClub,
    saveJudgeAssignment,
    deleteJudgeAssignment,
    saveJudgeExpense,
    deleteJudgeExpense,
    createCrmReminderTask,
    importJsonBackup,
    importBackupArchiveBytes,
  };
}
