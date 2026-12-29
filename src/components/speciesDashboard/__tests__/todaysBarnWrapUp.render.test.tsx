// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { TodaysBarnWrapUp } from '../TodaysBarnWrapUp';
import { buildDashboardStoreStub } from '../../__tests__/support/dashboardStoreStub';
import { makeAnimal, makeCompactSampleSnapshot } from '../../../domain/__tests__/testFixtures';
import type { CareLog, WorkspaceTask } from '../../../domain/models';
import { saveBackupNowAction } from '../../../app/backupNowAction';

vi.mock('../../../app/backupNowAction', () => ({
  saveBackupNowAction: vi.fn(async () => ({
    filename: 'pedigree-full-backup-test.json',
    animals: 1,
    photos: 0,
    unreadableColdCount: 0,
  })),
}));

const TODAY = '2026-12-29';
const TS = '2026-12-29T12:00:00.000Z';

function makeTask(overrides: Partial<WorkspaceTask> & { id: string; title: string }): WorkspaceTask {
  return {
    species: 'Rabbit',
    category: 'Care',
    priority: 'Normal',
    dueDateIso: TODAY,
    linkedAnimalId: '',
    linkedAnimalName: '',
    linkedBreedingId: '',
    completed: false,
    createdAt: TS,
    updatedAt: TS,
    ...overrides,
  };
}

function makeCareLog(overrides: Partial<CareLog> & { id: string }): CareLog {
  return {
    species: 'Rabbit',
    animalId: 'a1',
    dateIso: TODAY,
    type: 'Weight Check',
    title: 'Weight Check',
    weightGrams: 3100,
    showLegEarned: false,
    notes: '',
    createdAt: TS,
    updatedAt: TS,
    ...overrides,
  };
}

function renderWrapUp(overrides: {
  careLogs?: CareLog[];
  tasks?: WorkspaceTask[];
  animals?: ReturnType<typeof makeAnimal>[];
} = {}) {
  const snapshot = makeCompactSampleSnapshot();
  const store = buildDashboardStoreStub(snapshot, {
    hydrateSnapshotForExport: vi.fn(async () => snapshot),
  });
  render(
    <TodaysBarnWrapUp
      todayIso={TODAY}
      activeData={{
        animals: overrides.animals ?? [makeAnimal('a1', { name: 'Hazel' })],
        tasks: overrides.tasks ?? [],
        breedings: [],
        careLogs: overrides.careLogs ?? [],
      }}
      snapshot={snapshot}
      store={store}
    />
  );
  return { store, snapshot };
}

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('TodaysBarnWrapUp (WO-84)', () => {
  it('shows a calm empty day without errors', () => {
    renderWrapUp();
    expect(screen.getByText('Quiet day in the barn.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Today's Wrap-Up/i }));
    expect(screen.getByRole('dialog')).toBeTruthy();
    expect(screen.getAllByText('Quiet day in the barn.').length).toBeGreaterThan(1);
    expect(screen.getByText('Nothing has slipped.')).toBeTruthy();
  });

  it('shows exact today counts, backs up on one press and closes on Escape', async () => {
    renderWrapUp({
      animals: [makeAnimal('a1', { name: 'Hazel' }), makeAnimal('a2', { name: 'Clover' })],
      careLogs: [
        makeCareLog({ id: 'w1', animalId: 'a1', dateIso: TODAY, weightGrams: 3100 }),
        makeCareLog({ id: 'w2', animalId: 'a2', dateIso: '2026-12-28', weightGrams: 3200 }),
        makeCareLog({
          id: 'c1',
          animalId: 'a2',
          dateIso: TODAY,
          type: 'Health / Vet',
          title: 'Vet check',
          weightGrams: 0,
        }),
      ],
      tasks: [
        makeTask({ id: 't1', title: 'Feed hay', completed: true, updatedAt: TS }),
        makeTask({ id: 't2', title: 'Old chore', dueDateIso: '2026-12-27' }),
      ],
    });

    const trigger = screen.getByRole('button', { name: /Today's Wrap-Up/i });
    trigger.focus();
    fireEvent.click(trigger);

    expect(screen.getByRole('dialog')).toBeTruthy();
    expect(screen.getByText('Weights · 1')).toBeTruthy();
    expect(screen.getByText('Hazel · 3100 g')).toBeTruthy();
    expect(screen.getByText('Chores completed · 1')).toBeTruthy();
    expect(screen.getByText('Care & treatments · 1')).toBeTruthy();
    expect(screen.getByText('Clover · Vet check')).toBeTruthy();
    expect(screen.getByText('Slipped / overdue chores · 1')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Back Up Now' }));
    expect(saveBackupNowAction).toHaveBeenCalledTimes(1);
    expect(await screen.findByText(/Saved pedigree-full-backup-test\.json/)).toBeTruthy();
    expect(screen.getByRole('status')).toBeTruthy();

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
    await waitFor(() => expect(document.activeElement).toBe(trigger));
  });
});
