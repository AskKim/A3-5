// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Growth & survival lab, depth. This panel is the only place a breeder can
 * compare rate of gain across animals, edit the species goal curve and read
 * dam/sire litter survival, yet nothing executed it. The suite mounts it with a
 * real snapshot slice and drives both tabs: selection presets and filters, both
 * chart modes, point inspection, the goal-curve editor save/cancel result, the
 * seasonal filter and readout, and the parent ranking drilldown.
 */

import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { useState, type ComponentProps } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { GrowthAndSurvivalLab } from '../GrowthAndSurvivalLab';
import { addDaysIso, todayDateIso } from '../../domain/models';
import type { ActiveSpeciesData } from '../../hooks/workspaceStore/storeFacades';
import type {
  Animal,
  BreedingRecord,
  CareLog,
  SpeciesProfile,
  TargetWeightPoint,
} from '../../domain/models';
import { makeAnimal, makeSpeciesProfile } from '../../domain/__tests__/testFixtures';

type LabProps = ComponentProps<typeof GrowthAndSurvivalLab>;

const TS = '2026-01-15T12:00:00.000Z';

function makeCareLog(
  id: string,
  animalId: string,
  dateIso: string,
  weightGrams: number,
  title = 'Weight Check'
): CareLog {
  return {
    id,
    species: 'Rabbit',
    animalId,
    dateIso,
    type: 'Weight Check',
    title,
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
const pepper = makeAnimal('a-pepper', {
  name: 'Pepper',
  birthDateIso: '',
  weightGrams: 2500,
});
const sage = makeAnimal('a-sage', {
  name: 'Sage',
  birthDateIso: '2026-01-05',
  weightGrams: 0,
});
const archived = makeAnimal('a-arch', {
  name: 'Old Doe',
  sex: 'Female',
  status: 'Archived',
  birthDateIso: '2024-01-01',
  weightGrams: 4200,
});

const careLogs: CareLog[] = [
  makeCareLog('log-1', bella.id, '2026-01-15', 400),
  makeCareLog('log-2', bella.id, '2026-02-01', 900),
  makeCareLog('log-3', bella.id, '2026-02-12', 1400),
  makeCareLog('log-4', thumper.id, '2026-01-17', 380),
  makeCareLog('log-5', thumper.id, '2026-02-03', 950),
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
  litterWeightMilestones: [
    { id: 'lm-3w', ageDays: 21, totalWeightGrams: 3500, avgWeightGrams: 500, label: '3-Week' },
    { id: 'lm-8w', ageDays: 56, totalWeightGrams: 12600, avgWeightGrams: 1800, label: '8-Week' },
  ],
});
const winterLitter = makeBreeding({
  id: 'br-winter',
  status: 'Born',
  bredDateIso: '2025-11-10',
  expectedDueDateIso: '2025-12-11',
  actualBirthDateIso: '2025-12-12',
  liveCount: 1,
  stillbornCount: 0,
});
const missedPairing = makeBreeding({
  id: 'br-missed',
  status: 'Missed',
  expectedDueDateIso: '2026-07-01',
});

function makeProfile(targetCurve?: TargetWeightPoint[]): SpeciesProfile {
  return {
    ...makeSpeciesProfile('Rabbit'),
    ...(targetCurve ? { targetWeightCurve: targetCurve } : {}),
  };
}

function makeActiveData(
  overrides: {
    animals?: Animal[];
    breedings?: BreedingRecord[];
    careLogs?: CareLog[];
    speciesProfile?: SpeciesProfile;
  } = {}
): ActiveSpeciesData {
  const animals = overrides.animals ?? [bella, thumper, pepper, sage, archived];
  return {
    speciesProfile: overrides.speciesProfile ?? makeProfile(),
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
    breedings: overrides.breedings ?? [springLitter, winterLitter, missedPairing],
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
    async (_speciesId: string, _curve: TargetWeightPoint[]): Promise<boolean> => true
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

describe('GrowthAndSurvivalLab growth tab', () => {
  it('defaults to the most-weighed animals and renders the comparative chart and table', () => {
    renderLab();

    expect(
      screen.getByRole('heading', { name: 'Rabbit Rate of Gain & Litter Survival Analytics' })
    ).toBeTruthy();
    expect(screen.getByText('Select Rabbits to Compare (2/8)')).toBeTruthy();
    expect(screen.getByRole('tab', { name: /Comparative Rate of Gain/ }).getAttribute('aria-selected')).toBe(
      'true'
    );

    const chart = screen.getByRole('img', { name: 'Rabbit Comparative Weight at Age chart' });
    expect(chart).toBeTruthy();
    const table = screen.getByRole('table', { name: 'Comparative average daily gain summary' });
    expect(table).toBeTruthy();
    expect(within(table as HTMLElement).getByText('Bella')).toBeTruthy();
    expect(within(table as HTMLElement).getByText('Thumper')).toBeTruthy();
    expect(within(table as HTMLElement).getByText('Overall ADG')).toBeTruthy();

    // Every column is present and reachable: the region scrolls instead of hiding a column, and a
    // gain cell shows one unit with the exact conversion kept in its title.
    const headers = within(table as HTMLElement)
      .getAllByRole('columnheader')
      .map((cell) => (cell.textContent ?? '').trim());
    expect(headers).toEqual(['Animal', 'Start', 'Latest', 'Overall ADG', 'Peak Segment', 'vs. Goal']);
    expect((table as HTMLElement).parentElement?.className).toContain('overflow-x-auto');
    const bellaRow = within(table as HTMLElement).getByText('Bella').closest('tr') as HTMLElement;
    for (const index of [3, 4]) {
      const gainCell = bellaRow.querySelectorAll('td')[index];
      expect(((gainCell.textContent ?? '').match(/\/d/g) ?? []).length).toBeLessThanOrEqual(1);
      expect(gainCell.getAttribute('title')).toBeTruthy();
    }
  });

  it('stacks the same five measures into one card per animal on a phone', () => {
    renderLab();

    const cards = screen.getByRole('list', {
      name: 'Comparative average daily gain per animal',
    });
    expect(within(cards).getAllByRole('listitem')).toHaveLength(2);
    const bellaCard = within(cards).getByText('Bella').closest('li') as HTMLElement;

    // The card carries the table's own header text as a visible label, one per measure.
    expect(Array.from(bellaCard.querySelectorAll('dt')).map((dt) => dt.textContent)).toEqual([
      'Start',
      'Latest',
      'Overall ADG',
      'Peak Segment',
      'vs. Goal',
    ]);
    expect(bellaCard.querySelectorAll('dd')).toHaveLength(5);
    expect(bellaCard.textContent ?? '').toContain('Bella');

    // Cards for the phone, table for `sm` and up (and for print): the two never show together.
    expect(cards.className).toContain('sm:hidden');
    expect(cards.className).toContain('print:hidden');
    const table = screen.getByRole('table', { name: 'Comparative average daily gain summary' });
    const region = table.parentElement as HTMLElement;
    expect(region.className).toContain('hidden');
    expect(region.className).toContain('print:block');
    expect(region.className).toContain('overflow-x-auto');
  });

  it('filters and sorts the phone cards and the desktop table from one control row', () => {
    renderLab();

    const cards = screen.getByRole('list', { name: 'Comparative average daily gain per animal' });
    const table = screen.getByRole('table', { name: 'Comparative average daily gain summary' });
    const rowsOf = (element: HTMLElement) =>
      element.querySelectorAll('li, tbody tr').length;
    const firstOf = (element: HTMLElement) =>
      (element.querySelector('li') ?? element.querySelector('tbody tr'))?.textContent ?? '';

    // One filter for both forms: typing in it narrows the cards and the table together.
    const filter = screen.getByLabelText('Filter animals by name, tattoo or breed');
    fireEvent.change(filter, { target: { value: 'thump' } });
    expect(rowsOf(cards)).toBe(1);
    expect(rowsOf(table)).toBe(1);
    expect(screen.getByRole('status').textContent).toContain('1 of 2');
    fireEvent.change(filter, { target: { value: 'zzz' } });
    expect(
      screen.getByText('No animal matches this filter. Clear the filter to show every animal.')
    ).toBeTruthy();

    // The filter survives a sort change, and both forms show the same order after every sort.
    fireEvent.change(filter, { target: { value: '' } });
    const sort = screen.getByLabelText('Sort animals');
    const names = ['Bella', 'Thumper'];
    const orderOf = (element: HTMLElement) =>
      [...element.querySelectorAll('li, tbody tr')].map((row) =>
        names.find((name) => (row.textContent ?? '').includes(name)) ?? '?'
      );
    fireEvent.change(sort, { target: { value: 'adg-desc' } });
    expect(orderOf(cards)).toEqual(orderOf(table));
    fireEvent.change(sort, { target: { value: 'name' } });
    expect(firstOf(cards)).toContain('Bella');
    expect(firstOf(table)).toContain('Bella');
    expect(orderOf(cards)).toEqual(orderOf(table));
    fireEvent.change(filter, { target: { value: 'bella' } });
    fireEvent.change(sort, { target: { value: 'goal-desc' } });
    expect(rowsOf(cards)).toBe(1);
    expect(firstOf(table)).toContain('Bella');
  });

  it('opens on growing stock, not a once-weighed senior', () => {
    const today = todayDateIso();
    const juniors = [1, 2, 3, 4].map((n) =>
      makeAnimal(`junior-${n}`, {
        name: `Junior ${n}`,
        birthDateIso: addDaysIso(today, -60 - n),
        weightGrams: 0,
      })
    );
    const senior = makeAnimal('senior-1', {
      name: 'Senior Doe',
      birthDateIso: addDaysIso(today, -540),
      weightGrams: 0,
    });
    const tierLogs: CareLog[] = [
      ...juniors.map((animal, index) =>
        makeCareLog(`junior-log-${index}`, animal.id, addDaysIso(today, -10 - index), 1200)
      ),
      makeCareLog('senior-log', senior.id, addDaysIso(today, -400), 4200),
    ];

    renderLab({
      activeData: makeActiveData({ animals: [...juniors, senior], careLogs: tierLogs }),
    });

    expect(screen.getByText('Select Rabbits to Compare (4/8)')).toBeTruthy();
    expect(
      (screen.getByRole('checkbox', { name: /Junior 1/ }) as HTMLInputElement).checked
    ).toBe(true);
    expect(
      (screen.getByRole('checkbox', { name: /Senior Doe/ }) as HTMLInputElement).checked
    ).toBe(false);
  });

  it('does not pad the opening pick with an old once-weighed animal', () => {
    // The sample herd's shape: a junior carrying only the weight on its card, a junior with one
    // weigh-in, and a much older doe with a single weigh-in. The old doe must not take the fourth
    // slot, because her age alone would end the X axis at 416 days.
    const today = todayDateIso();
    const weightOnlyJunior = makeAnimal('weight-only-junior', {
      name: 'Weight Only Kit',
      birthDateIso: addDaysIso(today, -80),
      weightGrams: 1800,
    });
    const loggedJunior = makeAnimal('logged-junior', {
      name: 'Logged Kit',
      birthDateIso: addDaysIso(today, -70),
      weightGrams: 0,
    });
    const oldDoe = makeAnimal('old-doe', {
      name: 'Old Doe',
      birthDateIso: addDaysIso(today, -416),
      weightGrams: 0,
    });

    renderLab({
      activeData: makeActiveData({
        animals: [weightOnlyJunior, loggedJunior, oldDoe],
        careLogs: [
          makeCareLog('logged-junior-log', loggedJunior.id, addDaysIso(today, -12), 1400),
          makeCareLog('old-doe-log', oldDoe.id, addDaysIso(today, -300), 4400),
        ],
      }),
    });

    expect(screen.getByText('Select Rabbits to Compare (2/8)')).toBeTruthy();
    expect(
      (screen.getByRole('checkbox', { name: /Weight Only Kit/ }) as HTMLInputElement).checked
    ).toBe(true);
    expect((screen.getByRole('checkbox', { name: /Old Doe/ }) as HTMLInputElement).checked).toBe(
      false
    );
  });

  it('starts with an empty goal curve and an empty cohort unchecked', () => {
    renderLab({
      activeData: makeActiveData({
        animals: [bella, thumper],
        careLogs: [],
        speciesProfile: makeProfile([]),
      }),
    });

    expect(
      (screen.getByRole('checkbox', { name: /Cohort Benchmark/ }) as HTMLInputElement).checked
    ).toBe(false);
    const goalCurve = screen.getByRole('checkbox', {
      name: /Rabbit Target \/ Goal Curve/,
    }) as HTMLInputElement;
    expect(goalCurve.checked).toBe(false);
    // A curve with no points is off and cannot be switched on: the control says so and says why.
    expect(goalCurve.disabled).toBe(true);
    expect(screen.getByText(/Target \/ Goal Curve \(0 pts, off\)/)).toBeTruthy();
    expect(screen.getByText(/No goal points yet, so no goal curve is drawn/)).toBeTruthy();
  });

  it('turns the goal curve on by itself once the first point is saved', async () => {
    function LabWithCurve() {
      const [curve, setCurve] = useState<TargetWeightPoint[]>([]);
      return (
        <GrowthAndSurvivalLab
          activeData={makeActiveData({
            speciesProfile: makeProfile(curve.length > 0 ? curve : undefined),
          })}
          onSaveTargetWeightCurve={async (_speciesId, points) => {
            setCurve(points);
            return true;
          }}
          onOpenBreedingOutcome={vi.fn()}
          onConsumePreselectedAnimalIds={vi.fn()}
        />
      );
    }
    render(<LabWithCurve />);

    const goalCurve = () =>
      screen.getByRole('checkbox', { name: /Rabbit Target \/ Goal Curve/ }) as HTMLInputElement;
    expect(goalCurve().disabled).toBe(true);

    fireEvent.click(screen.getByRole('button', { name: /Edit Goal Curve/ }));
    fireEvent.change(screen.getByLabelText('Goal checkpoint 1 age in days'), {
      target: { value: '21' },
    });
    fireEvent.change(screen.getByLabelText(/Goal checkpoint 1 weight in/), {
      target: { value: '2' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Save Goal Curve/ }));

    await waitFor(() => expect(goalCurve().disabled).toBe(false));
    expect(goalCurve().checked).toBe(true);
    expect(screen.queryByText(/No goal points yet/)).toBeNull();
  });

  it('shows the ADG dash for a single-weigh animal in the muted tone', () => {
    const today = todayDateIso();
    const solo = makeAnimal('solo-1', {
      name: 'Solo Kit',
      birthDateIso: addDaysIso(today, -40),
      weightGrams: 0,
    });

    renderLab({
      activeData: makeActiveData({
        animals: [solo],
        careLogs: [makeCareLog('solo-log', solo.id, addDaysIso(today, -5), 900)],
      }),
    });

    const table = screen.getByRole('table', { name: 'Comparative average daily gain summary' });
    const row = within(table).getByText('Solo Kit').closest('tr') as HTMLElement;
    const adgCell = row.querySelectorAll('td')[3];
    expect(adgCell.textContent).toBe('—');
    expect(adgCell.className).toContain('text-[var(--workspace-muted)]');
    expect(adgCell.className).not.toContain('text-[var(--workspace-sage)]');
    expect(adgCell.className).not.toContain('font-semibold');
  });

  it('switches to ADG mode, inspects a point and clears the readout', () => {
    renderLab();

    fireEvent.click(screen.getByRole('button', { name: /Rate of Gain \(ADG\)/ }));
    expect(screen.getByRole('img', { name: 'Rabbit Rate of Gain ADG chart' })).toBeTruthy();

    const point = screen.getAllByRole('button', { name: /^Bella at 31 days/ })[0];
    fireEvent.focus(point);
    expect(screen.getByText(/Day 31 ·/)).toBeTruthy();
    expect(screen.getByText(/Segment ADG:/)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Clear chart point inspection' }));
    expect(screen.queryByText(/Day 31 ·/)).toBeNull();
    expect(screen.getByText(/Hover, tap, or focus any plotted point/)).toBeTruthy();
  });

  it('filters candidates by search, sex and archived status', () => {
    renderLab();
    const search = screen.getByRole('searchbox', { name: 'Search Rabbits for growth chart' });

    fireEvent.change(search, { target: { value: 'thump' } });
    expect(screen.getAllByText('Thumper').length).toBeGreaterThan(0);
    expect(screen.queryByText('Old Doe')).toBeNull();

    fireEvent.change(search, { target: { value: 'zzz' } });
    expect(document.body.textContent).toMatch(/No rabbit records match this filter/);

    fireEvent.change(search, { target: { value: '' } });
    fireEvent.change(screen.getByRole('combobox', { name: 'Filter comparison candidates by sex' }), {
      target: { value: 'Male' },
    });
    expect(screen.queryByText('Old Doe')).toBeNull();
    fireEvent.change(screen.getByRole('combobox', { name: 'Filter comparison candidates by sex' }), {
      target: { value: 'Female' },
    });
    expect(screen.queryByText('Old Doe')).toBeNull();
    fireEvent.click(screen.getByRole('checkbox', { name: /Include Archived/ }));
    expect(screen.getByText('Old Doe')).toBeTruthy();
  });

  it('applies the multi-weighed, junior, litter and clear presets', () => {
    renderLab();

    fireEvent.click(screen.getByRole('button', { name: 'Multi-Weighed' }));
    expect(screen.getByText('Select Rabbits to Compare (2/8)')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Clear Selection' }));
    expect(screen.getByText('Select Rabbits to Compare (0/8)')).toBeTruthy();
    expect(screen.queryByText('Overall ADG')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Largest Litter Cohort' }));
    expect(screen.getByText('Select Rabbits to Compare (0/8)')).toBeTruthy();
  });

  it('reports a selected animal with no birth date and one with no weigh-ins', () => {
    renderLab({ preselectedAnimalIds: [pepper.id, sage.id] });

    expect(screen.getByText(/Missing Birth Date:/)).toBeTruthy();
    expect(screen.getAllByText(/Pepper/).length).toBeGreaterThan(0);
    expect(screen.getByText(/No Weight Recorded:/)).toBeTruthy();
    expect(screen.getAllByText(/Sage/).length).toBeGreaterThan(0);
  });

  it('consumes a preselected comparison and ignores ids that are not in the species', () => {
    const onConsume = vi.fn();
    renderLab({
      preselectedAnimalIds: [bella.id, 'not-a-real-animal'],
      onConsumePreselectedAnimalIds: onConsume,
    });
    expect(screen.getByText('Select Rabbits to Compare (1/8)')).toBeTruthy();
    expect(onConsume).toHaveBeenCalled();
  });

  it('edits, adds and removes goal checkpoints and saves the parsed curve', async () => {
    const { onSaveTargetWeightCurve } = renderLab();

    fireEvent.click(screen.getByRole('button', { name: /Edit Goal Curve/ }));
    expect(screen.getByLabelText('Goal checkpoint 1 age in days')).toBeTruthy();
    expect(screen.getByLabelText('Goal checkpoint 2 age in days')).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Goal checkpoint 1 age in days'), {
      target: { value: '21' },
    });
    fireEvent.change(screen.getByLabelText(/Goal checkpoint 1 weight in/), {
      target: { value: '2' },
    });
    fireEvent.change(screen.getByLabelText('Goal checkpoint 1 label'), {
      target: { value: '  Three Week Goal ' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Remove checkpoint 3/ }));
    fireEvent.click(screen.getByRole('button', { name: /Add Age Point/ }));
    expect(screen.getByLabelText('Goal checkpoint 3 age in days')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Remove checkpoint 3/ }));

    fireEvent.click(screen.getByRole('button', { name: /Save Goal Curve/ }));
    await waitFor(() => expect(onSaveTargetWeightCurve).toHaveBeenCalledTimes(1));
    const [speciesId, points] = onSaveTargetWeightCurve.mock.calls[0];
    expect(speciesId).toBe('species-rabbit');
    expect(points).toHaveLength(1);
    expect(points[0].ageDays).toBe(21);
    expect(points[0].label).toBe('Three Week Goal');
    expect(points[0].weightGrams).toBeGreaterThan(0);
    await waitFor(() => expect(screen.queryByLabelText('Goal checkpoint 1 age in days')).toBeNull());
  });

  it('keeps the goal editor open when the save is refused', async () => {
    const onSaveTargetWeightCurve = vi.fn(
      async (_speciesId: string, _curve: TargetWeightPoint[]): Promise<boolean> => false
    );
    renderLab({ onSaveTargetWeightCurve });

    fireEvent.click(screen.getByRole('button', { name: /Edit Goal Curve/ }));
    fireEvent.change(screen.getByLabelText('Goal checkpoint 1 age in days'), {
      target: { value: '21' },
    });
    fireEvent.change(screen.getByLabelText(/Goal checkpoint 1 weight in/), {
      target: { value: '1' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Save Goal Curve/ }));

    await waitFor(() => expect(onSaveTargetWeightCurve).toHaveBeenCalledTimes(1));
    expect(screen.getByLabelText('Goal checkpoint 1 age in days')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Close Editor/ }));
    expect(screen.queryByLabelText('Goal checkpoint 1 age in days')).toBeNull();
  });

  it('prefills the editor from an existing target curve and toggles the overlays', () => {
    renderLab({
      activeData: makeActiveData({
        speciesProfile: makeProfile([
          { ageDays: 14, weightGrams: 450 },
          { ageDays: 42, weightGrams: 1500 },
        ]),
      }),
    });

    expect(screen.getByRole('checkbox', { name: /Cohort Benchmark/ })).toBeTruthy();
    expect(screen.getByText('Rabbit Target / Goal Curve (2 pts)')).toBeTruthy();
    expect(screen.getByText('Workspace Cohort Avg')).toBeTruthy();
    expect(screen.getByText('Target Curve')).toBeTruthy();

    fireEvent.click(screen.getByRole('checkbox', { name: /Cohort Benchmark/ }));
    expect(screen.queryByText('Workspace Cohort Avg')).toBeNull();
    fireEvent.click(screen.getByRole('checkbox', { name: /Rabbit Target \/ Goal Curve/ }));
    expect(screen.queryByText('Target Curve')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /Edit Goal Curve/ }));
    expect((screen.getByLabelText('Goal checkpoint 1 age in days') as HTMLInputElement).value).toBe(
      '14'
    );
    expect((screen.getByLabelText('Goal checkpoint 2 age in days') as HTMLInputElement).value).toBe(
      '42'
    );
  });

  it('refuses to save a goal curve with no weighted checkpoint and keeps the editor open', async () => {
    const { onSaveTargetWeightCurve } = renderLab();

    fireEvent.click(screen.getByRole('button', { name: /Edit Goal Curve/ }));
    fireEvent.click(screen.getByRole('button', { name: /Save Goal Curve/ }));

    expect(await screen.findByText(/Add at least one goal point with a weight above zero/)).toBeTruthy();
    expect(onSaveTargetWeightCurve).not.toHaveBeenCalled();
    expect(screen.getByLabelText('Goal checkpoint 1 age in days')).toBeTruthy();
  });

  it('keeps the current selection and explains a preset with no matches', () => {
    renderLab();

    fireEvent.click(screen.getByRole('button', { name: 'Multi-Weighed' }));
    expect(screen.getByText('Select Rabbits to Compare (2/8)')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Active Juniors' }));
    expect(screen.getByText('Select Rabbits to Compare (2/8)')).toBeTruthy();
    expect(screen.getByText('No active junior rabbits match this preset.')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Clear Selection' }));
    fireEvent.click(screen.getByRole('button', { name: 'Largest Litter Cohort' }));
    expect(screen.getByText('No rabbit group shares a dam and birth date yet.')).toBeTruthy();
  });

  it('names the goal-curve control in the empty chart without a left/right direction', () => {
    renderLab({
      activeData: makeActiveData({
        animals: [bella],
        careLogs: [],
        speciesProfile: makeProfile([]),
      }),
    });

    expect(
      screen.getByText(/or define a Target Goal Curve with Edit Goal Curve/)
    ).toBeTruthy();
    expect(document.body.textContent).not.toContain('on the left');
  });

  it('tells the keeper how to clear an empty picker filter', () => {
    renderLab();

    fireEvent.change(screen.getByRole('searchbox', { name: 'Search Rabbits for growth chart' }), {
      target: { value: 'zzz' },
    });

    expect(
      screen.getByText(
        /No rabbit records match this filter\. Clear the search or choose All Sexes to see every rabbit\./
      )
    ).toBeTruthy();
  });

  it('keeps Growth and Survival controls at a 44 px minimum target', () => {
    renderLab();

    const minHeight = (el: HTMLElement) => {
      expect(el.className, el.getAttribute('aria-label') || el.textContent || '').toContain(
        'min-h-[44px]'
      );
    };
    const growthControls: HTMLElement[] = [
      screen.getByRole('tab', { name: /Comparative Rate of Gain/ }),
      screen.getByRole('tab', { name: /Litter Survival & Parent Curves/ }),
      screen.getByRole('button', { name: 'Clear Selection' }),
      screen.getByRole('button', { name: 'Multi-Weighed' }),
      screen.getByRole('searchbox', { name: 'Search Rabbits for growth chart' }),
      screen.getByRole('combobox', { name: 'Filter comparison candidates by sex' }),
      screen.getByRole('button', { name: /Edit Goal Curve/ }),
      screen.getByRole('button', { name: /Weight at Age/ }),
      screen.getByRole('button', { name: 'Rate of Gain (ADG)' }),
      screen.getByLabelText('Filter animals by name, tattoo or breed'),
      screen.getByLabelText('Sort animals'),
    ];
    growthControls.forEach(minHeight);
    for (const label of [
      screen.getByText('Include Archived / Sold / Past Stock').closest('label'),
      screen.getByText(/Cohort Benchmark/).closest('label'),
      screen.getByText(/Rabbit Target \/ Goal Curve/).closest('label'),
    ]) {
      expect(label?.className, label?.textContent || '').toContain('min-h-[44px]!');
    }

    fireEvent.click(screen.getByRole('button', { name: /Edit Goal Curve/ }));
    const editorControls: HTMLElement[] = [
      screen.getByLabelText('Goal checkpoint 1 age in days'),
      screen.getByLabelText('Goal checkpoint 1 label'),
      screen.getByRole('button', { name: 'Remove checkpoint 1' }),
      screen.getByRole('button', { name: /Add Age Point/ }),
      screen.getByRole('button', { name: /Save Goal Curve/ }),
    ];
    editorControls.forEach(minHeight);
    fireEvent.click(screen.getByRole('button', { name: /Close Editor/ }));

    const point = screen.getAllByRole('button', { name: /^Bella at 31 days/ })[0];
    fireEvent.focus(point);
    minHeight(screen.getByRole('button', { name: 'Clear chart point inspection' }));

    fireEvent.click(screen.getByRole('tab', { name: /Litter Survival & Parent Curves/ }));
    const survivalControls: HTMLElement[] = [
      screen.getByRole('button', { name: /Maternal \(Doe\) Performance/ }),
      screen.getByRole('button', { name: /Sire \(Buck\) Performance/ }),
      screen.getByLabelText('Season:'),
      screen.getByRole('button', { name: 'Bella' }),
      screen.getAllByRole('button', { name: 'Log / Edit Litter Weights' })[0],
    ];
    survivalControls.forEach(minHeight);
  });

  it('calls the cohort overlay the workspace cohort, matching the screen intro', () => {
    renderLab({
      activeData: makeActiveData({
        speciesProfile: makeProfile([{ ageDays: 14, weightGrams: 450 }]),
      }),
    });

    expect(screen.getByText('Workspace Cohort Avg')).toBeTruthy();
    expect(screen.queryByText('Farm Cohort Avg')).toBeNull();
  });
});

describe('GrowthAndSurvivalLab survival tab', () => {
  it('shows the litter KPIs and the seasonal curve readout', () => {
    renderLab();
    fireEvent.click(screen.getByRole('tab', { name: /Litter Survival & Parent Curves/ }));

    expect(screen.getByText('Litters / Missed Pairings')).toBeTruthy();
    expect(screen.getByText('Live Birth Survival')).toBeTruthy();
    expect(screen.getByText('Mean 3w · 6w · 8w Avg')).toBeTruthy();
    expect(screen.getAllByText(/missed/).length).toBeGreaterThan(0);

    expect(screen.getByRole('img', { name: 'Rabbit seasonal litter survival curves' })).toBeTruthy();
    const springPoint = screen.getByRole('button', { name: 'Spring 2026 live birth rate 87.5%' });
    fireEvent.click(springPoint);
    expect(screen.getByText('Live: 87.5%')).toBeTruthy();
    expect(screen.getByText('Wean: 85.7%')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Clear season readout' }));
    expect(screen.queryByText('Live: 87.5%')).toBeNull();
  });

  it('filters the survival metrics by season and resets the filter', () => {
    renderLab();
    fireEvent.click(screen.getByRole('tab', { name: /Litter Survival & Parent Curves/ }));

    const seasonSelect = screen.getByLabelText('Season:');
    expect(within(seasonSelect).getAllByRole('option').length).toBe(4);
    expect(screen.getByRole('option', { name: /Spring 2026 \(1 litter\)/ })).toBeTruthy();

    fireEvent.change(seasonSelect, { target: { value: 'Winter 2025' } });
    expect(screen.getByRole('button', { name: 'Reset season filter' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Reset season filter' }));
    expect(screen.queryByRole('button', { name: 'Reset season filter' })).toBeNull();
    expect((seasonSelect as HTMLSelectElement).value).toBe('all');
  });

  it('ranks dams, expands a drilldown and opens the litter outcome editor', () => {
    const { onOpenBreedingOutcome } = renderLab();
    fireEvent.click(screen.getByRole('tab', { name: /Litter Survival & Parent Curves/ }));

    expect(screen.getByRole('button', { name: 'Bella' })).toBeTruthy();
    expect(screen.getByText('Bella — Litter Milestones & Survival Breakdown')).toBeTruthy();
    expect(screen.getByText(/21d avg/)).toBeTruthy();
    expect(screen.getByText(/No weigh milestones/)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Bella' }));
    const outcomeButtons = screen.getAllByRole('button', { name: 'Log / Edit Litter Weights' });
    expect(outcomeButtons.length).toBeGreaterThan(0);
    fireEvent.click(outcomeButtons[0]);
    expect(onOpenBreedingOutcome).toHaveBeenCalledTimes(1);
    expect(onOpenBreedingOutcome.mock.calls[0][0].id).toBe('br-spring');
  });

  it('switches to the sire ranking and explains an empty pairing history', () => {
    renderLab({ activeData: makeActiveData({ breedings: [] }) });
    fireEvent.click(screen.getByRole('tab', { name: /Litter Survival & Parent Curves/ }));

    expect(screen.getByText(/No settled rabbit litters recorded yet for does/)).toBeTruthy();
    expect(
      screen.getByText(
        'Log litter birth/weaning outcomes in the Breeding Record to chart seasonal survival trends.'
      )
    ).toBeTruthy();
    expect(screen.getByText(/past Planned in the Breeding Record/)).toBeTruthy();
    expect(document.body.textContent).not.toContain('Breeding Ledger below');

    fireEvent.click(screen.getByRole('button', { name: /Sire \(Buck\) Performance/ }));
    expect(screen.getByText(/No settled rabbit litters recorded yet for bucks/)).toBeTruthy();
    expect(screen.getAllByText('—').length).toBeGreaterThan(0);
  });

  it('inspects a chart point by keyboard and pointer', () => {
    renderLab();

    const point = screen.getAllByRole('button', { name: /^Bella at 31 days/ })[0];
    fireEvent.keyDown(point, { key: 'Enter' });
    expect(screen.getByText(/Day 31 ·/)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Clear chart point inspection' }));
    expect(screen.queryByText(/Day 31 ·/)).toBeNull();

    const thumperPoint = screen.getAllByRole('button', { name: /^Thumper at / })[0];
    const thumperDays = /^Thumper at (\d+) days/.exec(
      thumperPoint.getAttribute('aria-label') || ''
    )?.[1];
    fireEvent.mouseEnter(thumperPoint);
    expect(screen.getByText(new RegExp(`Day ${thumperDays} ·`))).toBeTruthy();
  });

  it('lays 44 px touch targets over the drawn points without resizing the dots', () => {
    const { container } = renderLab();

    const growthPoint = screen.getAllByRole('button', { name: /^Bella at 31 days/ })[0];
    expect(growthPoint.className).toContain('min-h-[44px]');
    expect(growthPoint.className).toContain('min-w-[44px]');
    const growthDots = container.querySelectorAll(
      'svg[aria-label="Rabbit Comparative Weight at Age chart"] circle'
    );
    expect(growthDots.length).toBeGreaterThan(0);
    expect(Array.from(growthDots).every((dot) => dot.getAttribute('aria-hidden') === 'true')).toBe(
      true
    );
    expect(Array.from(growthDots).some((dot) => dot.getAttribute('r') === '4.2')).toBe(true);

    fireEvent.click(screen.getByRole('tab', { name: /Litter Survival & Parent Curves/ }));
    const seasonPoint = screen.getByRole('button', { name: 'Spring 2026 live birth rate 87.5%' });
    expect(seasonPoint.className).toContain('min-h-[44px]');
    expect(seasonPoint.className).toContain('min-w-[44px]');
    const seasonDots = container.querySelectorAll(
      'svg[aria-label="Rabbit seasonal litter survival curves"] circle'
    );
    expect(seasonDots.length).toBeGreaterThan(0);
    expect(Array.from(seasonDots).every((dot) => dot.getAttribute('aria-hidden') === 'true')).toBe(
      true
    );
    expect(Array.from(seasonDots).every((dot) => dot.getAttribute('r') === '4.5')).toBe(true);
  });

  it('tells phone readers to swipe the survival ranking table sideways', () => {
    renderLab();
    fireEvent.click(screen.getByRole('tab', { name: /Litter Survival & Parent Curves/ }));

    const hint = screen.getByText('Swipe the table sideways to see every column.');
    expect(hint.className).toContain('md:hidden');
  });

  it('switches the ranking drilldown to a second dam', () => {
    const secondDam = makeAnimal('a-sage-dam', {
      name: 'Sage Dam',
      sex: 'Female',
      birthDateIso: '2025-12-01',
    });
    const sageLitter = makeBreeding({
      id: 'br-sage',
      damId: secondDam.id,
      damName: secondDam.name,
      status: 'Weaned',
      actualBirthDateIso: '2026-05-02',
      liveCount: 4,
      stillbornCount: 0,
      weanedCount: 4,
    });
    renderLab({
      activeData: makeActiveData({
        animals: [bella, thumper, secondDam],
        breedings: [springLitter, sageLitter],
      }),
    });
    fireEvent.click(screen.getByRole('tab', { name: /Litter Survival & Parent Curves/ }));

    fireEvent.click(screen.getByRole('button', { name: 'Bella' }));
    expect(screen.getByText('Bella — Litter Milestones & Survival Breakdown')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Sage Dam' }));
    expect(screen.getByText('Sage Dam — Litter Milestones & Survival Breakdown')).toBeTruthy();
  });

  it('refuses a ninth comparison at the cap, keeps the existing series and says why', () => {
    const nine = Array.from({ length: 9 }, (_, index) =>
      makeAnimal(`cap-animal-${index}`, {
        name: `Cap Doe ${index + 1}`,
        tattoo: `CP${index + 1}`,
        sex: 'Female',
        birthDateIso: '2026-01-01',
        weightGrams: 1000 + index,
      })
    );
    renderLab({
      activeData: makeActiveData({ animals: nine }),
      preselectedAnimalIds: nine.slice(0, 8).map((animal) => animal.id),
    });

    const first = screen.getByRole('checkbox', { name: /Cap Doe 1/ }) as HTMLInputElement;
    const ninth = screen.getByRole('checkbox', { name: /Cap Doe 9/ }) as HTMLInputElement;
    expect(first.checked).toBe(true);
    expect(ninth.checked).toBe(false);
    expect(screen.queryByText(/Compare up to 8 animals/)).toBeNull();

    fireEvent.click(ninth);

    expect(ninth.checked).toBe(false);
    expect(first.checked).toBe(true);
    expect(screen.getByText(/Compare up to 8 animals — remove one to add another\./)).toBeTruthy();
    expect(screen.getByText(/Select Rabbits to Compare \(8\/8\)/)).toBeTruthy();

    // Removing one clears the notice, so it cannot outlive the state it describes.
    fireEvent.click(first);
    expect(screen.queryByText(/Compare up to 8 animals/)).toBeNull();
  });
});
