// @vitest-environment jsdom
import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type {
  AnimalReservation,
  ClientContact,
  WaitlistEntry,
  WorkspaceSnapshot,
} from '../../domain/models';
import { makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import type { EntityCrudPorts } from '../workspaceStore/entityCrudController';
import type { CollectionActionsDeps } from '../workspaceStore/collectionActionDeps';
import { useCollectionClientRegisterActions } from '../workspaceStore/collectionClientRegisterActions';

const TS = '2026-03-01T12:00:00.000Z';

function makeHarness(snapshotOverrides: Partial<WorkspaceSnapshot> = {}) {
  const snapshot = makeEmptySnapshot(snapshotOverrides);
  const saved: Array<{ method: string; row: unknown }> = [];
  const failing = new Set<string>();
  const persist =
    (method: string) =>
    async (row: unknown): Promise<void> => {
      if (failing.has(method)) throw new Error(`${method} failed`);
      saved.push({ method, row });
    };
  const adapter = {
    saveClientContact: persist('saveClientContact'),
    saveWaitlistEntry: persist('saveWaitlistEntry'),
    saveAnimalReservation: persist('saveAnimalReservation'),
  } as unknown as NonNullable<CollectionActionsDeps['adapterRef']['current']>;
  const snapshotRef: { current: WorkspaceSnapshot | null } = { current: snapshot };
  const reportPersistenceFailure = vi.fn();
  const notify = vi.fn();
  const recordOutboxOps = vi.fn(async () => {});
  const reloadFromAdapter = vi.fn(async () => {});
  let counter = 0;
  let generated = 0;
  const nextEntityRev = (_id: string, rev?: number) => (rev ?? 0) + 1;
  const entityCrudPorts: EntityCrudPorts = {
    snapshotRef,
    fallbackSnapshot: () => snapshot,
    enqueueStoreMutation: async <T,>(task: () => Promise<T>) => task(),
    nextEntityRev,
    recordOutboxOps,
    reloadFromAdapter,
    notify,
    reportPersistenceFailure,
    deviceId: 'device-test',
    allocateNextLogicalCounter: () => {
      counter += 1;
      return counter;
    },
    nowIsoUtc: () => TS,
    generateId: () => {
      generated += 1;
      return `generated-${generated}`;
    },
  };
  const deps = {
    entityCrudPorts,
    adapterRef: { current: adapter },
    snapshotRef,
    deviceId: 'device-test',
    nextEntityRev,
    notify,
    reportPersistenceFailure,
    enqueueStoreMutation: async <T,>(task: () => Promise<T>) => task(),
    reloadFromAdapter,
    recordOutboxOps,
    allocateNextLogicalCounter: () => {
      counter += 1;
      return counter;
    },
    nowIsoUtc: () => TS,
  } as unknown as CollectionActionsDeps;
  const { result } = renderHook(() => useCollectionClientRegisterActions(deps));
  return { actions: result.current, adapter, saved, failing, reportPersistenceFailure, notify };
}

const clientDraft = (overrides: Partial<Omit<ClientContact, 'id' | 'createdAt' | 'updatedAt'>> = {}) => ({
  species: 'Rabbit',
  fullName: 'Ada Lovelace',
  ranchOrHerdName: '',
  email: '',
  phone: '',
  preferredContact: 'sms',
  clientKind: 'pet_buyer',
  cityState: '',
  shippingAddress: '',
  tags: [],
  notes: '',
  ...overrides,
}) as Omit<ClientContact, 'id' | 'createdAt' | 'updatedAt'>;

const waitlistDraft = (
  overrides: Partial<Omit<WaitlistEntry, 'id' | 'createdAt' | 'updatedAt'>> = {}
) =>
  ({
    species: 'Rabbit',
    clientId: '',
    clientName: 'Buyer',
    priorityRank: 1,
    status: 'Active',
    intent: 'Show / Breeding',
    desiredBreed: '',
    desiredVariety: '',
    preferredSex: 'Any',
    requestedByDateIso: '',
    inquiryDateIso: '2026-02-01',
    followUpDateIso: '',
    lastContactedDateIso: '',
    notes: '',
    ...overrides,
  }) as Omit<WaitlistEntry, 'id' | 'createdAt' | 'updatedAt'>;

const reservationDraft = (
  overrides: Partial<Omit<AnimalReservation, 'id' | 'createdAt' | 'updatedAt'>> = {}
) =>
  ({
    species: 'Rabbit',
    agreementNumber: 'SA-1',
    clientId: '',
    clientName: 'Buyer',
    itemLabel: 'Reserved Animal / Pick',
    status: 'Deposit Paid',
    reservedDateIso: '2026-02-01',
    holdExpiresDateIso: '',
    totalPriceCents: 5000,
    depositRequiredCents: 5000,
    depositPaidCents: 5000,
    depositDueDateIso: '',
    depositPaidDateIso: '',
    pickupScheduledDateIso: '',
    completedDateIso: '',
    balanceReminderDateIso: '',
    paymentMethod: '',
    termsSummary: '',
    healthGuaranteeNotes: '',
    notes: '',
    ...overrides,
  }) as Omit<AnimalReservation, 'id' | 'createdAt' | 'updatedAt'>;

describe('collection client register failure and cascade edges', () => {
  it('refuses stale and deleted client register records without writing', async () => {
    const h = makeHarness({
      clientContacts: [{ id: 'client-1', _rev: 2 } as ClientContact],
      waitlistEntries: [{ id: 'wait-1', _rev: 2 } as WaitlistEntry],
      animalReservations: [{ id: 'res-1', _rev: 2 } as AnimalReservation],
    });

    await expect(
      h.actions.saveClientContact({ ...clientDraft(), id: 'client-1', _rev: 1 })
    ).resolves.toBeNull();
    await expect(
      h.actions.saveWaitlistEntry({ ...waitlistDraft(), id: 'wait-1', _rev: 1 })
    ).resolves.toBeNull();
    await expect(
      h.actions.saveAnimalReservation({ ...reservationDraft(), id: 'res-1', _rev: 1 })
    ).resolves.toBeNull();
    await expect(
      h.actions.saveClientContact({ ...clientDraft(), id: 'deleted-client', _rev: 1 })
    ).resolves.toBeNull();

    expect(h.saved).toHaveLength(0);
    expect(h.notify).toHaveBeenCalledWith(
      'Not saved: this record changed in another tab. Reload and try again.'
    );
  });

  it('reports a failed client contact save with its failure label', async () => {
    const h = makeHarness();
    h.failing.add('saveClientContact');

    await h.actions.saveClientContact(clientDraft({ fullName: 'Ada Lovelace' }));

    expect(h.reportPersistenceFailure).toHaveBeenCalledWith(
      'save client contact Ada Lovelace',
      expect.any(Error)
    );
    expect(h.notify).not.toHaveBeenCalled();
  });

  it('reports a failed waitlist save with its failure label', async () => {
    const h = makeHarness();
    h.failing.add('saveWaitlistEntry');

    await h.actions.saveWaitlistEntry(waitlistDraft({ clientName: 'Grace Hopper' }));

    expect(h.reportPersistenceFailure).toHaveBeenCalledWith(
      'save waitlist entry for Grace Hopper',
      expect.any(Error)
    );
  });

  it('reports a failed reservation save with its failure label', async () => {
    const h = makeHarness();
    h.failing.add('saveAnimalReservation');

    await h.actions.saveAnimalReservation(reservationDraft({ agreementNumber: 'SA-77' }));

    expect(h.reportPersistenceFailure).toHaveBeenCalledWith(
      'save reservation SA-77',
      expect.any(Error)
    );
  });

  it('leaves the waitlist alone when the linked entry is missing or not active', async () => {
    const h = makeHarness({
      waitlistEntries: [
        {
          ...waitlistDraft({ status: 'Cancelled' }),
          id: 'wait-cancelled',
          _rev: 1,
          createdAt: TS,
          updatedAt: TS,
        },
      ],
    });

    await h.actions.saveAnimalReservation(
      reservationDraft({ waitlistEntryId: 'wait-missing', status: 'Deposit Paid' })
    );
    await h.actions.saveAnimalReservation(
      reservationDraft({ waitlistEntryId: 'wait-cancelled', status: 'Deposit Paid' })
    );

    expect(h.saved.filter((entry) => entry.method === 'saveAnimalReservation')).toHaveLength(2);
    expect(h.saved.some((entry) => entry.method === 'saveWaitlistEntry')).toBe(false);
  });
});
