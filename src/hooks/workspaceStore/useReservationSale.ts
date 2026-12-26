/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Completes a sale in one go, writing the payment, the animal, the waitlist and the reservation together.
 * PART 2 — FOR AI / DEVELOPERS:
 * Reservation sale completion, extracted from `useWorkspaceStore` as a sub-hook.
 *
 * Completing a sale is one queue slot that may write four entities: the income ledger entry (unless
 * the reservation already has one), the animal's sold status and price, the waitlist entry it came
 * from, and the reservation itself. They must land together — a half-applied sale either books money
 * without an animal or sells an animal without a receipt — so every row is written, its outbox diff
 * collected, and the outbox recorded once at the end.
 *
 * Ownership split: the store owns the adapter, snapshot ref, mutation queue and toast channel; this
 * slice only decides the order and the amounts.
 */
import { useCallback } from 'react';
import type {
  Animal,
  AnimalReservation,
  WorkspaceSnapshot,
  LedgerEntry,
  WaitlistEntry,
} from '../../domain/models';
import { isSameSpecies, todayDateIso } from '../../domain/models';
import { diffEntityFieldsToOperations, type SyncOperation } from '../../domain/syncOutbox';
import { localSaveNotice } from '../../app/localSaveNotice';
import { runMutation } from './slicePorts';

/** The adapter methods a sale completion uses. */
interface ReservationSaleAdapter {
  saveLedgerEntry(entry: LedgerEntry): Promise<void>;
  saveAnimal(animal: Animal): Promise<void>;
  saveWaitlistEntry(entry: WaitlistEntry): Promise<void>;
  saveAnimalReservation(reservation: AnimalReservation): Promise<void>;
}

export interface ReservationSaleDeps {
  enqueueStoreMutation: <T>(task: () => Promise<T>) => Promise<T>;
  snapshotRef: { current: WorkspaceSnapshot | null };
  /** React-state snapshot; only a fallback for when `snapshotRef.current` is still empty. */
  fallbackSnapshot: WorkspaceSnapshot | null;
  getAdapter: () => ReservationSaleAdapter;
  deviceId: string;
  nextEntityRev: (entityUuid: string, currentRev?: number) => number;
  allocateNextLogicalCounter: () => number;
  nowIsoUtc: () => string;
  recordOutboxOps: (operations: SyncOperation[]) => Promise<void>;
  reloadFromAdapter: () => Promise<void>;
  notify: (message: string) => void;
  reportPersistenceFailure: (actionLabel: string, error: unknown) => void;
}

interface CompleteReservationSaleParams {
  reservationId: string;
  completedDateIso?: string;
  markAnimalSold?: boolean;
  recordLedgerIncome?: boolean;
}

export async function completeReservationSaleAction(
  deps: ReservationSaleDeps,
  params: CompleteReservationSaleParams
): Promise<boolean> {
  return runMutation(deps, async () => {
    const latestSnapshot = deps.snapshotRef.current ?? deps.fallbackSnapshot;
    if (!latestSnapshot) return false;
    const target = (latestSnapshot.animalReservations ?? []).find(
      (r) => r.id === params.reservationId
    );
    if (!target) return false;
    const saleRef = target.agreementNumber || target.id;
    // Double-submit / already settled: a second completion must not book income again (9.4).
    if (target.status === 'Picked Up / Completed' || target.status === 'Cancelled') {
      deps.notify(`Sale ${saleRef} is already ${target.status}.`);
      return false;
    }

    const ts = deps.nowIsoUtc();
    const completedDateIso = (params.completedDateIso || '').trim() || todayDateIso();
    const finiteCents = (v: number) => (Number.isFinite(v) ? v : 0);
    const finalPaidCents = Math.max(0, finiteCents(target.totalPriceCents), finiteCents(target.depositPaidCents));
    // A prior partial commit may have landed the income row without the reservation update;
    // adopt that row instead of booking a second one on retry.
    const priorLedger = (latestSnapshot.ledgerEntries ?? []).find(
      (e) =>
        e.category === 'animal_sale' &&
        e.notes === `Completed reservation ${saleRef}`
    );
    let ledgerEntryId = target.ledgerEntryId || priorLedger?.id;
    const outboxOps: SyncOperation[] = [];
    let wroteAny = false;

    try {
      if (params.recordLedgerIncome && finalPaidCents > 0 && !ledgerEntryId) {
        const newLedgerId = `reservation-sale-${target.id}`;
        const ledgerRev = deps.nextEntityRev(newLedgerId);
        const ledgerEntry: LedgerEntry = {
          id: newLedgerId,
          species: target.species,
          dateIso: completedDateIso,
          entryType: 'income',
          category: 'animal_sale',
          amountCents: finalPaidCents,
          title: `${target.agreementNumber || 'Sale'} — ${target.itemLabel}`,
          vendorOrParty: target.clientName,
          linkedAnimalId: target.animalId,
          linkedBreedingId: target.breedingId,
          notes: `Completed reservation ${saleRef}`,
          _rev: ledgerRev,
          createdAt: ts,
          updatedAt: ts,
        };
        await deps.getAdapter().saveLedgerEntry(ledgerEntry);
        wroteAny = true;
        outboxOps.push(
          ...diffEntityFieldsToOperations({
            entityType: 'ledgerEntry',
            previous: undefined,
            next: ledgerEntry,
            deviceId: deps.deviceId,
            nextCounter: deps.allocateNextLogicalCounter,
            timestamp: ts,
            recordRev: ledgerRev,
          })
        );
        ledgerEntryId = newLedgerId;
      }

      if (params.markAnimalSold !== false && target.animalId) {
        const animalPrev = latestSnapshot.animals.find((a) => a.id === target.animalId);
        if (animalPrev && isSameSpecies(animalPrev.species, target.species)) {
          const animalRev = deps.nextEntityRev(animalPrev.id, animalPrev._rev);
          const updatedAnimal: Animal = {
            ...animalPrev,
            status: 'Sold',
            soldDateIso: animalPrev.soldDateIso || completedDateIso,
            salePriceCents: finalPaidCents > 0 ? finalPaidCents : animalPrev.salePriceCents,
            buyerName: target.clientName || animalPrev.buyerName,
            _rev: animalRev,
            updatedAt: ts,
          };
          await deps.getAdapter().saveAnimal(updatedAnimal);
        wroteAny = true;
          outboxOps.push(
            ...diffEntityFieldsToOperations({
              entityType: 'animal',
              previous: animalPrev,
              next: updatedAnimal,
              deviceId: deps.deviceId,
              nextCounter: deps.allocateNextLogicalCounter,
              timestamp: ts,
              recordRev: animalRev,
            })
          );
        }
      }

      if (target.waitlistEntryId) {
        const waitPrev = (latestSnapshot.waitlistEntries ?? []).find(
          (w) => w.id === target.waitlistEntryId
        );
        if (waitPrev && waitPrev.status !== 'Fulfilled' && isSameSpecies(waitPrev.species, target.species)) {
          const waitRev = deps.nextEntityRev(waitPrev.id, waitPrev._rev);
          const updatedWait: WaitlistEntry = {
            ...waitPrev,
            status: 'Fulfilled',
            _rev: waitRev,
            updatedAt: ts,
          };
          await deps.getAdapter().saveWaitlistEntry(updatedWait);
        wroteAny = true;
          outboxOps.push(
            ...diffEntityFieldsToOperations({
              entityType: 'waitlistEntry',
              previous: waitPrev,
              next: updatedWait,
              deviceId: deps.deviceId,
              nextCounter: deps.allocateNextLogicalCounter,
              timestamp: ts,
              recordRev: waitRev,
            })
          );
        }
      }

      const resRev = deps.nextEntityRev(target.id, target._rev);
      const updatedRes: AnimalReservation = {
        ...target,
        status: 'Picked Up / Completed',
        depositPaidCents: finalPaidCents,
        depositPaidDateIso: target.depositPaidDateIso || completedDateIso,
        completedDateIso,
        ledgerEntryId,
        _rev: resRev,
        updatedAt: ts,
      };
      await deps.getAdapter().saveAnimalReservation(updatedRes);
        wroteAny = true;
      outboxOps.push(
        ...diffEntityFieldsToOperations({
          entityType: 'animalReservation',
          previous: target,
          next: updatedRes,
          deviceId: deps.deviceId,
          nextCounter: deps.allocateNextLogicalCounter,
          timestamp: ts,
          recordRev: resRev,
        })
      );

      await deps.recordOutboxOps(outboxOps);
      await deps.reloadFromAdapter();
      deps.notify(
        localSaveNotice(`Completed sale for ${target.agreementNumber} (${target.clientName}).`)
      );
      return true;
    } catch (err) {
      if (wroteAny) {
        // Part of the sale landed. Reload so a retry sees it (and adopts the income row
        // instead of double-booking), and say plainly that it partly saved.
        try { await deps.reloadFromAdapter(); } catch { /* retry still guarded by status/ledger */ }
        deps.notify(
          `Sale ${saleRef} partly saved. Tap Complete again to finish; income will not be counted twice.`
        );
        return false;
      }
      deps.reportPersistenceFailure(`complete sale ${target.agreementNumber}`, err);
      return false;
    }
  });
}

export function useReservationSale(deps: ReservationSaleDeps) {
  const completeReservationSale = useCallback(
    (params: CompleteReservationSaleParams) => completeReservationSaleAction(deps, params),
    [
      deps.enqueueStoreMutation,
      deps.snapshotRef,
      deps.fallbackSnapshot,
      deps.getAdapter,
      deps.deviceId,
      deps.nextEntityRev,
      deps.allocateNextLogicalCounter,
      deps.nowIsoUtc,
      deps.recordOutboxOps,
      deps.reloadFromAdapter,
      deps.notify,
      deps.reportPersistenceFailure,
    ]
  );

  return { completeReservationSale };
}
