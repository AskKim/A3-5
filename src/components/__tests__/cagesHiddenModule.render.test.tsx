// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: With the Cages module hidden (HIDE-CAGES-1), the species hub keeps its
 * pairings and tasks blocks in place, the animal profile and editor lose their cage fields, and
 * Bench runs its non-cage lane over a herd that still has cage assignments stored. Switching the
 * module back on brings every cage surface back. Cage assignments in the stored data stay
 * readable: CSV export/import, the vault backup and the data-health pass keep every value.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Red-first proof for hiding the Cages module: hub, animal profile, animal editor and Bench while
 * hidden, the same surfaces with a sandbox override that switches cages on, and lossless stored
 * cage data through CSV, vault backup and data health.
 */

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SpeciesDashboardScreen } from '../SpeciesDashboardScreen';
import { HerdScreen } from '../HerdScreen';
import { BenchScreen } from '../BenchScreen';
import { AnimalEditorSpeciesFields } from '../animalEditor/AnimalEditorSpeciesFields';
import { ShortcutsHelpDialog } from '../ShortcutsHelpDialog';
import { buildDashboardStoreStub } from './support/dashboardStoreStub';
import { buildHerdStoreStub } from './support/herdStoreStub';
import { activeDataFrom } from './activeSpeciesDataFixture';
import {
  clearSandboxModuleOverrides,
  MODULE_STATUS,
  resetSandboxModuleOverridesCache,
  setSandboxModuleOverride,
} from '../../app/moduleHiderIds';
import { evaluateSpeciesCagesOccupancy } from '../../domain/alerts';
import { exportAnimalsCsv } from '../../domain/csvExport';
import { analyzeWorkspaceDataHealth, repairWorkspaceDataHealth } from '../../domain/dataHealthCheck';
import { UniversalPedigreeImporter } from '../../domain/importers/universalPedigreeImporter';
import {
  deserializeVaultBackupPayload,
  serializeCompressedVaultBackupZip,
} from '../../domain/backupVault';
import {
  makeAnimal,
  makeEmptySnapshot,
  makeSettings,
  makeSpeciesProfile,
} from '../../domain/__tests__/testFixtures';
import type { BreedingRecord, CageLocation } from '../../domain/models';

const TS = '2026-12-01T09:00:00.000Z';
const species = makeSpeciesProfile('Rabbit');

function cage(id: string, label: string, capacity: number): CageLocation {
  return {
    id,
    species: 'Rabbit',
    label,
    section: 'Barn',
    capacity,
    notes: '',
    createdAt: TS,
    updatedAt: TS,
  };
}

const maple = makeAnimal('rabbit-maple', {
  name: 'Maple',
  tattoo: 'MAPLE-1',
  sex: 'Female',
  status: 'Active',
  breed: 'New Zealand',
  variety: 'Red',
  cageLocation: 'Hutch R-07',
});
const juniper = makeAnimal('rabbit-juniper', {
  name: 'Juniper',
  tattoo: 'JUNIPER-1',
  sex: 'Male',
  status: 'Junior',
  breed: 'New Zealand',
  variety: 'Red',
  cageLocation: 'Hutch R-07',
});
const willow = makeAnimal('rabbit-willow', {
  name: 'Willow',
  tattoo: 'WILLOW-1',
  sex: 'Female',
  status: 'Active',
  breed: 'New Zealand',
  variety: 'Broken Red',
  cageLocation: 'Hutch R-08',
});

const breeding: BreedingRecord = {
  id: 'breeding-maple',
  species: 'Rabbit',
  sireId: juniper.id,
  sireName: juniper.name,
  damId: maple.id,
  damName: maple.name,
  bredDateIso: '2026-12-01',
  expectedDueDateIso: '2027-01-01',
  actualBirthDateIso: '',
  status: 'Bred',
  projectedCoiPercent: 0,
  liveCount: 0,
  stillbornCount: 0,
  fosteredCount: 0,
  weanedCount: 0,
  offspringCreated: false,
  notes: '',
  createdAt: TS,
  updatedAt: TS,
};

const snapshot = makeEmptySnapshot({
  settings: makeSettings({ defaultSpecies: 'Rabbit' }),
  speciesProfiles: [species],
  animals: [maple, juniper, willow],
  cages: [cage('cage-r-07', 'Hutch R-07', 1), cage('cage-r-08', 'Hutch R-08', 4)],
  breedings: [breeding],
  tasks: [
    {
      id: 'task-feed',
      species: 'Rabbit',
      title: 'Fresh water for all pens',
      category: 'Care',
      priority: 'High',
      dueDateIso: '2026-12-15',
      startDateIso: '',
      linkedAnimalId: '',
      linkedAnimalName: '',
      linkedBreedingId: '',
      completed: false,
      createdAt: TS,
      updatedAt: TS,
    },
  ],
});

const activeData = activeDataFrom(snapshot, 'Rabbit');

function renderHub() {
  const store = buildDashboardStoreStub(snapshot, { activeSpeciesName: 'Rabbit' });
  return render(
    <SpeciesDashboardScreen
      store={store}
      snapshot={snapshot}
      activeData={activeData}
      isPinned={false}
      onNavigate={vi.fn()}
      onOpenAnimal={vi.fn()}
      onOpenSettings={vi.fn()}
      onOpenImportExportHub={vi.fn()}
      onOpenHealthReference={vi.fn()}
    />
  );
}

function renderHerdProfile(animalId: string) {
  const store = buildHerdStoreStub(snapshot, { selectedAnimalId: animalId });
  return render(
    <HerdScreen
      store={store}
      snapshot={snapshot}
      activeData={activeData}
      onOpenPedigreeForAnimal={vi.fn()}
      onConsumeWithdrawalFocus={vi.fn()}
      onOpenBench={vi.fn()}
      onOpenHealthReference={vi.fn()}
    />
  );
}

function renderBench() {
  const onCommitEntry = vi.fn(async (plan: { animalId: string }) => ({
    ok: true,
    animalId: plan.animalId,
    summary: [] as string[],
  }));
  const view = render(
    <BenchScreen
      activeData={activeData}
      settings={snapshot.settings}
      onCommitEntry={onCommitEntry}
      onOpenAnimal={vi.fn()}
      onBackToHub={vi.fn()}
    />
  );
  return { ...view, onCommitEntry };
}

function renderCageField(cageLocation: string) {
  return render(
    <AnimalEditorSpeciesFields
      speciesProfile={species}
      speciesCages={snapshot.cages}
      cagesOccupancySummary={evaluateSpeciesCagesOccupancy(snapshot.cages, snapshot.animals, 'Rabbit')}
      matchedCageEval={null}
      liveCageCapacityWarning={null}
      baseId="editor"
      breed="New Zealand"
      setBreed={vi.fn()}
      variety="Red"
      setVariety={vi.fn()}
      cageLocation={cageLocation}
      setCageLocation={vi.fn()}
      setPendingCapacityWarning={vi.fn()}
    />
  );
}

afterEach(() => {
  cleanup();
  clearSandboxModuleOverrides();
  resetSandboxModuleOverridesCache();
  vi.restoreAllMocks();
});

describe('HIDE-CAGES-1: Cages module is hidden', () => {
  it('marks cages as a hidden module id', () => {
    expect(MODULE_STATUS.cages).toBe('hidden');
  });
});

describe('HIDE-CAGES-1: species hub while cages are hidden', () => {
  it('keeps Upcoming Kindlings & Breeding Record first and tasks in place, with no cage block', () => {
    renderHub();

    expect(
      screen.getByRole('heading', { name: /Upcoming Kindlings & Breeding Record/i })
    ).toBeTruthy();
    expect(screen.getByRole('heading', { name: /Tasks — Rabbit/i })).toBeTruthy();
    expect(screen.queryByRole('heading', { name: /Cages & Pens/i })).toBeNull();
    expect(document.getElementById('species-cages-block')).toBeNull();
    expect(screen.queryByRole('button', { name: /Review Cages/i })).toBeNull();

    const reorderLabels = screen
      .getAllByRole('group')
      .map((group) => group.getAttribute('aria-label') ?? '')
      .filter((label) => label.startsWith('Reorder '));
    expect(reorderLabels[0]).toContain('Upcoming Kindlings & Breeding Record');
    expect(reorderLabels.some((label) => /cage/i.test(label))).toBe(false);
    expect(screen.queryByText(/Cage \/ Pen Over Capacity/i)).toBeNull();
  });

  it('brings the cage block, its reorder handle and the over-capacity alert back when cages are on', () => {
    setSandboxModuleOverride('cages', 'active');
    renderHub();

    expect(screen.getByRole('heading', { name: /Rabbit Cages & Pens/i })).toBeTruthy();
    expect(document.getElementById('species-cages-block')?.textContent).toMatch(/Rabbit Cages & Pens/i);
    expect(screen.getByRole('group', { name: /Reorder Rabbit Cages & Pens block/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Review Cages/i })).toBeTruthy();
    expect(screen.getByText(/Cage \/ Pen Over Capacity/i)).toBeTruthy();
  });

  it('drops the LAN P2P Sync words from the Gantt toggle title while p2p-sync is hidden and shows them when on', () => {
    renderHub();
    expect(screen.getByRole('button', { name: 'Gantt' }).getAttribute('title')).toBe(
      'Interactive Scheduler Gantt'
    );

    cleanup();
    setSandboxModuleOverride('p2p-sync', 'active');
    renderHub();
    expect(screen.getByRole('button', { name: 'Gantt' }).getAttribute('title')).toBe(
      'Interactive Scheduler Gantt & LAN P2P Sync'
    );
  });
});

describe('HIDE-CAGES-1: cage fields on the animal profile and editor while hidden', () => {
  it('hides the stored cage location from the animal profile header while hidden and shows it when on', () => {
    renderHerdProfile(maple.id);
    expect(document.body.textContent).not.toMatch(/Hutch R-07/i);
    expect(document.body.textContent).not.toMatch(/\bcage\b/i);

    cleanup();
    setSandboxModuleOverride('cages', 'active');
    renderHerdProfile(maple.id);
    expect(document.body.textContent).toMatch(/Hutch R-07/);
  });

  it('hides the cage assignment field and its label from the animal editor while hidden', () => {
    renderCageField('Hutch R-07');

    expect(screen.queryByLabelText('Cage / Pen Location')).toBeNull();
    expect(document.body.textContent).not.toMatch(/Cage \/ Pen/i);

    cleanup();
    setSandboxModuleOverride('cages', 'active');
    renderCageField('Hutch R-07');
    const input = screen.getByLabelText('Cage / Pen Location') as HTMLInputElement;
    expect(input.value).toBe('Hutch R-07');
  });

  it('changes the Bench shortcut wording and drops cage words while hidden, and restores them when on', () => {
    const { unmount } = render(
      <ShortcutsHelpDialog
        dialogRef={{ current: null }}
        onClose={vi.fn()}
        onOpenHelpDocs={vi.fn()}
        isRouteEnabled={(route) => route !== 'cages'}
      />
    );
    expect(document.body.textContent).not.toMatch(/cage/i);
    unmount();

    const { unmount: unmountActive } = render(
      <ShortcutsHelpDialog
        dialogRef={{ current: null }}
        onClose={vi.fn()}
        onOpenHelpDocs={vi.fn()}
        isRouteEnabled={(route) =>
          route === 'bench' || route === 'documentation' || route === 'cages'
        }
      />
    );
    expect(document.body.textContent).toMatch(/cage-row entry/i);
    unmountActive();
  });

  it('describes the keeper build shortcuts truly: 3–8 generations and no hidden sync, Punnett or calendar features', () => {
    const keeperRoutes = new Set([
      'home',
      'dashboard',
      'herd',
      'bench',
      'breeding',
      'pedigree',
      'importExport',
      'settings',
    ]);
    const { unmount } = render(
      <ShortcutsHelpDialog
        dialogRef={{ current: null }}
        onClose={vi.fn()}
        onOpenHelpDocs={vi.fn()}
        isRouteEnabled={(route) => keeperRoutes.has(route)}
      />
    );
    const text = document.body.textContent ?? '';
    expect(text).toContain('Interactive 3–8 generation ancestry tree');
    expect(text).not.toContain('3–6 generation');
    expect(text).not.toMatch(/Punnett/);
    expect(text).toMatch(/record births/);
    expect(text).not.toMatch(/native restores, sync/);
    expect(text).toMatch(/native restores & external exporters/);
    expect(text).not.toMatch(/calendar sync/);
    unmount();
  });

  it('moves focus into the shortcuts dialog and closes it on Escape even with an empty shell ref', async () => {
    const onClose = vi.fn();
    render(
      <ShortcutsHelpDialog
        dialogRef={{ current: null }}
        onClose={onClose}
        onOpenHelpDocs={vi.fn()}
        isRouteEnabled={() => true}
      />
    );
    const dialog = screen.getByRole('dialog');
    await waitFor(() => expect(dialog.contains(document.activeElement)).toBe(true));
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('hides cage words from the herd list card and its search field while hidden', () => {
    render(
      <HerdScreen
        store={buildHerdStoreStub(snapshot, { selectedAnimalId: null })}
        snapshot={snapshot}
        activeData={activeData}
        onOpenPedigreeForAnimal={vi.fn()}
        onConsumeWithdrawalFocus={vi.fn()}
        onOpenBench={vi.fn()}
        onOpenHealthReference={vi.fn()}
      />
    );

    const search = screen.getByPlaceholderText('Name, Ear Number, reg, breed…') as HTMLInputElement;
    expect(search.getAttribute('aria-label')).not.toMatch(/cage/i);
    expect(document.body.textContent).not.toMatch(/Hutch R-07|Hutch R-08/);
    // A stored cage value stays searchable only when the module is on; hidden must not match it.
    fireEvent.change(search, { target: { value: 'Hutch R-07' } });
    expect(screen.queryByText('Maple')).toBeNull();
  });
});

describe('HIDE-CAGES-1: Bench non-cage lane while cages are hidden', () => {
  it('shows the animal walkthrough with stored cage assignments present, with no cage walk-through element or error', async () => {
    const before = JSON.stringify(snapshot);
    const { onCommitEntry } = renderBench();

    expect(screen.getByText('Clipboard · Rabbit')).toBeTruthy();
    expect(screen.getByText(/Animal Walkthrough Queue/i)).toBeTruthy();
    expect(screen.queryByText(/Cage Walkthrough Queue/i)).toBeNull();
    expect(screen.queryByLabelText('Row / Section')).toBeNull();
    expect(screen.queryByRole('button', { name: /Cage Move/i })).toBeNull();
    expect(screen.queryByRole('button', { name: /^Unassigned/ })).toBeNull();
    expect(screen.queryByText('Cage / Pen Move')).toBeNull();
    expect(document.body.textContent).not.toMatch(/\bcage\b/i);
    expect(document.body.textContent).not.toMatch(/unassigned/i);
    expect(document.body.textContent).toMatch(/1 of 3/);

    fireEvent.change(screen.getByLabelText('Weight'), { target: { value: '2.4' } });
    fireEvent.click(screen.getByRole('button', { name: /Save & Next Animal/ }));
    await waitFor(() => expect(onCommitEntry).toHaveBeenCalledTimes(1));
    expect(onCommitEntry.mock.calls[0][0]).toEqual(
      expect.objectContaining({ animalId: juniper.id })
    );
    expect(
      (onCommitEntry.mock.calls[0][0] as { targetCageLocation?: string }).targetCageLocation
    ).toBeUndefined();
    expect(JSON.stringify(snapshot)).toBe(before);
  });

  it('offers the three non-cage entry fields from a focused mode while cages are hidden', () => {
    renderBench();
    fireEvent.click(screen.getByRole('button', { name: 'Weights' }));
    fireEvent.click(screen.getByRole('button', { name: /Show all 3 entry fields for this animal/ }));
    expect(screen.getByText(/Body Condition Score/)).toBeTruthy();
    expect(screen.getByText(/Nail Trim \/ Hoof Grooming/)).toBeTruthy();
    expect(screen.queryByText('Cage / Pen Move')).toBeNull();
  });

  it('restores the cage walkthrough, row filter, cage move and cage copy when cages are on', () => {
    setSandboxModuleOverride('cages', 'active');
    renderBench();

    expect(screen.getByText(/Cage Walkthrough Queue/i)).toBeTruthy();
    expect(screen.getByLabelText('Row / Section')).toBeTruthy();
    expect(screen.getByRole('button', { name: /Cage Move/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Save & Next Cage/ })).toBeTruthy();
    expect(document.body.textContent).toMatch(/Walk down each cage row/);
    expect(document.body.textContent).toMatch(/Hutch R-07/);
  });
});

describe('HIDE-CAGES-1: stored cage data stays readable and lossless', () => {
  it('keeps cage assignments through CSV export and import', () => {
    const csv = exportAnimalsCsv(snapshot.animals, snapshot.speciesProfiles, snapshot.settings, undefined, []);
    expect(csv).toContain('Cage_Location');
    expect(csv).toContain('Hutch R-07');

    const preview = UniversalPedigreeImporter.parse(
      [{ fileName: 'herd.csv', bytes: new TextEncoder().encode(csv) }],
      makeEmptySnapshot({ settings: snapshot.settings, speciesProfiles: snapshot.speciesProfiles }),
      { fallbackSpeciesName: 'Rabbit' }
    );
    const importedMaple = preview.animals.find((animal) => animal.tattoo === 'MAPLE-1');
    expect(importedMaple?.cageLocation).toBe('Hutch R-07');
  });

  it('keeps cage assignments and cage records through the vault backup', () => {
    const { zipBytes } = serializeCompressedVaultBackupZip(snapshot, { kind: 'manual' });
    const restored = deserializeVaultBackupPayload(zipBytes, snapshot.settings, 'herd.vault.zip')
      .snapshot;
    expect(restored.animals.find((animal) => animal.id === maple.id)?.cageLocation).toBe(
      'Hutch R-07'
    );
    expect(restored.cages).toEqual(snapshot.cages);
  });

  it('leaves stored cage assignments alone through the data-health check and repair', () => {
    const before = JSON.stringify(snapshot);
    const report = analyzeWorkspaceDataHealth(snapshot);
    expect(report.issues.some((issue) => /cage/i.test(`${issue.title} ${issue.detail}`))).toBe(false);

    const repaired = repairWorkspaceDataHealth(snapshot).nextSnapshot;
    expect(repaired.animals.find((animal) => animal.id === maple.id)?.cageLocation).toBe(
      'Hutch R-07'
    );
    expect(repaired.cages).toEqual(snapshot.cages);
    expect(JSON.stringify(snapshot)).toBe(before);
  });
});
