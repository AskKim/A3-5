// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Behavioural coverage for the store's mutation seams. Every action goes through the real hook with
 * the in-memory adapter, so persistence, derived slices and revision stamping run instead of being
 * skipped as untested branches inside the 5,000-line hook.
 */

import 'fake-indexeddb/auto';
import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { parseWorkspaceBackupJson } from '../../domain/syncAndExports';
import { setOpfsRootResolverForTest } from '../../storage/opfsStorage';
import { useWorkspaceStore } from '../useWorkspaceStore';
import { createMemoryStorageAdapter } from './support/memoryStorageAdapter';
import { makeCompactSampleSnapshot, makeSettings } from '../../domain/__tests__/testFixtures';
import type { WorkspaceSnapshot } from '../../domain/models';

type Timestamped = { id: string; createdAt: string; updatedAt: string };

function first<T>(items: readonly T[] | undefined): T {
  const [item] = items ?? [];
  if (!item) throw new Error('missing fixture seed');
  return item;
}

function draftOf<T extends Timestamped>(seed: T): Omit<T, 'id' | 'createdAt' | 'updatedAt'> {
  const clone = structuredClone(seed) as Partial<T>;
  delete clone.id;
  delete clone.createdAt;
  delete clone.updatedAt;
  return clone as Omit<T, 'id' | 'createdAt' | 'updatedAt'>;
}

function crmSeed(): WorkspaceSnapshot {
  const raw = {
    settings: makeSettings(),
    speciesProfiles: [],
    ledgerEntries: [
      {
        id: 'ledger-seed',
        species: 'Rabbit',
        dateIso: '2026-05-01',
        entryType: 'expense',
        category: 'feed',
        amountCents: 1200,
        title: 'Pellets',
      },
    ],
    clientContacts: [{ id: 'client-seed', species: 'Rabbit', fullName: 'Ada Lovelace' }],
    waitlistEntries: [{ id: 'waitlist-seed', species: 'Rabbit', clientName: 'Ada Lovelace' }],
    animalReservations: [{ id: 'reservation-seed', species: 'Rabbit', status: 'hold' }],
  };
  return parseWorkspaceBackupJson(JSON.stringify(raw), makeSettings());
}

async function bootStore() {
  const sample = makeCompactSampleSnapshot();
  const crm = crmSeed();
  const snapshot: WorkspaceSnapshot = {
    ...sample,
    ledgerEntries: crm.ledgerEntries,
    clientContacts: crm.clientContacts,
    waitlistEntries: crm.waitlistEntries,
    animalReservations: crm.animalReservations,
  };
  const adapter = createMemoryStorageAdapter(snapshot);
  const view = renderHook(() => useWorkspaceStore({ storageAdapter: adapter }));
  await waitFor(() => expect(view.result.current.isLoading).toBe(false), { timeout: 10_000 });
  await waitFor(() => expect(view.result.current.snapshot).not.toBeNull(), { timeout: 10_000 });
  return { view, snapshot };
}

afterEach(() => {
  // Unmount before jsdom teardown so deferred React work cannot run without a window.
  cleanup();
  vi.restoreAllMocks();
  setOpfsRootResolverForTest(null);
});

describe('workspace store mutations', () => {
  it('saves, completes and deletes husbandry records', async () => {
    const { view, snapshot } = await bootStore();
    const api = () => view.result.current;

    await act(async () => {
      await api().saveCage({ ...draftOf(snapshot.cages[0]), id: 'cage-test', label: 'Test Cage' });
    });
    await waitFor(() => expect(api().snapshot!.cages.some((c) => c.id === 'cage-test')).toBe(true));

    const taskSeed = snapshot.tasks[0];
    await act(async () => {
      await api().saveTask({ ...draftOf(taskSeed), id: 'task-test', title: 'Test Task' });
    });
    await waitFor(() => expect(api().snapshot!.tasks.some((t) => t.id === 'task-test')).toBe(true));

    const savedTask = api().snapshot!.tasks.find((t) => t.id === 'task-test');
    expect(savedTask).toBeDefined();
    await act(async () => {
      await api().toggleTaskCompleted(savedTask!);
    });
    await waitFor(() =>
      expect(api().snapshot!.tasks.find((t) => t.id === 'task-test')?.completed).toBe(true)
    );

    await act(async () => {
      await api().addCareLog(draftOf(snapshot.careLogs[0]));
    });
    expect(api().snapshot!.careLogs.length).toBe(snapshot.careLogs.length + 1);

    await act(async () => {
      await api().deleteCage('cage-test');
    });
    await waitFor(() => expect(api().snapshot!.cages.some((c) => c.id === 'cage-test')).toBe(false));
  });

  it('saves and deletes CRM and ledger records', async () => {
    const { view, snapshot } = await bootStore();
    const api = () => view.result.current;

    await act(async () => {
      await api().saveLedgerEntry({
        ...draftOf(first(snapshot.ledgerEntries)),
        id: 'ledger-test',
        title: 'Feed Run',
      });
    });
    await waitFor(() =>
      expect(
        (api().snapshot!.ledgerEntries ?? []).some((entry) => entry.id === 'ledger-test')
      ).toBe(true)
    );

    await act(async () => {
      await api().saveClientContact({
        ...draftOf(first(snapshot.clientContacts)),
        id: 'client-test',
        fullName: 'Grace Hopper',
      });
    });
    await waitFor(() =>
      expect(        (api().snapshot!.clientContacts ?? []).some((client) => client.id === 'client-test')).toBe(true)
    );

    await act(async () => {
      await api().saveWaitlistEntry({
        ...draftOf(first(snapshot.waitlistEntries)),
        id: 'waitlist-test',
        clientName: 'Grace Hopper',
      });
    });
    await waitFor(() =>
      expect(
        (api().snapshot!.waitlistEntries ?? []).some((entry) => entry.id === 'waitlist-test')
      ).toBe(true)
    );

    await act(async () => {
      await api().saveAnimalReservation({
        ...draftOf(first(snapshot.animalReservations)),
        id: 'reservation-test',
        clientName: 'Grace Hopper',
      });
    });
    await waitFor(() =>
      expect(
        (api().snapshot!.animalReservations ?? []).some(
          (entry) => entry.id === 'reservation-test'
        )
      ).toBe(true)
    );

    await act(async () => {
      await api().deleteLedgerEntry('ledger-test');
      await api().deleteClientContact('client-test');
      await api().deleteWaitlistEntry('waitlist-test');
      await api().deleteAnimalReservation('reservation-test');
    });
    await waitFor(() =>
      expect((api().snapshot!.ledgerEntries ?? []).every((e) => e.id !== 'ledger-test')).toBe(
        true
      )
    );
    expect((api().snapshot!.clientContacts ?? []).every((c) => c.id !== 'client-test')).toBe(true);
    expect((api().snapshot!.waitlistEntries ?? []).every((w) => w.id !== 'waitlist-test')).toBe(
      true
    );
    expect(
      (api().snapshot!.animalReservations ?? []).every((r) => r.id !== 'reservation-test')
    ).toBe(true);
  });

  it('navigates through the route stack and steps back', async () => {
    const { view } = await bootStore();
    const api = () => view.result.current;
    expect(api().route).toBe('home');

    await act(async () => {
      api().selectSpeciesWorkspace('Rabbit', 'herd');
    });
    await waitFor(() => expect(api().route).toBe('herd'));

    // A browser Back step lands on the route the history stack recorded before it.
    await act(async () => {
      window.dispatchEvent(new PopStateEvent('popstate', { state: null }));
    });
    await waitFor(() => expect(api().route).toBe('home'));

    // Home is the bottom of the stack, so Back has nowhere to go and says so.
    await act(async () => {
      expect(api().goBack()).toBe(false);
    });
    expect(api().route).toBe('home');
  });

  it('opens an animal from another screen with one history entry and one Back to the source', async () => {
    const { view, snapshot } = await bootStore();
    const api = () => view.result.current;
    const animalId = snapshot.animals[0].id;

    await act(async () => {
      api().setRoute('tasks');
    });
    await waitFor(() => expect(api().route).toBe('tasks'));

    const pushSpy = vi.spyOn(window.history, 'pushState');
    await act(async () => {
      api().setSelectedAnimalId(animalId);
      api().setRoute('herd');
    });
    await waitFor(() => expect(api().route).toBe('herd'));
    expect(api().selectedAnimalId).toBe(animalId);
    expect(pushSpy).toHaveBeenCalledTimes(1);
    expect(window.history.state).toMatchObject({
      pedigreeRoute: 'herd',
      pedigreeAnimalDetail: animalId,
    });

    await act(async () => {
      window.dispatchEvent(new PopStateEvent('popstate', { state: { pedigreeRoute: 'tasks' } }));
    });
    await waitFor(() => expect(api().route).toBe('tasks'));
    expect(api().selectedAnimalId).toBeNull();
  });

  it('switches species, clears the selection and states the new workspace', async () => {
    const { view, snapshot } = await bootStore();
    const api = () => view.result.current;
    await act(async () => {
      api().setSelectedAnimalId(snapshot.animals[0].id);
    });
    expect(api().selectedAnimalId).toBe(snapshot.animals[0].id);

    await act(async () => {
      api().selectSpeciesWorkspace('Chicken', 'dashboard');
    });

    await waitFor(() => expect(api().activeSpeciesName).toBe('Chicken'));
    expect(api().route).toBe('dashboard');
    expect(api().selectedAnimalId).toBeNull();
    expect(api().pedigreeAnimalId).toBeNull();
  });

  it('updates settings, pins a landing species and reorders hub blocks', async () => {
    const { view, snapshot } = await bootStore();
    const api = () => view.result.current;
    const species = snapshot.speciesProfiles[0].name;

    await act(async () => {
      await api().updateSettings({ workspaceName: 'Renamed Workspace', includePhotoOnPedigree: true });
    });
    await waitFor(() => expect(api().snapshot!.settings.workspaceName).toBe('Renamed Workspace'));
    expect(api().snapshot!.settings.includePhotoOnPedigree).toBe(true);

    await act(async () => {
      await api().togglePinSpeciesLanding(species);
    });
    await waitFor(() => expect(api().snapshot!.settings.pinnedLandingSpecies).toBe(species));

    await act(async () => {
      await api().moveSpeciesHubBlock(species, 'feed', 'top');
    });
    await waitFor(() => {
      const order = api().snapshot!.settings.speciesHubBlockOrder?.[species.toLowerCase()];
      expect(order?.[0]).toBe('feed');
      expect(order).toHaveLength(5);
    });
  });
});
