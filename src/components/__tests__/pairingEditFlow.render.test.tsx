// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PAIRING-EDIT-1 — the hub pairing row is a door back into the pairing logger.
 *
 * The defect: tapping a row in Upcoming Kindlings & Breeding Record did nothing, so a wrong
 * breeding date meant deleting the pairing and logging it again. This drives the real store, the
 * real hub and the real Breeding screen together: tap the row, land on the prefilled logger, save a
 * new date, and check the same breeding record is updated with its chores shifted, never doubled,
 * then delete it and check no linked chore is left behind.
 */
import 'fake-indexeddb/auto';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Animal, BreedingRecord, WorkspaceTask } from '../../domain/models';
import { addDaysIso } from '../../domain/models';
import { formatPairingLabel } from '../../domain/pairingLabel';
import { generateCascadedTasksForBreeding } from '../../domain/taskMaster';
import { makeAnimal, makeEmptySnapshot, makeSpeciesProfile } from '../../domain/__tests__/testFixtures';
import {
  clearSandboxModuleOverrides,
  setSandboxModuleOverride,
} from '../../app/moduleHiderIds';
import { setOpfsRootResolverForTest } from '../../storage/opfsStorage';
import { useWorkspaceStore } from '../../hooks/useWorkspaceStore';
import { BreedingScreen } from '../BreedingScreen';
import { SpeciesDashboardScreen } from '../SpeciesDashboardScreen';
import { createMemoryStorageAdapter } from '../../hooks/__tests__/support/memoryStorageAdapter';
import { activeDataFrom, } from './activeSpeciesDataFixture';
import { buildDashboardStoreStub } from './support/dashboardStoreStub';

Object.defineProperty(Element.prototype, 'scrollIntoView', {
  configurable: true,
  writable: true,
  value: vi.fn(),
});

beforeEach(() => {
  window.localStorage.clear();
  window.sessionStorage.clear();
  // The fee controls are a surface gate on the economics route module, off by default.
  setSandboxModuleOverride('economics', 'active');
});

afterEach(async () => {
  // The real store fires unawaited work (startup probes, reload after delete). Let those chains
  // settle while the jsdom environment is still alive; a late setState after teardown throws
  // `ReferenceError: window is not defined` and fails the file even when every test passed.
  for (let tick = 0; tick < 4; tick += 1) {
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
  }
  cleanup();
  setOpfsRootResolverForTest(null);
  clearSandboxModuleOverrides();
  vi.clearAllMocks();
});

const profile = makeSpeciesProfile('Rabbit');
const sire = makeAnimal('buck-edit', { name: 'Atlas', sex: 'Male', status: 'Active' });
const dam = makeAnimal('doe-edit', { name: 'Briar', sex: 'Female', status: 'Active' });
const otherBuck = makeAnimal('buck-other', { name: 'Juniper', sex: 'Male', status: 'Active' });
const TS = '2026-12-01T10:00:00.000Z';

const breeding: BreedingRecord = {
  id: 'br-edit-me',
  species: profile.name,
  sireId: sire.id,
  damId: dam.id,
  sireName: sire.name,
  damName: dam.name,
  bredDateIso: '2026-12-01',
  expectedDueDateIso: addDaysIso('2026-12-01', profile.gestationDays),
  actualBirthDateIso: '',
  projectedCoiPercent: 0,
  liveCount: 0,
  stillbornCount: 0,
  fosteredCount: 0,
  weanedCount: 0,
  offspringCreated: false,
  status: 'Bred',
  serviceFeeCents: 2500,
  serviceFeeDirection: 'paid',
  notes: 'First try',
  createdAt: TS,
  updatedAt: TS,
};

function seededAdapter() {
  const cascaded = generateCascadedTasksForBreeding(breeding, profile);
  const customLinked: WorkspaceTask = {
    id: 'task-custom-health',
    species: profile.name,
    title: `Pre-${profile.birthEventLabel} Health & Bedding Check: ${dam.name}`,
    category: 'Health',
    priority: 'High',
    dueDateIso: addDaysIso(breeding.expectedDueDateIso, -4),
    linkedAnimalId: dam.id,
    linkedAnimalName: dam.name,
    linkedBreedingId: breeding.id,
    completed: false,
    createdAt: TS,
    updatedAt: TS,
  };
  const tasks = [...cascaded, customLinked];
  const adapter = createMemoryStorageAdapter(
    makeEmptySnapshot({
      speciesProfiles: [profile],
      animals: [sire, dam, otherBuck],
      breedings: [breeding],
      tasks,
    })
  );
  return { adapter, tasks };
}

function Flow({ adapter }: { adapter: ReturnType<typeof createMemoryStorageAdapter> }) {
  const store = useWorkspaceStore({ storageAdapter: adapter });
  if (store.isLoading || !store.snapshot || !store.activeSpeciesData) {
    return <div>Loading</div>;
  }
  if (store.route === 'breeding') {
    return (
      <BreedingScreen
        activeData={store.activeSpeciesData}
        settings={store.snapshot.settings}
        onLogBreeding={(params) => store.logBreedingWithCascade(params)}
        onUpdateOutcome={(existing, patch) => store.updateBreedingOutcome(existing, patch)}
        onSaveImportedBreedings={(records) => store.saveImportedBreedings(records)}
        onGoToHerd={() => store.setRoute('herd')}
        onRecalculatePostBirthTasks={(breedingId) =>
          store.recalculateBreedingPostBirthTasks(breedingId)
        }
        onDeleteBreeding={(id) => {
          void store.deleteBreeding(id);
        }}
      />
    );
  }
  return (
    <SpeciesDashboardScreen
      store={store}
      snapshot={store.snapshot}
      activeData={activeDataFrom(store.snapshot, store.activeSpeciesName)}
      isPinned={false}
      onNavigate={(route) => store.setRoute(route)}
      onOpenAnimal={vi.fn()}
      onOpenSettings={vi.fn()}
    />
  );
}

function parentChipText(label: string): string {
  const input = screen.getByLabelText(label);
  return input.parentElement?.parentElement?.textContent ?? '';
}

function hubSection(): HTMLElement {
  const heading = screen.getByRole('heading', { name: /Upcoming Kindlings & Breeding Record/ });
  const section = heading.closest('section');
  if (!section) throw new Error('Pairings block missing');
  return section;
}

describe('PAIRING-EDIT-1 — edit a pairing from the hub', () => {
  it('opens the prefilled logger from the row, updates the same record and shifts chores with no duplicates', async () => {
    const { adapter, tasks: originalTasks } = seededAdapter();
    render(<Flow adapter={adapter} />);

    const rowTap = await screen.findByRole('button', {
      name: `Edit pairing ${formatPairingLabel(dam.name, sire.name)} in the pairing logger`,
    });
    fireEvent.click(rowTap);

    await screen.findByRole('heading', { name: /Rabbit Breeding Record/ });
    expect(parentChipText('Sire (Buck)')).toContain(sire.name);
    expect(parentChipText('Dam (Doe)')).toContain(dam.name);
    expect((screen.getByLabelText('Breeding Date') as HTMLInputElement).value).toBe('2026-12-01');
    const initialStatus = screen.getByLabelText('Initial Status') as HTMLSelectElement;
    expect(initialStatus.value).toBe('Bred');
    expect(initialStatus.selectedOptions[0]?.textContent).toBe('Bred');
    expect((screen.getByLabelText('Stud or service fee direction') as HTMLSelectElement).value).toBe(
      'paid'
    );
    expect((screen.getByLabelText('Fee Amount (USD)') as HTMLInputElement).value).toBe('25.00');
    expect((screen.getByLabelText('Breeding notes') as HTMLInputElement).value).toBe('First try');
    expect(Element.prototype.scrollIntoView).toHaveBeenCalledWith({
      behavior: 'smooth',
      block: 'start',
    });

    fireEvent.change(screen.getByLabelText('Breeding Date'), {
      target: { value: '2026-12-05' },
    });
    fireEvent.change(screen.getByLabelText('Breeding notes'), {
      target: { value: 'Date was wrong' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save Pairing Changes' }));

    await waitFor(() => {
      const stored = adapter.read();
      expect(stored.breedings).toHaveLength(1);
      expect(stored.breedings[0].id).toBe(breeding.id);
      expect(stored.breedings[0].bredDateIso).toBe('2026-12-05');
      expect(stored.breedings[0].notes).toBe('Date was wrong');
    });

    const stored = adapter.read();
    expect(stored.breedings[0].expectedDueDateIso).toBe(
      addDaysIso('2026-12-05', profile.gestationDays)
    );
    // No duplicate chores: the same tasks, each shifted four days with the date.
    expect(stored.tasks).toHaveLength(originalTasks.length);
    expect(stored.tasks.map((t) => t.id).sort()).toEqual(originalTasks.map((t) => t.id).sort());
    for (const original of originalTasks) {
      const shifted =
        stored.tasks.find((t) => t.id === original.id) ??
        (() => {
          throw new Error(`Chore ${original.title} vanished`);
        })();
      expect(shifted.linkedBreedingId).toBe(breeding.id);
      expect(shifted.dueDateIso).toBe(addDaysIso(original.dueDateIso, 4));
    }
    // The original row's ledger actions stay in place.
    expect(screen.getByRole('button', { name: /Record births \/ counts/ })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Breeding Certificate/ })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Delete breeding record' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Log Rabbit Breeding' })).toBeNull();

    // Deleting the edited pairing removes it and leaves no orphan chore behind.
    fireEvent.click(screen.getByRole('button', { name: 'Delete breeding record' }));
    fireEvent.click(screen.getByRole('button', { name: 'Yes, delete' }));
    await waitFor(() => {
      const after = adapter.read();
      expect(after.breedings).toHaveLength(0);
      expect(after.tasks.some((t) => t.linkedBreedingId === breeding.id)).toBe(false);
    });
    // Wait for the store's reload after the delete to land before the file can tear down, so its
    // outbox write and error path cannot run against a closed environment.
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: 'Delete breeding record' })).toBeNull()
    );
  });

  it('shows a visible Edit control on the hub row beside the existing post-birth chore action', () => {
    // A born pairing with a stale post-birth chore keeps its existing Shift button beside Edit.
    const born: BreedingRecord = {
      ...breeding,
      id: 'br-born-edit',
      status: 'Born',
      actualBirthDateIso: '2026-12-01',
      liveCount: 2,
    };
    const staleTask: WorkspaceTask = {
      id: 'task-stale',
      species: profile.name,
      title: `Wean ${profile.offspringLabel}s: ${dam.name} (× ${sire.name})`,
      category: 'Weaning',
      priority: 'Normal',
      dueDateIso: '2027-01-01',
      linkedAnimalId: dam.id,
      linkedAnimalName: dam.name,
      linkedBreedingId: born.id,
      completed: false,
      createdAt: TS,
      updatedAt: TS,
    };
    const snapshot = makeEmptySnapshot({
      speciesProfiles: [profile],
      animals: [sire, dam],
      breedings: [born],
      tasks: [staleTask],
    });
    const navigate = vi.fn();
    const store = buildDashboardStoreStub(snapshot, {
      activeSpeciesName: profile.name,
    });
    render(
      <SpeciesDashboardScreen
        store={store}
        snapshot={snapshot}
        activeData={activeDataFrom(snapshot, profile.name)}
        isPinned={false}
        onNavigate={navigate}
        onOpenAnimal={vi.fn()}
        onOpenSettings={vi.fn()}
      />
    );

    const editControl = screen.getByRole('button', {
      name: `Edit pairing ${formatPairingLabel(dam.name, sire.name)}`,
    });
    expect(editControl.textContent).toContain('Edit');
    expect(screen.getByRole('button', { name: /Shift 1 Post-Birth Task/ })).toBeTruthy();
    fireEvent.click(editControl);
    expect(window.sessionStorage.getItem('pedigree:edit-pairing')).toBe(born.id);
    expect(navigate).toHaveBeenCalledWith('breeding');
  });
});
