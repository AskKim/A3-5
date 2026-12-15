// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * BREED-CHORES-MISSING-1 — created but hidden.
 *
 * The defect report: after logging a Rabbit breeding the Rabbit Master Task List read
 * `0 open, 3 done` and the cascade chores were nowhere in the app. The chores were created at
 * breeding time and linked to the dam, but the old species task selector hid every open chore
 * linked to an archived, sold or retired animal while still listing completed ones. A retired dam
 * with three completed chores therefore showed `Open (0) Done (3)`.
 *
 * This drives the real store, the real write queue, the real species selectors and the real hub
 * component. It fails on the old selector (Open (0), the six chores missing) and passes once the
 * chores stay listed. It also checks that the breeding preview and the hub agree on the set, and
 * that deleting the breeding removes its chores.
 */
import 'fake-indexeddb/auto';
import { act, cleanup, render, renderHook, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Animal, WorkspaceTask } from '../../domain/models';
import { generateCascadedTasksForBreeding } from '../../domain/taskMaster';
import { makeAnimal, makeEmptySnapshot, makeSpeciesProfile } from '../../domain/__tests__/testFixtures';
import { setOpfsRootResolverForTest } from '../../storage/opfsStorage';
import { useWorkspaceStore } from '../../hooks/useWorkspaceStore';
import { SpeciesDashboardScreen } from '../SpeciesDashboardScreen';
import { createMemoryStorageAdapter } from '../../hooks/__tests__/support/memoryStorageAdapter';

Object.defineProperty(Element.prototype, 'scrollIntoView', {
  configurable: true,
  writable: true,
  value: vi.fn(),
});

afterEach(() => {
  cleanup();
  setOpfsRootResolverForTest(null);
});

const sire = makeAnimal('buck-1', { name: 'Atlas', sex: 'Male', status: 'Active' });
const dam = makeAnimal('doe-1', { name: 'Briar', sex: 'Female', status: 'Retired' });
const profile = makeSpeciesProfile('Rabbit');

function doneChore(id: string, title: string, dueDateIso: string): WorkspaceTask {
  return {
    id,
    species: 'Rabbit',
    title,
    category: 'Other',
    priority: 'Normal',
    dueDateIso,
    linkedAnimalId: dam.id,
    linkedAnimalName: dam.name,
    linkedBreedingId: '',
    completed: true,
    createdAt: '2026-11-01T00:00:00.000Z',
    updatedAt: '2026-11-01T00:00:00.000Z',
  };
}

describe('BREED-CHORES-MISSING-1 — the hub shows the cascade chores for a retired dam', () => {
  it('shows Open (6) beside the 3 done chores, matches the preview, and clears on delete', async () => {
    const doneTasks = [
      doneChore('done-1', 'Old chore one: Briar', '2026-10-01'),
      doneChore('done-2', 'Old chore two: Briar', '2026-10-02'),
      doneChore('done-3', 'Old chore three: Briar', '2026-10-03'),
    ];
    const adapter = createMemoryStorageAdapter(
      makeEmptySnapshot({ speciesProfiles: [profile], animals: [sire, dam], tasks: doneTasks })
    );
    const view = renderHook(() => useWorkspaceStore({ storageAdapter: adapter }));
    await waitFor(() => expect(view.result.current.isLoading).toBe(false), { timeout: 10_000 });
    await waitFor(() => expect(view.result.current.snapshot).not.toBeNull(), { timeout: 10_000 });
    await act(async () => {
      view.result.current.setRoute('breeding');
    });

    let ok = false;
    await act(async () => {
      ok = await view.result.current.logBreedingWithCascade({
        sire: view.result.current.snapshot!.animals.find((a) => a.id === sire.id) as Animal,
        dam: view.result.current.snapshot!.animals.find((a) => a.id === dam.id) as Animal,
        bredDateIso: '2026-12-15',
        status: 'Bred',
        notes: '',
        autoScheduleChores: true,
      });
    });
    expect(ok).toBe(true);

    await act(async () => {
      view.result.current.setRoute('dashboard');
    });
    await waitFor(() => expect(view.result.current.activeSpeciesData).not.toBeNull());

    const store = view.result.current;
    const snapshot = store.snapshot!;
    const activeData = store.activeSpeciesData!;
    const breeding = snapshot.breedings.find((b) => b.damId === dam.id)!;
    expect(breeding).toBeTruthy();

    // What the Breeding page's preview computes for this pair and date.
    const preview = generateCascadedTasksForBreeding(
      {
        ...breeding,
        id: 'preview',
        expectedDueDateIso: breeding.expectedDueDateIso,
        actualBirthDateIso: '',
      },
      profile
    );
    expect(preview).toHaveLength(6);

    // The hub receives the same six tasks, open and linked to the dam and the breeding.
    const hubTasks = activeData.tasks.filter((t) => t.linkedBreedingId === breeding.id);
    expect(hubTasks).toHaveLength(preview.length);
    expect(hubTasks.every((t) => t.completed === false)).toBe(true);
    expect(hubTasks.every((t) => t.linkedAnimalId === dam.id)).toBe(true);
    expect(hubTasks.every((t) => /^\d{4}-\d{2}-\d{2}$/.test(t.dueDateIso))).toBe(true);
    expect(hubTasks.map((t) => `${t.title}|${t.dueDateIso}`).sort()).toEqual(
      preview.map((t) => `${t.title}|${t.dueDateIso}`).sort()
    );

    render(
      <SpeciesDashboardScreen
        store={store}
        snapshot={snapshot}
        activeData={activeData}
        isPinned={false}
        onNavigate={vi.fn()}
        onOpenAnimal={vi.fn()}
        onOpenSettings={vi.fn()}
      />
    );

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Open (6)' })).toBeTruthy();
    });
    expect(screen.getByRole('button', { name: 'Done (3)' })).toBeTruthy();
    for (const task of preview) {
      expect(screen.getByText(task.title)).toBeTruthy();
    }

    // Deleting the breeding removes its chores: no orphans survive.
    await act(async () => {
      await store.deleteBreeding(breeding.id);
    });
    await waitFor(() => {
      expect(
        view.result.current.snapshot!.tasks.some((t) => t.linkedBreedingId === breeding.id)
      ).toBe(false);
    });
    const fresh = view.result.current;
    expect(fresh.snapshot!.breedings.some((b) => b.id === breeding.id)).toBe(false);
    expect(fresh.activeSpeciesData!.tasks.some((t) => t.linkedBreedingId === breeding.id)).toBe(
      false
    );
    cleanup();
    render(
      <SpeciesDashboardScreen
        store={fresh}
        snapshot={fresh.snapshot!}
        activeData={fresh.activeSpeciesData!}
        isPinned={false}
        onNavigate={vi.fn()}
        onOpenAnimal={vi.fn()}
        onOpenSettings={vi.fn()}
      />
    );
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Open (0)' })).toBeTruthy();
    });
    expect(screen.getByRole('button', { name: 'Done (3)' })).toBeTruthy();
  });
});
