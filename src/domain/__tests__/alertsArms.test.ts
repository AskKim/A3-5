/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: what the dashboard says about a pregnancy due today, a breeding with no date,
 * a memo nobody dismissed, a medicine with no name, a log with no animal, a show date that is not a
 * date, and a pen whose label is blank.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Row D9 of `workorder-coverage-repo-sweep-3`. The row named a dismissed alert, which is real, and it
 * named a gone-owner reference, which this file never resolves. What was really dark was one guard in
 * each of ten small evaluators: no due date, a due date that is not a date, an empty memo signature,
 * the medication-label fallback, a care log with no animal, a missing clear date, a withdrawn warning
 * with no evaluation, a show date that fails the calendar test, a null animal, and a blank cage label.
 * Driven through the pure exports; totals are asserted where the evaluator returns one.
 */

import { describe, expect, it } from 'vitest';
import {
  buildSpeciesMemoSignature,
  buildWithdrawalByAnimalMap,
  evaluateAnimalActiveWithdrawal,
  evaluateCageAssignmentCapacityWarning,
  evaluateShowWithdrawalConflicts,
  evaluateSpeciesArrivingBabiesAlert,
  evaluateSpeciesMemoReminderAlert,
  evaluateWithdrawalDispositionWarning,
  isCageOccupyingAnimal,
  resolveCareLogWithdrawalClearDateIso,
} from '../alerts';
import { makeAnimal, makeSpeciesProfile } from './testFixtures';
import { makeBreeding, makeCareLog, makeCage } from '../../storage/__tests__/support/collectionFixtures';

const TODAY = '2026-03-10';

describe('arriving babies — the dates that cannot be used', () => {
  it('counts the litter due today and skips the ones with no usable date', () => {
    const profile = makeSpeciesProfile('Rabbit');
    const result = evaluateSpeciesArrivingBabiesAlert(
      [
        { ...makeBreeding('b-today'), expectedDueDateIso: TODAY },
        { ...makeBreeding('b-undated'), expectedDueDateIso: '' },
        { ...makeBreeding('b-garbage'), expectedDueDateIso: 'next tuesday' },
        { ...makeBreeding('b-goat'), species: 'Goat', expectedDueDateIso: TODAY },
      ],
      profile,
      { todayIso: TODAY }
    );

    expect(result.items.map((item) => item.breeding.id)).toEqual(['b-today']);
    expect(result.items[0].daysUntilDue).toBe(0);
    expect(result.shouldShow).toBe(true);
  });
});

describe('memo reminder — the memo and the dismissal', () => {
  it('carries the first line and respects a dismissal of that exact text', () => {
    const profile = { ...makeSpeciesProfile('Rabbit'), memoText: 'Feed the does at six.' };

    const live = evaluateSpeciesMemoReminderAlert(profile);
    expect(live.hasMemo).toBe(true);
    expect(live.shouldShow).toBe(true);
    expect(live.previewText).toContain('Feed the does');

    const dismissed = evaluateSpeciesMemoReminderAlert(profile, {
      dismissedSignature: live.signature,
    });
    expect(dismissed.shouldShow).toBe(false);
  });

  it('treats an empty memo as no memo and gives it no signature', () => {
    const empty = evaluateSpeciesMemoReminderAlert({ memoText: '   ' });
    expect(empty.hasMemo).toBe(false);
    expect(empty.signature).toBe('');
    expect(buildSpeciesMemoSignature('   ')).toBe('');
  });
});

describe('medicine withdrawal — the logs that cannot count', () => {
  it('names an unnamed medicine, and ignores a log with no animal or no clear date', () => {
    const unnamed = {
      ...makeCareLog('cl-unnamed'),
      animalId: 'a-1',
      medicationName: '',
      title: 'Health / Vet',
      dateIso: TODAY,
      withdrawalDays: 5,
    };
    const byAnimal = buildWithdrawalByAnimalMap(
      [
        unnamed,
        { ...makeCareLog('cl-no-animal'), animalId: '', dateIso: TODAY, withdrawalDays: 5 },
        { ...makeCareLog('cl-no-days'), animalId: 'a-2', dateIso: TODAY, withdrawalDays: 0 },
      ],
      { todayIso: TODAY }
    );

    expect(Array.from(byAnimal.keys())).toEqual(['a-1']);
    expect(byAnimal.get('a-1')?.medicationSummary).toBe('Medication');
    // A named treatment that is not the generic log title is used as it stands.
    const titled = buildWithdrawalByAnimalMap(
      [
        {
          ...makeCareLog('cl-titled'),
          animalId: 'a-3',
          medicationName: '',
          title: 'Deworming',
          dateIso: TODAY,
          withdrawalDays: 3,
        },
      ],
      { todayIso: TODAY }
    );
    expect(titled.get('a-3')?.medicationSummary).toBe('Deworming');
    // Five days from today is five days left to wait.
    expect(byAnimal.get('a-1')?.daysRemaining).toBe(5);
  });

  it('answers "not active" for no animal, and for a log with no clear date', () => {
    const none = evaluateAnimalActiveWithdrawal([], '', { todayIso: TODAY });
    expect(none.isActive).toBe(false);
    expect(none.animalId).toBe('');

    const other = evaluateAnimalActiveWithdrawal(
      [{ ...makeCareLog('cl-none'), animalId: 'a-9', dateIso: TODAY, withdrawalDays: 0 }],
      'a-1',
      { todayIso: TODAY }
    );
    expect(other.isActive).toBe(false);

    // The right animal, but the log names no withdrawal window.
    const noWindow = evaluateAnimalActiveWithdrawal(
      [{ ...makeCareLog('cl-open'), animalId: 'a-1', dateIso: TODAY, withdrawalDays: 0 }],
      'a-1',
      { todayIso: TODAY }
    );
    expect(noWindow.isActive).toBe(false);
  });

  it('reads the clear date from the explicit field before the day count', () => {
    expect(
      resolveCareLogWithdrawalClearDateIso({
        dateIso: '2026-03-01',
        withdrawalDays: 10,
        withdrawalClearDateIso: '2026-03-04',
      })
    ).toBe('2026-03-04');
    expect(
      resolveCareLogWithdrawalClearDateIso({
        dateIso: 'not a date',
        withdrawalDays: 10,
        withdrawalClearDateIso: '',
      })
    ).toBe('');
  });

  it('warns nobody when the withdrawal is over or the animal stays', () => {
    expect(
      evaluateWithdrawalDispositionWarning(null, {
        animalName: 'Alpha',
        isNewlySold: true,
        isNewlyCulled: false,
      })
    ).toBeNull();
  });
});

describe('show conflicts — a date the calendar will not read', () => {
  it('reports no conflict and keeps the raw text when the date is not a date', () => {
    const result = evaluateShowWithdrawalConflicts(
      [makeAnimal('a-1', { name: 'Alpha' })],
      ['a-1'],
      [],
      'saturday'
    );

    expect(result.showDateIso).toBe('saturday');
    expect(result.hasConflict).toBe(false);
    expect(result.conflicts).toEqual([]);
  });

  it('orders two conflicts by the longer wait', () => {
    const result = evaluateShowWithdrawalConflicts(
      [makeAnimal('a-1', { name: 'Alpha' }), makeAnimal('a-2', { name: 'Beta' })],
      ['a-1', 'a-2'],
      [
        { ...makeCareLog('cl-short'), animalId: 'a-1', medicationName: 'Salve', dateIso: TODAY, withdrawalDays: 2 },
        { ...makeCareLog('cl-long'), animalId: 'a-2', medicationName: 'Ivermectin', dateIso: TODAY, withdrawalDays: 9 },
      ],
      TODAY
    );

    expect(result.hasConflict).toBe(true);
    expect(result.conflicts.map((item) => item.animal.id)).toEqual(['a-2', 'a-1']);
  });

  it('reports no conflict when nothing is selected', () => {
    const result = evaluateShowWithdrawalConflicts([makeAnimal('a-1')], [], [], TODAY);
    expect(result.hasConflict).toBe(false);
  });
});

describe('cage capacity — the labels and the animals that do not count', () => {
  it('does not count a null, an archived or an offloaded animal as occupying a pen', () => {
    expect(isCageOccupyingAnimal(null)).toBe(false);
    expect(isCageOccupyingAnimal({ status: 'Active', archived: true })).toBe(false);
    expect(isCageOccupyingAnimal({ status: 'Active', offloadedColdKey: 'cold-1' })).toBe(false);
    expect(isCageOccupyingAnimal({ status: 'Active' })).toBe(true);
  });

  it('says nothing when the pen label is blank', () => {
    const warning = evaluateCageAssignmentCapacityWarning({
      targetCageLabel: '   ',
      cages: [makeCage('c-1')],
      animals: [makeAnimal('a-1')],
      speciesName: 'Rabbit',
    });
    expect(warning).toBeNull();
  });

  it('sees the animal already in the pen as one of that pen\'s own occupants', () => {
    const cage = { ...makeCage('c-1'), label: 'R-1', capacity: 1, species: 'Rabbit' };
    const warning = evaluateCageAssignmentCapacityWarning({
      targetCageLabel: 'r-1',
      cages: [cage],
      animals: [makeAnimal('a-1', { cageLocation: 'R-1' })],
      speciesName: 'Rabbit',
      animalId: 'a-1',
      animalName: 'Alpha',
    });
    // Moving an animal within its own pen never overflows a pen of one.
    expect(warning).toBeNull();
  });
});
