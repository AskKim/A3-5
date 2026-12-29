// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Herd registry render coverage: the toolbar (search across every indexed field, sort orders,
 * live filter-tab counts, For-Sale catalog), the multi-select bulk bar (archive, restore, growth
 * compare and the two-step batch delete) and the cage-side care/weight log form on the animal
 * page. The lazy modals are never opened here; the assertions stay on the herd contract.
 */

import fs from 'node:fs';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { HerdScreen } from '../HerdScreen';
import { buildHerdStoreStub } from './support/herdStoreStub';
import type { ActiveSpeciesData } from '../../hooks/workspaceStore/storeFacades';
import type { WorkspaceSnapshot, CareLog } from '../../domain/models';
import {
  addDaysIso,
  resolveSpeciesWeightUnit,
  todayDateIso,
} from '../../domain/models';
import { parseWeightInputToGrams } from '../../domain/models/weightInput';
import { makeAnimal, makeEmptySnapshot, makeSettings, makeSpeciesProfile } from '../../domain/__tests__/testFixtures';
import {
  clearSandboxModuleOverrides,
  resetSandboxModuleOverridesCache,
  setSandboxModuleOverride,
} from '../../app/moduleHiderIds';
import { activeDataFrom } from './activeSpeciesDataFixture';
import {
  markNetworkUnreachable,
  resetConnectivityStateForTests,
} from '../../storage/storageProtection';

// Several cases open the lazy Add Rabbit dialog. Start its module load with this file so the
// transform overlaps the earlier tests instead of waiting inside the first dialog case.
void import('../AnimalEditorModal');

// `pedigree-cards` (share card & breeder showcase), `shows`, `e-legs` and `growth` (HIDE-GROWTH-1)
// are off in the shipped build, so this suite forces them back on to drive the herd controls they
// own; the shipped absence is asserted in `backupExportSurfaces.render.test.tsx` and
// `growthHiddenModule.render.test.tsx`.
const { FORCED_MODULES, HIDDEN_MODULES } = vi.hoisted(() => ({
  FORCED_MODULES: new Set<string>(['pedigree-cards', 'shows', 'e-legs', 'growth']),
  HIDDEN_MODULES: new Set<string>(),
}));

vi.mock('@engine/primitives/appConfig', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@engine/primitives/appConfig')>();
  return {
    ...actual,
    isModuleEnabled: (config: Parameters<typeof actual.isModuleEnabled>[0], id: string) =>
      HIDDEN_MODULES.has(id)
        ? false
        : FORCED_MODULES.has(id) || actual.isModuleEnabled(config, id),
  };
});

// Every icon in the herd screen and its child panels is decorative; the tests assert text, roles
// and classes, never the SVG artwork. Stubbing the icon components keeps the same DOM hooks while
// avoiding icon trees rebuilt on every one of the 58 renders.
vi.mock('lucide-react', () => {
  const Icon = () => null;
  const icons = [
    'AlertCircle', 'AlertTriangle', 'Archive', 'ArchiveRestore', 'ArrowDownUp', 'ArrowLeft',
    'ArrowLeftRight', 'ArrowRightLeft', 'Award', 'Calendar', 'CalendarClock', 'CalendarDays',
    'Camera', 'Check', 'CheckCircle2', 'ChevronDown', 'ChevronLeft', 'ChevronRight',
    'ChevronUp', 'ClipboardCheck', 'Clock', 'Cloud', 'CloudOff', 'Columns2', 'Copy',
    'Database', 'Download', 'Edit3', 'Eye', 'EyeOff', 'FileArchive', 'FileCode2', 'FileDown',
    'FileJson2', 'FileSpreadsheet', 'FileText', 'FileUp', 'FolderSync', 'FolderUp', 'GitFork',
    'HardDrive', 'Hash', 'Heart', 'HeartPulse', 'HelpCircle', 'ImageOff', 'Images', 'Info',
    'KeyRound', 'Keyboard', 'Layers', 'Loader2', 'Lock', 'Mail', 'Maximize2', 'Pencil', 'Plus',
    'Printer', 'QrCode', 'RefreshCw', 'RotateCcw', 'ScanText', 'Scissors', 'Search', 'Share2',
    'ShieldAlert', 'ShieldCheck', 'SlidersHorizontal', 'Sparkles', 'Star', 'Tag', 'Trash2',
    'TrendingUp', 'Undo2', 'Upload', 'X', 'ZoomIn', 'ZoomOut',
  ];
  return Object.fromEntries(icons.map((name) => [name, Icon]));
});

const TS = '2026-01-15T12:00:00.000Z';

function makeLog(
  id: string,
  animalId: string,
  overrides: Partial<CareLog> = {}
): CareLog {
  return {
    id,
    species: 'Rabbit',
    animalId,
    dateIso: todayDateIso(),
    type: 'Weight Check',
    title: 'Routine weigh-in',
    weightGrams: 1500,
    showLegEarned: false,
    notes: '',
    createdAt: TS,
    updatedAt: TS,
    ...overrides,
  };
}

const willow = makeAnimal('a-doe', {
  name: 'Willow',
  sex: 'Female',
  status: 'Active',
  tattoo: 'A-9',
  breed: 'New Zealand',
  variety: 'Red',
  cageLocation: 'R-1',
  birthDateIso: '2025-03-01',
  forSale: true,
  askingPriceCents: 4500,
});
const cedar = makeAnimal('a-buck', {
  name: 'Cedar',
  sex: 'Male',
  status: 'Active',
  tattoo: 'C-2',
  cageLocation: 'R-2',
  birthDateIso: '2024-06-01',
  needsAttention: true,
});
const pip = makeAnimal('a-junior', {
  name: 'Pip',
  sex: 'Female',
  status: 'Junior',
  tattoo: 'P-3',
  variety: 'Blue',
  cageLocation: 'R-3',
  birthDateIso: '2026-01-05',
});
const hazel = makeAnimal('a-arch', {
  name: 'Hazel',
  sex: 'Female',
  status: 'Archived',
  tattoo: 'H-4',
  cageLocation: 'R-4',
  birthDateIso: '2023-04-01',
});

const baseLogs: CareLog[] = [
  makeLog('log-w-weight-1', 'a-doe', {
    dateIso: '2026-11-01',
    title: 'Weigh-in',
    weightGrams: 1800,
  }),
  makeLog('log-w-weight-2', 'a-doe', {
    dateIso: '2026-11-20',
    title: 'Weigh-in',
    weightGrams: 1950,
    showLegEarned: true,
  }),
  makeLog('log-w-vet', 'a-doe', {
    type: 'Health / Vet',
    title: 'Respiratory check',
    medicationName: 'Oxytetracycline',
    dosage: '0.5 mL',
    administrationRoute: 'SubQ',
    withdrawalDays: 10,
    withdrawalClearDateIso: addDaysIso(todayDateIso(), 10),
    notes: 'Mild sniffle',
  }),
  makeLog('log-c-vet', 'a-buck', {
    type: 'Health / Vet',
    title: 'Deworming',
    medicationName: 'Ivermectin',
    withdrawalDays: 3,
    withdrawalClearDateIso: addDaysIso(todayDateIso(), 3),
  }),
];

function buildWorkspace(
  logs: CareLog[],
  roster: WorkspaceSnapshot['animals'] = [willow, cedar, pip, hazel],
  settingsOverrides: Partial<ReturnType<typeof makeSettings>> = {}
) {
  const settings = makeSettings({ preferredUnit: 'grams', ...settingsOverrides });
  const speciesProfile = makeSpeciesProfile('Rabbit');
  const animals = roster;
  const snapshot: WorkspaceSnapshot = makeEmptySnapshot({
    settings,
    speciesProfiles: [speciesProfile],
    animals,
    careLogs: logs,
  });
  const activeData: ActiveSpeciesData = activeDataFrom(snapshot, speciesProfile.name);
  return { activeData, snapshot, settings, speciesProfile };
}

function renderHerd(
  options: {
    selectedAnimalId?: string | null;
    logs?: CareLog[];
    roster?: WorkspaceSnapshot['animals'];
    settings?: Partial<ReturnType<typeof makeSettings>>;
  } = {}
) {
  const { activeData, snapshot, settings, speciesProfile } = buildWorkspace(
    options.logs ?? baseLogs,
    options.roster,
    options.settings
  );
  const spies = {
    onSelectAnimal: vi.fn(),
    onSaveAnimal: vi.fn(async () => null),
    onArchiveAnimals: vi.fn(async () => undefined),
    onDeleteAnimalsBatch: vi.fn(async () => true),
    onCompareGrowthForAnimals: vi.fn(),
    onDeleteCareLog: vi.fn(),
    onAddCareLog: vi.fn(async () => true),
    onDeleteSpeciesTestingData: vi.fn(async () => undefined),
    onUpdateSettings: vi.fn(async () => true),
  };
  const view = render(
    <HerdScreen
      store={buildHerdStoreStub(snapshot, {
        selectedAnimalId: options.selectedAnimalId ?? null,
        setSelectedAnimalId: spies.onSelectAnimal,
        saveAnimal: spies.onSaveAnimal,
        archiveAnimals: spies.onArchiveAnimals,
        deleteAnimalsBatch: spies.onDeleteAnimalsBatch,
        openGrowthCompareForAnimals: spies.onCompareGrowthForAnimals,
        deleteCareLog: spies.onDeleteCareLog,
        addCareLog: spies.onAddCareLog,
        deleteSpeciesTestingData: spies.onDeleteSpeciesTestingData,
        updateSettings: spies.onUpdateSettings,
      })}
      snapshot={snapshot}
      activeData={activeData}
      onOpenPedigreeForAnimal={vi.fn()}
      onConsumeWithdrawalFocus={vi.fn()}
      onOpenBench={vi.fn()}
          onOpenHealthReference={vi.fn()}
    />
  );
  return { ...spies, ...view, settings, speciesProfile };
}

/** Names of the rendered herd rows, in document order. */
function rowNames(): string[] {
  return screen
    .getAllByRole('button')
    .filter((element) => element.classList.contains('text-left') && element.classList.contains('flex-1'))
    .map((element) => element.querySelector('span.font-medium')?.textContent?.trim() ?? '');
}

/**
 * Wait for a store write spy to record its call, then settle the promise that call returned.
 * The screen reads only the snapshot prop, so the store methods recorded here are the write
 * signal the rendered text after them depends on.
 */
async function waitForWrite<T>(
  spy: { mock: { calls: unknown[][]; results: Array<{ value?: unknown }> } },
  callIndex = 0
): Promise<T> {
  await waitFor(() => expect(spy.mock.calls.length).toBeGreaterThan(callIndex));
  const answer = spy.mock.results[callIndex]?.value;
  expect(answer).toBeInstanceOf(Promise);
  let settled!: T;
  await act(async () => {
    settled = await (answer as Promise<T>);
  });
  return settled;
}

afterEach(() => {
  cleanup();
  resetConnectivityStateForTests();
  HIDDEN_MODULES.clear();
  clearSandboxModuleOverrides();
  resetSandboxModuleOverridesCache();
  vi.restoreAllMocks();
});

describe('HerdScreen registry list', () => {
  it('NARROW-HERD-TAIL-1 wraps the breed and status line on a phone instead of cutting it with an ellipsis', () => {
    const longRow = makeAnimal('a-tail', {
      name: 'Ember Cross',
      sex: 'Female',
      status: 'Active',
      breed: 'New Zealand — Broken Red',
      variety: '',
      birthDateIso: '2025-01-01',
    });
    renderHerd({ roster: [longRow] });

    const subtitle = screen.getByText(/Broken Red/).closest('[title]') as HTMLElement;
    expect(subtitle.getAttribute('title')).toMatch(/^Doe · New Zealand — Broken Red · Active/);
    const classes = subtitle.className.split(/\s+/);
    expect(classes).not.toContain('truncate');
    expect(classes).toContain('break-words');
    expect(classes).toContain('whitespace-normal');
    expect(subtitle.closest('button')?.className.split(/\s+/)).toContain('min-h-[44px]');
  });

  it('lists the animals flagged for an ear-number fix behind their own tab and badge', () => {
    const clover = makeAnimal('a-fix', {
      name: 'Clover',
      sex: 'Female',
      status: 'Active',
      tattoo: 'A-9',
      birthDateIso: '2025-01-01',
      needsFixLater: true,
    });
    renderHerd({ roster: [willow, cedar, pip, hazel, clover] });

    expect(screen.getByText(/ID to fix/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Needs Fix (1)' }));
    expect(rowNames()).toEqual(['Clover']);
  });

  it('reads the cull kind on the row and names what the Active scope hides', () => {
    const soft = makeAnimal('a-soft', {
      name: 'Cinder',
      sex: 'Male',
      tattoo: 'CN6',
      culled: true,
      cullKind: 'Soft',
    });
    const hard = makeAnimal('a-hard', {
      name: 'Ash',
      sex: 'Male',
      tattoo: 'AS8',
      culled: true,
      cullKind: 'Hard',
    });
    const retired = makeAnimal('a-ret', {
      name: 'Sorrel',
      sex: 'Male',
      tattoo: 'SR1',
      status: 'Retired',
    });
    const setArchived = makeAnimal('a-set-archived', {
      name: 'Wren',
      sex: 'Female',
      tattoo: 'WR9',
      status: 'Archived',
      archived: true,
    });
    renderHerd({ roster: [willow, cedar, soft, hard, retired, setArchived] });

    // Active is the working herd: a retired animal stays in it until it is archived; the cull-pending pair and the archived animal are out of it.
    expect(rowNames()).toEqual(['Willow', 'Cedar', 'Sorrel']);
    const hint = screen.getByTestId('herd-active-hint').textContent ?? '';
    expect(hint).not.toContain('retired');
    expect(hint).toContain('1 archived');
    expect(hint).toContain('2 cull-pending');

    fireEvent.change(screen.getByLabelText('Herd Status'), { target: { value: 'Cull' } });
    expect(rowNames()).toEqual(['Cinder', 'Ash']);
    expect(screen.getByRole('button', { name: /Cinder/ }).textContent).toContain(
      'Soft cull (to sell)'
    );
    expect(screen.getByRole('button', { name: /Ash/ }).textContent).toContain(
      'Hard cull (terminal)'
    );
  });

  it('names an archived record in the Archived tab as archived, never by its Retired herd status', () => {
    const archivedRetired = makeAnimal('a-ret-arch', {
      name: 'Sorrel Archived',
      sex: 'Male',
      tattoo: 'SR2',
      status: 'Retired',
      archived: true,
    });
    const archivedSold = makeAnimal('a-sold-arch', {
      name: 'Rowan Sold',
      sex: 'Female',
      tattoo: 'RW3',
      status: 'Sold',
      archived: true,
    });
    const activeRetired = makeAnimal('a-ret-active', {
      name: 'Alder Active Retired',
      sex: 'Male',
      tattoo: 'AL4',
      status: 'Retired',
    });
    renderHerd({ roster: [willow, archivedRetired, archivedSold, activeRetired] });

    const status = screen.getByLabelText('Herd Status') as HTMLSelectElement;
    const archivedOption = Array.from(status.options).find((opt) => opt.value === 'Archived');
    expect(archivedOption?.textContent).toBe('Archived (2)');
    const hint = screen.getByTestId('herd-active-hint').textContent ?? '';
    expect(hint).toBe('Active hides 2 archived.');
    expect(hint).not.toMatch(/retired|sold|deceased/i);
    expect(rowNames()).toEqual(['Willow', 'Alder Active Retired']);
  });

  it('opens on one breed at a time when the species asks for it, and keeps every animal in the herd', () => {
    const lop = makeAnimal('a-lop', {
      name: 'Lop Doe',
      sex: 'Female',
      status: 'Active',
      tattoo: 'L-7',
      breed: 'Holland Lop',
      birthDateIso: '2025-02-02',
    });
    renderHerd({
      roster: [willow, cedar, pip, hazel, lop],
      settings: { speciesHerdView: { Rabbit: 'by-breed' } },
    });

    expect(screen.getByText(/Not a herd boundary/)).toBeTruthy();
    expect((screen.getByLabelText('Herd breed view') as HTMLSelectElement).value).toBe('by-breed');
    // The counts follow the Active scope, so they match the rows the list can show.
    fireEvent.click(screen.getByRole('button', { name: 'All breeds (4)' }));
    expect(screen.getByRole('option', { name: 'Holland Lop (1)' })).toBeTruthy();
    expect(screen.getByRole('option', { name: 'New Zealand (3)' })).toBeTruthy();
    fireEvent.click(screen.getByRole('option', { name: 'Holland Lop (1)' }));
    expect(rowNames()).toEqual(['Lop Doe']);

    // The breed column stays the first order: Holland Lop, then the New Zealand animals by name.
    fireEvent.click(screen.getByRole('button', { name: 'Holland Lop (1)' }));
    fireEvent.click(screen.getByRole('option', { name: 'All breeds (4)' }));
    expect(rowNames()).toEqual(['Lop Doe', 'Cedar', 'Pip', 'Willow']);
  });

  it('HERD-BREED-FILTER-1: uses one breed dropdown beside Herd view that closes on Escape and on a choice', () => {
    const lop = makeAnimal('a-lop', {
      name: 'Lop Doe',
      sex: 'Female',
      status: 'Active',
      tattoo: 'L-7',
      breed: 'Holland Lop',
      birthDateIso: '2025-02-02',
    });
    renderHerd({
      roster: [willow, cedar, pip, hazel, lop],
      settings: { speciesHerdView: { Rabbit: 'by-breed' } },
    });

    expect(screen.getByText(/Not a herd boundary/)).toBeTruthy();
    const trigger = screen.getByRole('button', { name: 'All breeds (4)' });
    const viewSelect = screen.getByLabelText('Herd breed view');
    expect(viewSelect.parentElement?.contains(trigger)).toBe(true);
    expect(screen.queryByRole('listbox', { name: 'Breed filter' })).toBeNull();

    fireEvent.click(trigger);
    const listbox = screen.getByRole('listbox', { name: 'Breed filter' });
    expect(
      within(listbox)
        .getAllByRole('option')
        .map((option) => option.textContent)
    ).toEqual(['All breeds (4)', 'Holland Lop (1)', 'New Zealand (3)']);

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('listbox', { name: 'Breed filter' })).toBeNull();
    expect(screen.getByRole('button', { name: 'All breeds (4)' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'All breeds (4)' }));
    fireEvent.click(
      within(screen.getByRole('listbox', { name: 'Breed filter' })).getByRole('option', {
        name: 'Holland Lop (1)',
      })
    );
    expect(screen.queryByRole('listbox', { name: 'Breed filter' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Holland Lop (1)' })).toBeTruthy();
    expect(rowNames()).toEqual(['Lop Doe']);

    fireEvent.click(screen.getByRole('button', { name: 'Holland Lop (1)' }));
    fireEvent.click(
      within(screen.getByRole('listbox', { name: 'Breed filter' })).getByRole('option', {
        name: 'All breeds (4)',
      })
    );
    expect(rowNames()).toEqual(['Lop Doe', 'Cedar', 'Pip', 'Willow']);
  });

  it('HERD-BREED-MENU-NAV-OVERLAP-1: opens the breed menu upward on phones and keeps desktop below the control', () => {
    const lop = makeAnimal('a-lop', {
      name: 'Lop Doe',
      sex: 'Female',
      status: 'Active',
      tattoo: 'L-7',
      breed: 'Holland Lop',
      birthDateIso: '2025-02-02',
    });
    renderHerd({
      roster: [willow, cedar, pip, hazel, lop],
      settings: { speciesHerdView: { Rabbit: 'by-breed' } },
    });
    fireEvent.click(screen.getByRole('button', { name: 'All breeds (4)' }));
    const listbox = screen.getByRole('listbox', { name: 'Breed filter' });
    expect(listbox.className).toContain('max-sm:bottom-full');
    expect(listbox.className).toContain('max-sm:mb-1');
    expect(listbox.className).toContain('sm:mt-1');
  });

  it('HERD-NOBREED-FILTER-1: adds a No breed option with its Active count and lists only no-breed animals', () => {
    const lop = makeAnimal('a-lop', {
      name: 'Lop Doe',
      sex: 'Female',
      status: 'Active',
      tattoo: 'L-7',
      breed: 'Holland Lop',
      birthDateIso: '2025-02-02',
    });
    const noBreedDoe = makeAnimal('a-nobreed-1', {
      name: 'Nora',
      sex: 'Female',
      status: 'Active',
      tattoo: 'N-1',
      breed: '',
      birthDateIso: '2025-04-01',
    });
    const noBreedBuck = makeAnimal('a-nobreed-2', {
      name: 'Ned',
      sex: 'Male',
      status: 'Active',
      tattoo: 'N-2',
      breed: '   ',
      birthDateIso: '2025-04-02',
    });
    const archivedNoBreed = makeAnimal('a-nobreed-3', {
      name: 'Nell',
      sex: 'Female',
      status: 'Archived',
      archived: true,
      tattoo: 'N-3',
      breed: '',
      birthDateIso: '2024-04-02',
    });
    renderHerd({
      roster: [willow, lop, noBreedDoe, noBreedBuck, archivedNoBreed],
      settings: { speciesHerdView: { Rabbit: 'by-breed' } },
    });

    // Counts follow the Active scope, so the archived no-breed doe is not counted here.
    fireEvent.click(screen.getByRole('button', { name: 'All breeds (4)' }));
    expect(screen.getByRole('option', { name: 'Holland Lop (1)' })).toBeTruthy();
    expect(screen.getByRole('option', { name: 'New Zealand (1)' })).toBeTruthy();
    expect(screen.getByRole('option', { name: 'No breed (2)' })).toBeTruthy();

    fireEvent.click(screen.getByRole('option', { name: 'No breed (2)' }));
    expect(screen.getByRole('button', { name: 'No breed (2)' })).toBeTruthy();
    expect(rowNames()).toEqual(['Ned', 'Nora']);

    // Named breeds still filter exactly as before.
    fireEvent.click(screen.getByRole('button', { name: 'No breed (2)' }));
    fireEvent.click(screen.getByRole('option', { name: 'Holland Lop (1)' }));
    expect(screen.getByRole('button', { name: 'Holland Lop (1)' })).toBeTruthy();
    expect(rowNames()).toEqual(['Lop Doe']);
  });

  it('HERD-NOBREED-FILTER-1: shows the picker for one named breed plus no-breed animals', () => {
    const noBreed = makeAnimal('a-nobreed', {
      name: 'Nora',
      sex: 'Female',
      status: 'Active',
      tattoo: 'N-1',
      breed: '',
      birthDateIso: '2025-04-01',
    });
    renderHerd({
      roster: [willow, noBreed],
      settings: { speciesHerdView: { Rabbit: 'by-breed' } },
    });

    // One named breed alone used to hide the picker; the no-breed group makes two groups.
    const trigger = screen.getByRole('button', { name: 'All breeds (2)' });
    fireEvent.click(trigger);
    expect(
      within(screen.getByRole('listbox', { name: 'Breed filter' }))
        .getAllByRole('option')
        .map((option) => option.textContent)
    ).toEqual(['All breeds (2)', 'New Zealand (1)', 'No breed (1)']);
    fireEvent.click(screen.getByRole('option', { name: 'No breed (1)' }));
    expect(screen.getByRole('button', { name: 'No breed (1)' })).toBeTruthy();
    expect(rowNames()).toEqual(['Nora']);
  });

  it('HERD-NOBREED-FILTER-1: hides the No breed option when every animal has a breed', () => {
    const lop = makeAnimal('a-lop', {
      name: 'Lop Doe',
      sex: 'Female',
      status: 'Active',
      tattoo: 'L-7',
      breed: 'Holland Lop',
      birthDateIso: '2025-02-02',
    });
    renderHerd({
      roster: [willow, cedar, lop],
      settings: { speciesHerdView: { Rabbit: 'by-breed' } },
    });

    fireEvent.click(screen.getByRole('button', { name: 'All breeds (3)' }));
    const options = within(screen.getByRole('listbox', { name: 'Breed filter' }))
      .getAllByRole('option')
      .map((option) => option.textContent ?? '');
    expect(options).toEqual(['All breeds (3)', 'Holland Lop (1)', 'New Zealand (2)']);
    expect(options.some((option) => option.startsWith('No breed'))).toBe(false);
  });

  it('saves the breed view for this species only when the keeper changes it', () => {
    const { onUpdateSettings } = renderHerd();

    expect(screen.queryByText(/Not a herd boundary/)).toBeNull();
    fireEvent.change(screen.getByLabelText('Herd breed view'), {
      target: { value: 'by-breed' },
    });

    expect(onUpdateSettings).toHaveBeenCalledWith(
      { speciesHerdView: { Rabbit: 'by-breed' } },
      { silent: true }
    );
  });

  it('filters by every indexed field and clears the search', () => {
    // The cage-location field is part of the Cages module, so this full-field case keeps it on.
    setSandboxModuleOverride('cages', 'active');
    renderHerd();
    const search = screen.getByLabelText(
      'Search Rabbit by name, Ear Number, registration, GC number, breed, variety, notes, or cage'
    );

    expect((screen.getByLabelText('Herd Status') as HTMLSelectElement).value).toBe('Active');
    expect(rowNames()).toEqual(['Willow', 'Cedar', 'Pip']);

    fireEvent.change(search, { target: { value: 'ced' } });
    expect(rowNames()).toEqual(['Cedar']);
    expect(screen.getByText('1 animal')).toBeTruthy();

    fireEvent.change(search, { target: { value: 'a-9' } });
    expect(rowNames()).toEqual(['Willow']);

    fireEvent.change(screen.getByLabelText('Age'), { target: { value: 'Junior' } });
    fireEvent.change(search, { target: { value: 'blue' } });
    expect(rowNames()).toEqual(['Pip']);

    // Hazel is archived, so she is reached through the status, not the Active list.
    fireEvent.change(screen.getByLabelText('Age'), { target: { value: 'Adult' } });
    fireEvent.change(screen.getByLabelText('Herd Status'), { target: { value: 'Archived' } });
    fireEvent.change(search, { target: { value: 'r-4' } });
    expect(rowNames()).toEqual(['Hazel']);

    fireEvent.click(screen.getByLabelText('Clear herd search'));
    expect(rowNames()).toEqual(['Hazel']);
  });

  it('shows the empty state with a clear-search affordance', () => {
    renderHerd();
    fireEvent.change(
      screen.getByLabelText('Search Rabbit by name, Ear Number, registration, GC number, breed, variety, notes'),
      {
      target: { value: 'nobody' },
    });

    expect(screen.getByText(/No rabbit animals match this filter/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Clear Search “nobody”/ }));
    expect(rowNames()).toHaveLength(3);
  });

  it('scopes the category choices to the chosen status, including For Sale and Withdrawal', () => {
    renderHerd();
    const status = screen.getByLabelText('Herd Status');
    const sex = screen.getByLabelText('Sex');
    const age = screen.getByLabelText('Age');

    fireEvent.change(sex, { target: { value: 'Female' } });
    expect(rowNames()).toEqual(['Willow', 'Pip']);

    fireEvent.change(age, { target: { value: 'Junior' } });
    expect(rowNames()).toEqual(['Pip']);

    fireEvent.change(age, { target: { value: 'Adult' } });
    expect(rowNames()).toEqual(['Willow']);

    fireEvent.change(sex, { target: { value: 'all' } });
    expect(rowNames()).toEqual(['Willow', 'Cedar']);

    fireEvent.change(status, { target: { value: 'Archived' } });
    expect(rowNames()).toEqual(['Hazel']);

    fireEvent.change(sex, { target: { value: 'Female' } });
    expect(rowNames()).toEqual(['Hazel']);

    fireEvent.change(status, { target: { value: 'Active' } });
    expect(rowNames()).toEqual(['Willow']);

    fireEvent.change(sex, { target: { value: 'all' } });
    fireEvent.click(screen.getByRole('button', { name: 'For Sale (1)' }));
    expect(rowNames()).toEqual(['Willow']);
    expect(screen.getByRole('button', { name: /For-Sale Catalog \(1\)/ })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Withdrawal (2)' }));
    expect(rowNames()).toEqual(['Willow', 'Cedar']);
    expect(screen.getByRole('button', { name: 'Withdrawal (2)' }).getAttribute('aria-pressed')).toBe(
      'true'
    );

    fireEvent.click(screen.getByRole('button', { name: 'Withdrawal (2)' }));
    expect(rowNames()).toHaveLength(2);
  });

  it('sorts by name, tattoo and newest birth date', () => {
    renderHerd();
    const sort = screen.getByLabelText('Sort herd list');

    fireEvent.change(sort, { target: { value: 'name' } });
    expect(rowNames()).toEqual(['Cedar', 'Pip', 'Willow']);

    fireEvent.change(sort, { target: { value: 'tattoo' } });
    expect(rowNames()).toEqual(['Willow', 'Cedar', 'Pip']);

    fireEvent.change(sort, { target: { value: 'newest_dob' } });
    expect(rowNames()).toEqual(['Pip', 'Willow', 'Cedar']);

    fireEvent.change(sort, { target: { value: 'withdrawal_soonest' } });
    expect(rowNames().slice(0, 2)).toEqual(['Cedar', 'Willow']);
  });

  it('lets a phone user read a whole name and the breed line', () => {
    const longName = 'Cinnamon Hollow Ember';
    renderHerd({
      roster: [
        makeAnimal('a-long', {
          name: longName,
          sex: 'Female',
          status: 'Active',
          breed: 'New Zealand',
          variety: 'Red',
        }),
      ],
    });

    // The name wraps on a phone (three lines is the most a real name needs at 320 px) and stays
    // one line from `sm` up; the tooltip is the desktop courtesy for both widths.
    const nameSpan = screen.getByText(longName);
    expect(nameSpan.getAttribute('title')).toBe(longName);
    expect(nameSpan.className).toContain('line-clamp-3');
    expect(nameSpan.className).toContain('sm:line-clamp-1');

    // The cut line keeps its whole text in the tooltip, so the two can never disagree.
    const subtitle = screen.getByText(/New Zealand/).closest('[title]');
    expect(subtitle?.getAttribute('title')).toBe((subtitle?.textContent || '').trim());
    expect(subtitle?.getAttribute('title')).toMatch(/^Doe · New Zealand — Red · Active/);
  });

  it('BREED-VARIETY-DASH-1: drops the breed segment cleanly when breed and variety are blank', () => {
    renderHerd({
      roster: [
        makeAnimal('a-blank', {
          name: 'Blank Doe',
          sex: 'Female',
          status: 'Active',
          breed: '',
          variety: '',
        }),
      ],
    });

    const row = screen.getByText('Blank Doe').closest('button');
    expect(row?.textContent).toContain('Doe · Active');
    expect(row?.textContent).not.toContain('Doe · · Active');
  });

  it('starts each row button with Open and the animal name, not the avatar letter (SR-5)', () => {
    const longName = 'Cinnamon Hollow Ember';
    renderHerd({
      roster: [
        makeAnimal('a-long', {
          name: longName,
          sex: 'Female',
          status: 'Active',
          breed: 'New Zealand',
          variety: 'Red',
        }),
      ],
    });

    const row = screen.getByRole('button', { name: /^Open Cinnamon Hollow Ember, ear number A-LONG,/ });
    expect(row.textContent).toContain(longName);
    const initial = within(row).getByText('C');
    expect(initial.getAttribute('aria-hidden')).toBe('true');
  });

  it('selects all shown rows and completes a two-step batch delete', async () => {
    const harness = renderHerd();

    fireEvent.click(screen.getByLabelText(/Select All Shown \(3\)/));
    expect(screen.getByText('3 Rabbits selected')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Delete Selected' }));
    expect(screen.getByRole('button', { name: 'Confirm Delete (3)' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('button', { name: 'Confirm Delete (3)' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Delete Selected' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Delete Selected' }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirm Delete (3)' }));
    await waitForWrite<boolean>(harness.onDeleteAnimalsBatch);
    expect(harness.onDeleteAnimalsBatch).toHaveBeenCalledWith(['a-doe', 'a-buck', 'a-junior']);

    expect(screen.queryByText('3 Rabbits selected')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Confirm Delete (3)' })).toBeNull();
  });

  it('hides the Bench entry, growth compare and animal growth chart when their modules are hidden', () => {
    HIDDEN_MODULES.add('bench');
    renderHerd();
    expect(screen.queryByRole('button', { name: /^Bench$/ })).toBeNull();
    cleanup();

    HIDDEN_MODULES.delete('bench');
    HIDDEN_MODULES.add('growth');
    renderHerd();
    fireEvent.click(screen.getByRole('checkbox', { name: /^Select Cedar, ear number / }));
    expect(screen.getByText('1 Rabbit selected')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Compare Rate of Gain/ })).toBeNull();
    cleanup();

    renderHerd({ selectedAnimalId: 'a-doe' });
    expect(screen.queryByRole('button', { name: 'Growth Chart' })).toBeNull();
  });

  it('archives, restores, compares and clears a single checked animal', async () => {
    const harness = renderHerd();
    const selectCedar = () => screen.getByRole('checkbox', { name: /^Select Cedar, ear number / });

    fireEvent.click(selectCedar());
    expect(screen.getByText('1 Rabbit selected')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Compare Rate of Gain (1)' }));

    fireEvent.click(screen.getByRole('button', { name: /Move to Archived/ }));
    await waitForWrite<undefined>(harness.onArchiveAnimals, 0);
    expect(harness.onArchiveAnimals).toHaveBeenCalledWith(['a-buck'], true, expect.any(Function));
    expect(screen.queryByText('1 Rabbit selected')).toBeNull();

    // Restore to Active is hidden while in Active scope (HERD-KEEP-3).
    fireEvent.click(selectCedar());
    expect(screen.queryByRole('button', { name: /Restore to Active/ })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Clear' }));

    fireEvent.click(selectCedar());
    fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
    expect(screen.queryByText('1 Rabbit selected')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Delete Selected' })).toBeNull();
  });
});

describe('HerdScreen animal page care log', () => {
  const weightLabel = () => screen.getByLabelText('Weight');
  const openLogForm = () =>
    fireEvent.click(screen.getByRole('button', { name: /Log weight or care/ }));

  it('renders the animal page with its withdrawal banner, care history and weight trend', () => {
    renderHerd({ selectedAnimalId: 'a-doe' });

    expect(screen.getByRole('button', { name: 'Back' }).getAttribute('data-back-control')).toBe('');
    expect(screen.getByText(/Active Medication Withdrawal/)).toBeTruthy();
    expect(screen.getAllByText(/Oxytetracycline/).length).toBeGreaterThan(0);
    expect(screen.getByLabelText(/Weight trend chart from/)).toBeTruthy();
    expect(screen.getByText('+1 leg')).toBeTruthy();
    expect(screen.getAllByText('Respiratory check').length).toBeGreaterThan(0);
    expect(screen.getByText(/via SubQ/)).toBeTruthy();
  });

  it('hides the weight trend chart while growth is hidden and keeps the weight entries and log button', () => {
    HIDDEN_MODULES.add('growth');
    renderHerd({ selectedAnimalId: 'a-doe' });

    expect(screen.queryByRole('img', { name: /Weight trend chart/ })).toBeNull();
    expect(screen.getAllByText('Weigh-in').length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByText('Respiratory check').length).toBeGreaterThan(0);
    expect(screen.getByRole('button', { name: /Log weight or care/ })).toBeTruthy();
    cleanup();

    HIDDEN_MODULES.delete('growth');
    renderHerd({ selectedAnimalId: 'a-doe' });

    expect(screen.getByRole('img', { name: /Weight trend chart/ })).toBeTruthy();
    expect(screen.getAllByText('Weigh-in').length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByText('Respiratory check').length).toBeGreaterThan(0);
    expect(screen.getByRole('button', { name: /Log weight or care/ })).toBeTruthy();
  });

  it('hides the show-leg button, count and type when shows and e-legs are hidden', () => {
    HIDDEN_MODULES.add('shows');
    HIDDEN_MODULES.add('e-legs');
    renderHerd({ selectedAnimalId: 'a-doe' });

    expect(screen.getByRole('heading', { name: /Weights & Care Journal \(/ })).toBeTruthy();
    openLogForm();
    expect(screen.queryByRole('button', { name: /Earned Official Show Leg/ })).toBeNull();
    expect(screen.queryByText(/\d+ legs? now/)).toBeNull();
    expect(screen.queryByRole('option', { name: 'Show / Leg' })).toBeNull();
  });

  it('hides the show-leg button and count when Shows is hidden even if E-Legs is on', () => {
    HIDDEN_MODULES.add('shows');
    renderHerd({ selectedAnimalId: 'a-doe' });

    expect(screen.getByRole('heading', { name: /Weights & Care Journal \(/ })).toBeTruthy();
    openLogForm();
    expect(screen.queryByRole('button', { name: /Earned Official Show Leg/ })).toBeNull();
    expect(screen.queryByText(/\d+ legs? now/)).toBeNull();
  });

  it('records a show leg from the care panel when only Shows is on and says the new count beside the button', async () => {
    HIDDEN_MODULES.add('e-legs');
    const harness = renderHerd({ selectedAnimalId: 'a-doe' });
    openLogForm();

    expect(screen.getByRole('option', { name: 'Show / Leg' })).toBeTruthy();
    expect(screen.getByText('1 leg now')).toBeTruthy();
    const showLeg = screen.getByRole('button', { name: /Earned Official Show Leg \(\+1 leg\)/ });
    expect(showLeg.className).toMatch(/min-h-\[44px\]/);
    fireEvent.click(showLeg);

    const saved = await waitForWrite<boolean>(harness.onAddCareLog);
    expect(saved).toBe(true);
    expect(harness.onAddCareLog).toHaveBeenCalledWith(
      expect.objectContaining({
        species: 'Rabbit',
        animalId: 'a-doe',
        type: 'Show / Leg',
        title: 'Show leg — Willow',
        weightGrams: 0,
        showLegEarned: true,
      })
    );
    const message = screen.getByText(/Show leg recorded\. Willow now has 2 legs\./);
    expect(message.closest('[role="status"]')).toBeTruthy();
  });

  it('OFFLINE-SAVE-TRUTH: says an offline show leg is saved on this device only and not sent', async () => {
    markNetworkUnreachable();
    const harness = renderHerd({ selectedAnimalId: 'a-doe' });
    openLogForm();
    fireEvent.click(screen.getByRole('button', { name: /Earned Official Show Leg/ }));
    await waitForWrite<boolean>(harness.onAddCareLog);
    expect(
      screen.getByText(/Show leg saved on this device only\. Not sent\. Willow now has 2 legs\./)
    ).toBeTruthy();
  });

  it('says beside the show-leg button that pressing saves the leg now and leaving it alone adds no leg (C10)', () => {
    renderHerd({ selectedAnimalId: 'a-doe' });
    openLogForm();

    const showLeg = screen.getByRole('button', { name: /Earned Official Show Leg/ });
    const noteId = showLeg.getAttribute('aria-describedby');
    expect(noteId).toBe('show-leg-save-note');
    const note = document.getElementById(noteId ?? '');
    expect(note).toBeTruthy();
    expect(note?.parentElement?.contains(showLeg)).toBe(true);
    expect(note?.textContent).toContain('Saves the leg now as its own entry.');
    expect(note?.textContent).toContain(
      'Save Entry saves the form; leaving this alone adds no leg.'
    );
  });

  it('says why a show leg was not added when storage refuses the save', async () => {
    const harness = renderHerd({ selectedAnimalId: 'a-doe' });
    harness.onAddCareLog.mockResolvedValueOnce(false);
    openLogForm();

    fireEvent.click(screen.getByRole('button', { name: /Earned Official Show Leg/ }));

    const saved = await waitForWrite<boolean>(harness.onAddCareLog);
    expect(saved).toBe(false);
    const message = screen.getByText(/Storage refused the save\. The leg was not added\./);
    expect(message.closest('[role="alert"]')).toBeTruthy();
    expect(screen.getByText('1 leg now')).toBeTruthy();
  });

  it('refuses a show leg with a plain reason when the animal has no breed recorded', async () => {
    const breedless = makeAnimal('a-breedless', {
      name: 'Dough',
      sex: 'Female',
      status: 'Active',
      tattoo: 'D-1',
      breed: '',
    });
    const harness = renderHerd({ selectedAnimalId: 'a-breedless', roster: [breedless], logs: [] });
    openLogForm();

    fireEvent.click(screen.getByRole('button', { name: /Earned Official Show Leg/ }));

    const message = await screen.findByText(
      /Dough has no breed recorded, so the leg was not added\./
    );
    expect(message.closest('[role="alert"]')).toBeTruthy();
    expect(harness.onAddCareLog).not.toHaveBeenCalled();
  });

  it('disables the show-leg button while saving so a double tap adds only one leg', async () => {
    const harness = renderHerd({ selectedAnimalId: 'a-doe' });
    let release!: (value: boolean) => void;
    const pending = new Promise<boolean>((resolve) => {
      release = resolve;
    });
    harness.onAddCareLog.mockImplementationOnce(() => pending);
    openLogForm();

    const showLeg = screen.getByRole('button', {
      name: /Earned Official Show Leg/,
    }) as HTMLButtonElement;
    fireEvent.click(showLeg);
    await waitFor(() => expect(showLeg.disabled).toBe(true));
    fireEvent.click(showLeg);
    fireEvent.click(showLeg);
    expect(harness.onAddCareLog).toHaveBeenCalledTimes(1);

    await act(async () => {
      release(true);
      await pending;
    });
    await waitFor(() => expect(showLeg.disabled).toBe(false));
    expect(screen.getByText(/Show leg recorded\. Willow now has 2 legs\./)).toBeTruthy();
  });

  it('records a weight check with the parsed weight and closes the form', async () => {
    const harness = renderHerd({ selectedAnimalId: 'a-doe' });
    openLogForm();

    fireEvent.change(weightLabel(), { target: { value: '1800' } });
    fireEvent.change(screen.getByLabelText('Short note (optional)'), { target: { value: 'Week 8' } });
    fireEvent.change(screen.getByLabelText('More details (optional)'), { target: { value: 'steady' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save Entry' }));

    const saved = await waitForWrite<boolean>(harness.onAddCareLog);
    expect(saved).toBe(true);
    const unit = resolveSpeciesWeightUnit(harness.speciesProfile, harness.settings);
    expect(harness.onAddCareLog).toHaveBeenCalledWith(
      expect.objectContaining({
        species: 'Rabbit',
        animalId: 'a-doe',
        type: 'Weight Check',
        title: 'Week 8',
        weightGrams: parseWeightInputToGrams('1800', unit),
        showLegEarned: false,
        notes: 'steady',
        medicationName: '',
        ultrasoundResult: '',
      })
    );
    expect(screen.queryByLabelText('Entry date')).toBeNull();
  });

  it('keeps the health/vet form open when the entry is refused', async () => {
    const harness = renderHerd({ selectedAnimalId: 'a-doe' });
    harness.onAddCareLog.mockResolvedValueOnce(false);
    openLogForm();

    fireEvent.change(screen.getByLabelText('Care or weight log entry type'), {
      target: { value: 'Health / Vet' },
    });
    fireEvent.change(screen.getByLabelText('Entry date'), { target: { value: '2026-06-01' } });
    fireEvent.change(screen.getByLabelText('Medication or vaccine name'), {
      target: { value: 'Penicillin' },
    });
    fireEvent.change(screen.getByLabelText('Dosage'), { target: { value: '0.5 mL' } });
    fireEvent.change(screen.getByLabelText('Administration route'), { target: { value: 'SubQ' } });
    fireEvent.change(screen.getByLabelText('Withdrawal days'), { target: { value: '300' } });

    expect(screen.getByText(/Withdrawal clears:/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Save Entry' }));

    const saved = await waitForWrite<boolean>(harness.onAddCareLog);
    expect(saved).toBe(false);
    expect(harness.onAddCareLog).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'Health / Vet',
        dateIso: '2026-06-01',
        medicationName: 'Penicillin',
        dosage: '0.5 mL',
        administrationRoute: 'SubQ',
        withdrawalDays: 300,
        withdrawalClearDateIso: addDaysIso('2026-06-01', 300),
      })
    );
    expect(screen.getByLabelText('Entry date')).toBeTruthy();
    expect(screen.getByLabelText('Medication or vaccine name')).toBeTruthy();
  });

  it('maps health scores and scan results to their own fields', async () => {
    const harness = renderHerd({ selectedAnimalId: 'a-doe' });
    openLogForm();

    fireEvent.change(screen.getByLabelText('Care or weight log entry type'), {
      target: { value: 'Health Score / BCS' },
    });
    fireEvent.change(screen.getByLabelText('Body condition score'), { target: { value: '7.5' } });
    fireEvent.change(screen.getByLabelText('FAMACHA eye score'), { target: { value: '5' } });
    fireEvent.change(screen.getByLabelText('Fecal Egg Count (EPG)'), {
      target: { value: '1200' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save Entry' }));

    await waitFor(() => expect(harness.onAddCareLog).toHaveBeenCalledTimes(1));
    expect(harness.onAddCareLog).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'Health Score / BCS',
        bodyConditionScore: 7.5,
        bodyConditionScale: 9,
        famachaScore: 5,
        fecalEggCount: 1200,
        ultrasoundResult: '',
        ultrasoundFetalCount: 0,
      })
    );
  });

  it('names the 1–9 body condition scale, shows its end meanings and labels a stored score on it', () => {
    renderHerd({
      selectedAnimalId: 'a-doe',
      logs: [
        makeLog('log-bcs', 'a-doe', {
          type: 'Health Score / BCS',
          title: 'Condition check',
          dateIso: '2026-11-10',
          weightGrams: 0,
          bodyConditionScore: 7.5,
          bodyConditionScale: 9,
        }),
      ],
    });
    openLogForm();
    fireEvent.change(screen.getByLabelText('Care or weight log entry type'), {
      target: { value: 'Health Score / BCS' },
    });
    const input = screen.getByLabelText('Body condition score');
    expect(input.getAttribute('placeholder')).toMatch(/1–9/);
    expect(input.getAttribute('placeholder')).not.toMatch(/1–5/);
    expect(screen.getByText(/1–9 scale: 1 = thin, 5 = ideal, 9 = obese/)).toBeTruthy();
    expect(screen.queryByText(/1–5/)).toBeNull();
    expect(screen.getByText(/BCS 7\.5\/9/)).toBeTruthy();
    expect(screen.queryByText(/Saved on the old 1–5 scale/)).toBeNull();
  });

  it('labels an old untagged 3 as 3/5 with the quiet line and leaves the stored value alone', () => {
    const oldLog = makeLog('log-old-bcs', 'a-doe', {
      type: 'Health Score / BCS',
      title: 'Body Condition Score (3)',
      dateIso: '2026-11-10',
      weightGrams: 0,
      bodyConditionScore: 3,
    });
    renderHerd({ selectedAnimalId: 'a-doe', logs: [oldLog] });
    expect(screen.getByText('Body Condition Score (3/5)')).toBeTruthy();
    expect(screen.getByText(/BCS 3\/5/)).toBeTruthy();
    expect(screen.queryByText(/BCS 3\/9/)).toBeNull();
    expect(
      screen.getByText('Saved on the old 1–5 scale. Enter a new score to move it to 1–9.')
    ).toBeTruthy();
    expect(oldLog.bodyConditionScore).toBe(3);
    expect(oldLog.bodyConditionScale).toBeUndefined();
  });

  it('saves a new record score as 7 on 1–9 while an old 3 stays 3/5', async () => {
    const oldLog = makeLog('log-old-bcs', 'a-doe', {
      type: 'Health Score / BCS',
      title: 'Body Condition Score (3)',
      dateIso: '2026-11-10',
      weightGrams: 0,
      bodyConditionScore: 3,
    });
    const harness = renderHerd({ selectedAnimalId: 'a-doe', logs: [oldLog] });
    openLogForm();
    fireEvent.change(screen.getByLabelText('Care or weight log entry type'), {
      target: { value: 'Health Score / BCS' },
    });
    fireEvent.change(screen.getByLabelText('Body condition score'), { target: { value: '7' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save Entry' }));
    await waitFor(() => expect(harness.onAddCareLog).toHaveBeenCalledTimes(1));
    expect(harness.onAddCareLog).toHaveBeenCalledWith(
      expect.objectContaining({ bodyConditionScore: 7, bodyConditionScale: 9 })
    );
    expect(oldLog.bodyConditionScore).toBe(3);
    expect(oldLog.bodyConditionScale).toBeUndefined();
    expect(screen.getByText(/BCS 3\/5/)).toBeTruthy();
    expect(screen.queryByText(/BCS 3\/9/)).toBeNull();
  });

  it('records a palpation finding with its offspring estimate', async () => {
    const harness = renderHerd({ selectedAnimalId: 'a-doe' });
    openLogForm();

    fireEvent.change(screen.getByLabelText('Care or weight log entry type'), {
      target: { value: 'Palpation' },
    });
    fireEvent.change(screen.getByLabelText('Scan or palpation result'), {
      target: { value: 'Positive' },
    });
    fireEvent.change(screen.getByLabelText('Estimated offspring count'), {
      target: { value: '6' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save Entry' }));

    await waitFor(() => expect(harness.onAddCareLog).toHaveBeenCalledTimes(1));
    expect(harness.onAddCareLog).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'Palpation',
        ultrasoundResult: 'Positive',
        ultrasoundFetalCount: 6,
        bodyConditionScore: 0,
        famachaScore: 0,
      })
    );
  });

  it('moves focus into the care delete confirmation, closes on Escape and returns focus', () => {
    const harness = renderHerd({ selectedAnimalId: 'a-doe' });
    const deleteButton = screen.getAllByLabelText(/^Delete .* entry from /)[0];
    deleteButton.focus();
    fireEvent.click(deleteButton);
    const keep = screen.getByRole('button', { name: 'Keep' });
    expect(document.activeElement).toBe(keep);
    fireEvent.keyDown(keep, { key: 'Escape' });
    expect(screen.queryByRole('button', { name: 'Keep' })).toBeNull();
    expect(document.activeElement).toBe(screen.getAllByLabelText(/^Delete .* entry from /)[0]);

    fireEvent.click(screen.getAllByLabelText(/^Delete .* entry from /)[0]);
    fireEvent.click(screen.getByRole('button', { name: 'Yes, delete' }));
    expect(harness.onDeleteCareLog).toHaveBeenCalledTimes(1);
    expect(document.activeElement).toBe(screen.getByRole('button', { name: /Log weight or care/ }));
  });

  it('cancels the form and deletes an existing care log', () => {
    const harness = renderHerd({ selectedAnimalId: 'a-doe' });
    openLogForm();
    fireEvent.change(screen.getByLabelText('Short note (optional)'), { target: { value: 'draft' } });
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByLabelText('Entry date')).toBeNull();

    fireEvent.click(screen.getAllByLabelText(/^Delete .* entry from /)[0]);
    fireEvent.click(screen.getByRole('button', { name: 'Yes, delete' }));
    expect(harness.onDeleteCareLog).toHaveBeenCalledWith('log-w-weight-1');
  });

  it('pages through a long care history', () => {
    const logs = Array.from({ length: 32 }, (_, index) =>
      makeLog(`log-${index}`, 'a-doe', { title: `Entry ${index}` })
    );
    renderHerd({ selectedAnimalId: 'a-doe', logs });

    expect(screen.getByText('Showing 30 of 32 care logs')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Show Next 30' }));
    expect(screen.queryByText(/Showing 30 of 32 care logs/)).toBeNull();
    expect(screen.getByText('Entry 31')).toBeTruthy();
  });

  it('restores an archived animal and resolves a needs-attention flag', async () => {
    const archived = renderHerd({ selectedAnimalId: 'a-arch' });
    fireEvent.click(screen.getByRole('button', { name: /Restore to Active/ }));
    await waitForWrite<undefined>(archived.onArchiveAnimals);
    expect(archived.onArchiveAnimals).toHaveBeenCalledWith(['a-arch'], false);
    cleanup();

    const attention = renderHerd({ selectedAnimalId: 'a-buck' });
    expect(screen.getByText(/marked for review/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Mark Attention Resolved/ }));
    await waitForWrite<string | null>(attention.onSaveAnimal);
    // The editor's `undefined` second argument is the adapter's, moved verbatim from `App.tsx`.
    expect(attention.onSaveAnimal).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'a-buck', needsAttention: false }),
      undefined,
      undefined
    );
  });
});

describe('HerdScreen sample data', () => {
  const seedDoe = makeAnimal('seed-rabbit-1', {
    name: 'Sample Willow',
    sex: 'Female',
    status: 'Active',
    birthDateIso: '2025-03-01',
  });
  const seedAncestor = makeAnimal('seed-rabbit-2', {
    name: 'Sample Hazel',
    sex: 'Female',
    status: 'Archived',
    birthDateIso: '2023-04-01',
  });
  const ownDoe = makeAnimal('own-doe-1', {
    name: 'My Doe',
    sex: 'Female',
    status: 'Active',
    birthDateIso: '2025-05-01',
  });

  it('names each searched field once in the search phrase', () => {
    renderHerd();
    // The visible hint is short enough for a 356 px phone field; the full sentence stays on the
    // input's aria-label. The species' identifier appears once, as its first name — the old
    // sentence led with a generic "ID" and then repeated the same field as "Ear Tattoo / ID".
    const search = screen.getByPlaceholderText('Name, Ear Number, reg, breed…') as HTMLInputElement;
    expect(search.placeholder).toBe('Name, Ear Number, reg, breed…');
    expect(search.getAttribute('aria-label')).toBe(
      'Search Rabbit by name, Ear Number, registration, GC number, breed, variety, notes'
    );
  });

  it('marks sample rows with a chip and filters the herd down to them', () => {
    renderHerd({ logs: [], roster: [ownDoe, seedDoe] });
    expect(screen.getAllByText('Sample').length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole('button', { name: /^Sample only \(\d+\)$/ }));
    expect(rowNames()).toEqual(['Sample Willow']);
  });

  it('WEIGHT-UNITS-ENTRY-1: Add Rabbit picks up the main Settings weight unit and accepts #', async () => {
    renderHerd({ logs: [], roster: [ownDoe], settings: { preferredUnit: 'lbs_oz_hash' } });
    fireEvent.click(screen.getByRole('button', { name: /Add Rabbit/ }));
    const dialog = await screen.findByRole('dialog', { name: /Add Rabbit/ }, { timeout: 5_000 });
    const weight = within(dialog).getByLabelText('Weight') as HTMLInputElement;
    expect(weight.getAttribute('inputmode')).toBe('text');
    expect(weight.placeholder).toMatch(/10#5/);
    expect(weight.placeholder).not.toContain('/');
    fireEvent.change(weight, { target: { value: '10#8' } });
    expect(weight.value).toBe('10#8');
  });

  it('names the grouped controls in the Add dialog once each', async () => {
    renderHerd({ logs: [], roster: [ownDoe] });
    fireEvent.click(screen.getByRole('button', { name: /Add Rabbit/ }));
    const dialog = await screen.findByRole('dialog', { name: /Add Rabbit/ }, { timeout: 5_000 });
    const sex = within(dialog).getByRole('group', { name: 'Sex' });
    const ownership = within(dialog).getByRole('group', { name: 'Ownership Classification' });
    // The visible label is the group's name; a second aria-label would say it twice.
    expect(sex.hasAttribute('aria-label')).toBe(false);
    expect(sex.getAttribute('aria-labelledby')).toBeTruthy();
    expect(ownership.hasAttribute('aria-label')).toBe(false);
    expect(ownership.getAttribute('aria-labelledby')).toBeTruthy();
  });

  it('keeps calling an animal a sample once the keeper edits it', () => {
    const editedSeed = makeAnimal('seed-rabbit-3', {
      name: 'Sample Bramble',
      sex: 'Female',
      status: 'Active',
      birthDateIso: '2025-03-01',
      createdAt: '2024-01-01T00:00:00.000Z',
      updatedAt: '2024-06-01T00:00:00.000Z',
    });
    renderHerd({ logs: [], roster: [editedSeed] });
    // Sample animals are always sample animals: editing one does not make it the keeper's.
    expect(screen.queryByTitle('This animal belongs to the built-in sample herd')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /^Sample only \(\d+\)$/ })).toBeTruthy();
  });

  it('opens the archived ancestors only after the active herd in a sample-only workspace', () => {
    renderHerd({ logs: [], roster: [seedDoe, seedAncestor] });
    expect(rowNames()).toEqual(['Sample Willow']);
    fireEvent.change(screen.getByLabelText('Herd Status'), { target: { value: 'Archived' } });
    expect(rowNames()).toEqual(['Sample Hazel']);
  });

  it('shows a saved draft notice and reopens the matching draft', async () => {
    const draftKey = 'pedigree.formDraft.animal-editor:initial|Rabbit|new';
    const fields = Array<unknown>(31).fill('');
    fields[1] = 'Draft Willow';
    fields[4] = 'Female';
    fields[5] = 'Active';
    fields[6] = false;
    fields[11] = '0';
    fields[13] = 'Breeder';
    fields[14] = 'Owner';
    fields[15] = false;
    fields[16] = 'Soft';
    fields[25] = false;
    fields[30] = 'Saved note';
    window.localStorage.setItem(
      draftKey,
      JSON.stringify({ v: 1, at: Date.now(), data: { version: 2, fields } })
    );
    try {
      renderHerd({ logs: [], roster: [] });
      expect(screen.getByText('Draft waiting: Draft Willow (Rabbit).')).toBeTruthy();

      fireEvent.click(screen.getByRole('button', { name: 'Open draft' }));
      const dialog = await screen.findByRole('dialog', { name: /Add Rabbit/ }, { timeout: 5_000 });
      expect(within(dialog).getByText(/Draft restored/)).toBeTruthy();
      expect((within(dialog).getByLabelText(/Animal Name/) as HTMLInputElement).value).toBe(
        'Draft Willow'
      );
    } finally {
      window.localStorage.removeItem(draftKey);
    }
  });

  it('does not revive a draft for an animal that was deleted', () => {
    const deleted = makeAnimal('deleted-draft', {
      name: 'Deleted Willow',
      deletedAtIso: '2026-12-01T00:00:00.000Z',
    });
    const draftKey = 'pedigree.formDraft.animal-editor:initial|Rabbit|deleted-draft';
    const fields = Array<unknown>(31).fill('');
    fields[1] = 'Deleted Willow';
    window.localStorage.setItem(
      draftKey,
      JSON.stringify({ v: 1, at: Date.now(), data: { version: 2, fields } })
    );
    try {
      renderHerd({ logs: [], roster: [deleted] });
      expect(screen.queryByText(/Draft waiting/)).toBeNull();
      expect(window.localStorage.getItem(draftKey)).toBeNull();
    } finally {
      window.localStorage.removeItem(draftKey);
    }
  });

  it('asks before writing an own animal into a species that still holds sample rows', async () => {
    const view = renderHerd({ logs: [], roster: [seedDoe] });
    fireEvent.click(screen.getByRole('button', { name: /Add Rabbit/ }));
    expect(screen.getByRole('dialog', { name: /Sample rabbit data is still here/ })).toBeTruthy();
    fireEvent.click(
      screen.getByRole('button', { name: /Remove 1 sample record, then add/ })
    );
    await waitForWrite<undefined>(view.onDeleteSpeciesTestingData);
    expect(view.onDeleteSpeciesTestingData).toHaveBeenCalledWith('Rabbit');
    expect(
      screen.queryByRole('dialog', { name: /Sample rabbit data is still here/ })
    ).toBeNull();
    // finishSampleAsk opens the lazy AnimalEditorModal after removing sample rows;
    // wait for it to finish mounting so its dynamic import never aborts during teardown.
    expect(await screen.findByRole('dialog')).toBeTruthy();
  });

  it('closes the sample question on Escape and returns focus to Add Rabbit', async () => {
    const view = renderHerd({ logs: [], roster: [seedDoe] });
    const addButton = screen.getByRole('button', { name: /Add Rabbit/ });
    addButton.focus();
    fireEvent.click(addButton);
    const dialog = screen.getByRole('dialog', { name: /Sample rabbit data is still here/ });
    await waitFor(() => expect(dialog.contains(document.activeElement)).toBe(true));

    fireEvent.keyDown(document, { key: 'Escape' });

    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: /Sample rabbit data is still here/ })).toBeNull()
    );
    await waitFor(() => expect(document.activeElement).toBe(addButton));
    expect(view.onDeleteSpeciesTestingData).not.toHaveBeenCalled();
  });

  it('locks the page and marks the herd inert while the sample question is open', async () => {
    let releaseDelete!: () => void;
    const deleteGate = new Promise<void>((resolve) => {
      releaseDelete = resolve;
    });
    const view = renderHerd({ logs: [], roster: [seedDoe] });
    // Hold the sample delete open, so the dialog closes with no editor behind it yet and the
    // cleanup can be observed on its own.
    view.onDeleteSpeciesTestingData.mockImplementation(async () => {
      await deleteGate;
    });

    fireEvent.click(screen.getByRole('button', { name: /Add Rabbit/ }));
    const dialog = screen.getByRole('dialog', { name: /Sample rabbit data is still here/ });
    expect(document.body.style.overflow).toBe('hidden');
    const inertBefore = Array.from(document.querySelectorAll('[inert]'));
    expect(inertBefore.length).toBeGreaterThan(0);
    expect(inertBefore.every((element) => !element.contains(dialog))).toBe(true);

    fireEvent.click(
      screen.getByRole('button', { name: /Remove 1 sample record, then add/ })
    );
    expect(document.body.style.overflow).toBe('');
    for (const element of inertBefore) expect(element.hasAttribute('inert')).toBe(false);

    await act(async () => {
      releaseDelete();
      await deleteGate;
    });
    await waitForWrite<undefined>(view.onDeleteSpeciesTestingData);
    expect(await screen.findByRole('dialog')).toBeTruthy();
  });
});

describe('HerdScreen first-animal door', () => {
  it('opens the register form on arrival when the Home door asked for it, then clears the ask', async () => {
    window.sessionStorage.setItem('app.firstAnimalDoor.v1', 'Rabbit');

    renderHerd({ logs: [], roster: [] });

    expect(
      await screen.findByRole('dialog', { name: /Add Rabbit/ }, { timeout: 5_000 })
    ).toBeTruthy();
    // One ask, one opening: a later visit to the empty herd keeps its own Register button.
    expect(window.sessionStorage.getItem('app.firstAnimalDoor.v1')).toBeNull();
  });

  it('keeps the empty herd and its one Register button on a plain visit', () => {
    window.sessionStorage.clear();

    renderHerd({ logs: [], roster: [] });

    expect(screen.getByRole('button', { name: 'Add Rabbit' })).toBeTruthy();
    expect(screen.queryByRole('dialog', { name: /Add Rabbit/ })).toBeNull();
  });

  it('leaves the herd count and list unchanged when the register form opens and closes without saving', async () => {
    window.sessionStorage.clear();
    const harness = renderHerd({ logs: [], roster: [] });
    const selectedStatus = () => {
      const select = screen.getByLabelText('Herd Status') as HTMLSelectElement;
      return select.options[select.selectedIndex]?.textContent ?? '';
    };

    expect(selectedStatus()).toBe('Active (0)');
    expect(screen.getByText('No rabbit in your herd yet. Add the first one to start.')).toBeTruthy();
    expect(rowNames()).toEqual([]);

    fireEvent.click(screen.getByRole('button', { name: 'Add Rabbit' }));
    const dialog = await screen.findByRole('dialog', { name: /Add Rabbit/ }, { timeout: 5_000 });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: /Add Rabbit/ })).toBeNull());

    expect(selectedStatus()).toBe('Active (0)');
    expect(screen.getByText('No rabbit in your herd yet. Add the first one to start.')).toBeTruthy();
    expect(screen.getAllByRole('button', { name: 'Add Rabbit' })).toHaveLength(1);
    expect(rowNames()).toEqual([]);
    expect(harness.onSaveAnimal).not.toHaveBeenCalled();
  });
});

describe('HerdScreen pedigree-cards gate', () => {
  it('takes the For-Sale catalog away with the module, keeping the For Sale filter', () => {
    FORCED_MODULES.delete('pedigree-cards');
    try {
      renderHerd();
      expect(screen.queryByRole('button', { name: /For-Sale Catalog/ })).toBeNull();
      expect(screen.getByRole('button', { name: 'For Sale (1)' })).toBeTruthy();
    } finally {
      FORCED_MODULES.add('pedigree-cards');
    }
  });
});

describe('HerdScreen zoom reflow at 390 px', () => {
  it('ZOOM-NEW-1: keeps the herd search inside the 195 px page at 390 px and 200%', () => {
    const { container } = renderHerd();
    const search = container.querySelector('input[aria-label^="Search Rabbit"]');
    expect(search?.closest('.herd-search')).not.toBeNull();
    const css = fs.readFileSync('src/index.css', 'utf8');
    expect(css).toMatch(/@media \(max-width: 15rem\)\s*\{[\s\S]*?\.herd-search,\s*\.herd-search > div\s*\{[^}]*min-width:\s*0/);
  });
});
