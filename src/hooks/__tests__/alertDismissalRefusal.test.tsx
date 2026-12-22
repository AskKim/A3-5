// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A refused save must not report a dismissal. Pressing the Home due-task
 * alert's Ignore Permanently button when the settings save fails shows the refusal, never
 * "Dismissed ...".
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Boots the real workspace store on the in-memory adapter, fails `saveSettings`, then presses the
 * alert action on `HomeSpeciesScreen` wired to the store the way `src/components/routes/home.tsx`
 * wires it. The toast (`statusMessage`) must carry no dismissal words and the refusal
 * (`errorMessage`) must be the one `reportPersistenceFailure` sets.
 */
import 'fake-indexeddb/auto';
import { act, cleanup, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { HomeSpeciesScreen } from '../../components/HomeSpeciesScreen';
import { todayDateIso } from '../../domain/models';
import type { WorkspaceTask } from '../../domain/models';
import { makeEmptySnapshot, makeSettings } from '../../domain/__tests__/testFixtures';
import { clearSaveFailureNotice } from '../../app/saveFailureNoticeStore';
import { useWorkspaceStore } from '../useWorkspaceStore';
import { createMemoryStorageAdapter } from './support/memoryStorageAdapter';

afterEach(() => {
  act(() => clearSaveFailureNotice());
  cleanup();
});

const TODAY = todayDateIso();

function dueRabbitTask(): WorkspaceTask {
  return {
    id: 't-rabbit',
    species: 'Rabbit',
    title: 'Feed the herd',
    category: 'Care',
    priority: 'High',
    dueDateIso: TODAY,
    startDateIso: '',
    linkedAnimalId: '',
    linkedAnimalName: '',
    linkedBreedingId: '',
    completed: false,
    createdAt: '2026-11-01T10:00:00.000Z',
    updatedAt: '2026-11-01T10:00:00.000Z',
    _rev: 1,
  };
}

async function bootedStoreWithRefusingSettingsSave() {
  const snapshot = makeEmptySnapshot({
    settings: makeSettings({ workspaceNameOnboarded: true }),
    tasks: [dueRabbitTask()],
  });
  const adapter = createMemoryStorageAdapter(snapshot);
  adapter.saveSettings = async () => {
    throw new Error('write blocked');
  };
  const view = renderHook(() => useWorkspaceStore({ storageAdapter: adapter }));
  await waitFor(() => expect(view.result.current.isLoading).toBe(false), { timeout: 10_000 });
  await waitFor(() => expect(view.result.current.snapshot).not.toBeNull(), { timeout: 10_000 });
  return view;
}

describe('a refused save on a task alert action', () => {
  it('shows the refusal and no dismissal words when Ignore Permanently cannot save', async () => {
    const view = await bootedStoreWithRefusingSettingsSave();
    render(
      <HomeSpeciesScreen
        snapshot={view.result.current.snapshot!}
        onOpenSpecies={() => {}}
        onMoveSpeciesCard={() => {}}
        onReorderSpeciesCards={() => {}}
        onSaveWorkspaceName={() => {}}
        onHideSummaryGrid={() => {}}
        onIgnoreTaskAlerts={(taskIds) => {
          void view.result.current.ignoreTaskAlertsPermanently(taskIds);
        }}
        onClearTaskAlertGroup={(speciesName, taskIds) => {
          void view.result.current.clearTaskAlertGroup(speciesName, taskIds);
        }}
        onNavigateToAddSpecies={() => {}}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Ignore Permanently' }));

    await waitFor(() =>
      expect(
        view.result.current.errorMessage !== null || view.result.current.statusMessage !== null
      ).toBe(true)
    );

    expect(view.result.current.statusMessage ?? '').not.toMatch(/Dismiss|Cleared/i);
    expect(view.result.current.errorMessage).toBe(
      'Could not save workspace preferences. Nothing was saved; try again.'
    );
  });

  it('shows the refusal and no cleared-alert words when Clear Alert cannot save', async () => {
    const view = await bootedStoreWithRefusingSettingsSave();
    render(
      <HomeSpeciesScreen
        snapshot={view.result.current.snapshot!}
        onOpenSpecies={() => {}}
        onMoveSpeciesCard={() => {}}
        onReorderSpeciesCards={() => {}}
        onSaveWorkspaceName={() => {}}
        onHideSummaryGrid={() => {}}
        onIgnoreTaskAlerts={(taskIds) => {
          void view.result.current.ignoreTaskAlertsPermanently(taskIds);
        }}
        onClearTaskAlertGroup={(speciesName, taskIds) => {
          void view.result.current.clearTaskAlertGroup(speciesName, taskIds);
        }}
        onNavigateToAddSpecies={() => {}}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Clear Alert' }));

    await waitFor(() =>
      expect(
        view.result.current.errorMessage !== null || view.result.current.statusMessage !== null
      ).toBe(true)
    );

    expect(view.result.current.statusMessage ?? '').not.toMatch(/Dismiss|Cleared/i);
    expect(view.result.current.errorMessage).toBe(
      'Could not save workspace preferences. Nothing was saved; try again.'
    );
  });
});
