// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Shared mocks, fixtures and render helpers for the HerdRegistry render suites. Each focused
 * test file imports this helper and calls setupHerdRegistryTestHooks().
 */

import fs from 'node:fs';
import { act, cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { render } from './support/hostUiRender';
import { afterEach, expect, vi } from 'vitest';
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

export { FORCED_MODULES, HIDDEN_MODULES };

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
vi.mock('lucide-react', async () => {
  const { createDecorativeIconMock } = await import('./support/lucideIconMock');
  return createDecorativeIconMock();
});

export const TS = '2026-01-15T12:00:00.000Z';

export function makeLog(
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

export const willow = makeAnimal('a-doe', {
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
export const cedar = makeAnimal('a-buck', {
  name: 'Cedar',
  sex: 'Male',
  status: 'Active',
  tattoo: 'C-2',
  cageLocation: 'R-2',
  birthDateIso: '2024-06-01',
  needsAttention: true,
});
export const pip = makeAnimal('a-junior', {
  name: 'Pip',
  sex: 'Female',
  status: 'Junior',
  tattoo: 'P-3',
  variety: 'Blue',
  cageLocation: 'R-3',
  birthDateIso: '2026-01-05',
});
export const hazel = makeAnimal('a-arch', {
  name: 'Hazel',
  sex: 'Female',
  status: 'Archived',
  tattoo: 'H-4',
  cageLocation: 'R-4',
  birthDateIso: '2023-04-01',
});

export const baseLogs: CareLog[] = [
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

const defaultRoster: WorkspaceSnapshot['animals'] = [willow, cedar, pip, hazel];
let defaultWorkspace: {
  activeData: ActiveSpeciesData;
  snapshot: WorkspaceSnapshot;
  settings: ReturnType<typeof makeSettings>;
  speciesProfile: ReturnType<typeof makeSpeciesProfile>;
} | null = null;

export function buildWorkspace(
  logs: CareLog[],
  roster: WorkspaceSnapshot['animals'] = defaultRoster,
  settingsOverrides: Partial<ReturnType<typeof makeSettings>> = {}
) {
  if (
    logs === baseLogs &&
    roster === defaultRoster &&
    Object.keys(settingsOverrides).length === 0
  ) {
    defaultWorkspace ??= buildWorkspaceUncached(logs, roster, settingsOverrides);
    return defaultWorkspace;
  }
  return buildWorkspaceUncached(logs, roster, settingsOverrides);
}

function buildWorkspaceUncached(
  logs: CareLog[],
  roster: WorkspaceSnapshot['animals'],
  settingsOverrides: Partial<ReturnType<typeof makeSettings>>
) {
  const settings = makeSettings({ preferredUnit: 'grams', ...settingsOverrides });
  const speciesProfile = makeSpeciesProfile('Rabbit');
  const snapshot: WorkspaceSnapshot = makeEmptySnapshot({
    settings,
    speciesProfiles: [speciesProfile],
    animals: roster,
    careLogs: logs,
  });
  const activeData: ActiveSpeciesData = activeDataFrom(snapshot, speciesProfile.name);
  return { activeData, snapshot, settings, speciesProfile };
}

export function renderHerd(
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
export function rowNames(): string[] {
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
export async function waitForWrite<T>(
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

export function setupHerdRegistryTestHooks(): void {
  afterEach(() => {
    cleanup();
    resetConnectivityStateForTests();
    HIDDEN_MODULES.clear();
    clearSandboxModuleOverrides();
    resetSandboxModuleOverridesCache();
    vi.restoreAllMocks();
  });
}

