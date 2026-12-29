// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Covers updates to existing judge records (reading their previous row) and
 * persistence failures for each save, including the failure labels.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Path-focused suite for `src/hooks/workspaceStore/collectionJudgeNotebookActions.ts` beside
 * `collectionActions.test.tsx`.
 */

import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { JudgeAssignment, JudgeClubContact, JudgeExpense } from '../../domain/models';
import { makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import { BoundedPhotoDataCache } from '../../storage/photoHydration';
import type { EntityCrudPorts } from '../workspaceStore/entityCrudController';
import type { CollectionActionsDeps } from '../workspaceStore/collectionActionDeps';
import { useCollectionJudgeNotebookActions } from '../workspaceStore/collectionJudgeNotebookActions';

const TS = '2026-03-01T12:00:00.000Z';

type AdapterPort = NonNullable<CollectionActionsDeps['adapterRef']['current']>;
type JudgeClubDraft = Omit<JudgeClubContact, 'id' | 'createdAt' | 'updatedAt'>;
type JudgeAssignmentDraft = Omit<JudgeAssignment, 'id' | 'createdAt' | 'updatedAt'>;
type JudgeExpenseDraft = Omit<JudgeExpense, 'id' | 'createdAt' | 'updatedAt'>;

const clubDraft = (overrides: Partial<JudgeClubDraft> = {}): JudgeClubDraft => ({
  species: 'Rabbit',
  clubName: 'River Valley',
  sanctioningBody: 'ARBA',
  contactPerson: '',
  roleTitle: '',
  email: '',
  phone: '',
  cityState: '',
  venueName: '',
  notes: '',
  ...overrides,
});

const assignmentDraft = (overrides: Partial<JudgeAssignmentDraft> = {}): JudgeAssignmentDraft => ({
  species: 'Rabbit',
  showName: 'Spring Show',
  clubName: '',
  sanctioningBody: 'ARBA',
  showDateIso: '2026-04-01',
  endDateIso: '',
  location: '',
  venueAddress: '',
  assignmentRole: '',
  breedsAssigned: '',
  bidStatus: 'Bid Submitted',
  bidSubmittedDateIso: '',
  bidResponseDueIso: '',
  contractStatus: 'Not Sent',
  contractNumber: '',
  contractSignedDateIso: '',
  judgingFeeCents: 0,
  perDiemCents: 0,
  hotelProvided: false,
  mileageReimbursementRateCents: 70,
  estimatedMiles: 0,
  actualMiles: 0,
  feePaid: false,
  feePaidDateIso: '',
  contractTermsSummary: '',
  notes: '',
  ...overrides,
});

const expenseDraft = (overrides: Partial<JudgeExpenseDraft> = {}): JudgeExpenseDraft => ({
  species: 'Rabbit',
  dateIso: '2026-02-01',
  category: 'Other',
  description: 'Parking',
  vendor: '',
  amountCents: 1500,
  reimbursable: false,
  reimbursed: false,
  reimbursedDateIso: '',
  taxDeductible: true,
  notes: '',
  ...overrides,
});

function makeHarness(
  fail?: keyof AdapterPort,
  overrides: Partial<ReturnType<typeof makeEmptySnapshot>> = {}
) {
  const snapshot = makeEmptySnapshot(overrides);
  const snapshotRef = { current: snapshot };
  const persist = (method: keyof AdapterPort) =>
    vi.fn(async () => {
      if (method === fail) throw new Error(`${String(method)} failed`);
    });
  const adapter = {
    saveJudgeClub: persist('saveJudgeClub'),
    saveJudgeAssignment: persist('saveJudgeAssignment'),
    saveJudgeExpense: persist('saveJudgeExpense'),
    deleteJudgeClub: vi.fn(async () => {}),
    deleteJudgeAssignment: vi.fn(async () => {}),
    deleteJudgeExpense: vi.fn(async () => {}),
  } as unknown as AdapterPort;
  const notify = vi.fn();
  const reportPersistenceFailure = vi.fn();
  const enqueueStoreMutation = async <T,>(task: () => Promise<T>) => task();
  const recordOutboxOps = async (_operations: Parameters<EntityCrudPorts['recordOutboxOps']>[0]) => {};
  const entityCrudPorts: EntityCrudPorts = {
    snapshotRef,
    fallbackSnapshot: () => snapshot,
    enqueueStoreMutation,
    nextEntityRev: (_id, rev) => (rev ?? 0) + 1,
    recordOutboxOps,
    reloadFromAdapter: async () => {},
    notify,
    reportPersistenceFailure,
    deviceId: 'device-test',
    allocateNextLogicalCounter: () => 1,
    nowIsoUtc: () => TS,
    generateId: () => 'new-id',
  };
  const deps: CollectionActionsDeps = {
    entityCrudPorts,
    adapterRef: { current: adapter },
    snapshot,
    snapshotRef,
    photoCacheRef: { current: new BoundedPhotoDataCache(8, 8192) },
    saveSafetyRollingBackup: async () => null,
    activeSpeciesNameRef: { current: 'Rabbit' },
    clearLocalSyncAndBackupReminderState: async () => {},
    setWipedRecoveryContext: () => {},
    setImportConflictAlert: () => {},
    enqueueStoreMutation,
    deviceId: 'device-test',
    nextEntityRev: entityCrudPorts.nextEntityRev,
    allocateNextLogicalCounter: entityCrudPorts.allocateNextLogicalCounter,
    nowIsoUtc: entityCrudPorts.nowIsoUtc,
    recordOutboxOps,
    reloadFromAdapter: entityCrudPorts.reloadFromAdapter,
    notify,
    reportPersistenceFailure,
  };
  const { result } = renderHook(() => useCollectionJudgeNotebookActions(deps));
  return { actions: result.current, notify, reportPersistenceFailure };
}

describe('useCollectionJudgeNotebookActions path coverage', () => {
  it('refuses stale and deleted judge notebook records without writing', async () => {
    const h = makeHarness(undefined, {
      judgeClubs: [{ id: 'club-1', _rev: 2 } as JudgeClubContact],
      judgeAssignments: [{ id: 'assign-1', _rev: 2 } as JudgeAssignment],
      judgeExpenses: [{ id: 'expense-1', _rev: 2 } as JudgeExpense],
    });

    await expect(
      h.actions.saveJudgeClub({ ...clubDraft(), id: 'club-1', _rev: 1 })
    ).resolves.toBeNull();
    await expect(
      h.actions.saveJudgeAssignment({ ...assignmentDraft(), id: 'assign-1', _rev: 1 })
    ).resolves.toBeNull();
    await expect(
      h.actions.saveJudgeExpense({ ...expenseDraft(), id: 'expense-1', _rev: 1 })
    ).resolves.toBeNull();
    await expect(
      h.actions.saveJudgeClub({ ...clubDraft(), id: 'deleted-club', _rev: 1 })
    ).resolves.toBeNull();

    expect(h.notify).toHaveBeenCalledWith(
      'Not saved: this record changed in another tab. Reload and try again.'
    );
  });

  it('reads the previous row when updating existing judge records', async () => {
    const h = makeHarness();

    await expect(h.actions.saveJudgeClub({ ...clubDraft(), id: 'club-1' })).resolves.toBe(
      'club-1'
    );
    await expect(
      h.actions.saveJudgeAssignment({ ...assignmentDraft(), id: 'assign-1' })
    ).resolves.toBe('assign-1');
    await expect(h.actions.saveJudgeExpense({ ...expenseDraft(), id: 'expense-1' })).resolves.toBe(
      'expense-1'
    );
  });

  it('reports each failed judge save with its own label', async () => {
    const club = makeHarness('saveJudgeClub');
    await expect(club.actions.saveJudgeClub({ ...clubDraft(), id: 'club-1' })).resolves.toBeNull();
    expect(club.reportPersistenceFailure).toHaveBeenCalledWith(
      'save club contact',
      expect.any(Error)
    );

    const assignment = makeHarness('saveJudgeAssignment');
    await expect(
      assignment.actions.saveJudgeAssignment({ ...assignmentDraft(), id: 'assign-1' })
    ).resolves.toBeNull();
    expect(assignment.reportPersistenceFailure).toHaveBeenCalledWith(
      'save show assignment',
      expect.any(Error)
    );

    const expense = makeHarness('saveJudgeExpense');
    await expect(
      expense.actions.saveJudgeExpense({ ...expenseDraft(), id: 'expense-1' })
    ).resolves.toBeNull();
    expect(expense.reportPersistenceFailure).toHaveBeenCalledWith(
      'save judging expense',
      expect.any(Error)
    );
  });
});
