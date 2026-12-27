// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Proves the hidden Withdrawal Hold Poster is absent from the species
 * dashboard by default, returns when its module override is on, and opens the barn print preview
 * from Print Hold Board with the active hold and missing-date warning on paper.
 * PART 2 — FOR AI / DEVELOPERS: The dashboard lane uses the real screen and store stub; the empty
 * state renders the strip directly so the poster builder owns the as-of sentence.
 */

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SpeciesDashboardScreen } from '../SpeciesDashboardScreen';
import { WithdrawalPoster } from '../WithdrawalPoster';
import { buildDashboardStoreStub } from './support/dashboardStoreStub';
import { activeDataFrom } from './activeSpeciesDataFixture';
import { makeAnimal, makeCompactSampleSnapshot } from '../../domain/__tests__/testFixtures';
import type { CareLog, SpeciesProfile, WorkspaceTask } from '../../domain/models';
import { addDaysIso, todayDateIso } from '../../domain/models';
import { resetSandboxModuleOverridesCache } from '../../app/moduleHiderIds';

vi.mock('../SchedulerGantt', () => ({
  SchedulerGantt: ({
    speciesProfile,
    tasks,
  }: {
    speciesProfile: SpeciesProfile;
    tasks: WorkspaceTask[];
  }) => (
    <div data-testid="gantt-stub">
      {`${speciesProfile.name} scheduler · ${tasks.length} chores`}
    </div>
  ),
}));

Object.defineProperty(Element.prototype, 'scrollIntoView', {
  configurable: true,
  writable: true,
  value: vi.fn(),
});

const TS = '2026-12-01T00:00:00.000Z';

function makeLog(overrides: Partial<CareLog> = {}): CareLog {
  return {
    id: 'log-withdrawal',
    species: 'Rabbit',
    animalId: 'a-hold',
    dateIso: '2026-12-20',
    type: 'Health / Vet',
    title: 'Health / Vet',
    weightGrams: 0,
    showLegEarned: false,
    medicationName: 'Ivermectin',
    withdrawalDays: 7,
    withdrawalClearDateIso: addDaysIso(todayDateIso(), 3),
    notes: '',
    createdAt: TS,
    updatedAt: TS,
    ...overrides,
  };
}

function renderDashboard(activeData: ReturnType<typeof activeDataFrom>) {
  const snapshot = makeCompactSampleSnapshot();
  const viewSnapshot = snapshot;
  const store = buildDashboardStoreStub(viewSnapshot, {
    activeSpeciesName: activeData.speciesProfile.name,
  });
  render(
    <SpeciesDashboardScreen
      store={store}
      snapshot={viewSnapshot}
      activeData={activeData}
      isPinned={false}
      onNavigate={vi.fn()}
      onOpenAnimal={vi.fn()}
      onOpenSettings={vi.fn()}
      onOpenImportExportHub={vi.fn()}
      onOpenHealthReference={vi.fn()}
    />
  );
  return viewSnapshot;
}

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  resetSandboxModuleOverridesCache();
  vi.restoreAllMocks();
});

describe('Withdrawal Hold Poster on the species dashboard', () => {
  it('stays hidden by default and returns when the withdrawal-poster override is active', () => {
    const snapshot = makeCompactSampleSnapshot();
    const species = snapshot.speciesProfiles[0];
    const base = activeDataFrom(snapshot, species.name);
    const animal =
      base.activeAnimals.find((row) => !row.archived && row.status === 'Active') ??
      makeAnimal('a-hold', { name: 'Hazel', species: species.name });
    const activeData = {
      ...base,
      animals: [animal, ...base.animals.filter((row) => row.id !== animal.id)],
      activeAnimals: [animal, ...base.activeAnimals.filter((row) => row.id !== animal.id)],
      careLogs: [
        ...base.careLogs,
        makeLog({ id: 'log-active', animalId: animal.id, medicationName: 'Ivermectin' }),
        makeLog({
          id: 'log-missing',
          animalId: animal.id,
          medicationName: 'Penicillin',
          dateIso: '',
          withdrawalDays: 10,
          withdrawalClearDateIso: '',
        }),
      ],
    };

    renderDashboard(base);
    expect(screen.queryByRole('button', { name: /Print Hold Board/i })).toBeNull();
    cleanup();

    window.localStorage.setItem(
      'pedigree.dev.moduleStatusOverrides.v1',
      JSON.stringify({ 'withdrawal-poster': 'active' })
    );
    resetSandboxModuleOverridesCache();
    const viewSnapshot = renderDashboard(activeData);

    const section = screen.getByRole('region', {
      name: `${species.name} withdrawal holds`,
    });
    expect(section.textContent).toContain('1 active withdrawal hold');
    expect(section.textContent).toContain('1 missing clear date — HOLD');

    fireEvent.click(screen.getByRole('button', { name: /Print Hold Board/i }));
    return screen.findByRole('dialog', {}, { timeout: 5000 }).then(async (dialog) => {
      expect(dialog.textContent).toContain(`Withdrawal Hold Board — ${viewSnapshot.speciesProfiles[0].name}`);
      const sheet = await screen.findByTitle(
        `Withdrawal Hold Board — ${viewSnapshot.speciesProfiles[0].name}`,
        {},
        { timeout: 5000 }
      );
      const html = sheet.getAttribute('srcdoc') ?? '';
      expect(html).toContain('Ivermectin');
      expect(html).toContain('Penicillin');
      expect(html).toContain('CLEAR DATE MISSING — HOLD');
      expect(html).toContain('CLEAR ON');
    });
  });

  it('prints the clean empty-state poster when there are no active holds', async () => {
    const snapshot = makeCompactSampleSnapshot();
    const species = snapshot.speciesProfiles[0];
    const base = activeDataFrom(snapshot, species.name);
    render(
      <WithdrawalPoster
        state={{
          activeData: { ...base, careLogs: [] },
          settings: snapshot.settings,
          today: todayDateIso(),
        }}
      />
    );

    expect(screen.getByRole('region', { name: `${species.name} withdrawal holds` }).textContent).toContain(
      'No active withdrawal holds as of'
    );
    fireEvent.click(screen.getByRole('button', { name: /Print Hold Board/i }));

    const sheet = await screen.findByTitle(
      `Withdrawal Hold Board — ${species.name}`,
      {},
      { timeout: 5000 }
    );
    expect(sheet.getAttribute('srcdoc') ?? '').toContain('No active withdrawal holds as of');
  });
});
