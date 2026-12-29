// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Remaining behaviour paths for the growth and survival lab: zero-weight logs,
 * selecting/unselecting an animal, tab keyboard/click switching, chart mode
 * reset, presets with matches and empty multi-litter cases, the preselect
 * scroll, the missing-save-callback no-op, and cohort overlay auto-show.
 */

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { GrowthAndSurvivalLab } from '../GrowthAndSurvivalLab';
import type { ActiveSpeciesData } from '../../hooks/workspaceStore/storeFacades';
import type { Animal, CareLog } from '../../domain/models';
import { makeAnimal, makeSpeciesProfile } from '../../domain/__tests__/testFixtures';

const TS = '2026-01-15T12:00:00.000Z';

function log(animalId: string, dateIso: string, weightGrams: number, id = `log-${animalId}-${dateIso}`): CareLog {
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

const bella = makeAnimal('bella', {
  name: 'Bella',
  sex: 'Female',
  birthDateIso: '2026-01-01',
  weightGrams: 0,
});
const thumper = makeAnimal('thumper', {
  name: 'Thumper',
  sex: 'Male',
  birthDateIso: '2026-01-03',
  weightGrams: 0,
});

function makeActiveData(overrides: {
  animals?: Animal[];
  careLogs?: CareLog[];
  profile?: ReturnType<typeof makeSpeciesProfile>;
} = {}): ActiveSpeciesData {
  const animals = overrides.animals ?? [bella, thumper];
  return {
    speciesProfile: overrides.profile ?? { ...makeSpeciesProfile('Rabbit'), targetWeightCurve: [] },
    animals,
    activeAnimals: animals.filter((a) => a.status !== 'Archived'),
    archivedAnimals: animals.filter((a) => a.status === 'Archived'),
    animalPhotos: [],
    photosByAnimalId: new Map(),
    primaryPhotoByAnimalId: new Map(),
    herdById: new Map(animals.map((a) => [a.id, a])),
    conflictsByAnimalId: new Map(),
    conflictedAnimalCount: 0,
    activeConflictAnimalCount: 0,
    coiByAnimalId: new Map(),
    cages: [],
    breedings: [],
    tasks: [],
    careLogs: overrides.careLogs ?? [
      log(bella.id, '2026-01-15', 400, 'bella-1'),
      log(bella.id, '2026-02-01', 900, 'bella-2'),
      log(thumper.id, '2026-01-17', 380, 'thumper-1'),
      log(thumper.id, '2026-02-03', 950, 'thumper-2'),
      log(bella.id, '2026-02-04', 0, 'bella-zero'),
    ],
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

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('GrowthAndSurvivalLab remaining paths', () => {
  it('handles zero-weight logs, unchecking/reselecting, tab keys, chart mode reset and preselected scroll', () => {
    const scrollIntoView = vi.fn();
    const original = Object.getOwnPropertyDescriptor(Element.prototype, 'scrollIntoView');
    Object.defineProperty(Element.prototype, 'scrollIntoView', {
      configurable: true,
      writable: true,
      value: scrollIntoView,
    });

    try {
      const onConsume = vi.fn();
      render(
        <GrowthAndSurvivalLab
          activeData={makeActiveData()}
          preselectedAnimalIds={[bella.id]}
          onConsumePreselectedAnimalIds={onConsume}
          onOpenBreedingOutcome={vi.fn()}
        />
      );
      expect(onConsume).toHaveBeenCalled();
      expect(scrollIntoView).toHaveBeenCalled();

      const thumperBox = screen.getByRole('checkbox', { name: /Thumper/ }) as HTMLInputElement;
      expect(thumperBox.checked).toBe(false);
      fireEvent.click(thumperBox);
      expect(thumperBox.checked).toBe(true);
      fireEvent.click(thumperBox);
      expect(thumperBox.checked).toBe(false);

      const growthTab = screen.getByRole('tab', { name: /Comparative Rate of Gain/ });
      fireEvent.keyDown(growthTab, { key: 'End' });
      const survivalTab = screen.getByRole('tab', { name: /Litter Survival & Parent Curves/ });
      expect(survivalTab.getAttribute('aria-selected')).toBe('true');

      fireEvent.keyDown(survivalTab, { key: 'ArrowLeft' });
      expect(growthTab.getAttribute('aria-selected')).toBe('true');

      fireEvent.keyDown(growthTab, { key: 'ArrowRight' });
      expect(survivalTab.getAttribute('aria-selected')).toBe('true');

      fireEvent.click(survivalTab);
      fireEvent.click(growthTab);

      fireEvent.click(screen.getByRole('button', { name: /Rate of Gain \(ADG\)/ }));
      fireEvent.click(screen.getByRole('button', { name: /Weight at Age/ }));
      expect(
        screen.getByRole('button', { name: /Weight at Age/ }).getAttribute('aria-pressed')
      ).toBe('true');
    } finally {
      if (original) {
        Object.defineProperty(Element.prototype, 'scrollIntoView', original);
      } else {
        Reflect.deleteProperty(Element.prototype, 'scrollIntoView');
      }
    }
  });

  it('explains the empty Multi-Weighed preset and selects matching junior and littermate groups', () => {
    const { rerender } = render(
      <GrowthAndSurvivalLab
        activeData={makeActiveData({ careLogs: [] })}
        onOpenBreedingOutcome={vi.fn()}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: 'Multi-Weighed' }));
    expect(screen.getByText(/No rabbit has two or more weight logs yet\./)).toBeTruthy();

    const juniorOne = makeAnimal('j1', {
      name: 'Junior One',
      status: 'Junior',
      birthDateIso: '2026-05-01',
      damId: 'dam-x',
      weightGrams: 1800,
    });
    const juniorTwo = makeAnimal('j2', {
      name: 'Junior Two',
      status: 'Junior',
      birthDateIso: '2026-05-01',
      damId: 'dam-x',
      weightGrams: 1750,
    });
    const juniorThree = makeAnimal('j3', {
      name: 'Junior Three',
      status: 'Junior',
      birthDateIso: '2026-05-20',
      damId: 'dam-y',
      weightGrams: 1600,
    });
    rerender(
      <GrowthAndSurvivalLab
        activeData={makeActiveData({
          animals: [juniorOne, juniorTwo, juniorThree],
          careLogs: [log('j1', '2026-06-01', 1000), log('j2', '2026-06-02', 1100)],
        })}
        onOpenBreedingOutcome={vi.fn()}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Active Juniors' }));
    expect((screen.getByRole('checkbox', { name: /Junior One/ }) as HTMLInputElement).checked).toBe(
      true
    );
    expect(
      (screen.getByRole('checkbox', { name: /Junior Three/ }) as HTMLInputElement).checked
    ).toBe(true);

    fireEvent.click(screen.getByRole('button', { name: 'Largest Litter Cohort' }));
    expect((screen.getByRole('checkbox', { name: /Junior One/ }) as HTMLInputElement).checked).toBe(
      true
    );
    expect((screen.getByRole('checkbox', { name: /Junior Two/ }) as HTMLInputElement).checked).toBe(
      true
    );
    expect(
      (screen.getByRole('checkbox', { name: /Junior Three/ }) as HTMLInputElement).checked
    ).toBe(false);
  });

  it('returns early when saving the goal curve with no host callback and auto-shows a new cohort overlay', () => {
    const noBirthDate = makeAnimal('nodate', {
      name: 'No Date',
      birthDateIso: '',
      weightGrams: 2000,
    });
    const withCohort = makeAnimal('cohort-body', {
      name: 'Cohort Body',
      birthDateIso: '2026-01-01',
      weightGrams: 0,
    });
    const onSaveTargetWeightCurve = vi.fn(async () => true);
    const { rerender } = render(
      <GrowthAndSurvivalLab
        activeData={makeActiveData({ animals: [noBirthDate], careLogs: [] })}
        onSaveTargetWeightCurve={onSaveTargetWeightCurve}
        onOpenBreedingOutcome={vi.fn()}
      />
    );

    expect(
      (screen.getByRole('checkbox', { name: /Cohort Benchmark/ }) as HTMLInputElement).checked
    ).toBe(false);

    fireEvent.click(screen.getByRole('button', { name: /Edit Goal Curve/ }));
    fireEvent.change(screen.getByLabelText('Goal checkpoint 1 age in days'), {
      target: { value: '21' },
    });
    fireEvent.change(screen.getByLabelText(/Goal checkpoint 1 weight in/), {
      target: { value: '2' },
    });
    rerender(
      <GrowthAndSurvivalLab
        activeData={makeActiveData({ animals: [noBirthDate], careLogs: [] })}
        onOpenBreedingOutcome={vi.fn()}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: /Save Goal Curve/ }));
    expect(onSaveTargetWeightCurve).not.toHaveBeenCalled();
    expect(screen.getByLabelText('Goal checkpoint 1 age in days')).toBeTruthy();

    rerender(
      <GrowthAndSurvivalLab
        activeData={makeActiveData({
          animals: [withCohort],
          careLogs: [log(withCohort.id, '2026-02-01', 1500)],
        })}
        onOpenBreedingOutcome={vi.fn()}
      />
    );
    return waitFor(
      () => {
        expect(
          (screen.getByRole('checkbox', { name: /Cohort Benchmark/ }) as HTMLInputElement).checked
        ).toBe(true);
      },
      { timeout: 10000 }
    );
  });
});
