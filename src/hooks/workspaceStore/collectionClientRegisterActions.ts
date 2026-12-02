/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The client contacts, the waitlist and animal reservations half of the collection actions, kept beside the others so a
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

export function useCollectionClientRegisterActions(deps: CollectionActionsDeps) {
  const {
    entityCrudPorts,
    adapterRef,
    snapshot,
    snapshotRef,
    deviceId,
    nextEntityRev,
    notify,
    reportPersistenceFailure,
    enqueueStoreMutation,
    reloadFromAdapter,
    recordOutboxOps,
  } = deps;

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

  return {
    saveClientContact,
    deleteClientContact,
    saveWaitlistEntry,
    deleteWaitlistEntry,
    saveAnimalReservation,
    deleteAnimalReservation,
  };
}
