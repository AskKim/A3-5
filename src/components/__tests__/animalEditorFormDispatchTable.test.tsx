// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Behaviour test for the animal editor form handler table: every action type routes to its
 * named handler and returns the same next state the old switch returned.
 */

import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { makeSpeciesProfile } from '../../domain/__tests__/testFixtures';
import { useAnimalEditorForm } from '../animalEditor/useAnimalEditorForm';

type Form = ReturnType<typeof useAnimalEditorForm>;

const init = {
  initialAnimal: null,
  speciesProfile: makeSpeciesProfile('Rabbit'),
  speciesAnimals: [],
  forcedSex: undefined,
  defaultPrefix: '',
  defaultBreederName: 'Breeder',
  defaultOwnerName: 'Owner',
  preferredUnit: 'lbs_oz' as const,
};

const cases: Array<{
  field: keyof Form;
  apply: (form: Form) => void;
  read: (form: Form) => unknown;
  expected: unknown;
}> = [
  { field: 'tattoo', apply: (f) => f.setTattoo('T-1'), read: (f) => f.tattoo, expected: 'T-1' },
  { field: 'name', apply: (f) => f.setName('New Name'), read: (f) => f.name, expected: 'New Name' },
  { field: 'breed', apply: (f) => f.setBreed('New Zealand'), read: (f) => f.breed, expected: 'New Zealand' },
  { field: 'variety', apply: (f) => f.setVariety('Red'), read: (f) => f.variety, expected: 'Red' },
  { field: 'sex', apply: (f) => f.setSex('Male'), read: (f) => f.sex, expected: 'Male' },
  { field: 'status', apply: (f) => f.setStatus('Sold'), read: (f) => f.status, expected: 'Sold' },
  { field: 'archived', apply: (f) => f.setArchived(true), read: (f) => f.archived, expected: true },
  { field: 'needsAttention', apply: (f) => f.setNeedsAttention(true), read: (f) => f.needsAttention, expected: true },
  { field: 'includeArchivedParents', apply: (f) => f.setIncludeArchivedParents(true), read: (f) => f.includeArchivedParents, expected: true },
  { field: 'birthDateIso', apply: (f) => f.setBirthDateIso('2024-01-02'), read: (f) => f.birthDateIso, expected: '2024-01-02' },
  { field: 'weightInput', apply: (f) => f.setWeightInput('3 lb 2 oz'), read: (f) => f.weightInput, expected: '3 lb 2 oz' },
  { field: 'genotypeRaw', apply: (f) => f.setGenotypeRaw('aa B-'), read: (f) => f.genotypeRaw, expected: 'aa B-' },
  { field: 'showLocusBuilder', apply: (f) => f.setShowLocusBuilder(true), read: (f) => f.showLocusBuilder, expected: true },
  { field: 'rufusLevel', apply: (f) => f.setRufusLevel('High'), read: (f) => f.rufusLevel, expected: 'High' },
  { field: 'stagedPreset', apply: (f) => f.setStagedPreset({ variety: 'Red', conservativeGenotype: 'aa' }), read: (f) => f.stagedPreset, expected: { variety: 'Red', conservativeGenotype: 'aa' } },
  { field: 'stagedPresetChecks', apply: (f) => f.setStagedPresetChecks({ 'Locus A': true }), read: (f) => f.stagedPresetChecks, expected: { 'Locus A': true } },
  { field: 'suspectedCarrierOf', apply: (f) => f.setSuspectedCarrierOf(['Trait']), read: (f) => f.suspectedCarrierOf, expected: ['Trait'] },
  { field: 'confirmedCarrierOf', apply: (f) => f.setConfirmedCarrierOf(['Trait']), read: (f) => f.confirmedCarrierOf, expected: ['Trait'] },
  { field: 'clearedCarrierOf', apply: (f) => f.setClearedCarrierOf([{ trait: 'Trait', proofType: 'test_bred' }]), read: (f) => f.clearedCarrierOf, expected: [{ trait: 'Trait', proofType: 'test_bred' }] },
  { field: 'registrationNumber', apply: (f) => f.setRegistrationNumber('REG-1'), read: (f) => f.registrationNumber, expected: 'REG-1' },
  { field: 'grandChampionNumber', apply: (f) => f.setGrandChampionNumber('GC-1'), read: (f) => f.grandChampionNumber, expected: 'GC-1' },
  { field: 'legsCount', apply: (f) => f.setLegsCount('5'), read: (f) => f.legsCount, expected: '5' },
  { field: 'cageLocation', apply: (f) => f.setCageLocation('Cage 9'), read: (f) => f.cageLocation, expected: 'Cage 9' },
  { field: 'breederName', apply: (f) => f.setBreederName('Breeder X'), read: (f) => f.breederName, expected: 'Breeder X' },
  { field: 'ownerName', apply: (f) => f.setOwnerName('Owner X'), read: (f) => f.ownerName, expected: 'Owner X' },
  { field: 'ownershipType', apply: (f) => f.setOwnershipType('Outside'), read: (f) => f.ownershipType, expected: 'Outside' },
  { field: 'culled', apply: (f) => f.setCulled(true), read: (f) => f.culled, expected: true },
  { field: 'cullKind', apply: (f) => f.setCullKind('Hard'), read: (f) => f.cullKind, expected: 'Hard' },
  { field: 'cullDateIso', apply: (f) => f.setCullDateIso('2024-02-03'), read: (f) => f.cullDateIso, expected: '2024-02-03' },
  { field: 'cullReason', apply: (f) => f.setCullReason('Reason'), read: (f) => f.cullReason, expected: 'Reason' },
  { field: 'deceasedDateIso', apply: (f) => f.setDeceasedDateIso('2024-03-04'), read: (f) => f.deceasedDateIso, expected: '2024-03-04' },
  { field: 'deathCause', apply: (f) => f.setDeathCause('Cause'), read: (f) => f.deathCause, expected: 'Cause' },
  { field: 'soldDateIso', apply: (f) => f.setSoldDateIso('2024-04-05'), read: (f) => f.soldDateIso, expected: '2024-04-05' },
  { field: 'salePriceInput', apply: (f) => f.setSalePriceInput('125.00'), read: (f) => f.salePriceInput, expected: '125.00' },
  { field: 'purchaseCostInput', apply: (f) => f.setPurchaseCostInput('50.00'), read: (f) => f.purchaseCostInput, expected: '50.00' },
  { field: 'buyerName', apply: (f) => f.setBuyerName('Buyer'), read: (f) => f.buyerName, expected: 'Buyer' },
  { field: 'forSale', apply: (f) => f.setForSale(true), read: (f) => f.forSale, expected: true },
  { field: 'askingPriceInput', apply: (f) => f.setAskingPriceInput('150.00'), read: (f) => f.askingPriceInput, expected: '150.00' },
  { field: 'saleNotes', apply: (f) => f.setSaleNotes('Notes'), read: (f) => f.saleNotes, expected: 'Notes' },
  { field: 'sireId', apply: (f) => f.setSireId('sire-1'), read: (f) => f.sireId, expected: 'sire-1' },
  { field: 'damId', apply: (f) => f.setDamId('dam-1'), read: (f) => f.damId, expected: 'dam-1' },
  { field: 'notes', apply: (f) => f.setNotes('Note text'), read: (f) => f.notes, expected: 'Note text' },
];

describe('animalEditorForm dispatch table', () => {
  it('routes every action type to its handler and returns the switch result', () => {
    expect(cases).toHaveLength(42);
    for (const entry of cases) {
      const { result } = renderHook(() => useAnimalEditorForm(init));
      const before = { ...result.current };
      expect(entry.read(result.current)).not.toEqual(entry.expected);
      act(() => entry.apply(result.current));
      expect(entry.read(result.current)).toEqual(entry.expected);
      for (const key of Object.keys(before) as Array<keyof Form>) {
        if (key === entry.field) continue;
        expect(result.current[key]).toEqual(before[key]);
      }
    }
  });
});
