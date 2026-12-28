/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Reads client contacts, waitlist entries and animal reservations from a backup.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Client register reader moved verbatim out of `src/domain/workspaceBackupParsing.ts` (R10(a)); the barrel re-exports it.
 */
import {
  AnimalReservation,
  ClientContact,
  WaitlistEntry,
  YMD_DATE,
  normalizeClientKind,
  normalizePreferredContactMethod,
  normalizeReservationStatus,
  normalizeWaitlistIntent,
  normalizeWaitlistStatus,
  todayDateIso,
} from '../models';
import {
  isSafeRecordKey,
  sanitizePlainText,
  sanitizeSingleLineText,
} from '../inputSanitization';
import { backupFiniteNonNeg, isObj, safeId, stampOrFileStamp } from './shared';

/** Client CRM: contacts, waitlist entries and reservations. */
export function parseWorkspaceBackupClientRegisters(
  raw: Record<string, unknown>,
  ts: string
): {
  clientContacts: ClientContact[];
  waitlistEntries: WaitlistEntry[];
  animalReservations: AnimalReservation[];
} {
  const clientContacts: ClientContact[] = (
    Array.isArray(raw.clientContacts) ? raw.clientContacts : []
  )
    .filter(isObj)
    .map((cc: Record<string, unknown>) => ({
      id: safeId(cc.id),
      species: sanitizeSingleLineText(cc.species, 100) || 'Rabbit',
      fullName: sanitizeSingleLineText(cc.fullName, 140) || 'Buyer',
      ranchOrHerdName: sanitizeSingleLineText(cc.ranchOrHerdName || '', 160),
      email: sanitizeSingleLineText(cc.email || '', 160),
      phone: sanitizeSingleLineText(cc.phone || '', 60),
      preferredContact: normalizePreferredContactMethod(cc.preferredContact, 'sms'),
      clientKind: normalizeClientKind(cc.clientKind, 'pet_buyer'),
      cityState: sanitizeSingleLineText(cc.cityState || '', 140),
      shippingAddress: sanitizePlainText(cc.shippingAddress || '', 400),
      tags: Array.isArray(cc.tags)
        ? cc.tags
            .filter((t: unknown): t is string => typeof t === 'string' && t.trim().length > 0)
            .map((tag: string) => sanitizeSingleLineText(tag, 60))
            .filter(Boolean)
        : [],
      notes: sanitizePlainText(cc.notes || '', 5000),
      ...(typeof cc._rev === 'number' && Number.isFinite(cc._rev) ? { _rev: Math.floor(cc._rev) } : {}),
      createdAt: stampOrFileStamp(cc.createdAt, ts),
      updatedAt: stampOrFileStamp(cc.updatedAt, ts),
    }));

  const waitlistEntries: WaitlistEntry[] = (
    Array.isArray(raw.waitlistEntries) ? raw.waitlistEntries : []
  )
    .filter(isObj)
    .map((wl: Record<string, unknown>) => {
      const reqDate = typeof wl.requestedByDateIso === 'string' ? wl.requestedByDateIso.trim() : '';
      const inqDate = typeof wl.inquiryDateIso === 'string' ? wl.inquiryDateIso.trim() : '';
      const fuDate = typeof wl.followUpDateIso === 'string' ? wl.followUpDateIso.trim() : '';
      const lcDate = typeof wl.lastContactedDateIso === 'string' ? wl.lastContactedDateIso.trim() : '';
      const rawSex = String(wl.preferredSex || 'Any');
      const preferredSex: WaitlistEntry['preferredSex'] =
        rawSex === 'Male' || rawSex === 'Female' ? rawSex : 'Any';
      return {
        id: safeId(wl.id),
        species: sanitizeSingleLineText(wl.species, 100) || 'Rabbit',
        clientId: typeof wl.clientId === 'string' && isSafeRecordKey(wl.clientId) ? wl.clientId : '',
        clientName: sanitizeSingleLineText(wl.clientName || 'Buyer', 140),
        priorityRank: Math.max(1, Math.round(backupFiniteNonNeg(wl.priorityRank, 1))),
        status: normalizeWaitlistStatus(wl.status, 'Active'),
        intent: normalizeWaitlistIntent(wl.intent, 'Show / Breeding'),
        desiredBreed: sanitizeSingleLineText(wl.desiredBreed || '', 120),
        desiredVariety: sanitizeSingleLineText(wl.desiredVariety || '', 120),
        preferredSex,
        ...(typeof wl.preferredBreedingId === 'string' && isSafeRecordKey(wl.preferredBreedingId)
          ? { preferredBreedingId: wl.preferredBreedingId }
          : {}),
        requestedByDateIso: YMD_DATE.test(reqDate) ? reqDate : '',
        inquiryDateIso: YMD_DATE.test(inqDate) ? inqDate : todayDateIso(),
        followUpDateIso: YMD_DATE.test(fuDate) ? fuDate : '',
        lastContactedDateIso: YMD_DATE.test(lcDate) ? lcDate : '',
        ...(wl.maxBudgetCents !== undefined && Number(wl.maxBudgetCents) > 0
          ? { maxBudgetCents: Math.round(backupFiniteNonNeg(wl.maxBudgetCents, 0)) }
          : {}),
        notes: sanitizePlainText(wl.notes || '', 5000),
        ...(typeof wl._rev === 'number' && Number.isFinite(wl._rev) ? { _rev: Math.floor(wl._rev) } : {}),
        createdAt: stampOrFileStamp(wl.createdAt, ts),
        updatedAt: stampOrFileStamp(wl.updatedAt, ts),
      };
    });

  const animalReservations: AnimalReservation[] = (
    Array.isArray(raw.animalReservations) ? raw.animalReservations : []
  )
    .filter(isObj)
    .map((ar: Record<string, unknown>) => {
      const isoOrEmpty = (val: unknown) =>
        typeof val === 'string' && YMD_DATE.test(val.trim()) ? val.trim() : '';
      return {
        id: safeId(ar.id),
        species: sanitizeSingleLineText(ar.species, 100) || 'Rabbit',
        agreementNumber: sanitizeSingleLineText(ar.agreementNumber || '', 60),
        clientId: typeof ar.clientId === 'string' && isSafeRecordKey(ar.clientId) ? ar.clientId : '',
        clientName: sanitizeSingleLineText(ar.clientName || 'Buyer', 140),
        ...(typeof ar.waitlistEntryId === 'string' && isSafeRecordKey(ar.waitlistEntryId)
          ? { waitlistEntryId: ar.waitlistEntryId }
          : {}),
        ...(typeof ar.animalId === 'string' && isSafeRecordKey(ar.animalId)
          ? { animalId: ar.animalId }
          : {}),
        ...(typeof ar.breedingId === 'string' && isSafeRecordKey(ar.breedingId)
          ? { breedingId: ar.breedingId }
          : {}),
        ...(ar.pickOrder !== undefined && Number(ar.pickOrder) > 0
          ? { pickOrder: Math.round(backupFiniteNonNeg(ar.pickOrder, 1)) }
          : {}),
        itemLabel: sanitizeSingleLineText(ar.itemLabel || '', 180),
        status: normalizeReservationStatus(ar.status, 'Pending Deposit'),
        reservedDateIso: isoOrEmpty(ar.reservedDateIso) || todayDateIso(),
        holdExpiresDateIso: isoOrEmpty(ar.holdExpiresDateIso),
        totalPriceCents: Math.round(backupFiniteNonNeg(ar.totalPriceCents, 0)),
        depositRequiredCents: Math.round(backupFiniteNonNeg(ar.depositRequiredCents, 0)),
        depositPaidCents: Math.round(backupFiniteNonNeg(ar.depositPaidCents, 0)),
        depositDueDateIso: isoOrEmpty(ar.depositDueDateIso),
        depositPaidDateIso: isoOrEmpty(ar.depositPaidDateIso),
        pickupScheduledDateIso: isoOrEmpty(ar.pickupScheduledDateIso),
        completedDateIso: isoOrEmpty(ar.completedDateIso),
        balanceReminderDateIso: isoOrEmpty(ar.balanceReminderDateIso),
        paymentMethod: sanitizeSingleLineText(ar.paymentMethod || '', 80),
        ...(typeof ar.ledgerEntryId === 'string' && isSafeRecordKey(ar.ledgerEntryId)
          ? { ledgerEntryId: ar.ledgerEntryId }
          : {}),
        termsSummary: sanitizePlainText(ar.termsSummary || '', 5000),
        healthGuaranteeNotes: sanitizePlainText(ar.healthGuaranteeNotes || '', 5000),
        notes: sanitizePlainText(ar.notes || '', 5000),
        ...(typeof ar._rev === 'number' && Number.isFinite(ar._rev) ? { _rev: Math.floor(ar._rev) } : {}),
        createdAt: stampOrFileStamp(ar.createdAt, ts),
        updatedAt: stampOrFileStamp(ar.updatedAt, ts),
      };
    });

  return { clientContacts, waitlistEntries, animalReservations };
}
