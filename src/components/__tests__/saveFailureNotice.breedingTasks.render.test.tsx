// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A failed save must be visible where the keeper is, not only in the banner at
 * the top of the page. These tests force a failure and check the short line stands by the breeding
 * and chore controls, then clears.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Placement tests for `SaveFailureNotice` on the Breeding and Tasks/calendar screens. The store
 * records the failure through `recordSaveFailure` (its single writer, `reportPersistenceFailure`);
 * these tests call it directly with the label each screen's saves report, because the screen props
 * are stubs and never touch storage. `clearSaveFailureNotice` is what a later successful save and
 * the banner's Dismiss both run.
 */
import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { BreedingScreen } from '../BreedingScreen';
import { TasksScreen } from '../TasksScreen';
import { activeDataFrom } from './activeSpeciesDataFixture';
import {
  makeAnimal,
  makeEmptySnapshot,
  makeSettings,
  makeSpeciesProfile,
} from '../../domain/__tests__/testFixtures';
import { makeCompactSampleSnapshot } from '../../domain/__tests__/testFixtures';
import type { WorkspaceTask } from '../../domain/models';
import {
  clearSaveFailureNotice,
  recordSaveFailure,
} from '../../app/saveFailureNoticeStore';

const profile = makeSpeciesProfile('Rabbit');

afterEach(() => {
  act(() => clearSaveFailureNotice());
  cleanup();
});

function renderBreedingScreen() {
  const animals = [
    makeAnimal('sire-1', { name: 'Clover', tattoo: 'CL1', sex: 'Male' }),
    makeAnimal('dam-1', { name: 'Willow', tattoo: 'WL2', sex: 'Female' }),
  ];
  const activeData = activeDataFrom(
    makeEmptySnapshot({ speciesProfiles: [profile], animals, breedings: [], tasks: [] }),
    profile.name
  );
  render(
    <BreedingScreen
      activeData={activeData}
      settings={makeSettings()}
      onLogBreeding={vi.fn(async () => true)}
      onUpdateOutcome={vi.fn(async () => true)}
      onRecalculatePostBirthTasks={vi.fn(async () => true)}
      onDeleteBreeding={vi.fn()}
      onConsumePreselectedGrowthAnimalIds={vi.fn()}
      onSaveTargetWeightCurve={vi.fn(async () => true)}
      onUpdateSettings={vi.fn()}
    />
  );
}

function renderTasksScreen() {
  const chore: WorkspaceTask = {
    id: 'task-1',
    species: profile.name,
    title: 'Fill water bottles',
    category: 'Care',
    priority: 'Normal',
    dueDateIso: '2026-12-01',
    linkedAnimalId: '',
    linkedAnimalName: '',
    linkedBreedingId: '',
    completed: false,
    createdAt: '2026-11-01T00:00:00.000Z',
    updatedAt: '2026-11-01T00:00:00.000Z',
  };
  const activeData = activeDataFrom(makeCompactSampleSnapshot(), undefined, {
    tasks: [chore],
  });
  render(
    <TasksScreen
      activeData={activeData}
      settings={makeSettings()}
      onBackToHub={vi.fn()}
      onOpenAnimal={vi.fn()}
      onSaveTask={vi.fn(async () => true)}
      onToggleTaskCompleted={vi.fn()}
      onDeleteTask={vi.fn()}
    />
  );
}

describe('save failure short line — Breeding and Tasks', () => {
  it('breeding: a failed breeding-record save shows the short line by the breeding actions and a later save clears it', () => {
    renderBreedingScreen();
    expect(screen.queryByText('Not saved.')).toBeNull();

    act(() => recordSaveFailure('save breeding record'));

    const line = screen.getByText('Not saved.');
    const alert = line.closest('[role="alert"]');
    expect(alert).not.toBeNull();
    // It stands directly under the pairing logger, the card that holds the save button, and above
    // the breeding ledger — not at the top of the document.
    expect(alert!.previousElementSibling?.className).toContain('grid');
    expect(
      alert!.parentElement?.contains(
        screen.getByRole('button', { name: `Log ${profile.name} Breeding` })
      )
    ).toBe(true);
    expect(alert!.textContent).toContain('Open the warning');

    // A later save that succeeds runs the same clear as the banner's Dismiss.
    act(() => clearSaveFailureNotice());
    expect(screen.queryByText('Not saved.')).toBeNull();
  });

  it('tasks: a failed chore update shows the short line by the chore controls and dismissing clears it', () => {
    renderTasksScreen();
    expect(screen.queryByText('Not saved.')).toBeNull();

    act(() => recordSaveFailure('update task completion'));

    const line = screen.getByText('Not saved.');
    const alert = line.closest('[role="alert"]');
    expect(alert).not.toBeNull();
    // It stands right above the chore list, beside the filter row and the add form.
    const list = screen.getByLabelText('Task list');
    expect(alert!.nextElementSibling).toBe(list);
    expect(screen.getAllByRole('button', { name: /Add a chore/i }).length).toBeGreaterThan(0);

    act(() => clearSaveFailureNotice());
    expect(screen.queryByText('Not saved.')).toBeNull();
  });
});
