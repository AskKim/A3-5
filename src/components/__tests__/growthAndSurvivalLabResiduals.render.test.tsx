// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Growth & survival lab, residuals. The deep suite drives the two tabs and the goal-curve editor; it
 * leaves the arms this file takes: adding a candidate below the cap, the junior and litter presets,
 * a weigh-in with no weight, a preselection that has to scroll itself into view, the save click when
 * the panel has no save callback, the tab and chart-mode switches back, a chart point clicked (not
 * focused), the maternal switch that clears the drilldown, and the seasonal weaning curve, which needs
 * two seasons with weaning data before it draws at all.
 */

import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import type { ComponentProps } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { GrowthAndSurvivalLab } from '../GrowthAndSurvivalLab';
import type { ActiveSpeciesData } from '../../hooks/workspaceStore/storeFacades';
import type { Animal, BreedingRecord, CareLog, SpeciesProfile } from '../../domain/models';
import { makeAnimal, makeSpeciesProfile } from '../../domain/__tests__/testFixtures';

type LabProps = ComponentProps<typeof GrowthAndSurvivalLab>;

const TS = '2026-01-15T12:00:00.000Z';

function makeCareLog(
  id: string,
  animalId: string,
  dateIso: string,
  weightGrams: number
): CareLog {
  return {
    id,
    species: 'Rabbit',
    animalId,
    dateIso,
    type: 'Weight Check',
    title: 'Weight Check',
    weightGrams,
    showLegEarned: false,
    notes: '',
    createdAt: TS,
    updatedAt: TS,
  };
}

const bella = makeAnimal('a-bella', {
  name: 'Bella',
  tattoo: 'BL1',
  sex: 'Female',
  birthDateIso: '2026-01-01',
  weightGrams: 0,
});
const thumper = makeAnimal('a-thumper', {
  name: 'Thumper',
  tattoo: 'TH2',
  sex: 'Male',
  birthDateIso: '2026-01-03',
  weightGrams: 0,
});
const juno = makeAnimal('a-juno', {
  name: 'Juno',
  tattoo: 'JU3',
  sex: 'Female',
  status: 'Junior',
  birthDateIso: '2026-02-01',
  weightGrams: 0,
});
const littermateDam = makeAnimal('a-dam', {
  name: 'Maple',
  sex: 'Female',
  birthDateIso: '2025-06-01',
  weightGrams: 3000,
});
const kitOne = makeAnimal('a-kit-1', {
  name: 'Kit One',
  sex: 'Female',
  birthDateIso: '2026-03-01',
  damId: littermateDam.id,
  weightGrams: 900,
});
const kitTwo = makeAnimal('a-kit-2', {
  name: 'Kit Two',
  sex: 'Male',
  birthDateIso: '2026-03-01',
  damId: littermateDam.id,
  weightGrams: 950,
});

const careLogs: CareLog[] = [
  makeCareLog('log-1', bella.id, '2026-01-15', 400),
  makeCareLog('log-2', bella.id, '2026-02-01', 900),
  makeCareLog('log-3', thumper.id, '2026-01-17', 380),
  makeCareLog('log-4', thumper.id, '2026-02-03', 950),
  // A weigh-in that records no weight: it must not count as a series or crash the picker.
  makeCareLog('log-zero', juno.id, '2026-02-10', 0),
];

function makeBreeding(
  overrides: Partial<BreedingRecord> & Pick<BreedingRecord, 'id'>
): BreedingRecord {
  return {
    species: 'Rabbit',
    sireId: thumper.id,
    damId: bella.id,
    sireName: thumper.name,
    damName: bella.name,
    bredDateIso: '2026-03-05',
    expectedDueDateIso: '2026-04-05',
    actualBirthDateIso: '',
    projectedCoiPercent: 0,
    liveCount: 0,
    stillbornCount: 0,
    fosteredCount: 0,
    weanedCount: 0,
    offspringCreated: false,
    status: 'Bred',
    notes: '',
    createdAt: TS,
    updatedAt: TS,
    ...overrides,
  };
}

const springLitter = makeBreeding({
  id: 'br-spring',
  status: 'Weaned',
  actualBirthDateIso: '2026-04-02',
  liveCount: 7,
  stillbornCount: 1,
  weanedCount: 6,
});
const winterLitter = makeBreeding({
  id: 'br-winter',
  status: 'Weaned',
  bredDateIso: '2025-11-10',
  expectedDueDateIso: '2025-12-11',
  actualBirthDateIso: '2025-12-12',
  liveCount: 5,
  stillbornCount: 0,
  weanedCount: 4,
});

function makeProfile(): SpeciesProfile {
  return makeSpeciesProfile('Rabbit');
}

function makeActiveData(
  overrides: {
    animals?: Animal[];
    breedings?: BreedingRecord[];
    careLogs?: CareLog[];
  } = {}
): ActiveSpeciesData {
  const animals = overrides.animals ?? [bella, thumper, juno];
  return {
    speciesProfile: makeProfile(),
    animals,
    activeAnimals: animals.filter((animal) => animal.status !== 'Archived'),
    archivedAnimals: animals.filter((animal) => animal.status === 'Archived'),
    animalPhotos: [],
    photosByAnimalId: new Map(),
    primaryPhotoByAnimalId: new Map(),
    herdById: new Map(animals.map((animal) => [animal.id, animal])),
    conflictsByAnimalId: new Map(),
    conflictedAnimalCount: 0,
    activeConflictAnimalCount: 0,
    coiByAnimalId: new Map(),
    cages: [],
    breedings: overrides.breedings ?? [springLitter, winterLitter],
    tasks: [],
    careLogs: overrides.careLogs ?? careLogs,
    shows: [],
    feedBatches: [],
    feedAllocations: [],
    ledgerEntries: [],
    processingLogs: [],
    youthProjectBooks: [],
    clientContacts: [],
    waitlistEntries: [],
    animalReservations: [],
    woolHarvests: [],
    mileageLogs: [],
    journalEntries: [],
    judgeClubs: [],
    judgeAssignments: [],
    judgeExpenses: [],
    testingRecordCount: 0,
    nonTestingRecordCount: animals.length,
    totalRecordCount: animals.length,
  } as ActiveSpeciesData;
}

function renderLab(overrides: Partial<LabProps> = {}) {
  const onSaveTargetWeightCurve = vi.fn(
    async (_speciesId: string, _curve: unknown[]): Promise<boolean> => true
  );
  const onOpenBreedingOutcome = vi.fn();
  const onConsumePreselectedAnimalIds = vi.fn();
  const utils = render(
    <GrowthAndSurvivalLab
      activeData={makeActiveData()}
      onSaveTargetWeightCurve={onSaveTargetWeightCurve}
      onOpenBreedingOutcome={onOpenBreedingOutcome}
      onConsumePreselectedAnimalIds={onConsumePreselectedAnimalIds}
      {...overrides}
    />
  );
  return { ...utils, onSaveTargetWeightCurve, onOpenBreedingOutcome, onConsumePreselectedAnimalIds };
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('GrowthAndSurvivalLab residuals', () => {
  it('adds a candidate below the cap and drops the cap notice with it', () => {
    renderLab();
    expect(screen.getByText('Select Rabbits to Compare (2/8)')).toBeTruthy();

    const junoBox = screen.getByRole('checkbox', { name: /Juno/ }) as HTMLInputElement;
    expect(junoBox.checked).toBe(false);
    fireEvent.click(junoBox);

    expect(junoBox.checked).toBe(true);
    expect(screen.getByText('Select Rabbits to Compare (3/8)')).toBeTruthy();
    expect(screen.queryByText(/Compare up to 8 animals/)).toBeNull();
  });

  it('counts only weigh-ins that carry a weight', () => {
    renderLab();

    // Juno's log records 0 g, so the smart default still stops at the two weighing animals.
    expect(screen.getByText('Select Rabbits to Compare (2/8)')).toBeTruthy();
    const table = document.querySelector('table');
    expect(table).toBeTruthy();
    expect(within(table as HTMLElement).queryByText('Juno')).toBeNull();
    expect(within(table as HTMLElement).getByText('Bella')).toBeTruthy();
  });

  it('selects active juniors from the preset', () => {
    renderLab();
    fireEvent.click(screen.getByRole('button', { name: 'Clear Selection' }));
    expect(screen.getByText('Select Rabbits to Compare (0/8)')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Active Juniors' }));

    expect(screen.getByText('Select Rabbits to Compare (1/8)')).toBeTruthy();
    expect((screen.getByRole('checkbox', { name: /Juno/ }) as HTMLInputElement).checked).toBe(true);
  });

  it('selects the largest litter cohort from the preset', () => {
    renderLab({
      activeData: makeActiveData({
        animals: [bella, thumper, littermateDam, kitOne, kitTwo],
      }),
    });
    fireEvent.click(screen.getByRole('button', { name: 'Clear Selection' }));

    fireEvent.click(screen.getByRole('button', { name: 'Largest Litter Cohort' }));

    expect(screen.getByText('Select Rabbits to Compare (2/8)')).toBeTruthy();
    expect((screen.getByRole('checkbox', { name: /Kit One/ }) as HTMLInputElement).checked).toBe(
      true
    );
    expect((screen.getByRole('checkbox', { name: /Kit Two/ }) as HTMLInputElement).checked).toBe(
      true
    );
    expect((screen.getByRole('checkbox', { name: /Bella/ }) as HTMLInputElement).checked).toBe(
      false
    );
  });

  it('says what each quick selection preset and the sex filter pick (C19)', () => {
    renderLab();

    const help = screen.getByText(/Multi-Weighed: up to 6 animals/);
    expect(help.textContent).toContain(
      'Multi-Weighed: up to 6 animals with two or more weight logs.'
    );
    expect(help.textContent).toContain(
      'Active Juniors: up to 6 animals with Junior status that are not archived.'
    );
    expect(help.textContent).toContain(
      'Largest Litter Cohort: the biggest group with the same dam and birth date, up to 8.'
    );
    expect(help.textContent).toContain(
      'All Sexes shows every animal; choose Buck or Doe to narrow the list.'
    );
  });

  it('scrolls a preselected comparison into view', () => {
    const scrollIntoView = vi.fn();
    const original = Object.getOwnPropertyDescriptor(Element.prototype, 'scrollIntoView');
    Object.defineProperty(Element.prototype, 'scrollIntoView', {
      configurable: true,
      writable: true,
      value: scrollIntoView,
    });
    try {
      renderLab({ preselectedAnimalIds: [bella.id, thumper.id] });

      expect(scrollIntoView).toHaveBeenCalledTimes(1);
      expect(screen.getByText('Select Rabbits to Compare (2/8)')).toBeTruthy();
    } finally {
      if (original) {
        Object.defineProperty(Element.prototype, 'scrollIntoView', original);
      } else {
        Reflect.deleteProperty(Element.prototype, 'scrollIntoView');
      }
    }
  });

  it('hides the goal editor when the panel has no save callback', () => {
    // The guard in `handleSaveTargetCurve` cannot be reached from the UI: the button that opens the
    // editor is rendered only when the callback exists. That is the invariant worth pinning.
    renderLab({ onSaveTargetWeightCurve: undefined });

    expect(screen.queryByRole('button', { name: /Edit Goal Curve/ })).toBeNull();
    expect(screen.queryByRole('button', { name: /Save Goal Curve/ })).toBeNull();
  });

  it('explains an empty herd on the picker instead of blaming a filter', () => {
    renderLab({ activeData: makeActiveData({ animals: [], breedings: [], careLogs: [] }) });

    expect(
      screen.getByText('No rabbits in your herd yet. Add one in the Herd Registry to compare growth.')
    ).toBeTruthy();
  });

  it('says a cohort has no data points instead of drawing an empty overlay', () => {
    renderLab({ activeData: makeActiveData({ animals: [bella], careLogs: [] }) });

    const cohort = screen.getByLabelText(/Cohort Benchmark \(7-day mean\)/) as HTMLInputElement;
    expect(cohort.disabled).toBe(true);
    expect(cohort.checked).toBe(false);
    expect(
      screen.getByText(
        'No cohort data points yet — the cohort average needs at least one weight check for rabbits. Log a weight in Herd to see it.'
      )
    ).toBeTruthy();
  });

  it('returns to the growth tab from the survival tab', () => {
    renderLab();
    fireEvent.click(screen.getByRole('tab', { name: /Litter Survival & Parent Curves/ }));
    expect(screen.getByText('Live Birth Survival')).toBeTruthy();

    fireEvent.click(screen.getByRole('tab', { name: /Comparative Rate of Gain/ }));

    expect(
      screen.getByRole('tab', { name: /Comparative Rate of Gain/ }).getAttribute('aria-selected')
    ).toBe('true');
    expect(screen.queryByText('Live Birth Survival')).toBeNull();
  });

  it('switches the chart back to weight mode and inspects a point by click', () => {
    renderLab();
    fireEvent.click(screen.getByRole('button', { name: /Rate of Gain \(ADG\)/ }));
    expect(screen.getByRole('img', { name: 'Rabbit Rate of Gain ADG chart' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Weight at Age/ }));
    expect(
      screen.getByRole('img', { name: 'Rabbit Comparative Weight at Age chart' })
    ).toBeTruthy();

    const bellaPoints = screen.getAllByRole('button', { name: /^Bella at \d+ days/ });
    fireEvent.click(bellaPoints[bellaPoints.length - 1]);
    expect(screen.getByText(/Day \d+ ·/)).toBeTruthy();
    expect(screen.getByText(/Segment ADG:/)).toBeTruthy();
  });

  it('announces which chart and parent-role chip is on', () => {
    renderLab();
    const weightChip = screen.getByRole('button', { name: /Weight at Age/ });
    const adgChip = screen.getByRole('button', { name: /Rate of Gain \(ADG\)/ });

    expect(weightChip.getAttribute('aria-pressed')).toBe('true');
    expect(adgChip.getAttribute('aria-pressed')).toBe('false');

    fireEvent.click(adgChip);
    expect(adgChip.getAttribute('aria-pressed')).toBe('true');
    expect(weightChip.getAttribute('aria-pressed')).toBe('false');

    fireEvent.click(screen.getByRole('tab', { name: /Litter Survival & Parent Curves/ }));
    const damChip = screen.getByRole('button', { name: /Maternal \(Doe\) Performance/ });
    const sireChip = screen.getByRole('button', { name: /Sire \(Buck\) Performance/ });
    expect(damChip.getAttribute('aria-pressed')).toBe('true');
    expect(sireChip.getAttribute('aria-pressed')).toBe('false');

    fireEvent.click(sireChip);
    expect(sireChip.getAttribute('aria-pressed')).toBe('true');
    expect(damChip.getAttribute('aria-pressed')).toBe('false');
  });

  it('switches back to the maternal ranking and clears the open drilldown', () => {
    renderLab();
    fireEvent.click(screen.getByRole('tab', { name: /Litter Survival & Parent Curves/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Bella' }));
    expect(screen.getByText('Bella — Litter Milestones & Survival Breakdown')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Sire \(Buck\) Performance/ }));
    expect(screen.getByText('Thumper — Litter Milestones & Survival Breakdown')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Maternal \(Doe\) Performance/ }));
    expect(screen.getByText('Bella — Litter Milestones & Survival Breakdown')).toBeTruthy();
    expect(screen.getByText('Live Birth Survival')).toBeTruthy();
  });

  it('reads the weaning survival point of a season by mouse and keyboard', () => {
    renderLab();
    fireEvent.click(screen.getByRole('tab', { name: /Litter Survival & Parent Curves/ }));

    const weaningPoint = screen.getAllByRole('button', { name: /weaning survival rate/ })[0];
    fireEvent.mouseEnter(weaningPoint);
    expect(screen.getAllByText(/Wean: /).length).toBeGreaterThan(0);

    const livePoint = screen.getAllByRole('button', { name: /live birth rate/ })[0];
    fireEvent.focus(livePoint);
    fireEvent.keyDown(livePoint, { key: 'Enter' });
    expect(screen.getAllByText(/Live: /).length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole('button', { name: 'Clear season readout' }));
    expect(screen.queryByText(/Wean: /)).toBeNull();
  });

  it('writes a changed checkpoint back into the draft', () => {
    renderLab();
    fireEvent.click(screen.getByRole('button', { name: /Edit Goal Curve/ }));

    const age = screen.getByLabelText('Goal checkpoint 2 age in days') as HTMLInputElement;
    fireEvent.change(age, { target: { value: '45' } });
    expect(age.value).toBe('45');

    const weight = screen.getByLabelText(/Goal checkpoint 2 weight in/) as HTMLInputElement;
    fireEvent.change(weight, { target: { value: '1.5' } });
    expect(weight.value).toBe('1.5');

    const label = screen.getByLabelText('Goal checkpoint 2 label') as HTMLInputElement;
    fireEvent.change(label, { target: { value: 'Six Week' } });
    expect(label.value).toBe('Six Week');
  });
});
